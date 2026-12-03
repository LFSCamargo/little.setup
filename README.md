# little.setup

> Simple CLI that will help me decide the tools, replace, install, update, this will basically bootstrap/maintain/update my mac setup with things i'll need

Bootstrapped with **little.bootstrapper**, a library and CLI for consistent project setup.

## Quickstart & External Pipeline

Run the standalone delivery pipeline outside the CLI:

```bash
./scripts/pipeline.sh --all
```

See [docs/PIPELINE.md](./docs/PIPELINE.md) for full pipeline stages, root-only linting, and workspace verification.

## Stack

- **Languages**: typescript
- **Package Manager**: bun
- **Root Linter**: oxlint (root only)
- **Root Formatter**: Prettier (enabled at root by default)
- **Frameworks**: vitest, ink
- **Separated UI Packages**: None
- **Architecture**: modular (module-based)
- **File Naming**: apps/cli: kebab-case
- **Test Coverage**: Enabled (80% threshold)
- **AI Agents**: opencode, antigravity, claude, codex, cursor

## Usage

```bash
bun install
bun run setup        # builds the Rust engine and the Ink CLI, then opens the UI
bun run little -- list
bun run little -- install developer-tools --dry-run
```

### Runtime versions

The developer-tools bootstrap installs rustup, BunVM, nvm, and GVM. The linked Zsh config reads
project versions on startup and when changing directories, including from nested directories.

| Runtime | Project file                              | Install another version            |
| ------- | ----------------------------------------- | ---------------------------------- |
| Rust    | `rust-toolchain.toml` or `rust-toolchain` | `rustup toolchain install nightly` |
| Bun     | `.bun-version`                            | `bunvm install 1.4.5`              |
| Node    | `.nvmrc`                                  | `nvm install 22`                   |
| Go      | `.go-version`                             | `gvm install go1.27.4 -B`          |

Use `runtime-use bun 1.4.5` to switch Bun in the current shell, and `runtime-use bun project`
to follow project pins again. The same commands accept `rust`, `node`, and `go`. Manual selections
survive `cd` for that shell session, and the commands leave the project files untouched.

## Agent skills and rules

`.ai/` is the only place skills and rules are written. `bun run skills:sync` creates a small pointer
file in each agent's own folder that only tells the agent to read the matching `.ai/` file. It
covers every agent listed in `bootstrap.config.json` (`stack.agents`):

| Agent       | Skills                              | Rules                                            |
| ----------- | ----------------------------------- | ------------------------------------------------ |
| Claude Code | `.claude/skills/`                   | `.claude/rules/<rule>.md`                        |
| Cursor      | `.cursor/skills/`                   | `.cursor/rules/<rule>.mdc` (`alwaysApply`)       |
| Antigravity | `.agents/skills/`                   | `.agents/rules/<rule>.md`                        |
| Codex       | `.codex/skills/`, `.agents/skills/` | `AGENTS.md`                                      |
| OpenCode    | `.opencode/skills/`                 | `AGENTS.md` + `opencode.json` → `.ai/rules/*.md` |

Don't edit the copies. Change `.ai/` and run `bun run skills:sync` again; it also removes copies
of deleted skills or rules, and it never overwrites a file you wrote by hand.
`bun run skills:check` (which the pipeline runs) fails if a copy is missing or out of date.

## Workspaces

The Ink app is only the UI. All checks, installs and updates run in a Rust Cargo workspace
(`Cargo.toml` at the root).

### Apps

- `apps/cli`: Ink + React UI and headless commands (see [apps/cli/README.md](./apps/cli/README.md))

### Packages (Rust crates)

- `packages/core` (`little-core`): the item/step/check model, OS detection, the step executor, and the NDJSON event protocol
- `packages/developer-tools` (`little-developer-tools`): brew, gh, git, rust, go, nvm/node/npm, yarn, pnpm, bun, React Native, docker, Claude Code, OpenCode, Antigravity, Codex, Cursor CLI, Grok Build, CLI extras
- `packages/user-apps` (`little-user-apps`): Homebrew casks on macOS, Flatpak on Linux, and DMGs from GitHub releases (Cra, Orbit)
- `packages/dotfiles` (`little-dotfiles`): terminal tools, Monocraft Nerd Font (via nvim.setup), zsh, starship, gitconfig and nvim.setup; config files live in `assets/`
- `packages/engine` (`little-engine`): the binary the UI runs (`hello`, `catalog`, `run <install|update|check>`)
