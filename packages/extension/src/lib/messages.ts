import type { CheckConfig, CheckResult, NodeTarget } from '@a11y-checker/core';
import type { EngineId } from './engines.js';
import type { PageFrame } from './frames.js';

export interface FrameCoverage {
  /** Frames found in the page, including the top-level document. */
  total: number;
  /** Frames the engine was injected into and checked. */
  checked: number;
}

export type Request =
  | {
      type: 'check';
      tabId: number;
      config: CheckConfig;
      engines: EngineId[];
      /** Keys of the frames to report (see `PageFrame.key`). `null`: every frame. */
      frames: string[] | null;
    }
  | { type: 'highlight'; tabId: number; target: NodeTarget | null }
  | { type: 'frames'; tabId: number };

export type CheckResponse =
  { ok: true; result: CheckResult; frames: FrameCoverage } | { ok: false; error: string };

export type HighlightResponse = { ok: true; found: boolean } | { ok: false; error: string };

export type FramesResponse = { ok: true; frames: PageFrame[] } | { ok: false; error: string };

export function isRequest(value: unknown): value is Request {
  if (!value || typeof value !== 'object') return false;
  const { type, tabId } = value as Record<string, unknown>;
  return (
    (type === 'check' || type === 'highlight' || type === 'frames') && typeof tabId === 'number'
  );
}
