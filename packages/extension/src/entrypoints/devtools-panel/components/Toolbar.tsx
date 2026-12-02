import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { ENGINES, ENGINE_IDS, engineLabel } from '../../../lib/engines.js';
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
import { Select } from './Select.js';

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

/** One line that says what the next check will do, shown while the settings are closed. */
function settingsSummary(settings: Settings, frameSummary: string | null): string {
  const parts = [`WCAG ${settings.wcagVersion} ${settings.wcagLevel}`];
  if (settings.profile === 'nvda' || settings.bestPractices) parts.push('best practices');
  parts.push(LIST.format(settings.engines.map(engineLabel)));
  if (frameSummary) parts.push(frameSummary);
  return parts.join(' · ');
}

/**
 * The panel's header: the actions used on every check in one compact row, and the
 * settings (changed once in a while) in a collapsible section, so results get the room.
 */
export function Toolbar(props: ToolbarProps) {
  const { settings, onSettingsChange } = props;
  const [open, setOpen] = useState(false);
  const set = (patch: Partial<Settings>) => {
    onSettingsChange({ ...settings, ...patch });
  };
  const lastEngine = settings.engines.length === 1;

  return (
    <div class="toolbar">
      <div class="toolbar-main">
        <button
          type="button"
          class="primary"
          onClick={props.onRun}
          disabled={props.running || !props.canRun}
        >
          {props.running ? 'Checking…' : 'Check page'}
        </button>
        <label>
          Profile
          <Select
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
        </label>
        {settings.profile === 'nvda' && (
          <label>
            NVDA language
            <Select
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
          </label>
        )}
        <div role="group" aria-labelledby="export-label" class="export">
          <span id="export-label">Export</span>
          {REPORT_FORMATS.map(({ format, label }) => (
            <button
              key={format}
              type="button"
              disabled={!props.canExport}
              onClick={() => {
                props.onExport(format);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <details
        class="settings"
        open={open}
        onToggle={(e) => {
          setOpen(e.currentTarget.open);
        }}
      >
        <summary>
          <span class="settings-title">Settings</span>
          <span class="settings-summary">{settingsSummary(settings, props.frameSummary)}</span>
        </summary>
        <div class="settings-body">
          <fieldset>
            <legend>Target</legend>
            <label>
              WCAG
              <Select
                value={settings.wcagVersion}
                onChange={(e) => {
                  set({ wcagVersion: valueOf(e) as Settings['wcagVersion'] });
                }}
              >
                {WCAG_VERSION_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </Select>
            </label>
            <label>
              Level
              <Select
                value={settings.wcagLevel}
                onChange={(e) => {
                  set({ wcagLevel: valueOf(e) as Settings['wcagLevel'] });
                }}
              >
                {WCAG_LEVEL_OPTIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </Select>
            </label>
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

          <fieldset>
            <legend>Engines</legend>
            {ENGINES.map(({ id, label }) => {
              const enabled = settings.engines.includes(id);
              return (
                <label key={id}>
                  <input
                    type="checkbox"
                    checked={enabled}
                    // At least one engine must stay enabled.
                    disabled={enabled && lastEngine}
                    aria-describedby={enabled && lastEngine ? 'engines-hint' : undefined}
                    onChange={(e) => {
                      const on = checkedOf(e);
                      set({
                        engines: ENGINE_IDS.filter((other) =>
                          other === id ? on : settings.engines.includes(other),
                        ),
                      });
                    }}
                  />
                  {label}
                </label>
              );
            })}
            {lastEngine && (
              <span id="engines-hint" class="hint">
                At least one engine is required.
              </span>
            )}
          </fieldset>

          <label class="group-by">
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

          {props.children}
        </div>
      </details>
    </div>
  );
}
