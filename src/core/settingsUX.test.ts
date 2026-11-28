import {describe,it,expect} from 'vitest';
import {defaultCompanionConfig,buildCompanionPlans,validConfig} from './companionModel';
import {cities,numericDraft,replaceMosque,settingsErrors} from './settingsUX';
describe('settings safeguards',()=>{
 it('does not interpret an unfinished numeric edit as zero',()=>{expect(numericDraft('')).toBeNaN();expect(numericDraft(' ')).toBeNaN();expect(numericDraft('0')).toBe(0)});
 it('rejects invalid location and timing fields individually',()=>{const c={...structuredClone(defaultCompanionConfig),latitude:90,windDown:NaN,timeZone:'bad-zone'};expect(settingsErrors(c)).toEqual(expect.objectContaining({latitude:expect.any(String),windDown:expect.any(String),timeZone:expect.any(String)}));expect(validConfig(c)).toBeNull()});
 it('changes actual prayer times when a city is selected',()=>{const now=new Date('2026-10-14T09:00:00Z'),base=structuredClone(defaultCompanionConfig);const ismailia=buildCompanionPlans(now,base),cairo=buildCompanionPlans(now,{...base,...cities[1]});expect(+ismailia[1].adhanAt).not.toBe(+cairo[1].adhanAt)});
 it('requires a real replacement and at least one remaining mosque',()=>{const c=structuredClone(defaultCompanionConfig);expect(()=>replaceMosque(c,'main','',true)).toThrow();c.mosques.push({...structuredClone(c.mosques[0]),id:'other'});expect(()=>replaceMosque(c,'main','missing',true)).toThrow();const result=replaceMosque(c,'main','other',false);expect(result.mosques).toHaveLength(2);expect(Object.values(result.mosqueByPrayer).every(m=>m==='other')).toBe(true);expect(validConfig(result)).not.toBeNull()});
});
