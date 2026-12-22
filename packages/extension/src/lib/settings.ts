import type {
  CheckConfig,
  NvdaLanguage,
  Profile,
  WcagLevel,
  WcagVersion,
} from '@a11y-checker/core';
import { ENGINE_IDS, type EngineId } from './engines.js';

export type GroupBy = 'impact' | 'rule' | 'wcag';

export const SPEECH_RATES = [0.75, 1, 1.25, 1.5, 2, 3] as const;
export type SpeechRate = (typeof SPEECH_RATES)[number];

export interface Settings {
  wcagVersion: WcagVersion;
  wcagLevel: WcagLevel;
  bestPractices: boolean;
  /** `'nvda'`: only issues that affect screen reader users, with what NVDA announces. */
  profile: Profile | 'none';
  /** Language of what NVDA says (the NVDA profile and the Screen reader view). */
  nvdaLanguage: NvdaLanguage;
  /** Also report results that need manual review (`incomplete`). */
  showIncomplete: boolean;
  groupBy: GroupBy;
  /** Engines to run. Never empty. */
  engines: EngineId[];
  /** The voice (`voiceURI`) for each language. Without one, the system's. */
  voices: Partial<Record<NvdaLanguage, string>>;
  speechRate: SpeechRate;
  /** Highlight in the page what the voice is reading. */
  followSpeech: boolean;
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
  voices: {},
  speechRate: 1,
  followSpeech: true,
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

function sanitizeVoices(value: unknown): Settings['voices'] {
  const stored = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const voices: Settings['voices'] = {};
  for (const { value: language } of NVDA_LANGUAGE_OPTIONS) {
    const voice = stored[language];
    if (typeof voice === 'string' && voice) voices[language] = voice;
  }
  return voices;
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
    voices: sanitizeVoices(s.voices),
    speechRate: pick(s.speechRate, SPEECH_RATES, d.speechRate),
    followSpeech: bool(s.followSpeech, d.followSpeech),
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
