import { Text } from 'ink';
import { useMemo } from 'react';
import { gradientColors, WARM } from '../../modules/theme/index.js';
import { useTick } from '../hooks/index.js';

interface Props {
  text: string;
  stops?: readonly string[];
  /** ms per shimmer frame; 0 = static */
  speed?: number;
  bold?: boolean;
  spread?: number;
}

export function GradientText({ text, stops = WARM, speed = 0, bold, spread = 0.9 }: Props) {
  const tick = useTick(speed);
  const chars = useMemo(() => [...text], [text]);
  const colors = useMemo(
    () => gradientColors(chars.length, stops, tick * 0.025, spread),
    [chars.length, stops, tick, spread],
  );
  return (
    <Text bold={bold}>
      {chars.map((c, i) => (
        <Text key={i} color={colors[i]}>
          {c}
        </Text>
      ))}
    </Text>
  );
}
