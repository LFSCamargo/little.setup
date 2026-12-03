import { describe, expect, it } from 'vitest';
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { formatEvent, formatItem, parseArgs, runHeadless } from '../index.js';

const ANSI = new RegExp(String.fromCharCode(27) + '\\[[0-9;]*m', 'g');
const strip = (s: string | null) => (s ?? '').replace(ANSI, '');

function fakeEngine(body: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'little-cmd-'));
  const bin = join(dir, 'engine');
  writeFileSync(bin, `#!/bin/sh\n${body}\n`);
  chmodSync(bin, 0o755);
  return bin;
}

describe('parseArgs', () => {
  it('parses commands', () => {
    expect(parseArgs([])).toEqual({ kind: 'ui' });
    expect(parseArgs(['--help'])).toEqual({ kind: 'help' });
    expect(parseArgs(['list', 'apps'])).toEqual({ kind: 'list', group: 'apps' });
    expect(parseArgs(['install', 'gh', 'bun', '-n'])).toEqual({
      kind: 'run',
      action: 'install',
      ids: ['gh', 'bun'],
      group: undefined,
      dryRun: true,
    });
    expect(parseArgs(['update', 'dotfiles'])).toMatchObject({ group: 'dotfiles', ids: [] });
    expect(() => parseArgs(['explode'])).toThrow('unknown command');
  });
});

describe('format', () => {
  it('formats items by state', () => {
    const base = { id: 'a', name: 'A', group: 'apps' as const, description: 'desc', detail: null };
    expect(strip(formatItem({ ...base, supported: true, installed: true }))).toContain('● A');
    expect(strip(formatItem({ ...base, supported: true, installed: false }))).toContain('○ A');
    expect(strip(formatItem({ ...base, supported: false, installed: false }))).toContain(
      'not available',
    );
  });
  it('formats events', () => {
    expect(
      strip(formatEvent({ type: 'start', action: 'install', total: 1, dry_run: true })),
    ).toContain('dry run');
    expect(strip(formatEvent({ type: 'item-start', id: 'a', name: 'A', index: 0 }))).toContain('A');
    expect(strip(formatEvent({ type: 'step', id: 'a', label: 'x' }))).toContain('$ x');
    expect(strip(formatEvent({ type: 'log', id: 'a', line: 'l' }))).toContain('l');
    expect(
      strip(formatEvent({ type: 'item-end', id: 'a', outcome: 'failed', detail: 'd' })),
    ).toContain('✘ a (d)');
    expect(strip(formatEvent({ type: 'item-end', id: 'a', outcome: 'ok', detail: null }))).toBe(
      '  ✔ a',
    );
    expect(
      strip(formatEvent({ type: 'done', ok: true, succeeded: 1, skipped: 0, failed: [] })),
    ).toContain('done');
    expect(
      strip(formatEvent({ type: 'done', ok: false, succeeded: 0, skipped: 0, failed: ['x'] })),
    ).toContain('failed: x');
    expect(strip(formatEvent({ type: 'error', message: 'm' }))).toContain('m');
    expect(formatEvent({ type: 'catalog', items: [] })).toBeNull();
  });
});

describe('runHeadless', () => {
  it('prints help', async () => {
    const out: string[] = [];
    expect(await runHeadless({ kind: 'help' }, (l) => out.push(l))).toBe(0);
    expect(out[0]).toContain('little');
  });
  it('lists the catalog grouped', async () => {
    const bin = fakeEngine(
      `echo '{"type":"catalog","items":[{"id":"gh","name":"GitHub CLI","group":"developer-tools","description":"d","supported":true,"installed":true,"detail":"v2"}]}'`,
    );
    const out: string[] = [];
    expect(await runHeadless({ kind: 'list' }, (l) => out.push(strip(l)), bin)).toBe(0);
    expect(out.join('\n')).toContain('GitHub CLI');
  });
  it('streams a run', async () => {
    const bin = fakeEngine(
      `echo '{"type":"done","ok":true,"succeeded":1,"skipped":0,"failed":[]}'`,
    );
    const out: string[] = [];
    expect(
      await runHeadless(
        { kind: 'run', action: 'check', ids: [], dryRun: false },
        (l) => out.push(strip(l)),
        bin,
      ),
    ).toBe(0);
    expect(out[0]).toContain('done');
  });
});
