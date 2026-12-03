use crate::check::Check;
use crate::platform::Os;
use crate::step::Step;

/// Steps per OS; None = not supported there.
#[derive(Debug, Clone, Default)]
pub struct PerOs {
    pub macos: Option<Vec<Step>>,
    pub linux: Option<Vec<Step>>,
}

impl PerOs {
    pub fn both(steps: Vec<Step>) -> Self {
        Self { macos: Some(steps.clone()), linux: Some(steps) }
    }
    pub fn split(macos: Vec<Step>, linux: Vec<Step>) -> Self {
        Self { macos: Some(macos), linux: Some(linux) }
    }
    pub fn macos(steps: Vec<Step>) -> Self {
        Self { macos: Some(steps), linux: None }
    }
    pub fn linux(steps: Vec<Step>) -> Self {
        Self { macos: None, linux: Some(steps) }
    }
    pub fn for_os(&self, os: Os) -> Option<&Vec<Step>> {
        match os {
            Os::Macos => self.macos.as_ref(),
            Os::Linux => self.linux.as_ref(),
            Os::Unknown => None,
        }
    }
}

#[derive(Debug, Clone)]
pub struct Item {
    pub id: String,
    pub name: String,
    pub group: String,
    pub description: String,
    pub check: Check,
    pub install: PerOs,
    /// None = re-run install steps to update
    pub update: Option<PerOs>,
}

impl Item {
    pub fn new(group: &str, id: &str, name: &str, description: &str, check: Check, install: PerOs) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            group: group.into(),
            description: description.into(),
            check,
            install,
            update: None,
        }
    }

    pub fn update(mut self, update: PerOs) -> Self {
        self.update = Some(update);
        self
    }

    pub fn supported(&self, os: Os) -> bool {
        self.install.for_os(os).is_some()
    }

    pub fn update_steps(&self, os: Os) -> Option<&Vec<Step>> {
        self.update.as_ref().unwrap_or(&self.install).for_os(os)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::step::note;

    #[test]
    fn per_os_support() {
        let i = Item::new("g", "a", "A", "", Check::Exists("/".into()), PerOs::macos(vec![note("x")]));
        assert!(i.supported(Os::Macos));
        assert!(!i.supported(Os::Linux));
        assert_eq!(i.update_steps(Os::Macos).unwrap().len(), 1);
        assert!(PerOs::linux(vec![]).for_os(Os::Linux).is_some());
    }
}
