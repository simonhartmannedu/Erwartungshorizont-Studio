import { useState } from "react";
import type { Exam, QrPrintPlan } from "../types";
import { printQrExamPapers, printQrLabels, printQrMapping, type QrExamPaperOptions } from "../utils/qrCorrectionPrint";
import { Field } from "./ui";
import type { QrCorrectionStudent } from "./QrCorrectionPanel";

export const QrPrintStep = ({ exam, examRef, students, plan, onPlanChange, onCreateCodes }: {
  exam: Exam;
  examRef: string;
  students: QrCorrectionStudent[];
  plan: QrPrintPlan;
  onPlanChange: (plan: QrPrintPlan) => void;
  onCreateCodes: () => void;
}) => {
  const [format, setFormat] = useState<"papers" | "labels">(plan.format);
  const [copies, setCopies] = useState(plan.copies);
  const [pagesPerStudent, setPagesPerStudent] = useState(String(plan.pagesPerStudent));
  const [ruling, setRuling] = useState<QrExamPaperOptions["ruling"]>(plan.ruling);
  const [prepareDuplex, setPrepareDuplex] = useState(plan.prepareDuplex);
  const [printing, setPrinting] = useState(false);
  const [error, setError] = useState("");
  const ready = students.filter((student) => student.workCode);
  const pageCount = Number(pagesPerStudent);
  const validPages = Number.isInteger(pageCount) && pageCount >= 1 && pageCount <= 30;
  const pagesWithSpacer = pageCount + (prepareDuplex && pageCount % 2 ? 1 : 0);
  const printLabels = async () => {
    setError("");
    setPrinting(true);
    try { await printQrLabels(examRef, ready.map((student) => student.workCode), copies); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Etiketten konnten nicht gedruckt werden."); }
    finally { setPrinting(false); }
  };
  const printPapers = async () => {
    setError("");
    setPrinting(true);
    try {
      await printQrExamPapers(examRef, ready.map((student) => student.workCode), {
        pagesPerStudent: pageCount, ruling, prepareDuplex, title: exam.meta.title || "Klassenarbeit",
      });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Klausurbögen konnten nicht gedruckt werden."); }
    finally { setPrinting(false); }
  };

  return <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <button type="button" className="button-secondary" disabled={ready.length === students.length || !students.length} onClick={onCreateCodes}>Arbeitscodes vorbereiten</button>
        <button type="button" className="button-secondary" disabled={!ready.length || printing} onClick={() => {
          setError("");
          try { printQrMapping(exam.meta.title || "Klassenarbeit", ready.map((student) => ({ workCode: student.workCode, label: student.label }))); }
          catch (cause) { setError(cause instanceof Error ? cause.message : "Zuordnung konnte nicht gedruckt werden."); }
        }}>Vertrauliche Zuordnung separat drucken</button>
      </div>
      <Field label="Druckformat"><select aria-label="Druckformat" className="field mt-4" value={format} disabled={printing} onChange={(event) => { const value = event.target.value as "papers" | "labels"; setFormat(value); onPlanChange({ ...plan, format: value }); }}><option value="papers">Klausurbögen · A4-Schreibseiten</option><option value="labels">Klebeetiketten · für vorhandene Bögen</option></select></Field>
      <fieldset hidden={format !== "papers"} className="min-w-0 mt-5 rounded-xl border p-4 space-y-3" disabled={printing}>
        <legend className="px-2 font-semibold">Fertige Klausurbögen · A4</legend>
        <p className="themed-muted text-sm">QR-Code auf jeder Seite, mit Seitenzahl und Korrekturrand. Aufgabenblätter separat austeilen.</p>
        <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Bearbeitungsseiten pro Person"><input aria-label="Bearbeitungsseiten pro Person" className="field" type="number" min={1} max={30} step={1} value={pagesPerStudent} onChange={(event) => { setPagesPerStudent(event.target.value); const value = Number(event.target.value); if (Number.isInteger(value) && value >= 1 && value <= 30) onPlanChange({ ...plan, pagesPerStudent: value }); }} /></Field>
          <Field label="Lineatur der Klausurbögen"><select aria-label="Lineatur der Klausurbögen" className="field" value={ruling} onChange={(event) => { const value = event.target.value as QrExamPaperOptions["ruling"]; setRuling(value); onPlanChange({ ...plan, ruling: value }); }}><option value="lined">Liniert · 8 mm</option><option value="squared">Kariert · 5 mm</option><option value="blank">Blanko</option></select></Field>
          <button type="button" className="button-primary" disabled={!ready.length || !validPages || ready.length * pagesWithSpacer > 1000 || printing} onClick={() => void printPapers()}>Klausurbögen als Druck-PDF</button>
        </div>
        <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={prepareDuplex} onChange={(event) => { setPrepareDuplex(event.target.checked); onPlanChange({ ...plan, prepareDuplex: event.target.checked }); }} />Für Duplex vorbereiten · bei Bedarf eine freie Rückseite je Person</label>
        <p className="themed-muted text-sm">{validPages ? `${pageCount} Bearbeitungsseiten${prepareDuplex && pageCount % 2 ? " + 1 freie Rückseite" : ""} je Person · ${ready.length * pagesWithSpacer} Druckseiten insgesamt.` : "Bitte eine ganze Seitenzahl von 1 bis 30 eingeben."} {prepareDuplex ? "Doppelseitigen Druck anschließend auch im Druckdialog aktivieren." : "Einseitig drucken."}</p>
        {validPages && ready.length * pagesWithSpacer > 1000 ? <p role="alert" className="text-sm">Maximal 1.000 Druckseiten je Auftrag. Bitte die Seitenzahl reduzieren.</p> : null}
      </fieldset>
      <fieldset hidden={format !== "labels"} className="min-w-0 mt-5 rounded-xl border p-4" disabled={printing}>
        <legend className="px-2 font-semibold">Klebeetiketten · wie bisher</legend>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Etiketten je Arbeit"><select aria-label="Etiketten je Arbeit" className="field" value={copies} onChange={(event) => { const value = Number(event.target.value); setCopies(value); onPlanChange({ ...plan, copies: value }); }}>{Array.from({ length: 8 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></Field>
        <button type="button" className="button-primary" disabled={!ready.length || printing} onClick={() => void printLabels()}>{printing ? "Druck wird vorbereitet …" : "QR-Etiketten als Druck-PDF"}</button>
      </div>
      <p className="themed-muted mt-3 text-sm">A4-Ausschneidebogen ohne Namen; im Druckdialog als PDF speichern. Für mehrseitige vorhandene Klausuren mehrere Etiketten mit demselben Code verwenden.</p>
      </fieldset>
      <p className="themed-muted mt-4 text-sm">{ready.length} von {students.length} Arbeitscodes vorbereitet. Für jede Person bleibt derselbe Code auf allen Seiten dieser Klassenarbeit erhalten.</p>
      <p className="themed-muted mt-2 text-sm">Bögen anhand der vertraulichen Zuordnung verteilen. Diese Liste bleibt bei dir und gehört niemals ins KI-Paket.</p>
      {error ? <p role="alert" className="mt-3 text-sm text-rose-700 dark:text-rose-300">{error}</p> : null}
      <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold">Lokale Zuordnung anzeigen</summary>
        <ul className="mt-3 space-y-2 text-sm">{students.map((student) => <li key={student.id} className="flex flex-wrap justify-between gap-2 border-b pb-2"><span>{student.label}</span><code>{student.workCode || "Noch kein Arbeitscode"}</code></li>)}</ul>
      </details>
  </div>;
};
