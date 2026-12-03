import { describe, expect, it } from 'vitest';
import { initialRun, LOG_LIMIT, reduceRun } from '../index.js';

describe('reduceRun', () => {
  it('tracks a full run', () => {
    let s = initialRun([
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' },
    ]);
    s = reduceRun(s, { type: 'start', action: 'install', total: 2, dry_run: true });
    expect(s.dryRun).toBe(true);
    s = reduceRun(s, { type: 'item-start', id: 'a', name: 'A', index: 0 });
    expect(s.rows[0]!.state).toBe('running');
    s = reduceRun(s, { type: 'step', id: 'a', label: 'brew install a' });
    expect(s.rows[0]!.step).toBe('brew install a');
    for (let i = 0; i < 10; i++) s = reduceRun(s, { type: 'log', id: 'a', line: String(i) });
    expect(s.logs).toHaveLength(LOG_LIMIT);
    s = reduceRun(s, { type: 'item-end', id: 'a', outcome: 'ok', detail: 'v1' });
    expect(s.rows[0]).toMatchObject({ state: 'ok', detail: 'v1' });
    expect(s.finished).toBe(1);
    s = reduceRun(s, { type: 'done', ok: false, succeeded: 1, skipped: 0, failed: ['b'] });
    expect(s.done?.failed).toEqual(['b']);
    s = reduceRun(s, { type: 'error', message: 'x' });
    expect(s.error).toBe('x');
    expect(reduceRun(s, { type: 'hello', version: '1', os: 'macos', arch: 'a' })).toBe(s);
  });
});
