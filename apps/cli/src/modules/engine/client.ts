import { spawn } from 'node:child_process';
import { parseEvent, splitLines } from './protocol.js';
import { resolveEngine } from './resolve.js';
import type { Action, EngineEvent, Group, ItemInfo } from './types.js';

export interface EngineCall {
  /** resolves with the exit code */
  done: Promise<number>;
  cancel: () => void;
}

export function callEngine(
  args: string[],
  onEvent: (e: EngineEvent) => void,
  bin = resolveEngine(),
): EngineCall {
  const child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let buffer = '';
  let stderr = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk: string) => {
    const { lines, rest } = splitLines(buffer, chunk);
    buffer = rest;
    for (const line of lines) {
      const event = parseEvent(line);
      if (event) onEvent(event);
    }
  });
  child.stderr.on('data', (c: Buffer) => (stderr += c.toString()));
  const done = new Promise<number>((resolvePromise) => {
    child.on('error', (err) => {
      onEvent({
        type: 'error',
        message: `cannot start little-engine (${bin}): ${err.message}. Run: bun run build:engine`,
      });
      resolvePromise(127);
    });
    child.on('close', (code) => {
      const event = parseEvent(buffer);
      if (event) onEvent(event);
      if (code && code !== 127 && stderr.trim())
        onEvent({ type: 'error', message: stderr.trim().split('\n').pop()! });
      resolvePromise(code ?? 1);
    });
  });
  return { done, cancel: () => child.kill('SIGTERM') };
}

export function runArgs(
  action: Action,
  ids: string[],
  opts: { group?: Group; dryRun?: boolean } = {},
): string[] {
  return [
    'run',
    action,
    ...ids,
    ...(opts.group ? ['--group', opts.group] : []),
    ...(opts.dryRun ? ['--dry-run'] : []),
  ];
}

export async function fetchCatalog(group?: Group, bin?: string): Promise<ItemInfo[]> {
  let items: ItemInfo[] = [];
  let error: string | undefined;
  const call = callEngine(
    ['catalog', ...(group ? ['--group', group] : [])],
    (e) => {
      if (e.type === 'catalog') items = e.items;
      if (e.type === 'error') error = e.message;
    },
    bin,
  );
  await call.done;
  if (error) throw new Error(error);
  return items;
}

export type Hello = Extract<EngineEvent, { type: 'hello' }>;

export async function fetchHello(bin?: string): Promise<Hello | null> {
  let hello: Hello | null = null;
  await callEngine(
    ['hello'],
    (e) => {
      if (e.type === 'hello') hello = e;
    },
    bin,
  ).done;
  return hello;
}
