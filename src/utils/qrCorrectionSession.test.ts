import { beforeAll, describe, expect, it } from "vitest";
import type { DraftBundle, QrCorrectionCheckpoint } from "../types";
import { sampleExam } from "../data/sampleExam";
import { createCorrectionPackage, parseCorrectionResults } from "./qrCorrection";
import { createCorrectionArchive } from "./qrCorrectionArchive";
import { createQrCorrectionCheckpoint, defaultQrPrintPlan, getQrResumeWorkspace, getWorkspaceQrCheckpoint, updateQrCorrectionCheckpoint } from "./qrCorrectionSession";
import { parseDraftBundle } from "./storage";
import { isValidDraftBundleShape } from "../infrastructure/validation/persistedData";
import { createEncryptedAppBackup, parseAppBackup } from "./backup";

beforeAll(() => {
  Object.assign(globalThis, { window: {
    crypto: globalThis.crypto,
    btoa: (value: string) => Buffer.from(value, "binary").toString("base64"),
    atob: (value: string) => Buffer.from(value, "base64").toString("binary"),
  } });
});

const makeBundle = (): DraftBundle => ({ activeWorkspaceId: "work", workspaces: [{
  id: "work", label: "Klausur", exam: structuredClone(sampleExam), assignedGroupId: "group", activeArchiveEntryId: null,
  updatedAt: "2026-11-15T10:00:00.000Z", versions: [],
}] });
const makeCheckpoint = async () => {
  const pack = await createCorrectionPackage(sampleExam, "work", ["PRIVATE_WORK_CODE"]);
  const { manifest } = await createCorrectionArchive(pack, [
    { id: "original", kind: "exam", file: new File(["%PDF-1.4\nPRIVATE_CONTENT\n%%EOF"], "PRIVATE_FILENAME.pdf") },
    { id: "student", kind: "submissionBundle", index: { pages: [{ page: 1, workCode: "PRIVATE_WORK_CODE", source: "qr" }] }, file: new File(["%PDF-1.4\nPRIVATE_ANSWER\n%%EOF"], "PRIVATE_STUDENT.pdf") },
  ]);
  return { pack, checkpoint: createQrCorrectionCheckpoint(pack, manifest, "group", { ...defaultQrPrintPlan, pagesPerStudent: 3, ruling: "squared", prepareDuplex: true }) };
};

describe("Gespeicherter KI-Wartestand", () => {
  it("bewahrt den Auftrag lokal und im verschlüsselten Vollbackup ohne Dateiinhalte oder Arbeitscodes", async () => {
    const { checkpoint } = await makeCheckpoint();
    const original = makeBundle();
    const saved = updateQrCorrectionCheckpoint(original, "work", "group", checkpoint);
    expect(original.workspaces[0].qrCorrectionCheckpoint).toBeUndefined();
    expect(JSON.stringify(checkpoint)).not.toContain("PRIVATE_");
    expect(checkpoint).toMatchObject({ examFileCount: 1, submissionFileCount: 1, submissionCount: 1, phase: "waiting" });
    const restored = parseDraftBundle(JSON.stringify(saved))!;
    expect(getWorkspaceQrCheckpoint(restored.workspaces[0])).toEqual(checkpoint);
    const backup = await createEncryptedAppBackup({ draftBundle: saved, archiveEntries: [], studentDatabase: {
      version: 1, groups: [], assessments: {}, updatedAt: "2026-11-15T10:00:00.000Z",
    } }, "test-password");
    expect(JSON.stringify(backup)).not.toContain(checkpoint.packageId);
    expect((await parseAppBackup(backup, "test-password")).draftBundle.workspaces[0].qrCorrectionCheckpoint).toEqual(checkpoint);
    const finished = updateQrCorrectionCheckpoint(restored, "work", "group", null);
    expect(getQrResumeWorkspace(finished, ["group"])).toBeNull();
    expect(finished.workspaces[0].exam).toEqual(original.workspaces[0].exam);
    expect(isValidDraftBundleShape(original)).toBe(true);
  });

  it("setzt die aktive oder jüngste wartende Klassenarbeit fort und ignoriert gelöschte oder andere Gruppen", async () => {
    const { checkpoint } = await makeCheckpoint();
    const bundle = updateQrCorrectionCheckpoint(makeBundle(), "work", "group", checkpoint);
    bundle.workspaces.push({ ...structuredClone(bundle.workspaces[0]), id: "other", qrCorrectionCheckpoint: { ...checkpoint, examRef: "other", exportedAt: "2099-01-01T10:00:00.000Z" } });
    expect(getQrResumeWorkspace(bundle, ["group"])?.id).toBe("work");
    bundle.activeWorkspaceId = "unrelated";
    expect(getQrResumeWorkspace(bundle, ["group"])?.id).toBe("other");
    expect(getQrResumeWorkspace(bundle, [])).toBeNull();
    bundle.workspaces[1].assignedGroupId = "another-group";
    expect(getWorkspaceQrCheckpoint(bundle.workspaces[1])).toBeNull();
    expect(getQrResumeWorkspace(bundle, ["group"])?.id).toBe("work");
    expect(() => updateQrCorrectionCheckpoint(bundle, "work", "another-group", checkpoint)).toThrow(/Lerngruppe/);
    expect(() => updateQrCorrectionCheckpoint(bundle, "work", "group", { ...checkpoint, examRef: "other" })).toThrow(/Klassenarbeit/);
  });

  it.each([
    ["Hash", { rubricHash: "invalid" }], ["Profil", { profile: { version: 1, tone: "strict", detail: "brief", focus: "balanced" } }],
    ["Seitenzahl", { printPlan: { ...defaultQrPrintPlan, pagesPerStudent: 0 } }], ["Zeitpunkt", { exportedAt: "invalid" }],
    ["Dateizahl", { examFileCount: 0 }], ["Version", { version: 99 }],
  ])("weist beschädigte gespeicherte Daten ab: %s", async (_, change) => {
    const { checkpoint } = await makeCheckpoint();
    const bundle = makeBundle();
    bundle.workspaces[0].qrCorrectionCheckpoint = { ...checkpoint, ...change } as QrCorrectionCheckpoint;
    expect(isValidDraftBundleShape(bundle)).toBe(false);
    expect(() => parseDraftBundle(JSON.stringify(bundle))).toThrow();
  });

  it("verlangt die unveränderte Paketkennung beim Fortsetzen; ältere direkte Importe bleiben lesbar", async () => {
    const { pack, checkpoint } = await makeCheckpoint();
    const context = { exam: sampleExam, examRef: "work", rubricHash: pack.rubricHash, workCodes: pack.workCodes, packageId: checkpoint.packageId };
    expect(parseCorrectionResults(JSON.stringify(pack.resultTemplate), context)).toEqual(pack.resultTemplate);
    const other = { ...pack.resultTemplate, packageId: "another-package" };
    expect(() => parseCorrectionResults(JSON.stringify(other), context)).toThrow(/Paket/);
    const legacy = { ...pack.resultTemplate, packageId: undefined };
    expect(() => parseCorrectionResults(JSON.stringify(legacy), context)).toThrow(/Paket/);
    expect(parseCorrectionResults(JSON.stringify(legacy), { ...context, packageId: undefined })).not.toHaveProperty("packageId");
  });
});
