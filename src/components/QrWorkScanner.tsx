import { useEffect, useRef, useState } from "react";
import type { IScannerControls } from "@zxing/browser";
import { decodeCorrectionQr } from "../utils/qrCorrection";
import { CameraIcon } from "./icons";
import { Card, Field } from "./ui";

export const QrWorkScanner = ({ examRef, students, onOpenStudent }: {
  examRef: string;
  students: { id: string; workCode: string }[];
  onOpenStudent: (studentId: string) => void;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const requestRef = useRef(0);
  const [active, setActive] = useState(false);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  useEffect(() => () => { requestRef.current += 1; controlsRef.current?.stop(); }, []);

  const stop = () => {
    requestRef.current += 1;
    controlsRef.current?.stop();
    controlsRef.current = null;
    setActive(false);
  };

  const resolveStudent = (value: string, qrOnly = false) => {
    const workCode = decodeCorrectionQr(value, examRef) ?? (qrOnly ? null : value.trim());
    const matches = students.filter((student) => student.workCode && student.workCode === workCode);
    if (matches.length !== 1) {
      setError("Arbeitscode unbekannt oder andere Klassenarbeit. Bitte die aktive Klassenarbeit und Lerngruppe prüfen.");
      return;
    }
    stop();
    onOpenStudent(matches[0].id);
  };

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Keine Kamera verfügbar. Nutze HTTPS oder localhost und erlaube den Kamerazugriff. Alternativ den Arbeitscode eingeben.");
      return;
    }
    const request = ++requestRef.current;
    setActive(true);
    setError("");
    try {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (request !== requestRef.current || !videoRef.current) return;
      const reader = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 250 });
      const controls = await reader.decodeFromConstraints({ audio: false, video: { facingMode: { ideal: "environment" } } }, videoRef.current, (result) => {
        if (result && request === requestRef.current) resolveStudent(result.getText(), true);
      });
      if (request !== requestRef.current) controls.stop();
      else controlsRef.current = controls;
    } catch {
      if (request !== requestRef.current) return;
      setActive(false);
      setError("Die Kamera konnte nicht geöffnet werden. Bitte die Berechtigung prüfen oder den Arbeitscode eingeben.");
    }
  };

  return <Card title="Arbeit öffnen" subtitle="QR-Code lesen oder Arbeitscode eingeben.">
    <div className="flex flex-wrap items-end gap-3">
      <Field label="Arbeitscode oder QR-Inhalt"><input aria-label="Arbeitscode oder QR-Inhalt" className="field" value={input} onChange={(event) => { setInput(event.target.value); setError(""); }} onKeyDown={(event) => { if (event.key === "Enter") resolveStudent(input); }} /></Field>
      <button type="button" className="button-primary" disabled={!input.trim()} onClick={() => resolveStudent(input)}>Arbeit zur Korrektur öffnen</button>
      <button type="button" className="button-secondary gap-2" disabled={!students.some((student) => student.workCode)} onClick={() => active ? stop() : void start()}><CameraIcon />{active ? "Kamera stoppen" : "QR mit Kamera lesen"}</button>
    </div>
    <video ref={videoRef} muted playsInline aria-label="Lokale QR-Kamera" hidden={!active} className="mt-4 max-h-80 w-full rounded-xl bg-black object-contain" />
    {error ? <p role="alert" className="mt-3 text-sm text-rose-700 dark:text-rose-300">{error}</p> : null}
    <p className="themed-muted mt-3 text-sm">Die Kamera dient nur der Zuordnung. Es werden keine Aufnahmen gespeichert oder übertragen.</p>
  </Card>;
};
