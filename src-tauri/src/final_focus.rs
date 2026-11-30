//! Optional, deadline-based native guard for the experimental final screen only.
use std::{sync::{Arc, Mutex, atomic::{AtomicBool,Ordering}}, thread, time::{Duration,SystemTime,UNIX_EPOCH}};
use tauri::{AppHandle, Manager, Emitter};
#[derive(Clone, Default)]
pub struct FinalFocusState(Arc<Mutex<Lease>>,Arc<AtomicBool>);
#[derive(Default)]
struct Lease { end: i64, pause_until: i64, phase: u8, pause_hidden: bool }
fn now() -> i64 { SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_millis() as i64 }
fn desired(end:i64,pause:i64,at:i64)->u8 {if end<=at {0} else if pause>at {1} else {2}}
pub fn blocked(app:&AppHandle)->bool {app.try_state::<FinalFocusState>().map(|s|s.1.load(Ordering::SeqCst)).unwrap_or(false)}
const COVER_PREFIX: &str = "prayer-cover-";

fn sync_covers(app: &AppHandle, main: &tauri::WebviewWindow, active: bool) -> tauri::Result<()> {
 let mut wanted = std::collections::HashSet::new();
 if active {
  let primary = main.current_monitor()?.or(main.primary_monitor()?);
  if let Some(primary) = primary {
   for (index, monitor) in main.available_monitors()?.into_iter().enumerate() {
    if monitor.position() == primary.position() && monitor.size() == primary.size() { continue; }
    let label = format!("{COVER_PREFIX}{index}");
    let cover = match app.get_window(&label) {
     Some(window) => window,
     None => tauri::WindowBuilder::new(app, &label)
      .title("Rafeeq").visible(false).focused(false).focusable(false)
      .decorations(false).resizable(false).skip_taskbar(true).always_on_top(true)
      .background_color(tauri::window::Color(15, 25, 22, 255)).build()?,
    };
    wanted.insert(label);
    #[cfg(target_os = "macos")]
    {
     // Monitor geometry uses the destination display's scale, which may differ
     // from the scale of a newly created window on the primary display.
     let scale = monitor.scale_factor();
     let position = monitor.position().to_logical::<f64>(scale);
     let size = monitor.size().to_logical::<f64>(scale);
     let current_scale = cover.scale_factor()?;
     if cover.outer_position()?.to_logical::<f64>(current_scale) != position {
      cover.set_position(position)?;
     }
     if cover.inner_size()?.to_logical::<f64>(current_scale) != size {
      cover.set_size(size)?;
     }
    }
    #[cfg(not(target_os = "macos"))]
    {
    if cover.outer_position()? != *monitor.position() { cover.set_position(*monitor.position())?; }
    if cover.inner_size()? != *monitor.size() { cover.set_size(*monitor.size())?; }
    }
    if !cover.is_visible()? { cover.show()?; }
   }
  }
 }
 for (label, cover) in app.windows() {
  if label.starts_with(COVER_PREFIX) && !wanted.contains(&label) { cover.destroy()?; }
 }
 Ok(())
}

fn apply(app:&AppHandle,state:&FinalFocusState)->Result<(),String>{
 // Called only on the UI thread; never hold the lease lock across window operations.
 let (phase, pause_hidden)={
  let mut lease=state.0.lock().map_err(|e|e.to_string())?;
  let phase=desired(lease.end,lease.pause_until,now());
  if phase==lease.phase {
   drop(lease);
   if phase==2 {
    if let Some(main)=app.get_webview_window("main"){sync_covers(app,&main,true).map_err(|e|e.to_string())?;}
   }
   return Ok(());
  }
  lease.phase=phase;
  if phase==0 {lease.end=0;lease.pause_until=0;}
  (phase, lease.pause_hidden)
 };
 state.1.store(phase==2,Ordering::SeqCst);
 if phase!=1 {if let Some(widget)=app.get_webview_window("pause"){let _=widget.hide();}}
 let window=app.get_webview_window("main").ok_or("main window not found")?;
 if phase!=2 {sync_covers(app,&window,false).map_err(|e|e.to_string())?;}
 if phase==2 {
  for label in ["ring","checkpoint","coaching"] {if let Some(w)=app.get_webview_window(label){let _=w.hide();}}
  window.show().map_err(|e|e.to_string())?;
  window.unminimize().map_err(|e|e.to_string())?;
  window.set_always_on_top(true).map_err(|e|e.to_string())?;
  #[cfg(target_os = "macos")]
  window.set_simple_fullscreen(true).map_err(|e|e.to_string())?;
  #[cfg(not(target_os = "macos"))]
  window.set_fullscreen(true).map_err(|e|e.to_string())?;
  window.set_focus().map_err(|e|e.to_string())?;
  sync_covers(app,&window,true).map_err(|e|e.to_string())?;
 } else {
  #[cfg(target_os = "macos")]
  window.set_simple_fullscreen(false).map_err(|e|e.to_string())?;
  #[cfg(not(target_os = "macos"))]
  window.set_fullscreen(false).map_err(|e|e.to_string())?;
  window.set_always_on_top(false).map_err(|e|e.to_string())?;
  if phase==1 {
    window.hide().map_err(|e|e.to_string())?;
    if !pause_hidden {if let Some(widget)=app.get_webview_window("pause") {widget.show().map_err(|e|e.to_string())?;}}
  } else {window.show().map_err(|e|e.to_string())?;}
 }
 Ok(())
}
fn update(app:&AppHandle,state:&FinalFocusState)->Result<(),String>{
 {let lease=state.0.lock().map_err(|e|e.to_string())?;if desired(lease.end,lease.pause_until,now())==lease.phase && lease.phase!=2{return Ok(())}}
 let handle=app.clone();let shared=state.clone();
 app.run_on_main_thread(move||{
  if let Err(error)=apply(&handle,&shared){
   if let Ok(mut lease)=shared.0.lock(){lease.phase=255;}
   eprintln!("final focus: {error}");
  }
 }).map_err(|e|e.to_string())
}
pub fn init(app:AppHandle)->FinalFocusState {
 let state=FinalFocusState::default();let shared=state.clone();
 thread::spawn(move||loop{let _=update(&app,&shared);thread::sleep(Duration::from_millis(500));});state
}
#[tauri::command]
pub fn sync_final_focus(window:tauri::WebviewWindow,app:AppHandle,state:tauri::State<'_,FinalFocusState>,end_ms:i64,pause_until_ms:i64)->Result<(),String>{
 crate::command_access::main_only(window.label())?;
 {let mut lease=state.0.lock().map_err(|e|e.to_string())?;let next_pause=pause_until_ms.max(0).min(end_ms.max(0));if lease.pause_until!=next_pause {lease.pause_hidden=false;}lease.end=end_ms.max(0);lease.pause_until=next_pause;}
 update(&app,&state)
}
#[derive(serde::Serialize)]
#[serde(rename_all="camelCase")]
pub struct PauseSnapshot { active:bool, end_ms:i64, pause_until_ms:i64 }
#[tauri::command]
pub fn get_final_pause(state:tauri::State<'_,FinalFocusState>)->Result<PauseSnapshot,String>{
 let lease=state.0.lock().map_err(|e|e.to_string())?;
 Ok(PauseSnapshot{active:desired(lease.end,lease.pause_until,now())==1,end_ms:lease.end,pause_until_ms:lease.pause_until})
}
pub fn hide_pause(app:&AppHandle)->Result<(),String>{
 if let Some(state)=app.try_state::<FinalFocusState>() {state.0.lock().map_err(|e|e.to_string())?.pause_hidden=true;}
 if let Some(window)=app.get_webview_window("pause"){window.hide().map_err(|e|e.to_string())?;}
 Ok(())
}
#[tauri::command]
pub fn hide_final_pause(app:AppHandle)->Result<(),String>{hide_pause(&app)}
#[derive(Clone,serde::Serialize)]
#[serde(rename_all="camelCase")]
struct ReturnEvent { at_ms:i64 }
#[tauri::command]
pub fn return_final_pause(app:AppHandle,state:tauri::State<'_,FinalFocusState>)->Result<(),String>{
 let at=now();
 {let mut lease=state.0.lock().map_err(|e|e.to_string())?;if desired(lease.end,lease.pause_until,at)!=1{return Ok(())}lease.pause_until=0;}
 app.emit_to("main","final-pause-returned",ReturnEvent{at_ms:at}).map_err(|e|e.to_string())?;
 update(&app,&state)
}
#[cfg(test)]
mod tests {
 use super::desired;
 #[test] fn expires_even_during_pause(){assert_eq!(desired(100,150,100),0);}
 #[test] fn resumes_at_deadline(){assert_eq!(desired(200,100,99),1);assert_eq!(desired(200,100,100),2);}
 #[test] fn inactive_does_not_guard_legacy(){assert_eq!(desired(0,0,1),0);}
}
