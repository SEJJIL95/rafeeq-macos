import {coachingPool,type coachingMessages} from './coachingContent';
export const twoMinuteMessage='باقي دقيقتين… احفظ اللي في إيدك.';
type Group=keyof typeof coachingMessages;
type History={seen:string[];last:string};
// Rotation survives prayer changes and app restarts; previews have a separate history.
export function pickRotatingCoachingMessage(group:Group,used:Set<string>,preview=false,random=Math.random){
 const pool=[...new Set(coachingPool(group))].filter(text=>group!=='near'||text!==twoMinuteMessage);
 const available=pool.filter(text=>!used.has(text));if(!available.length)return null;
 const key='rafeeq.coachingRotation.v1.'+(preview?'preview':'live')+'.'+group;
 let previous:History={seen:[],last:''};
 try{const raw=JSON.parse(localStorage.getItem(key)||'null');if(raw&&Array.isArray(raw.seen)){previous={seen:raw.seen.filter((t:unknown):t is string=>typeof t==='string'&&pool.includes(t)),last:typeof raw.last==='string'?raw.last:''}}}catch{}
 let seen=previous.seen;
 let choices=available.filter(text=>!seen.includes(text));
 if(!choices.length){seen=[];choices=available}
 const withoutLast=choices.filter(text=>text!==previous.last);if(withoutLast.length)choices=withoutLast;
 const text=choices[Math.min(choices.length-1,Math.max(0,Math.floor(random()*choices.length)))];
 used.add(text);
 try{localStorage.setItem(key,JSON.stringify({seen:[...new Set([...seen,text])],last:text}))}catch{}
 return text;
}
