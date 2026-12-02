import type { PageFrame } from '../../../lib/frames.js';
import { CheckDropdown } from './CheckDropdown.js';

interface FramePickerProps {
  /** Frames of the page, top document first. */
  frames: PageFrame[];
  /** Keys of the selected frames; `null` means every frame. */
  selected: string[] | null;
  onChange: (selected: string[] | null) => void;
  onRefresh: () => void;
}

/** What the dropdown button says: the current choice. */
export function frameChoice(frames: PageFrame[], selected: string[] | null): string {
  if (selected === null) return `All frames (${frames.length})`;
  if (selected.length === 0) return 'No frame selected';
  if (selected.length === 1) {
    const frame = frames.find((f) => f.key === selected[0]);
    if (frame) return frame.depth === 0 ? 'Top document' : frame.label;
  }
  return `${selected.length} of ${frames.length} frames`;
}

/**
 * Chooses which frames of the page the check reports, in one line: a dropdown with a
 * checkbox per frame (every frame by default) and a button to reload the list.
 * Hidden when the page has no frames.
 */
export function FramePicker({ frames, selected, onChange, onRefresh }: FramePickerProps) {
  if (frames.length < 2) return null;
  const keys = frames.map((f) => f.key);

  return (
    <div class="frames">
      <CheckDropdown
        id="frames"
        label="Frames"
        listLabel="Frames to check"
        summary={frameChoice(frames, selected)}
        summaryWarning={selected?.length === 0}
        options={frames.map((frame) => ({
          value: frame.key,
          depth: frame.depth,
          title: frame.url,
          label: (
            <>
              {frame.depth === 0 ? `Top document: ${frame.label}` : frame.label}
              {frame.crossOrigin && <span class="frame-origin"> · other origin</span>}
            </>
          ),
        }))}
        selected={selected ?? keys}
        onChange={(next) => {
          // Every frame selected is the same as no restriction.
          onChange(next.length === keys.length ? null : next);
        }}
        actions={
          <button
            type="button"
            class="link-button"
            disabled={selected === null}
            onClick={() => {
              onChange(null);
            }}
          >
            Select all frames
          </button>
        }
      />
      <button
        type="button"
        class="icon-button"
        onClick={onRefresh}
        aria-label="Refresh frame list"
        title="Refresh frame list"
      >
        ↻
      </button>
    </div>
  );
}
