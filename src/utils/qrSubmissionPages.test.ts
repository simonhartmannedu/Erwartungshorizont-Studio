import { describe, expect, it } from "vitest";
import { encodeCorrectionQr } from "./qrCorrection";
import { resolveSubmissionPage } from "./qrSubmissionPages";

const codes = ["ABCD-EFGH-JKLM", "QRST-UVWX-YZ23"];
const resolve = (values: string[], text = "") => resolveSubmissionPage(7, values, text, "work", codes);

describe("Automatische Zuordnung von Sammelscan-Seiten", () => {
  it("ordnet gleiche Codes unabhängig von Reihenfolge und wiederholten QR-Funden derselben Person zu", () => {
    expect(resolve([encodeCorrectionQr("work", codes[0]), encodeCorrectionQr("work", codes[0])])).toEqual({ page: 7, workCode: codes[0], source: "qr" });
    expect(resolve([], `Arbeitscode ${codes[1]} · Seite 2 von 3`)).toEqual({ page: 7, workCode: codes[1], source: "text" });
    expect(resolve([`EWH-BOGENCHECK:${codes[0]}`]).workCode).toBe(codes[0]);
  });
  it("rät bei fehlenden, fremden oder widersprüchlichen Kennungen niemals anhand anderer Seiten", () => {
    expect(resolve([])).toMatchObject({ workCode: null, issue: "missing" });
    expect(resolve([encodeCorrectionQr("other", codes[0])], codes[0])).toMatchObject({ workCode: null, issue: "foreign" });
    expect(resolve([encodeCorrectionQr("work", "FOREIGN-CODE")])).toMatchObject({ workCode: null, issue: "foreign" });
    expect(resolve([encodeCorrectionQr("work", codes[0]), encodeCorrectionQr("work", codes[1])])).toMatchObject({ workCode: null, issue: "ambiguous" });
    expect(resolve([encodeCorrectionQr("work", codes[0])], codes[1])).toMatchObject({ workCode: null, issue: "ambiguous" });
    expect(resolve([], `PREFIX-${codes[0]}-SUFFIX`)).toMatchObject({ workCode: null, issue: "missing" });
  });
});
