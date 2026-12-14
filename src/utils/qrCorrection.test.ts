import { beforeAll, describe, expect, it } from "vitest";
import type { Exam, StudentDatabase } from "../types";
import { sampleExam } from "../data/sampleExam";
import {
  applyReviewedCorrection, createCorrectionPackage, createCorrectionRubric, decodeCorrectionQr,
  encodeCorrectionQr, getCorrectionRubricHash, getCorrectionRubricSignature, parseCorrectionResults,
  type CorrectionResults, type ReviewedCorrection,
} from "./qrCorrection";
import { getStudentAssessment, hydrateSensitiveAssessmentsForGroup, serializeStudentDatabaseForStorage, updateStudentAnswerSheetCode, updateStudentParticipationStatus } from "./students";
import { encryptText } from "./crypto";
import { buildQrLabelsHtml, buildQrMappingHtml } from "./qrCorrectionPrint";

beforeAll(() => {
  Object.assign(globalThis, { window: {
    crypto: globalThis.crypto,
    btoa: (value: string) => Buffer.from(value, "binary").toString("base64"),
    atob: (value: string) => Buffer.from(value, "base64").toString("binary"),
  } });
});

const exam: Exam = {
  ...sampleExam,
  meta: { ...sampleExam.meta, teacher: "PRIVATE_TEACHER", course: "PRIVATE_CLASS", notes: "PRIVATE_NOTE", title: "PRIVATE_TITLE" },
  sections: [{ id: "section", title: "Rechnen", description: "", linkedSectionId: null, maxPointsOverride: null, note: "",
    tasks: [
      { id: "t1", title: "Aufgabe 1", description: "2 + 2", category: "Rechnen", expectation: "4", maxPoints: 2, achievedPoints: 1 },
      { id: "t2", title: "Aufgabe 2", description: "Auswahl", category: "Multiple Choice", expectation: "B", maxPoints: 3, achievedPoints: 3 },
    ] }],
  answerSheetSettings: { blocks: [{ id: "old-block", type: "multipleChoice", title: "Auswahl", taskId: "t2", optionLabels: ["A", "B"], correctAnswers: ["B"], answerPoints: [3] }] },
};

const makeDatabase = (): StudentDatabase => ({
  version: 1, updatedAt: "2026-11-15T10:00:00Z",
  groups: [{ id: "group", subject: "Mathematik", className: "PRIVATE_CLASS", passwordVerifier: null, students: [
    { id: "student", alias: "PRIVATE_ALIAS", encryptedName: { ciphertext: "PRIVATE_NAME", iv: "", salt: "" }, createdAt: "2026-11-15" },
  ], createdAt: "2026-11-15", updatedAt: "2026-11-15" }],
  assessments: {},
});

const preparedDatabase = () => updateStudentAnswerSheetCode(makeDatabase(), "workspace", "student", "ABCD-EFGH-JKLM");
const reviewed = (changes: Partial<ReviewedCorrection> = {}): ReviewedCorrection => ({
  workCode: "ABCD-EFGH-JKLM", rubricSignature: getCorrectionRubricSignature(exam, "workspace"),
  taskScores: { t1: 1.5 }, feedback: "Geprüfte Rückmeldung", overwriteExisting: false, ...changes,
});
const results = async (): Promise<CorrectionResults> => ({
  format: "ewh-correction-results", version: 1, examRef: "workspace", rubricHash: await getCorrectionRubricHash(exam, "workspace"),
  submissions: [{ workCode: "ABCD-EFGH-JKLM", feedback: "Hinweis", tasks: [{ taskId: "t1", points: 1.5, reason: "Teilweise richtig", evidence: "Seite 1, Zeile 2", needsReview: false }] }],
});
const parse = async (value: unknown) => parseCorrectionResults(JSON.stringify(value), {
  exam, examRef: "workspace", rubricHash: await getCorrectionRubricHash(exam, "workspace"), workCodes: ["ABCD-EFGH-JKLM"],
});

describe("QR-Korrektur ohne Namensweitergabe", () => {
  it("bindet neue QR-Codes an die Klassenarbeit und liest alte Codes weiter", () => {
    const qr = encodeCorrectionQr("workspace", "ABCD-EFGH-JKLM");
    expect(qr).not.toMatch(/PRIVATE|student/);
    expect(decodeCorrectionQr(qr, "workspace")).toBe("ABCD-EFGH-JKLM");
    expect(decodeCorrectionQr(qr, "anderer-workspace")).toBeNull();
    expect(decodeCorrectionQr("EWH-BOGENCHECK:ABCD-EFGH-JKLM", "workspace")).toBe("ABCD-EFGH-JKLM");
    expect(decodeCorrectionQr("EWH-KORREKTUR:1:%:CODE", "workspace")).toBeNull();
    expect(decodeCorrectionQr("https://example.org/", "workspace")).toBeNull();
  });

  it("exportiert nur die Rubrik und zufällige Codes, einschließlich vorhandener Auswahlschlüssel", async () => {
    const pack = await createCorrectionPackage(exam, "workspace", ["ABCD-EFGH-JKLM"]);
    const serialized = JSON.stringify(pack);
    expect(serialized).not.toContain("PRIVATE_");
    expect(serialized).not.toContain("achievedPoints");
    expect(serialized).not.toContain("teacherComment");
    expect(pack.rubric.answerKeys[0].correctAnswers).toEqual(["B"]);
    expect(pack.resultTemplate.submissions[0].tasks.every((task) => task.points === null && task.needsReview)).toBe(true);
    expect(pack.rubricHash).toMatch(/^[a-f0-9]{64}$/);
    expect(await parse(pack.resultTemplate)).toEqual(pack.resultTemplate);
    await expect(parse(pack)).rejects.toThrow(/ausgefüllte Ergebnis-JSON/);
    const changed = structuredClone(exam);
    changed.sections[0].tasks[0].expectation = "Geänderte Grundlage";
    expect(await getCorrectionRubricHash(changed, "workspace")).not.toBe(pack.rubricHash);
    changed.sections[0].tasks[0].expectation = "4";
    changed.sections[0].tasks[0].achievedPoints = 0;
    changed.meta.teacher = "anderer Name";
    expect(await getCorrectionRubricHash(changed, "workspace")).toBe(pack.rubricHash);
    expect(createCorrectionRubric(exam, "workspace").sections[0].tasks[0]).not.toHaveProperty("achievedPoints");
  });

  it("hält Etiketten und die vertrauliche Zuordnung in getrennten Dokumenten und maskiert HTML", () => {
    const labels = buildQrLabelsHtml([{ workCode: "ABCD-EFGH-JKLM", qr: "data:image/png;base64,AA" }], 3);
    expect(labels.match(/class="qr-label"/g)).toHaveLength(3);
    expect(labels).not.toContain("PRIVATE_");
    expect(labels).not.toContain("Vertrauliche Zuordnung");
    const mapping = buildQrMappingHtml("<script>title</script>", [{ workCode: "code", label: "PRIVATE_NAME<img src=x>" }]);
    expect(mapping).toContain("PRIVATE_NAME&lt;img src=x&gt;");
    expect(mapping).not.toContain("<script>title");
    expect(mapping).not.toContain("class=\"qr-label\"");
  });
});

describe("Ergebnisimport", () => {
  it("liest Teilvorschläge ohne fehlende Aufgaben in Nullpunkte umzuwandeln", async () => {
    const value = await results();
    value.submissions[0].tasks[0].points = null;
    expect((await parse(value)).submissions[0].tasks).toHaveLength(1);
    expect((await parse(value)).submissions[0].tasks[0].points).toBeNull();
  });

  it.each([
    ["andere Arbeit", (value: CorrectionResults) => { value.examRef = "anders"; }],
    ["alte Rubrik", (value: CorrectionResults) => { value.rubricHash = "alt"; }],
    ["fremder Code", (value: CorrectionResults) => { value.submissions[0].workCode = "fremd"; }],
    ["doppelter Code", (value: CorrectionResults) => { value.submissions.push(value.submissions[0]); }],
    ["unbekannte Aufgabe", (value: CorrectionResults) => { value.submissions[0].tasks[0].taskId = "fremd"; }],
    ["doppelte Aufgabe", (value: CorrectionResults) => { value.submissions[0].tasks.push(value.submissions[0].tasks[0]); }],
    ["zu viele Punkte", (value: CorrectionResults) => { value.submissions[0].tasks[0].points = 2.1; }],
    ["negative Punkte", (value: CorrectionResults) => { value.submissions[0].tasks[0].points = -1; }],
  ])("weist %s vor jeder Übernahme ab", async (_, change) => {
    const value = await results();
    change(value);
    await expect(parse(value)).rejects.toThrow();
  });

  it("weist ungültige Typen, defektes JSON und übergroße Eingaben ab", async () => {
    const value = await results();
    const raw = JSON.stringify(value).replace('"points":1.5', '"points":"1.5"');
    await expect(parse(JSON.parse(raw))).rejects.toThrow(/Punktvorschläge/);
    const context = { exam, examRef: "workspace", rubricHash: value.rubricHash, workCodes: [value.submissions[0].workCode] };
    expect(() => parseCorrectionResults("```json\n{}\n```", context)).toThrow(/JSON/);
    expect(() => parseCorrectionResults(" ".repeat(2 * 1024 * 1024 + 1), context)).toThrow(/groß/);
  });
});

describe("Geprüfte Übernahme", () => {
  it("speichert nur geprüfte Aufgaben und hängt Feedback an; Abschlussprüfung bleibt offen", () => {
    const database = preparedDatabase();
    const next = applyReviewedCorrection(database, exam, "workspace", "group", reviewed());
    expect(getStudentAssessment(database, "student", "workspace").taskScores).toEqual({});
    const assessment = getStudentAssessment(next, "student", "workspace");
    expect(assessment.taskScores).toEqual({ t1: 1.5 });
    expect(assessment.teacherComment).toBe("Geprüfte Rückmeldung");
    expect(assessment.correctionReview?.confirmedAt).toBeNull();
    expect(assessment.correctionReview?.taskSignatures.t1).toBeTruthy();
    expect(() => applyReviewedCorrection(next, exam, "workspace", "group", reviewed())).toThrow(/Vorhandene/);
    const replaced = applyReviewedCorrection(next, exam, "workspace", "group", reviewed({ taskScores: { t1: 2 }, feedback: "Zusatz", overwriteExisting: true }));
    expect(getStudentAssessment(replaced, "student", "workspace").taskScores).toEqual({ t1: 2 });
    expect(getStudentAssessment(replaced, "student", "workspace").teacherComment).toBe("Geprüfte Rückmeldung\n\nZusatz");
  });

  it("weist Änderungen an Rubrik, Teilnahme, Codes und Punkten auch nach der Vorschau ab", () => {
    const database = preparedDatabase();
    expect(() => applyReviewedCorrection(database, exam, "workspace", "group", reviewed({ rubricSignature: "alt" }))).toThrow(/EWH/);
    expect(() => applyReviewedCorrection(database, exam, "workspace", "fremd", reviewed())).toThrow(/zugeordnet/);
    expect(() => applyReviewedCorrection(database, exam, "workspace", "group", reviewed({ workCode: "fremd" }))).toThrow(/zugeordnet/);
    expect(() => applyReviewedCorrection(database, exam, "workspace", "group", reviewed({ taskScores: { t1: NaN } }))).toThrow(/Aufgabenpunkte/);
    expect(() => applyReviewedCorrection(database, exam, "workspace", "group", reviewed({ taskScores: { t1: 99 } }))).toThrow(/Aufgabenpunkte/);
    const absent = updateStudentParticipationStatus(database, "workspace", "student", "absent");
    expect(() => applyReviewedCorrection(absent, exam, "workspace", "group", reviewed())).toThrow(/Teilnahme/);
  });

  it("verwendet das bestehende verschlüsselte Speicher- und Backupformat", async () => {
    const database = preparedDatabase();
    const verifier = await encryptText("group", "passwort");
    database.groups[0].passwordVerifier = verifier;
    database.groups[0].students[0].encryptedName = await encryptText("Fiktiver Testname", "passwort");
    const next = applyReviewedCorrection(database, exam, "workspace", "group", reviewed());
    const saved = await serializeStudentDatabaseForStorage(next, () => "passwort");
    const serialized = JSON.stringify(saved);
    expect(serialized).not.toContain("Geprüfte Rückmeldung");
    expect(serialized).not.toContain("ABCD-EFGH-JKLM");
    const restored = await hydrateSensitiveAssessmentsForGroup(saved, "group", "passwort");
    expect(getStudentAssessment(restored, "student", "workspace").taskScores).toEqual({ t1: 1.5 });
    expect(getStudentAssessment(restored, "student", "workspace").answerSheetCode).toBe("ABCD-EFGH-JKLM");
    expect(getStudentAssessment(restored, "student", "workspace").teacherComment).toBe("Geprüfte Rückmeldung");
  });
});
