import { beforeEach, describe, expect, it } from 'vitest';
import {
  localVoices,
  NO_SOUND,
  pickVoice,
  Player,
  voiceForLine,
  type Playback,
  type SpokenLine,
  type Voice,
} from '../src/lib/speech.js';

const voice = (name: string, lang: string, options: Partial<Voice> = {}): Voice => ({
  name,
  voiceURI: `urn:${name}`,
  lang,
  localService: true,
  default: false,
  ...options,
});

const line = (speech: string, options: Partial<SpokenLine> = {}): SpokenLine => ({
  speech,
  lang: '',
  textOnly: false,
  ...options,
});

const DAVID = voice('David', 'en-US');
const HAZEL = voice('Hazel', 'en_GB', { default: true });
const ELENA = voice('Elena', 'es-ES');
const CLOUD = voice('Cloud', 'fr-FR', { localService: false, default: true });
const VOICES = [DAVID, CLOUD, HAZEL, ELENA];

describe('voices', () => {
  it('offers only the voices that run in this computer', () => {
    expect(localVoices(VOICES, 'en')).toEqual([DAVID, HAZEL]);
    expect(localVoices(VOICES, 'fr')).toEqual([]);
  });

  it('prefers the chosen voice, and then the default one', () => {
    expect(pickVoice(VOICES, 'en', 'urn:David')).toBe(DAVID);
    expect(pickVoice(VOICES, 'en')).toBe(HAZEL);
    expect(pickVoice(VOICES, 'en', 'urn:Elena')).toBe(HAZEL);
    expect(pickVoice(VOICES, 'es')).toBe(ELENA);
    expect(pickVoice(VOICES, 'fr')).toBeNull();
  });

  it('reads the text of the page in its own language', () => {
    const text = line('Hola', { lang: 'es-MX', textOnly: true });
    expect(voiceForLine(text, VOICES, 'en')).toBe(ELENA);
    // NVDA's own words are in NVDA's language.
    expect(voiceForLine({ ...text, textOnly: false }, VOICES, 'en')).toBe(HAZEL);
    // Without a local voice for the language, the usual one.
    expect(voiceForLine({ ...text, lang: 'fr' }, VOICES, 'en', 'urn:David')).toBe(DAVID);
  });
});

describe('Player', () => {
  let spoken: SpeechSynthesisUtterance[] = [];
  let canceled = 0;
  let playback: Playback | null = null;
  let player: Player;

  const texts = () => spoken.map((utterance) => utterance.text);
  const last = () => {
    const utterance = spoken.at(-1);
    if (!utterance) throw new Error('Nothing was spoken');
    return utterance;
  };
  const end = (utterance = last()) => {
    utterance.onstart?.({} as SpeechSynthesisEvent);
    utterance.onend?.({} as SpeechSynthesisEvent);
  };

  beforeEach(() => {
    spoken = [];
    canceled = 0;
    playback = null;
    player = new Player({
      synth: {
        speak: (utterance) => {
          spoken.push(utterance);
        },
        cancel: () => {
          canceled++;
        },
      },
      utter: ({ speech }) => ({ text: speech }) as SpeechSynthesisUtterance,
      onChange: (next) => {
        playback = next;
      },
    });
    player.load([line('One'), line(''), line('Two'), line('Three')]);
  });

  it('reads the lines in order, skips the silent ones, and stops at the end', () => {
    player.play();
    expect(playback).toEqual({ status: 'playing', index: 0, error: null });
    end();
    expect(playback).toMatchObject({ status: 'playing', index: 2 });
    end();
    end();
    expect(texts()).toEqual(['One', 'Two', 'Three']);
    expect(playback).toEqual({ status: 'stopped', index: null, error: null });
  });

  it('goes on after a pause from the same line', () => {
    player.play(2);
    player.pause();
    expect(playback).toMatchObject({ status: 'paused', index: 2 });
    expect(canceled).toBe(1);
    // The canceled utterance ends later: it must not start the next line.
    end();
    expect(texts()).toEqual(['Two']);
    player.play();
    expect(texts()).toEqual(['Two', 'Two']);
  });

  it('moves line by line', () => {
    player.move(1);
    player.move(1);
    player.move(1);
    // There is nothing after the last line.
    player.move(1);
    player.move(-1);
    player.move(-1);
    expect(texts()).toEqual(['One', 'Two', 'Three', 'Two', 'One']);
  });

  it('stops when the lines change', () => {
    player.play();
    player.load([line('New')]);
    expect(playback).toMatchObject({ status: 'stopped' });
    player.play();
    expect(texts()).toEqual(['One', 'New']);
  });

  it('says why the voice failed', () => {
    player.play();
    last().onerror?.({ error: 'synthesis-failed' } as SpeechSynthesisErrorEvent);
    expect(playback).toEqual({ status: 'paused', index: 0, error: 'synthesis-failed' });
  });

  it('stops when the browser says nothing', () => {
    player.play();
    last().onend?.({} as SpeechSynthesisEvent);
    expect(playback).toEqual({ status: 'paused', index: 0, error: NO_SOUND });
    expect(texts()).toEqual(['One']);
  });
});
