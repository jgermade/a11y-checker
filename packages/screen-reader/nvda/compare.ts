// Compares the speech predicted by announceNvda() with what NVDA really said.
// The comparison ignores order, punctuation and case: NVDA's quick navigation says
// "Prices, heading, level 2" where browse mode says "heading level 2 Prices".

export interface Comparison {
  /** Every predicted part was spoken. */
  match: boolean;
  /** Predicted parts that NVDA did not say. */
  missing: string[];
  /** What NVDA said, joined. */
  spoken: string;
}

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** Splits a prediction like "edit, required, Email" into its parts. */
export const predictedParts = (speech: string): string[] =>
  speech
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

export function compareSpeech(predicted: string, spokenPhrases: readonly string[]): Comparison {
  const spoken = spokenPhrases.join(' ').replace(/\s+/g, ' ').trim();
  const haystack = ` ${normalize(spoken)} `;
  const missing = predictedParts(predicted).filter(
    (part) => !haystack.includes(` ${normalize(part)} `),
  );
  return { match: missing.length === 0, missing, spoken };
}
