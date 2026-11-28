import {chargeCheckpoint} from './checkpointUsage';
import {readCoachingAppearance} from './coachingAppearance';
import {coachingMessages} from './coachingContent';
import {useEffect,useRef,useState} from 'react';
import {buildCompanionPlans,validConfig} from '../core/companionModel';
import {consciousHold,type StrictTiming} from './strictTiming';
import './ringCheckpoint.css';
const read=(key:string)=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}};
export function RingCheckpoint(){
 const [now,setNow]=useState(Date.now()),[progress,setProgress]=useState(0),[error,setError]=useState(''),[emergency,setEmergency]=useState(false),start=useRef<number|null>(null),finishing=useRef(false),lastSound=useRef(0);
 const content=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!('__TAURI_INTERNALS__' in window)||!content.current)return;let disposed=false,lastHeight=0,chain=Promise.resolve();
  const fit=()=>{const height=Math.max(280,Math.ceil(content.current!.getBoundingClientRect().height+40));if(height===lastHeight)return;lastHeight=height;
   chain=chain.then(async()=>{if(disposed)return;const {getCurrentWindow}=await import('@tauri-apps/api/window'),{PhysicalSize}=await import('@tauri-apps/api/dpi');const win=getCurrentWindow(),scale=await win.scaleFactor(),size=await win.innerSize();if(disposed)return;await win.setSize(new PhysicalSize(size.width,Math.round(height*scale)))}).catch(()=>{lastHeight=0});};
  fit();const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(fit):null;observer?.observe(content.current);void document.fonts?.ready.then(()=>{if(!disposed)fit()});return()=>{disposed=true;observer?.disconnect()};
 },[]);
 const preview=read('rafeeq.strictPreview') as StrictTiming|null,config=validConfig(read('rafeeq.config'));
 const plan=config?.strictMode&&config.strictStyle==='ring'&&!read('rafeeq.nativeDemoActive')?buildCompanionPlans(new Date(now),config).find(p=>now>=+p.stopWorkAt&&now<+p.adhanAt):undefined;
 const timing=preview?.variant==='ring'?preview:plan?{start:+plan.windDownAt,ready:+plan.stopWorkAt,adhan:+plan.adhanAt,name:'الصلاة'}:null;
 const active=!!timing&&now>=timing.ready&&now<timing.adhan&&read('rafeeq.ringAcknowledgement')?.key!==timing.start;
 const timingRef=useRef(timing);timingRef.current=timing;
 function reset(){start.current=null;setProgress(0)}
 async function acknowledge(kind:'going'|'emergency'){
  const t=timingRef.current;if(!t||finishing.current)return;finishing.current=true;reset();setError('');let stage='usage';try{if(kind==='emergency')chargeCheckpoint(t.start,Date.now(),config,!!preview);stage='save';localStorage.setItem('rafeeq.ringAcknowledgement',JSON.stringify({key:t.start,kind,at:Date.now()}));stage='native';const {invoke}=await import('@tauri-apps/api/core');if(kind==='going'){localStorage.setItem('rafeeq.coachingBubble',JSON.stringify({text:'الحمد لله، ربنا يعينك.',until:Date.now()+6000,variant:'ring',start:t.start}));await invoke('set_coaching_bubble',{variant:'ring',visible:true,shape:readCoachingAppearance().shape}).catch(()=>{})}await invoke('set_ring_checkpoint',{visible:false});setNow(Date.now());setEmergency(false)}catch(cause){try{localStorage.setItem('rafeeq.lastCheckpointError',JSON.stringify({at:Date.now(),stage,detail:String(cause),preview:!!preview,start:t.start}))}catch{}setError(stage==='usage'&&cause instanceof Error?cause.message:stage==='save'?'تعذّر حفظ اختيارك؛ حاول مرة ثانية.':'تعذّر إخفاء نافذة القيام في ويندوز؛ حاول مرة ثانية.')}finally{finishing.current=false}
 }
 useEffect(()=>{document.body.classList.add('ring-checkpoint-body');const tick=setInterval(()=>setNow(Date.now()),250),blur=()=>reset();window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);let frame:number;const animate=()=>{if(start.current!==null){const amount=consciousHold(start.current,performance.now());setProgress(amount);if(amount>=1){start.current=null;void acknowledge('going')}}frame=requestAnimationFrame(animate)};frame=requestAnimationFrame(animate);return()=>{clearInterval(tick);cancelAnimationFrame(frame);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);document.body.classList.remove('ring-checkpoint-body')};},[]);
 useEffect(()=>{reset();setEmergency(false);lastSound.current=now},[timing?.start,active]);
 useEffect(()=>{if(active&&now-lastSound.current>=45000){lastSound.current=now;void import('@tauri-apps/api/event').then(({emit})=>emit('strict-attention',{kind:'entry',strength:'clear'})).catch(()=>{})}},[now,active]);
 function begin(){if(start.current===null&&active){start.current=performance.now();setProgress(0)}}
 const minutes=timing?Math.max(1,Math.ceil((timing.adhan-timing.ready)/60000)):5;
 return <main className="ring-checkpoint" dir="rtl"><div className="checkpoint-content" ref={content}><span className="checkpoint-eyebrow">وقت القيام للصلاة</span><h1>{coachingMessages.checkpoint[Math.abs(Math.floor((timing?.start||0)/1000))%coachingMessages.checkpoint.length]}</h1><p>{preview?`معاينة: ${Math.round(((timing?.adhan||0)-(timing?.ready||0))/1000)} ثانية للتجهيز والوصول.`:`قدامك ${minutes} دقيقة تتوضى وتلبس وتوصل المسجد على الأذان.`}</p><button className="conscious-hold" onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);begin()}} onPointerUp={reset} onPointerCancel={reset} onLostPointerCapture={reset} onKeyDown={event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();if(!event.repeat)begin()}}} onKeyUp={event=>{if(event.key===' '||event.key==='Enter')reset()}} onBlur={reset}><span className="hold-fill" style={{width:`${progress*100}%`}}/><span className="hold-label">أنا قايم أهو، بسم الله</span><small>{progress>0?`كمّل الضغط… ${Math.ceil((1-progress)*5)}`:'اضغط باستمرار ٥ ثوانٍ'}</small></button><div className="hold-progress" role="progressbar" aria-label="تأكيد القيام بالضغط المطول" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress*100)}/><footer><span>إغلاق الرسالة لا يوقف العدّاد ولا يسجّل الصلاة.</span><button onClick={()=>setEmergency(v=>!v)}>خروج للضرورة</button></footer>{emergency&&<button className="emergency-confirm" onClick={()=>void acknowledge('emergency')}>تأكيد الخروج للضرورة</button>}{error&&<p role="status">{error}</p>}</div></main>;
}
