import { formatTarget, type NodeTarget } from '@a11y-checker/core';
import { useEffect, useRef, useState } from 'preact/hooks';
import { READING_FILTERS, type ReadingFilter, type ReadingLine } from '../../../lib/read.js';
import { NO_SOUND } from '../../../lib/speech.js';
import type { Reader } from '../useReader.js';
import { Select } from './Select.js';

interface ReadingProps {
  reader: Reader;
  canInspect: boolean;
  onHighlight: (target: NodeTarget) => Promise<boolean>;
  onInspect: (target: NodeTarget) => Promise<boolean>;
}

/** Lines rendered at first, and with each "Show more". */
const PAGE_SIZE = 500;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function statusMessage({ state }: Reader): string {
  switch (state.status) {
    case 'idle':
      return 'Read the page to see, line by line, what the NVDA screen reader says.';
    case 'reading':
      return 'Reading the page…';
    case 'error':
      return `The page could not be read: ${state.error}`;
    case 'done': {
      const unnamed = state.reading.lines.filter((line) => line.missingName).length;
      return `Page read: ${plural(state.reading.total, 'line', 'lines')}, ${plural(unnamed, 'element', 'elements')} without a name.`;
    }
  }
}

/** The Screen reader view: what NVDA says when it reads the page, one line at a time. */
export function Reading(props: ReadingProps) {
  const { reader } = props;
  const { state, lines, playback } = reader;
  const [limit, setLimit] = useState(PAGE_SIZE);
  const reading = state.status === 'done' ? state.reading : null;

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [reading, reader.filter]);

  const unread = reading?.lines.filter((line) => line.unread).length ?? 0;
  // The line being read is always there, also when the voice goes past the limit.
  const visible = lines.slice(0, Math.max(limit, (playback.index ?? 0) + 1));

  return (
    <>
      <p role="status" class={`status status-${state.status}`}>
        {statusMessage(reader)}
      </p>
      {state.status === 'done' && state.stale && (
        <p class="notice">The page has changed since it was read. Read it again to update.</p>
      )}
      {unread > 0 && (
        <p class="notice">
          {plural(unread, 'frame', 'frames')} could not be read, because{' '}
          {unread === 1 ? 'it comes' : 'they come'} from another origin.
        </p>
      )}
      {reading && reading.total > reading.lines.length && (
        <p class="notice">
          This page is very long: only its first {reading.lines.length} lines are here.
        </p>
      )}
      {reading && reader.voices.length === 0 && (
        <p class="notice">
          This computer has no voice for NVDA's language, so the page cannot be read aloud. Add one
          in the speech settings of the system. Voices that send the text to a server are not used.
        </p>
      )}
      {playback.error && (
        <p class="notice" role="alert">
          {playback.error === NO_SOUND
            ? 'The browser made no sound. Check that this computer has a sound output.'
            : `The voice stopped: ${playback.error}.`}
        </p>
      )}
      {reading && (
        <>
          <p class="filter">
            <label>
              Show
              <Select
                value={reader.filter}
                onChange={(e) => {
                  reader.setFilter(e.currentTarget.value as ReadingFilter);
                }}
              >
                {READING_FILTERS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </label>
          </p>
          <h2 class="visually-hidden">What NVDA says</h2>
          {lines.length === 0 ? (
            <p>None found.</p>
          ) : (
            <ol class="reading">
              {visible.map((line, index) => (
                <Line
                  key={index}
                  line={line}
                  current={index === playback.index}
                  onListen={
                    reader.voices.length > 0
                      ? () => {
                          reader.play(index);
                        }
                      : null
                  }
                  {...props}
                />
              ))}
            </ol>
          )}
          {visible.length < lines.length && (
            <button
              type="button"
              class="link-button"
              onClick={() => {
                setLimit(visible.length + PAGE_SIZE);
              }}
            >
              Show more lines ({lines.length - visible.length} left)
            </button>
          )}
        </>
      )}
    </>
  );
}

interface LineProps extends Omit<ReadingProps, 'reader'> {
  line: ReadingLine;
  /** The voice is at this line. */
  current: boolean;
  onListen: (() => void) | null;
}

function Line({ line, current, onListen, canInspect, onHighlight, onInspect }: LineProps) {
  const [notFound, setNotFound] = useState(false);
  const item = useRef<HTMLLIElement>(null);
  const name = line.speech || formatTarget(line.target);
  const act = (fn: (target: NodeTarget) => Promise<boolean>) => () => {
    void fn(line.target).then((found) => {
      setNotFound(!found);
    });
  };

  useEffect(() => {
    if (current) item.current?.scrollIntoView({ block: 'nearest' });
  }, [current]);

  return (
    <li ref={item} class="reading-line" aria-current={current ? 'true' : undefined}>
      <div class="node-actions">
        {onListen && (
          <button type="button" class="node-action" disabled={!line.speech} onClick={onListen}>
            Listen<span class="visually-hidden"> from {name}</span>
          </button>
        )}
        <button type="button" class="node-action" onClick={act(onHighlight)}>
          Highlight<span class="visually-hidden"> {name}</span>
        </button>
        {canInspect && (
          <button type="button" class="node-action" onClick={act(onInspect)}>
            Inspect<span class="visually-hidden"> {name}</span>
          </button>
        )}
      </div>
      <p class="reading-speech">
        {line.speech || (
          <span class="silent">
            (NVDA says nothing) <code>{formatTarget(line.target)}</code>
          </span>
        )}
        {line.missingName && <span class="no-name">No name</span>}
        {line.unread && <span class="no-name">Not read</span>}
      </p>
      {notFound && (
        <p role="status" class="not-found">
          Element not found. The page may have changed.
        </p>
      )}
    </li>
  );
}
