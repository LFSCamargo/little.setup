//! little.setup backbone: platform detection, the item/step model,
//! the NDJSON event protocol spoken to the Ink UI, and the step executor.

pub mod check;
pub mod event;
pub mod exec;
pub mod item;
pub mod platform;
pub mod step;

pub use check::{Check, Status};
pub use event::{Emitter, Event, ItemInfo, Outcome};
pub use exec::Runner;
pub use item::{Item, PerOs};
pub use platform::Os;
pub use step::Step;
