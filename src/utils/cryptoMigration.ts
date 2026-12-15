import type { StudentDatabase } from "../types";
import { createDecryptionBatch, createEncryptionBatch, studentNameContext } from "./crypto";

/**
 * Prepare only after successful full unlock/validation. Never writes to storage.
 * Assessments are upgraded by the existing serializer in the same SQLite snapshot.
 * Re-running this step leaves current names/verifiers untouched.
 */
export const prepareUnlockedGroupCryptoUpgrade = async (database: StudentDatabase, groupId: string, password: string): Promise<StudentDatabase> => {
  const group = database.groups.find((entry) => entry.id === groupId);
  if (!group?.passwordVerifier) return database;
  if (group.passwordVerifier.cryptoVersion === 2 && group.students.every((student) => student.encryptedName.cryptoVersion === 2)) return database;
  const decrypt = createDecryptionBatch(password);
  if (await decrypt(group.passwordVerifier, ["group-verifier", groupId]) !== `group:${groupId}`) throw new Error("Die Lerngruppe konnte nicht verifiziert werden.");
  const names = await Promise.all(group.students.map((student) => decrypt(student.encryptedName, studentNameContext(groupId, student.id))));
  const encrypt = await createEncryptionBatch(password);
  const upgraded = { ...group, passwordVerifier: await encrypt(`group:${groupId}`, ["group-verifier", groupId]),
    students: await Promise.all(group.students.map(async (student, index) => ({ ...student,
      encryptedName: student.encryptedName.cryptoVersion === 2 ? student.encryptedName : await encrypt(names[index], studentNameContext(groupId, student.id)),
    }))) };
  // New encryption verifies plaintext bytes using the operative key before returning.
  return { ...database, groups: database.groups.map((entry) => entry.id === groupId ? upgraded : entry) };
};
