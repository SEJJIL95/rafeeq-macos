mod startup_policy;
mod startup_commands;
mod window_icon;
mod calendar_file;
mod command_access;
mod reminder_window;
mod go_hint;
mod startup;
mod final_focus;
mod runtime_scheduler;

use tauri::{
  menu::{Menu, MenuItem},
  tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
  AppHandle, Manager, WindowEvent, Emitter,
};


use runtime_scheduler::{init_scheduler, sync_runtime_schedule, RuntimeSchedulePayload, RuntimeSchedulerState};

#[tauri::command]
async fn save_prayer_calendar(window:tauri::WebviewWindow,app:AppHandle,start_date:String,end_date:String,content:String)->Result<serde_json::Value,String>{
 command_access::main_only(window.label())?;
 let directory=app.path().download_dir().map_err(|_|"Downloads folder is unavailable".to_string())?;
 tauri::async_runtime::spawn_blocking(move || -> Result<serde_json::Value,String>{let path=calendar_file::save_to(&directory,&start_date,&end_date,&content)?;let folder_opened=calendar_file::reveal(&path);Ok(serde_json::json!({"path":path.to_string_lossy(),"folderOpened":folder_opened}))}).await.map_err(|_|"Could not finish calendar export".to_string())?
}

#[tauri::command]
async fn save_data_backup(window: tauri::WebviewWindow, app: AppHandle, content: String) -> Result<String, String> {
    command_access::main_only(window.label())?;
    let directory = app.path().download_dir().map_err(|e| e.to_string())?;
    tauri::async_runtime::spawn_blocking(move || calendar_file::save_backup(&directory, &content))
        .await.map_err(|e| e.to_string())?
}

#[tauri::command]
fn open_backup_folder(window: tauri::WebviewWindow, app: AppHandle) -> Result<(), String> {
    command_access::main_only(window.label())?;
    let directory = app.path().download_dir().map_err(|e| e.to_string())?;
    if calendar_file::reveal(&directory.join("rafeeq-backup.json")) { Ok(()) }
    else { Err("Could not open Downloads".into()) }
}

#[tauri::command]
fn show_main(app: AppHandle) -> Result<(), String> {
  let window = app.get_webview_window("main").ok_or("main window not found")?;
  window.unminimize().map_err(|e| e.to_string())?;
  window.show().map_err(|e| e.to_string())?;
  window.set_focus().map_err(|e| e.to_string())
}

#[tauri::command]
fn hide_main(app: AppHandle) -> Result<(), String> {
  if final_focus::blocked(&app) { return Ok(()); }
  let window = app.get_webview_window("main").ok_or("main window not found")?;
  window.hide().map_err(|e| e.to_string())
}

#[tauri::command]
fn show_widget(app: AppHandle) -> Result<(), String> {
  let window = app.get_webview_window("widget").ok_or("widget window not found")?;
  window.set_always_on_top(false).map_err(|e| e.to_string())?;
  window.show().map_err(|e| e.to_string())
}

#[tauri::command]
fn hide_widget(app: AppHandle) -> Result<(), String> {
  let window = app.get_webview_window("widget").ok_or("widget window not found")?;
  window.hide().map_err(|e| e.to_string())
}

#[tauri::command]
fn toggle_widget(app: AppHandle) -> Result<(), String> {
  let window = app.get_webview_window("widget").ok_or("widget window not found")?;
  if window.is_visible().map_err(|e| e.to_string())? {
    window.hide().map_err(|e| e.to_string())
  } else {
    window.set_always_on_top(false).map_err(|e| e.to_string())?;
    window.show().map_err(|e| e.to_string())
  }
}

#[tauri::command]
fn set_reminder_widget(app: AppHandle, variant: String, visible: bool) -> Result<(), String> {
  if variant != "ring" { return Err("unsupported timer variant".into()); }
  let label = "ring";
  let window = app.get_webview_window(label).ok_or("reminder window not found")?;
  if !visible { if let Some(hint) = app.get_webview_window("go-hint") { let _ = hint.hide(); } }
  if visible { reminder_window::show(&window) } else { window.hide().map_err(|e| e.to_string()) }
}
#[tauri::command]
fn set_coaching_bubble(app: AppHandle, variant: String, visible: bool, shape: Option<String>) -> Result<(), String> {
  let bubble = app.get_webview_window("coaching").ok_or("coaching window not found")?;
  if !visible { return bubble.hide().map_err(|e| e.to_string()); }
  if variant != "ring" { return Err("unsupported timer variant".into()); }
  let anchor = app.get_webview_window("ring").ok_or("timer not found")?;
  if !anchor.is_visible().map_err(|e| e.to_string())? { return bubble.hide().map_err(|e| e.to_string()); }
  let p = anchor.outer_position().map_err(|e| e.to_string())?;
  let a = anchor.outer_size().map_err(|e| e.to_string())?;
  let scale = anchor.scale_factor().map_err(|e| e.to_string())?;
  let attached = shape.as_deref() == Some("tongue");
  let width = if attached { a.width as f64 / scale + 12.0 } else { (a.width as f64 / scale + 24.0).clamp(220.0, 320.0) };
  let height = if attached && width < 232.0 { 144.0 } else { 112.0 };
  let desired = tauri::PhysicalSize::new((width * scale).round() as u32, (height * scale).round() as u32);
  if bubble.outer_size().map_err(|e| e.to_string())? != desired { bubble.set_size(desired).map_err(|e| e.to_string())?; }
  let b = desired;
  if let Some(m) = anchor.current_monitor().map_err(|e| e.to_string())? {
    let area = m.work_area();
    let min_x = area.position.x; let min_y = area.position.y;
    let max_x = (min_x + area.size.width as i32 - b.width as i32).max(min_x);
    let max_y = (min_y + area.size.height as i32 - b.height as i32).max(min_y);
    let x = (p.x + a.width as i32 - b.width as i32 + if attached { (6.0 * scale) as i32 } else { 0 }).clamp(min_x, max_x);
    let gap = if attached { -((2.0 * scale).round() as i32) } else { (4.0 * scale) as i32 };
    let above = p.y - b.height as i32 - gap;
    let y = if above >= min_y { above } else { p.y + a.height as i32 + gap }.clamp(min_y, max_y);
    let _ = bubble.eval(if above >= min_y { "document.documentElement.dataset.bubbleSide='above'" } else { "document.documentElement.dataset.bubbleSide='below'" });
    bubble.set_position(tauri::PhysicalPosition::new(x,y)).map_err(|e| e.to_string())?;
  }
  bubble.set_ignore_cursor_events(true).map_err(|e| e.to_string())?;
  let was_visible = bubble.is_visible().map_err(|e| e.to_string())?;
  reminder_window::show(&bubble)?;
  if !was_visible { bubble.emit("coaching-presented", ()).map_err(|e| e.to_string())?; }
  Ok(())
}

#[tauri::command]
fn set_go_hint(app: AppHandle, visible: bool, progress: f64, message: String) -> Result<(), String> {
  let hint = app.get_webview_window("go-hint").ok_or("go hint not found")?;
  let anchor = app.get_webview_window("ring").ok_or("timer not found")?;
  let visible = visible && anchor.is_visible().map_err(|e| e.to_string())? && !final_focus::blocked(&app);
  let amount = if progress.is_finite() { progress.clamp(0.0, 1.0) } else { 0.0 };
  hint.emit("go-hint-state", serde_json::json!({"visible":visible,"progress":amount,"message":message})).map_err(|e| e.to_string())?;
  if !visible { return hint.hide().map_err(|e| e.to_string()); }
  let p = anchor.outer_position().map_err(|e| e.to_string())?;
  let a = anchor.outer_size().map_err(|e| e.to_string())?;
  let scale = anchor.scale_factor().map_err(|e| e.to_string())?;
  let size = tauri::PhysicalSize::new((235.0 * scale).round() as u32, (56.0 * scale).round() as u32);
  hint.set_size(size).map_err(|e| e.to_string())?;
  if let Some(m) = anchor.current_monitor().map_err(|e| e.to_string())? {
    let area = m.work_area(); let gap = (10.0 * scale).round() as i32;
    let (x,y) = go_hint::position(p.x,p.y,a.height as i32,size.width as i32,size.height as i32,gap,
      (area.position.x,area.position.y,area.size.width as i32,area.size.height as i32));
    hint.set_position(tauri::PhysicalPosition::new(x,y)).map_err(|e| e.to_string())?;
  }
  hint.set_ignore_cursor_events(true).map_err(|e| e.to_string())?;
  hint.show().map_err(|e| e.to_string())
}

#[tauri::command]
fn set_ring_checkpoint(app: AppHandle, visible: bool) -> Result<(), String> {
  let window = app.get_webview_window("checkpoint").ok_or("checkpoint not found")?;
  if visible { window.center().map_err(|e| e.to_string())?; window.show().map_err(|e| e.to_string())?; window.set_focus().map_err(|e| e.to_string()) } else { window.hide().map_err(|e| e.to_string()) }
}

#[tauri::command]
fn quit_app(app: AppHandle) {
  app.exit(0);
}

#[tauri::command]
fn start_focus_mode(app: AppHandle) -> Result<(), String> {
  start_focus_mode_impl(&app)
}

#[tauri::command]
fn end_focus_mode(app: AppHandle) -> Result<(), String> {
  if final_focus::blocked(&app) { return Ok(()); }
  end_focus_mode_impl(&app)
}

#[tauri::command]
fn sync_runtime_schedule_command(
  window: tauri::WebviewWindow,
  state: tauri::State<'_, RuntimeSchedulerState>,
  payload: RuntimeSchedulePayload,
) -> Result<(), String> {
  command_access::main_only(window.label())?;
  sync_runtime_schedule(state, payload)
}

fn start_focus_mode_impl(app: &AppHandle) -> Result<(), String> {
  let window = app.get_webview_window("main").ok_or("main window not found")?;
  window.show().map_err(|e| e.to_string())?;
  window.set_always_on_top(true).map_err(|e| e.to_string())?;
  window.set_fullscreen(true).map_err(|e| e.to_string())?;
  window.set_focus().map_err(|e| e.to_string())
}

fn end_focus_mode_impl(app: &AppHandle) -> Result<(), String> {
  let window = app.get_webview_window("main").ok_or("main window not found")?;
  window.set_fullscreen(false).map_err(|e| e.to_string())?;
  window.set_always_on_top(false).map_err(|e| e.to_string())?;
  window.show().map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  let builder = tauri::Builder::default();
  #[cfg(desktop)]
  let builder = builder.plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
    // A repeated Windows autostart is silent; a manual launch brings the running app forward.
    if !startup::background_start(args.into_iter().map(std::ffi::OsString::from)) {
      let _ = show_main(app.clone());
    }
  }));
  builder
    .plugin(tauri_plugin_notification::init())
    .plugin(tauri_plugin_autostart::init(
      tauri_plugin_autostart::MacosLauncher::LaunchAgent,
      Some(vec![startup::AUTOSTART_ARG]),
    ))
    .plugin(tauri_plugin_shell::init())

    .invoke_handler(tauri::generate_handler![
      startup_commands::startup_status,
      startup_commands::sync_startup_setting,
      save_prayer_calendar,
      save_data_backup,
      open_backup_folder,
      show_main,
      hide_main,
      show_widget,
      hide_widget,
      toggle_widget,
      quit_app,
      final_focus::sync_final_focus,
      final_focus::get_final_pause,
      final_focus::return_final_pause,
      final_focus::hide_final_pause,
      start_focus_mode,
      end_focus_mode,
      sync_runtime_schedule_command,
      set_reminder_widget,
      set_ring_checkpoint,
      set_go_hint,
      set_coaching_bubble
    ])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      app.manage(init_scheduler(app.handle().clone()));
      app.manage(final_focus::init(app.handle().clone()));
      build_tray(app.handle())?;
      if !startup::background_start(std::env::args_os().skip(1)) {
        show_main(app.handle().clone()).map_err(std::io::Error::other)?;
      }
      if let Some(window) = app.get_webview_window("pause") {
        if let Ok(Some(monitor)) = window.primary_monitor() {
          let area = monitor.work_area(); let size = window.outer_size()?;
          let _ = window.set_position(tauri::PhysicalPosition::new(area.position.x + area.size.width as i32 - size.width as i32 - 16, area.position.y + area.size.height as i32 - size.height as i32 - 12));
        }
        let handle = app.handle().clone();
        window.on_window_event(move |event| { if let WindowEvent::CloseRequested { api, .. } = event { api.prevent_close(); let _ = final_focus::hide_pause(&handle); } });
      }

      for label in ["ring", "checkpoint"] {
        if let Some(window) = app.get_webview_window(label) {
          if label == "ring" { if let Ok(Some(monitor)) = window.primary_monitor() { let area = monitor.work_area(); let size = window.outer_size()?; let _ = window.set_position(tauri::PhysicalPosition::new(area.position.x + area.size.width as i32 - size.width as i32 - 16, area.position.y + area.size.height as i32 - size.height as i32 - 12)); } }
          window.on_window_event(|event| { if let WindowEvent::CloseRequested { api, .. } = event { api.prevent_close(); } });
        }
      }

      if let Some(window) = app.get_webview_window("main") {
        window.set_title(&format!("رفيق — {} Beta", app.package_info().version))?;
        window_icon::apply(&window);
        let window_to_hide = window.clone();
        window.on_window_event(move |event| {
          if let WindowEvent::ScaleFactorChanged { .. } = event { window_icon::apply(&window_to_hide); }
          if let WindowEvent::Resized(_) = event {
            if final_focus::blocked(window_to_hide.app_handle()) && window_to_hide.is_minimized().unwrap_or(false) {
              let _ = window_to_hide.unminimize();
              let _ = window_to_hide.set_focus();
            }
          }
          if let WindowEvent::CloseRequested { api, .. } = event {
            api.prevent_close();
            if final_focus::blocked(window_to_hide.app_handle()) { return; }
            let _ = window_to_hide.set_fullscreen(false);
            let _ = window_to_hide.set_always_on_top(false);
            let _ = window_to_hide.hide();
          }
        });
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
  let show = MenuItem::with_id(app, "show", "فتح رفيق", true, None::<&str>)?;
  let hide = MenuItem::with_id(app, "hide", "إخفاء النافذة", true, None::<&str>)?;
  let quit = MenuItem::with_id(app, "quit", "خروج", true, None::<&str>)?;
  let about = MenuItem::with_id(app, "about", "عن رفيق", true, None::<&str>)?;
  let menu = Menu::with_items(app, &[&show, &hide, &about, &quit])?;

  TrayIconBuilder::with_id("main-tray")
    .tooltip("رفيق")
    .icon(tauri::image::Image::new_owned(include_bytes!("../icons/window/tray-32.rgba").to_vec(),32,32))
    .menu(&menu)
    .show_menu_on_left_click(false)
    .on_menu_event(|app, event| match event.id.as_ref() {
      "show" => {
        let _ = show_main(app.clone());
      }
      "hide" => {
        if final_focus::blocked(app) { return; }
        if let Some(window) = app.get_webview_window("main") {
          let _ = window.hide();
        }
      }
      "about" => {
        if final_focus::blocked(app) { return; }
        if show_main(app.clone()).is_ok() {
          if let Some(window) = app.get_webview_window("main") { let _ = window.emit("rafeeq-open-about", ()); }
        }
      }
      "quit" => app.exit(0),
      _ => {}
    })
    .on_tray_icon_event(|tray, event| {
      if let TrayIconEvent::Click {
        button: MouseButton::Left,
        button_state: MouseButtonState::Up,
        ..
      } = event
      {
        let app = tray.app_handle();
        if let Some(window) = app.get_webview_window("main") {
          if window.is_visible().unwrap_or(false) {
            if final_focus::blocked(app) { return; }
            let _ = window.hide();
          } else {
            let _ = show_main(app.clone());
          }
        }
      }
    })
    .build(app)?;
  Ok(())
}

