import { Text } from 'ink';
import { gradientColors, gruvbox, WARM } from '../../modules/theme/index.js';
import { useTick } from '../hooks/index.js';

const PARTIALS = [' ', '▏', '▎', '▍', '▌', '▋', '▊', '▉'];

/** Pure bar layout: full cells, partial glyph, empty cells. */
export function barCells(
  ratio: number,
  width: number,
): { full: number; partial: string; empty: number } {
  const r = Math.min(1, Math.max(0, ratio));
  const exact = r * width;
  const full = Math.floor(exact);
  const partialIdx = Math.floor((exact - full) * PARTIALS.length);
  const partial = full < width && partialIdx > 0 ? PARTIALS[partialIdx]! : '';
  return { full, partial, empty: width - full - (partial ? 1 : 0) };
}

export function Progress({
  value,
  total,
  width = 36,
}: {
  value: number;
  total: number;
  width?: number;
}) {
  const tick = useTick(70);
  const ratio = total === 0 ? 1 : value / total;
  const { full, partial, empty } = barCells(ratio, width);
  const colors = gradientColors(width, WARM, tick * 0.015, 0.7);
  return (
    <Text>
      {Array.from({ length: full }, (_, i) => (
        <Text key={i} color={colors[i]}>
          █
        </Text>
      ))}
      <Text color={colors[full]}>{partial}</Text>
      <Text color={gruvbox.bg1}>{'░'.repeat(empty)}</Text>
      <Text color={gruvbox.fg}> {Math.round(ratio * 100)}%</Text>
      <Text color={gruvbox.gray}>
        {' '}
        · {value}/{total}
      </Text>
    </Text>
  );
}
