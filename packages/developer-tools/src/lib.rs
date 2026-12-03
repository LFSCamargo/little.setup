//! Developer tools catalog: languages, package managers, AI CLIs.

use little_core::check::{bin, Check};
use little_core::step::{apt, brew, cask, cask_upgrade, note, sh, upgrade};
use little_core::{Item, PerOs};

pub const GROUP: &str = "developer-tools";

const NVM: &str = r#"export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh""#;
const NVM_VERSION: &str = "v0.40.3";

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
        item("rust", "Rust", "rustup + stable toolchain", bin("rustc", &["--version"]),
            PerOs::both(vec![sh("curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --no-modify-path")]))
            .update(PerOs::both(vec![sh("rustup update")])),
        item("go", "Go", "The Go toolchain", bin("go", &["version"]), brew_both("go"))
            .update(PerOs::both(vec![upgrade(&["go"])])),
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
        item("bun", "Bun", "JS runtime, bundler and package manager", bin("bun", &["-v"]),
            PerOs::split(vec![brew("oven-sh/bun/bun")], vec![sh("curl -fsSL https://bun.sh/install | bash")]))
            .update(PerOs::split(vec![upgrade(&["bun"])], vec![sh("bun upgrade")])),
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
