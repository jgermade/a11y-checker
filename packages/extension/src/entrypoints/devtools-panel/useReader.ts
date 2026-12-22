import type { NodeTarget } from '@a11y-checker/core';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ReadResponse, Request } from '../../lib/messages.js';
import {
  filterLines,
  type PageReading,
  type ReadingFilter,
  type ReadingLine,
} from '../../lib/read.js';
import type { Settings } from '../../lib/settings.js';
import { localVoices, Player, STOPPED, voiceForLine, type Playback } from '../../lib/speech.js';

export type ReaderState =
  | { status: 'idle' }
  | { status: 'reading' }
  | { status: 'done'; reading: PageReading; stale: boolean }
  | { status: 'error'; error: string };

export interface Reader {
  state: ReaderState;
  /** Voices of this computer for NVDA's language. */
  voices: SpeechSynthesisVoice[];
  playback: Playback;
  filter: ReadingFilter;
  /** The lines shown, which are also the ones the voice reads. */
  lines: ReadingLine[];
  read: () => Promise<void>;
  setFilter: (filter: ReadingFilter) => void;
  markStale: () => void;
  play: (index?: number) => void;
  pause: () => void;
  stop: () => void;
  move: (step: 1 | -1) => void;
}

interface ReaderOptions {
  tabId: number | null;
  settings: Settings;
  send: (request: Request) => Promise<ReadResponse>;
  highlight: (target: NodeTarget | null) => Promise<boolean>;
}

// Missing in browsers built without speech synthesis.
const synth = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;

/** Every voice of the browser. Chrome loads them after the first request. */
function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => synth?.getVoices() ?? []);
  useEffect(() => {
    if (!synth) return;
    const update = () => {
      setVoices(synth.getVoices());
    };
    update();
    synth.addEventListener('voiceschanged', update);
    return () => {
      synth.removeEventListener('voiceschanged', update);
    };
  }, []);
  return voices;
}

/** What NVDA says for the page, and the voice that reads it. */
export function useReader({ tabId, settings, send, highlight }: ReaderOptions): Reader {
  const [state, setState] = useState<ReaderState>({ status: 'idle' });
  const [filter, setFilter] = useState<ReadingFilter>('all');
  const [playback, setPlayback] = useState<Playback>(STOPPED);
  const voices = useVoices();

  // The player outlives each render, so it reads the current voice and rate from here.
  const speaking = useRef({ settings, voices });
  speaking.current = { settings, voices };
  const player = useMemo(
    () =>
      synth
        ? new Player({
            synth,
            onChange: setPlayback,
            utter: (line) => {
              const { settings: now, voices: all } = speaking.current;
              const utterance = new SpeechSynthesisUtterance(line.speech);
              const voice = voiceForLine(line, all, now.nvdaLanguage, now.voices[now.nvdaLanguage]);
              utterance.voice = voice;
              utterance.lang = voice?.lang ?? now.nvdaLanguage;
              utterance.rate = now.speechRate;
              return utterance;
            },
          })
        : null,
    [],
  );

  const reading = state.status === 'done' ? state.reading : null;
  const lines = useMemo(
    () => (reading ? filterLines(reading.lines, filter) : []),
    [reading, filter],
  );

  useEffect(() => {
    player?.load(
      lines.map((line) => ({
        speech: line.speech,
        lang: line.lang,
        textOnly: line.kinds.every((kind) => kind === 'text'),
      })),
    );
  }, [player, lines]);

  // The voice belongs to the browser, not to the panel: stop it when the panel closes.
  useEffect(() => {
    const stop = () => {
      player?.stop();
    };
    addEventListener('pagehide', stop);
    return () => {
      removeEventListener('pagehide', stop);
      stop();
    };
  }, [player]);

  const read = async () => {
    if (tabId === null) return;
    player?.stop();
    setState({ status: 'reading' });
    try {
      const response = await send({ type: 'read', tabId, language: settings.nvdaLanguage });
      setState(
        response.ok
          ? { status: 'done', reading: response.reading, stale: false }
          : { status: 'error', error: response.error },
      );
    } catch (error) {
      setState({
        status: 'error',
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  // Another language: the lines on screen would no longer be what NVDA says.
  useEffect(() => {
    if (reading && reading.language !== settings.nvdaLanguage) void read();
  }, [reading, settings.nvdaLanguage]);

  // Show the line being read in the page.
  const shown = useRef(false);
  const current = playback.index === null ? undefined : lines[playback.index];
  useEffect(() => {
    const follow = settings.followSpeech && playback.status === 'playing' && current;
    // (Highlighting the whole document would only be a frame around the page.)
    if (follow && !current.kinds.includes('document')) {
      shown.current = true;
      void highlight(current.target).catch(() => undefined);
    } else if (shown.current && playback.status === 'stopped') {
      shown.current = false;
      void highlight(null).catch(() => undefined);
    }
  }, [playback.status, current, settings.followSpeech]);

  return {
    state,
    voices: localVoices(voices, settings.nvdaLanguage),
    playback,
    filter,
    lines,
    read,
    setFilter,
    markStale: () => {
      player?.stop();
      setState((now) => (now.status === 'done' ? { ...now, stale: true } : now));
    },
    play: (index) => {
      player?.play(index);
    },
    pause: () => {
      player?.pause();
    },
    stop: () => {
      player?.stop();
    },
    move: (step) => {
      player?.move(step);
    },
  };
}
