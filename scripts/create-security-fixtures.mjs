// Reproducible SYNTHETIC test data only. Fixed salts/IVs MUST NOT be used in the app.
import { pbkdf2Sync, createCipheriv } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const password = '  Synthetisches Testpasswort Ä  ';
const encrypt = (text, seed) => {
  const salt = Buffer.alloc(16, seed), iv = Buffer.alloc(12, seed + 1);
  const key = pbkdf2Sync(password, salt, 250000, 32, 'sha256');
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const bytes = Buffer.concat([cipher.update(text, 'utf8'), cipher.final(), cipher.getAuthTag()]);
  return { ciphertext: bytes.toString('base64'), iv: iv.toString('base64'), salt: salt.toString('base64') };
};
const database = { version: 1, groups: [{ id: 'legacy-group', subject: 'Testfach', className: 'TEST',
  passwordVerifier: encrypt('group:legacy-group', 1), students: [{ id: 'legacy-student', alias: 'TEST-01',
    encryptedName: encrypt('Fiktiv, Testkind Ä', 3), createdAt: '2025-01-01' }], createdAt: '2025-01-01', updatedAt: '2025-01-01' }],
  assessments: { 'legacy-work::legacy-student': { workspaceId: 'legacy-work', studentId: 'legacy-student', taskScores: {},
    encryptedTaskScores: encrypt('{"task":0}', 5), teacherComment: '', encryptedTeacherComment: encrypt('Synthetische Rückmeldung', 7),
    encryptedParticipationStatus: encrypt('makeup', 9), encryptedAnswerSheetCode: encrypt('ABCD-EFGH-JKLM', 11), updatedAt: '2025-01-01', printedAt: null } }, updatedAt: '2025-01-01' };
writeFileSync(new URL('../src/utils/__fixtures__/legacyCrypto.json', import.meta.url), JSON.stringify({ password, database,
  backupV1: { kind: 'ewh-student-database-backup', version: 1, exportedAt: '2025-01-01', payload: encrypt(JSON.stringify(database), 13) },
  backupV2: { kind: 'ewh-student-database-backup', version: 2, exportedAt: '2025-01-01', payload: encrypt(JSON.stringify({ schemaVersion: 2, payload: database }), 15) } }, null, 2) + '\n');
