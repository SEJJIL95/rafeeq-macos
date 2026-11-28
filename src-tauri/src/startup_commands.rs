use tauri::{AppHandle,WebviewWindow};
use tauri_plugin_autostart::ManagerExt;
use crate::startup_policy::{self,Change};
fn temporary()->Result<bool,String>{
 let exe=std::env::current_exe().map_err(|e|e.to_string())?;
 let mut roots=vec![std::env::temp_dir()];
 for name in ["TEMP","TMP"]{if let Some(path)=std::env::var_os(name){roots.push(path.into())}}
 if let Some(local)=std::env::var_os("LOCALAPPDATA"){roots.push(std::path::PathBuf::from(local).join("Temp"))}
 if let Some(windows)=std::env::var_os("SystemRoot"){roots.push(std::path::PathBuf::from(windows).join("Temp"))}
 Ok(startup_policy::temporary_location(&exe,&roots))
}
#[cfg(windows)]
fn registration(app:&AppHandle)->Result<Option<String>,String>{
 use winreg::{RegKey,enums::{HKEY_CURRENT_USER,KEY_READ}};
 let key=match RegKey::predef(HKEY_CURRENT_USER).open_subkey_with_flags("SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run",KEY_READ){Ok(k)=>k,Err(e) if e.kind()==std::io::ErrorKind::NotFound=>return Ok(None),Err(e)=>return Err(e.to_string())};
 match key.get_value(app.package_info().name.as_str()){Ok(value)=>Ok(Some(value)),Err(e) if e.kind()==std::io::ErrorKind::NotFound=>Ok(None),Err(e)=>Err(e.to_string())}
}
#[cfg(not(windows))]
fn registration(_: &AppHandle)->Result<Option<String>,String>{Ok(None)}
fn status(app:&AppHandle)->Result<(bool,bool,bool),String>{
 let temp=temporary()?;let enabled=app.autolaunch().is_enabled().map_err(|e|e.to_string())?;
 let exe=std::env::current_exe().map_err(|e|e.to_string())?;
 let current=if cfg!(windows){registration(app)?.is_some_and(|command|startup_policy::registered_here(&command,&exe))}else{enabled};
 Ok((temp,enabled,current))
}
#[cfg(windows)]
fn enable_from_current_location(app:&AppHandle)->Result<(),String>{
 let exe=std::env::current_exe().map_err(|e|e.to_string())?;
 let quoted=format!("\"{}\"",exe.display());
 auto_launch::AutoLaunch::new(app.package_info().name.as_str(),&quoted,&[crate::startup::AUTOSTART_ARG]).enable().map_err(|e|e.to_string())
}
#[cfg(not(windows))]
fn enable_from_current_location(app:&AppHandle)->Result<(),String>{app.autolaunch().enable().map_err(|e|e.to_string())}
#[tauri::command]
pub fn startup_status(window:WebviewWindow,app:AppHandle)->Result<serde_json::Value,String>{
 crate::command_access::main_only(window.label())?;let (temporary,enabled,registered_here)=status(&app)?;Ok(serde_json::json!({"temporary":temporary,"enabled":enabled,"registeredHere":registered_here}))
}
#[tauri::command]
pub fn sync_startup_setting(window:WebviewWindow,app:AppHandle,desired:bool)->Result<(),String>{
 crate::command_access::main_only(window.label())?;let (temporary,enabled,current)=status(&app)?;
 match startup_policy::requested_change(desired,temporary,enabled,current).map_err(str::to_owned)?{
 Change::None=>Ok(()),Change::Enable=>enable_from_current_location(&app),Change::Disable=>app.autolaunch().disable().map_err(|e|e.to_string())}
}
