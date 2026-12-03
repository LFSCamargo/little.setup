import { Box, Text } from 'ink';
import { gruvbox } from '../../modules/theme/index.js';
import { FONT } from '../../assets/index.js';

const WORDS = [
  { text: 'Little', color: gruvbox.orange },
  { text: 'Setup', color: gruvbox.yellow },
].map(({ text, color }) => {
  const glyphs = [...text.toLowerCase()].map((letter) => FONT[letter]!);
  const rows = [0, 1, 2].map((row) =>
    glyphs
      .map((glyph) => glyph[row])
      .join('')
      .trimEnd(),
  );
  return { text, color, rows };
});

export function BigTitle() {
  return (
    <Box flexWrap="wrap" columnGap={2}>
      {WORDS.map(({ text, color, rows }) => (
        <Box key={text} flexDirection="column" flexShrink={0}>
          {rows.map((row, i) => (
            <Text key={i} color={color}>
              {row}
            </Text>
          ))}
        </Box>
      ))}
    </Box>
  );
}
