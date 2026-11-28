use std::ffi::{OsStr, OsString};

pub const AUTOSTART_ARG: &str = "--autostart";

pub fn background_start(args: impl IntoIterator<Item = OsString>) -> bool {
    args.into_iter().any(|arg| arg == OsStr::new(AUTOSTART_ARG))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn manual_launch_opens_the_window() {
        assert!(!background_start(Vec::<OsString>::new()));
    }
    #[test]
    fn windows_autostart_stays_in_the_tray() {
        assert!(background_start([OsString::from(AUTOSTART_ARG)]));
    }
    #[test]
    fn unrelated_arguments_do_not_hide_manual_launch() {
        assert!(!background_start([OsString::from("--autostart-other"), OsString::from("--other")]));
    }
    #[test]
    fn repeated_autostart_is_silent_even_when_arguments_include_the_executable() {
        assert!(background_start([OsString::from("C:/Rafeeq/Rafeeq.exe"),OsString::from(AUTOSTART_ARG)]));
        assert!(!background_start([OsString::from("C:/Rafeeq/Rafeeq.exe")]));
    }

}
