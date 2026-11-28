import {prayerNames,type PrayerPlan,type Responses} from '../core/companionModel';
import type {PrayerRecords} from '../core/prayerRecords';
export function nativeEvents(plans:PrayerPlan[],responses:Responses,records:PrayerRecords,strict:boolean,style:'classic'|'ring'='classic',finalExperimental=false){
 return plans.filter(p=>!records[p.key]&&(strict||!['going','excuse'].includes(responses[p.key]?.kind))).flatMap(p=>{
  const base={finalExperimental:false,strictStyle:style,prayer:p.prayer,title:`وقت القيام لصلاة ${prayerNames[p.prayer]}`,body:`استعد للذهاب إلى ${p.mosque.name}`,playSound:false,playFullAdhan:false};
  if(strict)return [{...base,id:p.key+':strict-side:'+style+':'+ +p.windDownAt,atMs:+p.windDownAt,expiresAtMs:+p.adhanAt,startFocus:false,showStrict:true},{...base,finalExperimental,id:p.key+':strict-adhan:'+ +p.adhanAt,atMs:+p.adhanAt,expiresAtMs:finalExperimental?+p.availableAgainAt:Math.max(+p.estimatedIqamahAt,+p.adhanAt+120000),startFocus:true,showStrict:false}];
  return [{...base,id:p.key+':'+(responses[p.key]?.until||0),atMs:responses[p.key]?.kind==='snoozed'?responses[p.key].until!:+p.stopWorkAt,expiresAtMs:+p.estimatedIqamahAt,startFocus:true,showStrict:false}];
 });
}
