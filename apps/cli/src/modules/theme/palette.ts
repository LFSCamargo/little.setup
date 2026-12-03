/** Gruvbox dark, matching nvim.setup and the starship prompt. */
export const gruvbox = {
  bg0: '#282828',
  bg1: '#3c3836',
  bg2: '#504945',
  bg3: '#665c54',
  fg: '#ebdbb2',
  fg0: '#fbf1c7',
  gray: '#928374',
  red: '#fb4934',
  green: '#b8bb26',
  yellow: '#fabd2f',
  blue: '#83a598',
  purple: '#d3869b',
  aqua: '#8ec07c',
  orange: '#fe8019',
} as const;

export const WARM = [gruvbox.orange, gruvbox.yellow] as const;
export const SPECTRUM = [
  gruvbox.orange,
  gruvbox.yellow,
  gruvbox.green,
  gruvbox.aqua,
  gruvbox.blue,
  gruvbox.purple,
] as const;
export const SUCCESS = [gruvbox.green, gruvbox.aqua] as const;
export const DANGER = [gruvbox.red, gruvbox.orange] as const;
