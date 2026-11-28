//! Reassert the native topmost band when a reminder becomes visible.
//! No set_focus: the initial timer must not take keyboard input from the user's app.
use tauri::{Runtime, WebviewWindow};

pub fn show<R: Runtime>(window: &WebviewWindow<R>) -> Result<(), String> {
    if !window.is_visible().map_err(|error| error.to_string())? {
        // Reset the cached flag before showing: setting true again alone may be a no-op.
        window.set_always_on_top(false).map_err(|error| error.to_string())?;
        window.show().map_err(|error| error.to_string())?;
    }
    window.set_always_on_top(true).map_err(|error| error.to_string())
}
