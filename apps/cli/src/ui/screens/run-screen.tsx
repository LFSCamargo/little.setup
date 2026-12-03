import { Box, Text } from 'ink';
import { useEffect, useReducer, useRef } from 'react';
import { callEngine, runArgs, type Action } from '../../modules/engine/index.js';
import { initialRun, reduceRun } from '../../modules/run/index.js';
import { DANGER, gruvbox, SUCCESS } from '../../modules/theme/index.js';
import {
  GradientText,
  Header,
  KeyHints,
  Mascot,
  Progress,
  StatusIcon,
} from '../components/index.js';
import { useLatestInput, useTypewriter } from '../hooks/index.js';

interface Props {
  action: Action;
  items: { id: string; name: string }[];
  dryRun: boolean;
  onExit: () => void;
}

const VERB: Record<Action, string> = {
  install: 'Installing',
  update: 'Updating',
  check: 'Checking',
};

export function RunScreen({ action, items, dryRun, onExit }: Props) {
  const [state, dispatch] = useReducer(reduceRun, items, initialRun);
  const request = useRef({ action, ids: items.map((i) => i.id), dryRun });

  useEffect(() => {
    const { action: a, ids, dryRun: dry } = request.current;
    const call = callEngine(runArgs(a, ids, { dryRun: dry }), dispatch);
    call.done.catch((e: Error) => dispatch({ type: 'error', message: e.message }));
    return () => call.cancel();
  }, []);

  const finished = Boolean(state.done || state.error);
  useLatestInput((input, key) => {
    if (finished && (key.return || key.escape || input === 'q')) onExit();
  });

  const running = state.rows.find((r) => r.state === 'running');
  const ok = Boolean(state.done?.ok && !state.error);
  const say = !finished
    ? `${VERB[action]} ${running?.name ?? '…'}`
    : ok
      ? 'Shiny. We’re done here.'
      : `Uh-oh. ${state.done?.failed.length ?? 1} thing(s) need a look.`;
  const line = useTypewriter(say);

  return (
    <Box flexDirection="column" paddingX={2} paddingY={1}>
      <Header
        title={`${VERB[action]} ${items.length} item${items.length === 1 ? '' : 's'}`}
        subtitle={dryRun ? 'dry run — nothing will change' : undefined}
      />
      <Box alignItems="center" gap={2}>
        <Mascot compact />
        <Text color={gruvbox.fg}>{line}</Text>
      </Box>
      <Box marginY={1}>
        <Progress value={state.finished} total={items.length} />
      </Box>
      <Box flexDirection="column">
        {state.rows.map((row) => (
          <Box key={row.id} gap={1}>
            <StatusIcon state={row.state} />
            <Box width={26}>
              <Text
                color={
                  row.state === 'running'
                    ? gruvbox.fg0
                    : row.state === 'pending'
                      ? gruvbox.gray
                      : gruvbox.fg
                }
                bold={row.state === 'running'}
                wrap="truncate"
              >
                {row.name}
              </Text>
            </Box>
            <Text color={row.state === 'failed' ? gruvbox.red : gruvbox.gray} wrap="truncate">
              {row.state === 'running' ? (row.step ?? '') : (row.detail ?? '')}
            </Text>
          </Box>
        ))}
      </Box>
      {!finished && state.logs.length ? (
        <Box
          marginTop={1}
          flexDirection="column"
          borderStyle="round"
          borderColor={gruvbox.bg1}
          paddingX={1}
        >
          {state.logs.map((l, i) => (
            <Text key={i} color={l.startsWith('$ ') ? gruvbox.aqua : gruvbox.bg3} wrap="truncate">
              {l}
            </Text>
          ))}
        </Box>
      ) : null}
      {state.error ? <Text color={gruvbox.red}>✘ {state.error}</Text> : null}
      {state.done ? (
        <Box marginTop={1} gap={2}>
          <GradientText
            text={state.done.ok ? '✔ complete' : '✘ finished with errors'}
            stops={state.done.ok ? SUCCESS : DANGER}
            bold
            speed={60}
          />
          <Text color={gruvbox.green}>{state.done.succeeded} ok</Text>
          <Text color={gruvbox.gray}>{state.done.skipped} skipped</Text>
          <Text color={gruvbox.red}>{state.done.failed.length} failed</Text>
        </Box>
      ) : null}
      <KeyHints hints={finished ? [['enter', 'back']] : [['ctrl+c', 'abort']]} />
    </Box>
  );
}
