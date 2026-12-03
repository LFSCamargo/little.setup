use serde::Serialize;
use std::io::Write;
use std::sync::{Arc, Mutex};

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Outcome {
    Ok,
    Skipped,
    Failed,
    Unsupported,
}

#[derive(Debug, Clone, Serialize)]
pub struct ItemInfo {
    pub id: String,
    pub name: String,
    pub group: String,
    pub description: String,
    pub supported: bool,
    pub installed: bool,
    pub detail: Option<String>,
}

/// NDJSON protocol: one JSON object per line on stdout.
#[derive(Debug, Clone, Serialize)]
#[serde(tag = "type", rename_all = "kebab-case")]
pub enum Event {
    Hello { version: String, os: crate::platform::Os, arch: String },
    Catalog { items: Vec<ItemInfo> },
    Start { action: String, total: usize, dry_run: bool },
    ItemStart { id: String, name: String, index: usize },
    Step { id: String, label: String },
    Log { id: String, line: String },
    ItemEnd { id: String, outcome: Outcome, detail: Option<String> },
    Done { ok: bool, succeeded: usize, skipped: usize, failed: Vec<String> },
    Error { message: String },
}

/// Thread-safe writer of events; clones share one sink.
#[derive(Clone)]
pub struct Emitter {
    sink: Arc<Mutex<Box<dyn Write + Send>>>,
}

impl Emitter {
    pub fn stdout() -> Self {
        Self::new(Box::new(std::io::stdout()))
    }

    pub fn new(sink: Box<dyn Write + Send>) -> Self {
        Self { sink: Arc::new(Mutex::new(sink)) }
    }

    pub fn emit(&self, event: &Event) {
        let line = serde_json::to_string(event).expect("event serializes");
        if let Ok(mut w) = self.sink.lock() {
            let _ = writeln!(w, "{line}");
            let _ = w.flush();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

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

    #[test]
    fn emits_tagged_ndjson() {
        let buf = Buf::default();
        let e = Emitter::new(Box::new(buf.clone()));
        e.emit(&Event::ItemEnd { id: "gh".into(), outcome: Outcome::Ok, detail: None });
        let out = String::from_utf8(buf.0.lock().unwrap().clone()).unwrap();
        assert_eq!(out, "{\"type\":\"item-end\",\"id\":\"gh\",\"outcome\":\"ok\",\"detail\":null}\n");
    }
}
