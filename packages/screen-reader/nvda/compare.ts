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
  // NVDA's speech capture splits some labels ("subMenu" → "sub Menu"), so a part also
  // matches up to three consecutive spoken words joined without spaces.
  const words = haystack.trim().split(' ');
  const joined = new Set<string>();
  for (let i = 0; i < words.length; i++) {
    for (let n = 1; n <= 3 && i + n <= words.length; n++) {
      joined.add(words.slice(i, i + n).join(''));
    }
  }
  const missing = predictedParts(predicted).filter((part) => {
    const text = normalize(part);
    return !haystack.includes(` ${text} `) && !joined.has(text.replace(/ /g, ''));
  });
  return { match: missing.length === 0, missing, spoken };
}
