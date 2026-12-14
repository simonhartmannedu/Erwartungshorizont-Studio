import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { sampleExam } from "../data/sampleExam";
import { createCorrectionPackage, parseCorrectionResults } from "./qrCorrection";
import {
  createCorrectionArchive, MAX_CORRECTION_FILE_BYTES, MAX_SUBMISSION_PDF_BYTES, validateCorrectionAttachments,
  type CorrectionAttachment,
} from "./qrCorrectionArchive";

const code = "ABCD-EFGH-JKLM";
const pdf = (name = "PRIVATE_EXAM_FILENAME.pdf") => new File(["%PDF-1.4\nFiktive Aufgaben und Materialien\n%%EOF"], name, { type: "application/pdf", lastModified: 1 });
const original = (): CorrectionAttachment => ({ id: "original", kind: "exam", file: pdf() });
const submission = (): CorrectionAttachment => ({ id: "submission", kind: "submissionBundle", index: { pages: [{ page: 1, workCode: code, source: "qr" }] }, file: pdf("PRIVATE_STUDENT_FILENAME.pdf") });

describe("Korrekturpaket mit Originalklausur", () => {
  it("packt Originaldateien, zugeordnete Schülerarbeiten, Anleitung und gültige Ergebnisvorlage in ein lesbares ZIP", async () => {
    const exam = structuredClone(sampleExam);
    exam.meta.teacher = "PRIVATE_TEACHER";
    const pack = await createCorrectionPackage(exam, "workspace", [code]);
    const originals = [original(), submission()];
    const result = await createCorrectionArchive(pack, originals);
    expect(result.blob.type).toBe("application/zip");
    const zip = await JSZip.loadAsync(await result.blob.arrayBuffer());
    expect(zip.file("START_HIER.txt")).not.toBeNull();
    expect(zip.file("01-ki-auftrag.txt")).not.toBeNull();
    expect(zip.file("klausur/klausur-01.pdf")).not.toBeNull();
    expect(zip.file("schuelerarbeiten/sammelscan.pdf")).not.toBeNull();
    expect(await zip.file("klausur/klausur-01.pdf")!.async("string")).toBe(await originals[0].file.text());
    expect(await zip.file("schuelerarbeiten/sammelscan.pdf")!.async("string")).toBe(await originals[1].file.text());
    expect(Object.keys(zip.files).join(" ")).not.toContain("PRIVATE_");
    const payload = await zip.file("02-ewh.json")!.async("string");
    expect(payload).not.toContain("PRIVATE_");
    expect(JSON.parse(payload).attachments).toEqual(result.manifest);
    expect(result.manifest[0].sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(result.manifest[1].pages).toEqual([{ page: 1, workCode: code, source: "qr" }]);
    expect(result.manifest[0]).not.toHaveProperty("workCode");
    expect(JSON.parse(await zip.file("04-dateiliste.json")!.async("string")).files).toEqual(result.manifest);
    const template = await zip.file("03-ergebnisvorlage.json")!.async("string");
    expect(parseCorrectionResults(template, { exam, examRef: "workspace", rubricHash: pack.rubricHash, workCodes: [code] })).toEqual(pack.resultTemplate);
    expect(await zip.file("01-ki-auftrag.txt")!.async("string")).toContain("PDF-Seitennummer");
    expect(await zip.file("START_HIER.txt")!.async("string")).toContain("nicht ZIP, EWH oder leere Vorlage");
  });

  it("kennzeichnet ein Vorbereitungspaket ohne Schülerantworten ausdrücklich und übernimmt mehrere Originalseiten", async () => {
    const pack = await createCorrectionPackage(sampleExam, "workspace", [code]);
    const attachments = [original(), { ...original(), id: "material", file: pdf("anderer-name.pdf") }];
    const result = await createCorrectionArchive(pack, attachments);
    const zip = await JSZip.loadAsync(await result.blob.arrayBuffer());
    expect(result.manifest.map((entry) => entry.path)).toEqual(["klausur/klausur-01.pdf", "klausur/klausur-02.pdf"]);
    expect(await zip.file("01-ki-auftrag.txt")!.async("string")).toContain("noch keine Schülerantworten");
    expect(await zip.file("START_HIER.txt")!.async("string")).toContain("Ohne Schülerantworten");
  });

  it("weist fehlende Klausuren, unvollständige Sammelscans, unpassende Formate und leere Dateien ab", async () => {
    const pack = await createCorrectionPackage(sampleExam, "workspace", [code]);
    await expect(createCorrectionArchive(pack, [submission()])).rejects.toThrow(/Originalklausur/);
    expect(() => validateCorrectionAttachments([original(), { ...submission(), index: { pages: [{ page: 1, workCode: "fremd", source: "qr" }] } }], [code])).toThrow(/Seitenzuordnung/);
    expect(() => validateCorrectionAttachments([original(), submission(), submission()], [code])).toThrow(/eine Sammel-PDF/);
    expect(() => validateCorrectionAttachments([{ ...original(), file: new File(["<html>"], "falsch.html") }], [code])).toThrow(/PDF/);
    expect(() => validateCorrectionAttachments([{ ...original(), file: new File([], "leer.pdf") }], [code])).toThrow(/Leere/);
    await expect(createCorrectionArchive(pack, [{ ...original(), file: new File(["kein PDF-Inhalt"], "falsch.pdf") }])).rejects.toThrow(/Dateiinhalt/);
  });

  it("erlaubt große Sammel-PDFs und verwirft fehlende oder widersprüchliche Seitenzuordnungen", () => {
    const scan = submission();
    Object.defineProperty(scan.file, "size", { value: 60 * 1024 * 1024 });
    expect(() => validateCorrectionAttachments([original(), scan], [code])).not.toThrow();
    const tooLarge = submission();
    Object.defineProperty(tooLarge.file, "size", { value: MAX_SUBMISSION_PDF_BYTES + 1 });
    expect(() => validateCorrectionAttachments([original(), tooLarge], [code])).toThrow(/100 MB/);
    for (const index of [undefined, { pages: [] }, { pages: [{ page: 2, workCode: code, source: "qr" as const }] }, { pages: [{ page: 1, workCode: null, source: "unresolved" as const, issue: "missing" as const }] }]) {
      expect(() => validateCorrectionAttachments([original(), { ...submission(), index }], [code])).toThrow(/Seitenzuordnung/);
    }
    expect(() => validateCorrectionAttachments([original(), { ...submission(), file: new File(["image"], "scan.png") }], [code])).toThrow(/Sammel-PDF/);
  });

  it("begrenzt einzelne Dateien, Gesamtauswahl und Anzahl vor dem Lesen der Dateiinhalte", () => {
    const oversized = pdf();
    Object.defineProperty(oversized, "size", { value: MAX_CORRECTION_FILE_BYTES + 1 });
    expect(() => validateCorrectionAttachments([{ ...original(), file: oversized }], [code])).toThrow(/20 MB/);
    const large = pdf();
    Object.defineProperty(large, "size", { value: MAX_CORRECTION_FILE_BYTES });
    expect(() => validateCorrectionAttachments(Array.from({ length: 7 }, (_, index) => ({ ...original(), id: String(index), file: large })), [code])).toThrow(/120 MB/);
    expect(() => validateCorrectionAttachments(Array.from({ length: 101 }, original), [code])).toThrow(/100 Dateien/);
  });
});
