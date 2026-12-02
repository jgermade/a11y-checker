import type { PageFrame } from '../../../lib/frames.js';

interface FramePickerProps {
  /** Frames of the page, top document first. */
  frames: PageFrame[];
  /** Keys of the selected frames; `null` means every frame. */
  selected: string[] | null;
  onChange: (selected: string[] | null) => void;
  onRefresh: () => void;
}

const checkedOf = (event: Event) => (event.currentTarget as HTMLInputElement).checked;

/** Chooses which frames of the page the check reports. Hidden when there are none. */
export function FramePicker({ frames, selected, onChange, onRefresh }: FramePickerProps) {
  if (frames.length < 2) return null;
  const only = selected !== null;

  return (
    <fieldset class="frames">
      <legend>Frames</legend>
      <label>
        <input
          type="radio"
          name="frame-scope"
          checked={!only}
          onChange={() => {
            onChange(null);
          }}
        />
        All frames ({frames.length})
      </label>
      <label>
        <input
          type="radio"
          name="frame-scope"
          checked={only}
          onChange={() => {
            onChange(frames.map((frame) => frame.key));
          }}
        />
        Only these frames
      </label>
      <button type="button" onClick={onRefresh}>
        Refresh frame list
      </button>
      {only && (
        <ul class="frame-list" aria-label="Frames to check">
          {frames.map((frame) => (
            <li key={frame.key} style={{ paddingInlineStart: `${frame.depth * 1.25}rem` }}>
              <label>
                <input
                  type="checkbox"
                  checked={selected.includes(frame.key)}
                  onChange={(event) => {
                    const on = checkedOf(event);
                    // Keep the list order (top document first).
                    onChange(
                      frames
                        .map((f) => f.key)
                        .filter((key) => (key === frame.key ? on : selected.includes(key))),
                    );
                  }}
                />
                {frame.depth === 0 ? `Top document: ${frame.label}` : frame.label}
                <span class="frame-url">
                  {frame.crossOrigin ? ' · other origin' : ''}
                  {frame.url && frame.url !== frame.label ? ` · ${frame.url}` : ''}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {only && selected.length === 0 && (
        <p class="frame-hint" role="status">
          Select at least one frame to run a check.
        </p>
      )}
    </fieldset>
  );
}
