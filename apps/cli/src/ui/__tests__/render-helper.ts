import { EventEmitter } from 'node:events';
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { render } from 'ink';
import type { ReactElement } from 'react';

const ANSI = new RegExp(String.fromCharCode(27) + '\\[[0-9;?]*[a-zA-Z]', 'g');

export function renderFrame(el: ReactElement, columns = 120) {
  const stdout = Object.assign(new EventEmitter(), {
    columns,
    rows: 60,
    last: '',
    write(s: string) {
      stdout.last = s;
      return true;
    },
  });
  const stdin = Object.assign(new EventEmitter(), {
    isTTY: true,
    setRawMode() {},
    setEncoding() {},
    ref() {},
    unref() {},
    resume() {},
    pause() {},
    queue: [] as string[],
    read() {
      return stdin.queue.shift() ?? null;
    },
  });
  const app = render(el, {
    stdout: stdout as never,
    stdin: stdin as never,
    debug: true,
    patchConsole: false,
    exitOnCtrlC: false,
  });
  return {
    frame: () => stdout.last.replace(ANSI, ''),
    press: async (data: string) => {
      stdin.queue.push(data);
      stdin.emit('readable');
      stdin.emit('data', data);
      await sleep(30);
    },
    unmount: () => app.unmount(),
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function until(check: () => boolean, ms = 8000) {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > ms) throw new Error('timed out');
    await sleep(20);
  }
}

export function fakeEngine(body: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'little-ui-'));
  const bin = join(dir, 'engine');
  writeFileSync(bin, '#!/bin/sh\n' + body + '\n');
  chmodSync(bin, 0o755);
  return bin;
}

export const CATALOG = JSON.stringify({
  type: 'catalog',
  items: [
    {
      id: 'gh',
      name: 'GitHub CLI',
      group: 'developer-tools',
      description: 'gh',
      supported: true,
      installed: true,
      detail: 'gh 2.0',
    },
    {
      id: 'bun',
      name: 'Bun',
      group: 'developer-tools',
      description: 'runtime',
      supported: true,
      installed: false,
      detail: null,
    },
    {
      id: 'zen',
      name: 'Zen',
      group: 'apps',
      description: 'browser',
      supported: false,
      installed: false,
      detail: null,
    },
  ],
});
