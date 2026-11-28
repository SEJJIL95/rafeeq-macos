pub fn main_only(label: &str) -> Result<(), String> {
    if label == "main" { Ok(()) } else { Err("This command is restricted to the main window".into()) }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn accepts_main() { assert!(main_only("main").is_ok()); }
    #[test] fn rejects_secondary_and_similar_labels() {
        for label in ["ring", "strict", "pause", "checkpoint", "coaching", "go-hint", "main-other", "MAIN", ""] { assert!(main_only(label).is_err()); }
    }
}
