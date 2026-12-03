import { Box, Text, useStdout } from 'ink';
import { useEffect, useState, type ReactNode } from 'react';
import { gruvbox } from '../../modules/theme/index.js';
import { BigTitle } from './big-title.js';
import { Mascot } from './mascot.js';

const PADDING = 2;
const ART_WIDTH = 16;
const GAP = 3;
const CONTENT_WIDTH = 56;

export function Welcome({ children, stacked = false }: { children: ReactNode; stacked?: boolean }) {
  const { stdout } = useStdout();
  const [columns, setColumns] = useState(stdout.columns);
  useEffect(() => {
    const resize = () => setColumns(stdout.columns);
    stdout.on('resize', resize);
    return () => {
      stdout.off('resize', resize);
    };
  }, [stdout]);

  const available = columns - PADDING * 2;
  const compact = !stacked && available < ART_WIDTH + GAP + CONTENT_WIDTH;

  return (
    <Box flexDirection={stacked || compact ? 'column' : 'row'} columnGap={GAP} paddingX={PADDING}>
      <Mascot compact={compact} />
      <Box flexDirection="column" width={Math.min(available, CONTENT_WIDTH)}>
        <BigTitle />
        <Text color={gruvbox.fg}>
          <Text color={gruvbox.yellow}>Bender </Text>
          Welcome to Little Setup, baby!
        </Text>
        {children}
      </Box>
    </Box>
  );
}
