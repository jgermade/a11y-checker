import {
  NVDA_LANGUAGE_OPTIONS,
  SPEECH_RATES,
  type Settings,
  type SpeechRate,
} from '../../../lib/settings.js';
import type { Reader } from '../useReader.js';
import { Select } from './Select.js';

interface ReaderToolbarProps {
  reader: Reader;
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
}

/** The header of the Screen reader view: Read page, and the controls of the voice. */
export function ReaderToolbar({ reader, settings, onSettingsChange }: ReaderToolbarProps) {
  const { state, voices, playback } = reader;
  const set = (patch: Partial<Settings>) => {
    onSettingsChange({ ...settings, ...patch });
  };
  const playing = playback.status === 'playing';
  const canPlay = voices.length > 0 && reader.lines.some((line) => line.speech !== '');
  const language = settings.nvdaLanguage;
  const chosen = settings.voices[language];

  return (
    <div class="toolbar">
      <button
        type="button"
        class="primary"
        disabled={state.status === 'reading'}
        onClick={() => void reader.read()}
      >
        {state.status === 'reading' ? 'Reading…' : 'Read page'}
      </button>
      <Select
        aria-label="NVDA language"
        value={language}
        onChange={(e) => {
          set({ nvdaLanguage: e.currentTarget.value as Settings['nvdaLanguage'] });
        }}
      >
        {NVDA_LANGUAGE_OPTIONS.map(({ value, label }) => (
          <option key={value} value={value} lang={value}>
            {label}
          </option>
        ))}
      </Select>
      <div class="player" role="group" aria-label="Voice">
        <button
          type="button"
          disabled={!canPlay}
          onClick={() => {
            if (playing) reader.pause();
            else reader.play();
          }}
        >
          {playing ? 'Pause' : playback.status === 'paused' ? 'Resume' : 'Listen'}
        </button>
        <button
          type="button"
          disabled={playback.status === 'stopped'}
          onClick={() => {
            reader.stop();
          }}
        >
          Stop
        </button>
        <button
          type="button"
          disabled={!canPlay}
          onClick={() => {
            reader.move(-1);
          }}
        >
          Previous<span class="visually-hidden"> line</span>
        </button>
        <button
          type="button"
          disabled={!canPlay}
          onClick={() => {
            reader.move(1);
          }}
        >
          Next<span class="visually-hidden"> line</span>
        </button>
        {voices.length > 0 && (
          <Select
            aria-label="Voice"
            value={voices.some((voice) => voice.voiceURI === chosen) ? chosen : ''}
            onChange={(e) => {
              set({ voices: { ...settings.voices, [language]: e.currentTarget.value } });
            }}
          >
            <option value="">System voice</option>
            {voices.map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name}
              </option>
            ))}
          </Select>
        )}
        <Select
          aria-label="Speed"
          value={String(settings.speechRate)}
          onChange={(e) => {
            set({ speechRate: Number(e.currentTarget.value) as SpeechRate });
          }}
        >
          {SPEECH_RATES.map((rate) => (
            <option key={rate} value={String(rate)}>
              {rate}×
            </option>
          ))}
        </Select>
      </div>
      <label>
        <input
          type="checkbox"
          checked={settings.followSpeech}
          onChange={(e) => {
            set({ followSpeech: e.currentTarget.checked });
          }}
        />
        Follow in the page
      </label>
    </div>
  );
}
