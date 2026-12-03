import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { App } from '../app.js';
import { GradientText, Loader } from '../components/index.js';
import { GroupScreen, Home, RunScreen, Splash } from '../screens/index.js';
import { CATALOG, fakeEngine, renderFrame, until } from './render-helper.js';

const DOWN = '\u{1b}[B';
const UP = '\u{1b}[A';
const ENTER = '\r';
const ESC = '\u{1b}';

const RUN = [
  '{"type":"start","action":"install","total":1,"dry_run":false}',
  '{"type":"item-start","id":"bun","name":"Bun","index":0}',
  '{"type":"step","id":"bun","label":"brew install bun"}',
  '{"type":"log","id":"bun","line":"pouring bun"}',
  '{"type":"item-end","id":"bun","outcome":"failed","detail":"boom"}',
  '{"type":"done","ok":false,"succeeded":0,"skipped":0,"failed":["bun"]}',
]
  .map((l) => `echo '${l}'`)
  .join('\n');

beforeAll(() => {
  process.env.LITTLE_ENGINE_BIN = fakeEngine(`case "$1" in
  hello) echo '{"type":"hello","version":"9.9.9","os":"macos","arch":"aarch64"}' ;;
  catalog) echo '${CATALOG}' ;;
  run) sleep 0.2
${RUN} ;;
esac`);
});

let cleanup: (() => void) | undefined;
afterEach(() => cleanup?.());

describe('components', () => {
  it('renders gradient text and loader', async () => {
    const r = renderFrame(
      <>
        <GradientText text="hello" speed={10} />
        <Loader label="loading" />
      </>,
    );
    cleanup = r.unmount;
    await until(() => r.frame().includes('loading'));
    await until(() => r.frame().includes('hello'));
  });
});

describe('Splash', () => {
  it('shows Bender above the block title and continues on a key', async () => {
    const onDone = vi.fn();
    const r = renderFrame(<Splash onDone={onDone} />);
    cleanup = r.unmount;
    await until(() => r.frame().includes('press any key'));
    const frame = r.frame();
    expect(frame).toContain('@   @');
    expect(frame).toContain("'-.__   __.-'");
    expect(frame.indexOf('█')).toBeGreaterThan(frame.indexOf("'-.__   __.-'"));
    expect(frame).toContain('Welcome to Little Setup, baby!');
    await r.press('x');
    await until(() => onDone.mock.calls.length > 0);
  });
});

describe('Home', () => {
  it('navigates and chooses', async () => {
    const onChoose = vi.fn();
    const r = renderFrame(<Home info="engine test" onChoose={onChoose} />, 80);
    cleanup = r.unmount;
    await until(() => r.frame().includes('Developer tools'));
    await until(() => r.frame().includes('engine test'));
    expect(r.frame()).toContain('▌ Developer tools');
    expect(r.frame().trimEnd().split('\n').length).toBeLessThanOrEqual(24);
    await r.press(DOWN);
    await r.press(UP);
    await r.press(UP);
    await r.press(ENTER);
    expect(onChoose).toHaveBeenLastCalledWith({ kind: 'quit' });
    await r.press('q');
    expect(onChoose).toHaveBeenCalledTimes(2);
  });
  it('keeps the welcome and menu labels visible in a narrow terminal', async () => {
    const r = renderFrame(<Home info="engine test" onChoose={vi.fn()} />, 40);
    cleanup = r.unmount;
    await until(() => r.frame().includes('Update everything'));
    expect(r.frame().replace(/\s+/g, ' ')).toContain('Welcome to Little Setup, baby!');
    expect(r.frame()).toContain('@   @');
    expect(r.frame().trimEnd().split('\n').length).toBeLessThanOrEqual(24);
  });
});

describe('GroupScreen', () => {
  it('loads the catalog, toggles and runs', async () => {
    const onRun = vi.fn();
    const onBack = vi.fn();
    const r = renderFrame(<GroupScreen group="developer-tools" onRun={onRun} onBack={onBack} />);
    cleanup = r.unmount;
    await until(() => r.frame().includes('GitHub CLI'));
    await until(() => r.frame().includes('1 selected'));
    await r.press('a');
    await until(() => r.frame().includes('2 selected'));
    await r.press('n');
    await until(() => r.frame().includes('0 selected'));
    await r.press(' ');
    await r.press(DOWN);
    await r.press(UP);
    await r.press('m');
    await r.press('d');
    await until(() => r.frame().includes('DRY RUN'));
    await r.press('u');
    expect(onRun).toHaveBeenLastCalledWith(
      expect.objectContaining({ action: 'update', dryRun: true }),
    );
    await r.press('c');
    await r.press(ENTER);
    expect(onRun).toHaveBeenLastCalledWith(expect.objectContaining({ action: 'install' }));
    await r.press(ESC);
    await until(() => onBack.mock.calls.length > 0);
  });
});

describe('RunScreen', () => {
  it('streams progress and reports failure', async () => {
    const onExit = vi.fn();
    const r = renderFrame(
      <RunScreen
        action="install"
        items={[{ id: 'bun', name: 'Bun' }]}
        dryRun={false}
        onExit={onExit}
      />,
    );
    cleanup = r.unmount;
    await until(() => r.frame().includes('Installing 1 item'));
    await until(() => r.frame().includes('finished with errors'));
    await until(() => r.frame().includes('boom'));
    await r.press(ENTER);
    await until(() => onExit.mock.calls.length > 0);
  });
});

describe('App', () => {
  it('goes from splash to home to a group and back', async () => {
    const r = renderFrame(<App />);
    cleanup = r.unmount;
    await r.press('x');
    await until(() => r.frame().includes('engine v9.9.9'));
    await r.press(ENTER);
    await until(() => r.frame().includes('GitHub CLI'));
    await r.press(ENTER);
    await until(() => r.frame().includes('Installing'));
    await until(() => r.frame().includes('finished with errors'));
    await r.press(ENTER);
    await until(() => r.frame().includes('selected'));
    await r.press(ESC);
    await until(() => r.frame().includes('Update everything'));
    await r.press(DOWN);
    await r.press(DOWN);
    await r.press(DOWN);
    await r.press(ENTER);
    await until(() => r.frame().includes('Checking'));
  }, 30_000);
});
