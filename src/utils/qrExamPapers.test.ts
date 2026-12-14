import { describe, expect, it } from "vitest";
import { buildQrExamPapersHtml, type QrExamPaperOptions } from "./qrCorrectionPrint";

const students = [
  { workCode: "WORK-ONE", qr: "data:image/png;base64,AA" },
  { workCode: "WORK-TWO", qr: "data:image/png;base64,BB" },
];
const options: QrExamPaperOptions = { title: "Fiktive Klassenarbeit", pagesPerStudent: 3, ruling: "lined", prepareDuplex: false };

describe("Fertige QR-Klausurbögen", () => {
  it("druckt die gewünschte Seitenzahl je Person in zusammenhängender Reihenfolge mit demselben Code", () => {
    const html = buildQrExamPapersHtml(students, options);
    expect(html.match(/class="paper-page exam-sheet"/g)).toHaveLength(6);
    expect(html.match(/data-work-code="WORK-ONE"/g)).toHaveLength(3);
    expect(html.match(/data-work-code="WORK-TWO"/g)).toHaveLength(3);
    expect(html.indexOf('data-work-code="WORK-TWO"')).toBeGreaterThan(html.lastIndexOf('data-work-code="WORK-ONE"'));
    expect(html).toContain("Seite 3 von 3");
    expect(html.match(/alt="QR-Arbeitscode/g)).toHaveLength(6);
    expect(html.match(/class="correction-margin"/g)).toHaveLength(6);
    expect(html).not.toContain('class="paper-page exam-spacer"');
    expect(html).not.toContain("Vertrauliche Zuordnung");
  });

  it("ergänzt für Duplex bei ungerader Seitenzahl genau eine freie Rückseite je Person", () => {
    const odd = buildQrExamPapersHtml(students, { ...options, prepareDuplex: true });
    expect(odd.match(/class="paper-page exam-sheet"/g)).toHaveLength(6);
    expect(odd.match(/class="paper-page exam-spacer"/g)).toHaveLength(2);
    expect(odd).toContain("keine zusätzliche Bearbeitungsseite");
    const even = buildQrExamPapersHtml(students, { ...options, pagesPerStudent: 4, prepareDuplex: true });
    expect(even.match(/class="paper-page exam-sheet"/g)).toHaveLength(8);
    expect(even).not.toContain('class="paper-page exam-spacer"');
  });

  it("liefert kariertes oder blankes Schreibpapier und maskiert eingegebene Titel", () => {
    const squared = buildQrExamPapersHtml(students, { ...options, ruling: "squared", title: "<img src=x>" });
    expect(squared).toContain("Kästchen im Abstand von 5 mm");
    expect(squared).toContain("&lt;img src=x&gt;");
    expect(squared).not.toContain("<img src=x>");
    const blank = buildQrExamPapersHtml(students, { ...options, ruling: "blank" });
    expect(blank).not.toContain("<pattern");
    expect(blank.match(/class="paper-empty"/g)).toHaveLength(6);
  });

  it.each([0, 1.5, 31, NaN])("weist ungültige Seitenzahlen (%s) ab", (count) => {
    expect(() => buildQrExamPapersHtml(students, { ...options, pagesPerStudent: count })).toThrow(/1 bis 30/);
  });
  it("begrenzt den Druckauftrag vor dem Aufbau zu großer Dokumente", () => {
    expect(() => buildQrExamPapersHtml(Array.from({ length: 34 }, () => students[0]), { ...options, pagesPerStudent: 30 })).toThrow(/1.000/);
  });
});
