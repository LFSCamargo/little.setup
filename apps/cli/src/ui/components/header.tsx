import { Box, Text } from 'ink';
import { gruvbox } from '../../modules/theme/index.js';
import { GradientText } from './gradient-text.js';

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <Box flexDirection="column" marginBottom={1}>
      <Text>
        <Text color={gruvbox.orange}>{'▌ '}</Text>
        <GradientText text={title} bold />
      </Text>
      {subtitle ? <Text color={gruvbox.gray}>{subtitle}</Text> : null}
    </Box>
  );
}
