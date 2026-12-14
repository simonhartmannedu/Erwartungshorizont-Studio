import { decodeCorrectionQr, QR_CORRECTION_PREFIX } from "./qrCorrection";

export interface QrSubmissionPage {
  page: number;
  workCode: string | null;
  source: "qr" | "text" | "unresolved";
  issue?: "missing" | "foreign" | "ambiguous";
}
export interface QrSubmissionIndex {
  pages: QrSubmissionPage[];
}

/** Read only exact prepared IDs; never infer ownership from neighbouring pages. */
export const resolveSubmissionPage = (page: number, qrValues: string[], text: string, examRef: string, workCodes: string[]): QrSubmissionPage => {
  const allowed = new Set(workCodes);
  const decoded = qrValues.map((value) => decodeCorrectionQr(value, examRef));
  if (qrValues.some((value, index) => (value.startsWith(QR_CORRECTION_PREFIX) || value.startsWith("EWH-BOGENCHECK:")) && (!decoded[index] || !allowed.has(decoded[index]!)))) {
    return { page, workCode: null, source: "unresolved", issue: "foreign" };
  }
  const qrCodes = decoded.filter((code): code is string => Boolean(code && allowed.has(code)));
  const words = new Set(text.toUpperCase().match(/[A-Z0-9]+(?:-[A-Z0-9]+)+/g) ?? []);
  const textCodes = workCodes.filter((code) => words.has(code));
  const found = [...new Set([...qrCodes, ...textCodes])];
  return found.length === 1 ? { page, workCode: found[0], source: qrCodes.length ? "qr" : "text" }
    : { page, workCode: null, source: "unresolved", issue: found.length ? "ambiguous" : "missing" };
};
