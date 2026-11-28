import {dateFormatter} from './dateFormatter';
import {type CompanionConfig} from './companionModel';
export function formatClockMinute(minutes:number,format:CompanionConfig['timeFormat']){
 const hours=Math.floor(minutes/60)%24,minute=String(minutes%60).padStart(2,'0');
 if(format==='24h')return `${String(Math.floor(minutes/60)).padStart(2,'0')}:${minute}`;
 return `${hours%12||12}:${minute} ${hours<12?'صباحًا':'مساءً'}`;
}
export function formatClock(date:Date,c:Pick<CompanionConfig,'timeZone'|'timeFormat'>){
 const parts=dateFormatter('en-GB',{timeZone:c.timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);
 return formatClockMinute(Number(parts.find(p=>p.type==='hour')?.value)*60+Number(parts.find(p=>p.type==='minute')?.value),c.timeFormat);
}
