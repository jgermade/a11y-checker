import type { Issue, ScreenReaderAnnouncement } from './types.js';

/**
 * Check profiles. A profile narrows the report to the issues that matter for one
 * kind of user agent.
 *
 * - `nvda`: issues that affect users of the NVDA screen reader (and screen readers in
 *   general): names, roles, states, structure, language, reading order, keyboard
 *   access and timing. Visual-only issues (contrast, target size, zoom, reflow) are
 *   left out, and non-visual best practices (landmarks, heading structure) are
 *   reported by default.
 */
export type Profile = 'nvda';

export const PROFILES: readonly Profile[] = ['nvda'];

/** Languages of the NVDA announcements: NVDA's own English and Spanish wording. */
export type NvdaLanguage = 'en' | 'es';

export const NVDA_LANGUAGES: readonly NvdaLanguage[] = ['en', 'es'];

/**
 * WCAG success criteria whose failures affect screen reader users. Criteria about
 * what is seen (contrast, color, reflow, spacing, target size, focus appearance) or
 * about pointer and speech input are not in the list.
 */
// prettier-ignore
export const SCREEN_READER_CRITERIA: ReadonlySet<string> = new Set([
  // Text alternatives, media alternatives, structure and sequence.
  '1.1.1', '1.2.1', '1.2.3', '1.2.5', '1.2.7', '1.2.8',
  '1.3.1', '1.3.2', '1.3.3', '1.3.6',
  // Audio that plays over the screen reader's speech.
  '1.4.2', '1.4.7',
  // Keyboard access.
  '2.1.1', '2.1.2', '2.1.3', '2.1.4',
  // Timing: refreshes and time limits interrupt reading.
  '2.2.1', '2.2.3', '2.2.4', '2.2.5', '2.2.6',
  // Navigation: skip links, titles, focus order, link purpose, headings and labels.
  '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.6', '2.4.8', '2.4.9', '2.4.10',
  // Language, predictable behavior and input assistance.
  '3.1.1', '3.1.2', '3.1.3', '3.1.4', '3.1.5', '3.1.6',
  '3.2.1', '3.2.2', '3.2.5', '3.2.6',
  '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.6',
  // Name, role, value and status messages.
  '4.1.1', '4.1.2', '4.1.3',
]);

/** axe-core rule categories (`cat.*` tags) whose rules do not depend on vision. */
const NON_VISUAL_AXE_CATEGORIES: ReadonlySet<string> = new Set([
  'cat.aria',
  'cat.forms',
  'cat.keyboard',
  'cat.language',
  'cat.name-role-value',
  'cat.parsing',
  'cat.semantics',
  'cat.structure',
  'cat.tables',
  'cat.text-alternatives',
  'cat.time-and-media',
]);

/** Best-practice rules of other engines (no category tags), by rule ID pattern. */
const NON_VISUAL_RULE_ID =
  /aria|landmark|heading|label|name|table|alt|img|frame|lang|skip|list|title|role|region|caption|fieldset|tabindex|focus/i;
const VISUAL_RULE_ID = /contrast|color|colour|target|zoom|spacing|reflow|orientation|font/i;

/**
 * Reports whether an issue affects screen reader users.
 *
 * WCAG-mapped issues count when one of their criteria is in `SCREEN_READER_CRITERIA`.
 * Best practices (no criteria) count when their axe category is non-visual or, for
 * engines without categories, when their rule ID names a non-visual concept.
 */
export function affectsScreenReaders(issue: Issue): boolean {
  if (issue.wcag.length > 0) return issue.wcag.some((sc) => SCREEN_READER_CRITERIA.has(sc));
  const categories = issue.tags.filter((tag) => tag.startsWith('cat.'));
  if (categories.length > 0) return categories.some((tag) => NON_VISUAL_AXE_CATEGORIES.has(tag));
  return NON_VISUAL_RULE_ID.test(issue.ruleId) && !VISUAL_RULE_ID.test(issue.ruleId);
}

/**
 * Formats an announcement for reports.
 *
 * @example
 * formatAnnouncement(node.screenReader) // 'NVDA: "button" (no name)'
 */
export function formatAnnouncement(announcement: ScreenReaderAnnouncement): string {
  const es = announcement.language === 'es';
  if (announcement.silent) {
    if (announcement.missingName) {
      return es ? 'NVDA: (no se anuncia: sin nombre)' : 'NVDA: (not announced: no name)';
    }
    return es ? 'NVDA: (no se anuncia)' : 'NVDA: (not announced)';
  }
  const noName = es ? ' (sin nombre)' : ' (no name)';
  return `NVDA: "${announcement.speech}"${announcement.missingName ? noName : ''}`;
}

/** Reports whether an issue is relevant to a profile. Without a profile, every issue is. */
export function isRelevantToProfile(issue: Issue, profile: Profile | null): boolean {
  if (profile === 'nvda') return affectsScreenReaders(issue);
  return true;
}
