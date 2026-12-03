use std::path::PathBuf;

/// One unit of work. Most steps render to a bash script; Link and Note are native.
#[derive(Debug, Clone)]
pub enum Step {
    Brew(String),
    Cask(String),
    BrewUpgrade(Vec<String>),
    CaskUpgrade(String),
    Apt(String),
    Flatpak(String),
    /// arbitrary bash; runs with `set -eo pipefail`
    Shell(String),
    /// symlink src -> dest, backing up an existing dest
    Link { src: PathBuf, dest: PathBuf },
    /// install the .app inside a DMG from the newest stable v* GitHub release
    GhDmg { repo: String, asset: String, app: String },
    /// nothing to execute; surface a hint to the user
    Note(String),
}

pub fn brew(f: &str) -> Step { Step::Brew(f.into()) }
pub fn cask(c: &str) -> Step { Step::Cask(c.into()) }
pub fn sh(s: &str) -> Step { Step::Shell(s.into()) }
pub fn flatpak(id: &str) -> Step { Step::Flatpak(id.into()) }
pub fn apt(p: &str) -> Step { Step::Apt(p.into()) }
pub fn note(n: &str) -> Step { Step::Note(n.into()) }
pub fn upgrade(f: &[&str]) -> Step { Step::BrewUpgrade(f.iter().map(|s| s.to_string()).collect()) }
pub fn cask_upgrade(c: &str) -> Step { Step::CaskUpgrade(c.into()) }

impl Step {
    /// Human-readable one-liner shown in the UI.
    pub fn label(&self) -> String {
        match self {
            Step::Brew(f) => format!("brew install {f}"),
            Step::Cask(c) => format!("brew install --cask {c}"),
            Step::BrewUpgrade(f) => format!("brew upgrade {}", f.join(" ")),
            Step::CaskUpgrade(c) => format!("brew upgrade --cask {c}"),
            Step::Apt(p) => format!("sudo apt-get install -y {p}"),
            Step::Flatpak(id) => format!("flatpak install flathub {id}"),
            Step::Shell(s) => s.lines().next().unwrap_or("").to_string(),
            Step::Link { src, dest } => format!("link {} → {}", dest.display(), src.display()),
            Step::GhDmg { repo, asset, .. } => format!("gh release download -R {repo} -p {asset}"),
            Step::Note(n) => n.clone(),
        }
    }

    /// The bash script this step runs, or None for native steps.
    pub fn script(&self) -> Option<String> {
        Some(match self {
            Step::Brew(f) => format!("brew list --formula {f} >/dev/null 2>&1 || brew install {f}"),
            Step::Cask(c) => format!("brew list --cask {c} >/dev/null 2>&1 || brew install --cask {c}"),
            Step::BrewUpgrade(f) => format!("brew upgrade {} || true", f.join(" ")),
            Step::CaskUpgrade(c) => format!("brew upgrade --cask {c} || true"),
            Step::Apt(p) => format!("sudo -n apt-get install -y {p}"),
            Step::Flatpak(id) => format!(
                "flatpak remote-add --if-not-exists --user flathub https://dl.flathub.org/repo/flathub.flatpakrepo\nflatpak install --user -y flathub {id}"
            ),
            Step::Shell(s) => s.clone(),
            Step::GhDmg { repo, asset, app } => gh_dmg_script(repo, asset, app),
            Step::Link { .. } | Step::Note(_) => return None,
        })
    }
}

fn gh_dmg_script(repo: &str, asset: &str, app: &str) -> String {
    let asset = if crate::platform::is_arm() {
        asset.to_string()
    } else {
        asset.replace("aarch64", "x86_64").replace(".dmg", "-Intel.dmg")
    };
    format!(
        r#"command -v gh >/dev/null || {{ echo "gh is required (install developer tool: gh)"; exit 1; }}
tag="$(gh release list -R {repo} --exclude-pre-releases --exclude-drafts -L 50 --json tagName -q '[.[].tagName | select(startswith("v"))][0]')"
[ -n "$tag" ] || {{ echo "no stable v* release in {repo}"; exit 1; }}
echo "release $tag"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
gh release download "$tag" -R {repo} -p '{asset}' -D "$tmp"
mnt="$(hdiutil attach -nobrowse -readonly "$tmp"/*.dmg | awk -F'\t' '/\/Volumes\//{{print $NF}}')"
src="$(find "$mnt" -maxdepth 1 -name '*.app' | head -1)"
rm -rf "/Applications/{app}.app"
cp -R "$src" "/Applications/{app}.app"
hdiutil detach "$mnt" -quiet"#
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn brew_is_idempotent() {
        assert!(brew("fd").script().unwrap().contains("brew list --formula fd"));
    }

    #[test]
    fn native_steps_have_no_script() {
        assert!(note("x").script().is_none());
        let l = Step::Link { src: "/a".into(), dest: "/b".into() };
        assert!(l.script().is_none());
        assert_eq!(l.label(), "link /b → /a");
    }

    #[test]
    fn gh_dmg_skips_prereleases() {
        let s = Step::GhDmg { repo: "o/r".into(), asset: "X.dmg".into(), app: "X".into() };
        assert!(s.script().unwrap().contains("--exclude-pre-releases"));
    }
}
