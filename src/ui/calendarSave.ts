import type {PrayerCalendar} from '../core/prayerCalendar';
export interface SavedCalendar {path?:string;folderOpened:boolean;browserDownload:boolean}
export async function saveCalendarFile(content:string,calendar:Pick<PrayerCalendar,'startDate'|'endDate'>):Promise<SavedCalendar>{
 if('__TAURI_INTERNALS__' in window){const {invoke}=await import('@tauri-apps/api/core');const result=await invoke<{path:string;folderOpened:boolean}>('save_prayer_calendar',{startDate:calendar.startDate,endDate:calendar.endDate,content});return {...result,browserDownload:false}}
 const url=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}));try{const link=document.createElement('a');link.href=url;link.download=`rafeeq-calendar-${calendar.startDate}-to-${calendar.endDate}.ics`;document.body.append(link);try{link.click()}finally{link.remove()}}catch(error){URL.revokeObjectURL(url);throw error}setTimeout(()=>URL.revokeObjectURL(url),10000);return {folderOpened:false,browserDownload:true};
}
