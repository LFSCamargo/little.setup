# @little.setup/cli

The Ink + React front end of little.setup. Every install, update or check runs in the
Rust `little-engine` binary, and this app renders the events it streams back.

```
apps/cli (Ink UI)  ──spawn──▶  little-engine  ──▶  developer-tools · user-apps · dotfiles crates
            ◀── NDJSON events (start, item-start, step, log, item-end, done) ──
```

## Run

```bash
bun run build:engine        # cargo build --release -p little-engine
bun run build               # tsc
node dist/main.js           # interactive UI (needs a TTY)
node dist/main.js list apps
node dist/main.js install gh bun --dry-run
node dist/main.js update dotfiles
```

`LITTLE_ENGINE_BIN` overrides where the engine binary is found. By default the app looks in
`target/{release,debug}` of the Cargo workspace, then on `PATH`.

## Layout

- `src/modules/engine`: spawns the engine and parses its event protocol
- `src/modules/run`: a pure reducer that turns engine events into run state
- `src/modules/theme`: gruvbox palette and gradient helpers
- `src/ui/components`: the Sprocket mascot, gradient title, loaders, progress bar
- `src/ui/screens`: splash, home, group picker, live run
- `src/commands`: headless subcommands for scripts and non-TTY use

Some steps need sudo (for example `apt` on Linux). Run `sudo -v` first, because the engine
never prompts for a password.
