import type { EncryptedText } from "../types";

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
export const LEGACY_PBKDF2_ITERATIONS = 250_000;
export const CURRENT_PBKDF2_ITERATIONS = 600_000;
const metadataKeys = ["cryptoVersion", "algorithm", "kdf", "iterations", "tagLength", "aadVersion"];
const legacyKeys = ["ciphertext", "iv", "salt"];
const MAX_CIPHERTEXT_BASE64_LENGTH = 256 * 1024 * 1024;
export type CryptoContext = readonly (string | number | null)[];
const genericContext: CryptoContext = ["text"];
export const studentNameContext = (groupId: string, studentId: string): CryptoContext => ["student-name", groupId, studentId];
export const assessmentContext = (groupId: string, studentId: string, workspaceId: string | null | undefined, field: string): CryptoContext =>
  ["assessment", groupId, studentId, workspaceId ?? null, field];

export class CryptoFormatError extends Error {
  constructor(message = "Das Verschlüsselungsformat ist ungültig oder wird nicht unterstützt.") {
    super(message);
    this.name = "CryptoFormatError";
  }
}

/** No decoding or key derivation. Historical bytes can be preserved even if damaged. */
export const hasSupportedCryptoMetadata = (value: unknown): value is EncryptedText => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  if (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) return false;
  const record = value as Record<string, unknown>;
  if (!legacyKeys.every((key) => Object.prototype.hasOwnProperty.call(record, key) && typeof record[key] === "string")) return false;
  if (!("cryptoVersion" in record)) return Object.keys(record).every((key) => legacyKeys.includes(key)) &&
    metadataKeys.every((key) => !(key in record));
  return Object.keys(record).every((key) => [...legacyKeys, ...metadataKeys].includes(key)) &&
    record.cryptoVersion === 2 && record.algorithm === "AES-256-GCM" && record.kdf === "PBKDF2-HMAC-SHA-256" &&
    record.iterations === CURRENT_PBKDF2_ITERATIONS && record.tagLength === 128 && record.aadVersion === 1;
};

const toBuffer = (bytes: Uint8Array): BufferSource => bytes as unknown as BufferSource;
const toBase64 = (bytes: Uint8Array) => {
  const chunks: string[] = [];
  for (let offset = 0; offset < bytes.length; offset += 32768) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 32768)));
  }
  return window.btoa(chunks.join(""));
};
const fromBase64 = (value: string, minBytes: number, maxBytes: number) => {
  if (value.length < 4 || value.length > Math.ceil(maxBytes / 3) * 4 || value.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) throw new CryptoFormatError();
  let bytes: Uint8Array;
  try {
    const binary = window.atob(value);
    bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  }
  catch { throw new CryptoFormatError(); }
  // Validate canonical padding bits using only the final base64 quantum.
  if (bytes.length < minBytes || bytes.length > maxBytes || toBase64(bytes.subarray(bytes.length - (bytes.length % 3 || 3))) !== value.slice(-4)) throw new CryptoFormatError();
  return bytes;
};

const decodeEncryptedText = (value: unknown) => {
  if (!hasSupportedCryptoMetadata(value)) throw new CryptoFormatError();
  const salt = fromBase64(value.salt, 16, 16);
  const iv = fromBase64(value.iv, 12, 12);
  if (value.ciphertext.length > MAX_CIPHERTEXT_BASE64_LENGTH) throw new CryptoFormatError("Der verschlüsselte Datensatz ist zu groß.");
  const ciphertext = fromBase64(value.ciphertext, 16, MAX_CIPHERTEXT_BASE64_LENGTH * 3 / 4);
  return { value, salt, iv, ciphertext };
};

export const validateEncryptedText = (value: unknown): EncryptedText => decodeEncryptedText(value).value;

const deriveKey = async (passphrase: string, salt: Uint8Array, iterations: number) => {
  const bytes = encoder.encode(passphrase);
  try {
    const material = await window.crypto.subtle.importKey("raw", toBuffer(bytes), "PBKDF2", false, ["deriveKey"]);
    return await window.crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: toBuffer(salt), iterations, hash: "SHA-256" },
      material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"],
    );
  } finally { bytes.fill(0); }
};

/** Fixed tuple order; context comes from the caller, never from the ciphertext. */
const aad = (context: CryptoContext) => {
  if (!Array.isArray(context) || context.some((entry) => entry !== null && typeof entry !== "string" &&
    !(typeof entry === "number" && Number.isSafeInteger(entry)))) throw new CryptoFormatError("Ungültiger Verschlüsselungskontext.");
  return encoder.encode(JSON.stringify(["ewh-studio", 2, "AES-256-GCM", "PBKDF2-HMAC-SHA-256", CURRENT_PBKDF2_ITERATIONS, 128, 1, context]));
};

/** One non-exportable key per short-lived write batch; never cached globally or persisted. */
export const createEncryptionBatch = async (passphrase: string) => {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(passphrase, salt, CURRENT_PBKDF2_ITERATIONS);
  return async (value: string, context: CryptoContext = genericContext): Promise<EncryptedText> => {
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const plaintext = encoder.encode(value);
    try {
      const params = { name: "AES-GCM", iv: toBuffer(iv), tagLength: 128, additionalData: toBuffer(aad(context)) };
      const ciphertext = await window.crypto.subtle.encrypt(
        params, key, toBuffer(plaintext),
      );
      const verified = new Uint8Array(await window.crypto.subtle.decrypt(params, key, ciphertext));
      try {
        if (verified.length !== plaintext.length || verified.some((byte, index) => byte !== plaintext[index])) throw new Error("Die Verschlüsselung konnte nicht verifiziert werden.");
      } finally { verified.fill(0); }
      return { cryptoVersion: 2, algorithm: "AES-256-GCM", kdf: "PBKDF2-HMAC-SHA-256", iterations: CURRENT_PBKDF2_ITERATIONS,
        tagLength: 128, aadVersion: 1, ciphertext: toBase64(new Uint8Array(ciphertext)), iv: toBase64(iv), salt: toBase64(salt) };
    } finally { plaintext.fill(0); }
  };
};

export const encryptText = async (value: string, passphrase: string, context: CryptoContext = genericContext): Promise<EncryptedText> =>
  (await createEncryptionBatch(passphrase))(value, context);

export const createDecryptionBatch = (passphrase: string) => {
  const keys = new Map<string, Promise<CryptoKey>>();
  return async (input: EncryptedText, context: CryptoContext = genericContext) => {
    const { value, salt, iv, ciphertext } = decodeEncryptedText(input);
    const iterations = value.cryptoVersion === 2 ? CURRENT_PBKDF2_ITERATIONS : LEGACY_PBKDF2_ITERATIONS;
    const keyId = `${iterations}:${value.salt}`;
    let pendingKey = keys.get(keyId);
    if (!pendingKey) { pendingKey = deriveKey(passphrase, salt, iterations); keys.set(keyId, pendingKey); }
    const key = await pendingKey;
    const plaintext = new Uint8Array(await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: toBuffer(iv), tagLength: 128, ...(value.cryptoVersion === 2 ? { additionalData: toBuffer(aad(context)) } : {}) },
      key, toBuffer(ciphertext),
    ));
    try { return decoder.decode(plaintext); }
    finally { plaintext.fill(0); }
  };
};

export const decryptText = (input: EncryptedText, passphrase: string, context: CryptoContext = genericContext) =>
  createDecryptionBatch(passphrase)(input, context);

export const createPasswordVerifier = (groupId: string, passphrase: string) =>
  encryptText(`group:${groupId}`, passphrase, ["group-verifier", groupId]);

export const verifyPassword = async (verifier: EncryptedText | null, groupId: string, passphrase: string) => {
  if (!verifier) return false;
  try { return await decryptText(verifier, passphrase, ["group-verifier", groupId]) === `group:${groupId}`; }
  catch { return false; }
};
