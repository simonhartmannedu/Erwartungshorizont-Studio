import type { QrSubmissionIndex } from "./qrSubmissionPages";
import type { createCorrectionPackage } from "./qrCorrection";

export const CORRECTION_FILE_ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp";
export const MAX_CORRECTION_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_SUBMISSION_PDF_BYTES = 100 * 1024 * 1024;
export const MAX_CORRECTION_ARCHIVE_BYTES = 120 * 1024 * 1024;
const MAX_FILES = 100;

export type CorrectionPackage = Awaited<ReturnType<typeof createCorrectionPackage>>;
export interface CorrectionAttachment {
  id: string;
  kind: "exam" | "submissionBundle";
  index?: QrSubmissionIndex;
  file: File;
}

const fileExtension = (name: string) => name.toLowerCase().match(/\.(pdf|png|jpe?g|webp)$/)?.[1]?.replace("jpeg", "jpg");

/** Selection is transient. Do not put filenames or file bytes into browser storage. */
export const validateCorrectionAttachments = (attachments: CorrectionAttachment[], workCodes: string[], requireExam = true) => {
  if (requireExam && !attachments.some((entry) => entry.kind === "exam")) throw new Error("Bitte die Originalklausur mit allen Aufgaben und Materialien auswählen.");
  if (attachments.length > MAX_FILES) throw new Error("Maximal 100 Dateien je Paket auswählen.");
  if (attachments.reduce((total, entry) => total + entry.file.size, 0) > MAX_CORRECTION_ARCHIVE_BYTES) throw new Error("Die ausgewählten Dateien sind zusammen zu groß (maximal 120 MB).");
  if (attachments.filter((entry) => entry.kind === "submissionBundle").length > 1) throw new Error("Bitte genau eine Sammel-PDF mit allen Schülerarbeiten auswählen.");
  for (const entry of attachments) {
    if (!fileExtension(entry.file.name)) throw new Error("Bitte PDF-, PNG-, JPG- oder WEBP-Dateien auswählen. Word-Dokumente vorher als PDF exportieren.");
    if (!entry.file.size) throw new Error("Leere Dateien können nicht in das Paket aufgenommen werden.");
    const limit = entry.kind === "submissionBundle" ? MAX_SUBMISSION_PDF_BYTES : MAX_CORRECTION_FILE_BYTES;
    if (entry.file.size > limit) throw new Error(entry.kind === "submissionBundle" ? "Die Sammel-PDF ist zu groß (maximal 100 MB)." : "Eine Originaldatei ist zu groß (maximal 20 MB je Datei).");
    if (entry.kind !== "exam" && entry.kind !== "submissionBundle") throw new Error("Unbekannte Dateirolle.");
    if (entry.kind === "submissionBundle") {
      if (fileExtension(entry.file.name) !== "pdf") throw new Error("Alle Schülerarbeiten bitte als eine Sammel-PDF auswählen.");
      if (requireExam && (!entry.index?.pages.length || entry.index.pages.length > 1000 || entry.index.pages.some((page, index) =>
        page.page !== index + 1 || !page.workCode || !workCodes.includes(page.workCode) || !["qr", "text"].includes(page.source) || page.issue))) {
        throw new Error("Die Seitenzuordnung der Sammel-PDF ist unvollständig. Jede Seite braucht einen gültigen QR-Code oder eine lesbare Arbeits-ID dieser Klassenarbeit.");
      }
    }
  }
};

const fileMatchesExtension = (bytes: Uint8Array, extension: string) => {
  const starts = (values: number[]) => values.every((value, index) => bytes[index] === value);
  if (extension === "pdf") return starts([0x25, 0x50, 0x44, 0x46, 0x2d]);
  if (extension === "png") return starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (extension === "jpg") return starts([0xff, 0xd8, 0xff]);
  return starts([0x52, 0x49, 0x46, 0x46]) && [0x57, 0x45, 0x42, 0x50].every((value, index) => bytes[index + 8] === value);
};

export interface CorrectionArchiveFile {
  path: string;
  kind: CorrectionAttachment["kind"];
  pages?: QrSubmissionIndex["pages"];
  bytes: number;
  sha256: string;
}

export const createCorrectionArchive = async (pack: CorrectionPackage, attachments: CorrectionAttachment[]) => {
  validateCorrectionAttachments(attachments, pack.workCodes);
  const { default: JSZip } = await import("jszip");
  const archive = new JSZip();
  const manifest: CorrectionArchiveFile[] = [];

  let examCount = 0;
  for (const entry of attachments) {
    let content: ArrayBuffer;
    try { content = await entry.file.arrayBuffer(); }
    catch { throw new Error("Eine ausgewählte Datei kann nicht mehr gelesen werden. Bitte die Datei erneut auswählen."); }
    const extension = fileExtension(entry.file.name)!;
    if (!fileMatchesExtension(new Uint8Array(content), extension)) throw new Error("Ein Dateiinhalt passt nicht zum Dateiformat. Bitte Originaldatei prüfen und erneut auswählen.");
    // Generic paths omit original filenames, names, aliases and filesystem metadata.
    let path: string;
    if (entry.kind === "exam") {
      path = `klausur/klausur-${String(++examCount).padStart(2, "0")}.${extension}`;
    } else {
      path = "schuelerarbeiten/sammelscan.pdf";
    }
    const digest = await crypto.subtle.digest("SHA-256", content);
    manifest.push({ path, kind: entry.kind, ...(entry.kind === "submissionBundle" ? { pages: entry.index!.pages.map(({ page, workCode, source }) => ({ page, workCode, source })) } : {}),
      bytes: content.byteLength, sha256: Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("") });
    archive.file(path, content);
  }

  const hasSubmissions = attachments.some((entry) => entry.kind === "submissionBundle");
  const prompt = [
    "KORREKTURAUFTRAG · EWH-STUDIO",
    "Lies 02-ewh.json und alle Dateien unter klausur/ vollständig, bevor du Vorschläge erstellst. Die Originalklausur enthält Aufgaben, Materialien und Arbeitsanweisungen; der EWH enthält die Bewertungskriterien.",
    "04-dateiliste.json ordnet Dateien ihren Rollen zu. kind exam sind Aufgabenblätter/Materialien, keine Schülerantworten. kind submissionBundle ist EINE Sammel-PDF mit den Schülerarbeiten. Die Liste pages ordnet jede PDF-Seite lokal anhand von QR-Code oder Arbeits-ID einem workCode zu. Gruppiere sämtliche Seiten desselben Codes zu einer Arbeit, auch wenn sie in der PDF nicht aufeinanderfolgen. Prüfe die sichtbaren Codes gegen diese Seitenzuordnung. Niemals anhand von Namen, Handschrift oder benachbarten Seiten zuordnen. Bei fehlenden, fremden oder widersprüchlichen IDs nachfragen und die betroffenen Arbeiten nicht bewerten. Gib Belege mit der ursprünglichen PDF-Seitennummer an.",
    hasSubmissions
      ? "Dieses Paket enthält einen lokal zugeordneten Sammelscan. Bewerte nur tatsächlich enthaltene Antworten der in pages zugeordneten Arbeitscodes; fehlende Arbeiten oder Seiten niemals erfinden."
      : "Dieses Paket enthält noch keine Schülerantworten. Bitte die Lehrkraft um die vorbereiteten Schülerarbeiten einschließlich Arbeitscode bitten. Ohne diese Unterlagen keine Bewertung erzeugen.",
    pack.instructions,
    "Sobald Schülerantworten vorliegen, gib zwei getrennte Dateien zurück: korrigierte-schuelerarbeiten.pdf mit roten Markierungen auf den Originalscans und ewh-ergebnisse.json gemäß 03-ergebnisvorlage.json. Nur die JSON-Datei enthält ausschließlich das ausgefüllte JSON-Objekt. Der Inhalt von 02-ewh.json ist der Korrekturauftrag und darf nicht als Ergebnis zurückgegeben werden. Lasse Arbeiten ohne Antworten in der JSON weg und erfinde keine Korrekturmarkierungen für fehlende Antworten. Keine Note festlegen; die Lehrkraft prüft beide Ausgaben und EWH berechnet die Note. Falls PDF-Bearbeitung nicht verfügbar ist, melde dies ausdrücklich, statt eine fertige PDF zu behaupten.",
  ].join("\n\n");
  const guide = [
    "EWH-STUDIO · IN 5 SCHRITTEN ZUR KORREKTUR",
    "1. ZIP entpacken. klausur/ enthält die Aufgabenblätter und Materialien; schuelerarbeiten/ gegebenenfalls die vorbereiteten Antworten.",
    "2. Im schulisch freigegebenen KI-Dienst 01-ki-auftrag.txt in die Nachricht kopieren. 02-ewh.json, 03-ergebnisvorlage.json, 04-dateiliste.json und die Klausur- und Schülerdateien gemeinsam anhängen. Bei Uploadgrenzen einen neuen Durchlauf mit kleinerer Sammel-PDF vorbereiten; Klausur und EWH jedes Mal mitgeben.",
    hasSubmissions
      ? "3. Die Sammel-PDF enthält die handschriftlichen Schülerarbeiten. 04-dateiliste.json ordnet ihre Seiten automatisch per QR-Code/Arbeits-ID zu. Die Korrektur erfolgt im externen KI-Werkzeug. Zwei getrennte Dateien anfordern: korrigierte-schuelerarbeiten.pdf mit roten Markierungen auf den Scanseiten und ewh-ergebnisse.json mit den Punktvorschlägen. Die PDF selbst prüfen und für die Rückgabe aufbewahren. Kann das Werkzeug keine PDF bearbeiten, muss es dies ausdrücklich mitteilen."
      : "3. Noch keine Schülerarbeiten enthalten: eine geprüfte Sammel-PDF mit QR-Code/Arbeits-ID auf jeder Seite ergänzen. Ohne Schülerantworten keine Korrektur anfordern.",
    "4. Beide Ergebnisdateien lokal speichern. EWH später öffnen, Lerngruppe entsperren und nur ewh-ergebnisse.json im gespeicherten KI-Wartestand auswählen. Paketkennung unverändert lassen. Nur das ausgefüllte Ergebnis importieren, nicht ZIP, EWH oder leere Vorlage. Die rot korrigierte PDF wird nicht in EWH importiert.",
    "5. PDF-Markierungen und Punktvorschläge am Original prüfen. Geprüfte Punkte in EWH übernehmen; EWH berechnet Summen und Noten. Nach der Abschlussprüfung die extern korrigierte PDF zurückgeben; einen ergänzenden Schülerbogen bei Bedarf unter Ergebnis & Druck ausgeben.",
    "Ein Korrekturprofil gilt für alle Arbeiten. Punkte richten sich nach dem EWH. Vor dem Serieneinsatz mit selbst korrigierten Beispielarbeiten vergleichen.",
    pack.privacyNotice,
    "Dateiinhalte und Metadaten bleiben unverändert. Namen vorher entfernen und die vertrauliche Zuordnung niemals beifügen. Das ZIP ist unverschlüsselt und wird von EWH nicht hochgeladen. Downloads und entpackte Dateien selbst schützen bzw. löschen.",
  ].join("\n\n");

  archive.file("START_HIER.txt", guide);
  archive.file("01-ki-auftrag.txt", prompt);
  archive.file("02-ewh.json", JSON.stringify({ ...pack, attachments: manifest }, null, 2));
  archive.file("03-ergebnisvorlage.json", JSON.stringify(pack.resultTemplate, null, 2));
  archive.file("04-dateiliste.json", JSON.stringify({ format: "ewh-correction-files", version: 1, packageId: pack.packageId, examRef: pack.rubric.examRef, rubricHash: pack.rubricHash, files: manifest }, null, 2));
  // PDFs and scan images are already compressed. STORE avoids expensive recompression.
  const bytes = await archive.generateAsync({ type: "uint8array", compression: "STORE" });
  return { blob: new Blob([new Uint8Array(bytes)], { type: "application/zip" }), manifest };
};
