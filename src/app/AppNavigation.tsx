import { type KeyboardEvent, type MutableRefObject, useMemo, useState } from "react";
import { ArchiveIcon, CheckIcon, GroupIcon, HomeIcon, LoadingIcon, LockIcon, PencilIcon, PlusIcon, SaveIcon, ScanIcon, SearchIcon, UnlockIcon, WizardIcon } from "../components/icons";
import { createLocalSearchIndex, searchLocalIndex } from "../utils/localSearch";
import type { GlobalSearchResult } from "./AppHeader";

export type AppTabId = "home" | "wizard" | "guidedBuilder" | "builder" | "groups" | "qrCorrection" | "archive" | "backup";

/**
 * These are the durable destinations of the workspace. The first three items
 * follow the natural workflow: define the learning group, create classwork,
 * then edit the finished classwork.
 */
export const tabs: { id: AppTabId; label: string }[] = [
  { id: "home", label: "Übersicht" },
  { id: "groups", label: "Lerngruppen" },
  { id: "guidedBuilder", label: "Klassenarbeit erstellen" },
  { id: "builder", label: "Klassenarbeit korrigieren" },
  { id: "qrCorrection", label: "QR-Korrektur" },
  { id: "archive", label: "Archiv" },
  { id: "backup", label: "Backup" },
];

/** The compact workflow deliberately exposes only creating and finishing an EWH. */
export const easyModeTabs = tabs.filter((tab) => tab.id === "guidedBuilder" || tab.id === "builder");
export const getVisibleTabs = (easyMode: boolean) => (easyMode ? easyModeTabs : tabs);

/** Contextual views keep their old state IDs for compatibility with existing calls. */
export const getNavigationTabId = (tabId: AppTabId): AppTabId =>
  tabId === "wizard" ? "builder" : tabId;

export const getTabButtonId = (tabId: AppTabId) => `app-tab-${tabId}`;
export const getTabPanelId = (tabId: AppTabId) => `app-tabpanel-${tabId}`;

export const TabIcon = ({ id }: { id: AppTabId }) => {
  switch (id) {
    case "home":
      return <HomeIcon />;
    case "wizard":
      return <WizardIcon />;
    case "guidedBuilder":
      return <PlusIcon />;
    case "builder":
      return <PencilIcon />;
    case "groups":
      return <GroupIcon />;
    case "qrCorrection":
      return <ScanIcon />;
    case "archive":
      return <ArchiveIcon />;
    case "backup":
      return <SaveIcon />;
  }
};

type AppNavigationProps = {
  activeTab: AppTabId;
  onSelectTab: (tabId: AppTabId) => void;
  onTabKeyDown: (event: KeyboardEvent<HTMLButtonElement>, tabId: AppTabId) => void;
  localSaveState: "saving" | "saved" | "failed";
  tabButtonRefs: MutableRefObject<Record<AppTabId, HTMLButtonElement | null>>;
  searchResults: GlobalSearchResult[];
  sensitiveSearchSessionVersion: number;
  onSearchResultSelect: (resultId: string) => void;
  securityActionLabel: string;
  isSecurityActionAvailable: boolean;
  isActiveGroupUnlocked: boolean;
  onToggleSecurity: () => void;
  easyMode: boolean;
  groups: { id: string; subject: string; className: string }[];
  activeGroupId: string;
  onSelectGroup: (groupId: string) => void;
};

const GlobalSearch = ({
  searchResults,
  onSearchResultSelect,
}: Pick<AppNavigationProps, "searchResults" | "onSearchResultSelect">) => {
  const [searchQuery, setSearchQuery] = useState("");
  const normalizedQuery = searchQuery.trim();
  const [activeSearchIndex, setActiveSearchIndex] = useState(-1);
  // The parent supplies aliases and only currently unlocked clear names. This
  // ephemeral index is rebuilt on changes and remounted when that session ends.
  const searchIndex = useMemo(() => createLocalSearchIndex(searchResults, (result) => [
    { text: result.label, weight: 10 }, { text: result.detail, weight: 3 },
  ]), [searchResults]);
  const visibleSearchResults = useMemo(() => normalizedQuery
    ? searchLocalIndex(searchIndex, normalizedQuery).slice(0, 7).map((entry) => entry.item) : [],
  [normalizedQuery, searchIndex]);
  const selectSearchResult = (resultId: string) => {
    onSearchResultSelect(resultId);
    setSearchQuery("");
    setActiveSearchIndex(-1);
  };

  return (
    <div className="global-search global-search-navigation no-print">
      <div className="global-search-input-wrap">
        <span className="global-search-icon" aria-hidden="true">
          <SearchIcon className="h-4 w-4" />
        </span>
        <input
          className="field header-control"
          value={searchQuery}
          onChange={(event) => { setSearchQuery(event.target.value); setActiveSearchIndex(-1); }}
          onKeyDown={(event) => {
            if (event.key === "Escape") { setSearchQuery(""); setActiveSearchIndex(-1); return; }
            if (["ArrowDown", "ArrowUp"].includes(event.key) && visibleSearchResults.length) {
              event.preventDefault();
              setActiveSearchIndex((current) => event.key === "ArrowDown"
                ? (current + 1) % visibleSearchResults.length : (current <= 0 ? visibleSearchResults.length : current) - 1);
              return;
            }
            if (event.key !== "Enter" || !visibleSearchResults[0]) return;
            event.preventDefault();
            selectSearchResult((visibleSearchResults[activeSearchIndex] ?? visibleSearchResults[0]).id);
          }}
          placeholder="Schüler:in oder Klassenarbeit suchen"
          aria-label="Schüler:innen und Klassenarbeiten durchsuchen"
          aria-controls="global-search-results"
          aria-autocomplete="list"
          aria-activedescendant={visibleSearchResults[activeSearchIndex] ? `global-search-option-${activeSearchIndex}` : undefined}
          aria-expanded={visibleSearchResults.length > 0}
        />
      </div>
      {normalizedQuery ? (
        <div id="global-search-results" className="global-search-results" role="listbox" aria-label="Suchergebnisse">
          {visibleSearchResults.length > 0 ? (
            visibleSearchResults.map((result, index) => (
              <button
                key={result.id}
                id={`global-search-option-${index}`}
                aria-selected={index === activeSearchIndex}
                type="button"
                className="global-search-result"
                role="option"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectSearchResult(result.id)}
              >
                <span className="global-search-result-kind">{result.kind === "student" ? "Schüler:in" : "Arbeit"}</span>
                <span className="global-search-result-copy">
                  <strong>{result.label}</strong>
                  <small>{result.detail}</small>
                </span>
              </button>
            ))
          ) : (
            <p className="global-search-empty">Keine Treffer für „{searchQuery.trim()}“</p>
          )}
        </div>
      ) : null}
    </div>
  );
};

/** Static primary navigation; all navigation state and commands stay in App. */
export const AppNavigation = ({
  activeTab,
  onSelectTab,
  onTabKeyDown,
  localSaveState,
  tabButtonRefs,
  searchResults,
  sensitiveSearchSessionVersion,
  onSearchResultSelect,
  securityActionLabel,
  isSecurityActionAvailable,
  isActiveGroupUnlocked,
  onToggleSecurity,
  easyMode,
  groups,
  activeGroupId,
  onSelectGroup,
}: AppNavigationProps) => {
  const navigationTab = getNavigationTabId(activeTab);

  return (
  <div className="mb-6 no-print">
    {!easyMode ? <label className="mb-2 flex min-w-0 flex-wrap items-center gap-2 text-sm">
      <span className="label">Lerngruppe</span>
      <select className="field w-full min-w-0 sm:w-auto sm:max-w-sm" aria-label="Lerngruppe in der Navigation" value={activeGroupId}
        onChange={(event) => onSelectGroup(event.target.value)} disabled={groups.length === 0}>
        <option value="">Lerngruppe wählen</option>
        {groups.map((group) => <option key={group.id} value={group.id}>{group.subject} · {group.className}</option>)}
      </select>
    </label> : null}
    <div className="app-navigation-row flex min-w-0 flex-col gap-2 py-1 lg:flex-row lg:items-center lg:gap-3">
      <div role="tablist" aria-label="Hauptbereiche" className="app-navigation-tabs flex w-full min-w-0 gap-2 lg:w-auto">
        {getVisibleTabs(easyMode).map((tab) => (
          <button
            key={tab.id}
            id={getTabButtonId(tab.id)}
            ref={(element) => {
              tabButtonRefs.current[tab.id] = element;
            }}
            role="tab"
            aria-selected={navigationTab === tab.id}
            aria-controls={getTabPanelId(tab.id)}
            tabIndex={navigationTab === tab.id ? 0 : -1}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            onKeyDown={(event) => onTabKeyDown(event, tab.id)}
            className={`${navigationTab === tab.id || tab.id === "guidedBuilder" ? "button-primary" : "button-secondary"} app-navigation-tab shrink-0 gap-2 whitespace-nowrap`}
          >
            <TabIcon id={tab.id} />
            {tab.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={`button-secondary app-navigation-security-button shrink-0 ${
          isSecurityActionAvailable ? (isActiveGroupUnlocked ? "is-unlocked" : "is-locked") : ""
        }`}
        onClick={onToggleSecurity}
        disabled={!isSecurityActionAvailable}
        aria-label={securityActionLabel}
        aria-pressed={isSecurityActionAvailable ? isActiveGroupUnlocked : undefined}
        title={securityActionLabel}
      >
        {isActiveGroupUnlocked ? <UnlockIcon /> : <LockIcon />}
      </button>
      {!easyMode ? (
        <GlobalSearch
          key={sensitiveSearchSessionVersion}
          searchResults={searchResults}
          onSearchResultSelect={onSearchResultSelect}
        />
      ) : null}
      <div
        className={`local-save-status local-save-status-${localSaveState} shrink-0 self-start sm:ml-auto sm:self-auto sm:border-l sm:pl-4`}
        role="status"
        aria-live="polite"
        title="Änderungen werden automatisch und nur in diesem Browser gespeichert. Ein verschlüsseltes Backup erstellst du im Bereich Backup."
      >
        {localSaveState === "saving" ? <LoadingIcon className="local-save-status-spinner" /> : localSaveState === "saved" ? <CheckIcon /> : <SaveIcon />}
        <span>
          {localSaveState === "saving"
            ? "Speichert lokal …"
            : localSaveState === "saved"
              ? "Lokal gespeichert"
              : "Lokales Speichern fehlgeschlagen"}
        </span>
      </div>
    </div>
  </div>
  );
};
