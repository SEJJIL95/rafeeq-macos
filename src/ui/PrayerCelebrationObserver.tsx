import {useEffect,useRef} from 'react';
import type {PrayerRecords} from '../core/prayerRecords';
import {createPrayerCelebration,celebrationDuration} from './prayerCelebration';

function awards(records:PrayerRecords){
 const result=new Map<string,'gold'|'silver'>();
 for(const date of new Set(Object.values(records).map(r=>r.dateKey))){
  const day=Object.values(records).filter(r=>r.dateKey===date);
  if(day.length===5&&day.every(r=>r.timing!=='makeup'))result.set(date,day.every(r=>r.place==='mosque')?'gold':'silver');
 }
 return result;
}

export function PrayerCelebrationObserver({records,demo}:{records:PrayerRecords;demo:boolean}){
 const host=useRef<HTMLDivElement>(null),previous=useRef<{demo:boolean;awards:ReturnType<typeof awards>}|null>(null);
 const active=useRef<{close:()=>void}|null>(null);
 useEffect(()=>{
  const next=awards(records),before=previous.current;
  previous.current={demo,awards:next};
  if(!before||before.demo!==demo){active.current?.close();return}
  const changed=[...next].find(([date,award])=>before.awards.get(date)!==award);
  if(!changed)return;
  active.current?.close();
  const close=()=>{clearTimeout(timer);overlay.remove();active.current=null};
  const overlay=createPrayerCelebration(changed[1],close);
  host.current?.append(overlay);
  const timer=setTimeout(close,celebrationDuration);active.current={close};
 },[records,demo]);
 useEffect(()=>()=>active.current?.close(),[]);
 return <div ref={host} className="stitch prayer-celebration-host" style={{minHeight:0}} dir="rtl"/>;
}
