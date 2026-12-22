import type { CheckResult, NodeTarget } from '@a11y-checker/core';
import { useEffect, useState } from 'preact/hooks';
import { browser } from 'wxt/browser';
import { buildReport, type ReportFormat } from '../../lib/export.js';
import type { PageFrame } from '../../lib/frames.js';
import type {
  CheckResponse,
  FrameCoverage,
  FramesResponse,
  HighlightResponse,
  ReadResponse,
  Request,
} from '../../lib/messages.js';
import {
  DEFAULT_SETTINGS,
  sanitizeSettings,
  toCheckConfig,
  type Settings,
} from '../../lib/settings.js';
import { FramePicker } from './components/FramePicker.js';
import { ReaderToolbar } from './components/ReaderToolbar.js';
import { Reading } from './components/Reading.js';
import { Results } from './components/Results.js';
import { Toolbar } from './components/Toolbar.js';
import type { PanelHost } from './host.js';
import { useReader } from './useReader.js';

type State =
  | { status: 'idle' }
  | { status: 'running' }
  | {
      status: 'done';
      result: CheckResult;
      frames: FrameCoverage;
      stale: boolean;
      /** Number of frames the results were limited to, or `null` for every frame. */
      selectedFrames: number | null;
    }
  | { status: 'error'; error: string };

type View = 'issues' | 'reader';

const VIEWS: readonly { value: View; label: string }[] = [
  { value: 'issues', label: 'Issues' },
  { value: 'reader', label: 'Screen reader' },
];

const SETTINGS_KEY = 'settings';

const send = <T,>(request: Request) => browser.runtime.sendMessage<Request, T>(request);

const formatDuration = (ms: number) =>
  ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;

function statusMessage(state: State): string {
  switch (state.status) {
    case 'idle':
      return 'Run a check to find accessibility issues on this page.';
    case 'running':
      return 'Checking the page…';
    case 'error':
      return `The check failed: ${state.error}`;
    case 'done': {
      const { violation, incomplete } = state.result.summary.outcomes;
      const parts = [`${violation} ${violation === 1 ? 'violation' : 'violations'}`];
      if (state.result.config.outcomes.includes('incomplete')) {
        parts.push(`${incomplete} to review`);
      }
      const scope =
        state.selectedFrames === null
          ? ''
          : ` in ${state.selectedFrames} selected ${state.selectedFrames === 1 ? 'frame' : 'frames'}`;
      return `Check complete: ${parts.join(', ')}${scope}.`;
    }
  }
}

export function App({ host }: { host: PanelHost }) {
  const [settings, setSettings] = useState<Settings>({ ...DEFAULT_SETTINGS });
  // The controls stay hidden until the stored settings load. Otherwise a change made in
  // the meantime would be overwritten by the stored values when they arrive.
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [state, setState] = useState<State>({ status: 'idle' });
  // Frames of the inspected page, and the selected ones (`null`: every frame).
  const [frames, setFrames] = useState<PageFrame[]>([]);
  const [selectedFrames, setSelectedFrames] = useState<string[] | null>(null);
  const [view, setView] = useState<View>('issues');

  const highlight = async (target: NodeTarget | null) => {
    if (host.tabId === null) return false;
    const response = await send<HighlightResponse>({
      type: 'highlight',
      tabId: host.tabId,
      target,
    });
    return response.ok && response.found;
  };

  const reader = useReader({
    tabId: host.tabId,
    settings,
    send: (request) => send<ReadResponse>(request),
    highlight,
  });

  const loadFrames = async () => {
    if (host.tabId === null) return;
    try {
      const response = await send<FramesResponse>({ type: 'frames', tabId: host.tabId });
      const list = response.ok ? response.frames : [];
      setFrames(list);
      // Keep the selected frames that are still there.
      setSelectedFrames((current) =>
        current === null ? null : current.filter((key) => list.some((f) => f.key === key)),
      );
    } catch {
      setFrames([]);
    }
  };

  useEffect(() => {
    void loadFrames();
  }, [host]);

  useEffect(() => {
    browser.storage.local
      .get(SETTINGS_KEY)
      .then((stored) => {
        setSettings(sanitizeSettings(stored[SETTINGS_KEY]));
      })
      .catch(() => undefined)
      .finally(() => {
        setSettingsLoaded(true);
      });
    host.onNavigated(() => {
      setState((current) => (current.status === 'done' ? { ...current, stale: true } : current));
      reader.markStale();
      // A new page has other frames: go back to every frame.
      setSelectedFrames(null);
      setFrames([]);
      // The new document may still be loading its frames.
      setTimeout(() => void loadFrames(), 1000);
    });
  }, [host]);

  const updateSettings = (next: Settings) => {
    setSettings(next);
    void browser.storage.local.set({ [SETTINGS_KEY]: next }).catch(() => undefined);
  };

  const run = async () => {
    if (host.tabId === null) return;
    setState({ status: 'running' });
    try {
      const response = await send<CheckResponse>({
        type: 'check',
        tabId: host.tabId,
        config: toCheckConfig(settings),
        engines: settings.engines,
        frames: selectedFrames,
      });
      setState(
        response.ok
          ? {
              status: 'done',
              result: response.result,
              frames: response.frames,
              stale: false,
              selectedFrames: selectedFrames === null ? null : selectedFrames.length,
            }
          : { status: 'error', error: response.error },
      );
    } catch (error) {
      setState({ status: 'error', error: error instanceof Error ? error.message : String(error) });
    }
  };

  const download = (format: ReportFormat) => {
    if (state.status !== 'done') return;
    const file = buildReport(state.result, format);
    const url = URL.createObjectURL(new Blob([file.content], { type: file.mimeType }));
    const link = document.createElement('a');
    link.href = url;
    link.download = file.filename;
    link.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  };

  if (host.tabId === null) {
    return (
      <main class="empty">
        <h1>a11y-checker</h1>
        <p>Open this panel from the browser's DevTools to check a page.</p>
      </main>
    );
  }

  if (!settingsLoaded) return null;

  const done = state.status === 'done' ? state : null;
  const unchecked = done ? done.frames.total - done.frames.checked : 0;

  return (
    <>
      <header>
        <h1 class="visually-hidden">a11y-checker</h1>
        <div class="views" role="group" aria-label="View">
          {VIEWS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              class="view"
              aria-pressed={view === value}
              onClick={() => {
                reader.stop();
                setView(value);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {view === 'reader' ? (
          <ReaderToolbar reader={reader} settings={settings} onSettingsChange={updateSettings} />
        ) : (
          <Toolbar
            settings={settings}
            onSettingsChange={updateSettings}
            running={state.status === 'running'}
            canRun={selectedFrames === null || selectedFrames.length > 0}
            onRun={() => void run()}
            canExport={done !== null}
            onExport={download}
            frameSummary={
              frames.length < 2
                ? null
                : selectedFrames === null
                  ? 'all frames'
                  : selectedFrames.length === 0
                    ? 'no frame selected'
                    : `${selectedFrames.length} of ${frames.length} frames`
            }
          >
            <FramePicker
              frames={frames}
              selected={selectedFrames}
              onChange={setSelectedFrames}
              onRefresh={() => void loadFrames()}
            />
          </Toolbar>
        )}
      </header>
      <main>
        {view === 'reader' ? (
          <Reading
            reader={reader}
            canInspect={host.canInspect}
            onHighlight={highlight}
            onInspect={(target) => host.inspect(target)}
          />
        ) : (
          <>
            <p role="status" class={`status status-${state.status}`}>
              {statusMessage(state)}
              {done && <span class="duration"> {formatDuration(done.result.duration)}</span>}
            </p>
            {done?.stale && (
              <p class="notice">The page has changed since this check. Run it again to update.</p>
            )}
            {unchecked > 0 && (
              <p class="notice">
                {unchecked} {unchecked === 1 ? 'frame' : 'frames'} could not be checked (for
                example, sandboxed frames or pages the extension cannot access).
              </p>
            )}
            {done && done.result.errors.length > 0 && (
              <ul class="notice">
                {done.result.errors.map((error) => (
                  <li key={error.engine}>
                    Engine {error.engine} failed: {error.message}
                  </li>
                ))}
              </ul>
            )}
            {done && (
              <Results
                result={done.result}
                groupBy={settings.groupBy}
                canInspect={host.canInspect}
                onHighlight={highlight}
                onInspect={(target) => host.inspect(target)}
              />
            )}
          </>
        )}
      </main>
    </>
  );
}
