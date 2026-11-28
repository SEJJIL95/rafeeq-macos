import {readFinalBackgrounds,pickFinalBackground} from './finalBackgroundLibrary';
import {Info,Check,Clock3,X} from 'lucide-react';
import {useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import type {CompanionConfig,PrayerPlan} from '../core/companionModel';
import {prayerNames} from '../core/companionModel';
import baseHTML from './stitch/strict-final.html?raw';
import {applyNotificationBackgrounds,backgroundPreferences} from './notificationBackgrounds';
import {temporaryDuration,createChallenge,finalCanRecord,matchesChallenge,type FinalMethod,type FinalSession} from './strictFinalModel';
import './strictFinalBase.css';
import './strictFinal.css';
const duration=(ms:number)=>{const n=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`};
function Help({text}:{text:string}){const id=useId();return <span className="final-help"><button type="button" aria-label="معلومات" aria-describedby={id}><Info size={15}/></button><span id={id} role="tooltip">{text}</span></span>}
export function StrictFinalScreen({pauseUnavailable=false,onNotYet=()=>{},background="inherit",backgroundMotion=true,forceMotion=false,plan,timeZone,session,now,method,minutes,remaining,preview,recording,onRecord,onPause,onPreviewEnd,onAdvance}:{pauseUnavailable?:boolean;onNotYet?:()=>void;background?:string;backgroundMotion?:boolean;forceMotion?:boolean;plan:PrayerPlan;timeZone:string;session:FinalSession;now:number;method:FinalMethod;minutes:number;remaining:number;preview:boolean;recording:boolean;onRecord:()=>void;onPause:()=>void;onPreviewEnd:()=>void;onAdvance:(ms:number)=>void}){
 const host=useRef<HTMLDivElement>(null),actions=useRef<HTMLDivElement|null>(null),[ready,setReady]=useState(false),[expanded,setExpanded]=useState(false),[answer,setAnswer]=useState(''),[challenge,setChallenge]=useState('');
 useLayoutEffect(()=>{
  const root=host.current!;root.innerHTML=baseHTML;
  const card=root.querySelector<HTMLElement>('#strictFinalCard')!;
  card.querySelector('[data-onclick="closePrepModal()"]')?.remove();
  const old=card.querySelector('[data-onclick*="handleModalAction"]')!.parentElement!;old.remove();
  const area=document.createElement('div');area.className='strict-final-actions';card.append(area);actions.current=area;
  const clip=document.createElement('div');clip.className='final-background-clip';clip.setAttribute('aria-hidden','true');const art=document.createElement('div');art.className='final-background-art';clip.append(art);card.prepend(clip);
  card.setAttribute('tabindex','-1');card.querySelector('h2')!.id='strict-final-title';
  const modal=root.querySelector<HTMLElement>('#strictFinalModal')!;modal.setAttribute('aria-labelledby','strict-final-title');modal.classList.add('notification-fullscreen');modal.classList.remove('backdrop-blur-sm');
  card.querySelector('h2')!.textContent=`حان وقت صلاة ${prayerNames[plan.prayer]}`;
  card.querySelector('h2 + p')!.textContent='سيب شغلك في أمان، وخد وقتك للصلاة. رفيق مستني رجوعك.';
  card.querySelector('.inline-flex span:last-child')!.textContent='حان الآن وقت الصلاة';
  const capsule=card.querySelector('.mb-6')!;capsule.className='strict-final-route-meta';capsule.textContent=plan.mosque.name+' • نهاية المسار '+plan.availableAgainAt.toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit',timeZone});

  const prefs=readFinalBackgrounds({strictFinalBackground:background,strictFinalBackgroundMotion:backgroundMotion} as CompanionConfig);
  const preset=pickFinalBackground(prefs,session.key+':'+session.shownAt,preview);
  card.dataset.background=preset.id;card.dataset.finalBackground=preset.id;
  card.classList.toggle('final-photo-background',!!preset.image);card.classList.toggle('final-photo-light',preset.light);
  card.classList.toggle('custom-notification-background',!!preset.image);
  if(preset.image)card.style.setProperty('--notification-art',`url("${preset.image}")`);
  card.classList.toggle('notification-background-motion',prefs.motion);
  card.classList.toggle('notification-motion-override',prefs.forceMotion);
  card.focus();setReady(true);
 },[]);
 useLayoutEffect(()=>{host.current!.inert=recording;host.current!.setAttribute('aria-hidden',String(recording))},[recording]);
 const canRecord=finalCanRecord(session,now),valid=matchesChallenge(method,answer,challenge);
 function expand(){setAnswer('');setChallenge(createChallenge());setExpanded(true)}
 return <div className="stitch strict-final-root" dir="rtl" ref={host} onKeyDown={e=>{
  if(recording)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setExpanded(false)}
  if(e.key==='Tab'){const card=host.current!.querySelector<HTMLElement>('#strictFinalCard')!,items=Array.from(card.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)'));const first=items[0],last=items.at(-1);if(!first)return;if(!card.contains(document.activeElement)){e.preventDefault();first.focus()}else if(e.shiftKey&&(document.activeElement===first||document.activeElement===card)){e.preventDefault();last?.focus()}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===card)){e.preventDefault();first.focus()}}
 }}>{ready&&actions.current&&createPortal(<>
  <div className="strict-final-count"><div><span>عداد الصلاة والعودة</span><Help text="التنبيه يقفل تلقائيًا عند نهاية المسار؛ انتهاء العد وحده مش تسجيل للصلاة."/></div><strong dir="ltr" data-testid="final-route-count">{duration(session.end-now)}</strong></div>
  {session.arrivalPending?<div className="strict-final-arrival"><p>فتحت رفيق بعد الأذان. صلّيت بالفعل؟</p><button className="strict-final-primary" onClick={onRecord}>أيوه، أسجّل الصلاة</button><button className="strict-final-secondary" onClick={onNotYet}>لسه، هقوم أصلّي</button></div>:<button className="strict-final-primary strict-final-record" disabled={!canRecord} onClick={onRecord}><span><Check size={18}/>صليت ورجعت</span>{!canRecord&&<small>متاح بعد <b dir="ltr" data-testid="final-record-count">{duration(session.shownAt+300000-now)}</b></small>}</button>}
  {!expanded?<div className="strict-final-open-row"><button className="strict-final-secondary strict-final-open" disabled={remaining<=0||pauseUnavailable} onClick={expand}><Clock3 size={16}/>فتح مؤقت {temporaryDuration(minutes)}</button><small className="strict-final-remaining">{pauseUnavailable?'الفتح المؤقت غير متاح حاليًا':remaining>0?`متبقي اليوم: ${remaining.toLocaleString('ar-EG')}`:'استُخدمت فرص اليوم'}<Help text="المدة ثابتة حسب إعداداتك. كل فتح يستهلك فرصة، وبعد عودة الشاشة تبدأ خمس دقائق جديدة؛ نهاية المسار لا تتغير."/></small></div>:<form className="strict-final-challenge" onSubmit={e=>{e.preventDefault();if(valid&&remaining>0)onPause()}}>
   <p>الجهاز هيفتح {temporaryDuration(minutes)}، وبعدها شاشة الصلاة هيرجع وتبدأ مهلة الخمس دقايق من جديد.</p>
   {method!=='confirm'&&<label>{method==='digits'?'اكتب الأرقام الظاهرة':'اكتب كلمة رفيق'}<strong className="strict-final-code" dir={method==='digits'?'ltr':'rtl'}>{method==='digits'?challenge:'رفيق'}</strong><input autoFocus aria-label={method==='digits'?'إعادة كتابة الأرقام':'إعادة كتابة كلمة رفيق'} dir={method==='digits'?'ltr':'rtl'} inputMode={method==='digits'?'numeric':'text'} autoComplete="off" spellCheck={false} maxLength={method==='digits'?5:12} value={answer} onChange={e=>setAnswer(e.target.value)}/></label>}
   <div><button className="strict-final-primary" disabled={!valid||remaining<=0||pauseUnavailable} type="submit">افتح مؤقتًا</button><button type="button" className="strict-final-secondary" onClick={()=>setExpanded(false)}>رجوع</button></div>
  </form>}
  {preview&&<div className="strict-final-preview" role="group" aria-label="أدوات المعاينة"><span>معاينة</span><button title="تقديم وقت المعاينة خمس دقائق؛ لا يغيّر وقتك الحقيقي" onClick={()=>onAdvance(300000)}>تقديم ٥ دقائق</button><button title="تجربة انتهاء المسار تلقائيًا" onClick={()=>onAdvance(Math.max(0,session.end-now))}>نهاية المسار</button><button title="إنهاء المعاينة بدون تغيير سجلك" aria-label="إنهاء المعاينة" onClick={onPreviewEnd}><X size={16}/></button></div>}

 </>,actions.current)}</div>;
}
