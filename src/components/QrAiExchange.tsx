import { runPrivacyPreflight, type PrivacyPreflight } from "../utils/privacyPreflight";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Exam, QrCorrectionCheckpoint, QrPrintPlan } from "../types";
import { createQrCorrectionCheckpoint } from "../utils/qrCorrectionSession";
import {
  createCorrectionPackage, getCorrectionRubricSignature, MAX_CORRECTION_IMPORT_BYTES,
  parseCorrectionResults, type CorrectionResults, type CorrectionSubmission, type ReviewedCorrection,
} from "../utils/qrCorrection";
import { prepareFileSave } from "../utils/export";
import { createCorrectionArchive, type CorrectionAttachment } from "../utils/qrCorrectionArchive";
import { QrCorrectionFiles } from "./QrCorrectionFiles";
import { CorrectionProfileForm } from "./CorrectionProfileForm";
import { defaultCorrectionProfile, type CorrectionProfile } from "../utils/correctionProfile";
import type { QrCorrectionStudent } from "./QrCorrectionPanel";
import { Field } from "./ui";
import { QrWizardFrame } from "./QrWizardFrame";
import { formatDateTime, formatNumber } from "../utils/format";

type Props = {
  exam: Exam;
  examRef: string;
  students: QrCorrectionStudent[];
  onApplyReviewed: (result: ReviewedCorrection) => boolean;
  context: string;
  groupId: string;
  checkpoint: QrCorrectionCheckpoint | null;
  printPlan: QrPrintPlan;
  onSaveCheckpoint: (checkpoint: QrCorrectionCheckpoint | null) => Promise<boolean>;
  codesReady: boolean;
  printStep: ReactNode;
  startAtResults: boolean;
  onExit: () => void;
  onOpenResults: () => void;
};

const SubmissionReview = ({ submission, student, exam, rubricSignature, onApplyReviewed }: {
  submission: CorrectionSubmission;
  student: QrCorrectionStudent;
  exam: Exam;
  rubricSignature: string;
  onApplyReviewed: Props["onApplyReviewed"];
}) => {
  const [scores, setScores] = useState<Record<string, string>>(() => Object.fromEntries(submission.tasks.map((task) => [task.taskId, task.points === null ? "" : String(task.points)])));
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [identityChecked, setIdentityChecked] = useState(false);
  const [overwrite, setOverwrite] = useState(false);
  const [includeFeedback, setIncludeFeedback] = useState(false);
  const [feedback, setFeedback] = useState(submission.feedback);
  const [applied, setApplied] = useState(false);
  const tasks = new Map(exam.sections.flatMap((section) => section.tasks.map((task) => [task.id, task] as const)));
  const validScore = (taskId: string) => scores[taskId]?.trim() !== "" && Number.isFinite(Number(scores[taskId])) && Number(scores[taskId]) >= 0 && Number(scores[taskId]) <= tasks.get(taskId)!.maxPoints;
  const conflicts = submission.tasks.some((task) => Object.prototype.hasOwnProperty.call(student.taskScores, task.taskId));
  const canApply = !applied && student.participates && identityChecked && (!conflicts || overwrite) &&
    submission.tasks.every((task) => validScore(task.taskId) && checked[task.taskId]);

  return <article className="rounded-xl border p-4 space-y-4" aria-label={`Ergebnisprüfung ${submission.workCode}`}>
    <div><h3 className="font-semibold break-words">{student.label} · <code>{submission.workCode}</code></h3>
      <p className="themed-muted mt-1 text-sm">{submission.tasks.length} von {tasks.size} Aufgaben im Vorschlag. Fehlende Aufgaben bleiben unverändert und werden nicht als null Punkte erfasst.</p>
    </div>
    {!student.participates ? <p className="callout callout-warning">Keine Teilnahme eingetragen. Zuerst im Korrekturbereich die Teilnahme prüfen; eine Übernahme ist gesperrt.</p> : null}
    {submission.tasks.map((proposal) => {
      const task = tasks.get(proposal.taskId)!;
      return <div key={task.id} className="surface-muted rounded-xl border p-3 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0"><h4 className="font-semibold break-words">{task.title || "Aufgabe"} · maximal {formatNumber(task.maxPoints)} Punkte</h4>
            <p className="themed-muted text-sm">Bisher: {Object.prototype.hasOwnProperty.call(student.taskScores, task.id) ? `${formatNumber(student.taskScores[task.id])} Punkte` : "unbewertet"}</p>
          </div>
          <Field label={`Geprüfte Punkte · ${task.title || task.id}`}><input aria-label={`Geprüfte Punkte · ${task.title || task.id}`} className="field w-28" type="number" min={0} max={task.maxPoints} step="any" disabled={applied} value={scores[task.id]} onChange={(event) => {
            setScores((current) => ({ ...current, [task.id]: event.target.value }));
            setChecked((current) => ({ ...current, [task.id]: false }));
          }} /></Field>
        </div>
        {proposal.needsReview || proposal.points === null ? <p className="text-sm font-semibold">⚑ KI meldet Unsicherheit · Originalarbeit besonders prüfen.</p> : null}
        <p className="whitespace-pre-wrap break-words text-sm"><strong>Begründung:</strong> {proposal.reason || "Kein Begründungstext geliefert."}</p>
        <p className="whitespace-pre-wrap break-words text-sm"><strong>Beleg:</strong> {proposal.evidence || "Kein Beleg geliefert. Mit der Originalarbeit abgleichen."}</p>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" disabled={applied || !validScore(task.id)} checked={checked[task.id] ?? false} onChange={(event) => setChecked((current) => ({ ...current, [task.id]: event.target.checked }))} />Aufgabe und Punkte anhand der Originalarbeit geprüft</label>
      </div>;
    })}
    <Field label="Rückmeldung zur Prüfung"><textarea aria-label="Rückmeldung zur Prüfung" className="field min-h-24" maxLength={10_000} disabled={applied} value={feedback} onChange={(event) => { setFeedback(event.target.value); setIdentityChecked(false); }} /></Field>
    <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" disabled={applied} checked={includeFeedback} onChange={(event) => { setIncludeFeedback(event.target.checked); setIdentityChecked(false); }} />Geprüfte Rückmeldung an den vorhandenen Lehrkraftkommentar anhängen</label>
    {conflicts && !applied ? <div className="callout callout-warning"><p className="text-sm">Für mindestens eine dieser Aufgaben sind bereits Punkte gespeichert.</p>
      <label className="mt-2 flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={overwrite} onChange={(event) => setOverwrite(event.target.checked)} />Vorhandene Punkte dieser Aufgaben ausdrücklich ersetzen</label>
    </div> : null}
    <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" disabled={applied} checked={identityChecked} onChange={(event) => setIdentityChecked(event.target.checked)} />Zuordnung zur Person, Vollständigkeit der Scanseiten und Rückmeldung geprüft. Ich verantworte die Bewertung.</label>
    <button type="button" className="button-primary" disabled={!canApply} onClick={() => {
      if (!canApply) return;
      const success = onApplyReviewed({ workCode: submission.workCode, rubricSignature,
        taskScores: Object.fromEntries(submission.tasks.map((task) => [task.taskId, Number(scores[task.taskId])])),
        feedback: includeFeedback ? feedback : "", overwriteExisting: overwrite });
      if (success) setApplied(true);
    }}>{applied ? "Geprüfte Ergebnisse übernommen" : "Geprüfte Ergebnisse in EWH übernehmen"}</button>
    {applied ? <p role="status" className="text-sm">Gespeichert. Die abschließende Durchsicht unter „Ergebnis & Druck“ bleibt offen.</p> : null}
  </article>;
};

export const QrAiExchange = ({ exam, examRef, students, onApplyReviewed, context, groupId, checkpoint, onSaveCheckpoint, printPlan, codesReady, printStep, startAtResults, onExit, onOpenResults }: Props) => {
  const [step, setStep] = useState(checkpoint || startAtResults ? 4 : 0);
  const [gradingPackage, setGradingPackage] = useState<Awaited<ReturnType<typeof createCorrectionPackage>> | null>(null);
  const [profile, setProfile] = useState<CorrectionProfile>(() => checkpoint?.profile ?? ({ ...defaultCorrectionProfile }));
  const [profileConfirmed, setProfileConfirmed] = useState(Boolean(checkpoint));
  const [assignmentConfirmed, setAssignmentConfirmed] = useState(Boolean(checkpoint));
  const [appliedCodes, setAppliedCodes] = useState<Set<string>>(() => new Set());
  const [attachments, setAttachments] = useState<CorrectionAttachment[]>([]);
  const [acknowledged, setAcknowledged] = useState(false);
  const [preflight, setPreflight] = useState<{ key: string; report: PrivacyPreflight } | null>(null);
  const [saving, setSaving] = useState(false);
  const [filesBusy, setFilesBusy] = useState(false);
  const [exported, setExported] = useState(false);
  const [raw, setRaw] = useState("");
  const [preview, setPreview] = useState<CorrectionResults | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const exportRequestRef = useRef(0);
  const codesKey = JSON.stringify(students.filter((student) => student.workCode).map((student) => student.workCode));
  const rubricSignature = getCorrectionRubricSignature(exam, examRef);
  const attachmentKey = attachments.map((entry) => entry.id).join(":");
  const localTermsKey = JSON.stringify([...students.flatMap((student) => student.label.split(/[·,]/).map((part) => part.trim())), exam.meta.teacher, exam.meta.course].filter(Boolean));
  const preflightKey = JSON.stringify([attachmentKey, rubricSignature, localTermsKey]);
  const preflightReady = preflight?.key === preflightKey;
  useEffect(() => {
    if (step !== 3 || !gradingPackage || !attachments.length) return;
    const controller = new AbortController();
    setAcknowledged(false);
    setPreflight(null);
    void runPrivacyPreflight(attachments, gradingPackage.workCodes, gradingPackage.rubric, JSON.parse(localTermsKey) as string[], controller.signal)
      .then((report) => { if (!controller.signal.aborted) setPreflight({ key: preflightKey, report }); })
      .catch(() => { if (!controller.signal.aborted) setError("Die Datenschutzprüfung konnte nicht abgeschlossen werden. Bitte Dateiauswahl prüfen."); });
    return () => controller.abort();
  }, [step, attachments, gradingPackage, localTermsKey, preflightKey]);
  const hasExam = attachments.some((entry) => entry.kind === "exam");
  const unresolvedPages = attachments.some((entry) => entry.kind === "submissionBundle" && (!entry.index?.pages.length || entry.index.pages.some((page) => !page.workCode)));
  const rubricChanged = Boolean(checkpoint && gradingPackage && checkpoint.rubricHash !== gradingPackage.rubricHash);
  const allImportedApplied = Boolean(preview && preview.submissions.every((entry) => appliedCodes.has(entry.workCode)));

  useEffect(() => () => { exportRequestRef.current += 1; }, []);
  useEffect(() => {
    let live = true;
    setGradingPackage(null);
    setPreview(null);
    setAcknowledged(false);
    setExported(false);
    setError("");
    // Codes are prepared in the first wizard step. The initial state is not an error.
    if (!(JSON.parse(codesKey) as string[]).length) return;
    void createCorrectionPackage(exam, examRef, JSON.parse(codesKey) as string[], profile, checkpoint?.packageId).then((result) => {
      if (live) setGradingPackage(result);
    }).catch((cause: unknown) => { if (live) setError(cause instanceof Error ? cause.message : "KI-Paket konnte nicht vorbereitet werden."); });
    return () => { live = false; };
  }, [exam, examRef, codesKey, profile, attachmentKey, checkpoint?.packageId]);

  const changeStep = (next: number) => { setError(""); setStatus(""); setStep(next); };
  const setSource = (value: string) => { setAppliedCodes(new Set()); setRaw(value); setPreview(null); setError(""); setStatus(""); };
  const savePackage = async () => {
    if (!preflightReady || !gradingPackage || !profileConfirmed || !assignmentConfirmed || !acknowledged || !hasExam || checkpoint || saving || filesBusy || unresolvedPages) return;
    const request = ++exportRequestRef.current;
    setSaving(true);
    setError("");
    setStatus("");
    try {
      const target = await prepareFileSave("ewh-ki-paket.zip", { description: "EWH-Korrekturpaket mit Originalklausur", accept: { "application/zip": [".zip"] } });
      if (!target || request !== exportRequestRef.current) return;
      const { blob, manifest } = await createCorrectionArchive(gradingPackage, attachments);
      if (request !== exportRequestRef.current) return;
      await target.save(blob);
      if (request !== exportRequestRef.current) return;
      const saved = await onSaveCheckpoint(createQrCorrectionCheckpoint(gradingPackage, manifest, groupId, printPlan));
      if (request !== exportRequestRef.current) return;
      if (!saved) { setError("Das ZIP wurde erstellt, der Wartestand aber nicht gespeichert. Bitte den lokalen Speicher prüfen."); return; }
      setExported(true);
      setStep(4);
      setStatus("Wartestand gespeichert.");
    } catch (cause) { if (request === exportRequestRef.current) setError(cause instanceof Error ? cause.message : "Das KI-Paket konnte nicht gespeichert werden."); }
    finally { if (request === exportRequestRef.current) setSaving(false); }
  };
  const resetCheckpoint = async () => {
    if (saving) return;
    setSaving(true);
    try {
      if (!await onSaveCheckpoint(null)) { setError("Wartestand konnte nicht geändert werden."); return; }
      setAttachments([]); setRaw(""); setPreview(null); setAppliedCodes(new Set());
      setProfileConfirmed(false); setAssignmentConfirmed(false); setAcknowledged(false); setExported(false);
      changeStep(0);
    } finally { setSaving(false); }
  };
  const finishCheckpoint = async () => {
    if (saving || !allImportedApplied) return;
    setSaving(true);
    try { if (await onSaveCheckpoint(null)) { setStatus("Wartestand beendet. Die übernommenen Bewertungen bleiben gespeichert."); } }
    finally { setSaving(false); }
  };
  const applyReviewed = (result: ReviewedCorrection) => {
    const success = onApplyReviewed(result);
    if (success) setAppliedCodes((current) => new Set([...current, result.workCode]));
    return success;
  };
  const steps = ["Drucken", "Profil", "Dateien", "KI-Auftrag", "Prüfen"];
  const instructions = [
    "Leere QR-Schreibseiten zur eigenen Klausur drucken. Handschriftliche Arbeiten anschließend am Kopierer als eine Sammel-PDF scannen. Schon gedruckt? Weiter zum Profil.",
    "Ton und Umfang wählen. Die Punkte richten sich in jedem Fall nach dem EWH.",
    "Originalklausur und eine Sammel-PDF aller Schülerarbeiten auswählen. Seiten werden per QR-Code/ID zugeordnet.",
    "Unterlagen selbst an die freigegebene KI geben. Dort rot korrigierte PDF und separate Ergebnis-JSON anfordern.",
    checkpoint ? "Passende Ergebnis-JSON hochladen, prüfen und übernehmen." : "Das ausgefüllte Ergebnis-JSON der KI einlesen. Jeden Vorschlag am Original prüfen und erst dann übernehmen.",
  ];
  const nextDisabled = step === 0 ? !codesReady : step === 1 ? !profileConfirmed : step === 2 ? !(checkpoint || (hasExam && assignmentConfirmed && !unresolvedPages && !filesBusy)) : step === 3 ? !(checkpoint || exported || startAtResults) : false;
  const nextHint = step === 0 ? "Zuerst Arbeitscodes vorbereiten." : step === 1 ? "Korrekturprofil bestätigen." : step === 2 ? "Originalklausur auswählen, Seitenzuordnung prüfen und passenden EWH bestätigen." : "Zuerst das KI-Paket speichern.";
  return <QrWizardFrame context={context} steps={steps} step={step} instruction={instructions[step]}
    onBack={() => step === 0 ? onExit() : changeStep(step - 1)} busy={saving || filesBusy} onStepBack={changeStep} completedThrough={checkpoint ? 4 : 0} nextHint={nextHint}
    onNext={() => step === 4 ? onOpenResults() : changeStep(step + 1)} nextDisabled={nextDisabled}
    nextLabel={step === 4 ? "Ergebnis & Druck öffnen" : `Weiter: ${steps[step + 1]}`}>
    <div hidden={step !== 0}>{printStep}</div>
    <div hidden={step !== 1}>
      <CorrectionProfileForm profile={profile} confirmed={profileConfirmed} disabled={saving || Boolean(checkpoint)} onChange={(next) => { setProfile(next); setProfileConfirmed(false); setAcknowledged(false); setExported(false); setStatus(""); }} onConfirm={(confirmed) => { setProfileConfirmed(confirmed); setAcknowledged(false); setExported(false); }} />
    </div>
    <div hidden={step !== 2}>
      <p className="mb-4 text-sm"><strong>Zugeordneter EWH:</strong> {exam.meta.title || "Klassenarbeit"}</p>
      {checkpoint ? <p className="qr-waiting text-sm">{checkpoint.examFileCount} Klausur-/Materialdateien · {checkpoint.submissionFileCount} Sammel-PDF im exportierten Paket. Für den Ergebnisimport musst du diese Dateien nicht erneut auswählen.</p> : <>
      <QrCorrectionFiles attachments={attachments} students={students} examRef={examRef} disabled={saving || filesBusy} onBusyChange={(busy) => { setFilesBusy(busy); if (busy) { setAssignmentConfirmed(false); setAcknowledged(false); } }} onChange={(files) => { setAttachments(files); setAssignmentConfirmed(false); setAcknowledged(false); setExported(false); setStatus(""); setError(""); }} />
      <label className="mt-4 flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" disabled={saving || filesBusy} checked={assignmentConfirmed} onChange={(event) => setAssignmentConfirmed(event.target.checked)} />Originalklausur und dieser EWH gehören zusammen</label>
      </>}
    </div>
    {step === 3 && checkpoint ? <div className="qr-waiting"><h4>{saving ? "Wartestand wird gespeichert …" : "Paket bereits gespeichert"}</h4><p>Du kannst direkt zur Ergebnis-JSON zurückkehren. Neue Dateien oder andere Kriterien benötigen einen neuen Durchlauf.</p></div> : step === 3 ? <div className="space-y-4">
      <p className="text-sm">Im ZIP: EWH, Originalklausur, {attachments.filter((entry) => entry.kind === "submissionBundle").length} Sammel-PDF, KI-Auftrag und Ergebnisvorlage.</p>
      {!attachments.some((entry) => entry.kind === "submissionBundle") ? <p className="callout callout-warning text-sm">Vorbereitungspaket ohne Schülerantworten. Diese vor der KI-Korrektur ergänzen.</p> : null}
      <ol className="list-decimal space-y-2 pl-5 text-sm"><li>ZIP entpacken und <strong>START_HIER.txt</strong> lesen.</li><li>KI-Auftrag kopieren. EWH, Dateiliste, Vorlage, Klausur und Schüler-Scans im externen KI-Werkzeug anhängen.</li><li>Zwei Ausgaben anfordern: eine <strong>rot korrigierte PDF der Scanseiten</strong> für die Rückgabe und eine <strong>Ergebnis-JSON mit den Punkten</strong> für EWH.</li></ol>
      <p className="text-sm">Die PDF-Korrektur erfolgt im externen Werkzeug. Es muss PDF-Dateien bearbeiten und ausgeben können. Beide Ausgaben am Original prüfen.</p>
      <p className="text-sm leading-6"><strong>Freiwillig und auf eigenes Risiko.</strong> KI kann irren. Du verantwortest Bewertung und Datenschutz. EWH schwärzt keine Dateien und lädt nichts an eine KI hoch.</p>
      <details><summary className="cursor-pointer text-sm font-semibold">EWH-Paketinhalt ansehen</summary><pre className="qr-package-preview mt-3 max-h-80 overflow-auto rounded-lg border p-3 text-xs">{gradingPackage ? JSON.stringify(gradingPackage, null, 2) : "Bitte zuerst EWH und Arbeitscodes vorbereiten."}</pre></details>
      <section className="surface-muted rounded-xl border p-3 space-y-2 text-sm" aria-label="Lokale Datenschutzprüfung" aria-live="polite">
        <h4 className="font-semibold">Lokale Datenschutzprüfung</h4>
        {!preflightReady ? <p>Dateien werden ausschließlich lokal geprüft …</p> : <>
          {preflight.report.removed.map((text) => <p key={text}>{text}</p>)}
          <ul>{preflight.report.files.map((file) => <li key={file.id} className="my-2 break-words">
            <strong>{attachments.find((entry) => entry.id === file.id)?.file.name}</strong>: {file.status === "checked" ? "PDF-Prüfung durchgeführt" : "Nicht geprüft"}
            {[...file.findings, ...file.limitations].map((text) => <p key={text}>{text}</p>)}
          </li>)}</ul>
          {preflight.report.rubricIdentityMatch ? <p role="alert">Der EWH-Freitext enthält möglicherweise identifizierende Angaben. Vor der Weitergabe prüfen und gegebenenfalls bearbeiten.</p> : <p>Lokaler Textabgleich im EWH durchgeführt; unbekannte Namen und andere Identifikatoren können unerkannt bleiben.</p>}
          {preflight.report.limitations.map((text) => <p key={text}>{text}</p>)}
        </>}
      </section>
      <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" disabled={saving} checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} />Originalklausur, EWH, Zuordnung, Inhalte, Metadaten und schulische Freigabe geprüft. Ich nutze KI freiwillig in eigener Verantwortung und auf eigenes Risiko.</label>
      <button type="button" className="button-primary" disabled={saving || !preflightReady || !gradingPackage || !profileConfirmed || !assignmentConfirmed || !acknowledged || !hasExam || filesBusy || unresolvedPages} onClick={() => void savePackage()}>{saving ? "KI-Paket wird erstellt …" : "KI-Paket mit Klausur speichern (.zip)"}</button>
    </div> : null}
    {step === 4 ? <div className="space-y-4">
      {checkpoint && !preview ? <div className="qr-waiting" aria-label="Gespeicherter KI-Wartestand">
        <h4>Auf KI-Ergebnis warten</h4><p>Stand gespeichert. ZIP entpacken, START_HIER.txt lesen und im externen KI-Werkzeug die rot korrigierte PDF sowie die Ergebnis-JSON erstellen.</p>
        <dl><dt>EWH</dt><dd>{exam.meta.title || "Klassenarbeit"}</dd><dt>Export</dt><dd>{formatDateTime(checkpoint.exportedAt)}</dd><dt>Dateien</dt><dd>{checkpoint.examFileCount} {checkpoint.examFileCount === 1 ? "Klausurdatei" : "Klausurdateien"} · {checkpoint.submissionFileCount} Sammel-PDF · {checkpoint.submissionCount} {checkpoint.submissionCount === 1 ? "Arbeit" : "Arbeiten"}</dd></dl>
        <p className="mt-3">Du kannst EWH schließen und später hier fortsetzen. Originaldateien musst du nicht erneut auswählen; sie bleiben im ZIP.</p>
      </div> : null}
      {rubricChanged ? <p role="alert" className="callout callout-warning text-sm">Der EWH wurde seit dem Paketexport geändert. Stelle zuerst den exportierten EWH über den EWH-Verlauf wieder her oder bereite ein neues Paket vor. Alte Vorschläge werden nicht auf die geänderten Kriterien übertragen.</p> : null}
      {!codesReady ? <p className="callout callout-warning text-sm">Für diese Lerngruppe fehlen Arbeitscodes. Im Schritt „Drucken“ vorbereiten.</p> : null}
      <p className="text-sm">Die rot korrigierte PDF bleibt bei dir für Prüfung und Rückgabe. Hier nur die Ergebnis-JSON einlesen und die geprüften Punkte in EWH übernehmen.</p>
      <Field label="Ergebnisdatei (.json)"><input aria-label="Ergebnisdatei (.json)" className="field" type="file" accept=".json,application/json" onChange={async (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        setSource("");
        if (/\.zip$/i.test(file.name)) { setError("Bitte die ZIP-Datei entpacken und die Unterlagen an die KI geben. Hier nur das ausgefüllte Ergebnis-JSON der KI auswählen."); return; }
        if (/\.pdf$/i.test(file.name)) { setError("Die rot korrigierte PDF bleibt bei dir. Bitte hier nur die Ergebnisdatei (.json) für die Punkte auswählen."); return; }
        if (file.size > MAX_CORRECTION_IMPORT_BYTES) { setError("Die Ergebnisdatei ist zu groß (maximal 2 MB)."); return; }
        try { setSource(await file.text()); } catch { setError("Die Datei konnte nicht gelesen werden."); }
      }} /></Field>
      <details><summary className="cursor-pointer text-sm font-semibold">Oder Ergebnis-JSON einfügen</summary><Field label="Ergebnis-JSON"><textarea aria-label="Ergebnis-JSON" className="field mt-3 min-h-36 font-mono text-xs" maxLength={MAX_CORRECTION_IMPORT_BYTES} value={raw} onChange={(event) => setSource(event.target.value)} placeholder='{"format":"ewh-correction-results","version":1,…}' /></Field></details>
      <button type="button" className="button-secondary" disabled={!gradingPackage || !raw.trim() || rubricChanged} onClick={() => {
        if (!gradingPackage) return;
        setError(""); setStatus(""); setPreview(null);
        try {
          setPreview(parseCorrectionResults(raw, { exam, examRef, rubricHash: gradingPackage.rubricHash, packageId: checkpoint?.packageId, workCodes: students.map((student) => student.workCode).filter(Boolean) }));
          setStatus("Vorschau geprüft. Noch keine Bewertung übernommen.");
        } catch (cause) { setError(cause instanceof Error ? cause.message : "Ergebnisse konnten nicht geprüft werden."); }
      }}>Ergebnisvorschau prüfen</button>
      {preview?.submissions.map((submission) => <SubmissionReview key={submission.workCode} submission={submission} student={students.find((student) => student.workCode === submission.workCode)!} exam={exam} rubricSignature={rubricSignature} onApplyReviewed={applyReviewed} />)}
      {checkpoint && allImportedApplied ? <div className="rounded-xl border p-4 text-sm"><p>Alle Ergebnisse dieses Imports übernommen. Wenn keine weiteren Ergebnisdateien folgen:</p><button type="button" className="button-secondary mt-3" disabled={saving} onClick={() => void finishCheckpoint()}>Wartestand abschließen</button></div> : null}
      {checkpoint ? <details className="text-sm"><summary className="cursor-pointer font-semibold">Neues Paket vorbereiten</summary><p className="mt-2 themed-muted">Damit beendest du diesen Wartestand. Vorhandene Bewertungen und heruntergeladene Dateien bleiben erhalten.</p><button type="button" className="button-secondary mt-3" disabled={saving} onClick={() => void resetCheckpoint()}>Neuen Durchlauf starten</button></details> : null}
      <p className="themed-muted text-sm">Nach der Übernahme: Abschlussprüfung durchführen und die extern korrigierte PDF zurückgeben. Ergänzende Schülerbögen findest du unter „Ergebnis & Druck“.</p>
    </div> : null}
    {error ? <p role="alert" className="mt-4 text-sm text-rose-700 dark:text-rose-300">{error}</p> : null}
    {status ? <p role="status" className="mt-4 text-sm">{status}</p> : null}
  </QrWizardFrame>;
};
