//! Terminal, fonts, git and Neovim. Config files live in ./assets and are symlinked.

use little_core::check::{bin, Check};
use little_core::platform::home;
use little_core::step::{brew, cask, note, sh, upgrade, Step};
use little_core::{Item, PerOs};
use std::path::PathBuf;

pub const GROUP: &str = "dotfiles";

pub const TERMINAL_TOOLS: &[&str] = &[
    "zsh", "starship", "zsh-autosuggestions", "zsh-syntax-highlighting", "fzf", "fd", "ripgrep",
    "zoxide", "eza", "bat", "git-delta", "lazygit",
];

const NVIM_SETUP_REPO: &str = "https://github.com/LFSCamargo/nvim.setup.git";
const NVIM_BOOTSTRAP: &str = "https://raw.githubusercontent.com/LFSCamargo/nvim.setup/main/scripts/bootstrap.sh";

/// Directory holding zshrc, starship.toml, .gitconfig.
/// LITTLE_SETUP_ASSETS overrides the in-repo location.
pub fn assets_dir() -> PathBuf {
    std::env::var_os("LITTLE_SETUP_ASSETS")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(concat!(env!("CARGO_MANIFEST_DIR"), "/assets")))
}

fn link_item(id: &str, name: &str, desc: &str, src: PathBuf, dest: PathBuf) -> Item {
    Item::new(GROUP, id, name, desc,
        Check::Linked { src: src.clone(), dest: dest.clone() },
        PerOs::both(vec![Step::Link { src, dest }]))
}

/// Clones/updates nvim.setup (or uses NVIM_SETUP_DIR) and runs its font installer.
fn fonts_script() -> String {
    r#"src="${NVIM_SETUP_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/little.setup/nvim.setup}"
if [ -z "${NVIM_SETUP_DIR:-}" ]; then
  if [ -d "$src/.git" ]; then git -C "$src" fetch -q --depth 1 origin main && git -C "$src" checkout -q FETCH_HEAD
  else mkdir -p "$(dirname "$src")" && git clone -q --depth 1 REPO "$src"; fi
fi
bash "$src/scripts/fonts.sh""#
        .replace("REPO", NVIM_SETUP_REPO)
}

pub fn catalog() -> Vec<Item> {
    let a = assets_dir();
    let h = home();
    let fonts_check = Check::Any(vec![
        Check::Exists("~/Library/Fonts/MonocraftNerdFont-Regular.ttf".into()),
        Check::Exists("~/.local/share/fonts/nvim-setup/MonocraftNerdFont-Regular.ttf".into()),
    ]);
    vec![
        Item::new(GROUP, "terminal-tools", "Terminal tools", "starship, zsh plugins, eza, bat, zoxide, delta, lazygit…",
            Check::BrewFormulas(TERMINAL_TOOLS.iter().map(|s| s.to_string()).collect()),
            PerOs::both(TERMINAL_TOOLS.iter().map(|t| brew(t)).collect()))
            .update(PerOs::both(vec![upgrade(TERMINAL_TOOLS)])),
        Item::new(GROUP, "eza", "eza", "ls replacement with icons, Git status, and tree views",
            bin("eza", &[]), PerOs::both(vec![brew("eza")]))
            .update(PerOs::both(vec![upgrade(&["eza"])])),
        Item::new(GROUP, "fonts", "Monocraft Nerd Font", "Monocraft with Nerd icons baked in (via nvim.setup)",
            fonts_check,
            PerOs::split(vec![cask("font-fira-code-nerd-font"), sh(&fonts_script())], vec![sh(&fonts_script())])),
        link_item("zshrc", "zsh config", "Gruvbox zsh: completion, history, fzf, zoxide",
            a.join("terminal/zshrc"), h.join(".zshrc")),
        link_item("starship", "Starship prompt", "Gruvbox powerline prompt",
            a.join("terminal/starship.toml"), h.join(".config/starship.toml")),
        link_item("gitconfig", "Git config", "Aliases, GPG signing, gh credential helper",
            a.join("git/.gitconfig"), h.join(".gitconfig")),
        Item::new(GROUP, "nvim", "nvim.setup", "Neovim + AI chats, gruvbox (LFSCamargo/nvim.setup)",
            Check::All(vec![bin("nvim", &["--version"]), Check::Exists("~/.config/nvim/init.lua".into())]),
            PerOs::both(vec![sh(&format!("curl -fsSL {NVIM_BOOTSTRAP} | bash"))])),
        Item::new(GROUP, "login-shell", "zsh as login shell", "chsh to zsh (asks for your password)",
            Check::Shell(r#"case "$SHELL" in */zsh) echo "$SHELL";; *) exit 1;; esac"#.into()),
            PerOs::both(vec![note(r#"Run in your terminal: chsh -s "$(command -v zsh)""#)])),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn assets_exist() {
        for f in ["terminal/zshrc", "terminal/runtime-versions.zsh", "terminal/starship.toml", "terminal/aliases.zsh", "git/.gitconfig"] {
            assert!(assets_dir().join(f).exists(), "{f}");
        }
    }

    #[test]
    fn fonts_use_nvim_setup_script() {
        let s = fonts_script();
        assert!(s.contains("scripts/fonts.sh") && s.contains(NVIM_SETUP_REPO));
    }

    #[test]
    fn eza_installs_on_its_own_and_with_terminal_tools() {
        use little_core::Os;

        let items = catalog();
        for id in ["eza", "terminal-tools"] {
            let item = items.iter().find(|item| item.id == id).unwrap();
            for os in [Os::Macos, Os::Linux] {
                let steps = item.install.for_os(os).unwrap();
                assert!(steps.iter().any(|step| step.label() == "brew install eza"));
            }
        }
    }
}
