use crate::check::strip_ansi;
use crate::event::{Emitter, Event, Outcome};
use crate::item::Item;
use crate::platform::Os;
use crate::step::Step;
use std::io::{BufRead, BufReader};
use std::path::Path;
use std::process::{Command, Stdio};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Action {
    Install,
    Update,
    Check,
}

impl Action {
    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "install" => Some(Action::Install),
            "update" => Some(Action::Update),
            "check" => Some(Action::Check),
            _ => None,
        }
    }
    pub fn name(&self) -> &'static str {
        match self {
            Action::Install => "install",
            Action::Update => "update",
            Action::Check => "check",
        }
    }
}

pub struct Runner {
    pub os: Os,
    pub dry_run: bool,
    pub emitter: Emitter,
}

impl Runner {
    pub fn run(&self, action: Action, items: &[Item]) -> bool {
        self.emitter.emit(&Event::Start {
            action: action.name().into(),
            total: items.len(),
            dry_run: self.dry_run,
        });
        let (mut succeeded, mut skipped, mut failed) = (0, 0, Vec::new());
        for (index, item) in items.iter().enumerate() {
            self.emitter.emit(&Event::ItemStart { id: item.id.clone(), name: item.name.clone(), index });
            let (outcome, detail) = self.run_item(action, item);
            match outcome {
                Outcome::Ok => succeeded += 1,
                Outcome::Skipped | Outcome::Unsupported => skipped += 1,
                Outcome::Failed => failed.push(item.id.clone()),
            }
            self.emitter.emit(&Event::ItemEnd { id: item.id.clone(), outcome, detail });
        }
        let ok = failed.is_empty();
        self.emitter.emit(&Event::Done { ok, succeeded, skipped, failed });
        ok
    }

    fn run_item(&self, action: Action, item: &Item) -> (Outcome, Option<String>) {
        if !item.supported(self.os) {
            return (Outcome::Unsupported, Some(format!("not available on {:?}", self.os).to_lowercase()));
        }
        let status = item.check.run();
        let steps = match action {
            Action::Check => {
                return if status.installed() {
                    (Outcome::Ok, status.detail())
                } else {
                    (Outcome::Failed, status.detail().or(Some("not installed".into())))
                };
            }
            Action::Install if status.installed() => {
                return (Outcome::Skipped, Some("already installed".into()));
            }
            Action::Update if !status.installed() => {
                return (Outcome::Skipped, Some("not installed".into()));
            }
            Action::Install => item.install.for_os(self.os),
            Action::Update => item.update_steps(self.os),
        };
        for step in steps.into_iter().flatten() {
            self.emitter.emit(&Event::Step { id: item.id.clone(), label: step.label() });
            if self.dry_run {
                continue;
            }
            if let Err(e) = self.run_step(&item.id, step) {
                return (Outcome::Failed, Some(e));
            }
        }
        if self.dry_run {
            return (Outcome::Ok, Some("dry run".into()));
        }
        (Outcome::Ok, item.check.run().detail())
    }

    fn run_step(&self, id: &str, step: &Step) -> Result<(), String> {
        match step {
            Step::Note(n) => {
                self.log(id, n);
                Ok(())
            }
            Step::Link { src, dest } => link(src, dest).map(|msg| self.log(id, &msg)),
            other => self.run_script(id, &other.script().unwrap_or_default()),
        }
    }

    fn log(&self, id: &str, line: &str) {
        self.emitter.emit(&Event::Log { id: id.into(), line: line.into() });
    }

    fn run_script(&self, id: &str, script: &str) -> Result<(), String> {
        let full = format!("set -eo pipefail\nexec 2>&1\n{script}");
        let mut child = Command::new("bash")
            .arg("-c")
            .arg(full)
            .env("NONINTERACTIVE", "1")
            .env("HOMEBREW_NO_ENV_HINTS", "1")
            .env("HOMEBREW_COLOR", "0")
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|e| e.to_string())?;
        let mut last = String::new();
        if let Some(out) = child.stdout.take() {
            for line in BufReader::new(out).lines().map_while(Result::ok) {
                // progress bars redraw with \r: keep the final frame
                let line = strip_ansi(line.rsplit('\r').next().unwrap_or(""));
                if line.trim().is_empty() {
                    continue;
                }
                self.log(id, &line);
                last = line;
            }
        }
        let status = child.wait().map_err(|e| e.to_string())?;
        if status.success() {
            Ok(())
        } else {
            Err(if last.is_empty() { format!("exit {}", status.code().unwrap_or(-1)) } else { last })
        }
    }
}

/// Symlink with a timestamped backup of whatever was there.
pub fn link(src: &Path, dest: &Path) -> Result<String, String> {
    if std::fs::read_link(dest).ok().as_deref() == Some(src) {
        return Ok(format!("already linked {}", dest.display()));
    }
    if let Some(parent) = dest.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let mut msg = String::new();
    if dest.symlink_metadata().is_ok() {
        let stamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);
        let backup = dest.with_file_name(format!(
            "{}.backup.{stamp}",
            dest.file_name().and_then(|n| n.to_str()).unwrap_or("file")
        ));
        std::fs::rename(dest, &backup).map_err(|e| e.to_string())?;
        msg = format!("backed up to {}; ", backup.display());
    }
    std::os::unix::fs::symlink(src, dest).map_err(|e| e.to_string())?;
    Ok(format!("{msg}linked {} → {}", dest.display(), src.display()))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::check::Check;
    use crate::item::PerOs;
    use crate::step::{note, sh};
    use std::io::Write;
    use std::sync::{Arc, Mutex};

    #[derive(Clone, Default)]
    struct Buf(Arc<Mutex<Vec<u8>>>);
    impl Write for Buf {
        fn write(&mut self, b: &[u8]) -> std::io::Result<usize> {
            self.0.lock().unwrap().extend_from_slice(b);
            Ok(b.len())
        }
        fn flush(&mut self) -> std::io::Result<()> {
            Ok(())
        }
    }

    fn runner(dry: bool) -> (Runner, Buf) {
        let buf = Buf::default();
        (Runner { os: Os::current(), dry_run: dry, emitter: Emitter::new(Box::new(buf.clone())) }, buf)
    }

    fn item(check: &str, steps: Vec<Step>) -> Item {
        Item::new("t", "x", "X", "", Check::Shell(check.into()), PerOs::both(steps))
    }

    fn text(b: &Buf) -> String {
        String::from_utf8(b.0.lock().unwrap().clone()).unwrap()
    }

    #[test]
    fn install_skips_when_present() {
        let (r, buf) = runner(false);
        assert!(r.run(Action::Install, &[item("true", vec![sh("exit 1")])]));
        assert!(text(&buf).contains("already installed"));
    }

    #[test]
    fn failing_step_fails_item_with_last_line() {
        let (r, buf) = runner(false);
        assert!(!r.run(Action::Install, &[item("false", vec![sh("echo boom; exit 2")])]));
        let out = text(&buf);
        assert!(out.contains("\"failed\":[\"x\"]"));
        assert!(out.contains("boom"));
    }

    #[test]
    fn dry_run_executes_nothing() {
        let (r, buf) = runner(true);
        assert!(r.run(Action::Install, &[item("false", vec![sh("exit 9"), note("hi")])]));
        assert!(text(&buf).contains("dry run"));
    }

    #[test]
    fn check_and_update_semantics() {
        let (r, _) = runner(false);
        assert!(!r.run(Action::Check, &[item("false", vec![])]));
        let (r, buf) = runner(false);
        assert!(r.run(Action::Update, &[item("false", vec![sh("exit 1")])]));
        assert!(text(&buf).contains("not installed"));
        assert_eq!(Action::parse("update"), Some(Action::Update));
        assert_eq!(Action::parse("nope"), None);
    }

    #[test]
    fn link_backs_up_existing_file() {
        let dir = std::env::temp_dir().join(format!("little-link-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let src = dir.join("src");
        let dest = dir.join("dest");
        std::fs::write(&src, "a").unwrap();
        std::fs::write(&dest, "old").unwrap();
        assert!(link(&src, &dest).unwrap().contains("backed up"));
        assert_eq!(std::fs::read_link(&dest).unwrap(), src);
        assert!(link(&src, &dest).unwrap().contains("already"));
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
