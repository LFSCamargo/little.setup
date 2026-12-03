import type { EngineEvent } from './types.js';

const TYPES = new Set([
  'hello',
  'catalog',
  'start',
  'item-start',
  'step',
  'log',
  'item-end',
  'done',
  'error',
]);

/** Parses one NDJSON line from little-engine; null for noise. */
export function parseEvent(line: string): EngineEvent | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    const value = JSON.parse(trimmed) as { type?: unknown };
    return typeof value.type === 'string' && TYPES.has(value.type) ? (value as EngineEvent) : null;
  } catch {
    return null;
  }
}

/** Splits a streamed chunk into complete lines, carrying the remainder. */
export function splitLines(buffer: string, chunk: string): { lines: string[]; rest: string } {
  const parts = (buffer + chunk).split('\n');
  const rest = parts.pop() ?? '';
  return { lines: parts, rest };
}
