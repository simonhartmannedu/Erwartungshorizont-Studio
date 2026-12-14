import {
  correctionDetailOptions, correctionFocusOptions, correctionToneOptions,
  type CorrectionProfile,
} from "../utils/correctionProfile";
import { Field } from "./ui";

export const CorrectionProfileForm = ({ profile, confirmed, disabled, onChange, onConfirm }: {
  profile: CorrectionProfile;
  confirmed: boolean;
  disabled: boolean;
  onChange: (profile: CorrectionProfile) => void;
  onConfirm: (confirmed: boolean) => void;
}) => <fieldset className="min-w-0 rounded-xl border p-4 space-y-4" disabled={disabled}>
  <legend className="px-2 font-semibold">Korrekturpersönlichkeit</legend>
  <div className="grid gap-4 lg:grid-cols-3">
    <Field label="Ton der Rückmeldung"><select aria-label="Ton der Rückmeldung" className="field" value={profile.tone} onChange={(event) => onChange({ ...profile, tone: event.target.value as CorrectionProfile["tone"] })}>
      {correctionToneOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select></Field>
    <Field label="Ausführlichkeit der Rückmeldung"><select aria-label="Ausführlichkeit der Rückmeldung" className="field" value={profile.detail} onChange={(event) => onChange({ ...profile, detail: event.target.value as CorrectionProfile["detail"] })}>
      {correctionDetailOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select></Field>
    <Field label="Schwerpunkt der Rückmeldung"><select aria-label="Schwerpunkt der Rückmeldung" className="field" value={profile.focus} onChange={(event) => onChange({ ...profile, focus: event.target.value as CorrectionProfile["focus"] })}>
      {correctionFocusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select></Field>
  </div>
  <p className="themed-muted text-sm leading-6">Alle Profile: gleiche EWH-Kriterien, konkrete Belege, keine erfundenen Punkte. Vor dem Serieneinsatz mit selbst korrigierten Arbeiten vergleichen.</p>
  <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={confirmed} onChange={(event) => onConfirm(event.target.checked)} />Korrekturprofil für alle Arbeiten dieses Pakets bestätigt</label>
</fieldset>;
