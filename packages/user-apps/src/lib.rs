//! Desktop apps: Homebrew casks on macOS, Flatpak on Linux, GitHub DMGs.

use little_core::check::Check;
use little_core::step::{cask, cask_upgrade, flatpak, sh, Step};
use little_core::{Item, PerOs};

pub const GROUP: &str = "apps";

enum Source {
    Cask(&'static str),
    Flatpak(&'static str),
    GhDmg { repo: &'static str, asset: &'static str },
    None,
}

struct App {
    id: &'static str,
    name: &'static str,
    /// bundle name in /Applications
    bundle: &'static str,
    description: &'static str,
    macos: Source,
    linux: Source,
}

const APPS: &[App] = &[
    App { id: "docker-desktop", name: "Docker Desktop", bundle: "Docker", description: "Containers on your desktop", macos: Source::Cask("docker-desktop"), linux: Source::None },
    App { id: "warp", name: "Warp", bundle: "Warp", description: "The agentic terminal", macos: Source::Cask("warp"), linux: Source::Flatpak("dev.warp.Warp") },
    App { id: "cra", name: "Cra", bundle: "Cra", description: "Arc-style browser for macOS", macos: Source::GhDmg { repo: "VictorKildahl/cra", asset: "Cra.dmg" }, linux: Source::None },
    App { id: "zen", name: "Zen Browser", bundle: "Zen", description: "Calm Firefox-based browser", macos: Source::None, linux: Source::Flatpak("app.zen_browser.zen") },
    App { id: "notion", name: "Notion", bundle: "Notion", description: "Docs and wikis", macos: Source::Cask("notion"), linux: Source::None },
    App { id: "notion-calendar", name: "Notion Calendar", bundle: "Notion Calendar", description: "Calendar by Notion", macos: Source::Cask("notion-calendar"), linux: Source::None },
    App { id: "discord", name: "Discord", bundle: "Discord", description: "Voice and chat", macos: Source::Cask("discord"), linux: Source::Flatpak("com.discordapp.Discord") },
    App { id: "orbit", name: "Orbit", bundle: "Orbit", description: "Game client (LFSCamargo/orbit)", macos: Source::GhDmg { repo: "LFSCamargo/orbit", asset: "Orbit-*-aarch64.dmg" }, linux: Source::None },
    App { id: "steam", name: "Steam", bundle: "Steam", description: "Games", macos: Source::Cask("steam"), linux: Source::Flatpak("com.valvesoftware.Steam") },
    App { id: "slack", name: "Slack", bundle: "Slack", description: "Team chat", macos: Source::Cask("slack"), linux: Source::Flatpak("com.slack.Slack") },
    App { id: "todoist", name: "Todoist", bundle: "Todoist", description: "Tasks", macos: Source::Cask("todoist-app"), linux: Source::Flatpak("com.todoist.Todoist") },
    App { id: "league-of-legends", name: "League of Legends + TFT", bundle: "League of Legends", description: "Riot client (TFT included)", macos: Source::Cask("league-of-legends"), linux: Source::None },
];

fn steps(app: &App, src: &Source, update: bool) -> Option<Vec<Step>> {
    Some(match src {
        Source::Cask(c) if update => vec![cask_upgrade(c)],
        Source::Cask(c) => vec![cask(c)],
        Source::Flatpak(id) if update => vec![sh(&format!("flatpak update --user -y {id}"))],
        Source::Flatpak(id) => vec![flatpak(id)],
        Source::GhDmg { repo, asset } => vec![Step::GhDmg { repo: repo.to_string(), asset: asset.to_string(), app: app.bundle.into() }],
        Source::None => return None,
    })
}

fn check(app: &App) -> Check {
    let mut any = vec![Check::App(app.bundle.into())];
    if let Source::Flatpak(id) = app.linux {
        any.push(Check::Shell(format!("flatpak info --user {id} >/dev/null 2>&1")));
    }
    Check::Any(any)
}

pub fn catalog() -> Vec<Item> {
    APPS.iter()
        .map(|a| {
            let install = PerOs { macos: steps(a, &a.macos, false), linux: steps(a, &a.linux, false) };
            let update = PerOs { macos: steps(a, &a.macos, true), linux: steps(a, &a.linux, true) };
            Item::new(GROUP, a.id, a.name, a.description, check(a), install).update(update)
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use little_core::Os;

    #[test]
    fn os_specific_apps() {
        let c = catalog();
        let get = |id: &str| c.iter().find(|i| i.id == id).unwrap().clone();
        assert!(get("zen").supported(Os::Linux) && !get("zen").supported(Os::Macos));
        assert!(get("orbit").supported(Os::Macos) && !get("orbit").supported(Os::Linux));
        assert!(get("cra").install.for_os(Os::Macos).unwrap()[0].label().contains("VictorKildahl/cra"));
    }
}
