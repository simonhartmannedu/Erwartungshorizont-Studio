import { describe, expect, it } from "vitest";
import { checkLocalIdentityText, runPrivacyPreflight } from "./privacyPreflight";

describe("Lokaler Datenschutzabgleich", () => {
  it("erkennt lokale Vergleichsbegriffe ohne Netzwerk und ohne Normalisierung der Originalinhalte", () => {
    expect(checkLocalIdentityText("Text mit FIKTIVEM TESTNAMEN", ["fiktivem testnamen"])).toBe(true);
    expect(checkLocalIdentityText("A\u0308 Test", ["Ä Test"])).toBe(true);
    expect(checkLocalIdentityText("Aufgabe ohne bekannte Namen", ["Fiktiver Testname"])).toBe(false);
    expect(checkLocalIdentityText("ab", ["ab", ""])).toBe(false);
  });
  it("stellt nicht durchgeführte EXIF-Prüfungen nicht als bestanden dar und gibt keine lokalen Namen aus", async () => {
    const attachments = [{ id: "file", kind: "exam" as const, file: new File(["image"], "privater-name.jpg") }];
    const report = await runPrivacyPreflight(attachments, ["code"], { text: "Fiktiver Testname" }, ["Fiktiver Testname"], new AbortController().signal);
    expect(report.files[0].status).toBe("not-checked");
    expect(report.files[0].limitations.join(" ")).toContain("EXIF");
    expect(report.rubricIdentityMatch).toBe(true);
    expect(JSON.stringify(report)).not.toContain("Fiktiver Testname");
    expect(JSON.stringify(report)).not.toContain("privater-name");
  });
  it("bricht bei verworfener Auswahl vor Verarbeitung ab", async () => {
    const controller = new AbortController(); controller.abort();
    await expect(runPrivacyPreflight([{ id: "file", kind: "exam", file: new File(["image"], "test.jpg") }], [], {}, [], controller.signal)).rejects.toThrow();
  });
});
