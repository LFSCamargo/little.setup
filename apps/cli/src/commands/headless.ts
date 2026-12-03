import { callEngine, fetchCatalog, GROUPS, runArgs } from '../modules/engine/index.js';
import { HELP, type Command } from './args.js';
import { formatEvent, formatItem, formatTitle } from './format.js';

type Print = (line: string) => void;

/** Runs a non-interactive command; resolves the process exit code. */
export async function runHeadless(
  cmd: Exclude<Command, { kind: 'ui' }>,
  print: Print = console.log,
  bin?: string,
): Promise<number> {
  if (cmd.kind === 'help') {
    print(HELP);
    return 0;
  }
  if (cmd.kind === 'list') {
    const items = await fetchCatalog(cmd.group, bin);
    for (const g of GROUPS) {
      const inGroup = items.filter((i) => i.group === g.id);
      if (!inGroup.length) continue;
      print(formatTitle(g.title));
      inGroup.forEach((i) => print(formatItem(i)));
    }
    return 0;
  }
  const call = callEngine(
    runArgs(cmd.action, cmd.ids, { group: cmd.group, dryRun: cmd.dryRun }),
    (e) => {
      const line = formatEvent(e);
      if (line !== null) print(line);
    },
    bin,
  );
  return call.done;
}
