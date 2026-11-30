import {PauseStrip} from './PauseStrip';
import './pauseWidget.css';
import {useEffect,useMemo,useRef,useState} from 'react';
import {buildCompanionPlans,dayKey,type CompanionConfig,type PrayerPlan} from '../core/companionModel';
import {plansForDate} from '../core/prayerRecords';
import type {PrayerRecords} from '../core/prayerRecords';
import {PrayerEntryDialog} from './PrayerEntryDialog';
import {StrictFinalScreen} from './StrictFinalScreen';
import {finalPhase,finalSettings,newFinalSession,pauseFinal,type FinalSession,type FinalUsage} from './strictFinalModel';
function read<T>(key:string,fallback:T):T{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
function readSessions(){const raw=read<Record<string,FinalSession>>('rafeeq.strictFinalSessions',{});return Object.fromEntries(Object.entries(raw&&typeof raw==='object'?raw:{}).filter(([key,s])=>s&&s.key===key&&[s.end,s.shownAt,s.pauseUntil].every(Number.isFinite)&&typeof s.done==='boolean'&&(s.arrivalPending===undefined||typeof s.arrivalPending==='boolean')))}
function readUsage(){const raw=read<FinalUsage[]>('rafeeq.strictFinalUsage',[]);return Array.isArray(raw)?raw.filter(u=>u&&Number.isFinite(u.at)&&typeof u.key==='string'):[]}
export function StrictFinalController({config,plans,records,recording,suspended,onRecord,onBlocking,onPreview,onMessage}:{config:CompanionConfig;plans:PrayerPlan[];records:PrayerRecords;recording:boolean;suspended:boolean;onRecord:(key:string)=>void;onBlocking:(value:boolean)=>void;onPreview:(value:boolean)=>void;onMessage:(value:string)=>void}){
 const [now,setNow]=useState(Date.now()),[sessions,setSessions]=useState(readSessions),[usage,setUsage]=useState(readUsage),[preview,setPreview]=useState<{plan:PrayerPlan;config:CompanionConfig;session:FinalSession;offset:number;usage:FinalUsage[]}|null>(null),[previewRecording,setPreviewRecording]=useState(false),[error,setError]=useState(''),[hiddenPauseKey,setHiddenPauseKey]=useState(''),[nativeFault,setNativeFault]=useState(''),[retry,setRetry]=useState(0);
 const startedAt=useRef(Date.now()).current;
 const callbacks=useRef({onRecord,onBlocking,onPreview,onMessage});callbacks.current={onRecord,onBlocking,onPreview,onMessage};
 const previousDate=dayKey(new Date(now-86400000),config.timeZone);
 const previousPlans=useMemo(()=>plansForDate(previousDate,config),[previousDate,config]);
 const activePlans=[...previousPlans,...plans];
 const settings=finalSettings(preview?.config||config),clock=now+(preview?.offset||0);
 const candidate=preview?.plan||(settings.enabled&&!suspended?activePlans.find(p=>+p.adhanAt<=now&&now<(sessions[p.key]?.end??+p.availableAgainAt)&&!records[p.key]&&!sessions[p.key]?.done):undefined);
 const session=preview?.session||(candidate?sessions[candidate.key]:undefined),phase=session?finalPhase(session,clock):'ended',blocking=!!candidate&&phase==='showing';
 const currentSession=useRef({session,candidate,preview});currentSession.current={session,candidate,preview};
 const today=dayKey(new Date(clock),(preview?.config||config).timeZone),allUsage=preview?.usage||usage,remaining=Math.max(0,settings.limit-allUsage.filter(u=>dayKey(new Date(u.at),config.timeZone)===today).length);
 useEffect(()=>{const tick=()=>setNow(Date.now()),id=setInterval(tick,500);window.addEventListener('focus',tick);document.addEventListener('visibilitychange',tick);return()=>{clearInterval(id);window.removeEventListener('focus',tick);document.removeEventListener('visibilitychange',tick)}},[]);
 useEffect(()=>{if(!candidate||session||preview)return;const value={...newFinalSession(candidate,now),arrivalPending:startedAt>+candidate.adhanAt+60000};setSessions(s=>({...s,[candidate.key]:value}))},[candidate?.key,!!session,!!preview,now]);
 useEffect(()=>{try{localStorage.setItem('rafeeq.strictFinalSessions',JSON.stringify(sessions))}catch{setError('تعذّر حفظ حالة التنبيه؛ الفتح المؤقت غير متاح حتى يتوفر الحفظ.')}},[sessions]);
 useEffect(()=>{try{if(localStorage.getItem('rafeeq.strictFinalUsage')===null)localStorage.setItem('rafeeq.strictFinalUsage','[]')}catch{setError('تعذّر حفظ حالة الفتح المؤقت.')}const refresh=(e:StorageEvent)=>{if(e.key==='rafeeq.strictFinalUsage')setUsage(readUsage())};window.addEventListener('storage',refresh);return()=>window.removeEventListener('storage',refresh)},[]);
 useEffect(()=>{callbacks.current.onBlocking(blocking);window.dispatchEvent(new CustomEvent('rafeeq-final-blocking',{detail:blocking}));document.documentElement.classList.toggle('strict-final-active',blocking);return()=>{callbacks.current.onBlocking(false);window.dispatchEvent(new CustomEvent('rafeeq-final-blocking',{detail:false}));document.documentElement.classList.remove('strict-final-active')}},[blocking]);
 function returnPause(at=Date.now()){
  const {session:s,candidate:p,preview:v}=currentSession.current;if(!s||!p)return;
  const next={...s,pauseUntil:0,shownAt:at+(v?.offset||0)};
  if(v)setPreview({...v,session:next});else setSessions(sessions=>({...sessions,[p.key]:next}));
 }
 useEffect(()=>{if(!('__TAURI_INTERNALS__' in window))return;let closed=false,off:(()=>void)|undefined;void import('@tauri-apps/api/event').then(async({listen})=>{const remove=await listen<{atMs:number}>('final-pause-returned',e=>returnPause(e.payload.atMs));if(closed)remove();else off=remove}).catch(()=>setError('تعذّر ربط زر الرجوع من الفتح المؤقت.'));return()=>{closed=true;off?.()}},[]);
 useEffect(()=>{callbacks.current.onPreview(!!preview)},[!!preview]);
 useEffect(()=>{const start=(event:Event)=>{const c=(event as CustomEvent<CompanionConfig>).detail;const source=buildCompanionPlans(new Date(),c).find(p=>+p.availableAgainAt>Date.now());if(!source)return;const at=Date.now(),shift=at-+source.adhanAt,plan={...source,adhanAt:new Date(at),availableAgainAt:new Date(+source.availableAgainAt+shift),endsAt:source.endsAt?new Date(+source.endsAt+shift):undefined};setPreviewRecording(false);setPreview({plan,config:c,session:newFinalSession(plan,at),offset:0,usage:[]});setNow(at)};window.addEventListener('rafeeq-preview-final',start);return()=>window.removeEventListener('rafeeq-preview-final',start)},[]);
 function finishPreview(){setPreviewRecording(false);setPreview(null);callbacks.current.onMessage('انتهت معاينة تنبيه الأذان؛ لم تتغير بيانات الصلاة الحقيقية.')}
 useEffect(()=>{if(preview&&phase==='ended')finishPreview()},[!!preview,phase]);
 // The native lease uses wall-clock deadlines, including during hidden/suspended webviews.
 const hadNative=useRef(false);
 useEffect(()=>{
  if(!('__TAURI_INTERNALS__' in window))return;
  let cancelled=false,timer:ReturnType<typeof setTimeout>|undefined;
  const active=!!session&&!!candidate&&phase!=='ended';
  if(!active&&!hadNative.current)return;
  hadNative.current=active;
  const offset=preview?.offset||0,payload={endMs:active?session!.end-offset:0,pauseUntilMs:active&&phase==='paused'?session!.pauseUntil-offset:0};
  async function sync(attempt=0){try{const {invoke}=await import('@tauri-apps/api/core');if(cancelled)return;await invoke('sync_final_focus',payload);if(!cancelled)setNativeFault('')}
   catch(cause){if(cancelled)return;console.error('final focus sync',cause);try{localStorage.setItem('rafeeq.lastFinalFocusError',JSON.stringify({at:Date.now(),detail:String(cause),payload}))}catch{}
    if(attempt<2)timer=setTimeout(()=>void sync(attempt+1),600*(attempt+1));else setNativeFault('تعذّر ضبط نافذة التنبيه على الماك. حاول مجددًا؛ فرص الفتح المؤقت لم تتغير.');}}
  void sync();return()=>{cancelled=true;if(timer)clearTimeout(timer)};
 },[candidate?.key,session?.end,session?.pauseUntil,phase,preview?.offset,retry]);
 useEffect(()=>()=>{if(hadNative.current)void import('@tauri-apps/api/core').then(({invoke})=>invoke('sync_final_focus',{endMs:0,pauseUntilMs:0})).catch(()=>{})},[]);
 function pause(){if(!session||!candidate||phase!=='showing'||remaining<=0||error||nativeFault)return;const actualUsage=preview?preview.usage:readUsage();if(actualUsage.filter(u=>dayKey(new Date(u.at),config.timeZone)===today).length>=settings.limit){if(!preview)setUsage(actualUsage);return}const next=pauseFinal(session,clock,settings.minutes),entry={at:clock,key:candidate.key,method:settings.method,minutes:settings.minutes};if(preview)setPreview({...preview,session:next,usage:[...preview.usage,entry]});else{try{localStorage.setItem('rafeeq.strictFinalUsage',JSON.stringify([...actualUsage,entry]));localStorage.setItem('rafeeq.strictFinalSessions',JSON.stringify({...sessions,[candidate.key]:next}))}catch{setError('تعذّر حفظ الفتح المؤقت؛ لم نفتح الجهاز.');return}setUsage([...actualUsage,entry]);setSessions(s=>({...s,[candidate.key]:next}))}}
 if(!candidate||!session||phase==='ended')return null;
 if(phase==='paused'){
  const pauseKey=candidate.key+':'+session.pauseUntil;
  if(('__TAURI_INTERNALS__' in window)&&!error&&!nativeFault)return null;
  return hiddenPauseKey===pauseKey?null:<aside className="strict-final-pause" dir="rtl"><PauseStrip remaining={session.pauseUntil-clock} onReturn={()=>returnPause()} onHide={()=>setHiddenPauseKey(pauseKey)}/></aside>;
 }

 return <><StrictFinalScreen pauseUnavailable={!!error||!!nativeFault} onNotYet={()=>{if(candidate&&session)setSessions(s=>({...s,[candidate.key]:{...session,arrivalPending:false,shownAt:clock}}))}} key={candidate.key+':'+session.shownAt} background={(preview?.config||config).strictFinalBackground||"inherit"} backgroundMotion={(preview?.config||config).strictFinalBackgroundMotion!==false} forceMotion={!!(preview?.config||config).strictForceMotion} plan={candidate} timeZone={(preview?.config||config).timeZone} session={session} now={clock} method={settings.method} minutes={settings.minutes} remaining={remaining} preview={!!preview} recording={recording||previewRecording} onRecord={()=>preview?setPreviewRecording(true):callbacks.current.onRecord(candidate.key)} onPause={pause} onPreviewEnd={finishPreview} onAdvance={ms=>preview&&setPreview({...preview,offset:preview.offset+ms})}/>{(error||nativeFault)&&<div className="strict-final-error" role="alert">{error||nativeFault}{nativeFault&&<button onClick={()=>setRetry(v=>v+1)}>إعادة المحاولة</button>}</div>}{previewRecording&&preview&&<PrayerEntryDialog plan={candidate} initialPlace="mosque" now={new Date(clock)} demo save={finishPreview} remove={()=>{}} close={()=>setPreviewRecording(false)}/>}</>;
}
