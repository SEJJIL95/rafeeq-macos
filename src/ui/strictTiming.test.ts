import {describe,it,expect} from 'vitest';
import {strictPhase} from './strictTiming';
import {nativeEvents} from './nativeSchedule';
import {buildCompanionPlans,defaultCompanionConfig,validConfig} from '../core/companionModel';
const t={start:1000,ready:21000,adhan:36000,name:'تجربة'};
describe('strict trial',()=>{
 it('counts both phases independently and stops at adhan',()=>{expect(strictPhase(t,999)).toBeNull();expect(strictPhase(t,1000)?.remaining).toBe(20000);expect(strictPhase(t,20000)?.urgent).toBe(true);expect(strictPhase(t,21000)?.preparation).toBe(true);expect(strictPhase(t,21000)?.remaining).toBe(15000);expect(strictPhase(t,36000)).toBeNull()});
 it('handles a zero work phase and catches up directly into preparation',()=>{expect(strictPhase({...t,ready:1000},1000)?.preparation).toBe(true);expect(strictPhase(t,35000)?.urgent).toBe(true)});
 it('schedules side at preparation lead and large at adhan only in strict mode',()=>{const p=buildCompanionPlans(new Date('2026-10-15T09:00:00Z'),defaultCompanionConfig)[0];const strict=nativeEvents([p],{[p.key]:{kind:'going',count:0,updatedAt:0}},{},true);expect(strict).toHaveLength(2);expect(strict[0].atMs).toBe(+p.windDownAt);expect(strict[0].showStrict).toBe(true);expect(strict[1].atMs).toBe(+p.adhanAt);expect(strict[1].startFocus).toBe(true);expect(nativeEvents([p],{[p.key]:{kind:'going',count:0,updatedAt:0}},{},false)).toHaveLength(0)});
 it('retains ordinary stop-work scheduling and accepts legacy preferences',()=>{const p=buildCompanionPlans(new Date('2026-10-15T09:00:00Z'),defaultCompanionConfig)[0];expect(nativeEvents([p],{},{},false)[0].atMs).toBe(+p.stopWorkAt);expect(validConfig({...defaultCompanionConfig,strictMode:undefined})).not.toBeNull();expect(validConfig({...defaultCompanionConfig,strictMode:'yes'})).toBeNull()});
});

describe('attention escalation',()=>{
 it('uses stable stage identity and bounded growth',async()=>{const {attentionStageKey,attentionScale}=await import('./strictTiming');expect(attentionStageKey(t,false)).toBe(attentionStageKey(t,false));expect(attentionStageKey(t,true)).not.toBe(attentionStageKey(t,false));expect(attentionScale(.5,'clear')).toBe(1);expect(attentionScale(1,'gentle')).toBeCloseTo(1.04);expect(attentionScale(2,'clear')).toBeCloseTo(1.1)});
 it('validates strength without changing legacy defaults',()=>{expect(validConfig({...defaultCompanionConfig,strictAttention:'clear'})).not.toBeNull();expect(validConfig({...defaultCompanionConfig,strictAttention:'bad'})).toBeNull()});
});

import {ringThirds,consciousHold} from './strictTiming';
describe('ring experiment',()=>{
 it('fills three consecutive thirds and keeps completion bounded',()=>{expect(ringThirds(0).fill).toEqual([0,0,0]);expect(ringThirds(1/3).stage).toBe(1);expect(ringThirds(.5).fill).toEqual([1,.5,0]);expect(ringThirds(2/3).stage).toBe(2);expect(ringThirds(2).fill).toEqual([1,1,1])});
 it('requires a full five seconds of uninterrupted holding',()=>{expect(consciousHold(null,99999)).toBe(0);expect(consciousHold(100,5099)).toBeLessThan(1);expect(consciousHold(100,5100)).toBe(1);expect(consciousHold(null,5100)).toBe(0)});
 it('keeps the ring style separate from the existing default',()=>{const p=buildCompanionPlans(new Date('2026-10-15T09:00:00Z'),defaultCompanionConfig)[0];expect(nativeEvents([p],{},{},true)[0].strictStyle).toBe('classic');expect(nativeEvents([p],{},{},true,'ring')[0].strictStyle).toBe('ring');expect(validConfig({...defaultCompanionConfig,strictStyle:'other'})).toBeNull()});
});
