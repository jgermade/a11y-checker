import type { PageFrame } from '../../../lib/frames.js';

interface FramePickerProps {
  /** Frames of the page, top document first. */
  frames: PageFrame[];
  /** Keys of the selected frames; `null` means every frame. */
  selected: string[] | null;
  onChange: (selected: string[] | null) => void;
  onRefresh: () => void;
}

/** Option text: indented by depth (no-break spaces), with the top document named. */
function optionText(frame: PageFrame): string {
  const indent = '\u00a0\u00a0\u00a0'.repeat(frame.depth);
  const label = frame.depth === 0 ? `Top document: ${frame.label}` : frame.label;
  return `${indent}${label}${frame.crossOrigin ? ' (other origin)' : ''}`;
}

/**
 * Chooses which frames of the page the check reports, in a multiple select: every
 * frame is selected by default. Hidden when the page has no frames.
 */
export function FramePicker({ frames, selected, onChange, onRefresh }: FramePickerProps) {
  if (frames.length < 2) return null;
  const isSelected = (key: string) => selected === null || selected.includes(key);
  const count = selected === null ? frames.length : selected.length;

  return (
    <div class="frames">
      <label for="frame-select" class="frames-label">
        Frames
      </label>
      <select
        id="frame-select"
        multiple
        size={Math.min(frames.length, 6)}
        aria-describedby="frame-help"
        onChange={(event) => {
          const keys = Array.from(event.currentTarget.selectedOptions, (option) => option.value);
          // Every frame selected is the same as no restriction.
          onChange(keys.length === frames.length ? null : keys);
        }}
      >
        {frames.map((frame) => (
          <option
            key={frame.key}
            value={frame.key}
            selected={isSelected(frame.key)}
            title={frame.url}
          >
            {optionText(frame)}
          </option>
        ))}
      </select>
      <p id="frame-help" class="hint">
        {count === 0
          ? 'Select at least one frame to run a check.'
          : `${count} of ${frames.length} selected. Ctrl or ⌘ + click to choose several.`}
      </p>
      <div class="frames-actions">
        <button
          type="button"
          disabled={selected === null}
          onClick={() => {
            onChange(null);
          }}
        >
          Select all frames
        </button>
        <button type="button" onClick={onRefresh}>
          Refresh frame list
        </button>
      </div>
    </div>
  );
}
