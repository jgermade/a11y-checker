import type {
  CheckConfig,
  NvdaLanguage,
  Profile,
  WcagLevel,
  WcagVersion,
} from '@a11y-checker/core';
import { ENGINE_IDS, type EngineId } from './engines.js';

export type GroupBy = 'impact' | 'rule' | 'wcag';

export interface Settings {
  wcagVersion: WcagVersion;
  wcagLevel: WcagLevel;
  bestPractices: boolean;
  /** `'nvda'`: only issues that affect screen reader users, with what NVDA announces. */
  profile: Profile | 'none';
  /** Language of the NVDA announcements (with the NVDA profile). */
  nvdaLanguage: NvdaLanguage;
  /** Also report results that need manual review (`incomplete`). */
  showIncomplete: boolean;
  groupBy: GroupBy;
  /** Engines to run. Never empty. */
  engines: EngineId[];
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  wcagVersion: '2.2',
  wcagLevel: 'AA',
  bestPractices: false,
  profile: 'none',
  nvdaLanguage: 'en',
  showIncomplete: true,
  groupBy: 'impact',
  engines: ['axe'],
};

export const WCAG_VERSION_OPTIONS: readonly WcagVersion[] = ['2.0', '2.1', '2.2'];
export const WCAG_LEVEL_OPTIONS: readonly WcagLevel[] = ['A', 'AA', 'AAA'];
export const PROFILE_OPTIONS: readonly { value: Settings['profile']; label: string }[] = [
  { value: 'none', label: 'All issues' },
  { value: 'nvda', label: 'NVDA (screen reader)' },
];
export const NVDA_LANGUAGE_OPTIONS: readonly { value: NvdaLanguage; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
];
export const GROUP_BY_OPTIONS: readonly { value: GroupBy; label: string }[] = [
  { value: 'impact', label: 'Impact' },
  { value: 'rule', label: 'Rule' },
  { value: 'wcag', label: 'WCAG criterion' },
];

const pick = <T>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;
const bool = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);

function sanitizeEngines(value: unknown): EngineId[] {
  if (!Array.isArray(value)) return [...DEFAULT_SETTINGS.engines];
  // Keep the canonical order, which decides which engine wins when merging results.
  const engines = ENGINE_IDS.filter((id) => value.includes(id));
  return engines.length > 0 ? engines : [...DEFAULT_SETTINGS.engines];
}

/** Reads settings from untrusted storage, falling back to defaults per field. */
export function sanitizeSettings(raw: unknown): Settings {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  return {
    wcagVersion: pick(s.wcagVersion, WCAG_VERSION_OPTIONS, d.wcagVersion),
    wcagLevel: pick(s.wcagLevel, WCAG_LEVEL_OPTIONS, d.wcagLevel),
    bestPractices: bool(s.bestPractices, d.bestPractices),
    profile: pick(
      s.profile,
      PROFILE_OPTIONS.map((o) => o.value),
      d.profile,
    ),
    nvdaLanguage: pick(
      s.nvdaLanguage,
      NVDA_LANGUAGE_OPTIONS.map((o) => o.value),
      d.nvdaLanguage,
    ),
    showIncomplete: bool(s.showIncomplete, d.showIncomplete),
    groupBy: pick(
      s.groupBy,
      GROUP_BY_OPTIONS.map((o) => o.value),
      d.groupBy,
    ),
    engines: sanitizeEngines(s.engines),
  };
}

export function toCheckConfig(settings: Settings): CheckConfig {
  const config: CheckConfig = {
    wcag: { version: settings.wcagVersion, level: settings.wcagLevel },
    outcomes: settings.showIncomplete ? ['violation', 'incomplete'] : ['violation'],
  };
  // The NVDA profile always reports non-visual best practices (landmarks, headings).
  if (settings.profile === 'none') config.bestPractices = settings.bestPractices;
  else {
    config.profile = settings.profile;
    config.nvdaLanguage = settings.nvdaLanguage;
  }
  return config;
}
