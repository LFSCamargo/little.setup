//! Developer tools catalog: languages, package managers, AI CLIs.

use little_core::check::{bin, Check};
use little_core::step::{apt, brew, cask, cask_upgrade, note, sh, upgrade};
use little_core::{Item, PerOs};

pub const GROUP: &str = "developer-tools";

const NVM: &str = r#"export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh""#;
const NVM_VERSION: &str = "v0.40.3";
const BUN_VERSION: &str = "1.4.5";
const GO_VERSION: &str = "go1.27.4";
const BUNVM_REV: &str = "2ed7e4295c4e3bc9a1ee0d3511edaba13c517735";
const GVM_REV: &str = "dd652539fa4b771840846f8319fad303c7d0a8d2";

fn install_bun() -> String {
    format!(r#"export BUNVM_DIR="${{BUNVM_DIR:-$HOME/.bunvm}}"
if [ ! -r "$BUNVM_DIR/bunvm.sh" ]; then
  git init -q "$BUNVM_DIR"
  git -C "$BUNVM_DIR" fetch -q --depth 1 https://github.com/privjaac/bunvm.git {BUNVM_REV}
  git -C "$BUNVM_DIR" checkout -q --detach FETCH_HEAD
fi
. "$BUNVM_DIR/bunvm.sh"
bunvm install {BUN_VERSION}
test -x "$BUNVM_DIR/versions/bun-{BUN_VERSION}/bin/bun""#)
}

fn install_go() -> String {
    format!(r#"cd /
export GVM_ROOT="${{GVM_ROOT:-$HOME/.gvm}}"
if [ ! -r "$GVM_ROOT/scripts/gvm" ]; then
  if [ "$GVM_ROOT" != "$HOME/.gvm" ]; then
    echo "Install GVM at $GVM_ROOT first or use the default ~/.gvm location" >&2
    exit 1
  fi
  installer=$(mktemp)
  trap 'rm -f -- "$installer"' EXIT
  curl -fsSL https://raw.githubusercontent.com/moovweb/gvm/{GVM_REV}/binscripts/gvm-installer -o "$installer"
  GOROOT=$(go env GOROOT 2>/dev/null || true) GVM_NO_UPDATE_PROFILE=1 bash "$installer" {GVM_REV}
fi
# GVM probes for an optional default environment during initialization.
set +e
. "$GVM_ROOT/scripts/gvm"
set -e
declare -F gvm >/dev/null
if [ ! -x "$GVM_ROOT/gos/{GO_VERSION}/bin/go" ]; then
  gvm install {GO_VERSION} -B
fi
test -x "$GVM_ROOT/gos/{GO_VERSION}/bin/go"
if [ ! -s "$GVM_ROOT/environments/default" ]; then
  if ! gvm use {GO_VERSION} --default; then exit 1; fi
fi"#)
}

/// Formulae already in daily use on the main machine.
pub const EXTRAS: &[&str] = &[
    "neovim", "fzf", "fd", "ripgrep", "ffmpeg", "gitleaks", "semgrep", "tree-sitter-cli",
    "circleci", "chafa", "jq", "bison",
];

fn item(id: &str, name: &str, desc: &str, check: Check, install: PerOs) -> Item {
    Item::new(GROUP, id, name, desc, check, install)
}

fn brew_both(f: &str) -> PerOs {
    PerOs::both(vec![brew(f)])
}

pub fn catalog() -> Vec<Item> {
    let nvm_node = format!("{NVM}; nvm --version >/dev/null && echo \"nvm $(nvm --version) · node $(node -v)\"");
    vec![
        item("brew", "Homebrew", "The missing package manager",
            bin("brew", &["--version"]),
            PerOs::both(vec![sh(r#"/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)""#)]))
            .update(PerOs::both(vec![sh("brew update && brew upgrade")])),
        item("gh", "GitHub CLI", "gh — PRs, issues, releases", bin("gh", &["--version"]), brew_both("gh"))
            .update(PerOs::both(vec![upgrade(&["gh"])])),
        item("git", "Git + GPG", "git, git-lfs, gnupg (+ pinentry-mac)",
            Check::All(vec![bin("git", &["--version"]), bin("gpg", &[])]),
            PerOs::split(vec![brew("git"), brew("git-lfs"), brew("gnupg"), brew("pinentry-mac")],
                         vec![brew("git"), brew("git-lfs"), brew("gnupg")]))
            .update(PerOs::both(vec![upgrade(&["git", "git-lfs", "gnupg"])])),
        item("rust", "Rust + rustup", "Rust toolchain manager with stable Rust", bin("rustup", &["toolchain", "list"]),
            PerOs::both(vec![sh("curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --no-modify-path")]))
            .update(PerOs::both(vec![sh("rustup update")])),
        item("go", "Go + GVM", "Go toolchain manager with a default Go release",
            Check::Shell(format!(r#"root="${{GVM_ROOT:-$HOME/.gvm}}"; [ -r "$root/scripts/gvm" ] && "$root/gos/{GO_VERSION}/bin/go" version"#)),
            PerOs::both(vec![sh(&install_go())]))
            .update(PerOs::both(vec![sh(&install_go())])),
        item("nvm", "nvm + Node LTS", "Node version manager with the LTS release", Check::Shell(nvm_node),
            PerOs::both(vec![sh(&format!(
                "curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/{NVM_VERSION}/install.sh | PROFILE=/dev/null bash\n{NVM}\nnvm install --lts\nnvm alias default 'lts/*'"))]))
            .update(PerOs::both(vec![sh(&format!("{NVM}\nnvm install --lts --reinstall-packages-from=current\nnvm alias default 'lts/*'"))])),
        item("npm", "npm", "Ships with Node", Check::Shell(format!("{NVM}; command -v npm >/dev/null && echo \"npm $(npm -v)\"")),
            PerOs::both(vec![note("npm comes with Node — install nvm + Node LTS")]))
            .update(PerOs::both(vec![sh(&format!("{NVM}\nnpm install -g npm@latest"))])),
        item("yarn", "Yarn", "Classic yarn", bin("yarn", &["-v"]), brew_both("yarn"))
            .update(PerOs::both(vec![upgrade(&["yarn"])])),
        item("pnpm", "pnpm", "Fast, disk-efficient package manager", bin("pnpm", &["-v"]), brew_both("pnpm"))
            .update(PerOs::both(vec![upgrade(&["pnpm"])])),
        item("bun", "Bun + BunVM", "Bun runtime with project version switching",
            Check::Shell(format!(r#"root="${{BUNVM_DIR:-$HOME/.bunvm}}"; [ -r "$root/bunvm.sh" ] && "$root/versions/bun-{BUN_VERSION}/bin/bun" --version"#)),
            PerOs::both(vec![sh(&install_bun())]))
            .update(PerOs::both(vec![sh(&install_bun())])),
        item("react-native", "React Native toolchain", "watchman, CocoaPods, JDK 17, Android Studio",
            Check::All(vec![bin("watchman", &["-v"]), bin("java", &[]), Check::Any(vec![bin("pod", &["--version"]), Check::Shell("[ \"$(uname)\" = Linux ]".into())])]),
            PerOs::split(
                vec![brew("watchman"), brew("cocoapods"), cask("zulu@17"), cask("android-studio"),
                     note("Install Xcode from the App Store, then: sudo xcode-select -s /Applications/Xcode.app")],
                vec![brew("watchman"), apt("openjdk-17-jdk"), note("Install Android Studio: https://developer.android.com/studio")]))
            .update(PerOs::split(vec![upgrade(&["watchman", "cocoapods"])], vec![upgrade(&["watchman"])])),
        item("docker", "Docker", "Docker engine / Desktop", bin("docker", &["--version"]),
            PerOs::split(vec![cask("docker-desktop")], vec![sh("curl -fsSL https://get.docker.com | sudo -n sh")]))
            .update(PerOs::split(vec![cask_upgrade("docker-desktop")], vec![note("update docker through apt")])),
        item("claude-code", "Claude Code", "Anthropic's agentic coding CLI", bin("claude", &["--version"]),
            PerOs::split(vec![cask("claude-code")], vec![sh("curl -fsSL https://claude.ai/install.sh | bash")]))
            .update(PerOs::both(vec![sh("claude update")])),
        item("opencode", "OpenCode", "Open-source coding agent", bin("opencode", &["--version"]),
            brew_both("sst/tap/opencode"))
            .update(PerOs::both(vec![sh("opencode upgrade || brew upgrade opencode")])),
        item("antigravity", "Antigravity", "Google's agentic IDE",
            Check::Any(vec![bin("antigravity", &[]), Check::App("Antigravity".into())]),
            PerOs::split(vec![cask("antigravity")], vec![note("Download Antigravity from https://antigravity.google")]))
            .update(PerOs::macos(vec![cask_upgrade("antigravity")])),
        item("codex", "Codex", "OpenAI Codex CLI", bin("codex", &["--version"]),
            PerOs::split(vec![cask("codex")], vec![sh("brew install --cask codex || npm i -g @openai/codex")]))
            .update(PerOs::macos(vec![cask_upgrade("codex")])),
        item("cursor", "Cursor + Agent CLI", "Cursor editor and cursor-agent", bin("cursor-agent", &["--version"]),
            PerOs::split(vec![cask("cursor"), sh("curl -fsSL https://x.ai/cli/unified/install.sh | bash")],
                         vec![sh("curl -fsSL https://x.ai/cli/unified/install.sh | bash")]))
            .update(PerOs::split(vec![sh("cursor-agent update"), cask_upgrade("cursor")], vec![sh("cursor-agent update")])),
        item("grok-build", "Grok Build", "xAI Grok Build app",
            Check::Any(vec![bin("grok", &[]), Check::Shell("brew list --cask grok-build-app >/dev/null 2>&1".into())]),
            PerOs::macos(vec![cask("grok-build-app")]))
            .update(PerOs::macos(vec![cask_upgrade("grok-build-app")])),
        item("extras", "CLI extras", "neovim, fzf, fd, ripgrep, ffmpeg, gitleaks, semgrep, jq…",
            Check::BrewFormulas(EXTRAS.iter().map(|s| s.to_string()).collect()),
            PerOs::both(EXTRAS.iter().map(|f| brew(f)).collect()))
            .update(PerOs::both(vec![upgrade(EXTRAS)])),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;
    use little_core::Os;
    use std::collections::HashSet;

    #[test]
    fn ids_are_unique_and_grouped() {
        let items = catalog();
        let ids: HashSet<_> = items.iter().map(|i| i.id.clone()).collect();
        assert_eq!(ids.len(), items.len());
        assert!(items.iter().all(|i| i.group == GROUP));
    }

    #[test]
    fn everything_installs_on_macos() {
        assert!(catalog().iter().all(|i| i.supported(Os::Macos)));
    }

    #[test]
    fn cursor_uses_xai_installer() {
        let c = catalog().into_iter().find(|i| i.id == "cursor").unwrap();
        let steps = c.install.for_os(Os::Macos).unwrap();
        assert!(steps.iter().any(|s| s.label().contains("x.ai/cli/unified")));
    }
}
