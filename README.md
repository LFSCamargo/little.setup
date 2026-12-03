<h1 align="center">little.setup</h1>

<p align="center">
  <strong>Set up a fresh Mac or Linux machine, then keep it up to date.</strong>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#commands">Commands</a> ·
  <a href="#runtime-versions">Runtime versions</a> ·
  <a href="#development">Development</a>
</p>

<p align="center">
  <img src="./docs/assets/little-setup-welcome.png" width="740" alt="The little.setup terminal welcome screen. Bender says 'Welcome to Little Setup, baby!' next to the setup menu." />
</p>

Pick the developer tools, desktop apps, and dotfiles you want from the terminal menu. Run **Doctor** to see what’s installed, preview an install with `--dry-run`, or update everything you already have.

## Quick start

You’ll need **Bun** to install dependencies, **Node.js** to run the CLI, and **Rust with Cargo** to build the engine.

```bash
git clone https://github.com/LFSCamargo/little.setup.git
cd little.setup
bun install
bun run setup
```

Use **↑** and **↓** to move, **Enter** to select, and **q** to quit. To install the `little` command into `~/.local/bin`, run `bun run install:local` from the checkout.

## Commands

The same catalog is available from scripts. Use `bun run little --` in the checkout or `little` after installing the launcher.

| Command                           | What it does                                      |
| --------------------------------- | ------------------------------------------------- |
| `little list`                     | List tools, apps, and dotfiles with their status. |
| `little check dotfiles`           | Check the terminal and dotfile setup.             |
| `little install gh bun --dry-run` | Preview installing GitHub CLI and managed Bun.    |
| `little install gh bun`           | Install those items if they’re missing.           |
| `little update developer-tools`   | Update installed items in the developer catalog.  |

The catalog is organized into three groups:

- **`developer-tools`** includes Homebrew, GitHub CLI, language managers, and developer utilities.
- **`apps`** includes desktop apps, with availability based on the operating system.
- **`dotfiles`** includes Zsh, the Gruvbox Starship prompt, Git config, and the Neovim setup.

## Runtime versions

The supplied Zsh config follows project version files on shell startup and after `cd`, including when you enter a nested directory.

| Runtime | Manager | Project version file                      |
| ------- | ------- | ----------------------------------------- |
| Rust    | rustup  | `rust-toolchain.toml` or `rust-toolchain` |
| Bun     | BunVM   | `.bun-version`                            |
| Node.js | nvm     | `.nvmrc`                                  |
| Go      | GVM     | `.go-version`                             |

Switch to another installed version for the current shell, then return to the project’s version when you’re done.

```zsh
runtime-use node 26.13.1
runtime-use node project
```

The same command accepts `rust`, `bun`, and `go`. Manual selections survive `cd` in the current shell without editing any project files.

## Development

The [Ink CLI](./apps/cli/README.md) renders the interface and spawns the [Rust engine](./packages/engine). The engine combines the developer-tools, apps, and dotfiles catalogs and streams progress back to the CLI as newline-delimited JSON.

Run `./scripts/pipeline.sh --all` for the [standalone validation pipeline](./docs/PIPELINE.md). Agent rules and skills live in [`.ai/`](./.ai). After changing them, run `bun run skills:sync` to refresh the agent-specific pointers and `bun run skills:check` to verify them.

Scaffolded with [little.bootstrapper](https://github.com/LFSCamargo/little.bootstrapper).
