import {it,expect} from 'vitest';
import {readPrayerRecords,achievementCounts,weekSummary,plansForDate,saturdayOf,calendarWeek,generalSummary,makePrayerRecord,routeEstimates,validTrackingDate,type PrayerRecords} from './prayerRecords';
import {defaultCompanionConfig} from './companionModel';
it('accepts explicit prayer records, rejects damaged data and keeps one record per prayer',()=>{
 const r={key:'2026-10-14:fajr',dateKey:'2026-10-14',prayer:'fajr',place:'home',recordedAt:1};expect(readPrayerRecords({[r.key]:r})).toEqual({[r.key]:r});expect(readPrayerRecords({bad:r,[r.key]:{...r,place:'invalid'}})).toEqual({});
});
it('counts confirmations independently of notification responses and excludes future prayer slots',()=>{
 const now=new Date('2026-10-14T09:00:00Z'),c=defaultCompanionConfig,r={key:'2026-10-14:fajr',dateKey:'2026-10-14',prayer:'fajr' as const,place:'mosque' as const,recordedAt:+now};const stats=weekSummary({[r.key]:r},now,c);expect(stats).toMatchObject({confirmed:1,mosque:1,home:0});expect(stats.unconfirmed).toBe(20);expect(weekSummary({},now,c).confirmed).toBe(0);
});
it('builds historical dates in the configured zone',()=>{expect(plansForDate('2026-10-12',defaultCompanionConfig)).toHaveLength(5);expect(plansForDate('2026-10-12',defaultCompanionConfig).every(p=>p.dateKey==='2026-10-12')).toBe(true)});
it('anchors weeks to Saturday including month and year boundaries',()=>{expect(saturdayOf('2026-10-14')).toBe('2026-10-10');expect(calendarWeek(saturdayOf('2027-01-01'))).toEqual(['2026-12-26','2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01'])});
it('counts global totals from the chosen start and completed-day streaks independently of weekly view',()=>{
 const now=new Date('2026-10-14T09:00Z'),records:PrayerRecords={};for(const date of ['2026-10-12','2026-10-13'])for(const plan of plansForDate(date,defaultCompanionConfig))records[plan.key]=makePrayerRecord(plan,'mosque',+now);
 expect(generalSummary(records,now,defaultCompanionConfig,'2026-10-12')).toEqual({confirmed:10,due:11,streak:2});expect(generalSummary(records,now,defaultCompanionConfig,'2026-10-14').confirmed).toBe(0);
});
it('preserves route estimates when configuration changes and keeps optional detail unknown',()=>{
 const c={...structuredClone(defaultCompanionConfig),mosques:defaultCompanionConfig.mosques.map(m=>({...m,prepare:5,travel:8,returnMinutes:8}))},plan=plansForDate('2026-10-14',c)[0],record=makePrayerRecord(plan,'mosque',1);expect(record.firstRow).toBeUndefined();const updated={...c,mosques:c.mosques.map(m=>({...m,travel:40}))};expect(routeEstimates([record],updated,500)).toMatchObject({walking:16,steps:1429,kilometers:1});expect(routeEstimates([makePrayerRecord(plan,'home',2,record)],c,500).steps).toBe(0);expect(makePrayerRecord(plan,'mosque',99,record,{firstRow:true,caughtTakbir:false}).recordedAt).toBe(1);
});
it('rejects invalid tracking dates and discards damaged optional estimates',()=>{expect(validTrackingDate('2020-99-99','2026-10-14')).toBe(false);expect(validTrackingDate('2026-10-15','2026-10-14')).toBe(false);const r=makePrayerRecord(plansForDate('2026-10-14',defaultCompanionConfig)[0],'mosque',1);const result=readPrayerRecords({[r.key]:{...r,route:{reservedMinutes:NaN,walkingMinutes:-1}}});expect(result[r.key].route).toBeUndefined()});

it('counts one award per complete day since tracking started and transfers or removes it when edited',()=>{
 const records:PrayerRecords={};for(const date of ['2026-10-10','2026-10-11'])for(const plan of plansForDate(date,defaultCompanionConfig))records[plan.key]=makePrayerRecord(plan,'mosque',1);
 expect(achievementCounts(records,'2026-10-10','2026-10-14')).toEqual({silver:0,gold:2});records['2026-10-10:fajr'].place='home';expect(achievementCounts(records,'2026-10-10','2026-10-14')).toEqual({silver:1,gold:1});delete records['2026-10-10:isha'];expect(achievementCounts(records,'2026-10-10','2026-10-14')).toEqual({silver:0,gold:1});expect(achievementCounts(records,'2026-10-12','2026-10-14')).toEqual({silver:0,gold:0});
});

it('preserves new optional details across reload and edits without changing achievement rules',()=>{
 const plans=plansForDate('2026-10-14',defaultCompanionConfig),records:PrayerRecords={};for(const plan of plans)records[plan.key]=makePrayerRecord(plan,'mosque',1,undefined,{firstRow:true,caughtTakbir:true,adhkar:true,sunnah:true});
 const loaded=readPrayerRecords(records);expect(loaded[plans[0].key]).toMatchObject({adhkar:true,sunnah:true});expect(achievementCounts(loaded,'2026-10-14','2026-10-14')).toEqual({silver:0,gold:1});
 const edited=makePrayerRecord(plans[0],'home',2,loaded[plans[0].key],{adhkar:false});expect(edited).toMatchObject({adhkar:false,sunnah:true});expect(edited.firstRow).toBeUndefined();loaded[edited.key]=edited;expect(achievementCounts(loaded,'2026-10-14','2026-10-14')).toEqual({silver:1,gold:0});
});

it('requires a real distance and counts only mosque round trips, independently of travel minutes',()=>{
 const c=structuredClone(defaultCompanionConfig),plans=plansForDate('2026-10-14',c),records=[makePrayerRecord(plans[0],'mosque',1),makePrayerRecord(plans[1],'mosque',2),makePrayerRecord(plans[2],'home',3)];
 expect(routeEstimates(records,c,500)).toMatchObject({steps:2857,kilometers:2});
 expect(routeEstimates(records,c,null).steps).toBeNull();
 expect(routeEstimates(records,c,-10).kilometers).toBeNull();
 expect(routeEstimates(records,c,NaN).steps).toBeNull();
});
