use std::{collections::HashSet,fs::OpenOptions,io::Write,path::{Path,PathBuf}};
const MAX_BYTES:usize=1024*1024;
fn valid_date(value:&str)->bool{
 let b=value.as_bytes();if b.len()!=10||b[4]!=b'-'||b[7]!=b'-'||!b.iter().enumerate().all(|(i,c)|i==4||i==7||c.is_ascii_digit()){return false}
 let year=value[..4].parse::<u16>().unwrap_or(0);let month=value[5..7].parse::<u8>().unwrap_or(0);let day=value[8..].parse::<u8>().unwrap_or(0);
 (1900..=2200).contains(&year)&&(1..=12).contains(&month)&&(1..=31).contains(&day)
}
fn utc(value:&str)->bool{let b=value.as_bytes();b.len()==16&&b[8]==b'T'&&b[15]==b'Z'&&b.iter().enumerate().all(|(i,c)|i==8||i==15||c.is_ascii_digit())}
pub fn validate(content:&str)->Result<(),String>{
 let invalid=||"Invalid prayer calendar export".to_string();
 if content.len()>MAX_BYTES||!content.starts_with("BEGIN:VCALENDAR\r\n")||!content.ends_with("END:VCALENDAR\r\n")||content.replace("\r\n","").chars().any(|c|c=='\n'||c=='\r'||c=='\0'){return Err(invalid())}
 if content.split("\r\n").any(|line|line.len()>75){return Err(invalid())}
 let unfolded=content.replace("\r\n ","");let mut level=0;let mut ended=false;let mut headers=HashSet::new();let mut fields=HashSet::new();let mut count=0;
 for line in unfolded.split("\r\n").filter(|s|!s.is_empty()){
  if ended{return Err(invalid())}
  match line{
   "BEGIN:VCALENDAR" if level==0=>{level=1;continue},
   "BEGIN:VEVENT" if level==1=>{level=2;fields.clear();continue},
   "END:VEVENT" if level==2=>{for key in ["UID","DTSTAMP","DTSTART","DTEND","SUMMARY","TRANSP","STATUS","X-MICROSOFT-CDO-BUSYSTATUS","X-MICROSOFT-CDO-INTENDEDSTATUS"]{if !fields.contains(key){return Err(invalid())}}count+=1;level=1;continue},
   "END:VCALENDAR" if level==1&&count>0&&count<=450=>{if !headers.contains("VERSION")||!headers.contains("PRODID"){return Err(invalid())}ended=true;continue},
   _=>{}
  }
  let (name,value)=line.split_once(':').ok_or_else(invalid)?;
  if level==1{
   if !headers.insert(name){return Err(invalid())}
   match name{"VERSION" if value=="2.0"=>{},"PRODID" if value=="-//Rafeeq//Prayer Calendar//AR"=>{},"CALSCALE" if value=="GREGORIAN"=>{},"X-WR-CALNAME"|"X-WR-TIMEZONE" if !value.is_empty()=>{},_=>return Err(invalid())}
  }else if level==2{
   if !fields.insert(name){return Err(invalid())}
   match name{
    "UID" if !value.is_empty()&&value.len()<=200&&value.is_ascii()&&!value.bytes().any(|c|c.is_ascii_whitespace()||c.is_ascii_control())=>{},
    "DTSTAMP"|"DTSTART"|"DTEND" if utc(value)=>{},
    "SUMMARY" if !value.trim().is_empty()&&value.chars().count()<=160=>{},
    "TRANSP" if value=="OPAQUE"=>{},"STATUS" if value=="CONFIRMED"=>{},"CLASS" if value=="PUBLIC"||value=="PRIVATE"=>{},
    "X-MICROSOFT-CDO-BUSYSTATUS"|"X-MICROSOFT-CDO-INTENDEDSTATUS" if value=="BUSY"=>{},_=>return Err(invalid())
   }
  }else{return Err(invalid())}
 }
 if !ended{return Err(invalid())}Ok(())
}
pub fn save_to(directory:&Path,start:&str,end:&str,content:&str)->Result<PathBuf,String>{
 if !valid_date(start)||!valid_date(end)||end<start{return Err("Invalid export dates".into())}validate(content)?;
 if !directory.is_dir(){return Err("Downloads folder is unavailable".into())}
 for index in 0..1000{
  let suffix=if index==0{String::new()}else{format!(" ({})",index+1)};
  let path=directory.join(format!("rafeeq-calendar-{start}-to-{end}{suffix}.ics"));
  match OpenOptions::new().write(true).create_new(true).open(&path){
   Ok(mut file)=>{if file.write_all(content.as_bytes()).and_then(|_|file.sync_all()).is_err(){drop(file);let _=std::fs::remove_file(&path);return Err("Could not save calendar".into())}return Ok(path)},
   Err(error) if error.kind()==std::io::ErrorKind::AlreadyExists=>continue,
   Err(_)=>return Err("Could not save calendar".into())
  }
 }
 Err("Too many calendar files with this name".into())
}
pub fn save_backup(directory: &Path, content: &str) -> Result<String, String> {
    if content.is_empty() || content.len() > 8 * 1024 * 1024 {
        return Err("Invalid backup size".into());
    }
    for index in 1..=1000 {
        let name = if index == 1 { "rafeeq-backup.json".into() } else { format!("rafeeq-backup ({index}).json") };
        let path = directory.join(name);
        let mut file = match OpenOptions::new().write(true).create_new(true).open(&path) {
            Ok(file) => file,
            Err(error) if error.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(error) => return Err(error.to_string()),
        };
        if let Err(error) = file.write_all(content.as_bytes()).and_then(|_| file.sync_all()) {
            drop(file);
            let _ = std::fs::remove_file(&path);
            return Err(error.to_string());
        }
        return Ok(path.to_string_lossy().into_owned());
    }
    Err("Too many backup files".into())
}

pub fn reveal(path:&Path)->bool{
 #[cfg(target_os="windows")]{use std::os::windows::process::CommandExt;let Some(root)=std::env::var_os("SystemRoot")else{return false};let Some(parent)=path.parent()else{return false};std::process::Command::new(PathBuf::from(root).join("explorer.exe")).arg(parent).creation_flags(0x08000000).spawn().is_ok()}
 #[cfg(not(target_os="windows"))]{let _=path;false}
}
#[cfg(test)]mod tests{
 use super::*;
 fn sample()->String{["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Rafeeq//Prayer Calendar//AR","BEGIN:VEVENT","UID:test@local.rafeeq.companion","DTSTAMP:20261101T000000Z","DTSTART:20261102T023300Z","DTEND:20261102T031100Z","SUMMARY:Busy","TRANSP:OPAQUE","STATUS:CONFIRMED","X-MICROSOFT-CDO-BUSYSTATUS:BUSY","X-MICROSOFT-CDO-INTENDEDSTATUS:BUSY","END:VEVENT","END:VCALENDAR",""] .join("\r\n")}
 #[test]fn accepts_busy_exports_and_optional_visibility(){let c=sample();assert!(validate(&c).is_ok());for visibility in ["PUBLIC","PRIVATE"]{assert!(validate(&c.replace("STATUS:CONFIRMED",&format!("STATUS:CONFIRMED\r\nCLASS:{visibility}"))).is_ok())}}
 #[test]fn rejects_active_components_bad_framing_and_large_files(){let c=sample();for bad in [c.replace("SUMMARY:Busy","SUMMARY:Busy\r\nATTENDEE:mailto:other@example.com"),c.replace("SUMMARY:Busy","DESCRIPTION:extra"),c.replace("TRANSP:OPAQUE","TRANSP:TRANSPARENT"),c.replace("END:VEVENT","BEGIN:VALARM\r\nEND:VALARM\r\nEND:VEVENT"),c.replace("\r\n","\n"),"x".repeat(MAX_BYTES+1)]{assert!(validate(&bad).is_err())}}
 #[test]fn filenames_are_fixed_and_existing_files_are_never_overwritten(){let dir=std::env::temp_dir().join(format!("rafeeq-calendar-test-{}-{}",std::process::id(),std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));std::fs::create_dir(&dir).unwrap();let c=sample();let a=save_to(&dir,"2026-11-02","2026-11-08",&c).unwrap();let b=save_to(&dir,"2026-11-02","2026-11-08",&c).unwrap();assert_ne!(a,b);assert_eq!(std::fs::read_to_string(&a).unwrap(),c);for date in ["../escape","2026-11-02/evil","2026-00-02","2026-11-99"]{assert!(save_to(&dir,date,"2026-11-08",&c).is_err())}std::fs::remove_file(a).unwrap();std::fs::remove_file(b).unwrap();std::fs::remove_dir(dir).unwrap()}
}
