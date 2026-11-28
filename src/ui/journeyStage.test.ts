import {describe,it,expect} from 'vitest';
import {buildCompanionPlans,defaultCompanionConfig} from '../core/companionModel';
import {activeJourneyStage,journeyTimes} from './journeyStage';
const plan=buildCompanionPlans(new Date('2026-10-14T09:00:00Z'),defaultCompanionConfig).find(p=>p.prayer==='dhuhr')!;
describe('moving journey highlight',()=>{
 it('keeps the fourth station before the reserved period',()=>expect(activeJourneyStage(plan,+plan.windDownAt-1)).toBe(3));
 journeyTimes(plan).forEach((at,index)=>it(`moves to stage ${index+1} on its exact boundary`,()=>expect(activeJourneyStage(plan,+at)).toBe(index)));
 it('ends the highlight when the return period ends',()=>expect(activeJourneyStage(plan,+plan.availableAgainAt)).toBe(-1));
 it('starts the combined preparation stage when work ends',()=>expect(activeJourneyStage(plan,+plan.stopWorkAt)).toBe(1));
});
