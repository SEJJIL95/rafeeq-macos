use std::path::{Path,PathBuf};
#[derive(Debug,PartialEq,Eq)]
pub enum Change {None,Enable,Disable}
fn normalized(value:&str)->String {value.trim().trim_matches('"').replace('/',"\\").trim_start_matches("\\\\?\\").trim_end_matches('\\').to_lowercase()}
pub fn temporary_location(exe:&Path,roots:&[PathBuf])->bool {
 let exe=normalized(&exe.to_string_lossy());
 roots.iter().any(|root|{let root=normalized(&root.to_string_lossy());!root.is_empty()&&(exe==root||exe.starts_with(&(root+"\\")))})
}
pub fn registered_here(command:&str,exe:&Path)->bool {
 command.trim().strip_suffix("--autostart").is_some_and(|path|normalized(path)==normalized(&exe.to_string_lossy()))
}
pub fn requested_change(desired:bool,temporary:bool,enabled:bool,current:bool)->Result<Change,&'static str>{
 if desired {if temporary{return Err("فك الضغط وانقل رفيق إلى مجلد دائم قبل تفعيل التشغيل مع ويندوز. لم نغيّر تسجيل التشغيل الحالي.")};if enabled&&current{Ok(Change::None)}else{Ok(Change::Enable)}}
 else if enabled {Ok(Change::Disable)}else{Ok(Change::None)}
}
#[cfg(test)] mod tests {
 use super::*;
 #[test] fn recognizes_archive_temp_paths_but_not_sibling_names(){let roots=vec![PathBuf::from("C:/Users/u/AppData/Local/Temp")];assert!(temporary_location(Path::new("c:/users/U/appdata/local/temp/Rar$EX123/Rafeeq.exe"),&roots));assert!(temporary_location(Path::new("C:/Users/u/AppData/Local/Temp/Temporary Directory/a.exe"),&roots));assert!(!temporary_location(Path::new("C:/Users/u/AppData/Local/Temp2/Rafeeq.exe"),&roots));assert!(!temporary_location(Path::new("D:/Apps/Rafeeq.exe"),&roots))}
 #[test] fn command_matches_exact_path_and_argument(){let exe=Path::new("C:/Program Files/Rafeeq/Rafeeq.exe");assert!(registered_here("\"C:\\Program Files\\Rafeeq\\Rafeeq.exe\" --autostart",exe));assert!(registered_here("C:/Program Files/Rafeeq/Rafeeq.exe --autostart",exe));assert!(!registered_here("C:/Temp/Rafeeq.exe --autostart",exe));assert!(!registered_here("C:/Program Files/Rafeeq/Rafeeq.exe --autostart-other",exe))}
 #[test] fn temporary_enable_is_rejected_without_a_change(){assert!(requested_change(true,true,false,false).is_err());assert!(requested_change(true,true,true,true).is_err())}
 #[test] fn matching_registration_is_not_rewritten(){assert_eq!(requested_change(true,false,true,true),Ok(Change::None));assert_eq!(requested_change(false,false,false,false),Ok(Change::None))}
 #[test] fn explicit_request_can_fix_a_moved_path_or_disable(){assert_eq!(requested_change(true,false,true,false),Ok(Change::Enable));assert_eq!(requested_change(true,false,false,false),Ok(Change::Enable));assert_eq!(requested_change(false,false,true,false),Ok(Change::Disable))}
}
