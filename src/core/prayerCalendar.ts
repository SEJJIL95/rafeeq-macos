import {dayKey,prayerNames,validConfig,type CompanionConfig,type PrayerPlan,type Salah} from './companionModel';
import {plansForDate,shiftDate} from './prayerRecords';
import {obligatoryPrayers} from './types';
export type CalendarVisibility='default'|'private'|'public';
export type CalendarTitleMode='prayer'|'busy'|'custom';
export interface CalendarOptions {startDate:string;prayers:Salah[];includeWindDown:boolean;days?:number;visibility?:CalendarVisibility;titleMode?:CalendarTitleMode;customTitle?:string;customWindow?:{before:number;after:number}}
export interface CalendarBlock {key:string;prayer:Salah;start:Date;end:Date}
export interface PrayerCalendar {startDate:string;endDate:string;blocks:CalendarBlock[];timeZone:string;includeWindDown:boolean;days:number;visibility:CalendarVisibility;titleMode:CalendarTitleMode;customTitle:string}
export function buildPrayerCalendar(config:CompanionConfig,now:Date,options:CalendarOptions):PrayerCalendar{
 const c=validConfig(config);if(!c||!Number.isFinite(+now))throw Error('راجع إعدادات المكان والمواقيت المحفوظة أولًا.');
 const days=options.days??7,visibility=options.visibility??'default',titleMode=options.titleMode??'prayer',customTitle=(options.customTitle??'').trim();
 if(!Number.isInteger(days)||days<1||days>90)throw Error('اختار مدة من يوم إلى ٩٠ يومًا.');
 if(!['default','private','public'].includes(visibility)||!['prayer','busy','custom'].includes(titleMode))throw Error('راجع عنوان الموعد وخصوصيته.');
 if(titleMode==='custom'&&(!customTitle||customTitle.length>80||/[\u0000-\u001f\u007f]/.test(customTitle)))throw Error('اكتب عنوانًا من ١ إلى ٨٠ حرفًا في سطر واحد.');
 const custom=options.customWindow;
 if(custom&&(![custom.before,custom.after].every(n=>Number.isInteger(n)&&n>=0&&n<=180)||custom.before+custom.after===0))throw Error('اضبط الحجز من صفر إلى ١٨٠ دقيقة قبل الأذان وبعده، بإجمالي دقيقة واحدة على الأقل.');
 const today=dayKey(now,c.timeZone),date=options.startDate;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T12:00:00Z'))||new Date(date+'T12:00:00Z').toISOString().slice(0,10)!==date||date<today||date>shiftDate(today,90))throw Error('اختار بداية من النهارده وحتى ٩٠ يومًا قادمًا.');
 if(!Array.isArray(options.prayers)||!options.prayers.length||options.prayers.some(p=>!(obligatoryPrayers as readonly string[]).includes(p)))throw Error('اختار صلاة واحدة على الأقل.');
 const selected=(obligatoryPrayers as Salah[]).filter(p=>options.prayers.includes(p)),blocks:CalendarBlock[]=[];
 for(let i=0;i<days;i++){
  const dateKey=shiftDate(date,i),plans=plansForDate(dateKey,c);
  for(const prayer of selected){
   const p:PrayerPlan|undefined=plans.find(p=>p.prayer===prayer);
   if(!p)throw Error('بعض مواقيت الفترة غير متاحة؛ راجع المكان وطريقة الحساب قبل التصدير.');
   const start=custom?new Date(+p.adhanAt-custom.before*60000):options.includeWindDown?p.windDownAt:p.stopWorkAt;
   const end=custom?new Date(+p.adhanAt+custom.after*60000):p.availableAgainAt;
   if(!Number.isFinite(+start)||!Number.isFinite(+end)||+end<=+start)throw Error('فترة الصلاة غير صالحة؛ راجع المدد المحفوظة.');
   // Preserve an ongoing block, but never export completed appointments from today.
   if(+end>+now)blocks.push({key:p.key,prayer,start:new Date(start),end:new Date(end)});
  }
 }
 blocks.sort((a,b)=>+a.start-+b.start);
 return {startDate:date,endDate:shiftDate(date,days-1),blocks,timeZone:c.timeZone,includeWindDown:options.includeWindDown,days,visibility,titleMode,customTitle};
}
export function calendarEventTitle(calendar:Pick<PrayerCalendar,'titleMode'|'customTitle'>,prayer:Salah){return calendar.titleMode==='busy'?'Busy':calendar.titleMode==='custom'?calendar.customTitle:`صلاة ${prayerNames[prayer]}`}
function utc(date:Date){if(!Number.isFinite(+date))throw Error('التاريخ غير صالح.');return date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z')}
function text(value:string){return value.replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,')}
// Fold at 75 UTF-8 octets, without splitting Arabic characters (RFC 5545 §3.1).
export function foldCalendarLine(value:string){const lines:string[]=[];let line='',size=0;const encoder=new TextEncoder();for(const ch of value){const bytes=encoder.encode(ch).length;if(size+bytes>75){lines.push(line);line=' ';size=1}line+=ch;size+=bytes}lines.push(line);return lines.join('\r\n')}
export function serializePrayerCalendar(calendar:PrayerCalendar,calendarId:string,generatedAt:Date):string{
 if(!/^[a-zA-Z0-9-]{1,80}$/.test(calendarId))throw Error('تعذر تجهيز معرّف ملف التقويم.');
 if(!['default','private','public'].includes(calendar.visibility)||!['prayer','busy','custom'].includes(calendar.titleMode)||(calendar.titleMode==='custom'&&(!calendar.customTitle.trim()||calendar.customTitle.length>80||/[\u0000-\u001f\u007f]/.test(calendar.customTitle))))throw Error('راجع عنوان الموعد وخصوصيته.');
 const stamp=utc(generatedAt),lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Rafeeq//Prayer Calendar//AR','CALSCALE:GREGORIAN','X-WR-CALNAME:'+text(calendar.titleMode==='prayer'?'مواعيد الصلاة':'الأوقات المحجوزة'),'X-WR-TIMEZONE:'+text(calendar.timeZone)];
 for(const block of calendar.blocks){
  if(!/^\d{4}-\d{2}-\d{2}:(fajr|dhuhr|asr|maghrib|isha)$/.test(block.key)||!Object.hasOwn(prayerNames,block.prayer)||+block.end<=+block.start)throw Error('موعد الصلاة غير صالح.');
  lines.push('BEGIN:VEVENT',`UID:${calendarId}-${block.key.replace(':','-')}@local.rafeeq.companion`,`DTSTAMP:${stamp}`,`DTSTART:${utc(block.start)}`,`DTEND:${utc(block.end)}`,'SUMMARY:'+text(calendarEventTitle(calendar,block.prayer)),'TRANSP:OPAQUE','STATUS:CONFIRMED',...(calendar.visibility==='default'?[]:['CLASS:'+calendar.visibility.toUpperCase()]),'X-MICROSOFT-CDO-BUSYSTATUS:BUSY','X-MICROSOFT-CDO-INTENDEDSTATUS:BUSY','END:VEVENT');
 }
 lines.push('END:VCALENDAR');return lines.map(foldCalendarLine).join('\r\n')+'\r\n';
}
