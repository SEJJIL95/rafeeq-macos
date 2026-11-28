import {prayerNames,type PrayerPlan} from './companionModel';
import {shiftDate,validTrackingDate,type PrayerRecords} from './prayerRecords';
export type MissedPrayers=Record<string,{at:number}>;
export function readMissedPrayers(value:unknown):MissedPrayers{
 if(!value||typeof value!=='object')return {};
 return Object.fromEntries(Object.entries(value).filter(([key,v])=>/^\d{4}-\d{2}-\d{2}:(fajr|dhuhr|asr|maghrib|isha)$/.test(key)&&v&&typeof v==='object'&&Number.isFinite((v as {at:number}).at)));
}
export function needsPrayerReview(plan:PrayerPlan,now:number,records:PrayerRecords,missed:MissedPrayers={}){return !!plan.endsAt&&now>=+plan.endsAt&&!records[plan.key]&&!missed[plan.key]}

export function canRegisterPrayer(plan:PrayerPlan,now:number,records:PrayerRecords,missed:MissedPrayers={}){return now>=+plan.adhanAt&&!records[plan.key]&&!missed[plan.key]}

// Derived from the tracking range, so moving its start or correcting a record
// immediately updates the queue without storing duplicate automatic flags.
export function effectiveMissedPrayers(records:PrayerRecords,explicit:MissedPrayers,start:string,today:string):MissedPrayers{
 const result:MissedPrayers=Object.fromEntries(Object.entries(explicit).filter(([key])=>!records[key]));
 if(!validTrackingDate(start,today))return result;
 for(let date=start;date<today;date=shiftDate(date,1)){
  for(const prayer of Object.keys(prayerNames)){
   const key=date+':'+prayer;
   if(!records[key]&&!result[key])result[key]={at:Date.parse(shiftDate(date,1)+'T00:00:00Z')};
  }
 }
 return result;
}
