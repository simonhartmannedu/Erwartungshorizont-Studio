import { validateCorrectionAttachments, type CorrectionAttachment } from "./qrCorrectionArchive";

export interface PrivacyFileCheck {
  id: string;
  status: "checked" | "not-checked";
  findings: string[];
  limitations: string[];
}
export interface PrivacyPreflight {
  files: PrivacyFileCheck[];
  rubricIdentityMatch: boolean;
  removed: string[];
  limitations: string[];
}

/** Never serialise the local comparison terms into a report or the AI package. */
export const checkLocalIdentityText = (text: string, localTerms: string[]) => {
  const normalized = text.normalize("NFKC").toLocaleLowerCase("de-DE");
  return localTerms.some((term) => term.trim().length >= 3 && normalized.includes(term.trim().normalize("NFKC").toLocaleLowerCase("de-DE")));
};

export const runPrivacyPreflight = async (attachments: CorrectionAttachment[], workCodes: string[], rubric: unknown, localTerms: string[], signal: AbortSignal): Promise<PrivacyPreflight> => {
  validateCorrectionAttachments(attachments, workCodes);
  const files: PrivacyFileCheck[] = [];
  for (const entry of attachments) {
    signal.throwIfAborted();
    if (!/\.pdf$/i.test(entry.file.name)) {
      files.push({ id: entry.id, status: "not-checked", findings: [], limitations: ["EXIF- und Bildmetadaten wurden nicht geprüft oder entfernt. Sichtbare Inhalte selbst prüfen."] });
      continue;
    }
    try {
      const { inspectPdfPrivacy } = await import("./qrSubmissionPdf");
      const result = await inspectPdfPrivacy(entry.file, localTerms, signal);
      const findings: string[] = [];
      if (result.hasMetadata) findings.push("PDF-Dokumenteigenschaften vorhanden; unverändert enthalten.");
      if (result.embeddedFiles) findings.push("Eingebettete Dateien vorhanden; unverändert enthalten.");
      if (result.formFields) findings.push("Formulardaten vorhanden; unverändert enthalten.");
      if (result.annotations) findings.push("PDF-Kommentare oder Annotationen vorhanden; unverändert enthalten.");
      if (result.hasScriptActions) findings.push("PDF-Skriptaktionen vorhanden; unverändert enthalten.");
      if (result.identityMatches) findings.push("Möglicherweise identifizierende Texte stimmen mit lokalen Vergleichsbegriffen überein.");
      files.push({ id: entry.id, status: "checked", findings, limitations: [
        `${result.textPages} von ${result.pages} Seiten mit auslesbarem Text geprüft. Keine OCR oder Handschrifterkennung.`,
        ...(localTerms.length ? [] : ["Keine lokalen Vergleichsbegriffe verfügbar; Namensabgleich nicht durchgeführt."]),
        "Sichtbare Namen, Handschrift und unbekannte Identifikatoren selbst prüfen. Es wurde nichts aus dem PDF entfernt.",
      ] });
    } catch {
      signal.throwIfAborted();
      files.push({ id: entry.id, status: "not-checked", findings: [], limitations: ["PDF-Inhalte und Metadaten konnten nicht vollständig geprüft werden. Datei unverändert; selbst prüfen."] });
    }
  }
  return { files, rubricIdentityMatch: checkLocalIdentityText(JSON.stringify(rubric), localTerms),
    removed: ["Originaldateinamen werden im ZIP durch neutrale Pfade ersetzt."],
    limitations: ["Pseudonymisiert bedeutet nicht anonym. Der lokale Textabgleich ist unvollständig und entfernt keine Inhalte.",
      "Die schulische Freigabe und die Zulässigkeit des externen KI-Dienstes werden technisch nicht geprüft."] };
};
