import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { ENGINES, ENGINE_IDS, engineLabel, type EngineId } from '../../../lib/engines.js';
import { REPORT_FORMATS, type ReportFormat } from '../../../lib/export.js';
import {
  GROUP_BY_OPTIONS,
  NVDA_LANGUAGE_OPTIONS,
  PROFILE_OPTIONS,
  WCAG_LEVEL_OPTIONS,
  WCAG_VERSION_OPTIONS,
  type GroupBy,
  type Settings,
} from '../../../lib/settings.js';
import { CheckDropdown } from './CheckDropdown.js';
import { Select } from './Select.js';
import { useDismiss } from './useDismiss.js';

interface ToolbarProps {
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
  running: boolean;
  /** False when nothing can be checked (no frame selected). */
  canRun: boolean;
  onRun: () => void;
  canExport: boolean;
  onExport: (format: ReportFormat) => void;
  /** How the frames are scoped, for the settings summary; `null` when the page has none. */
  frameSummary: string | null;
  /** Extra settings shown in the settings panel (the frame picker). */
  children?: ComponentChildren;
}

const valueOf = (event: Event) => (event.currentTarget as HTMLSelectElement).value;
const checkedOf = (event: Event) => (event.currentTarget as HTMLInputElement).checked;
const LIST = new Intl.ListFormat('en', { type: 'conjunction' });

/** One line that says what the next check will do, next to the Settings button. */
function settingsSummary(settings: Settings, frameSummary: string | null): string {
  const parts = [`WCAG ${settings.wcagVersion} ${settings.wcagLevel}`];
  if (settings.profile === 'nvda' || settings.bestPractices) parts.push('best practices');
  parts.push(LIST.format(settings.engines.map(engineLabel)));
  if (frameSummary) parts.push(frameSummary);
  return parts.join(' · ');
}

/**
 * The panel's header, in one line: Check page, profile, export, and a Settings button
 * whose panel floats over the results instead of pushing them down.
 */
export function Toolbar(props: ToolbarProps) {
  const { settings, onSettingsChange } = props;
  const [exportFormat, setExportFormat] = useState<ReportFormat>('html');
  const settingsRef = useRef<HTMLDetailsElement>(null);
  useDismiss(settingsRef);
  const set = (patch: Partial<Settings>) => {
    onSettingsChange({ ...settings, ...patch });
  };

  return (
    <div class="toolbar">
      <button
        type="button"
        class="primary"
        onClick={props.onRun}
        disabled={props.running || !props.canRun}
      >
        {props.running ? 'Checking…' : 'Check page'}
      </button>
      <Select
        aria-label="Profile"
        value={settings.profile}
        onChange={(e) => {
          set({ profile: valueOf(e) as Settings['profile'] });
        }}
      >
        {PROFILE_OPTIONS.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      {settings.profile === 'nvda' && (
        <Select
          aria-label="NVDA language"
          value={settings.nvdaLanguage}
          onChange={(e) => {
            set({ nvdaLanguage: valueOf(e) as Settings['nvdaLanguage'] });
          }}
        >
          {NVDA_LANGUAGE_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value} lang={value}>
              {label}
            </option>
          ))}
        </Select>
      )}
      {/* A split control: the button exports, the select picks the format. */}
      <div class="export" role="group" aria-label="Export report">
        <button
          type="button"
          class="export-button"
          disabled={!props.canExport}
          onClick={() => {
            props.onExport(exportFormat);
          }}
        >
          Export
        </button>
        <Select
          aria-label="Report format"
          value={exportFormat}
          onChange={(e) => {
            setExportFormat(e.currentTarget.value as ReportFormat);
          }}
        >
          {REPORT_FORMATS.map(({ format, label }) => (
            <option key={format} value={format}>
              {label}
            </option>
          ))}
        </Select>
      </div>

      <details class="dropdown settings" ref={settingsRef}>
        <summary aria-describedby="settings-summary">Settings</summary>
        <div class="dropdown-panel settings-panel">
          <fieldset>
            <legend>Target</legend>
            <Select
              aria-label="WCAG version"
              value={settings.wcagVersion}
              onChange={(e) => {
                set({ wcagVersion: valueOf(e) as Settings['wcagVersion'] });
              }}
            >
              {WCAG_VERSION_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  WCAG {v}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Level"
              value={settings.wcagLevel}
              onChange={(e) => {
                set({ wcagLevel: valueOf(e) as Settings['wcagLevel'] });
              }}
            >
              {WCAG_LEVEL_OPTIONS.map((l) => (
                <option key={l} value={l}>
                  Level {l}
                </option>
              ))}
            </Select>
            <label>
              <input
                type="checkbox"
                // The NVDA profile always includes non-visual best practices.
                checked={settings.profile === 'nvda' || settings.bestPractices}
                disabled={settings.profile === 'nvda'}
                onChange={(e) => {
                  set({ bestPractices: checkedOf(e) });
                }}
              />
              Best practices
            </label>
            <label>
              <input
                type="checkbox"
                checked={settings.showIncomplete}
                onChange={(e) => {
                  set({ showIncomplete: checkedOf(e) });
                }}
              />
              Needs review
            </label>
          </fieldset>

          <div class="settings-row">
            <CheckDropdown
              id="engines"
              label="Engines"
              listLabel="Engines to run"
              summary={
                settings.engines.length === ENGINE_IDS.length
                  ? `All engines (${ENGINE_IDS.length})`
                  : LIST.format(settings.engines.map(engineLabel))
              }
              options={ENGINES.map(({ id, label }) => ({ value: id, label }))}
              selected={settings.engines}
              required
              requiredHint="At least one engine is required."
              onChange={(next) => {
                // Keep the canonical order, which decides which engine wins when merging.
                set({
                  engines: ENGINE_IDS.filter<EngineId>((id): id is EngineId => next.includes(id)),
                });
              }}
            />
            <label>
              Group by
              <Select
                value={settings.groupBy}
                onChange={(e) => {
                  set({ groupBy: valueOf(e) as GroupBy });
                }}
              >
                {GROUP_BY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          {props.children}
        </div>
      </details>
      <span class="settings-summary" id="settings-summary">
        {settingsSummary(settings, props.frameSummary)}
      </span>
    </div>
  );
}
