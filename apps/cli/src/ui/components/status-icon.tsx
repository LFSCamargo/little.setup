import { Text } from 'ink';
import type { Outcome } from '../../modules/engine/index.js';
import { gruvbox } from '../../modules/theme/index.js';
import { Spin } from './loader.js';

export type RowState = 'pending' | 'running' | Outcome;

const ICONS: Record<Exclude<RowState, 'running'>, { glyph: string; color: string }> = {
  pending: { glyph: '○', color: gruvbox.bg3 },
  ok: { glyph: '✔', color: gruvbox.green },
  skipped: { glyph: '↷', color: gruvbox.gray },
  failed: { glyph: '✘', color: gruvbox.red },
  unsupported: { glyph: '⊘', color: gruvbox.bg3 },
};

export function StatusIcon({ state }: { state: RowState }) {
  if (state === 'running') return <Spin frames={['◐', '◓', '◑', '◒']} speed={110} />;
  const icon = ICONS[state];
  return <Text color={icon.color}>{icon.glyph}</Text>;
}
