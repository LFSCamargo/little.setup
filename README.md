<h1 align="center">little.setup</h1>

<p align="center">
  <strong>Set up a fresh Mac or Linux machine, then keep it up to date.</strong>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#terminal-setup">Terminal setup</a> ·
  <a href="#cli-tour">CLI tour</a> ·
  <a href="#commands">Commands</a> ·
  <a href="#runtime-versions">Runtime versions</a> ·
  <a href="#development">Development</a>
</p>

<p align="center">
  <img src="./docs/assets/little-setup-welcome.png" width="740" alt="The little.setup terminal welcome screen. Bender says 'Welcome to Little Setup, baby!' next to the setup menu." />
</p>

Pick the developer tools, desktop apps, and dotfiles you want from the terminal menu. Run **Doctor** to see what’s installed, preview an install with `--dry-run`, or update everything you already have.

## Install

Copy this command to install the latest compiled release for macOS or Linux on ARM64 or x86-64.

```sh
curl -fsSL https://github.com/LFSCamargo/little.setup/releases/latest/download/install.sh | bash
```

Run `~/.local/bin/little` to open the menu, or `little` if `~/.local/bin` is on your `PATH`.
The installer verifies the archive’s SHA-256 checksum. You can also download the script, compiled archives, and checksums from [GitHub Releases](https://github.com/LFSCamargo/little.setup/releases/latest).

## Quick start

To build from source, you’ll need **Bun** to install dependencies, **Node.js** to run the CLI, and **Rust with Cargo** to build the engine.

```bash
git clone https://github.com/LFSCamargo/little.setup.git
cd little.setup
bun install
bun run setup
```

Use **↑** and **↓** to move, **Enter** to select, and **q** to quit. To install the `little` command into `~/.local/bin`, run `bun run install:local` from the checkout.

## Terminal setup

With Homebrew available, install eza and link the project’s Zsh and Starship configs:

```bash
bun run little -- install dotfiles eza zshrc starship
exec zsh
```

The `terminal-tools` bundle also installs eza. In the linked Zsh config, `ls` uses eza when it’s available, with icons and directories first. Use `l` for `eza -la --icons --git`, `ll` for human-readable sizes, and `lt` for a two-level tree. `command ls` calls the system utility.

![Zsh session with the Gruvbox Starship prompt, Git status, and eza listings and tree view](./docs/assets/terminal-eza.png)

## CLI tour

The three catalogs show what’s installed, what’s missing, and what the current OS supports. In a catalog, press **Space** to toggle a selection, **Enter** to install, **u** to update, or **c** to check. Press **d** to preview an install or update. The examples below show the CLI on macOS.

<details>
<summary>Developer tools, desktop apps, and dotfiles</summary>

![Developer tools catalog with Go, Rust, Node, and Bun managers and installation status](./docs/assets/developer-tools.png)

![Desktop apps catalog showing installed, missing, and unsupported apps](./docs/assets/desktop-apps.png)

![Dotfiles catalog with eza, fonts, Zsh, Starship, Git, and Neovim](./docs/assets/dotfiles.png)

</details>

<details>
<summary>Install and update previews</summary>

![Completed dry-run installation of the Zsh config](./docs/assets/install-preview.png)

![Completed dry-run update of eza](./docs/assets/update-preview.png)

</details>

Choose **Doctor** from the home menu to check all supported items in one run. The results show which checks passed and which items need attention. **Update everything** runs updates for installed items.

<details>
<summary>Doctor report</summary>

![Doctor report showing the results of checking developer tools, desktop apps, and dotfiles](./docs/assets/doctor.png)

</details>

## Commands

The same catalog is available from scripts. Use `bun run little --` in the checkout or `little` after installing the launcher.

| Command                           | What it does                                      |
| --------------------------------- | ------------------------------------------------- |
| `little list`                     | List tools, apps, and dotfiles with their status. |
| `little check dotfiles`           | Check the terminal and dotfile setup.             |
| `little install eza`              | Install eza on its own through Homebrew.          |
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

![Zsh session switching Node versions and returning to the project pin](./docs/assets/terminal-runtimes.png)

## Development

The [Ink CLI](./apps/cli/README.md) renders the interface and spawns the [Rust engine](./packages/engine). The engine combines the developer-tools, apps, and dotfiles catalogs and streams progress back to the CLI as newline-delimited JSON.

Run `./scripts/pipeline.sh --all` for the [standalone validation pipeline](./docs/PIPELINE.md). Agent rules and skills live in [`.ai/`](./.ai). After changing them, run `bun run skills:sync` to refresh the agent-specific pointers and `bun run skills:check` to verify them.

Scaffolded with [little.bootstrapper](https://github.com/LFSCamargo/little.bootstrapper).
