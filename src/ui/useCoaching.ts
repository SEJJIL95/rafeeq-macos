import {pickRotatingCoachingMessage,twoMinuteMessage} from './coachingRotation';
import {bubbleMotionDuration,readCoachingAppearance} from './coachingAppearance';
import {useEffect,useRef} from 'react';
import {coachingSlot,coachingPool,readCoachingPreferences} from './coachingContent';
import type {StrictTiming} from './strictTiming';
export function useCoaching(timing:StrictTiming|null,now:number,active:boolean,variant:string){
 const state=useRef({start:0,last:'',until:0,used:new Set<string>(),owner:false});
 useEffect(()=>{let cancelled=false;const s=state.current;void(async()=>{
 const {invoke}=await import('@tauri-apps/api/core');if(cancelled)return;
 if(!active||!timing){if(s.owner){await invoke('set_coaching_bubble',{variant,visible:false});s.owner=false;s.last='';s.until=0}return}
 if(s.start!==timing.start){s.start=timing.start;s.last='';s.until=0;s.used.clear()}
 const prefs=readCoachingPreferences(),slot=coachingSlot(timing,now,prefs);
 if(!slot){if(s.owner){await invoke('set_coaching_bubble',{variant,visible:false});s.owner=false}return}
 let external;
 try{external=JSON.parse(localStorage.getItem('rafeeq.coachingBubble')||'null')}catch{external=null}if(external?.start===timing.start&&external.variant===variant&&external.until>now){s.until=external.until;s.owner=true}
 if(s.last!==slot.key){s.last=slot.key;const exactTwoMinutes=!timing.demo&&slot.group==='near'&&timing.ready-now>119000;const text=exactTwoMinutes&&coachingPool('near').includes(twoMinuteMessage)?twoMinuteMessage:pickRotatingCoachingMessage(slot.group,s.used,!!timing.demo);if(text){s.until=now+2*bubbleMotionDuration+(timing.demo?3000:Math.max(prefs.duration*1000,Math.min(10000,text.length*85)));localStorage.setItem('rafeeq.coachingBubble',JSON.stringify({text,until:s.until,variant,start:timing.start}));s.owner=true;}}
 if(s.owner){await invoke('set_coaching_bubble',{variant,visible:now<s.until,shape:readCoachingAppearance().shape});if(now>=s.until)s.owner=false}
 })().catch(error=>{if(!cancelled)console.warn('Rafeeq coaching presentation failed',error)});return()=>{cancelled=true};},[now,active,timing?.start,variant]);
}
