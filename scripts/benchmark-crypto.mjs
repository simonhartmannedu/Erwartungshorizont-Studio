// Local Node/Web Crypto measurement; does not emulate tablets, phones or school hardware.
import { performance } from 'node:perf_hooks';
import { createEncryptionBatch, createDecryptionBatch, encryptText, decryptText } from '../src/utils/crypto.ts';
globalThis.window = { crypto: globalThis.crypto, btoa: globalThis.btoa, atob: globalThis.atob };
const password = 'Synthetisches Benchmark-Passwort';
const measure = async (label, action) => {
  const start = performance.now();
  const result = await action();
  process.stdout.write(`${label}: ${(performance.now() - start).toFixed(1)} ms\n`);
  return result;
};
const cipher = await measure('V2 einzelnes Feld verschlüsseln', () => encryptText('Synthetischer Text', password));
await measure('V2 einzelnes Feld entschlüsseln', () => decryptText(cipher, password));
const fields = await measure('30 Personen x 6 Felder im Schreibbatch', async () => {
  const encrypt = await createEncryptionBatch(password);
  return Promise.all(Array.from({ length: 180 }, (_, index) => encrypt(JSON.stringify({ index, points: 0 }), ['benchmark', index])));
});
await measure('30 Personen x 6 Felder im Lesebatch', async () => {
  const decrypt = createDecryptionBatch(password);
  await Promise.all(fields.map((value, index) => decrypt(value, ['benchmark', index])));
});
const large = 'Synthetischer Backupinhalt. '.repeat(400000);
const backup = await measure('V2 Backup ca. 10 MB verschlüsseln', () => encryptText(large, password));
await measure('V2 Backup ca. 10 MB entschlüsseln', () => decryptText(backup, password));
