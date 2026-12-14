import { describe, expect, it } from "vitest";
import { defaultCorrectionProfile, getCorrectionProfileInstructions, validateCorrectionProfile, type CorrectionProfile } from "./correctionProfile";
import { createCorrectionPackage } from "./qrCorrection";
import { createCorrectionArchive } from "./qrCorrectionArchive";
import { sampleExam } from "../data/sampleExam";
import JSZip from "jszip";

describe("Korrekturpersönlichkeit", () => {
  it("ändert den Rückmeldungsauftrag, ohne Rubrik, Punkte oder Ergebniszuordnung zu verändern", async () => {
    const before = structuredClone(sampleExam);
    const balanced = await createCorrectionPackage(sampleExam, "workspace", ["CODE-1", "CODE-2"], defaultCorrectionProfile, "same-package");
    const profile: CorrectionProfile = { version: 1, tone: "direct", detail: "brief", focus: "nextStep" };
    const direct = await createCorrectionPackage(sampleExam, "workspace", ["CODE-1", "CODE-2"], profile, "same-package");
    expect(balanced.correctionProfile).toEqual(defaultCorrectionProfile);
    expect(direct.correctionProfile).toEqual(profile);
    expect(direct.instructions).not.toBe(balanced.instructions);
    expect(direct.rubric).toEqual(balanced.rubric);
    expect(direct.rubricHash).toBe(balanced.rubricHash);
    expect(direct.resultTemplate).toEqual(balanced.resultTemplate);
    expect(sampleExam).toEqual(before);
    expect(direct.instructions).toContain("Keine Bonus- oder Strafpunkte");
    expect(direct.instructions).toContain("points null und needsReview true");
    expect(direct.instructions).toContain("für alle Arbeitscodes dieselben Kriterien");
  });

  it("führt das gewählte Profil im ausgelieferten KI-Auftrag und EWH mit", async () => {
    const profile: CorrectionProfile = { version: 1, tone: "encouraging", detail: "detailed", focus: "reasoning" };
    const pack = await createCorrectionPackage(sampleExam, "workspace", ["CODE"], profile);
    const { blob } = await createCorrectionArchive(pack, [{ id: "original", kind: "exam", file: new File(["%PDF-1.4\nAufgaben\n%%EOF"], "original.pdf") }]);
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());
    expect(JSON.parse(await zip.file("02-ewh.json")!.async("string")).correctionProfile).toEqual(profile);
    const instructions = await zip.file("01-ki-auftrag.txt")!.async("string");
    expect(instructions).toContain(getCorrectionProfileInstructions(profile));
    expect(instructions).toContain("Erkläre vorrangig den zentralen Denkfehler");
  });

  it("lässt nur bekannte Einstellungen zu und übernimmt keine zusätzlichen Freitextanweisungen", () => {
    expect(() => validateCorrectionProfile({ ...defaultCorrectionProfile, tone: "extra-streng" } as unknown as CorrectionProfile)).toThrow(/gültiges Korrekturprofil/);
    expect(() => validateCorrectionProfile({ ...defaultCorrectionProfile, version: 99 } as unknown as CorrectionProfile)).toThrow();
    expect(validateCorrectionProfile({ ...defaultCorrectionProfile, additionalInstructions: "PRIVATE_NAME" } as CorrectionProfile)).toEqual(defaultCorrectionProfile);
  });
});
