type Rgb = [number, number, number];

const ESC = '\x1b';

export function hexToRgb(hex: string): Rgb {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = Number.parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: Rgb): string {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}

export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex([0, 1, 2].map((i) => x[i]! + (y[i]! - x[i]!) * t) as Rgb);
}

/** Color at position t (0..1) of a looping gradient through `stops`. */
export function colorAt(stops: readonly string[], t: number): string {
  if (stops.length === 1) return stops[0]!;
  const loop = [...stops, stops[0]!];
  const pos = (((t % 1) + 1) % 1) * (loop.length - 1);
  const i = Math.floor(pos);
  return mix(loop[i]!, loop[i + 1]!, pos - i);
}

/** n colors spread across the gradient, shifted by `offset` (animate by increasing it). */
export function gradientColors(
  n: number,
  stops: readonly string[],
  offset = 0,
  spread = 1,
): string[] {
  return Array.from({ length: n }, (_, i) =>
    colorAt(stops, (n <= 1 ? 0 : (i / n) * spread) + offset),
  );
}

/** 24-bit ANSI foreground escape, for headless output. */
export function ansi(hex: string, text: string, bold = false): string {
  const [r, g, b] = hexToRgb(hex);
  return `${ESC}[${bold ? '1;' : ''}38;2;${r};${g};${b}m${text}${ESC}[0m`;
}

export function ansiGradient(text: string, stops: readonly string[], bold = false): string {
  const chars = [...text];
  const colors = gradientColors(chars.length, stops, 0, 0.8);
  return chars.map((c, i) => (c === ' ' ? c : ansi(colors[i]!, c, bold))).join('');
}
