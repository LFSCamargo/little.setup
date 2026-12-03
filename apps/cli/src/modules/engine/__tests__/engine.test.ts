import { describe, expect, it } from 'vitest';
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  callEngine,
  fetchCatalog,
  fetchHello,
  parseEvent,
  resolveEngine,
  runArgs,
  splitLines,
} from '../index.js';

export function fakeEngine(body: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'little-engine-'));
  const bin = join(dir, 'engine');
  writeFileSync(bin, `#!/bin/sh\n${body}\n`);
  chmodSync(bin, 0o755);
  return bin;
}

describe('protocol', () => {
  it('parses known events only', () => {
    expect(parseEvent('{"type":"log","id":"x","line":"hi"}')).toEqual({
      type: 'log',
      id: 'x',
      line: 'hi',
    });
    expect(parseEvent('{"type":"nope"}')).toBeNull();
    expect(parseEvent('garbage')).toBeNull();
    expect(parseEvent('{bad json')).toBeNull();
  });
  it('splits streamed lines', () => {
    expect(splitLines('a', 'b\nc\nd')).toEqual({ lines: ['ab', 'c'], rest: 'd' });
  });
  it('builds run args', () => {
    expect(runArgs('install', ['gh'], { group: 'apps', dryRun: true })).toEqual([
      'run',
      'install',
      'gh',
      '--group',
      'apps',
      '--dry-run',
    ]);
    expect(runArgs('check', [])).toEqual(['run', 'check']);
  });
});

describe('resolveEngine', () => {
  it('prefers the env override', () => {
    expect(resolveEngine({ env: { LITTLE_ENGINE_BIN: '/x' } })).toBe('/x');
  });
  it('finds the cargo target above', () => {
    const seen = new Set(['/repo/Cargo.toml', '/repo/target/debug/little-engine']);
    expect(
      resolveEngine({ env: {}, from: '/repo/apps/cli/dist', exists: (p) => seen.has(p) }),
    ).toBe('/repo/target/debug/little-engine');
  });
  it('falls back to PATH', () => {
    expect(resolveEngine({ env: {}, from: '/a/b', exists: () => false })).toBe('little-engine');
  });
});

describe('client', () => {
  it('streams events from the engine', async () => {
    const bin = fakeEngine(`echo '{"type":"hello","version":"1","os":"macos","arch":"x"}'`);
    expect(await fetchHello(bin)).toMatchObject({ version: '1' });
  });
  it('returns catalog items and surfaces errors', async () => {
    const ok = fakeEngine(`printf '{"type":"catalog","items":[{"id":"a"}]}'`);
    expect(await fetchCatalog(undefined, ok)).toEqual([{ id: 'a' }]);
    const bad = fakeEngine(`echo '{"type":"error","message":"boom"}'; exit 1`);
    await expect(fetchCatalog('apps', bad)).rejects.toThrow('boom');
  });
  it('reports a missing binary', async () => {
    const events: string[] = [];
    const code = await callEngine(['hello'], (e) => events.push(e.type), '/nope/little-engine')
      .done;
    expect(code).toBe(127);
    expect(events).toEqual(['error']);
  });
  it('surfaces stderr on failure', async () => {
    const bin = fakeEngine('echo oops >&2; exit 3');
    const msgs: string[] = [];
    expect(await callEngine([], (e) => e.type === 'error' && msgs.push(e.message), bin).done).toBe(
      3,
    );
    expect(msgs).toEqual(['oops']);
  });
});
