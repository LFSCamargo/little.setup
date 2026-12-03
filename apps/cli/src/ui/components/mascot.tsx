import { Box, Text } from 'ink';
import { gruvbox } from '../../modules/theme/index.js';

const BENDER = [
  '      _',
  '     ( )',
  '      H',
  '      H',
  '     _H_',
  "  .-'-.-'-.",
  ' /         \\',
  '|           |',
  "|   .-------'._",
  "|  / /  '.' '. \\",
  '|  \\ \\ @   @ / /',
  "|   '---------'",
  '|    _______|',
  "|  .'-+-+-+|",
  "|  '.-+-+-+|",
  '|    """""" |',
  "'-.__   __.-'",
  '     """',
];

export function Mascot({ compact = false }: { compact?: boolean }) {
  const rows = compact ? BENDER.slice(8, 12) : BENDER;
  return (
    <Box flexShrink={0} flexDirection="column">
      {rows.map((row, i) => {
        const parts = row.split('@');
        return (
          <Text key={i} color={gruvbox.gray}>
            {parts[0]}
            {parts.slice(1).map((part, j) => (
              <Text key={j}>
                <Text color={gruvbox.yellow}>@</Text>
                {part}
              </Text>
            ))}
          </Text>
        );
      })}
    </Box>
  );
}
