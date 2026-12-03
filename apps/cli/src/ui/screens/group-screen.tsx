import { Box, Text } from 'ink';
import { useEffect, useMemo, useState } from 'react';
import {
  fetchCatalog,
  GROUPS,
  type Action,
  type Group,
  type ItemInfo,
} from '../../modules/engine/index.js';
import { gruvbox } from '../../modules/theme/index.js';
import { Header, KeyHints, Loader } from '../components/index.js';
import { useLatestInput } from '../hooks/index.js';

export interface RunRequest {
  action: Action;
  items: ItemInfo[];
  dryRun: boolean;
}

/** Items preselected on open: everything missing and supported. */
export function defaultSelection(items: ItemInfo[]): Set<string> {
  return new Set(items.filter((i) => i.supported && !i.installed).map((i) => i.id));
}

export function GroupScreen({
  group,
  onRun,
  onBack,
}: {
  group: Group;
  onRun: (r: RunRequest) => void;
  onBack: () => void;
}) {
  const meta = GROUPS.find((g) => g.id === group)!;
  const [items, setItems] = useState<ItemInfo[] | null>(null);
  const [error, setError] = useState<string>();
  const [cursor, setCursor] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dryRun, setDryRun] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchCatalog(group)
      .then((list) => {
        if (cancelled) return;
        setItems(list);
        setSelected(defaultSelection(list));
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [group]);

  const visible = useMemo(() => items ?? [], [items]);
  const counts = useMemo(
    () => ({
      installed: visible.filter((i) => i.installed).length,
      total: visible.filter((i) => i.supported).length,
    }),
    [visible],
  );

  const start = (action: Action) => {
    const chosen = visible.filter((i) => selected.has(i.id));
    if (chosen.length) onRun({ action, items: chosen, dryRun });
  };

  useLatestInput((input, key) => {
    if (key.escape || input === 'b') return onBack();
    if (!items || !visible.length) return;
    if (key.upArrow || input === 'k') setCursor((c) => (c + visible.length - 1) % visible.length);
    if (key.downArrow || input === 'j') setCursor((c) => (c + 1) % visible.length);
    if (input === ' ') {
      const item = visible[cursor];
      if (!item?.supported) return;
      setSelected((s) => {
        const n = new Set(s);
        if (n.has(item.id)) n.delete(item.id);
        else n.add(item.id);
        return n;
      });
    }
    if (input === 'a') setSelected(new Set(visible.filter((i) => i.supported).map((i) => i.id)));
    if (input === 'n') setSelected(new Set());
    if (input === 'm') setSelected(defaultSelection(visible));
    if (input === 'd') setDryRun((d) => !d);
    if (key.return || input === 'i') start('install');
    if (input === 'u') start('update');
    if (input === 'c') start('check');
  });

  return (
    <Box flexDirection="column" paddingX={2} paddingY={1}>
      <Header title={`${meta.icon}  ${meta.title}`} subtitle={meta.blurb} />
      {error ? <Text color={gruvbox.red}>✘ {error}</Text> : null}
      {!items && !error ? <Loader label="scanning your machine" /> : null}
      {items ? (
        <>
          <Text color={gruvbox.gray}>
            <Text color={gruvbox.green}>{counts.installed}</Text>/{counts.total} installed ·{' '}
            <Text color={gruvbox.yellow}>{selected.size}</Text> selected
            {dryRun ? <Text color={gruvbox.orange}> · DRY RUN</Text> : null}
          </Text>
          <Box
            flexDirection="column"
            marginTop={1}
            width={96}
            borderStyle="round"
            borderColor={gruvbox.bg2}
            paddingX={1}
          >
            {visible.map((item, i) => {
              const active = i === cursor;
              const on = selected.has(item.id);
              const status = !item.supported
                ? { g: '⊘', c: gruvbox.bg3 }
                : item.installed
                  ? { g: '●', c: gruvbox.green }
                  : { g: '○', c: gruvbox.orange };
              return (
                <Box key={item.id} gap={1}>
                  <Text color={gruvbox.orange}>{active ? '▌' : ' '}</Text>
                  <Text color={on ? gruvbox.yellow : gruvbox.bg3}>
                    {item.supported ? (on ? '◉' : '◯') : ' '}
                  </Text>
                  <Text color={status.c}>{status.g}</Text>
                  <Box width={26}>
                    <Text
                      color={item.supported ? (active ? gruvbox.fg0 : gruvbox.fg) : gruvbox.bg3}
                      bold={active}
                      wrap="truncate"
                    >
                      {item.name}
                    </Text>
                  </Box>
                  <Text color={active ? gruvbox.fg : gruvbox.gray} wrap="truncate">
                    {item.supported
                      ? (item.detail ?? item.description)
                      : 'not available on this OS'}
                  </Text>
                </Box>
              );
            })}
          </Box>
          <KeyHints
            hints={[
              ['space', 'toggle'],
              ['a/n/m', 'all/none/missing'],
              ['enter', 'install'],
              ['u', 'update'],
              ['c', 'check'],
              ['d', 'dry run'],
              ['esc', 'back'],
            ]}
          />
        </>
      ) : null}
    </Box>
  );
}
