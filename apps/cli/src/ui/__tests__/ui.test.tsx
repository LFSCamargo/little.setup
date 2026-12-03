import { describe, expect, it } from 'vitest';
import { barCells } from '../components/progress.js';
import { defaultSelection } from '../screens/group-screen.js';

describe('ui logic', () => {
  it('lays out the progress bar', () => {
    expect(barCells(0, 10)).toEqual({ full: 0, partial: '', empty: 10 });
    expect(barCells(1, 10)).toEqual({ full: 10, partial: '', empty: 0 });
    const half = barCells(0.55, 10);
    expect(half.full + (half.partial ? 1 : 0) + half.empty).toBe(10);
    expect(barCells(2, 4).full).toBe(4);
  });
  it('preselects missing items', () => {
    const mk = (id: string, supported: boolean, installed: boolean) => ({
      id,
      name: id,
      group: 'apps' as const,
      description: '',
      detail: null,
      supported,
      installed,
    });
    expect([
      ...defaultSelection([mk('a', true, false), mk('b', true, true), mk('c', false, false)]),
    ]).toEqual(['a']);
  });
});
