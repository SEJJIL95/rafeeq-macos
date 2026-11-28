import {useEffect,useState,useRef} from 'react';
import {bubbleFrames,bubbleMotionDuration,bubbleMotionEasing,readCoachingAppearance,reduceBubbleMotion} from './coachingAppearance';
import './coaching.css';
export type BubblePayload={text:string;until:number;variant:string;start:number};
export function CoachingBubble(){
 const [message,setMessage]=useState<BubblePayload|null>(null),[now,setNow]=useState(Date.now()),[revision,refreshAppearance]=useState(0),[presented,setPresented]=useState(0),[side,setSide]=useState(document.documentElement.dataset.bubbleSide||'above');
 const ref=useRef<HTMLDivElement>(null),animation=useRef<Animation|null>(null),reversed=useRef(false),hiddenUntil=useRef(0);
 const appearance=readCoachingAppearance();
 useEffect(()=>{document.documentElement.classList.add('coaching-surface');document.body.classList.add('coaching-body');const refresh=()=>{try{setMessage(JSON.parse(localStorage.getItem('rafeeq.coachingBubble')||'null'))}catch{setMessage(null)}refreshAppearance(v=>v+1)};refresh();window.addEventListener('storage',refresh);let closed=false,off:(()=>void)|undefined;void import('@tauri-apps/api/event').then(async({listen})=>{const remove=await listen('coaching-presented',()=>{refresh();setPresented(v=>v+1)});if(closed)remove();else off=remove}).catch(()=>{});const timer=setInterval(()=>setNow(Date.now()),100);const observer=new MutationObserver(()=>setSide(document.documentElement.dataset.bubbleSide||'above'));observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-bubble-side']});return()=>{closed=true;off?.();window.removeEventListener('storage',refresh);clearInterval(timer);observer.disconnect();document.body.classList.remove('coaching-body')}},[]);
 useEffect(()=>{const node=ref.current;animation.current?.cancel();reversed.current=false;if(!node||!message||Date.now()>=message.until)return;
 const reduced=reduceBubbleMotion();
 if(node.animate){animation.current=node.animate(bubbleFrames(appearance.motion,side==='below',reduced),{duration:reduced?200:bubbleMotionDuration,easing:bubbleMotionEasing,fill:'both'});animation.current.playbackRate=1;animation.current.currentTime=0;}
 return()=>{animation.current?.cancel()};
 },[message?.until,message?.text,appearance.motion,appearance.shape,appearance.forceMotion,side,presented]);
 useEffect(()=>{if(!message)return;const reduced=reduceBubbleMotion(),exit=reduced?200:bubbleMotionDuration;
 if(now>=message.until-exit&&!reversed.current){reversed.current=true;animation.current?.reverse()}
 if(now<message.until||hiddenUntil.current===message.until)return;hiddenUntil.current=message.until;try{const current=JSON.parse(localStorage.getItem('rafeeq.coachingBubble')||'null');if(current?.until!==message.until)return;void import('@tauri-apps/api/core').then(({invoke})=>invoke('set_coaching_bubble',{variant:message.variant,visible:false})).catch(()=>{})}catch{}
 },[now,message?.until,revision]);
 return <div ref={ref} dir="rtl" data-shape={appearance.shape} className={'coaching-bubble '+(reduceBubbleMotion()?'motion-reduced ':'')+(appearance.motion==='soft'?'soft-mask':'')} style={{visibility:!message||now>=message.until?'hidden':undefined}}><p>{message?.text}</p></div>;
}
