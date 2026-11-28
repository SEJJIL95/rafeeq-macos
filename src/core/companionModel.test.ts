import {describe,it,expect} from 'vitest';
import {buildCompanionPlans,defaultCompanionConfig,interventionDue,snoozeResponse,nextStep,validConfig} from './companionModel';
import {minutesSinceMidnight} from './timeZone';
const c=structuredClone(defaultCompanionConfig);
const plans=buildCompanionPlans(new Date('2026-10-13T09:00:00Z'),c);
const p=plans.find(p=>p.prayer==='maghrib')!;
describe('companion schedule',()=>{
 it('matches ESA Ismailia 2026-10-13 reference within one minute',()=>{const ref={fajr:325,dhuhr:757,asr:954,maghrib:1102,isha:1180};for(const item of plans.slice(0,5))expect(Math.abs(minutesSinceMidnight(item.adhanAt,c.timeZone)-ref[item.prayer])).toBeLessThanOrEqual(1)});
 it('protects full journey before adhan',()=>{expect(+p.windDownAt).toBeLessThan(+p.stopWorkAt);expect(+p.arriveAt).toBeLessThanOrEqual(+p.adhanAt);expect(+p.availableAgainAt).toBeGreaterThan(+p.estimatedIqamahAt)});
 it('returns after snooze even after reload and catches up on wake',()=>{const at=+p.stopWorkAt;const response=snoozeResponse(p,at,c)!;expect(interventionDue(p,at+1000,response)).toBe(false);expect(interventionDue(p,response.until!,JSON.parse(JSON.stringify(response)))).toBe(true);expect(interventionDue(p,+p.adhanAt+60000)).toBe(true)});
 it('does not reopen after going or excuse',()=>{for(const kind of ['going','excuse'] as const)expect(interventionDue(p,+p.adhanAt,{kind,count:0,updatedAt:+p.adhanAt})).toBe(false)});
 it('keeps preparation time before the last departure and respects the cap',()=>{expect(snoozeResponse(p,+p.latestStopWorkAt,c)).toBeNull();expect(snoozeResponse(p,+p.stopWorkAt,c,{kind:'snoozed',count:2,updatedAt:0})).toBeNull();expect(snoozeResponse(p,+p.latestStopWorkAt-1000,c)?.until).toBe(+p.latestStopWorkAt)});
 it('labels changing countdown targets explicitly',()=>{expect(nextStep(p,+p.windDownAt-1).phase).toBe('free');expect(nextStep(p,+p.stopWorkAt).phase).toBe('prepare');expect(nextStep(p,+p.leaveHomeAt).phase).toBe('prepare')});
 it('rejects damaged saved settings',()=>{expect(validConfig(c)).not.toBeNull();expect(validConfig({...c,latitude:NaN})).toBeNull();expect(validConfig({...c,timeZone:'invalid'})).toBeNull();expect(validConfig({...c,mosques:[]})).toBeNull();expect(validConfig({...c,mosques:[null]})).toBeNull()});
});

describe('additive preparation timing',()=>{
 it('adds 15 work minutes to 3 preparation and 5 travel minutes',()=>{
  const config=structuredClone(defaultCompanionConfig);config.lead=15;config.early=0;config.windDown=99;config.mosques[0].prepare=3;config.mosques[0].travel=5;
  const plan=buildCompanionPlans(new Date('2026-10-15T09:00:00Z'),config)[0];
  expect((+plan.adhanAt-+plan.windDownAt)/60000).toBe(23);
  expect((+plan.stopWorkAt-+plan.windDownAt)/60000).toBe(15);
  expect((+plan.arriveAt-+plan.stopWorkAt)/60000).toBe(8);
  expect(nextStep(plan,+plan.windDownAt).at-+plan.windDownAt).toBe(15*60000);
  expect(nextStep(plan,+plan.stopWorkAt).at-+plan.stopWorkAt).toBe(8*60000);
  expect(nextStep(plan,+plan.leaveHomeAt).at).toBe(+plan.adhanAt);
  expect(+plan.arriveAt).toBe(+plan.adhanAt);
 });
 it('keeps an explicitly configured arrival margin',()=>{
  const config=structuredClone(defaultCompanionConfig);config.useCustomMosques=true;config.early=2;
  const plan=buildCompanionPlans(new Date('2026-10-15T09:00:00Z'),config)[0];
  expect((+plan.adhanAt-+plan.windDownAt)/60000).toBe(config.lead+plan.mosque.prepare+plan.mosque.travel+2);
 });
});

describe('combined journey duration',()=>{
 it('uses a single total without adding the old split durations',()=>{
  const config=structuredClone(defaultCompanionConfig);config.lead=15;config.early=0;config.mosques[0].journeyMinutes=5;
  const plan=buildCompanionPlans(new Date('2026-10-15T09:00:00Z'),config)[0];
  expect((+plan.adhanAt-+plan.windDownAt)/60000).toBe(20);
  expect((+plan.arriveAt-+plan.stopWorkAt)/60000).toBe(5);
  expect(validConfig({...config,mosques:[{...config.mosques[0],journeyMinutes:NaN}]})).toBeNull();
 });
});

it('restores the historical gentle motion default with animation enabled',()=>{expect(validConfig({...defaultCompanionConfig,strictAttention:'gentle',strictForceMotion:true})).toMatchObject({strictAttention:'gentle',strictForceMotion:true})});

describe('default and custom mosque routes',()=>{
 const now=new Date('2026-10-18T09:00:00Z');
 it('keeps work countdown separate from the combined get-ready message and mirrors walking on return',()=>{
  const config=structuredClone(defaultCompanionConfig);config.lead=10;config.simpleJourney={prepare:2,travel:3};config.mosques[0].returnMinutes=99;config.early=7;
  const p=buildCompanionPlans(now,config)[0];expect((+p.stopWorkAt-+p.windDownAt)/60000).toBe(10);expect((+p.arriveAt-+p.stopWorkAt)/60000).toBe(5);expect((+p.leaveHomeAt-+p.stopWorkAt)/60000).toBe(2);expect((+p.arriveAt-+p.leaveHomeAt)/60000).toBe(3);expect((+p.adhanAt-+p.windDownAt)/60000).toBe(15);expect(p.mosque.returnMinutes).toBe(3);expect(p.mosque.name).toBe('المسجد الافتراضي');expect(config.mosques[0].returnMinutes).toBe(99);
 });
 it('preserves old total while deriving a usable split and leaves stored custom values intact',()=>{
  const config=structuredClone(defaultCompanionConfig);delete config.useCustomMosques;config.mosques[0]={...config.mosques[0],prepare:5,travel:8,returnMinutes:8,journeyMinutes:5};const saved=structuredClone(config);
  const p=buildCompanionPlans(now,config)[0];expect(p.mosque.prepare).toBe(2);expect(p.mosque.travel).toBe(3);expect((+p.arriveAt-+p.stopWorkAt)/60000).toBe(5);expect(config).toEqual(saved);
 });
 it('resumes saved per-prayer custom routing and independent return after toggling',()=>{
  const config=structuredClone(defaultCompanionConfig);config.simpleJourney={prepare:2,travel:3};const work={...structuredClone(config.mosques[0]),id:'work',name:'مسجد العمل',prepare:4,travel:6,returnMinutes:9};config.mosques.push(work);config.mosqueByPrayer.dhuhr='work';config.useCustomMosques=true;config.early=2;
  const p=buildCompanionPlans(now,config).find(p=>p.prayer==='dhuhr')!;expect(p.mosque).toEqual(work);expect((+p.adhanAt-+p.stopWorkAt)/60000).toBe(12);
  config.useCustomMosques=false;const simple=buildCompanionPlans(now,config).find(p=>p.prayer==='dhuhr')!;expect(simple.mosque.travel).toBe(3);expect(simple.mosque.returnMinutes).toBe(3);expect(config.mosqueByPrayer.dhuhr).toBe('work');
  delete config.useCustomMosques;expect(buildCompanionPlans(now,config).find(p=>p.prayer==='dhuhr')!.mosque.name).toBe('مسجد العمل');
 });
 it('round trips both modes through validation and rejects damaged simple durations',()=>{
  const config={...structuredClone(defaultCompanionConfig),simpleJourney:{prepare:2,travel:3}};expect(validConfig(JSON.parse(JSON.stringify(config)))).toMatchObject({simpleJourney:{prepare:2,travel:3},useCustomMosques:false});expect(validConfig({...config,simpleJourney:{prepare:NaN,travel:3}})).toBeNull();expect(validConfig({...config,useCustomMosques:'false'})).toBeNull();
 });
});

it('uses old custom totals as split durations without mutating saved data or changing independent return',()=>{
 const config=structuredClone(defaultCompanionConfig);config.useCustomMosques=true;config.mosques[0]={...config.mosques[0],prepare:5,travel:8,returnMinutes:9,journeyMinutes:5};const saved=structuredClone(config);
 const plan=buildCompanionPlans(new Date('2026-10-18T09:00:00Z'),config)[0];expect(plan.mosque).toMatchObject({prepare:2,travel:3,returnMinutes:9});expect(plan.mosque.journeyMinutes).toBeUndefined();expect((+plan.arriveAt-+plan.stopWorkAt)/60000).toBe(5);expect((+plan.leaveHomeAt-+plan.stopWorkAt)/60000).toBe(2);expect(config).toEqual(saved);
});
