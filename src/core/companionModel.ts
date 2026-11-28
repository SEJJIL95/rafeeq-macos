import {dateFormatter} from './dateFormatter';
import { calculateTodayAndTomorrow } from './engine';
import { EgyptianAdapter, resolveMethod } from './adapters';
import { buildMosquePlan } from './mosquePlan';
import { obligatoryPrayers, type Prayer } from './types';

export type Salah = Exclude<Prayer, 'sunrise'>;
export const prayerNames: Record<Salah,string> = {fajr:'الفجر',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'};
export interface Mosque {journeyMinutes?:number;id:string;name:string;travel:number;prepare:number;returnMinutes:number;congregation:number;iqamah:Record<Salah,number>}
export interface CompanionConfig {useCustomMosques?:boolean;simpleJourney?:{prepare:number;travel:number};notificationStyle?:"strict"|"legacy";strictFinalBackground?:"inherit"|"aurora18"|"soft8"|"arch16"|"horizon17"|"steps19";strictFinalBackgroundMotion?:boolean;strictFinalLiveBackground?:boolean;strictFinalExperimental?:boolean;strictFinalMethod?:"confirm"|"digits"|"word";strictFinalMinutes?:number;strictFinalDailyLimit?:number;strictMode?:boolean;strictStyle?:'classic'|'ring';strictForceMotion?:boolean;strictAttention?:'gentle'|'clear';version:1;timeFormat:"12h"|"24h";reflectionKind:"mixed"|"verse"|"thought";varyMessages:boolean;varyBackgrounds:boolean;city:string;latitude:number;longitude:number;timeZone:string;method:string;hanafi:boolean;lead:number;windDown:number;early:number;snooze:number;maxSnoozes:number;launchAtLogin:boolean;mosques:Mosque[];mosqueByPrayer:Record<Salah,string>;offsets:Record<Salah,number>}
const iqamah={fajr:15,dhuhr:15,asr:15,maghrib:5,isha:15};
export const defaultCompanionConfig:CompanionConfig={version:1,useCustomMosques:false,notificationStyle:"strict",strictMode:true,strictAttention:"gentle",strictForceMotion:true,strictStyle:"ring",strictFinalExperimental:true,strictFinalDailyLimit:4,timeFormat:'12h',reflectionKind:'mixed',varyMessages:true,varyBackgrounds:true,city:'الإسماعيلية',latitude:30.5938,longitude:32.2699,timeZone:'Africa/Cairo',method:'egyptian',hanafi:false,lead:15,windDown:5,early:0,snooze:2,maxSnoozes:2,launchAtLogin:false,mosques:[{id:'main',name:'المسجد الافتراضي',travel:3,prepare:2,returnMinutes:3,congregation:15,iqamah}],mosqueByPrayer:{fajr:'main',dhuhr:'main',asr:'main',maghrib:'main',isha:'main'},offsets:{fajr:0,dhuhr:0,asr:0,maghrib:0,isha:0}};
export interface PrayerPlan extends ReturnType<typeof buildMosquePlan> {key:string;prayer:Salah;mosque:Mosque;dateKey:string;endsAt?:Date}
export interface ResponseState {kind:'going'|'excuse'|'snoozed';until?:number;count:number;updatedAt:number;returnedAt?:number;place?:"mosque"|"home"|"other";confirmAfter?:number}
export type Responses=Record<string,ResponseState>;
export interface Activity {id:string;at:number;prayer:Salah;action:'going'|'excuse'|'snoozed';mosque:string;demo?:boolean}
export function validConfig(value:unknown):CompanionConfig|null {
  if(!value||typeof value!=='object')return null;
  const c=value as CompanionConfig;
  if(c.useCustomMosques!==undefined&&typeof c.useCustomMosques!=='boolean')return null;
  if(c.simpleJourney!==undefined&&(!c.simpleJourney||typeof c.simpleJourney!=='object'||!['prepare','travel'].every(key=>{const n=c.simpleJourney![key as 'prepare'|'travel'];return typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=120})))return null;
  if(c.notificationStyle!==undefined&&!["strict","legacy"].includes(c.notificationStyle))return null;
  if(c.strictFinalBackground!==undefined&&!['inherit','aurora18','soft8','arch16','horizon17','steps19'].includes(c.strictFinalBackground))return null;
  if(c.strictFinalBackgroundMotion!==undefined&&typeof c.strictFinalBackgroundMotion!=='boolean')return null;
  if(c.strictFinalLiveBackground!==undefined&&typeof c.strictFinalLiveBackground!=='boolean')return null;
  if(c.strictFinalExperimental!==undefined&&typeof c.strictFinalExperimental!=='boolean')return null;
  if(c.strictFinalMethod!==undefined&&!['confirm','digits','word'].includes(c.strictFinalMethod))return null;
  if(c.strictFinalMinutes!==undefined&&(!Number.isInteger(c.strictFinalMinutes)||c.strictFinalMinutes<1||c.strictFinalMinutes>5))return null;
  if(c.strictFinalDailyLimit!==undefined&&(!Number.isInteger(c.strictFinalDailyLimit)||c.strictFinalDailyLimit<0||c.strictFinalDailyLimit>10))return null;
  if(c.strictStyle!==undefined&&!['classic','ring'].includes(c.strictStyle))return null;
  if(c.strictMode!==undefined&&typeof c.strictMode!=='boolean')return null;
  if(c.strictForceMotion!==undefined&&typeof c.strictForceMotion!=='boolean')return null;
  if(c.strictAttention!==undefined&&!['gentle','clear'].includes(c.strictAttention))return null;
  const finite=(n:unknown,min:number,max:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
  if(c.version!==1||typeof c.city!=='string'||!c.city.trim()||!finite(c.latitude,-89,89)||!finite(c.longitude,-180,180))return null;
  try{dateFormatter('en',{timeZone:c.timeZone}).format()}catch{return null}
  if(!resolveMethod(c.method,c.hanafi)||typeof c.hanafi!=='boolean'||typeof c.launchAtLogin!=='boolean')return null;
  for(const n of [c.lead,c.windDown,c.early])if(!finite(n,0,120))return null;
  if(!finite(c.snooze,1,10)||!finite(c.maxSnoozes,0,10))return null;
  if(!Array.isArray(c.mosques)||!c.mosques.length||c.mosques.length>20)return null;
  const ids=new Set<string>();
  for(const m of c.mosques){if(!m||typeof m!=='object'||typeof m.id!=='string'||ids.has(m.id)||typeof m.name!=='string'||!m.name.trim())return null;ids.add(m.id);if(m.journeyMinutes!==undefined&&!finite(m.journeyMinutes,0,240))return null;for(const n of [m.travel,m.prepare,m.returnMinutes,m.congregation])if(!finite(n,0,120))return null;for(const p of obligatoryPrayers as Salah[])if(!finite(m.iqamah?.[p],0,90))return null;}
  for(const p of obligatoryPrayers as Salah[])if(!ids.has(c.mosqueByPrayer?.[p])||!finite(c.offsets?.[p],-30,30))return null;
  if(c.timeFormat!==undefined&&c.timeFormat!=="12h"&&c.timeFormat!=="24h")return null;
  if(c.reflectionKind!==undefined&&!["mixed","verse","thought"].includes(c.reflectionKind))return null;
  for(const key of ["varyMessages","varyBackgrounds"] as const)if(c[key]!==undefined&&typeof c[key]!=="boolean")return null;
  return {...c,...notificationMode(c.notificationStyle??"strict"),strictAttention:"gentle",strictForceMotion:true,timeFormat:c.timeFormat??"12h",reflectionKind:c.reflectionKind??"mixed",varyMessages:c.varyMessages??true,varyBackgrounds:c.varyBackgrounds??true};
}
export function dayKey(date:Date,tz:string){return dateFormatter('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(date)}
// Older single-mosque totals keep their total; split proportionally only when no explicit simple values exist.
export function customMosquesEnabled(c:CompanionConfig){return c.useCustomMosques??c.mosques.length>1}
export function simpleJourney(c:CompanionConfig):{prepare:number;travel:number}{
 if(c.simpleJourney)return c.simpleJourney;
 return mosqueJourney(c.mosques[0]);
}
export function mosqueJourney(m:Mosque):{prepare:number;travel:number}{
 if(m.journeyMinutes===undefined)return {prepare:m.prepare,travel:m.travel};
 const total=m.journeyMinutes,old=m.prepare+m.travel;
 const prepare=Math.max(0,total-120,Math.min(120,total,old>0?Math.round(total*m.prepare/old):Math.min(2,total)));
 return {prepare,travel:total-prepare};
}
export function mosqueForPrayer(c:CompanionConfig,prayer:Salah):Mosque{
 if(customMosquesEnabled(c)){const m=c.mosques.find(m=>m.id===c.mosqueByPrayer[prayer])||c.mosques[0];return {...m,...mosqueJourney(m),journeyMinutes:undefined}}
 const journey=simpleJourney(c);return {...c.mosques[0],...journey,name:'المسجد الافتراضي',journeyMinutes:undefined,returnMinutes:journey.travel};
}
export function buildCompanionPlans(now:Date,c:CompanionConfig):PrayerPlan[]{
  const coords={latitude:c.latitude,longitude:c.longitude};
  const params=(resolveMethod(c.method,c.hanafi)||EgyptianAdapter).resolve(coords);
  params.manualOffsets={...params.manualOffsets,...c.offsets};
  const days=calculateTodayAndTomorrow(now,coords,params,c.timeZone);
  return [days.today,days.tomorrow].flatMap(day=>(obligatoryPrayers as Salah[]).flatMap(prayer=>{
    const adhan=day.times[prayer];if(!adhan)return[];
    const mosque=mosqueForPrayer(c,prayer);
    const plan=buildMosquePlan({adhan,preparationMinutes:mosque.prepare,travelMinutes:mosque.travel,arriveEarlyMinutes:customMosquesEnabled(c)?c.early:0,windDownMinutes:c.lead,iqamahOffsetMinutes:mosque.iqamah[prayer],congregationMinutes:mosque.congregation,returnMinutes:mosque.returnMinutes});
    const following={fajr:'sunrise',dhuhr:'asr',asr:'maghrib',maghrib:'isha',isha:'fajr'} as const;
    const endsAt=prayer==='isha'?(day===days.today?days.tomorrow.times.fajr:undefined):day.times[following[prayer]];
    return[{...plan,mosque,prayer,endsAt:endsAt??undefined,dateKey:dayKey(adhan,c.timeZone),key:`${dayKey(adhan,c.timeZone)}:${prayer}`}];
  }));
}
export function nextStep(plan:PrayerPlan,now:number){
  if(now<+plan.windDownAt)return{label:'تبدأ التهيئة بعد',at:+plan.windDownAt,phase:'free',progress:0};
  if(now<+plan.stopWorkAt)return{label:'متبقي للقيام والاستعداد',at:+plan.stopWorkAt,phase:'wind-down',progress:(now-+plan.windDownAt)/Math.max(1,+plan.stopWorkAt-+plan.windDownAt)};
  if(now<+plan.arriveAt)return{label:'متبقي للاستعداد والوصول للمسجد',at:+plan.arriveAt,phase:'prepare',progress:(now-+plan.stopWorkAt)/Math.max(1,+plan.arriveAt-+plan.stopWorkAt)};
  if(now<+plan.latestLeaveHomeAt)return{label:'آخر مغادرة للحاق بالإقامة بعد',at:+plan.latestLeaveHomeAt,phase:'leave',progress:1};
  if(now<+plan.estimatedIqamahAt)return{label:'متبقي للإقامة التقديرية',at:+plan.estimatedIqamahAt,phase:'late',progress:1};
  return{label:'انتهى موعد الإقامة التقديري',at:now,phase:'expired',progress:1};
}
export function interventionDue(plan:PrayerPlan,now:number,response?:ResponseState){
  if(response?.kind==='going'||response?.kind==='excuse')return false;
  if(now<+plan.stopWorkAt||now>=+plan.estimatedIqamahAt)return false;
  return response?.kind!=='snoozed'||now>=(response.until||0);
}
export function snoozeResponse(plan:PrayerPlan,now:number,c:CompanionConfig,previous?:ResponseState):ResponseState|null{
  const count=previous?.count||0;
  if(count>=c.maxSnoozes||now>=+plan.latestStopWorkAt)return null;
  const until=Math.min(now+c.snooze*60000,+plan.latestStopWorkAt);
  if(until<=now)return null;
  return{kind:'snoozed',until,count:count+1,updatedAt:now};
}
export function minuteInDay(date:Date,tz:string){const parts=dateFormatter('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);return Number(parts.find(p=>p.type==='hour')?.value)*60+Number(parts.find(p=>p.type==='minute')?.value)}

export function notificationMode(style:"strict"|"legacy"){return {notificationStyle:style,strictMode:style==="strict",strictStyle:"ring" as const,strictFinalExperimental:style==="strict"}}
