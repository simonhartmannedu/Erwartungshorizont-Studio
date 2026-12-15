import { CorrectionReview, DraftWorkspace, Exam, SelectedStudentContext, StudentAssessment, StudentDatabase, StudentGroup, StudentParticipationStatus, StudentRecord } from "../types";
import { clamp } from "./format";
import { assessmentContext, studentNameContext, createDecryptionBatch, createEncryptionBatch, createPasswordVerifier, decryptText, encryptText, verifyPassword } from "./crypto";
import { reviewAfterScoreChange } from "./correctionReview";
import { isValidCorrectionReviewShape } from "../infrastructure/validation/persistedData";

const POINT_STEP = 0.5;

const snapToPointStep = (value: number) => Math.round(value / POINT_STEP) * POINT_STEP;

const getAssessmentKey = (workspaceId: string | null, studentId: string) =>
  workspaceId ? `${workspaceId}::${studentId}` : studentId;

const getStoredStudentAssessment = (database: StudentDatabase, studentId: string, workspaceId: string | null = null) => {
  if (workspaceId) {
    const scopedAssessment = database.assessments[getAssessmentKey(workspaceId, studentId)];
    if (scopedAssessment) {
      return {
        ...scopedAssessment,
        workspaceId: scopedAssessment.workspaceId ?? workspaceId,
      };
    }
  }

  const legacyAssessment = database.assessments[studentId];
  if (legacyAssessment) {
    return {
      ...legacyAssessment,
      workspaceId: legacyAssessment.workspaceId ?? null,
    };
  }

  return null;
};

const emptyAssessment = (studentId: string, workspaceId: string | null = null): StudentAssessment => ({
  workspaceId,
  studentId,
  taskScores: {},
  encryptedTaskScores: null,
  teacherComment: "",
  signatureDataUrl: null,
  encryptedTeacherComment: null,
  encryptedSignatureDataUrl: null,
  participationStatus: "present",
  encryptedParticipationStatus: null,
  answerSheetCode: "",
  encryptedAnswerSheetCode: null,
  updatedAt: new Date().toISOString(),
  printedAt: null,
});

export const getStudentAssessment = (database: StudentDatabase, studentId: string, workspaceId: string | null = null) =>
  getStoredStudentAssessment(database, studentId, workspaceId) ?? emptyAssessment(studentId, workspaceId);

export const getStudentParticipationStatus = (
  database: StudentDatabase,
  studentId: string,
  workspaceId: string | null = null,
): StudentParticipationStatus => getStudentAssessment(database, studentId, workspaceId).participationStatus ?? "present";

export const isStudentParticipating = (
  database: StudentDatabase,
  studentId: string,
  workspaceId: string | null = null,
) => getStudentParticipationStatus(database, studentId, workspaceId) === "present";

export const updateStudentParticipationStatus = (
  database: StudentDatabase,
  workspaceId: string | null,
  studentId: string,
  participationStatus: StudentParticipationStatus,
): StudentDatabase => {
  const assessment = getStudentAssessment(database, studentId, workspaceId);
  const assessmentKey = getAssessmentKey(workspaceId, studentId);
  return {
    ...database,
    assessments: {
      ...database.assessments,
      [assessmentKey]: {
        ...assessment,
        workspaceId,
        participationStatus,
        encryptedParticipationStatus: assessment.encryptedParticipationStatus ?? null,
        updatedAt: new Date().toISOString(),
      },
    },
    updatedAt: new Date().toISOString(),
  };
};

/** Moves the former class-wide absence flag to every existing work of that class. */
export const migrateLegacyStudentAbsences = (
  database: StudentDatabase,
  workspaces: DraftWorkspace[],
  groupId?: string,
): StudentDatabase => {
  const legacyAbsentStudentIds = new Set(
    database.groups
      .filter((group) => !groupId || group.id === groupId)
      .flatMap((group) => group.students.filter((student) => student.isAbsent).map((student) => student.id)),
  );
  if (legacyAbsentStudentIds.size === 0) return database;

  const assessments = { ...database.assessments };
  database.groups.filter((group) => !groupId || group.id === groupId).forEach((group) => {
    const affectedStudents = group.students.filter((student) => student.isAbsent);
    const groupWorkspaces = workspaces.filter((workspace) => workspace.assignedGroupId === group.id);
    affectedStudents.forEach((student) => {
      groupWorkspaces.forEach((workspace) => {
        const key = getAssessmentKey(workspace.id, student.id);
        const current = getStudentAssessment({ ...database, assessments }, student.id, workspace.id);
        assessments[key] = {
          ...current,
          workspaceId: workspace.id,
          participationStatus: "absent",
          encryptedParticipationStatus: current.encryptedParticipationStatus ?? null,
          updatedAt: new Date().toISOString(),
        };
      });
    });
  });

  return {
    ...database,
    groups: database.groups.map((group) => !groupId || group.id === groupId
      ? { ...group, students: group.students.map(({ isAbsent: _legacyIsAbsent, ...student }) => student) }
      : group),
    assessments,
    updatedAt: new Date().toISOString(),
  };
};

export const getStudentCorrectionStatus = (
  exam: Exam,
  assessment: StudentAssessment,
): "uncorrected" | "inProgress" | "corrected" => {
  const taskIds = exam.sections.flatMap((section) => section.tasks.map((task) => task.id));
  if (taskIds.length === 0) return "uncorrected";

  const scoredTaskCount = taskIds.reduce(
    (count, taskId) => count + (Object.prototype.hasOwnProperty.call(assessment.taskScores, taskId) ? 1 : 0),
    0,
  );

  if (scoredTaskCount === 0) return "uncorrected";
  if (scoredTaskCount === taskIds.length) return "corrected";
  return "inProgress";
};

export const buildExamForStudent = (
  exam: Exam,
  database: StudentDatabase,
  selectedStudent: SelectedStudentContext | null,
  workspaceId: string | null = null,
) => {
  if (!selectedStudent) return exam;

  const assessment = getStudentAssessment(database, selectedStudent.studentId, workspaceId);

  return {
    ...exam,
    sections: exam.sections.map((section) => ({
      ...section,
      tasks: section.tasks.map((task) => ({
        ...task,
        achievedPoints: assessment.taskScores[task.id] ?? 0,
      })),
    })),
  };
};

export const updateStudentScore = (
  database: StudentDatabase,
  workspaceId: string | null,
  studentId: string,
  taskId: string,
  score: number,
  rubricSignature?: string,
): StudentDatabase => {
  const assessment = getStudentAssessment(database, studentId, workspaceId);
  // Controlled inputs also commit on blur. Visiting a field is no review.
  if (Object.prototype.hasOwnProperty.call(assessment.taskScores, taskId) && assessment.taskScores[taskId] === score) return database;
  const assessmentKey = getAssessmentKey(workspaceId, studentId);

  return {
    ...database,
    assessments: {
      ...database.assessments,
      [assessmentKey]: {
        ...assessment,
        workspaceId,
        taskScores: {
          ...assessment.taskScores,
          [taskId]: score,
        },
        encryptedTaskScores: assessment.encryptedTaskScores ?? null,
        correctionReview: reviewAfterScoreChange(assessment.correctionReview, taskId, rubricSignature),
        updatedAt: new Date().toISOString(),
      },
    },
    updatedAt: new Date().toISOString(),
  };
};

export const updateStudentCorrectionReview = (
  database: StudentDatabase,
  workspaceId: string,
  studentId: string,
  correctionReview: CorrectionReview,
): StudentDatabase => ({
  ...database,
  assessments: {
    ...database.assessments,
    [getAssessmentKey(workspaceId, studentId)]: {
      ...getStudentAssessment(database, studentId, workspaceId),
      workspaceId,
      correctionReview,
      updatedAt: new Date().toISOString(),
    },
  },
  updatedAt: new Date().toISOString(),
});

/** Stores only an opaque Bogencheck work code; the student name remains in the protected roster. */
export const updateStudentAnswerSheetCode = (
  database: StudentDatabase,
  workspaceId: string,
  studentId: string,
  answerSheetCode: string,
): StudentDatabase => {
  const assessment = getStudentAssessment(database, studentId, workspaceId);
  return {
    ...database,
    assessments: {
      ...database.assessments,
      [getAssessmentKey(workspaceId, studentId)]: {
        ...assessment,
        workspaceId,
        answerSheetCode,
        encryptedAnswerSheetCode: assessment.encryptedAnswerSheetCode ?? null,
        updatedAt: new Date().toISOString(),
      },
    },
    updatedAt: new Date().toISOString(),
  };
};

export const findStudentAssessmentByAnswerSheetCode = (
  database: StudentDatabase,
  workspaceId: string,
  answerSheetCode: string,
) => Object.values(database.assessments).find(
  (assessment) => assessment.workspaceId === workspaceId && assessment.answerSheetCode === answerSheetCode,
) ?? null;

export const scaleTaskScoresForStudents = (
  database: StudentDatabase,
  studentIds: string[],
  workspaceId: string | null,
  taskId: string,
  previousMaxPoints: number,
  nextMaxPoints: number,
): StudentDatabase => {
  if (!Number.isFinite(previousMaxPoints) || previousMaxPoints <= 0) return database;
  if (!Number.isFinite(nextMaxPoints) || nextMaxPoints < 0) return database;
  if (Math.abs(previousMaxPoints - nextMaxPoints) < 0.0001) return database;

  let didChange = false;
  const assessments = { ...database.assessments };

  studentIds.forEach((studentId) => {
    const assessment = getStoredStudentAssessment(database, studentId, workspaceId);
    if (!assessment || !Object.prototype.hasOwnProperty.call(assessment.taskScores, taskId)) return;

    const currentScore = assessment.taskScores[taskId];
    const scaledScore = clamp(snapToPointStep((currentScore / previousMaxPoints) * nextMaxPoints), 0, nextMaxPoints);

    if (Math.abs(currentScore - scaledScore) < 0.0001) return;

    didChange = true;
    assessments[getAssessmentKey(workspaceId, studentId)] = {
      ...assessment,
      workspaceId,
      taskScores: {
        ...assessment.taskScores,
        [taskId]: scaledScore,
      },
      encryptedTaskScores: assessment.encryptedTaskScores ?? null,
      updatedAt: new Date().toISOString(),
    };
  });

  if (!didChange) return database;

  return {
    ...database,
    assessments,
    updatedAt: new Date().toISOString(),
  };
};

export const updateTeacherComment = (
  database: StudentDatabase,
  workspaceId: string | null,
  studentId: string,
  teacherComment: string,
): StudentDatabase => {
  const assessment = getStudentAssessment(database, studentId, workspaceId);
  const assessmentKey = getAssessmentKey(workspaceId, studentId);

  return {
    ...database,
    assessments: {
      ...database.assessments,
      [assessmentKey]: {
        ...assessment,
        workspaceId,
        teacherComment,
        encryptedTaskScores: assessment.encryptedTaskScores ?? null,
        encryptedTeacherComment: assessment.encryptedTeacherComment ?? null,
        encryptedSignatureDataUrl: assessment.encryptedSignatureDataUrl ?? null,
        updatedAt: new Date().toISOString(),
      },
    },
    updatedAt: new Date().toISOString(),
  };
};

export const updateStudentSignature = (
  database: StudentDatabase,
  workspaceId: string | null,
  studentId: string,
  signatureDataUrl: string | null,
): StudentDatabase => {
  const assessment = getStudentAssessment(database, studentId, workspaceId);
  const assessmentKey = getAssessmentKey(workspaceId, studentId);

  return {
    ...database,
    assessments: {
      ...database.assessments,
      [assessmentKey]: {
        ...assessment,
        workspaceId,
        signatureDataUrl,
        encryptedTaskScores: assessment.encryptedTaskScores ?? null,
        encryptedTeacherComment: assessment.encryptedTeacherComment ?? null,
        encryptedSignatureDataUrl: signatureDataUrl ? assessment.encryptedSignatureDataUrl ?? null : null,
        updatedAt: new Date().toISOString(),
      },
    },
    updatedAt: new Date().toISOString(),
  };
};

/** Saves one signature on every report belonging to the current classwork. */
export const updateClassworkSignatures = (
  database: StudentDatabase,
  workspaceId: string | null,
  studentIds: string[],
  signatureDataUrl: string | null,
): StudentDatabase => {
  if (studentIds.length === 0) return database;

  const updatedAt = new Date().toISOString();
  const assessments = { ...database.assessments };

  studentIds.forEach((studentId) => {
    const assessment = getStudentAssessment(database, studentId, workspaceId);
    assessments[getAssessmentKey(workspaceId, studentId)] = {
      ...assessment,
      workspaceId,
      signatureDataUrl,
      encryptedSignatureDataUrl: signatureDataUrl ? assessment.encryptedSignatureDataUrl ?? null : null,
      updatedAt,
    };
  });

  return {
    ...database,
    assessments,
    updatedAt,
  };
};

export const markStudentPrinted = (
  database: StudentDatabase,
  workspaceId: string | null,
  studentId: string,
): StudentDatabase => {
  const assessment = getStudentAssessment(database, studentId, workspaceId);
  const assessmentKey = getAssessmentKey(workspaceId, studentId);

  return {
    ...database,
    assessments: {
      ...database.assessments,
      [assessmentKey]: {
        ...assessment,
        workspaceId,
        printedAt: new Date().toISOString(),
      },
    },
    updatedAt: new Date().toISOString(),
  };
};

export const getStudentGroupKey = (subject: string, className: string) =>
  JSON.stringify([subject, className].map((value) => value.trim().toLocaleLowerCase("de-DE")));

export const createStudentGroup = (subject: string, className: string): StudentGroup => ({
  id: crypto.randomUUID(),
  subject,
  className,
  passwordVerifier: null,
  defaultSignatureDataUrl: null,
  students: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

export const copyStudentGroupForSubject = async (
  source: StudentGroup,
  sourcePassword: string,
  subject: string,
  targetPassword: string,
): Promise<StudentGroup> => {
  if (!subject.trim()) throw new Error("Bitte gib das Fach der neuen Lerngruppe ein.");
  if (!targetPassword.trim()) throw new Error("Bitte vergib ein Passwort für die neue Lerngruppe.");
  if (!sourcePassword || !await verifyPassword(source.passwordVerifier, source.id, sourcePassword)) {
    throw new Error("Bitte entsperre die ursprüngliche Klasse erneut, bevor du sie duplizierst.");
  }

  const copy = createStudentGroup(subject.trim(), source.className);
  copy.passwordVerifier = await createPasswordVerifier(copy.id, targetPassword);
  for (const student of source.students) {
    const fullName = await decryptText(student.encryptedName, sourcePassword, studentNameContext(source.id, student.id));
    const studentId = crypto.randomUUID();
    copy.students.push({
      id: studentId,
      alias: student.alias,
      encryptedName: await encryptText(fullName, targetPassword, studentNameContext(copy.id, studentId)),
      createdAt: new Date().toISOString(),
    });
  }
  return copy;
};

export const addStudentGroup = (database: StudentDatabase, group: StudentGroup): StudentDatabase => ({
  ...database,
  groups: [...database.groups, group],
  updatedAt: new Date().toISOString(),
});

export const renameStudentGroup = (
  database: StudentDatabase,
  groupId: string,
  className: string,
): StudentDatabase => ({
  ...database,
  groups: database.groups.map((group) =>
    group.id === groupId
      ? {
          ...group,
          className,
          updatedAt: new Date().toISOString(),
        }
      : group,
  ),
  updatedAt: new Date().toISOString(),
});

export const upsertStudentGroup = (database: StudentDatabase, group: StudentGroup): StudentDatabase => ({
  ...database,
  groups: database.groups.some((entry) => entry.id === group.id)
    ? database.groups.map((entry) => (entry.id === group.id ? { ...group, updatedAt: new Date().toISOString() } : entry))
    : [...database.groups, { ...group, updatedAt: new Date().toISOString() }],
  updatedAt: new Date().toISOString(),
});

export const addStudentToGroup = (
  database: StudentDatabase,
  groupId: string,
  student: StudentRecord,
): StudentDatabase => ({
  ...database,
  groups: database.groups.map((group) =>
    group.id === groupId
      ? {
          ...group,
          students: [...group.students, student],
          updatedAt: new Date().toISOString(),
        }
      : group,
  ),
  updatedAt: new Date().toISOString(),
});

export const setStudentOrderInGroup = (
  database: StudentDatabase,
  groupId: string,
  orderedStudentIds: string[],
): StudentDatabase => {
  const group = database.groups.find((entry) => entry.id === groupId);
  if (!group) return database;

  const studentById = new Map(group.students.map((student) => [student.id, student]));
  const reorderedStudents = orderedStudentIds
    .map((studentId) => studentById.get(studentId) ?? null)
    .filter((student): student is StudentRecord => student !== null);

  group.students.forEach((student) => {
    if (!orderedStudentIds.includes(student.id)) {
      reorderedStudents.push(student);
    }
  });

  if (
    reorderedStudents.length === group.students.length &&
    reorderedStudents.every((student, index) => student.id === group.students[index]?.id)
  ) {
    return database;
  }

  return {
    ...database,
    groups: database.groups.map((entry) =>
      entry.id !== groupId
        ? entry
        : {
            ...entry,
            students: reorderedStudents,
            updatedAt: new Date().toISOString(),
          },
    ),
    updatedAt: new Date().toISOString(),
  };
};

export const removeStudentFromGroup = (
  database: StudentDatabase,
  groupId: string,
  studentId: string,
): StudentDatabase => {
  const nextAssessments = Object.fromEntries(
    Object.entries(database.assessments).filter(([, assessment]) => assessment.studentId !== studentId),
  );

  return {
    ...database,
    groups: database.groups.map((group) =>
      group.id === groupId
        ? {
            ...group,
            students: group.students.filter((student) => student.id !== studentId),
            updatedAt: new Date().toISOString(),
          }
        : group,
    ),
    assessments: nextAssessments,
    updatedAt: new Date().toISOString(),
  };
};

export const removeStudentGroup = (
  database: StudentDatabase,
  groupId: string,
): StudentDatabase => {
  const group = database.groups.find((entry) => entry.id === groupId);
  if (!group) return database;

  const removedStudentIds = new Set(group.students.map((student) => student.id));
  const nextAssessments = Object.fromEntries(
    Object.entries(database.assessments).filter(([, assessment]) => !removedStudentIds.has(assessment.studentId)),
  );

  return {
    ...database,
    groups: database.groups.filter((entry) => entry.id !== groupId),
    assessments: nextAssessments,
    updatedAt: new Date().toISOString(),
  };
};

export const getStudentGroup = (database: StudentDatabase, groupId: string | null) =>
  database.groups.find((group) => group.id === groupId) ?? null;

export const updateGroupPasswordVerifier = (
  database: StudentDatabase,
  groupId: string,
  passwordVerifier: StudentGroup["passwordVerifier"],
): StudentDatabase => ({
  ...database,
  groups: database.groups.map((group) =>
    group.id === groupId
      ? {
          ...group,
          passwordVerifier,
          updatedAt: new Date().toISOString(),
        }
      : group,
  ),
  updatedAt: new Date().toISOString(),
});

export const updateGroupDefaultSignature = (
  database: StudentDatabase,
  groupId: string,
  defaultSignatureDataUrl: string | null,
): StudentDatabase => ({
  ...database,
  groups: database.groups.map((group) =>
    group.id === groupId
      ? {
          ...group,
          defaultSignatureDataUrl,
          updatedAt: new Date().toISOString(),
        }
      : group,
  ),
  updatedAt: new Date().toISOString(),
});

export const getEffectiveSignatureDataUrl = (
  group: StudentGroup | null,
  assessment: StudentAssessment | null,
) => assessment?.signatureDataUrl ?? group?.defaultSignatureDataUrl ?? null;

export const getStudentRecord = (database: StudentDatabase, studentId: string | null) => {
  if (!studentId) return null;
  for (const group of database.groups) {
    const student = group.students.find((entry) => entry.id === studentId);
    if (student) return student;
  }
  return null;
};

const getStudentGroupIdByStudentId = (database: StudentDatabase, studentId: string) =>
  database.groups.find((group) => group.students.some((student) => student.id === studentId))?.id ?? null;

export const scrubSensitiveAssessmentsForGroups = (database: StudentDatabase, groupIds: string[]): StudentDatabase => {
  if (groupIds.length === 0) return database;
  const targetIds = new Set(groupIds);
  let didChange = false;

  const nextAssessments = Object.fromEntries(
    Object.entries(database.assessments).map(([assessmentKey, assessment]) => {
      const groupId = getStudentGroupIdByStudentId(database, assessment.studentId);
      if (!groupId || !targetIds.has(groupId)) return [assessmentKey, assessment];
      if (Object.keys(assessment.taskScores).length === 0 && !assessment.teacherComment && !assessment.signatureDataUrl && !assessment.answerSheetCode && !assessment.correctionReview && (assessment.participationStatus ?? "present") === "present") {
        return [assessmentKey, assessment];
      }

      didChange = true;
      return [
        assessmentKey,
        {
          ...assessment,
          teacherComment: "",
          taskScores: {},
          signatureDataUrl: null,
          participationStatus: "present",
          answerSheetCode: "",
          correctionReview: undefined,
        },
      ];
    }),
  );

  return didChange ? { ...database, assessments: nextAssessments } : database;
};

export const encryptAndScrubSensitiveAssessmentsForGroups = async (
  database: StudentDatabase,
  passwordByGroupId: Record<string, string>,
): Promise<StudentDatabase> => {
  const targetIds = new Set(Object.keys(passwordByGroupId));
  if (targetIds.size === 0) return database;

  let didChange = false;

  const batches = new Map<string, ReturnType<typeof createEncryptionBatch>>();
  const nextEntries = await Promise.all(
    Object.entries(database.assessments).map(async ([assessmentKey, assessment]) => {
      const groupId = getStudentGroupIdByStudentId(database, assessment.studentId);
      if (!groupId || !targetIds.has(groupId)) return [assessmentKey, assessment] as const;

      const password = passwordByGroupId[groupId];
      if (!password) return [assessmentKey, assessment] as const;

      let batch = batches.get(groupId!);
      if (!batch) { batch = createEncryptionBatch(password); batches.set(groupId!, batch); }
      const encryptField = await batch;

      const encryptedTaskScores = await encryptField(JSON.stringify(assessment.taskScores), assessmentContext(groupId!, assessment.studentId, assessment.workspaceId, "taskScores"));
      const encryptedTeacherComment = await encryptField(assessment.teacherComment, assessmentContext(groupId!, assessment.studentId, assessment.workspaceId, "teacherComment"));
      const encryptedSignatureDataUrl = assessment.signatureDataUrl
        ? await encryptField(assessment.signatureDataUrl, assessmentContext(groupId!, assessment.studentId, assessment.workspaceId, "signatureDataUrl"))
        : null;
      const encryptedParticipationStatus = await encryptField(assessment.participationStatus ?? "present", assessmentContext(groupId!, assessment.studentId, assessment.workspaceId, "participationStatus"));
      const encryptedAnswerSheetCode = await encryptField(assessment.answerSheetCode ?? "", assessmentContext(groupId!, assessment.studentId, assessment.workspaceId, "answerSheetCode"));
      const encryptedCorrectionReview = assessment.correctionReview
        ? await encryptField(JSON.stringify(assessment.correctionReview), assessmentContext(groupId!, assessment.studentId, assessment.workspaceId, "correctionReview"))
        : null;

      didChange = true;
      return [
        assessmentKey,
        {
          ...assessment,
          taskScores: {},
          encryptedTaskScores,
          teacherComment: "",
          signatureDataUrl: null,
          encryptedTeacherComment,
          encryptedSignatureDataUrl,
          encryptedParticipationStatus,
          participationStatus: "present",
          encryptedAnswerSheetCode,
          answerSheetCode: "",
          encryptedCorrectionReview,
          correctionReview: undefined,
        },
      ] as const;
    }),
  );

  return didChange
    ? { ...database, assessments: Object.fromEntries(nextEntries), updatedAt: database.updatedAt }
    : database;
};

export const hydrateSensitiveAssessmentsForGroup = async (
  database: StudentDatabase,
  groupId: string,
  password: string,
): Promise<StudentDatabase> => {
  const group = getStudentGroup(database, groupId);
  if (!group?.passwordVerifier) return database;

  const targetStudentIds = new Set(group.students.map((student) => student.id));
  let didChange = false;
  const decryptField = createDecryptionBatch(password);

  const nextEntries = await Promise.all(
    Object.entries(database.assessments).map(async ([assessmentKey, assessment]) => {
      if (!targetStudentIds.has(assessment.studentId)) return [assessmentKey, assessment] as const;

      let teacherComment = assessment.teacherComment;
      let signatureDataUrl = assessment.signatureDataUrl ?? null;
      let taskScores = assessment.taskScores;
      let participationStatus = assessment.participationStatus ?? "present";
      let answerSheetCode = assessment.answerSheetCode ?? "";
      let correctionReview = assessment.correctionReview;

      if (Object.keys(taskScores).length === 0 && assessment.encryptedTaskScores) {
        const parsedTaskScores = JSON.parse(await decryptField(assessment.encryptedTaskScores, assessmentContext(groupId, assessment.studentId, assessment.workspaceId, "taskScores"))) as Record<string, number>;
        if (!parsedTaskScores || typeof parsedTaskScores !== "object" || Array.isArray(parsedTaskScores) ||
          Object.entries(parsedTaskScores).some(([key, score]) => ["__proto__", "constructor", "prototype"].includes(key) || typeof score !== "number" || !Number.isFinite(score) || score < 0)) {
          throw new Error("Ungültige verschlüsselte Aufgabenpunkte.");
        }
        taskScores = parsedTaskScores;
        didChange = true;
      }

      if (!teacherComment && assessment.encryptedTeacherComment) {
        teacherComment = await decryptField(assessment.encryptedTeacherComment, assessmentContext(groupId, assessment.studentId, assessment.workspaceId, "teacherComment"));
        didChange = true;
      }

      if (!signatureDataUrl && assessment.encryptedSignatureDataUrl) {
        signatureDataUrl = await decryptField(assessment.encryptedSignatureDataUrl, assessmentContext(groupId, assessment.studentId, assessment.workspaceId, "signatureDataUrl"));
        didChange = true;
      }

      if (assessment.encryptedParticipationStatus) {
        const status = await decryptField(assessment.encryptedParticipationStatus, assessmentContext(groupId, assessment.studentId, assessment.workspaceId, "participationStatus"));
        if (!["present", "absent", "excused", "makeup"].includes(status)) throw new Error("Ungültiger verschlüsselter Teilnahmestatus.");
        participationStatus = status as StudentParticipationStatus;
        didChange = true;
      }

      if (!answerSheetCode && assessment.encryptedAnswerSheetCode) {
        answerSheetCode = await decryptField(assessment.encryptedAnswerSheetCode, assessmentContext(groupId, assessment.studentId, assessment.workspaceId, "answerSheetCode"));
        didChange = true;
      }

      if (!correctionReview && assessment.encryptedCorrectionReview) {
        const parsed: unknown = JSON.parse(await decryptField(assessment.encryptedCorrectionReview, assessmentContext(groupId, assessment.studentId, assessment.workspaceId, "correctionReview")));
        if (!isValidCorrectionReviewShape(parsed)) throw new Error("Ungültige Daten der Abschlussprüfung");
        correctionReview = parsed;
        didChange = true;
      }

      return [
        assessmentKey,
        {
          ...assessment,
          taskScores,
          teacherComment,
          signatureDataUrl,
          participationStatus,
          answerSheetCode,
          correctionReview,
        },
      ] as const;
    }),
  );

  return didChange
    ? { ...database, assessments: Object.fromEntries(nextEntries), updatedAt: database.updatedAt }
    : database;
};

export const serializeStudentDatabaseForStorage = async (
  database: StudentDatabase,
  getUnlockedPassword: (groupId: string) => string | null,
): Promise<StudentDatabase> => {
  const studentToGroupId = new Map<string, string>();
  database.groups.forEach((group) => {
    group.students.forEach((student) => {
      studentToGroupId.set(student.id, group.id);
    });
  });

  const batches = new Map<string, ReturnType<typeof createEncryptionBatch>>();
  const nextEntries = await Promise.all(
    Object.entries(database.assessments).map(async ([assessmentKey, assessment]) => {
      const groupId = studentToGroupId.get(assessment.studentId) ?? null;
      const group = groupId ? getStudentGroup(database, groupId) : null;

      if (!group?.passwordVerifier) {
        return [assessmentKey, assessment] as const;
      }

      const unlockedPassword = getUnlockedPassword(group.id);
      if (!unlockedPassword) {
        if (!assessment.encryptedTaskScores && !assessment.encryptedTeacherComment && !assessment.encryptedSignatureDataUrl && !assessment.encryptedParticipationStatus && !assessment.encryptedAnswerSheetCode && !assessment.encryptedCorrectionReview) {
          if (Object.keys(assessment.taskScores).length || assessment.teacherComment || assessment.signatureDataUrl || assessment.answerSheetCode || assessment.correctionReview ||
            (assessment.participationStatus ?? "present") !== "present") {
            throw new Error("Geschützte Klartextbewertungen benötigen vor dem Speichern eine entsperrte Lerngruppe. Die bisherigen Speicherdaten bleiben erhalten.");
          }
          return [assessmentKey, assessment] as const;
        }

        return [
          assessmentKey,
          {
            ...assessment,
            taskScores: {},
            teacherComment: "",
            signatureDataUrl: null,
            participationStatus: "present",
            answerSheetCode: "",
            correctionReview: undefined,
          },
        ] as const;
      }

      let batch = batches.get(groupId!);
      if (!batch) { batch = createEncryptionBatch(unlockedPassword); batches.set(groupId!, batch); }
      const encryptField = await batch;

      const encryptedTaskScores = await encryptField(JSON.stringify(assessment.taskScores), assessmentContext(groupId!, assessment.studentId, assessment.workspaceId, "taskScores"));
      const encryptedTeacherComment = await encryptField(assessment.teacherComment, assessmentContext(groupId!, assessment.studentId, assessment.workspaceId, "teacherComment"));
      const encryptedSignatureDataUrl = assessment.signatureDataUrl
        ? await encryptField(assessment.signatureDataUrl, assessmentContext(groupId!, assessment.studentId, assessment.workspaceId, "signatureDataUrl"))
        : null;
      const encryptedParticipationStatus = await encryptField(assessment.participationStatus ?? "present", assessmentContext(groupId!, assessment.studentId, assessment.workspaceId, "participationStatus"));
      const encryptedAnswerSheetCode = await encryptField(assessment.answerSheetCode ?? "", assessmentContext(groupId!, assessment.studentId, assessment.workspaceId, "answerSheetCode"));
      const encryptedCorrectionReview = assessment.correctionReview
        ? await encryptField(JSON.stringify(assessment.correctionReview), assessmentContext(groupId!, assessment.studentId, assessment.workspaceId, "correctionReview"))
        : null;

      return [
        assessmentKey,
        {
          ...assessment,
          taskScores: {},
          encryptedTaskScores,
          teacherComment: "",
          signatureDataUrl: null,
          encryptedTeacherComment,
          encryptedSignatureDataUrl,
          encryptedParticipationStatus,
          participationStatus: "present",
          encryptedAnswerSheetCode,
          answerSheetCode: "",
          encryptedCorrectionReview,
          correctionReview: undefined,
        },
      ] as const;
    }),
  );

  return {
    ...database,
    assessments: Object.fromEntries(nextEntries),
  };
};
