export interface StrictTiming {start:number;ready:number;adhan:number;name:string;demo?:boolean;variant?:'classic'|'ring';attention?:'gentle'|'clear'}
export function strictPhase(t:StrictTiming,now:number){
 if(now<t.start||now>=t.adhan)return null;
 const preparation=now>=t.ready,start=preparation?t.ready:t.start,end=preparation?t.adhan:t.ready;
 const remaining=Math.max(0,end-now),span=Math.max(1,end-start);
 return {preparation,remaining,progress:Math.min(1,Math.max(0,(now-start)/span)),urgent:remaining<=Math.min(60000,span*.2),journeyMinutes:Math.round((t.adhan-t.ready)/60000)};
}

export function attentionStageKey(t:StrictTiming,preparation:boolean){return `${t.start}:${preparation?'prepare':'work'}`;}
export function attentionScale(progress:number,strength:'gentle'|'clear'){return 1+Math.max(0,Math.min(1,(progress-.7)/.3))*(strength==='clear'?.1:.04)}

export function ringThirds(progress:number){const p=Math.max(0,Math.min(1,progress));return {stage:Math.min(2,Math.floor(p*3)),fill:[0,1,2].map(i=>Math.max(0,Math.min(1,p*3-i)))}}
export function consciousHold(start:number|null,now:number){return start===null?0:Math.min(1,Math.max(0,(now-start)/5000))}
