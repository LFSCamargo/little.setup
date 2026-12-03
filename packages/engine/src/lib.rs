//! Registry of every catalog and the commands the CLI exposes.

use little_core::exec::Action;
use little_core::{Emitter, Event, Item, ItemInfo, Os, Runner};
use std::thread;

pub fn all_items() -> Vec<Item> {
    let mut v = little_developer_tools::catalog();
    v.extend(little_user_apps::catalog());
    v.extend(little_dotfiles::catalog());
    v
}

/// Filter by group and ids (empty ids = everything in the group).
pub fn select(group: Option<&str>, ids: &[String]) -> Result<Vec<Item>, String> {
    let items: Vec<Item> = all_items()
        .into_iter()
        .filter(|i| group.map_or(true, |g| i.group == g))
        .collect();
    if ids.is_empty() {
        return Ok(items);
    }
    ids.iter()
        .map(|id| items.iter().find(|i| &i.id == id).cloned().ok_or_else(|| format!("unknown item: {id}")))
        .collect()
}

/// Runs checks concurrently and returns catalog info in catalog order.
pub fn catalog(items: &[Item], os: Os) -> Vec<ItemInfo> {
    thread::scope(|s| {
        let handles: Vec<_> = items
            .iter()
            .map(|item| {
                s.spawn(move || {
                    let supported = item.supported(os);
                    let status = supported.then(|| item.check.run());
                    ItemInfo {
                        id: item.id.clone(),
                        name: item.name.clone(),
                        group: item.group.clone(),
                        description: item.description.clone(),
                        supported,
                        installed: status.as_ref().is_some_and(|s| s.installed()),
                        detail: status.and_then(|s| s.detail()),
                    }
                })
            })
            .collect();
        handles.into_iter().map(|h| h.join().expect("check thread")).collect()
    })
}

pub fn hello(emitter: &Emitter) {
    emitter.emit(&Event::Hello {
        version: env!("CARGO_PKG_VERSION").into(),
        os: Os::current(),
        arch: std::env::consts::ARCH.into(),
    });
}

pub fn run(action: Action, items: &[Item], dry_run: bool, emitter: Emitter) -> bool {
    Runner { os: Os::current(), dry_run, emitter }.run(action, items)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn select_filters() {
        assert!(select(Some("apps"), &[]).unwrap().iter().all(|i| i.group == "apps"));
        assert_eq!(select(None, &["gh".into(), "orbit".into()]).unwrap().len(), 2);
        assert!(select(Some("apps"), &["gh".into()]).is_err());
    }

    #[test]
    fn ids_unique_across_groups() {
        let items = all_items();
        let mut ids: Vec<_> = items.iter().map(|i| &i.id).collect();
        ids.sort();
        ids.dedup();
        assert_eq!(ids.len(), items.len());
    }
}
