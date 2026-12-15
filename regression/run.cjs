const assert = require("node:assert/strict");

// Independent implementation of the historical format for compatibility tests.
const { pbkdf2Sync, randomBytes, createCipheriv } = require("node:crypto");
const encryptLegacyText = async (text, password) => {
  const salt = randomBytes(16), iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", pbkdf2Sync(password, salt, 250000, 32, "sha256"), iv);
  const ciphertext = Buffer.concat([cipher.update(text, "utf8"), cipher.final(), cipher.getAuthTag()]);
  return { ciphertext: ciphertext.toString("base64"), salt: salt.toString("base64"), iv: iv.toString("base64") };
};

const localStorageState = new Map();

global.window = {
  crypto: global.crypto,
  btoa: (value) => Buffer.from(value, "binary").toString("base64"),
  atob: (value) => Buffer.from(value, "base64").toString("binary"),
  localStorage: {
    getItem: (key) => localStorageState.get(key) ?? null,
    setItem: (key, value) => {
      localStorageState.set(key, String(value));
    },
    removeItem: (key) => {
      localStorageState.delete(key);
    },
  },
};

const { sampleExam } = require("../.regression-dist/src/data/sampleExam.js");
const { buildArchiveEntryFromExam, createEditableExamFromArchive } = require("../.regression-dist/src/utils/archive.js");
const { calculateExamSummary } = require("../.regression-dist/src/utils/calculations.js");
const { studentNameContext, createPasswordVerifier, decryptText, encryptText, verifyPassword } = require(
  "../.regression-dist/src/utils/crypto.js",
);
const { cloneExam, withExamMeta } = require("../.regression-dist/src/utils/exam.js");
const { generateAutomatedExamFeedback } = require("../.regression-dist/src/utils/reportFeedback.js");
const {
  createEncryptedAppBackup,
  createEncryptedStudentDatabaseBackup,
  describeBackupStatus,
  parseAppBackup,
  parseStudentDatabaseBackup,
} = require("../.regression-dist/src/utils/backup.js");
const { renderPrintDocument } = require("../.regression-dist/src/utils/export.js");
const { parseDraftBundle, parseStudentDatabaseState } = require("../.regression-dist/src/utils/storage.js");
const {
  encryptAndScrubSensitiveAssessmentsForGroups,
  getEffectiveSignatureDataUrl,
  hydrateSensitiveAssessmentsForGroup,
  scaleTaskScoresForStudents,
  serializeStudentDatabaseForStorage,
  setStudentOrderInGroup,
} = require("../.regression-dist/src/utils/students.js");

const createStudentDatabase = async () => {
  const password = "Classroom-Secret-42";
  const groupId = "group-1";
  const studentId = "student-1";
  const encryptedName = await encryptText("Doe, Jane", password, studentNameContext(groupId, studentId));

  return {
    password,
    database: {
      version: 1,
      groups: [
        {
          id: groupId,
          subject: "Englisch",
          className: "8b",
          passwordVerifier: await createPasswordVerifier(groupId, password),
          students: [
            {
              id: studentId,
              alias: "E8B-01",
              encryptedName,
              createdAt: "2026-03-01T08:00:00.000Z",
            },
          ],
          createdAt: "2026-03-01T08:00:00.000Z",
          updatedAt: "2026-03-02T09:00:00.000Z",
        },
      ],
      assessments: {
        [studentId]: {
          workspaceId: null,
          studentId,
          taskScores: {},
          teacherComment: "Strong effort <script>alert(1)</script>",
          signatureDataUrl: "data:image/png;base64,AA==",
          updatedAt: "2026-03-03T10:00:00.000Z",
          printedAt: null,
        },
      },
      updatedAt: "2026-03-03T10:00:00.000Z",
    },
  };
};

const testStorageMigration = () => {
  const legacyExam = {
    ...sampleExam,
    id: "",
    meta: {
      ...sampleExam.meta,
      title: "Legacy Import",
    },
  };

  const bundle = parseDraftBundle(JSON.stringify(legacyExam));
  assert.ok(bundle, "legacy draft should migrate into a draft bundle");
  assert.equal(bundle.activeWorkspaceId, "migrated-workspace");
  assert.equal(bundle.workspaces[0]?.exam.meta.title, "Legacy Import");
  assert.ok(bundle.workspaces[0]?.exam.id, "migrated exam should have an id");
  assert.equal(Array.isArray(bundle.workspaces[0]?.versions), true, "migrated draft should initialize versions");
  assert.equal(typeof bundle.workspaces[0]?.updatedAt, "string", "migrated draft should initialize updatedAt");

  const bundleWithMissingVersionFields = parseDraftBundle(
    JSON.stringify({
      activeWorkspaceId: "workspace-1",
      workspaces: [
        {
          id: "workspace-1",
          label: "Klassenarbeit 1",
          exam: legacyExam,
          activeArchiveEntryId: null,
          assignedGroupId: null,
        },
      ],
    }),
  );
  assert.ok(bundleWithMissingVersionFields, "draft bundle without version fields should still parse");
  assert.equal(bundleWithMissingVersionFields.workspaces[0].versions.length, 0);
  assert.equal(typeof bundleWithMissingVersionFields.workspaces[0].updatedAt, "string");

  assert.throws(
    () =>
      parseStudentDatabaseState(
        JSON.stringify({
          version: 1,
          groups: [{ id: "x" }],
          assessments: {},
          updatedAt: "2026-01-01T00:00:00.000Z",
        }),
      ),
    /Schülerdatenbank hat kein unterstütztes Datenformat/,
    "invalid student data must stop loading instead of being overwritten by an empty state",
  );
};

const testGroupUnlockAndDecrypt = async () => {
  const { password, database } = await createStudentDatabase();
  const group = database.groups[0];
  const student = group.students[0];

  assert.equal(await verifyPassword(group.passwordVerifier, group.id, password), true);
  assert.equal(await verifyPassword(group.passwordVerifier, group.id, "wrong-pass"), false);
  assert.equal(await decryptText(student.encryptedName, password, studentNameContext(group.id, student.id)), "Doe, Jane");
};

const testEncryptedBackupRoundTrip = async () => {
  const { database } = await createStudentDatabase();
  const backup = await createEncryptedStudentDatabaseBackup(database, "Backup-Secret-99");
  const restored = await parseStudentDatabaseBackup(backup, "Backup-Secret-99");

  assert.deepEqual(restored, database, "encrypted backup should round-trip the full database");

  const legacyBackup = {
    kind: "ewh-student-database-backup",
    version: 1,
    exportedAt: "2026-03-03T12:00:00.000Z",
    payload: await encryptLegacyText(JSON.stringify(database), "Backup-Secret-99"),
  };
  assert.deepEqual(
    await parseStudentDatabaseBackup(legacyBackup, "Backup-Secret-99"),
    database,
    "legacy v1 backups must remain readable",
  );

  const futureSchemaBackup = {
    ...backup,
    payload: await encryptText(JSON.stringify({ schemaVersion: 99, payload: database }), "Backup-Secret-99", ["backup", backup.kind, backup.version, backup.exportedAt]),
  };
  await assert.rejects(
    () => parseStudentDatabaseBackup(futureSchemaBackup, "Backup-Secret-99"),
    /wird von dieser App-Version nicht unterstützt/,
    "future backup schema versions must be rejected without restore",
  );

  const status = describeBackupStatus(database, backup.exportedAt);
  assert.equal(status.tone, "success");
};

const testEncryptedAppBackupRoundTrip = async () => {
  const { database } = await createStudentDatabase();
  const payload = {
    draftBundle: {
      activeWorkspaceId: "workspace-1",
      workspaces: [
        {
          id: "workspace-1",
          label: "Testarbeit",
          exam: sampleExam,
          activeArchiveEntryId: null,
          assignedGroupId: null,
          setupCompletedAt: null,
          updatedAt: "2026-03-03T12:00:00.000Z",
          versions: [],
        },
      ],
    },
    studentDatabase: database,
    archiveEntries: [],
  };
  const backup = await createEncryptedAppBackup(payload, "Backup-Secret-99", "2026-03-03T12:00:00.000Z");

  assert.deepEqual(
    await parseAppBackup(backup, "Backup-Secret-99"),
    payload,
    "v2 full-app backups must validate and round-trip all coordinated domain values",
  );
};

const testPrintEscaping = async () => {
  const { database } = await createStudentDatabase();
  const summary = calculateExamSummary(sampleExam);
  const reports = [
    {
      exam: {
        ...sampleExam,
        meta: {
          ...sampleExam.meta,
          title: 'Exam <img src=x onerror="alert(1)">',
        },
        sections: sampleExam.sections.map((section, index) =>
          index === 0
            ? {
                ...section,
                title: "Section <script>alert(1)</script>",
                tasks: section.tasks.map((task, taskIndex) =>
                  taskIndex === 0
                    ? {
                        ...task,
                        title: 'Task "A"',
                        description: "<b>unsafe</b>",
                      }
                    : task,
                ),
              }
            : section,
        ),
      },
      summary,
      identity: {
        alias: "E8B-01",
        fullName: "Jane <Doe>",
        subject: "Englisch",
        className: "8b",
        teacherComment: database.assessments["student-1"].teacherComment,
        signatureDataUrl: "javascript:alert(1)",
      },
    },
    {
      exam: sampleExam,
      summary,
      identity: {
        alias: "E8B-02",
        fullName: "John Roe",
        subject: "Englisch",
        className: "8b",
        teacherComment: "Second student",
        signatureDataUrl: "data:image/png;base64,AA==",
      },
    },
  ];

  const html = renderPrintDocument(reports);
  assert.match(html, /Exam &lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
  assert.match(html, /Jane &lt;Doe&gt;/);
  assert.match(html, /Strong effort &lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /javascript:alert\(1\)/);
  assert.match(html, /data:image\/png;base64,AA==/);
  assert.match(html, /Dieses Dokument ist auch ohne Originalunterschrift gültig\./);
  assert.match(html, /Notenbereiche/);
};

const testClassDefaultSignatureFallback = async () => {
  const { database } = await createStudentDatabase();
  const group = {
    ...database.groups[0],
    defaultSignatureDataUrl: "/signature.svg",
  };
  const assessment = {
    ...database.assessments["student-1"],
    signatureDataUrl: null,
  };
  const summary = calculateExamSummary(sampleExam);
  const effectiveSignature = getEffectiveSignatureDataUrl(group, assessment);

  assert.equal(effectiveSignature, "/signature.svg");

  const html = renderPrintDocument([
    {
      exam: sampleExam,
      summary,
      identity: {
        alias: "E8B-01",
        fullName: "Jane Doe",
        subject: group.subject,
        className: group.className,
        teacherComment: assessment.teacherComment,
        signatureDataUrl: effectiveSignature,
      },
    },
  ]);

  assert.match(html, /src="\/signature\.svg"/);
};

const testTaskScoreScaling = async () => {
  const { database } = await createStudentDatabase();
  const studentId = "student-1";
  const scaled = scaleTaskScoresForStudents(
    {
      ...database,
      assessments: {
        [studentId]: {
          ...database.assessments[studentId],
          taskScores: {
            taskA: 8,
          },
        },
      },
    },
    [studentId],
    null,
    "taskA",
    10,
    12,
  );

  assert.equal(scaled.assessments[studentId].taskScores.taskA, 9.5);
};

const testProtectedScoresSurviveLockAndLockedSave = async () => {
  const { password, database } = await createStudentDatabase();
  const groupId = database.groups[0].id;
  const studentId = "student-1";
  const assessmentKey = studentId;
  const oldEncryptedTaskScores = await encryptLegacyText(JSON.stringify({ taskA: 3 }), password);
  const databaseWithLatestPlainScores = {
    ...database,
    assessments: {
      [assessmentKey]: {
        ...database.assessments[assessmentKey],
        taskScores: { taskA: 8, taskB: 2.5 },
        encryptedTaskScores: oldEncryptedTaskScores,
        teacherComment: "",
        encryptedTeacherComment: null,
        signatureDataUrl: null,
        encryptedSignatureDataUrl: null,
      },
    },
  };

  const encryptedAtLock = await encryptAndScrubSensitiveAssessmentsForGroups(
    databaseWithLatestPlainScores,
    { [groupId]: password },
  );
  assert.deepEqual(encryptedAtLock.assessments[assessmentKey].taskScores, {});

  const lockedSave = await serializeStudentDatabaseForStorage(encryptedAtLock, () => null);
  const rehydrated = await hydrateSensitiveAssessmentsForGroup(lockedSave, groupId, password);

  assert.deepEqual(
    rehydrated.assessments[assessmentKey].taskScores,
    { taskA: 8, taskB: 2.5 },
    "locking and a later locked save must preserve the latest entered scores",
  );
};

const testStudentReorderingKeepsAssessments = async () => {
  const { database } = await createStudentDatabase();
  const group = database.groups[0];
  const secondStudentId = "student-2";
  const reordered = setStudentOrderInGroup(
    {
      ...database,
      groups: [
        {
          ...group,
          students: [
            ...group.students,
            {
              id: secondStudentId,
              alias: "E8B-02",
              encryptedName: group.students[0].encryptedName,
              createdAt: "2026-03-01T08:05:00.000Z",
            },
          ],
        },
      ],
      assessments: {
        ...database.assessments,
        [secondStudentId]: {
          workspaceId: null,
          studentId: secondStudentId,
          taskScores: { taskA: 4 },
          teacherComment: "",
          signatureDataUrl: null,
          updatedAt: "2026-03-03T11:00:00.000Z",
          printedAt: null,
        },
      },
    },
    group.id,
    [secondStudentId, group.students[0].id],
  );

  assert.deepEqual(
    reordered.groups[0].students.map((student) => student.id),
    [secondStudentId, group.students[0].id],
    "student order should follow the requested id order",
  );
  assert.equal(
    reordered.assessments[group.students[0].id].studentId,
    group.students[0].id,
    "existing assessments should still be keyed by student id after reordering",
  );
  assert.equal(
    reordered.assessments[secondStudentId].taskScores.taskA,
    4,
    "assessment data for reordered students should remain unchanged",
  );
};

const testDuplicatedArchiveExamGetsFreshIds = () => {
  const archiveEntry = buildArchiveEntryFromExam(sampleExam);
  const duplicate = createEditableExamFromArchive(archiveEntry, { duplicate: true });

  assert.notEqual(
    duplicate.id,
    archiveEntry.examId,
    "duplicated archive exams should receive a fresh exam id",
  );
  assert.match(
    duplicate.meta.title,
    /Kopie$/,
    "duplicated archive exams should be clearly marked as copies",
  );
};

const testExamMetadataIsScopedPerClone = () => {
  const original = cloneExam(sampleExam);
  const duplicate = withExamMeta(sampleExam, {
    ...sampleExam.meta,
    title: "Neue Klassenarbeit",
  });

  duplicate.meta.title = "Geaenderte Kopie";

  assert.equal(
    original.meta.title,
    sampleExam.meta.title,
    "changing cloned exam metadata must not mutate the original exam",
  );
  assert.equal(
    sampleExam.meta.title,
    "Englisch-Klassenarbeit Unit 4",
    "source exam metadata should stay attached to its own exam instance",
  );
};

const testAutomatedFeedbackIncludesStrengthAndNextStep = () => {
  const feedback = generateAutomatedExamFeedback({
    exam: sampleExam,
    summary: calculateExamSummary(sampleExam),
    style: "balanced",
  });

  assert.match(feedback, /Besonders gelungen|Besonders positiv|Am stärksten/);
  assert.match(feedback, /Achte bei der nächsten Arbeit besonders auf|Nächster Schritt:|gezielt übst/);
};

Promise.all([
  Promise.resolve().then(testStorageMigration),
  testGroupUnlockAndDecrypt(),
  testEncryptedBackupRoundTrip(),
  testEncryptedAppBackupRoundTrip(),
  testPrintEscaping(),
  testClassDefaultSignatureFallback(),
  testTaskScoreScaling(),
  testProtectedScoresSurviveLockAndLockedSave(),
  testStudentReorderingKeepsAssessments(),
  Promise.resolve().then(testDuplicatedArchiveExamGetsFreshIds),
  Promise.resolve().then(testExamMetadataIsScopedPerClone),
  Promise.resolve().then(testAutomatedFeedbackIncludesStrengthAndNextStep),
])
  .then(() => {
    console.log("Regression checks passed.");
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
