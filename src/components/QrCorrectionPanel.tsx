import { useState } from "react";
import type { Exam, QrCorrectionCheckpoint, QrPrintPlan } from "../types";
import { defaultQrPrintPlan } from "../utils/qrCorrectionSession";
import { getCorrectionRubricSignature, type ReviewedCorrection } from "../utils/qrCorrection";
import { Card } from "./ui";
import { QrWorkScanner } from "./QrWorkScanner";
import { QrAiExchange } from "./QrAiExchange";
import { QrPrintStep } from "./QrPrintStep";
import { QrWizardFrame } from "./QrWizardFrame";

export interface QrCorrectionStudent {
  id: string;
  label: string;
  workCode: string;
  taskScores: Record<string, number>;
  participates: boolean;
}

export const QrCorrectionPanel = ({ exam, examRef, groupLabel, groupId, checkpoint, onSaveCheckpoint, students, onCreateCodes, onOpenStudent, onOpenResults, onApplyReviewed }: {
  exam: Exam;
  examRef: string;
  groupLabel: string;
  groupId: string;
  checkpoint: QrCorrectionCheckpoint | null;
  onSaveCheckpoint: (checkpoint: QrCorrectionCheckpoint | null) => Promise<boolean>;
  students: QrCorrectionStudent[];
  onCreateCodes: () => void;
  onOpenStudent: (studentId: string) => void;
  onOpenResults: () => void;
  onApplyReviewed: (result: ReviewedCorrection) => boolean;
}) => {
  const [mode, setMode] = useState<"manual" | "ai" | null>(checkpoint ? "ai" : null);
  const [printPlan, setPrintPlan] = useState<QrPrintPlan>(() => checkpoint?.printPlan ?? { ...defaultQrPrintPlan });
  const [manualStep, setManualStep] = useState(0);
  const [startAtResults, setStartAtResults] = useState(false);
  const context = `${exam.meta.title || "Klassenarbeit"} · ${groupLabel}`;
  const hasTasks = exam.sections.some((section) => section.tasks.length > 0);
  const codesReady = students.length > 0 && students.every((student) => Boolean(student.workCode));
  const printStep = <QrPrintStep exam={exam} examRef={examRef} students={students} plan={printPlan} onPlanChange={setPrintPlan} onCreateCodes={onCreateCodes} />;
  const exit = () => { setMode(null); setManualStep(0); setStartAtResults(false); };

  if (mode === "ai") return <QrAiExchange key={getCorrectionRubricSignature(exam, examRef)} exam={exam} examRef={examRef} students={students} onApplyReviewed={onApplyReviewed} context={context} groupId={groupId} checkpoint={checkpoint} onSaveCheckpoint={onSaveCheckpoint} printPlan={printPlan} codesReady={codesReady} printStep={printStep} startAtResults={startAtResults} onExit={exit} onOpenResults={onOpenResults} />;
  if (mode === "manual") return <QrWizardFrame context={context} steps={["Drucken", "Korrigieren"]} step={manualStep}
    instruction={manualStep === 0 ? "Codes vorbereiten, Druckformat wählen und Bögen verteilen." : "Arbeitscode lesen und die zugehörige Arbeit im EWH selbst korrigieren."}
    onBack={() => manualStep ? setManualStep(0) : exit()} onNext={() => manualStep ? onOpenResults() : setManualStep(1)}
    nextLabel={manualStep === 0 ? "Weiter: Korrigieren" : "Ergebnis & Druck öffnen"} nextDisabled={manualStep === 0 && !codesReady} nextHint="Zuerst Arbeitscodes vorbereiten." onStepBack={setManualStep}>
    <div hidden={manualStep !== 0}>{printStep}</div>
    {manualStep === 1 ? <QrWorkScanner examRef={examRef} students={students} onOpenStudent={onOpenStudent} /> : null}
  </QrWizardFrame>;

  return <Card title="QR-Korrektur" subtitle={context}>
    <p className="mb-5 text-sm leading-6">Eigene Klausur vorbereiten → QR-Schreibseiten drucken → handschriftlich bearbeiten → als Sammel-PDF scannen → korrigieren.</p>
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-xl border p-4 space-y-3">
        <h3 className="font-semibold">Ohne KI</h3><p className="themed-muted text-sm">QR-Code ordnet die Arbeit zu. Du korrigierst im EWH.</p>
        <button type="button" className="button-primary" disabled={!students.length} onClick={() => setMode("manual")}>Ohne KI starten</button>
      </div>
      <div className="rounded-xl border p-4 space-y-3">
        <h3 className="font-semibold">Mit externer KI</h3><p className="themed-muted text-sm">Klausur, EWH und Sammel-PDF selbst an die KI geben. Rot korrigierte PDF dort erstellen, geprüfte Punkte hier übernehmen. Freiwillig, auf eigenes Risiko.</p>
        <button type="button" className="button-secondary" disabled={!students.length || !hasTasks} onClick={() => setMode("ai")}>{checkpoint ? "Wartestand öffnen" : "Mit KI starten"}</button>
      </div>
    </div>
    {!students.length ? <p className="mt-4 text-sm" role="status">Zuerst Personen unter „Lerngruppen“ ergänzen.</p> : !hasTasks ? <p className="mt-4 text-sm" role="status">Für KI zuerst Aufgaben und Bewertungskriterien im EWH vorbereiten.</p> : null}
    <details className="mt-5 text-sm"><summary className="cursor-pointer font-semibold">Was brauche ich?</summary>
      <ul className="mt-3 list-disc space-y-1 pl-5"><li>Einen fertigen EWH mit Kriterien und Punkten sowie eine Lerngruppe.</li><li>Für KI zusätzlich: vollständige Originalklausur und eine Sammel-PDF ohne Namen, mit QR-Code auf jeder Seite.</li><li>Ein schulisch freigegebenes KI-Werkzeug. EWH lädt nichts selbst hoch.</li></ul>
    </details>
    <button type="button" className="mt-4 text-sm underline" onClick={() => { setStartAtResults(true); setMode("ai"); }}>Ergebnis-JSON vorhanden? Direkt prüfen</button>
    {exam.answerSheetSettings?.blocks.some((block) => block.type !== "numberedGaps") ? <details className="mt-4 text-sm"><summary className="cursor-pointer">Übernommene Auswahl-Lösungsschlüssel</summary>
      {exam.answerSheetSettings.blocks.map((block) => block.type === "numberedGaps" ? null : <p key={block.id} className="mt-2 break-words"><strong>{block.title}: </strong>{block.correctAnswers.map((answer, index) => `${index + 1}: ${Array.isArray(answer) ? answer.join(" + ") : answer} (${block.answerPoints[index] ?? block.pointsPerAnswer ?? 0} P.)`).join(" · ")}</p>)}
    </details> : null}
  </Card>;
};
