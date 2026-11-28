import type {PrayerPlan} from '../core/companionModel';
export function journeyTimes(plan:PrayerPlan){return [plan.windDownAt,plan.stopWorkAt,plan.adhanAt,plan.estimatedIqamahAt,new Date(+plan.availableAgainAt-plan.mosque.returnMinutes*60000)];}
export function activeJourneyStage(plan:PrayerPlan,now:number){
 if(now<+plan.windDownAt)return 3;
 if(now>=+plan.availableAgainAt)return -1;
 const times=journeyTimes(plan);
 for(let i=times.length-1;i>=0;i--)if(now>=+times[i])return i;
 return 0;
}
