use crate::platform::{home, which};
use std::path::PathBuf;
use std::collections::HashSet;
use std::process::Command;
use std::sync::OnceLock;

/// All installed Homebrew formulae, listed once per process (short and full names).
fn brew_formulae() -> &'static HashSet<String> {
    static CACHE: OnceLock<HashSet<String>> = OnceLock::new();
    CACHE.get_or_init(|| {
        Command::new("brew")
            .args(["list", "--formula", "--full-name", "-1"])
            .output()
            .map(|o| {
                String::from_utf8_lossy(&o.stdout)
                    .lines()
                    .flat_map(|l| [l.to_string(), l.rsplit('/').next().unwrap_or(l).to_string()])
                    .collect()
            })
            .unwrap_or_default()
    })
}

/// How to tell whether an item is already in place.
#[derive(Debug, Clone)]
pub enum Check {
    /// binary on PATH; the first line of `bin args...` is the version detail
    Bin { bin: String, version: Vec<String> },
    /// a shell snippet that exits 0 when installed; first stdout line is detail
    Shell(String),
    /// /Applications/<name>.app (macOS)
    App(String),
    /// every Homebrew formula is installed
    BrewFormulas(Vec<String>),
    /// dest is a symlink pointing at src
    Linked { src: PathBuf, dest: PathBuf },
    /// a file or directory exists (~ expanded)
    Exists(String),
    Any(Vec<Check>),
    All(Vec<Check>),
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Status {
    Installed(Option<String>),
    Missing(Option<String>),
}

impl Status {
    pub fn installed(&self) -> bool {
        matches!(self, Status::Installed(_))
    }
    pub fn detail(&self) -> Option<String> {
        match self {
            Status::Installed(d) | Status::Missing(d) => d.clone(),
        }
    }
}

pub fn bin(bin: &str, version: &[&str]) -> Check {
    Check::Bin { bin: bin.into(), version: version.iter().map(|s| s.to_string()).collect() }
}

pub fn expand(p: &str) -> PathBuf {
    match p.strip_prefix("~/") {
        Some(rest) => home().join(rest),
        None => PathBuf::from(p),
    }
}

fn first_line(bytes: &[u8]) -> Option<String> {
    let s = String::from_utf8_lossy(bytes);
    let clean = strip_ansi(s.lines().find(|l| !l.trim().is_empty())?.trim());
    (!clean.is_empty()).then_some(clean)
}

pub fn strip_ansi(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut chars = s.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '\u{1b}' {
            if chars.peek() == Some(&'[') {
                chars.next();
                for n in chars.by_ref() {
                    if n.is_ascii_alphabetic() {
                        break;
                    }
                }
            }
        } else {
            out.push(c);
        }
    }
    out
}

impl Check {
    pub fn run(&self) -> Status {
        match self {
            Check::Bin { bin, version } => match which(bin) {
                None => Status::Missing(None),
                Some(_) if version.is_empty() => Status::Installed(None),
                Some(path) => {
                    let out = Command::new(path).args(version).output().ok();
                    let detail = out.and_then(|o| {
                        first_line(&o.stdout).or_else(|| first_line(&o.stderr))
                    });
                    Status::Installed(detail)
                }
            },
            Check::Shell(script) => match Command::new("bash").arg("-c").arg(script).output() {
                Ok(o) if o.status.success() => Status::Installed(first_line(&o.stdout)),
                Ok(o) => Status::Missing(first_line(&o.stdout)),
                Err(e) => Status::Missing(Some(e.to_string())),
            },
            Check::App(name) => {
                let p = PathBuf::from(format!("/Applications/{name}.app"));
                let user = home().join(format!("Applications/{name}.app"));
                if p.exists() || user.exists() {
                    Status::Installed(None)
                } else {
                    Status::Missing(None)
                }
            }
            Check::BrewFormulas(list) => {
                if which("brew").is_none() {
                    return Status::Missing(Some("brew not installed".into()));
                }
                let installed = brew_formulae();
                let missing: Vec<&String> = list
                    .iter()
                    .filter(|f| !installed.contains(f.rsplit('/').next().unwrap_or(f)))
                    .collect();
                if missing.is_empty() {
                    Status::Installed(Some(format!("{} formulae", list.len())))
                } else {
                    let names: Vec<&str> = missing.iter().map(|s| s.as_str()).collect();
                    Status::Missing(Some(format!("missing: {}", names.join(" "))))
                }
            }
            Check::Linked { src, dest } => match std::fs::read_link(dest) {
                Ok(target) if &target == src => Status::Installed(Some(format!("→ {}", src.display()))),
                Ok(target) => Status::Missing(Some(format!("points to {}", target.display()))),
                Err(_) if dest.exists() => Status::Missing(Some("unmanaged file present".into())),
                Err(_) => Status::Missing(None),
            },
            Check::Exists(p) => {
                if expand(p).exists() {
                    Status::Installed(None)
                } else {
                    Status::Missing(None)
                }
            }
            Check::Any(checks) => {
                let mut last = Status::Missing(None);
                for c in checks {
                    last = c.run();
                    if last.installed() {
                        return last;
                    }
                }
                last
            }
            Check::All(checks) => {
                let mut detail = None;
                for c in checks {
                    match c.run() {
                        Status::Installed(d) => detail = detail.or(d),
                        missing => return missing,
                    }
                }
                Status::Installed(detail)
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn strips_ansi_sequences() {
        assert_eq!(strip_ansi("\u{1b}[1mopencode\u{1b}[0m v2"), "opencode v2");
    }

    #[test]
    fn shell_check_reports_detail() {
        assert_eq!(Check::Shell("echo hi".into()).run(), Status::Installed(Some("hi".into())));
        assert!(!Check::Shell("exit 3".into()).run().installed());
    }

    #[test]
    fn any_and_all_combine() {
        let yes = Check::Shell("true".into());
        let no = Check::Shell("false".into());
        assert!(Check::Any(vec![no.clone(), yes.clone()]).run().installed());
        assert!(!Check::All(vec![yes, no]).run().installed());
    }

    #[test]
    fn missing_binary_is_missing() {
        assert!(!bin("definitely-not-a-real-bin-xyz", &["--version"]).run().installed());
    }

    #[test]
    fn expands_home() {
        assert_eq!(expand("~/x"), home().join("x"));
        assert_eq!(expand("/abs"), PathBuf::from("/abs"));
    }
}
