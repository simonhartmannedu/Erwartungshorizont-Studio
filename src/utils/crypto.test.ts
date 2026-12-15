import { beforeAll, describe, expect, it, vi } from "vitest";
import { assessmentContext, createEncryptionBatch, createPasswordVerifier, decryptText, encryptText, studentNameContext, validateEncryptedText, verifyPassword } from "./crypto";
import legacy from "./__fixtures__/legacyCrypto.json";

beforeAll(() => { Object.assign(globalThis, { window: { crypto: globalThis.crypto, btoa: globalThis.btoa, atob: globalThis.atob } }); });
const password = "Synthetisches V2-Passwort";

describe("Versionierte Verschlüsselung", { timeout: 20_000 }, () => {
  it("liest unabhängig mit Node erzeugte Legacy-Chiffrate und unveränderte Passwörter mit Leerzeichen", async () => {
    const group = legacy.database.groups[0];
    await expect(verifyPassword(group.passwordVerifier, group.id, legacy.password)).resolves.toBe(true);
    await expect(decryptText(group.students[0].encryptedName, legacy.password, studentNameContext(group.id, "legacy-student"))).resolves.toBe("Fiktiv, Testkind Ä");
    await expect(decryptText(group.students[0].encryptedName, legacy.password.trim())).rejects.toThrow();
  });
  it("authentifiziert neue Parameter, Unicode, Leertext und den erwarteten Kontext", async () => {
    for (const text of ["", "Fiktiv, Ä Testkind 🔒"]) {
      const context = studentNameContext("group", "student");
      const cipher = await encryptText(text, password, context);
      expect(cipher).toMatchObject({ cryptoVersion: 2, algorithm: "AES-256-GCM", kdf: "PBKDF2-HMAC-SHA-256", iterations: 600000, tagLength: 128, aadVersion: 1 });
      await expect(decryptText(cipher, password, context)).resolves.toBe(text);
      await expect(decryptText(cipher, "falsch", context)).rejects.toThrow();
      await expect(decryptText(cipher, password, studentNameContext("group", "anderer"))).rejects.toThrow();
      await expect(decryptText(cipher, password)).rejects.toThrow();
    }
  });
  it("weist veränderte Bytes, entfernte Metadaten und manipulierte Versionen zurück", async () => {
    const cipher = await encryptText("test", password);
    for (const field of ["ciphertext", "iv", "salt"] as const) {
      const bytes = Uint8Array.from(atob(cipher[field]), (char) => char.charCodeAt(0)); bytes[0] ^= 1;
      const changed = { ...cipher, [field]: btoa(String.fromCharCode(...bytes)) };
      await expect(decryptText(changed, password)).rejects.toThrow();
    }
    const missingVersion = { ...cipher };
    delete missingVersion.cryptoVersion;
    await expect(decryptText(missingVersion, password)).rejects.toThrow();
    const stripped = { ciphertext: cipher.ciphertext, salt: cipher.salt, iv: cipher.iv };
    await expect(decryptText(stripped, password)).rejects.toThrow();
  });
  it("begrenzt KDF- und Strukturparameter vor jeglicher Schlüsselableitung", async () => {
    const cipher = await encryptText("test", password);
    const derive = vi.spyOn(window.crypto.subtle, "deriveKey");
    try {
      for (const fields of [{ cryptoVersion: 9 }, { cryptoVersion: 1 }, { iterations: 1 }, { iterations: 2147483647 }, { iterations: NaN },
        { algorithm: "AES-CBC" }, { kdf: "scrypt" }, { aadVersion: 0 }, { tagLength: 32 }, { iv: "AA==" }, { salt: "AA==" }, { ciphertext: "!bad" }, { unexpected: true }]) {
        expect(() => validateEncryptedText({ ...cipher, ...fields })).toThrow();
      }
      expect(derive).not.toHaveBeenCalled();
    } finally { derive.mockRestore(); }
  });
  it("bindet Verifier an die Gruppe und Bewertungen an Person, Arbeit und Feld", async () => {
    const verifier = await createPasswordVerifier("group", password);
    await expect(verifyPassword(verifier, "other", password)).resolves.toBe(false);
    const context = assessmentContext("group", "student", "work", "taskScores");
    const cipher = await encryptText('{"task":0}', password, context);
    for (const other of [assessmentContext("other", "student", "work", "taskScores"), assessmentContext("group", "other", "work", "taskScores"), assessmentContext("group", "student", "other", "taskScores"), assessmentContext("group", "student", "work", "teacherComment")]) {
      await expect(decryptText(cipher, password, other)).rejects.toThrow();
    }
  });
  it("verwendet im Schreibbatch einen nicht exportierbaren Schlüssel und immer frische IVs", async () => {
    const derive = vi.spyOn(window.crypto.subtle, "deriveKey");
    try {
      const encrypt = await createEncryptionBatch(password);
      const ciphers = await Promise.all(Array.from({ length: 64 }, () => encrypt("test")));
      expect(derive).toHaveBeenCalledTimes(1);
      const key = await derive.mock.results[0].value;
      expect(key.extractable).toBe(false);
      expect(new Set(ciphers.map((cipher) => cipher.iv)).size).toBe(64);
      expect(new Set(ciphers.map((cipher) => cipher.salt)).size).toBe(1);
      const other = await encryptText("test", password);
      expect(other.salt).not.toBe(ciphers[0].salt);
    } finally { derive.mockRestore(); }
  });
});
