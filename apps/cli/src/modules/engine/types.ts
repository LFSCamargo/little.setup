export type Outcome = 'ok' | 'skipped' | 'failed' | 'unsupported';
export type Action = 'install' | 'update' | 'check';
export type Group = 'developer-tools' | 'apps' | 'dotfiles';

export interface ItemInfo {
  id: string;
  name: string;
  group: Group;
  description: string;
  supported: boolean;
  installed: boolean;
  detail: string | null;
}

export type EngineEvent =
  | { type: 'hello'; version: string; os: 'macos' | 'linux' | 'unknown'; arch: string }
  | { type: 'catalog'; items: ItemInfo[] }
  | { type: 'start'; action: Action; total: number; dry_run: boolean }
  | { type: 'item-start'; id: string; name: string; index: number }
  | { type: 'step'; id: string; label: string }
  | { type: 'log'; id: string; line: string }
  | { type: 'item-end'; id: string; outcome: Outcome; detail: string | null }
  | { type: 'done'; ok: boolean; succeeded: number; skipped: number; failed: string[] }
  | { type: 'error'; message: string };

export const GROUPS: { id: Group; title: string; icon: string; blurb: string }[] = [
  {
    id: 'developer-tools',
    title: 'Developer tools',
    icon: '',
    blurb: 'languages · package managers · AI CLIs',
  },
  { id: 'apps', title: 'Apps', icon: '', blurb: 'browsers · chat · games · productivity' },
  { id: 'dotfiles', title: 'Dotfiles', icon: '', blurb: 'zsh · starship · fonts · git · nvim' },
];
