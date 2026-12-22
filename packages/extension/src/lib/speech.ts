// Reads lines aloud with the browser's speech synthesis (Web Speech API), which uses the
// voices installed in the system.
import type { NvdaLanguage } from '@a11y-checker/core';

export type Voice = Pick<SpeechSynthesisVoice, 'default' | 'lang' | 'localService' | 'name'> & {
  voiceURI: string;
};

export interface SpokenLine {
  speech: string;
  /** Only text of the page, with no words of NVDA: read in the page's language. */
  textOnly: boolean;
  lang: string;
}

const primaryLanguage = (tag: string) => tag.toLowerCase().split(/[-_]/)[0] ?? '';

/**
 * The voices for a language that run in this computer. The others send the text of the
 * page to a server, so they are never used.
 */
export function localVoices<T extends Voice>(voices: readonly T[], language: string): T[] {
  const primary = primaryLanguage(language);
  return voices.filter((voice) => voice.localService && primaryLanguage(voice.lang) === primary);
}

/** The chosen voice or, if it is not there, the system's own choice for the language. */
export function pickVoice<T extends Voice>(
  voices: readonly T[],
  language: string,
  chosen?: string,
): T | null {
  const local = localVoices(voices, language);
  return (
    local.find((voice) => voice.voiceURI === chosen) ??
    local.find((voice) => voice.default) ??
    local[0] ??
    null
  );
}

/**
 * The voice for a line. As NVDA does by default, text in another language is read with a
 * voice of that language, when there is one.
 */
export function voiceForLine<T extends Voice>(
  line: SpokenLine,
  voices: readonly T[],
  language: NvdaLanguage,
  chosen?: string,
): T | null {
  const main = pickVoice(voices, language, chosen);
  if (!line.textOnly || !line.lang || primaryLanguage(line.lang) === language) return main;
  return pickVoice(voices, line.lang) ?? main;
}

export interface Playback {
  status: 'stopped' | 'playing' | 'paused';
  /** The line being read, or where reading goes on after a pause. */
  index: number | null;
  /** Why the voice stopped by itself. */
  error: string | null;
}

export const STOPPED: Playback = { status: 'stopped', index: null, error: null };

/** The error when the browser says nothing, and gives no reason. */
export const NO_SOUND = 'no-sound';

export interface PlayerOptions {
  synth: Pick<SpeechSynthesis, 'speak' | 'cancel'>;
  /** Creates the utterance for a line, with its voice and rate. */
  utter: (line: SpokenLine) => SpeechSynthesisUtterance;
  onChange: (playback: Playback) => void;
}

/** Reads a list of lines aloud, one utterance each. */
export class Player {
  private lines: readonly SpokenLine[] = [];
  private playback: Playback = STOPPED;
  /** Kept while it is spoken: Chrome drops the events of a collected utterance. */
  private utterance: SpeechSynthesisUtterance | null = null;

  constructor(private readonly options: PlayerOptions) {}

  /** Sets the lines to read, and stops. */
  load(lines: readonly SpokenLine[]): void {
    this.stop();
    this.lines = lines;
  }

  /** Reads from a line on; without one, from where it was paused or from the start. */
  play(from: number = this.playback.index ?? 0): void {
    this.silence();
    const index = this.find(from, 1);
    const line = index === null ? undefined : this.lines[index];
    if (index === null || !line) {
      this.change(STOPPED);
      return;
    }
    const utterance = this.options.utter(line);
    let started = false;
    const fail = (error: string) => {
      this.utterance = null;
      this.change({ status: 'paused', index, error });
    };
    utterance.onstart = () => {
      started = true;
    };
    utterance.onend = () => {
      if (this.utterance !== utterance) return;
      // Without a sound output, Chrome ends every utterance at once without starting it.
      if (started) this.play(index + 1);
      else fail(NO_SOUND);
    };
    utterance.onerror = (event) => {
      if (this.utterance === utterance) fail(event.error);
    };
    this.utterance = utterance;
    this.change({ status: 'playing', index, error: null });
    this.options.synth.speak(utterance);
  }

  /** Stops the voice and remembers the line, which is read again from its start. */
  pause(): void {
    if (this.playback.status !== 'playing') return;
    this.silence();
    this.change({ ...this.playback, status: 'paused' });
  }

  stop(): void {
    this.silence();
    if (this.playback.status !== 'stopped') this.change(STOPPED);
  }

  /** Reads the next line (`1`) or the previous one (`-1`), as NVDA's arrow keys do. */
  move(step: 1 | -1): void {
    const { index } = this.playback;
    const next = index === null ? this.find(0, 1) : this.find(index + step, step);
    if (next !== null) this.play(next);
  }

  private silence(): void {
    if (!this.utterance) return;
    this.utterance = null;
    this.options.synth.cancel();
  }

  /** The closest line with something to say. */
  private find(from: number, step: 1 | -1): number | null {
    for (let index = from; index >= 0 && index < this.lines.length; index += step) {
      if (this.lines[index]?.speech) return index;
    }
    return null;
  }

  private change(playback: Playback): void {
    this.playback = playback;
    this.options.onChange(playback);
  }
}
