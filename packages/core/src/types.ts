/** Severity of an issue, aligned with the impact levels used by axe-core. */
export type Impact = 'minor' | 'moderate' | 'serious' | 'critical';

/**
 * Result of evaluating a rule.
 *
 * - `violation`: the rule failed.
 * - `incomplete`: the engine could not decide; a human must review.
 * - `pass`: the rule passed.
 * - `inapplicable`: the rule did not apply to anything on the page.
 */
export type Outcome = 'violation' | 'incomplete' | 'pass' | 'inapplicable';

export type WcagVersion = '2.0' | '2.1' | '2.2';
export type WcagLevel = 'A' | 'AA' | 'AAA';

/**
 * Location of a node.
 *
 * Each entry is one frame level, outermost first. Each frame level is a chain of
 * selectors that goes through shadow roots: the first selector is resolved in the
 * frame's document, and each following one inside the previous element's shadow root.
 *
 * @example
 * // A button inside the shadow root of `#host`, inside `iframe#app`:
 * [['iframe#app'], ['#host', 'button']]
 */
export type NodeTarget = string[][];

/**
 * What a screen reader announces for a node. Computed from the accessibility tree,
 * so it is a model of the screen reader's speech, not a recording.
 */
export interface ScreenReaderAnnouncement {
  /** Screen reader the speech is modeled on. */
  reader: 'nvda';
  /** Language of the speech: NVDA's English or Spanish wording. */
  language: 'en' | 'es';
  /** ARIA role of the element (`null` when it has none). */
  role: string | null;
  /** Accessible name. Empty when the element has none. */
  name: string;
  /** What the screen reader says, e.g. `'heading, level 2, Prices'`. Empty when silent. */
  speech: string;
  /** The screen reader skips the element: it is hidden, presentational or empty. */
  silent: boolean;
  /** The element's role needs a name and it has none: only the role is announced. */
  missingName: boolean;
}

export interface IssueNode {
  target: NodeTarget;
  /** Outer HTML snippet of the node (may be truncated by the engine). */
  html: string;
  impact?: Impact;
  /** Human-readable explanation of why this node has this outcome. */
  message?: string;
  /**
   * Engines that reported this node for this issue. Set when results from several
   * engines were merged (see `CheckConfig.dedupe`).
   */
  engines?: string[];
  /** What a screen reader announces for the node. Set with `profile: 'nvda'`. */
  screenReader?: ScreenReaderAnnouncement;
}

/** A rule of another engine that reported the same problem as an issue. */
export interface RelatedRule {
  engine: string;
  ruleId: string;
  help: string;
  helpUrl?: string;
}

export interface Issue {
  /** Stable identifier: `<engine>/<ruleId>/<outcome>`. */
  id: string;
  /** Rule identifier, scoped to its engine. */
  ruleId: string;
  /** Identifier of the engine that reported the issue. */
  engine: string;
  outcome: Outcome;
  /** Highest impact among the issue's nodes. Absent for passes and inapplicable rules. */
  impact?: Impact;
  /** What the rule checks. */
  description: string;
  /** Short advice on how to fix the issue. */
  help: string;
  helpUrl?: string;
  /** WCAG success criteria, e.g. `['1.4.3']`. Empty for best-practice rules. */
  wcag: string[];
  /** W3C ACT rule IDs implemented by this rule, e.g. `['09o5cg']`. */
  actRuleIds: string[];
  /** Engine-specific tags, kept for reference. */
  tags: string[];
  nodes: IssueNode[];
  /** Rules of other engines that reported the same problem on some of the same nodes. */
  relatedRules?: RelatedRule[];
}

export interface EngineInfo {
  id: string;
  version: string;
}

export interface EngineError {
  engine: string;
  message: string;
}

export interface CheckSummary {
  outcomes: Record<Outcome, number>;
  /** Number of violation issues per impact. */
  violationsByImpact: Record<Impact, number>;
}
