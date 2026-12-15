import { useEffect, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, CloseIcon, GroupIcon, LoadingIcon, LockIcon, UnlockIcon } from "../components/icons";

export type NavigationUnlock = {
  open: boolean;
  password: string;
  error: string;
  loading: boolean;
  onPasswordChange: (password: string) => void;
  onClose: () => void;
  onSubmit: () => Promise<boolean | void>;
};

type Props = {
  groups: { id: string; subject: string; className: string }[];
  activeGroupId: string;
  onSelectGroup: (groupId: string) => void;
  securityActionLabel: string;
  isSecurityActionAvailable: boolean;
  isActiveGroupUnlocked: boolean;
  onToggleSecurity: () => void;
  easyMode: boolean;
  isManagementActive: boolean;
  onOpenManagement: () => void;
  unlock: NavigationUnlock;
};

export const GroupNavigation = ({
  groups, activeGroupId, onSelectGroup, securityActionLabel, isSecurityActionAvailable,
  isActiveGroupUnlocked, onToggleSecurity, easyMode, unlock, isManagementActive, onOpenManagement,
}: Props) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  const open = menuOpen || unlock.open;
  const group = groups.find((entry) => entry.id === activeGroupId);
  const locked = isSecurityActionAvailable && !isActiveGroupUnlocked;
  const status = isActiveGroupUnlocked ? "Entsperrt" : locked ? "Geschützt" : "Ohne Passwort";
  const close = () => {
    if (unlock.loading) return;
    setMenuOpen(false);
    unlock.onClose();
  };

  useEffect(() => {
    if (!open) return;
    panelRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (unlock.open) {
      passwordRef.current?.focus();
    } else {
      selectRef.current?.focus({ preventScroll: true });
    }
  }, [open, unlock.open]);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!unlock.loading && event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setMenuOpen(false);
        unlock.onClose();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open, unlock.loading, unlock.onClose]);

  return (
    <div ref={rootRef} className={`navigation-group ${easyMode ? "navigation-group-compact" : ""}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          close();
          triggerRef.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) close();
      }}>
      <div className={`navigation-group-control ${open ? "is-open" : ""}`}>
        {!easyMode ? (
          <button ref={triggerRef} type="button" className="navigation-group-trigger"
            aria-label="Lerngruppen-Auswahl öffnen" aria-current={isManagementActive ? "page" : undefined} aria-haspopup="dialog" aria-expanded={open}
            aria-controls="navigation-group-panel" disabled={unlock.loading}
            onClick={() => { if (open) close(); else setMenuOpen(true); }}>
            <span className="navigation-group-mark"><GroupIcon /></span>
            <span className="navigation-group-copy">
              <small>Lerngruppe</small>
              <strong>{group ? <>{group.subject} <span>· {group.className}</span></> : "Lerngruppe wählen"}</strong>
            </span>
            <ChevronDownIcon className={`navigation-group-chevron h-4 w-4 ${open ? "is-open" : ""}`} />
          </button>
        ) : null}
        <button ref={easyMode ? triggerRef : undefined} type="button" className={`button-secondary app-navigation-security-button ${isSecurityActionAvailable ? (isActiveGroupUnlocked ? "is-unlocked" : "is-locked") : ""}`}
          aria-label={securityActionLabel} title={securityActionLabel}
          aria-pressed={isSecurityActionAvailable ? isActiveGroupUnlocked : undefined}
          aria-expanded={locked ? open : undefined} aria-controls={locked ? "navigation-group-panel" : undefined}
          disabled={!isSecurityActionAvailable || unlock.loading}
          onClick={onToggleSecurity}>
          {isActiveGroupUnlocked ? <UnlockIcon /> : <LockIcon />}
        </button>
      </div>
      {open ? (
        <div ref={panelRef} id="navigation-group-panel" className="navigation-group-panel" role="dialog"
          aria-modal="false" aria-labelledby="navigation-group-title" aria-busy={unlock.loading}>
          <div className="navigation-group-panel-header">
            <span className="navigation-group-eyebrow"><GroupIcon /> Dein Arbeitskontext</span>
            <button type="button" className="navigation-group-close" aria-label="Lerngruppen-Auswahl schließen"
              disabled={unlock.loading} onClick={() => { close(); triggerRef.current?.focus(); }}><CloseIcon /></button>
          </div>
          {!easyMode ? (
            <label className="navigation-group-select">
              <span>Lerngruppe wechseln</span>
              <select ref={selectRef} className="field" aria-label="Lerngruppe in der Navigation" value={activeGroupId}
                disabled={groups.length === 0 || unlock.loading}
                onChange={(event) => { unlock.onClose(); onSelectGroup(event.target.value); }}>
                <option value="">Lerngruppe wählen</option>
                {groups.map((entry) => <option key={entry.id} value={entry.id}>{entry.subject} · {entry.className}</option>)}
              </select>
            </label>
          ) : null}
          {group ? (
            <div className={`navigation-group-access ${isActiveGroupUnlocked ? "is-unlocked" : ""}`}>
              <span className="navigation-group-status">{isActiveGroupUnlocked ? <UnlockIcon /> : <LockIcon />}{status}</span>
              <h2 id="navigation-group-title">{locked ? "Lerngruppe entsperren" : isActiveGroupUnlocked ? "Bereit für deine Korrektur" : "Deine Lerngruppe"}</h2>
              {locked ? (
                <form onSubmit={async (event) => {
                  event.preventDefault();
                  const success = await unlock.onSubmit();
                  if (success) {
                    setMenuOpen(false);
                    requestAnimationFrame(() => triggerRef.current?.focus());
                  }
                }}>
                  <p id="navigation-group-description">Entsperre Namen, Bewertungen und Kommentare für diese Sitzung.</p>
                  <label className="navigation-group-password" htmlFor="header-unlock-password">Passwort · {group.subject} {group.className}</label>
                  <input ref={passwordRef} id="header-unlock-password" className="field" type="password"
                    autoComplete="current-password" placeholder="Klassenpasswort oder Security-Token"
                    value={unlock.password} disabled={unlock.loading}
                    aria-invalid={Boolean(unlock.error)} aria-describedby={unlock.error ? "navigation-group-error" : "navigation-group-description"}
                    onChange={(event) => unlock.onPasswordChange(event.target.value)} />
                  {unlock.error ? <p id="navigation-group-error" className="navigation-group-error" role="alert">{unlock.error}</p> : null}
                  <button type="submit" className="button-primary navigation-group-submit" disabled={unlock.loading}>
                    {unlock.loading ? <LoadingIcon className="h-4 w-4 animate-spin" /> : <UnlockIcon />}
                    {unlock.loading ? "Wird entschlüsselt …" : "Entsperren"}
                  </button>
                  {unlock.loading ? <p role="status">Bewertungsdaten werden entschlüsselt. Bitte Fenster nicht schließen.</p> : null}
                </form>
              ) : (
                <>
                  <p>{isActiveGroupUnlocked ? "Namen und Bewertungen sind für diese Sitzung verfügbar." : "Verwalte deine Lerngruppe und ihren Passwortschutz im Bereich Lerngruppen."}</p>
                  {isActiveGroupUnlocked ? <button type="button" className="button-secondary navigation-group-submit" onClick={onToggleSecurity}><LockIcon />Jetzt sperren</button> : null}
                </>
              )}
              <div className="navigation-group-privacy"><CheckIcon /><span>Das Passwort bleibt nur für diese lokale Sitzung verfügbar.</span></div>
            </div>
          ) : (
            <div className="navigation-group-empty"><h2 id="navigation-group-title">Deine Lerngruppe</h2><p>{groups.length ? "Wähle eine Lerngruppe für deine Arbeit aus." : "Lege im Bereich Lerngruppen deine erste Gruppe an."}</p></div>
          )}
          {!easyMode ? (
            <div className="navigation-group-management">
              <button type="button" className="button-secondary w-full justify-between gap-2"
                disabled={unlock.loading} aria-current={isManagementActive ? "page" : undefined}
                onClick={() => { close(); onOpenManagement(); }}>
                <GroupIcon />
                <span>Lerngruppen verwalten</span>
                <ChevronRightIcon />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
