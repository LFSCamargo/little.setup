use clap::{Parser, Subcommand};
use little_core::exec::Action;
use little_core::{Emitter, Event, Os};
use little_engine::{catalog, hello, run, select};

/// little.setup execution backbone. Emits NDJSON events on stdout.
#[derive(Parser)]
#[command(name = "little-engine", version)]
struct Cli {
    #[command(subcommand)]
    cmd: Cmd,
}

#[derive(Subcommand)]
enum Cmd {
    /// Engine + platform info
    Hello,
    /// List items with their installed status
    Catalog {
        #[arg(long)]
        group: Option<String>,
    },
    /// install | update | check the selected items
    Run {
        action: String,
        ids: Vec<String>,
        #[arg(long)]
        group: Option<String>,
        #[arg(long)]
        dry_run: bool,
    },
}

fn main() {
    little_core::platform::augment_path();
    let emitter = Emitter::stdout();
    let ok = match Cli::parse().cmd {
        Cmd::Hello => {
            hello(&emitter);
            true
        }
        Cmd::Catalog { group } => match select(group.as_deref(), &[]) {
            Ok(items) => {
                emitter.emit(&Event::Catalog { items: catalog(&items, Os::current()) });
                true
            }
            Err(message) => fail(&emitter, message),
        },
        Cmd::Run { action, ids, group, dry_run } => match (Action::parse(&action), select(group.as_deref(), &ids)) {
            (None, _) => fail(&emitter, format!("unknown action: {action}")),
            (_, Err(message)) => fail(&emitter, message),
            (Some(a), Ok(items)) => run(a, &items, dry_run, emitter.clone()),
        },
    };
    std::process::exit(if ok { 0 } else { 1 });
}

fn fail(emitter: &Emitter, message: String) -> bool {
    emitter.emit(&Event::Error { message });
    false
}
