import type { DraftBundle, DraftWorkspace, QrCorrectionCheckpoint, QrPrintPlan } from "../types";
import type { CorrectionArchiveFile, CorrectionPackage } from "./qrCorrectionArchive";

export const defaultQrPrintPlan: QrPrintPlan = { format: "papers", pagesPerStudent: 4, ruling: "lined", prepareDuplex: false, copies: 1 };

export const getWorkspaceQrCheckpoint = (workspace: DraftWorkspace): QrCorrectionCheckpoint | null => {
  const checkpoint = workspace.qrCorrectionCheckpoint;
  return checkpoint?.phase === "waiting" && checkpoint.examRef === workspace.id && checkpoint.groupId === workspace.assignedGroupId ? checkpoint : null;
};

/** Resume the active pending work, otherwise the newest pending work with an existing group. */
export const getQrResumeWorkspace = (bundle: DraftBundle, groupIds: string[]) => {
  const candidates = bundle.workspaces.filter((workspace) => {
    const checkpoint = getWorkspaceQrCheckpoint(workspace);
    return checkpoint && groupIds.includes(checkpoint.groupId);
  });
  return candidates.find((workspace) => workspace.id === bundle.activeWorkspaceId) ??
    candidates.sort((a, b) => b.qrCorrectionCheckpoint!.exportedAt.localeCompare(a.qrCorrectionCheckpoint!.exportedAt))[0] ?? null;
};

export const createQrCorrectionCheckpoint = (pack: CorrectionPackage, files: CorrectionArchiveFile[], groupId: string, printPlan: QrPrintPlan): QrCorrectionCheckpoint => ({
  version: 1, phase: "waiting", packageId: pack.packageId, examRef: pack.rubric.examRef, groupId,
  rubricHash: pack.rubricHash, exportedAt: new Date().toISOString(),
  profile: { version: 1, tone: pack.correctionProfile.tone, detail: pack.correctionProfile.detail, focus: pack.correctionProfile.focus },
  printPlan: { format: printPlan.format, pagesPerStudent: printPlan.pagesPerStudent, ruling: printPlan.ruling, prepareDuplex: printPlan.prepareDuplex, copies: printPlan.copies },
  examFileCount: files.filter((entry) => entry.kind === "exam").length,
  submissionFileCount: files.filter((entry) => entry.kind === "submissionBundle").length,
  submissionCount: new Set(files.flatMap((entry) => entry.pages?.map((page) => page.workCode) ?? [])).size,
});

export const updateQrCorrectionCheckpoint = (bundle: DraftBundle, workspaceId: string, groupId: string, checkpoint: QrCorrectionCheckpoint | null): DraftBundle => {
  const workspace = bundle.workspaces.find((entry) => entry.id === workspaceId);
  if (!workspace || workspace.assignedGroupId !== groupId || (checkpoint && (checkpoint.examRef !== workspaceId || checkpoint.groupId !== groupId))) throw new Error("Der Wartestand passt nicht zur Klassenarbeit oder Lerngruppe.");
  return { ...bundle, workspaces: bundle.workspaces.map((entry) => entry.id === workspaceId ? {
    ...entry, qrCorrectionCheckpoint: checkpoint, updatedAt: new Date().toISOString(),
  } : entry) };
};
