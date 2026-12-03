import { describe, expect, it } from 'vitest';
import { ansi, ansiGradient, colorAt, gradientColors, hexToRgb, mix, rgbToHex } from '../index.js';

describe('gradient', () => {
  it('round-trips hex', () => {
    expect(rgbToHex(hexToRgb('#fe8019'))).toBe('#fe8019');
    expect(hexToRgb('#fff')).toEqual([255, 255, 255]);
  });
  it('mixes colors', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  });
  it('loops through stops', () => {
    expect(colorAt(['#ff0000', '#0000ff'], 0)).toBe('#ff0000');
    expect(colorAt(['#ff0000', '#0000ff'], 1)).toBe('#ff0000');
    expect(colorAt(['#123456'], 0.7)).toBe('#123456');
  });
  it('builds n colors', () => {
    expect(gradientColors(5, ['#000000', '#ffffff'])).toHaveLength(5);
    expect(gradientColors(1, ['#000000', '#ffffff'])).toEqual(['#000000']);
  });
  it('emits truecolor ansi', () => {
    expect(ansi('#010203', 'x', true)).toBe('\x1b[1;38;2;1;2;3mx\x1b[0m');
    expect(ansiGradient('a b', ['#000000'])).toContain(' ');
  });
});
