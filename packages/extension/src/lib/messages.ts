import type { CheckConfig, CheckResult, NodeTarget, NvdaLanguage } from '@a11y-checker/core';
import type { EngineId } from './engines.js';
import type { PageFrame } from './frames.js';
import type { PageReading } from './read.js';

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
  | { type: 'frames'; tabId: number }
  | { type: 'read'; tabId: number; language: NvdaLanguage };

export type CheckResponse =
  { ok: true; result: CheckResult; frames: FrameCoverage } | { ok: false; error: string };

export type HighlightResponse = { ok: true; found: boolean } | { ok: false; error: string };

export type FramesResponse = { ok: true; frames: PageFrame[] } | { ok: false; error: string };

export type ReadResponse = { ok: true; reading: PageReading } | { ok: false; error: string };

const REQUEST_TYPES: readonly unknown[] = [
  'check',
  'highlight',
  'frames',
  'read',
] satisfies Request['type'][];

export function isRequest(value: unknown): value is Request {
  if (!value || typeof value !== 'object') return false;
  const { type, tabId } = value as Record<string, unknown>;
  return REQUEST_TYPES.includes(type) && typeof tabId === 'number';
}
