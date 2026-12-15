import { DraftBundle, Exam, ExpectationArchiveEntry, StudentDatabase, ThemeMode, VisualTheme } from "../types";
import { createEmptyExamMeta } from "./exam";
import { createGradeScaleGeneratorSettings } from "./gradeScaleGenerator";
import { createEmptyStudentDatabase, isStudentDatabase } from "./studentDatabase";
import { serializeStudentDatabaseForStorage } from "./students";
import {
  createStoredApplicationData,
  parseStoredApplicationDataJson,
  StoredApplicationDataMigrationError,
} from "../infrastructure/migrations/storedApplicationData";
import { isValidArchiveEntriesShape, isValidDraftBundleShape } from "../infrastructure/validation/persistedData";
import { applicationStorageScope } from "./storageScope";

const DRAFT_KEY = "notenrechner-english-nrw-draft";
const ARCHIVE_KEY = "notenrechner-english-nrw-expectation-archive";
const STUDENT_DATABASE_KEY = "notenrechner-english-nrw-student-database";
const THEME_KEY = "notenrechner-english-nrw-theme";
const VISUAL_THEME_KEY = "notenrechner-english-nrw-visual-theme";

// Demo and productive use are served from the same origin on GitHub Pages. They must not
// share IndexedDB, otherwise opening the demo would make its sample data appear in /app.
const SQLITE_DATABASE_NAME = `ewh-app-storage-${applicationStorageScope}`;
const SQLITE_DATABASE_VERSION = 1;
const SQLITE_OBJECT_STORE = "sqlite";
const SQLITE_BLOB_KEY = "app-storage";
const SQLITE_REVISION_KEY = "app-storage-revision";
const SQLITE_RECOVERY_KEY = "app-storage-before-crypto-v2";

type SqliteDatabase = import("sql.js").Database;

export class StorageWriteConflictError extends Error {
  constructor() {
    super("Der lokale Datenstand wurde in einem anderen geöffneten Tab geändert.");
    this.name = "StorageWriteConflictError";
  }
}

type StorageFailureListener = (error: unknown) => void;
const storageFailureListeners = new Set<StorageFailureListener>();

export const subscribeToStorageFailures = (listener: StorageFailureListener) => {
  storageFailureListeners.add(listener);
  return () => {
    storageFailureListeners.delete(listener);
  };
};

const reportStorageFailure = (error: unknown) => {
  storageFailureListeners.forEach((listener) => listener(error));
};

const normalizeExamDraft = (exam: Exam): Exam => ({
  ...exam,
  id: exam.id || crypto.randomUUID(),
  meta: {
        ...createEmptyExamMeta(),
        ...(exam.meta ?? {}),
  },
  gradeScale: {
    ...exam.gradeScale,
    id: exam.gradeScale.id || crypto.randomUUID(),
    mode: exam.gradeScale.mode === "points" ? "points" : "percentage",
    generator: {
      ...createGradeScaleGeneratorSettings(),
      ...exam.gradeScale.generator,
      // Accept older persisted values and normalize them into the current source enum.
      source:
        ((exam.gradeScale.generator as { source?: string } | undefined)?.source === "notengenerator" ||
          (exam.gradeScale.generator as { source?: string } | undefined)?.source === "rotering")
          ? "notengenerator"
          : "manual",
      accumulationMode:
        exam.gradeScale.generator?.accumulationMode === "top" ||
        exam.gradeScale.generator?.accumulationMode === "bottom"
          ? exam.gradeScale.generator.accumulationMode
          : "middle",
      recommendedStage:
        exam.gradeScale.generator?.recommendedStage === "sek1" ||
        exam.gradeScale.generator?.recommendedStage === "sek2"
          ? exam.gradeScale.generator.recommendedStage
          : null,
    },
    bands: exam.gradeScale.bands.map((band) => ({
      ...band,
      id: band.id || crypto.randomUUID(),
    })),
  },
  sections: exam.sections.map((section) => ({
    ...section,
    id: section.id || crypto.randomUUID(),
    tasks: section.tasks.map((task) => ({
      ...task,
      id: task.id || crypto.randomUUID(),
    })),
  })),
  printSettings: {
    showExpectations: exam.printSettings?.showExpectations ?? true,
    showTeacherComment: exam.printSettings?.showTeacherComment ?? true,
    compactRows: exam.printSettings?.compactRows ?? false,
    showWeightedOverview: exam.printSettings?.showWeightedOverview ?? false,
  },
});

const normalizeWorkspaceVersion = (version: { id?: string; savedAt?: string; exam: Exam }) => ({
  id: typeof version.id === "string" && version.id.trim().length > 0 ? version.id : crypto.randomUUID(),
  savedAt:
    typeof version.savedAt === "string" && version.savedAt.trim().length > 0
      ? version.savedAt
      : new Date().toISOString(),
  exam: normalizeExamDraft(version.exam),
});

const isDraftBundle = (value: unknown): value is DraftBundle => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<DraftBundle>;
  return (
    typeof candidate.activeWorkspaceId === "string" &&
    Array.isArray(candidate.workspaces) &&
    candidate.workspaces.every(
      (workspace) =>
        workspace &&
        typeof workspace === "object" &&
        typeof workspace.id === "string" &&
        typeof workspace.label === "string" &&
        (typeof workspace.activeArchiveEntryId === "string" || workspace.activeArchiveEntryId === null) &&
        (typeof workspace.assignedGroupId === "string" ||
          workspace.assignedGroupId === null ||
          workspace.assignedGroupId === undefined) &&
        (typeof (workspace as { updatedAt?: unknown }).updatedAt === "string" ||
          (workspace as { updatedAt?: unknown }).updatedAt === undefined) &&
        (Array.isArray((workspace as { versions?: unknown[] }).versions) ||
          (workspace as { versions?: unknown[] }).versions === undefined) &&
        typeof workspace.exam === "object" &&
        workspace.exam !== null,
    )
  );
};

const isLegacyExam = (value: unknown): value is Exam =>
  Boolean(value) &&
  typeof value === "object" &&
  Array.isArray((value as Partial<Exam>).sections) &&
  Boolean((value as Partial<Exam>).gradeScale) &&
  typeof (value as Partial<Exam>).gradeScale === "object" &&
  Array.isArray((value as Partial<Exam>).gradeScale?.bands);

type LegacyArchiveEntry = Omit<ExpectationArchiveEntry, "examId" | "subject" | "course" | "teacher" | "examSnapshot"> &
  Partial<Pick<ExpectationArchiveEntry, "examId" | "subject" | "course" | "teacher">> & {
    examSnapshot: Exam;
  };

const isLegacyArchiveEntry = (value: unknown): value is LegacyArchiveEntry => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<LegacyArchiveEntry>;

  return (
    typeof candidate.id === "string" &&
    typeof candidate.examTitle === "string" &&
    typeof candidate.schoolYear === "string" &&
    typeof candidate.gradeLevel === "string" &&
    typeof candidate.examDate === "string" &&
    typeof candidate.sectionCount === "number" &&
    Number.isFinite(candidate.sectionCount) &&
    typeof candidate.totalMaxPoints === "number" &&
    Number.isFinite(candidate.totalMaxPoints) &&
    typeof candidate.expectationCount === "number" &&
    Number.isFinite(candidate.expectationCount) &&
    typeof candidate.summaryText === "string" &&
    typeof candidate.createdAt === "string" &&
    isLegacyExam(candidate.examSnapshot)
  );
};

const invalidStoredPayload = (message: string) =>
  new StoredApplicationDataMigrationError("STORAGE_PAYLOAD_INVALID", message);

export const parseDraftBundle = (raw: string | null): DraftBundle | null => {
  if (!raw) return null;
  try {
    const parsed = parseStoredApplicationDataJson<unknown>(raw).payload;
    if (isDraftBundle(parsed)) {
      const workspaces = parsed.workspaces.map((workspace) => ({
        ...workspace,
        exam: normalizeExamDraft(workspace.exam),
        assignedGroupId:
          typeof workspace.assignedGroupId === "string" || workspace.assignedGroupId === null
            ? workspace.assignedGroupId
            : null,
        setupCompletedAt:
          typeof workspace.setupCompletedAt === "string" || workspace.setupCompletedAt === null
            ? workspace.setupCompletedAt
            : null,
        updatedAt:
          typeof workspace.updatedAt === "string" && workspace.updatedAt.trim().length > 0
            ? workspace.updatedAt
            : new Date().toISOString(),
        versions: Array.isArray(workspace.versions)
          ? workspace.versions
              .filter(
                (version) =>
                  Boolean(version) &&
                  typeof version === "object" &&
                  "exam" in version &&
                  typeof version.exam === "object" &&
                  version.exam !== null,
              )
              .map((version) => normalizeWorkspaceVersion(version as { id?: string; savedAt?: string; exam: Exam }))
          : [],
      }));
      const activeWorkspaceId =
        workspaces.some((workspace) => workspace.id === parsed.activeWorkspaceId)
          ? parsed.activeWorkspaceId
          : workspaces[0]?.id ?? "";
      const normalizedBundle = workspaces.length > 0 ? { activeWorkspaceId, workspaces } : null;
      if (normalizedBundle && !isValidDraftBundleShape(normalizedBundle)) {
        throw invalidStoredPayload("Die gespeicherten Klassenarbeiten enthalten ungültige Felder.");
      }
      return normalizedBundle;
    }

    if (!isLegacyExam(parsed)) {
      throw invalidStoredPayload("Die gespeicherten Klassenarbeiten haben kein unterstütztes Datenformat.");
    }

    const migratedBundle = {
      activeWorkspaceId: "migrated-workspace",
      workspaces: [
        {
          id: "migrated-workspace",
          label: "Klassenarbeit 1",
          exam: normalizeExamDraft(parsed as Exam),
          activeArchiveEntryId: null,
          assignedGroupId: null,
          setupCompletedAt: null,
          updatedAt: new Date().toISOString(),
          versions: [],
        },
      ],
    };
    if (!isValidDraftBundleShape(migratedBundle)) {
      throw invalidStoredPayload("Die migrierten Klassenarbeiten enthalten ungültige Felder.");
    }
    return migratedBundle;
  } catch (error) {
    if (error instanceof StoredApplicationDataMigrationError) throw error;
    throw invalidStoredPayload("Die gespeicherten Klassenarbeiten konnten nicht sicher gelesen werden.");
  }
};

export const parseArchiveEntries = (raw: string | null): ExpectationArchiveEntry[] => {
  if (!raw) return [];
  try {
    const parsed = parseStoredApplicationDataJson<unknown>(raw).payload;
    if (!Array.isArray(parsed) || !parsed.every(isLegacyArchiveEntry)) {
      throw invalidStoredPayload("Das gespeicherte Erwartungshorizont-Archiv hat kein unterstütztes Datenformat.");
    }
    const normalizedEntries = parsed.map((entry) => ({
      ...entry,
      examSnapshot: normalizeExamDraft(entry.examSnapshot),
      examId: entry.examId ?? entry.examSnapshot.id,
      subject: entry.subject ?? entry.examSnapshot.meta.subject ?? "",
      course: entry.course ?? entry.examSnapshot.meta.course ?? "",
      teacher: entry.teacher ?? entry.examSnapshot.meta.teacher ?? "",
    }));
    if (!isValidArchiveEntriesShape(normalizedEntries)) {
      throw invalidStoredPayload("Das gespeicherte Erwartungshorizont-Archiv enthält ungültige Felder.");
    }
    return normalizedEntries;
  } catch (error) {
    if (error instanceof StoredApplicationDataMigrationError) throw error;
    throw invalidStoredPayload("Das gespeicherte Erwartungshorizont-Archiv konnte nicht sicher gelesen werden.");
  }
};

export const parseStudentDatabaseState = (raw: string | null): StudentDatabase => {
  if (!raw) return createEmptyStudentDatabase();
  try {
    const parsed = parseStoredApplicationDataJson<unknown>(raw).payload;
    if (!isStudentDatabase(parsed)) {
      throw invalidStoredPayload("Die gespeicherte Schülerdatenbank hat kein unterstütztes Datenformat.");
    }
    return parsed;
  } catch (error) {
    if (error instanceof StoredApplicationDataMigrationError) throw error;
    throw invalidStoredPayload("Die gespeicherte Schülerdatenbank konnte nicht sicher gelesen werden.");
  }
};

const openIndexedDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(SQLITE_DATABASE_NAME, SQLITE_DATABASE_VERSION);

    request.onerror = () => reject(request.error ?? new Error("IndexedDB konnte nicht geöffnet werden."));
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(SQLITE_OBJECT_STORE)) {
        database.createObjectStore(SQLITE_OBJECT_STORE);
      }
    };
  });

const runRequest = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onerror = () => reject(request.error ?? new Error("IndexedDB-Anfrage fehlgeschlagen."));
    request.onsuccess = () => resolve(request.result);
  });

const waitForTransaction = (transaction: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    transaction.onerror = () => reject(transaction.error ?? new Error("IndexedDB-Transaktion fehlgeschlagen."));
    transaction.onabort = () => reject(transaction.error ?? new Error("IndexedDB-Transaktion wurde abgebrochen."));
    transaction.oncomplete = () => resolve();
  });

const readPersistedDatabaseSnapshot = async () => {
  const database = await openIndexedDb();
  try {
    const transaction = database.transaction(SQLITE_OBJECT_STORE, "readonly");
    const store = transaction.objectStore(SQLITE_OBJECT_STORE);
    const [blob, revisionValue] = await Promise.all([
      runRequest(store.get(SQLITE_BLOB_KEY)),
      runRequest(store.get(SQLITE_REVISION_KEY)),
    ]);
    await waitForTransaction(transaction);
    const bytes = blob instanceof Uint8Array ? blob : blob instanceof ArrayBuffer ? new Uint8Array(blob) : null;
    const revision = typeof revisionValue === "number" && Number.isSafeInteger(revisionValue) && revisionValue >= 0
      ? revisionValue
      : 0;
    return { bytes, revision };
  } finally {
    database.close();
  }
};

const writePersistedDatabaseBlob = async (bytes: Uint8Array, expectedRevision: number | null): Promise<number> => {
  const database = await openIndexedDb();
  try {
    // Queue follow-up requests inside IDB callbacks. No await boundaries while
    // this transaction is active (including Firefox/Safari event lifetimes).
    return await new Promise<number>((resolve, reject) => {
      const transaction = database.transaction(SQLITE_OBJECT_STORE, "readwrite");
      const store = transaction.objectStore(SQLITE_OBJECT_STORE);
      let failure: unknown = null;
      let nextRevision = 0;
      transaction.oncomplete = () => resolve(nextRevision);
      transaction.onerror = () => reject(failure ?? transaction.error ?? new Error("IndexedDB-Transaktion fehlgeschlagen."));
      transaction.onabort = () => reject(failure ?? transaction.error ?? new Error("IndexedDB-Transaktion wurde abgebrochen."));
      const abort = (error: unknown) => { failure = error; transaction.abort(); };
      const write = () => {
        try {
          store.put(bytes, SQLITE_BLOB_KEY);
          store.put(nextRevision, SQLITE_REVISION_KEY);
          const verification = store.get(SQLITE_BLOB_KEY);
          verification.onsuccess = () => {
            const saved = verification.result;
            if (!(saved instanceof Uint8Array) || saved.length !== bytes.length || saved.some((byte, index) => byte !== bytes[index])) {
              abort(Object.assign(new Error("Die gespeicherten Daten konnten nicht verifiziert werden."), { name: "StorageVerificationError" }));
            }
          };
        } catch (error) { abort(error); }
      };
      const revision = store.get(SQLITE_REVISION_KEY);
      revision.onsuccess = () => {
        try {
          const currentRevision = typeof revision.result === "number" && Number.isSafeInteger(revision.result) && revision.result >= 0 ? revision.result : 0;
          if (expectedRevision !== null && currentRevision !== expectedRevision) { abort(new StorageWriteConflictError()); return; }
          if (currentRevision >= Number.MAX_SAFE_INTEGER) { abort(new Error("Die Speicherrevision ist ausgeschöpft.")); return; }
          nextRevision = currentRevision + 1;
          const recovery = store.get(SQLITE_RECOVERY_KEY);
          recovery.onsuccess = () => {
            if (recovery.result !== undefined) { write(); return; }
            const original = store.get(SQLITE_BLOB_KEY);
            original.onsuccess = () => {
              try {
                // Preserve exact original bytes; never decrypt the recovery copy.
                if (original.result !== undefined) store.put(original.result, SQLITE_RECOVERY_KEY);
                write();
              } catch (error) { abort(error); }
            };
          };
        } catch (error) { abort(error); }
      };
    });
  } finally { database.close(); }
};

const readStoredValue = (database: SqliteDatabase, key: string) => {
  const statement = database.prepare("SELECT value FROM app_state WHERE key = ?");
  try {
    statement.bind([key]);
    if (!statement.step()) return null;

    const row = statement.getAsObject() as { value?: unknown };
    return typeof row.value === "string" ? row.value : null;
  } finally {
    statement.free();
  }
};

const writeStoredValue = (database: SqliteDatabase, key: string, value: string) => {
  database.run(
    `INSERT INTO app_state (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [key, value, new Date().toISOString()],
  );
};

let databasePromise: Promise<SqliteDatabase> | null = null;
let createDatabase: ((bytes: Uint8Array) => SqliteDatabase) | null = null;
let writeQueue = Promise.resolve();
let latestStudentSaveRequest = 0;
let persistedRevision: number | null = null;
let writeFailure: unknown = null;

const getDatabase = () => {
  if (!databasePromise) {
    databasePromise = (async () => {
      const [{ default: initSqlJs }, { default: wasmUrl }] = await Promise.all([
        import("sql.js"),
        import("sql.js/dist/sql-wasm.wasm?url"),
      ]);
      const SQL = await initSqlJs({
        locateFile: () => wasmUrl,
      });
      createDatabase = (bytes) => new SQL.Database(bytes);

      const persistedSnapshot = await readPersistedDatabaseSnapshot();
      persistedRevision = persistedSnapshot.revision;
      const database = persistedSnapshot.bytes ? new SQL.Database(persistedSnapshot.bytes) : new SQL.Database();

      database.run(
        `CREATE TABLE IF NOT EXISTS app_state (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`,
      );

      // Earlier installations used these exact localStorage keys. Only read them
      // when no IndexedDB snapshot exists; never resurrect deleted data in an existing DB.
      // Keep the original entries as a recovery source instead of deleting them.
      if (!persistedSnapshot.bytes) {
        for (const key of [DRAFT_KEY, ARCHIVE_KEY, STUDENT_DATABASE_KEY]) {
          const legacyValue = window.localStorage.getItem(key);
          if (legacyValue !== null) writeStoredValue(database, key, legacyValue);
        }
      }

      return database;
    })();
  }

  return databasePromise;
};

const enqueueWrite = (operation: (database: SqliteDatabase) => void | Promise<void>) => {
  const nextWrite = writeQueue.then(async () => {
    if (writeFailure) throw writeFailure;
    const database = await getDatabase();
    if (!createDatabase || persistedRevision === null) throw new Error("Der lokale Speicherstand wurde nicht initialisiert.");
    // Crypto runs on a private SQLite copy before opening the IndexedDB transaction.
    // Failed writes must never leak changes into subsequent saves.
    const candidate = createDatabase(database.export());
    try {
      await operation(candidate);
      persistedRevision = await writePersistedDatabaseBlob(candidate.export(), persistedRevision);
      databasePromise = Promise.resolve(candidate);
      database.close();
    } catch (error) {
      candidate.close();
      throw error;
    }
  });

  const handledWrite = nextWrite.catch((error: unknown) => {
    writeFailure = error;
    console.error("EWH_STORAGE_WRITE_FAILED", error instanceof Error ? error.name : "UnknownError");
    reportStorageFailure(error);
  });
  writeQueue = handledWrite;
  return nextWrite;
};

export const loadDraft = async (): Promise<DraftBundle | null> => {
  const database = await getDatabase();
  return parseDraftBundle(readStoredValue(database, DRAFT_KEY));
};

export const saveDraft = (draftBundle: DraftBundle) =>
  enqueueWrite((database) => {
    writeStoredValue(database, DRAFT_KEY, JSON.stringify(createStoredApplicationData(draftBundle)));
  });

export const loadExpectationArchive = async (): Promise<ExpectationArchiveEntry[]> => {
  const database = await getDatabase();
  return parseArchiveEntries(readStoredValue(database, ARCHIVE_KEY));
};

export const saveExpectationArchive = (entries: ExpectationArchiveEntry[]) =>
  enqueueWrite((database) => {
    writeStoredValue(database, ARCHIVE_KEY, JSON.stringify(createStoredApplicationData(entries)));
  });

export const loadStudentDatabase = async (): Promise<StudentDatabase> => {
  const database = await getDatabase();
  return parseStudentDatabaseState(readStoredValue(database, STUDENT_DATABASE_KEY));
};

export const saveStudentDatabase = (
  databaseState: StudentDatabase,
  getUnlockedPassword?: (groupId: string) => string | null,
) => {
  const request = ++latestStudentSaveRequest;
  return enqueueWrite(async (database) => {
    // Each request is a complete immutable snapshot. Superseded requests that
    // have not started can skip expensive encryption; the latest stays queued.
    if (request !== latestStudentSaveRequest) return;
    const serializedState = getUnlockedPassword
      ? await serializeStudentDatabaseForStorage(databaseState, getUnlockedPassword)
      : databaseState;
    writeStoredValue(database, STUDENT_DATABASE_KEY, JSON.stringify(createStoredApplicationData(serializedState)));
  });
};

export const loadTheme = (): ThemeMode => {
  const raw = window.localStorage.getItem(THEME_KEY);
  return raw === "dark" ? "dark" : "light";
};

export const saveTheme = (theme: ThemeMode) => {
  window.localStorage.setItem(THEME_KEY, theme);
};

export const loadVisualTheme = (): VisualTheme => {
  const raw = window.localStorage.getItem(VISUAL_THEME_KEY);
  switch (raw) {
    case "pdf-report":
    case "earth-paper":
    case "nrw-trikolore":
    case "waldmeister-schorle":
    case "blaubeer-pommesbude":
    case "flieder-feierabend":
    case "beamtensalon":
    case "barrierefrei":
    case "video-tutorial":
    case "kreidestaub-kaffein":
    case "overheadprojektor-3000":
    case "kopierer-0758":
      return raw;
    default:
      return "video-tutorial";
  }
};

export const saveVisualTheme = (theme: VisualTheme) => {
  window.localStorage.setItem(VISUAL_THEME_KEY, theme);
};
