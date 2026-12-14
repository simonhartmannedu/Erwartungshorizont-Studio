import { useEffect, useRef, useState } from "react";
import { CORRECTION_FILE_ACCEPT, validateCorrectionAttachments, type CorrectionAttachment } from "../utils/qrCorrectionArchive";
import { Field } from "./ui";

const FilePreview = ({ file }: { file: File }) => {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url ? <a className="underline" href={url} target="_blank" rel="noreferrer">Datei lokal ansehen</a> : null;
};

export const QrCorrectionFiles = ({ attachments, students, examRef, disabled, onBusyChange, onChange }: {
  attachments: CorrectionAttachment[];
  students: { workCode: string }[];
  examRef: string;
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
  onChange: (files: CorrectionAttachment[]) => void;
}) => {
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<{ page: number; total: number } | null>(null);
  const scanRef = useRef<AbortController | null>(null);
  useEffect(() => () => { scanRef.current?.abort(); }, []);
  const examFiles = attachments.filter((entry) => entry.kind === "exam");
  const bulk = attachments.find((entry) => entry.kind === "submissionBundle");
  const workCodes = students.map((student) => student.workCode).filter(Boolean);
  const unresolved = bulk?.index?.pages.filter((page) => !page.workCode) ?? [];
  const workCount = new Set(bulk?.index?.pages.map((page) => page.workCode).filter(Boolean)).size;
  const addOriginals = (files: FileList | null) => {
    if (!files?.length) return;
    const additions = Array.from(files).filter((file) => !examFiles.some((entry) => entry.file.name === file.name && entry.file.size === file.size && entry.file.lastModified === file.lastModified))
      .map((file): CorrectionAttachment => ({ id: crypto.randomUUID(), kind: "exam", file }));
    try {
      const next = [...examFiles, ...additions, ...(bulk ? [bulk] : [])];
      validateCorrectionAttachments(next, workCodes, false);
      onChange(next); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Dateiauswahl konnte nicht übernommen werden."); }
  };
  const readBulk = async (file: File) => {
    const entry: CorrectionAttachment = { id: crypto.randomUUID(), kind: "submissionBundle", file };
    try { validateCorrectionAttachments([...examFiles, entry], workCodes, false); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Sammel-PDF konnte nicht ausgewählt werden."); return; }
    const controller = new AbortController();
    scanRef.current?.abort(); scanRef.current = controller;
    setError(""); setProgress({ page: 0, total: 0 }); onBusyChange(true);
    try {
      const { scanSubmissionPdf } = await import("../utils/qrSubmissionPdf");
      const index = await scanSubmissionPdf(file, examRef, workCodes, setProgress, controller.signal);
      if (!controller.signal.aborted) onChange([...examFiles, { ...entry, index }]);
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Sammel-PDF konnte nicht gelesen werden.");
    } finally {
      if (scanRef.current === controller) { scanRef.current = null; setProgress(null); onBusyChange(false); }
    }
  };
  return <div className="space-y-4" aria-label="Dateien für das KI-Paket">
    <Field label="Originalklausur und Materialien" hint="Erforderlich: alle Aufgaben, Texte und Abbildungen. Mehrere Dateien möglich.">
      <input aria-label="Originalklausur und Materialien" className="field" type="file" multiple accept={CORRECTION_FILE_ACCEPT} disabled={disabled} onChange={(event) => { addOriginals(event.target.files); event.target.value = ""; }} />
    </Field>
    <Field label="Schülerarbeiten als Sammel-PDF" hint="Alle Arbeiten in einer PDF. EWH erkennt QR-Codes und PDF-Text-IDs lokal; jede Seite braucht ihre eigene Kennung.">
      <input aria-label="Schülerarbeiten als Sammel-PDF" className="field" type="file" accept=".pdf,application/pdf" disabled={disabled || !workCodes.length} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void readBulk(file); }} />
    </Field>
    {progress ? <div className="callout callout-info"><p role="status" className="text-sm">{progress.total ? `Seiten zuordnen: ${progress.page} von ${progress.total}` : "Sammel-PDF wird lokal geöffnet …"}</p><button type="button" className="button-secondary mt-2" onClick={() => scanRef.current?.abort()}>Erkennung abbrechen</button></div> : null}
    <p className="themed-muted text-sm">Sammel-PDF bis 100 MB · Originaldateien je 20 MB · Paket bis 120 MB. Namen und Metadaten vorher entfernen.</p>
    {error ? <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{error}</p> : null}
    <ul className="space-y-2 text-sm" aria-label="Ausgewählte Paketdateien">{attachments.map((entry, index) => <li key={entry.id} className="rounded-lg border p-3 space-y-2">
      <p className="break-all font-semibold">{entry.kind === "exam" ? "Originalklausur / Material" : "Sammel-PDF · alle Schülerarbeiten"} · {entry.file.name}</p>
      <div className="flex flex-wrap items-center justify-between gap-3"><span>{Math.ceil(entry.file.size / 1024)} KB · <FilePreview file={entry.file} /></span>
        <div className="flex flex-wrap gap-2">
          {entry.kind === "exam" && examFiles.length > 1 ? <>
          <button type="button" className="button-secondary" disabled={disabled || index === 0} aria-label={`Datei nach oben: ${entry.file.name}`} onClick={() => {
            const next = [...attachments]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; onChange(next);
          }}>↑</button>
          <button type="button" className="button-secondary" disabled={disabled || index >= examFiles.length - 1} aria-label={`Datei nach unten: ${entry.file.name}`} onClick={() => {
            const next = [...attachments]; [next[index], next[index + 1]] = [next[index + 1], next[index]]; onChange(next);
          }}>↓</button></> : null}
          <button type="button" className="button-secondary" disabled={disabled} aria-label={`Datei entfernen: ${entry.file.name}`} onClick={() => { onChange(attachments.filter((file) => file.id !== entry.id)); setError(""); }}>Entfernen</button>
        </div>
      </div>
      {entry.kind === "submissionBundle" && entry.index ? <p role="status">{entry.index.pages.length - unresolved.length} von {entry.index.pages.length} {entry.index.pages.length === 1 ? "Seite" : "Seiten"} zugeordnet · {workCount} {workCount === 1 ? "Arbeit" : "Arbeiten"}.</p> : null}
    </li>)}</ul>
    {unresolved.length ? <p role="alert" className="callout callout-warning text-sm">Keine eindeutige Zuordnung auf PDF-Seite {unresolved.map((page) => page.page).join(", ")}. QR-Code/Arbeits-ID prüfen und die korrigierte Sammel-PDF auswählen. Der Export bleibt bis dahin gesperrt.</p> : null}
    {!bulk ? <p className="callout callout-warning text-sm">Ohne Sammel-PDF: Vorbereitungspaket. Schülerantworten vor der KI-Korrektur ergänzen.</p> : null}
  </div>;
};
