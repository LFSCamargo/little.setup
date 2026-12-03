import { Box, Text } from 'ink';
import { gruvbox } from '../../modules/theme/index.js';

export function KeyHints({ hints }: { hints: [string, string][] }) {
  return (
    <Box marginTop={1} columnGap={2} flexWrap="wrap">
      {hints.map(([key, label]) => (
        <Text key={key}>
          <Text backgroundColor={gruvbox.bg1} color={gruvbox.yellow}>
            {' '}
            {key}{' '}
          </Text>
          <Text color={gruvbox.gray}> {label}</Text>
        </Text>
      ))}
    </Box>
  );
}
