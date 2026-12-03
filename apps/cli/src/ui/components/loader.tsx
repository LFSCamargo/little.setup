import { Text } from 'ink';
import { colorAt, gruvbox, WARM } from '../../modules/theme/index.js';
import { useTick } from '../hooks/index.js';
import { GradientText } from './gradient-text.js';

const BRAILLE = ['⣾', '⣽', '⣻', '⢿', '⡿', '⣟', '⣯', '⣷'];

/** Color-cycling spinner. */
export function Spin({ frames = BRAILLE, speed = 80 }: { frames?: string[]; speed?: number }) {
  const tick = useTick(speed);
  return <Text color={colorAt(WARM, tick * 0.04)}>{frames[tick % frames.length]}</Text>;
}

/** Spinner + shimmering label + bouncing dots. */
export function Loader({ label }: { label: string }) {
  const tick = useTick(300);
  return (
    <Text>
      <Spin /> <GradientText text={label} speed={60} />
      <Text color={gruvbox.bg3}>{'.'.repeat(tick % 4).padEnd(3)}</Text>
    </Text>
  );
}
