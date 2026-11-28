import {it,expect} from 'vitest';
import {defaultCompanionConfig} from './companionModel';
import {plansForDate,makePrayerRecord,readPrayerRecords,achievementCounts,generalSummary} from './prayerRecords';
import {effectiveMissedPrayers,canRegisterPrayer,needsPrayerReview,readMissedPrayers} from './prayerReview';
const c=defaultCompanionConfig,plans=plansForDate('2026-10-15',c),fajr=plans[0];
it('reviews Fajr only at sunrise, never at adhan or estimated iqamah',()=>{expect(+fajr.endsAt!).toBeGreaterThan(+fajr.estimatedIqamahAt);expect(needsPrayerReview(fajr,+fajr.estimatedIqamahAt,{})).toBe(false);expect(needsPrayerReview(fajr,+fajr.endsAt!-1,{})).toBe(false);expect(needsPrayerReview(fajr,+fajr.endsAt!,{})).toBe(true)});
it('uses following adhan for remaining boundaries including Isha across midnight',()=>{expect(+plans[1].endsAt!).toBe(+plans[2].adhanAt);expect(+plans[4].endsAt!).toBe(+plansForDate('2026-10-16',c)[0].adhanAt)});
it('distinguishes explicit missed from unknown without writing a prayer confirmation',()=>{const missed=readMissedPrayers({[fajr.key]:{at:1},bad:{at:2}});expect(Object.keys(missed)).toEqual([fajr.key]);expect(needsPrayerReview(fajr,+fajr.endsAt!,{},missed)).toBe(false);expect(needsPrayerReview(fajr,+fajr.endsAt!,{[fajr.key]:makePrayerRecord(fajr,'home',1)})).toBe(false)});
it('retains makeup metadata through storage and place edits without awarding an on-time day',()=>{const records=Object.fromEntries(plans.map(p=>[p.key,makePrayerRecord(p,'mosque',1)]));records[fajr.key]=makePrayerRecord(fajr,'home',2,records[fajr.key],{timing:'makeup'});expect(readPrayerRecords(records)[fajr.key].timing).toBe('makeup');expect(makePrayerRecord(fajr,'other',3,records[fajr.key]).timing).toBe('makeup');expect(achievementCounts(records,'2026-10-15','2026-10-15')).toEqual({silver:0,gold:0});expect(generalSummary(records,new Date('2026-10-16T01:00Z'),c,'2026-10-15').streak).toBe(0)});

it('allows confirmation from adhan without treating the prayer as missed or recording it automatically',()=>{const records={};expect(canRegisterPrayer(fajr,+fajr.adhanAt-1,records)).toBe(false);expect(canRegisterPrayer(fajr,+fajr.adhanAt,records)).toBe(true);expect(needsPrayerReview(fajr,+fajr.adhanAt,records)).toBe(false);expect(records).toEqual({});expect(canRegisterPrayer(fajr,+fajr.endsAt!,{[fajr.key]:makePrayerRecord(fajr,'mosque',1)})).toBe(false)});

it('adds only completed tracked days, catches up after downtime and excludes saved prayers',()=>{
 const record=makePrayerRecord(fajr,'mosque',1),records={[fajr.key]:record};
 expect(effectiveMissedPrayers(records,{},'2026-10-15','2026-10-15')).toEqual({});
 const queue=effectiveMissedPrayers(records,{},'2026-10-15','2026-10-17');expect(Object.keys(queue)).toHaveLength(9);expect(queue[fajr.key]).toBeUndefined();expect(queue['2026-10-14:isha']).toBeUndefined();expect(queue['2026-10-17:fajr']).toBeUndefined();
 expect(Object.keys(effectiveMissedPrayers(records,{},'2026-10-16','2026-10-17'))).toHaveLength(5);
 expect(effectiveMissedPrayers(records,{},'bad','2026-10-17')).toEqual({});
});
it('removes corrected or made-up records from the queue and restores deleted records without mutating explicit history',()=>{
 const explicit={[fajr.key]:{at:1}},records={[fajr.key]:makePrayerRecord(fajr,'home',2,undefined,{timing:'makeup'})};
 expect(effectiveMissedPrayers(records,explicit,'2026-10-15','2026-10-16')[fajr.key]).toBeUndefined();expect(explicit[fajr.key]).toEqual({at:1});
 expect(effectiveMissedPrayers({},explicit,'2026-10-15','2026-10-16')[fajr.key]).toEqual({at:1});
});
