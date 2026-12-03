import type { Action, Group } from '../modules/engine/index.js';

export type Command =
  | { kind: 'ui' }
  | { kind: 'help' }
  | { kind: 'list'; group?: Group }
  | { kind: 'run'; action: Action; ids: string[]; group?: Group; dryRun: boolean };

const GROUP_IDS = new Set(['developer-tools', 'apps', 'dotfiles']);

/** argv (without node + script) → command. Throws on bad input. */
export function parseArgs(argv: string[]): Command {
  const flags = new Set(argv.filter((a) => a.startsWith('-')));
  const rest = argv.filter((a) => !a.startsWith('-'));
  if (flags.has('--help') || flags.has('-h')) return { kind: 'help' };
  const [cmd, ...positional] = rest;
  if (!cmd) return { kind: 'ui' };
  const group = positional.find((p) => GROUP_IDS.has(p)) as Group | undefined;
  const ids = positional.filter((p) => !GROUP_IDS.has(p));
  if (cmd === 'list') return { kind: 'list', group };
  if (cmd === 'install' || cmd === 'update' || cmd === 'check') {
    return {
      kind: 'run',
      action: cmd,
      ids,
      group,
      dryRun: flags.has('--dry-run') || flags.has('-n'),
    };
  }
  throw new Error(`unknown command: ${cmd}`);
}

export const HELP = `little — bootstrap · maintain · update your machine

  little                         interactive UI
  little list [group]            show items and whether they're installed
  little check [group|ids…]      verify
  little install [group|ids…]    install missing items
  little update [group|ids…]     update installed items
  flags: --dry-run (-n), --help

  groups: developer-tools, apps, dotfiles`;
