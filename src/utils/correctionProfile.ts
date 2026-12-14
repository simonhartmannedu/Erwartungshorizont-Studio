import type { CorrectionProfile } from "../types";
export type { CorrectionProfile } from "../types";

export const correctionToneOptions = [
  { value: "balanced", label: "Sachlich und zugewandt", instruction: "Formuliere sachlich, respektvoll und zugewandt. Benenne belegte Stärken und relevante Verbesserungen ohne pauschales Lob." },
  { value: "encouraging", label: "Ermutigend", instruction: "Formuliere ermutigend. Stelle eine tatsächlich belegte Stärke heraus und beschreibe Verbesserungen als konkrete, erreichbare nächste Schritte; beschönige keine Fehler." },
  { value: "direct", label: "Klar und direkt", instruction: "Formuliere klar und direkt. Benenne den konkreten fachlichen Fehler und die erforderliche Verbesserung ohne abwertende Aussagen oder unnötige Beschönigung." },
] as const;

export const correctionDetailOptions = [
  { value: "brief", label: "Kurz · 2–3 Sätze Rückmeldung", instruction: "Halte die zusammenfassende Rückmeldung bei ungefähr zwei bis drei Sätzen. Die erforderlichen Aufgabenbegründungen und Belege bleiben trotzdem vollständig." },
  { value: "standard", label: "Normal · 4–6 Sätze Rückmeldung", instruction: "Schreibe ungefähr vier bis sechs Sätze zusammenfassende Rückmeldung. Priorisiere die wichtigsten Erkenntnisse; Aufgabenbegründungen und Belege bleiben vollständig." },
  { value: "detailed", label: "Ausführlich · mit Erklärung und Übungsimpuls", instruction: "Erläutere die wichtigsten Befunde und Lernschritte ausführlicher, ohne alle Einzelbegründungen zu wiederholen. Verwende bei Bedarf Absätze und einen konkreten Übungsimpuls." },
] as const;

export const correctionFocusOptions = [
  { value: "balanced", label: "Stärke, Entwicklungsbereich und nächster Schritt", instruction: "Verbinde eine belegte Stärke, den wichtigsten Entwicklungsbereich und einen konkreten nächsten Lernschritt." },
  { value: "reasoning", label: "Denkfehler und Kriterienbezug erklären", instruction: "Erkläre vorrangig den zentralen Denkfehler oder die Lücke und verknüpfe die Erklärung mit dem passenden EWH-Kriterium. Ergänze eine umsetzbare Verbesserung." },
  { value: "nextStep", label: "Übungsimpuls und Reflexionsfrage", instruction: "Leite aus den belegten Befunden einen konkreten Übungsimpuls und eine passende kurze Reflexionsfrage ab. Die Frage ersetzt weder Begründung noch fachliche Erklärung." },
] as const;

export const defaultCorrectionProfile: CorrectionProfile = { version: 1, tone: "balanced", detail: "standard", focus: "balanced" };

export const validateCorrectionProfile = (profile: CorrectionProfile) => {
  if (profile.version !== 1 || !correctionToneOptions.some((option) => option.value === profile.tone) ||
    !correctionDetailOptions.some((option) => option.value === profile.detail) ||
    !correctionFocusOptions.some((option) => option.value === profile.focus)) throw new Error("Bitte ein gültiges Korrekturprofil auswählen.");
  return { version: 1, tone: profile.tone, detail: profile.detail, focus: profile.focus } satisfies CorrectionProfile;
};

/** Style controls are deliberately distinct from the rubric and scoring scale. */
export const getCorrectionProfileInstructions = (profile: CorrectionProfile) => {
  validateCorrectionProfile(profile);
  return [
    "KORREKTURPROFIL FÜR ALLE ARBEITEN DIESES PAKETS:",
    correctionToneOptions.find((option) => option.value === profile.tone)!.instruction,
    correctionDetailOptions.find((option) => option.value === profile.detail)!.instruction,
    correctionFocusOptions.find((option) => option.value === profile.focus)!.instruction,
    "Dieses Profil steuert ausschließlich die Rückmeldung. Punkte, Teilpunkte, Fehlertoleranz und Abzüge richten sich unverändert nach dem EWH. Keine Bonus- oder Strafpunkte aufgrund des Tons und kein Vergleich mit anderen Schülerarbeiten.",
    "Beurteile nur die gezeigte Leistung. Keine Zuschreibungen zu Persönlichkeit, Intelligenz, Motivation oder Diagnosen. Jeder Punktvorschlag braucht Kriterienbezug und Beleg; unleserliche oder nicht verlässlich beurteilbare Antworten bleiben points null und needsReview true.",
    "Verwende für alle Arbeitscodes dieselben Kriterien und dieses Profil. Widersprüche und fehlende Kriterien an die Lehrkraft zurückgeben. Die Lehrkraft entscheidet nach eigener Durchsicht.",
  ].join("\n\n");
};
