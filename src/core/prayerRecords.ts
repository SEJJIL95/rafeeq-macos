import {buildCompanionPlans,dayKey,prayerNames,type CompanionConfig,type Salah} from './companionModel';
import {zonedMidnight} from './timeZone';
export type PrayerPlace='mosque'|'home'|'other';
export const placeNames:Record<PrayerPlace,string>={mosque:'المسجد',home:'البيت',other:'مكان آخر'};
export interface PrayerDetails{caughtTakbir?:boolean;firstRow?:boolean;adhkar?:boolean;sunnah?:boolean;timing?:'on-time'|'makeup'}
export interface PrayerRecord extends PrayerDetails{key:string;dateKey:string;prayer:Salah;place:PrayerPlace;recordedAt:number;route?:{reservedMinutes:number;walkingMinutes:number}}
export type PrayerRecords=Record<string,PrayerRecord>;
export function readPrayerRecords(value:unknown):PrayerRecords{
 if(!value||typeof value!=='object')return {};
 return Object.fromEntries(Object.entries(value).filter(([key,v])=>{const r=v as PrayerRecord;return r&&r.key===key&&/^\d{4}-\d{2}-\d{2}$/.test(r.dateKey)&&Object.hasOwn(prayerNames,r.prayer)&&key===`${r.dateKey}:${r.prayer}`&&Object.hasOwn(placeNames,r.place)&&Number.isFinite(r.recordedAt)}).map(([key,v])=>{const r=v as PrayerRecord,route=r.route;return [key,{key:r.key,dateKey:r.dateKey,prayer:r.prayer,place:r.place,recordedAt:r.recordedAt,...(r.timing==='on-time'||r.timing==='makeup'?{timing:r.timing}:{}),...(typeof r.adhkar==='boolean'?{adhkar:r.adhkar}:{}),...(typeof r.sunnah==='boolean'?{sunnah:r.sunnah}:{}),...(typeof r.firstRow==='boolean'?{firstRow:r.firstRow}:{}),...(typeof r.caughtTakbir==='boolean'?{caughtTakbir:r.caughtTakbir}:{}),...(route&&Number.isFinite(route.reservedMinutes)&&route.reservedMinutes>=0&&route.reservedMinutes<=1440&&Number.isFinite(route.walkingMinutes)&&route.walkingMinutes>=0&&route.walkingMinutes<=240?{route}:{})}]}));
}
export function plansForDate(dateKey:string,c:CompanionConfig){const [year,month,day]=dateKey.split('-').map(Number);return buildCompanionPlans(new Date(+zonedMidnight({year,month,day},c.timeZone)+12*3600000),c).filter(p=>p.dateKey===dateKey)}
export function recentDays(now:Date,tz:string,count=7){const today=dayKey(now,tz);return Array.from({length:count},(_,i)=>{const date=new Date(today+'T12:00:00Z');date.setUTCDate(date.getUTCDate()-i);return date.toISOString().slice(0,10)})}
export function shiftDate(date:string,days:number){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
export function saturdayOf(date:string){return shiftDate(date,-((new Date(date+'T12:00:00Z').getUTCDay()+1)%7))}
export function calendarWeek(start:string){return Array.from({length:7},(_,i)=>shiftDate(start,i))}
export function validTrackingDate(value:unknown,today:string){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'1900-01-01'||value>today)return false;const date=new Date(value+'T12:00:00Z');return Number.isFinite(+date)&&date.toISOString().slice(0,10)===value}
export function makePrayerRecord(plan:ReturnType<typeof plansForDate>[number],place:PrayerPlace,at:number,previous?:PrayerRecord,details:PrayerDetails={}):PrayerRecord{
 return {key:plan.key,dateKey:plan.dateKey,prayer:plan.prayer,place,recordedAt:previous?.recordedAt??at,...(place==='mosque'&&typeof details.firstRow==='boolean'?{firstRow:details.firstRow}:{}),...(place==='mosque'&&typeof details.caughtTakbir==='boolean'?{caughtTakbir:details.caughtTakbir}:{}),...(typeof (details.adhkar??previous?.adhkar)==='boolean'?{adhkar:details.adhkar??previous?.adhkar}:{}),...(typeof (details.sunnah??previous?.sunnah)==='boolean'?{sunnah:details.sunnah??previous?.sunnah}:{}),...(details.timing||previous?.timing?{timing:details.timing||previous?.timing}:{}),route:previous?.place===place&&previous.route?previous.route:{reservedMinutes:place==='mosque'?Math.round((+plan.availableAgainAt-+plan.windDownAt)/60000):0,walkingMinutes:place==='mosque'?plan.mosque.travel+plan.mosque.returnMinutes:0}};
}
export function generalSummary(records:PrayerRecords,now:Date,c:CompanionConfig,start:string){
 const today=dayKey(now,c.timeZone),entries=Object.values(records).filter(r=>r.dateKey>=start&&r.dateKey<=today);
 const days=Math.max(0,Math.round((Date.parse(today+'T12:00Z')-Date.parse(start+'T12:00Z'))/86400000));
 const due=days*5+plansForDate(today,c).filter(p=>+p.adhanAt<=+now).length;
 let cursor=today,streak=0;const complete=(d:string)=>Object.keys(prayerNames).every(p=>records[`${d}:${p}`]&&records[`${d}:${p}`].timing!=='makeup');if(!complete(cursor))cursor=shiftDate(cursor,-1);
 while(cursor>=start&&complete(cursor)){streak++;cursor=shiftDate(cursor,-1)}
 return {confirmed:entries.length,due,streak};
}
export function routeEstimates(records:PrayerRecord[],c:CompanionConfig,distanceMeters:number|null){
 let minutes=0,walking=0;for(const r of records.filter(r=>r.place==='mosque')){const plan=r.route?null:plansForDate(r.dateKey,c).find(p=>p.key===r.key);minutes+=r.route?.reservedMinutes??(plan?Math.round((+plan.availableAgainAt-+plan.windDownAt)/60000):0);walking+=r.route?.walkingMinutes??(plan?plan.mosque.travel+plan.mosque.returnMinutes:0)}
 const distance=distanceMeters!==null&&Number.isFinite(distanceMeters)&&distanceMeters>0&&distanceMeters<=100000?distanceMeters:null;
 const meters=distance===null?null:records.filter(r=>r.place==='mosque').length*distance*2;
 return {minutes,walking,steps:meters===null?null:Math.round(meters/.7),kilometers:meters===null?null:meters/1000};
}
export function weekSummary(records:PrayerRecords,now:Date,c:CompanionConfig){
 const dates=calendarWeek(saturdayOf(dayKey(now,c.timeZone))),entries=Object.values(records).filter(r=>dates.includes(r.dateKey));
 const due=dates.flatMap(d=>plansForDate(d,c)).filter(p=>+p.adhanAt<=+now).length;
 return {confirmed:entries.length,mosque:entries.filter(r=>r.place==='mosque').length,home:entries.filter(r=>r.place==='home').length,other:entries.filter(r=>r.place==='other').length,unconfirmed:Math.max(0,due-entries.length)};
}

export function achievementCounts(records:PrayerRecords,start:string,today:string){let silver=0,gold=0;const dates=new Set(Object.values(records).filter(r=>r.dateKey>=start&&r.dateKey<=today).map(r=>r.dateKey));for(const date of dates){const prayers=Object.keys(prayerNames).map(prayer=>records[`${date}:${prayer}`]);if(prayers.every(p=>p&&p.timing!=='makeup')){if(prayers.every(prayer=>prayer.place==='mosque'))gold++;else silver++}}return {silver,gold}}
