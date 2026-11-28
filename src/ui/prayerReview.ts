import {canRegisterPrayer,type MissedPrayers} from '../core/prayerReview';
import {dayKey,prayerNames,type PrayerPlan,type CompanionConfig} from '../core/companionModel';
import {type PrayerRecords,plansForDate} from '../core/prayerRecords';
type Access={today:PrayerPlan[];now:Date;config:CompanionConfig;demo?:boolean;state?:Record<string,{kind?:string}>;records?:PrayerRecords;missedPrayers?:MissedPrayers;returned:(key?:string)=>void;markMissed?:(key:string)=>void};
const deferKey='rafeeq.prayerReviewDeferred';
function readDeferred(){try{const v=JSON.parse(localStorage.getItem(deferKey)||'[]');return new Set<string>(Array.isArray(v)?v.filter(k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}:(fajr|dhuhr|asr|maghrib|isha)$/.test(k)):[])}catch{return new Set<string>()}}
export function initializePrayerReview(root:HTMLElement,access:()=>Access,history=false){
 const section=document.createElement('div');section.setAttribute('role','region');section.className='prayer-review';section.id='prayerReview';section.setAttribute('aria-label','صلوات غير مسجلة');
 const prompt=document.createElement('div');prompt.id='prayerReturnPrompt';prompt.className='away-state';prompt.hidden=true;
 if(history)root.querySelector('main')?.append(section);else{root.querySelector('[data-purpose="top-bento-cards"]')?.after(section);root.querySelector('main')?.prepend(prompt)}
 let mode=!!access().demo,deferred=mode?new Set<string>():readDeferred(),signature='',collapseNext=false;
 const button=(label:string,action:()=>void)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;return b};
 function update(){const v=access(),records=v.records||{},missed=v.missedPrayers||{};
 if(mode!==!!v.demo){mode=!!v.demo;deferred=mode?new Set<string>():readDeferred();signature=''}
 const pending=history?[]:v.today.filter(p=>canRegisterPrayer(p,+v.now,records,missed));
 const latest=history?undefined:v.today.filter(p=>+p.adhanAt<=+v.now).at(-1),top=latest&&pending.some(p=>p.key===latest.key)&&!deferred.has(latest.key)?latest:undefined;
 const middle=pending.filter(p=>p.key!==top?.key),outstanding=Object.keys(missed).filter(key=>!records[key]&&(history||key.split(':')[0]===dayKey(v.now,v.config.timeZone))).sort(),madeUp=Object.values(records).filter(r=>r.timing==='makeup').length;
 const next=JSON.stringify([pending.map(p=>[p.key,v.state?.[p.key]?.kind]),top?.key,[...deferred],outstanding,madeUp,history]);if(signature===next)return;signature=next;
 const expanded=section.querySelector<HTMLDetailsElement>('#unregisteredFold')?.open===true;
 section.replaceChildren();prompt.replaceChildren();prompt.hidden=!top;
 if(top){const label=document.createElement('span');label.textContent=v.state?.[top.key]?.kind==='going'?`اخترت القيام لصلاة ${prayerNames[top.prayer]} · بعد ما تخلص، أكّد إنك صليت لتتسجّل.`:`صلاة ${prayerNames[top.prayer]} · بعد ما تخلص، أكّد إنك صليت لتتسجّل.`;const actions=document.createElement('div');const later=button('لسه ما صليتش',()=>{const next=new Set(deferred);next.add(top.key);try{if(!mode)localStorage.setItem(deferKey,JSON.stringify([...next].sort().slice(-400)));deferred=next;collapseNext=true;signature='';update()}catch{label.textContent='تعذّر حفظ اختيار العرض؛ الصلاة ما زالت غير مسجلة. حاول مجددًا.'}});later.className='prayer-secondary';actions.append(button('صليت',()=>access().returned(top.key)),later);prompt.append(label,actions);prompt.dataset.prayerKey=top.key}else delete prompt.dataset.prayerKey;
 section.hidden=history?!outstanding.length&&!madeUp:!middle.length&&!outstanding.length;
 let target:HTMLElement=section;
 if(!history&&(middle.length||outstanding.length)){const fold=document.createElement('details');fold.id='unregisteredFold';fold.open=collapseNext?false:expanded;const summary=document.createElement('summary');summary.textContent=`صلوات غير مسجلة · ${(middle.length+outstanding.length).toLocaleString('ar-EG')}`;fold.append(summary);section.append(fold);target=fold;const note=document.createElement('p');note.textContent='بنهاية اليوم، أي صلاة غير مسجلة تدخل القضاء تلقائيًا من تاريخ بداية المتابعة. لو صلّيتها ونسيت التسجيل، سجّلها لاحقًا في السجل كصلاة أديتها في وقتها.';fold.append(note)}collapseNext=false;
 middle.forEach(plan=>{const row=document.createElement('div');row.className='prayer-review-row';row.dataset.prayerKey=plan.key;const label=document.createElement('span');label.textContent=`${prayerNames[plan.prayer]} · غير مسجلة`;row.append(label,button('صليتها',()=>access().returned(plan.key)));target.append(row)});
 if(outstanding.length){const fold=document.createElement('details'),summary=document.createElement('summary');summary.textContent=`صلوات لم أُصلِّها · ${outstanding.length.toLocaleString('ar-EG')}`;fold.append(summary);const hint=document.createElement('p');hint.textContent='من بداية المتابعة، الصلاة التي انتهى يومها دون تسجيل تُضاف للقضاء. لو صلّيتها وقتها ونسيت التسجيل، صحّح أداءها من النموذج.';fold.append(hint);
 outstanding.forEach(key=>{const plan=plansForDate(key.split(':')[0],v.config).find(p=>p.key===key);if(!plan)return;const row=document.createElement('div');row.className='prayer-review-row';const label=document.createElement('span');label.textContent=`${prayerNames[plan.prayer]} · ${new Date(plan.dateKey+'T12:00:00Z').toLocaleDateString('ar-EG',{timeZone:'UTC',day:'numeric',month:'short'})}`;row.append(label,button('سجّل قضاءها',()=>access().returned(key)));fold.append(row)});target.append(fold)}
 if(history&&madeUp){const note=document.createElement('p');note.textContent=`صلوات مسجّلة قضاء: ${madeUp.toLocaleString('ar-EG')} · محفوظة في السجل ولا تُحسب ضمن أيام الانتظام والأوسمة.`;section.append(note)}
 }
 return update;
}
