import { Box, Text } from 'ink';
import { useState } from 'react';
import { GROUPS, type Group } from '../../modules/engine/index.js';
import { gruvbox } from '../../modules/theme/index.js';
import { KeyHints, Welcome } from '../components/index.js';
import { useLatestInput } from '../hooks/index.js';

export type HomeChoice =
  | { kind: 'group'; group: Group }
  | { kind: 'all'; action: 'check' | 'update' }
  | { kind: 'quit' };

const HOME_ENTRIES: { label: string; blurb: string; choice: HomeChoice }[] = [
  ...GROUPS.map((g) => ({
    label: g.title,
    blurb: g.blurb,
    choice: { kind: 'group', group: g.id } as HomeChoice,
  })),
  {
    label: 'Doctor',
    blurb: 'check everything at once',
    choice: { kind: 'all', action: 'check' },
  },
  {
    label: 'Update everything',
    blurb: 'upgrade all installed items',
    choice: { kind: 'all', action: 'update' },
  },
  { label: 'Quit', blurb: 'back to the shell', choice: { kind: 'quit' } },
];

export function Home({ info, onChoose }: { info: string; onChoose: (c: HomeChoice) => void }) {
  const [cursor, setCursor] = useState(0);
  useLatestInput((input, key) => {
    if (key.upArrow || input === 'k')
      setCursor((c) => (c + HOME_ENTRIES.length - 1) % HOME_ENTRIES.length);
    if (key.downArrow || input === 'j') setCursor((c) => (c + 1) % HOME_ENTRIES.length);
    if (key.return) onChoose(HOME_ENTRIES[cursor]!.choice);
    if (input === 'q') onChoose({ kind: 'quit' });
  });
  return (
    <Welcome>
      <Text color={gruvbox.gray}>{info}</Text>
      <Box
        marginTop={1}
        flexDirection="column"
        borderStyle="round"
        borderColor={gruvbox.bg2}
        paddingX={1}
      >
        {HOME_ENTRIES.map((e, i) => {
          const active = i === cursor;
          return (
            <Box key={e.label} gap={1}>
              <Text color={gruvbox.orange}>{active ? '▌' : ' '}</Text>
              <Box width={18} flexShrink={0}>
                <Text color={active ? gruvbox.yellow : gruvbox.fg} bold={active}>
                  {e.label}
                </Text>
              </Box>
              <Text color={gruvbox.gray} wrap="truncate">
                {e.blurb}
              </Text>
            </Box>
          );
        })}
      </Box>
      <KeyHints
        hints={[
          ['↑↓', 'move'],
          ['enter', 'select'],
          ['q', 'quit'],
        ]}
      />
    </Welcome>
  );
}
