#!/usr/bin/env node
import { render } from 'ink';
import { HELP, parseArgs, runHeadless, type Command } from './commands/index.js';
import { App } from './ui/app.js';

const ALT_ON = '\x1b[?1049h';
const ALT_OFF = '\x1b[?1049l';

let command: Command;
try {
  command = parseArgs(process.argv.slice(2));
} catch (e) {
  console.error((e as Error).message + '\n\n' + HELP);
  process.exit(2);
}

if (command.kind === 'ui' && !process.stdin.isTTY) {
  console.error(
    'Not a TTY: use a subcommand, e.g. `little list` or `little install --dry-run`.\n\n' + HELP,
  );
  process.exit(2);
}

if (command.kind === 'ui') {
  process.stdout.write(ALT_ON);
  const app = render(<App />, { exitOnCtrlC: true });
  try {
    await app.waitUntilExit();
  } finally {
    process.stdout.write(ALT_OFF);
  }
} else {
  process.exit(await runHeadless(command));
}
