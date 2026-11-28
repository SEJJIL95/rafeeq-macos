// Give caption and taskbar separate icons rendered at their actual Windows DPI sizes.
#[cfg(target_os="windows")]
pub fn apply(window: &tauri::WebviewWindow) {
 use std::{collections::HashMap,sync::{Mutex,OnceLock},ffi::c_void};
 #[link(name="user32")]
 extern "system" {
  fn GetDpiForWindow(hwnd:*mut c_void)->u32;
  fn GetSystemMetricsForDpi(index:i32,dpi:u32)->i32;
  fn CreateIconFromResourceEx(data:*mut u8,len:u32,icon:i32,version:u32,width:i32,height:i32,flags:u32)->*mut c_void;
  fn SendMessageW(hwnd:*mut c_void,msg:u32,wparam:usize,lparam:isize)->isize;
 }
 // Cached handles remain valid for the process lifetime, including when the window hides.
 static ICONS:OnceLock<Mutex<HashMap<i32,usize>>>=OnceLock::new();
 let Ok(hwnd)=window.hwnd() else{return};
 unsafe {
  let dpi=GetDpiForWindow(hwnd.0).max(96);
  let sizes=[(0,GetSystemMetricsForDpi(49,dpi).max(16)),(1,GetSystemMetricsForDpi(11,dpi).max(32))]; // ICON_SMALL / ICON_BIG
  let frames:[(i32,&[u8]);8]=[
   (16,include_bytes!("../icons/window/16.png")),(20,include_bytes!("../icons/window/20.png")),
   (24,include_bytes!("../icons/window/24.png")),(28,include_bytes!("../icons/window/28.png")),
   (32,include_bytes!("../icons/window/32.png")),(40,include_bytes!("../icons/window/40.png")),
   (48,include_bytes!("../icons/window/48.png")),(64,include_bytes!("../icons/window/64.png"))];
  let Ok(mut cache)=ICONS.get_or_init(||Mutex::new(HashMap::new())).lock() else{return};
  for (kind,wanted) in sizes {
  let icon=*cache.entry(wanted).or_insert_with(||{
   let (_,bytes)=frames.iter().min_by_key(|(size,_)|(size-wanted).abs()).unwrap();
   let mut data=bytes.to_vec();
   CreateIconFromResourceEx(data.as_mut_ptr(),data.len() as u32,1,0x00030000,wanted,wanted,0) as usize
  });
  if icon!=0 {SendMessageW(hwnd.0,0x0080,kind,icon as isize);} // WM_SETICON
  }
 }
}
#[cfg(not(target_os="windows"))]
pub fn apply(_: &tauri::WebviewWindow) {}
