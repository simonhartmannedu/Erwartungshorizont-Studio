import { beforeAll, describe, expect, it } from "vitest";
import legacy from "./__fixtures__/legacyCrypto.json";
import type { StudentDatabase } from "../types";
import { prepareUnlockedGroupCryptoUpgrade } from "./cryptoMigration";
import { hydrateSensitiveAssessmentsForGroup, serializeStudentDatabaseForStorage } from "./students";
import { createEncryptedStudentDatabaseBackup, parseStudentDatabaseBackup } from "./backup";
import { decryptText, studentNameContext } from "./crypto";

beforeAll(() => { Object.assign(globalThis, { window: { crypto: globalThis.crypto, btoa: globalThis.btoa, atob: globalThis.atob } }); });
const original = (): StudentDatabase => structuredClone(legacy.database) as StudentDatabase;

describe("Verlustfreier Formatwechsel", { timeout: 20_000 }, () => {
  it("liest beide historischen Backup-Umschläge ohne Passwortänderung", async () => {
    for (const backup of [legacy.backupV1, legacy.backupV2]) {
      await expect(parseStudentDatabaseBackup(backup, legacy.password)).resolves.toEqual(original());
      await expect(parseStudentDatabaseBackup(backup, "falsch")).rejects.toMatchObject({ code: "BACKUP_DECRYPT_FAILED" });
    }
  });
  it("erhält Nullpunkte, Kommentar, Teilnahme, QR-Zuordnung und IDs im gemischten Roundtrip", async () => {
    const database = original();
    const before = JSON.stringify(database);
    const hydrated = await hydrateSensitiveAssessmentsForGroup(database, "legacy-group", legacy.password);
    const prepared = await prepareUnlockedGroupCryptoUpgrade(hydrated, "legacy-group", legacy.password);
    expect(await prepareUnlockedGroupCryptoUpgrade(prepared, "legacy-group", legacy.password)).toBe(prepared);
    const stored = await serializeStudentDatabaseForStorage(prepared, () => legacy.password);
    expect(stored.groups[0].passwordVerifier?.cryptoVersion).toBe(2);
    expect(stored.groups[0].students[0].encryptedName.cryptoVersion).toBe(2);
    expect(JSON.stringify(stored)).not.toContain("Synthetische Rückmeldung");
    expect(JSON.stringify(stored)).not.toContain("ABCD-EFGH-JKLM");
    const backup = await createEncryptedStudentDatabaseBackup(stored, "Backup-Passwort");
    const restored = await hydrateSensitiveAssessmentsForGroup(await parseStudentDatabaseBackup(backup, "Backup-Passwort"), "legacy-group", legacy.password);
    const assessment = restored.assessments["legacy-work::legacy-student"];
    expect(assessment.taskScores).toEqual({ task: 0 });
    expect(assessment.teacherComment).toBe("Synthetische Rückmeldung");
    expect(assessment.participationStatus).toBe("makeup");
    expect(assessment.answerSheetCode).toBe("ABCD-EFGH-JKLM");
    await expect(decryptText(restored.groups[0].students[0].encryptedName, legacy.password, studentNameContext("legacy-group", "legacy-student"))).resolves.toBe("Fiktiv, Testkind Ä");
    expect(JSON.stringify(database)).toBe(before);
  });
  it("verändert die Quelle bei falschem Passwort oder beschädigten Namen nicht", async () => {
    const database = original(); const before = JSON.stringify(database);
    await expect(prepareUnlockedGroupCryptoUpgrade(database, "legacy-group", "falsch")).rejects.toThrow();
    expect(JSON.stringify(database)).toBe(before);
    database.groups[0].students[0].encryptedName.ciphertext = "AA==";
    const damaged = JSON.stringify(database);
    await expect(prepareUnlockedGroupCryptoUpgrade(database, "legacy-group", legacy.password)).rejects.toThrow();
    expect(JSON.stringify(database)).toBe(damaged);
  });
  it("authentifiziert den Backup-Typ, die Version und den Exportzeitpunkt", async () => {
    const backup = await createEncryptedStudentDatabaseBackup(original(), "Backup-Passwort");
    for (const fields of [{ exportedAt: "anderer Zeitpunkt" }, { version: 1 }]) {
      await expect(parseStudentDatabaseBackup({ ...backup, ...fields }, "Backup-Passwort")).rejects.toMatchObject({ code: "BACKUP_DECRYPT_FAILED" });
    }
  });
  it("lässt bewusst geleerte Kommentare und Punkte nach dem erneuten Entsperren leer", async () => {
    const hydrated = await hydrateSensitiveAssessmentsForGroup(original(), "legacy-group", legacy.password);
    const assessment = hydrated.assessments["legacy-work::legacy-student"];
    assessment.taskScores = {}; assessment.teacherComment = ""; assessment.answerSheetCode = "";
    const stored = await serializeStudentDatabaseForStorage(hydrated, () => legacy.password);
    const restored = await hydrateSensitiveAssessmentsForGroup(stored, "legacy-group", legacy.password);
    expect(restored.assessments["legacy-work::legacy-student"].taskScores).toEqual({});
    expect(restored.assessments["legacy-work::legacy-student"].teacherComment).toBe("");
    expect(restored.assessments["legacy-work::legacy-student"].answerSheetCode).toBe("");
  });
});
