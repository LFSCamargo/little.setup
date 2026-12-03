import type { EngineEvent, ItemInfo } from '../modules/engine/index.js';
import { ansi, ansiGradient, gruvbox, SPECTRUM } from '../modules/theme/index.js';

const ICON = {
  ok: ['✔', gruvbox.green],
  skipped: ['↷', gruvbox.gray],
  failed: ['✘', gruvbox.red],
  unsupported: ['⊘', gruvbox.bg3],
} as const;

export function formatItem(i: ItemInfo): string {
  const [g, c] = !i.supported
    ? ['⊘', gruvbox.bg3]
    : i.installed
      ? ['●', gruvbox.green]
      : ['○', gruvbox.orange];
  const detail = i.supported ? (i.detail ?? i.description) : 'not available on this OS';
  return `  ${ansi(c, g)} ${i.name.padEnd(26)} ${ansi(gruvbox.gray, detail)}`;
}

export function formatTitle(text: string): string {
  return ansiGradient(`── ${text} ──`, SPECTRUM, true);
}

/** One event → printable line, or null to print nothing. */
export function formatEvent(e: EngineEvent): string | null {
  switch (e.type) {
    case 'start':
      return formatTitle(`${e.action} · ${e.total} item(s)${e.dry_run ? ' · dry run' : ''}`);
    case 'item-start':
      return ansi(gruvbox.blue, '==> ', true) + e.name;
    case 'step':
      return ansi(gruvbox.gray, `    $ ${e.label}`);
    case 'log':
      return ansi(gruvbox.bg3, `    ${e.line}`);
    case 'item-end': {
      const [g, c] = ICON[e.outcome];
      return `  ${ansi(c, g)} ${e.id}${e.detail ? ansi(gruvbox.gray, ` (${e.detail})`) : ''}`;
    }
    case 'done':
      return e.ok
        ? ansiGradient(
            `✔ done · ${e.succeeded} ok · ${e.skipped} skipped`,
            [gruvbox.green, gruvbox.aqua],
            true,
          )
        : ansi(gruvbox.red, `✘ failed: ${e.failed.join(', ')}`, true);
    case 'error':
      return ansi(gruvbox.red, `✘ ${e.message}`);
    default:
      return null;
  }
}
