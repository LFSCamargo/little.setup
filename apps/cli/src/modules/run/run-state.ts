import type { EngineEvent, Outcome } from '../engine/index.js';

interface RunRow {
  id: string;
  name: string;
  state: 'pending' | 'running' | Outcome;
  detail?: string;
  step?: string;
}

export interface RunState {
  rows: RunRow[];
  logs: string[];
  finished: number;
  done?: { ok: boolean; succeeded: number; skipped: number; failed: string[] };
  error?: string;
  dryRun: boolean;
}

export const LOG_LIMIT = 6;

export function initialRun(items: { id: string; name: string }[]): RunState {
  return {
    rows: items.map((i) => ({ id: i.id, name: i.name, state: 'pending' })),
    logs: [],
    finished: 0,
    dryRun: false,
  };
}

/** Pure reducer: folds engine events into UI state. */
export function reduceRun(s: RunState, e: EngineEvent): RunState {
  const patch = (id: string, p: Partial<RunRow>) =>
    s.rows.map((r) => (r.id === id ? { ...r, ...p } : r));
  switch (e.type) {
    case 'start':
      return { ...s, dryRun: e.dry_run };
    case 'item-start':
      return { ...s, rows: patch(e.id, { state: 'running' }), logs: [] };
    case 'step':
      return {
        ...s,
        rows: patch(e.id, { step: e.label }),
        logs: [...s.logs, `$ ${e.label}`].slice(-LOG_LIMIT),
      };
    case 'log':
      return { ...s, logs: [...s.logs, e.line].slice(-LOG_LIMIT) };
    case 'item-end':
      return {
        ...s,
        rows: patch(e.id, { state: e.outcome, detail: e.detail ?? undefined, step: undefined }),
        finished: s.finished + 1,
      };
    case 'done':
      return {
        ...s,
        done: { ok: e.ok, succeeded: e.succeeded, skipped: e.skipped, failed: e.failed },
      };
    case 'error':
      return { ...s, error: e.message };
    default:
      return s;
  }
}
