import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, ScanIcon } from "./icons";

export const QrWizardFrame = ({ context, steps, step, instruction, children, onBack, onNext, nextLabel, nextDisabled = false, nextHint, busy = false, onStepBack, completedThrough = 0 }: {
  context: string;
  steps: string[];
  step: number;
  instruction: string;
  children: ReactNode;
  onBack: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  nextHint?: string;
  busy?: boolean;
  onStepBack?: (step: number) => void;
  completedThrough?: number;
}) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const previousStepRef = useRef(step);
  const [visited, setVisited] = useState(() => new Set([step]));
  const id = useId();
  useEffect(() => {
    setVisited((current) => current.has(step) ? current : new Set([...current, step]));
    const previous = previousStepRef.current;
    previousStepRef.current = step;
    headingRef.current?.focus({ preventScroll: true });
    if (previous === step) return;
    headingRef.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches || !sectionRef.current?.animate) return;
    const animation = sectionRef.current.animate([
      { opacity: 0.55, transform: `translateX(${step > previous ? 12 : -12}px)` },
      { opacity: 1, transform: "translateX(0px)" },
    ], { duration: 200, easing: "cubic-bezier(.2,.7,.2,1)" });
    const stop = () => { if (motion.matches) animation.cancel(); };
    motion.addEventListener("change", stop);
    return () => { animation.cancel(); motion.removeEventListener("change", stop); };
  }, [step]);

  return <section className="panel qr-wizard" aria-label="QR-Korrektur-Assistent">
    <header className="qr-wizard-header"><div className="qr-wizard-brand"><span className="qr-wizard-symbol"><ScanIcon className="h-5 w-5" /></span><div><h2>QR-Korrektur</h2><p>{context}</p></div></div><span className="qr-wizard-count">Schritt {step + 1} von {steps.length}</span></header>
    <ol className="qr-wizard-progress" aria-label="Schritte der QR-Korrektur" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((label, index) => {
        const done = index < step && (visited.has(index) || index < completedThrough);
        const body = <><span className="qr-wizard-step-number" aria-hidden="true">{done ? <CheckIcon /> : index + 1}</span><span className="qr-wizard-step-label">{label}</span></>;
        return <li key={label} className={`qr-wizard-step ${index === step ? "is-current" : done ? "is-done" : ""}`} aria-current={index === step ? "step" : undefined}>
          {done && onStepBack ? <button type="button" disabled={busy} aria-label={`Zurück zu Schritt ${index + 1}: ${label}`} onClick={() => onStepBack(index)}>{body}</button> : <span className="qr-wizard-step-static">{body}</span>}
        </li>;
      })}
    </ol>
    {/* Keep this node stable: transitions must not remount form inputs or file selections. */}
    <section ref={sectionRef} className="qr-wizard-section" aria-labelledby={`${id}-title`}>
      <div className="qr-wizard-section-header"><span className="qr-wizard-eyebrow">Jetzt erledigen</span><h3 ref={headingRef} id={`${id}-title`} tabIndex={-1}>{steps[step]}</h3><p>{instruction}</p></div>
      <div className="qr-wizard-content">{children}</div>
    </section>
    <footer className="qr-wizard-footer">
      <button type="button" className="button-secondary qr-wizard-back" disabled={busy} onClick={onBack}><ChevronLeftIcon className="h-5 w-5" /><span>{step === 0 ? "Zur Auswahl" : "Zurück"}</span></button>
      <div className="qr-wizard-next-wrap">{onNext ? <button type="button" className="button-primary qr-wizard-next" disabled={nextDisabled || busy} aria-describedby={nextDisabled && nextHint ? `${id}-hint` : undefined} onClick={onNext}><span>{nextLabel || "Weiter"}</span><ChevronRightIcon className="h-5 w-5" /></button> : null}
        {nextDisabled && nextHint ? <p id={`${id}-hint`}>{nextHint}</p> : null}
      </div>
    </footer>
  </section>;
};
