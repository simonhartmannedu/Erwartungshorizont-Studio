import {
  ChangeEvent,
  KeyboardEvent,
  ReactNode,
  TextareaHTMLAttributes,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, CloseIcon, CompactIcon, InfoIcon, ListIcon } from "./icons";

export const Card = ({
  title,
  subtitle,
  actions,
  headerAside,
  children,
  className = "",
  headerLayout = "split",
  collapsible = false,
  collapsed = false,
  onToggleCollapse,
}: {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  headerAside?: ReactNode;
  children: ReactNode;
  className?: string;
  headerLayout?: "split" | "stacked";
  collapsible?: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) => (
  <section className={`panel p-4 sm:p-6 ${className}`}>
    {(title || actions || headerAside || collapsible) && (
      <div
        className={`mb-5 ${
          headerAside
            ? "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2"
            : headerLayout === "stacked"
            ? "space-y-3"
            : "flex flex-wrap items-start justify-between gap-3"
        }`}
      >
        <div className={headerAside ? "contents" : undefined}>
          {title ? (
            <h2 className={`card-title text-lg font-semibold ${headerAside ? "min-w-0 break-words" : ""}`}>
              {collapsible ? (
                <button
                  type="button"
                  className="card-title-toggle text-left"
                  onClick={() => onToggleCollapse?.()}
                  aria-expanded={!collapsed}
                >
                  {title}
                </button>
              ) : title}
            </h2>
          ) : null}
          {subtitle && <p className={`card-subtitle text-sm ${headerAside ? "col-span-2 row-start-2" : "mt-1"}`}>{subtitle}</p>}
        </div>
        {headerAside ? <div className="col-start-2 row-start-1">{headerAside}</div> : null}
        {collapsible ? (
          <div className={`control-cluster inline-flex flex-wrap items-center gap-1 rounded-full border p-1 shadow-sm sm:flex-nowrap ${headerAside ? "col-span-2 justify-self-start" : ""}`}>
            {actions}
            <IconButton
              onClick={() => onToggleCollapse?.()}
              title={collapsed ? "Aufklappen" : "Zuklappen"}
              ariaExpanded={!collapsed}
              className="px-2.5 py-2 text-xs"
            >
              {collapsed ? <ChevronRightIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
            </IconButton>
          </div>
        ) : actions}
      </div>
    )}
    {(!collapsible || !collapsed) && children}
  </section>
);

export const Field = ({
  label,
  children,
  inputId,
  hint,
  error,
  as = "label",
}: {
  label: string;
  children: ReactNode;
  inputId?: string;
  hint?: ReactNode;
  error?: ReactNode;
  as?: "label" | "div";
}) => {
  if (as === "div") {
    return (
      <div className="block">
        <label className="label" htmlFor={inputId}>
          {label}
        </label>
        {children}
        {hint ? (
          <p className="themed-muted mt-2 text-sm leading-6">
            {hint}
          </p>
        ) : null}
        {error ? (
          <p className="mt-2 text-sm leading-6 text-rose-700 dark:text-rose-300">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <label className="block" htmlFor={inputId}>
      <span className="label">{label}</span>
      {children}
      {hint ? (
        <p className="themed-muted mt-2 text-sm leading-6">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="mt-2 text-sm leading-6 text-rose-700 dark:text-rose-300">
          {error}
        </p>
      ) : null}
    </label>
  );
};

const formatEditableNumber = (value: number) => {
  if (!Number.isFinite(value)) return "";
  return Number.isInteger(value) ? String(value) : String(value).replace(/\.0$/, "");
};

const snapToStep = (value: number, step: number) => {
  const safeStep = step > 0 ? step : 1;
  return Math.round(value / safeStep) * safeStep;
};

export const NumberInput = ({
  value,
  onCommit,
  min,
  step = 1,
  className = "",
  placeholder,
  disabled = false,
  commitOnChange = false,
  onAdvance,
  ariaLabel,
  inputId,
}: {
  value: number;
  onCommit: (value: number) => void;
  min?: number;
  step?: number;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  /** Persist complete numeric input immediately; useful for rapid score entry. */
  commitOnChange?: boolean;
  /** Move focus after Enter; used by the score-entry flow. */
  onAdvance?: (source: HTMLInputElement) => void;
  /** Gives compact numeric controls an explicit accessible name. */
  ariaLabel?: string;
  inputId?: string;
}) => {
  const [draft, setDraft] = useState(() => formatEditableNumber(value));
  const editedRef = useRef(false);

  // Hydrated values must be visible before the browser accepts edits in a
  // newly unlocked field; a later effect can otherwise overwrite its selection.
  useLayoutEffect(() => {
    setDraft(formatEditableNumber(value));
  }, [value]);

  const commit = () => {
    const normalized = draft.replace(",", ".").trim();
    if (!normalized) {
      setDraft(formatEditableNumber(value));
      return;
    }

    const parsed = Number(normalized);
    if (!Number.isFinite(parsed)) {
      setDraft(formatEditableNumber(value));
      return;
    }

    const snapped = snapToStep(parsed, step);
    const clamped = min !== undefined ? Math.max(min, snapped) : snapped;
    onCommit(clamped);
    setDraft(formatEditableNumber(clamped));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commit();
      if (onAdvance) {
        onAdvance(event.currentTarget);
        return;
      }
      event.currentTarget.blur();
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    editedRef.current = true;
    const nextDraft = event.target.value;
    setDraft(nextDraft);

    if (!commitOnChange) return;

    const normalized = nextDraft.replace(",", ".").trim();
    // Keep incomplete decimal values editable (for example "1,"). Every complete,
    // valid value is nevertheless persisted immediately, so switching fields with
    // a click or Tab cannot leave a correction marked as incomplete.
    if (!normalized || normalized.endsWith(".")) return;

    const parsed = Number(normalized);
    if (!Number.isFinite(parsed)) return;

    const snapped = snapToStep(parsed, step);
    const clamped = min !== undefined ? Math.max(min, snapped) : snapped;
    onCommit(clamped);
  };

  return (
    <input
      id={inputId}
      className={className}
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      value={draft}
      placeholder={placeholder}
      disabled={disabled}
      onChange={handleChange}
      onBlur={() => {
        // Merely tabbing through an untouched score must not record a zero.
        if (!commitOnChange || editedRef.current) commit();
        editedRef.current = false;
      }}
      onKeyDown={handleKeyDown}
    />
  );
};

export const toBulletList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => `- ${item}`)
    .join("\n");

export const canTransformToBulletList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean).length >= 2;

export const TextAreaField = ({
  className = "",
  spellCheck = true,
  onChange,
  onInput,
  style,
  onValueChange,
  showListTransform = false,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  onValueChange?: (nextValue: string) => void;
  showListTransform?: boolean;
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [previousCompactValue, setPreviousCompactValue] = useState<string | null>(null);
  const currentValue = typeof props.value === "string" ? props.value : typeof props.defaultValue === "string" ? props.defaultValue : "";

  const syncHeight = () => {
    const element = textareaRef.current;
    if (!element) return;

    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  };

  useLayoutEffect(() => {
    syncHeight();
  }, [props.value, props.defaultValue]);

  useEffect(() => {
    if (!previousCompactValue) return;
    const transformedValue = toBulletList(previousCompactValue);
    if (currentValue !== previousCompactValue && currentValue !== transformedValue) {
      setPreviousCompactValue(null);
    }
  }, [currentValue, previousCompactValue]);

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    syncHeight();
    onValueChange?.(event.target.value);
    onChange?.(event);
  };

  const canTransformToList = showListTransform && canTransformToBulletList(currentValue) && Boolean(onValueChange);
  const canRestoreCompact = showListTransform && Boolean(onValueChange && previousCompactValue);

  const handleListTransform = () => {
    if (!canTransformToList || !onValueChange) return;
    setPreviousCompactValue(currentValue);
    onValueChange(toBulletList(currentValue));
    window.requestAnimationFrame(() => syncHeight());
  };

  const handleRestoreCompact = () => {
    if (!canRestoreCompact || !onValueChange || !previousCompactValue) return;
    onValueChange(previousCompactValue);
    setPreviousCompactValue(null);
    window.requestAnimationFrame(() => syncHeight());
  };

  return (
    <div className="space-y-2">
      <textarea
        {...props}
        ref={textareaRef}
        spellCheck={spellCheck}
        style={style}
        className={`field field-textarea ${className}`.trim()}
        onInput={(event) => {
          syncHeight();
          onInput?.(event);
        }}
        onChange={handleChange}
      />
      {showListTransform ? (
        <div className="no-print flex justify-end gap-2">
          {canRestoreCompact ? (
            <IconButton
              onClick={handleRestoreCompact}
              title="Kompakt"
              className="px-2.5 py-2 text-xs"
            >
              <CompactIcon />
            </IconButton>
          ) : null}
          <IconButton
            onClick={handleListTransform}
            title="In Liste umwandeln"
            variant="soft"
            className="px-2.5 py-2 text-xs"
            disabled={!canTransformToList}
          >
            <ListIcon />
          </IconButton>
        </div>
      ) : null}
    </div>
  );
};

export const IconButton = ({
  children,
  onClick,
  title,
  variant = "secondary",
  className = "",
  disabled = false,
  showTooltip = true,
  ariaExpanded,
}: {
  children: ReactNode;
  onClick: () => void;
  title: string;
  variant?: "secondary" | "soft";
  className?: string;
  disabled?: boolean;
  showTooltip?: boolean;
  ariaExpanded?: boolean;
}) => (
  <span className="tooltip-anchor inline-flex">
    <button
      type="button"
      onClick={onClick}
      aria-label={title}
      aria-expanded={ariaExpanded}
      title={title}
      disabled={disabled}
      className={`${variant === "soft" ? "button-soft gap-2" : "button-secondary gap-2"} ${className}`}
    >
      {children}
    </button>
    {showTooltip ? (
      <span className="app-tooltip" aria-hidden="true">
        {title}
      </span>
    ) : null}
  </span>
);

export const Badge = ({
  children,
  tone = "slate",
}: {
  children: ReactNode;
  tone?: "slate" | "amber" | "rose" | "emerald";
}) => {
  const tones = {
    slate: "badge-slate",
    amber: "badge-amber",
    rose: "badge-rose",
    emerald: "badge-emerald",
  };

  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold leading-none ${tones[tone]}`}>
      {children}
    </span>
  );
};

export const DismissibleCallout = ({
  children,
  tone = "info",
  defaultVisible = true,
  resetKey,
}: {
  children: ReactNode;
  tone?: "info" | "warning" | "success" | "danger";
  defaultVisible?: boolean;
  resetKey?: string | number;
}) => {
  const [visible, setVisible] = useState(defaultVisible);

  useEffect(() => {
    setVisible(defaultVisible);
  }, [defaultVisible, resetKey]);

  if (!visible) return null;

  return (
    <div className={`callout ${
      tone === "danger"
        ? "callout-danger"
        : tone === "warning"
          ? "callout-warning"
          : tone === "success"
            ? "callout-success"
            : "callout-info"
    }`}>
      <div className="flex items-start gap-3">
        <span className="callout-icon">
          {tone === "success" ? (
            <CheckIcon className="h-4 w-4" />
          ) : tone === "danger" ? (
            <CloseIcon className="h-4 w-4" />
          ) : (
            <InfoIcon className="h-4 w-4" />
          )}
        </span>
        <div className="min-w-0 flex-1 text-sm leading-6">{children}</div>
        <button
          type="button"
          onClick={() => setVisible(false)}
          title="Hinweis ausblenden"
          className="callout-close"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
