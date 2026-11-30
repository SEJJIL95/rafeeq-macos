import {feedbackUrl} from '../core/communityLinks';
import {appVersionLabel} from '../core/appVersion';
import {methodNames} from './calculationMethodNames';
import {coachingMessages} from './coachingContent';
import {initializePrayerReview} from './prayerReview';
import type {MissedPrayers} from '../core/prayerReview';
import {applyNotificationBackgrounds} from './notificationBackgrounds';
import {initializePrayerHistory} from './prayerHistory';
import historyHTML from './stitch/history.html?raw';
import {reminderContent} from '../core/dailyContent';
import {type PrayerRecord,type PrayerDetails,type PrayerRecords,type PrayerPlace} from '../core/prayerRecords';
import {type Activity} from '../core/companionModel';
import {formatClock,formatClockMinute} from '../core/clockDisplay';
import {useLayoutEffect,useRef} from 'react';
import dayHTML from './stitch/day.html?raw';
import settingsHTML from './stitch/settings.html?raw';
import {builtInMethods} from '../core/adapters';
import {buildCompanionPlans,validConfig,dayKey,minuteInDay,prayerNames,snoozeResponse,type CompanionConfig,type PrayerPlan,type Responses,type Salah} from '../core/companionModel';
import './stitch/generated.css';
import './stitch/bridge.css';
import {activeJourneyStage,journeyTimes} from './journeyStage';
import {initializeSettingsTabs} from './settingsTabs';
import {initializeSettingsUX} from './settingsUX';
import {numericDraft} from '../core/settingsUX';
const sharedHeader=dayHTML.slice(0,dayHTML.indexOf('<main '));


type Props = {
 tab:string; config:CompanionConfig; draft:CompanionConfig; setDraft:(c:CompanionConfig)=>void;
 now:Date; today:PrayerPlan[]; plans:PrayerPlan[]; upcoming:PrayerPlan; shown:PrayerPlan; modal:PrayerPlan|null;
 state:Responses; target:{label:string;at:number;progress:number;phase:string}; verse:string[];
 time:(d:Date)=>string; duration:(n:number)=>string; muted:boolean; showReminder:boolean; message:string;
 navigate:(tab:string)=>void; select:(key:string)=>void; open:()=>void; close:()=>void;
 act:(action:'going'|'snoozed'|'excuse',place?:PrayerPlace,key?:string)=>void; toggleReminder:()=>void; hideReminder:()=>void;
 toggleMute:()=>void; sound:()=>void; save:()=>void; saveLocation?:(name?:string)=>Promise<void>; backup:(settings?:boolean,history?:boolean)=>void|Promise<string|undefined>; restore:(f:File)=>void;
 startDemo:()=>void; preview:(kind:'toast'|'modal')=>void; endDemo:()=>void; advanceDemo:()=>void; jumpDemo:()=>void; demo:boolean; returned:(key?:string)=>void; celebrationManaged?:boolean;records?:PrayerRecords;missedPrayers?:MissedPrayers;markMissed?:(key:string)=>void;quickRecord?:(key:string,place:PrayerPlace|null,details:PrayerDetails)=>void;restorePrayer?:(key:string,previous?:PrayerRecord,start?:string)=>void;trackingStart?:string;editTrackingStart?:()=>void;changeTrackingStart?:(date:string)=>void;routeAssumptions?:{distanceMeters:number|null};changeRouteAssumptions?:(value:{distanceMeters:number|null})=>void; logs?:Activity[];postponeConfirmation?:(key:string)=>void;exportRecords?:()=>void;storageError:boolean;
};
const text=(node:Element|null|undefined,value:string)=>{if(node&&node.textContent!==value)node.textContent=value;};
function lastText(node:Element|null,value:string){if(!node)return;const label=Array.from(node.childNodes).reverse().find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent?.trim());if(label){label.textContent=value;return}const children=Array.from(node.children).filter(n=>!n.classList.contains('material-symbols-outlined'));text(children[children.length-1]||node,value)}
function field(label:string,key:string,value:string|number,type='text') {
 const wrap=document.createElement('label');wrap.className='stitch-field';
 const span=document.createElement('span');span.textContent=label;
 const input=document.createElement('input');input.type=type;input.dataset.field=key;input.value=String(value);if(type==='number')input.step='any';
 wrap.append(span,input);return wrap;
}
export function StitchView(p:Props){
 const ref=useRef<HTMLDivElement>(null), current=useRef(p);current.current=p;
 const updateSettings=useRef<(()=>void)|null>(null);
 const updateReview=useRef<(()=>void)|null>(null);
 const updateHistory=useRef<(()=>void)|null>(null);
 const history=p.tab==='activity',settings=p.tab==='settings';
 const html=history?sharedHeader+historyHTML:settings?sharedHeader+settingsHTML:dayHTML;
 useLayoutEffect(()=>{
  const root=ref.current!;
  root.innerHTML=html;updateReview.current=null;
  if(!settings){updateReview.current=initializePrayerReview(root,()=>current.current,history);updateReview.current()}
  root.querySelectorAll('[data-onclick]').forEach(node=>{
   const source=node.getAttribute('data-onclick')||'';
   const button=node as HTMLElement;
   button.onclick=e=>{
    const v=current.current;e.preventDefault();
    if(source.includes('toggleMuteAudio'))v.toggleMute();
    else if(source.includes('playGentleBell'))v.sound();
    else if(source.includes('toggleSideReminder'))v.toggleReminder();
    else if(source.includes('closeSideReminder'))v.hideReminder();
    else if(source.includes('openPrepModal'))v.open();
    else if(source.includes('closePrepModal'))v.close();
    else if(source.includes('handleModalAction')){if(source.includes('عذر')){const options=root.querySelector<HTMLElement>('#planOptions');if(options)options.hidden=!options.hidden}else v.act(source.includes('قوم دلوقتي')?'going':'snoozed');}
    else if(source.includes('handleToastAction')){v.hideReminder();if(source.includes('تأجيل'))v.act('snoozed');else v.act('going');}
    else if(source.includes('adjustOffset')){const m=source.match(/adjustOffset\('([^']+)',\s*(-?\d+)/);if(m){const key=m[1] as Salah;v.setDraft({...v.draft,offsets:{...v.draft.offsets,[key]:Math.max(-30,Math.min(30,v.draft.offsets[key]+Number(m[2])))}})}}
   };
  });
  const q=(s:string)=>root.querySelector(s);
  const adjust=root.querySelector<HTMLButtonElement>('[data-purpose="top-bento-cards"] [data-onclick="openPrepModal()"]');
  if(adjust){adjust.id='adjustNotifications';adjust.removeAttribute('data-onclick');adjust.className='journey-toggle';adjust.textContent='ضبط التنبيهات';adjust.onclick=()=>{try{sessionStorage.setItem('rafeeq.settingsTab','2')}catch{}current.current.navigate('settings')};}
  const aboutLogo=root.querySelector<HTMLButtonElement>('.rafeeq-about-logo');
  if(aboutLogo)aboutLogo.onclick=()=>window.dispatchEvent(new Event('rafeeq-open-about'));
  const footerLinks=root.querySelector<HTMLElement>('#homeFooterLinks');
  if(footerLinks){
   const aboutButton=document.createElement('button');aboutButton.type='button';aboutButton.textContent='عن رفيق';aboutButton.onclick=()=>window.dispatchEvent(new Event('rafeeq-open-about'));
   const separator=document.createElement('span');separator.textContent='·';separator.setAttribute('aria-hidden','true');
   const feedback=document.createElement('a');feedback.href=feedbackUrl;feedback.target='_blank';feedback.rel='noopener noreferrer';feedback.textContent='شاركنا رأيك';feedback.title='اقتراح، مشكلة، أو تجربة حابب تحكيها';
   const status=document.createElement('span');status.setAttribute('role','status');
   let opening=false;feedback.onclick=event=>{if(!('__TAURI_INTERNALS__' in window))return;event.preventDefault();if(opening)return;opening=true;void import('@tauri-apps/plugin-shell').then(({open})=>open(feedbackUrl)).then(()=>{status.textContent=''}).catch(()=>{status.textContent='تعذر فتح الفورم؛ حاول مرة ثانية.'}).finally(()=>{opening=false})};
   footerLinks.replaceChildren(aboutButton,separator,feedback,status);
  }
  const headerNav=root.querySelectorAll('header nav a');
  (headerNav[0] as HTMLElement).onclick=e=>{e.preventDefault();current.current.navigate('day')};
  text(headerNav[1],'الإحصائيات');(headerNav[1] as HTMLElement).onclick=e=>{e.preventDefault();current.current.navigate('activity')};
  (q('header button[title="الإعدادات"]') as HTMLElement).onclick=()=>current.current.navigate('settings');
  if(settings){headerNav[0].classList.remove('bg-[#102E26]','text-white');headerNav[0].classList.add('text-stone-600');q('header button[title="الإعدادات"]')?.setAttribute('aria-current','page')}
  if(history){headerNav[0].classList.remove('bg-[#102E26]','text-white');headerNav[1].classList.add('history-active');headerNav[1].setAttribute('aria-current','page');updateHistory.current=initializePrayerHistory(root,()=>current.current);updateHistory.current();return;}
  if(!settings){
   q('#prepModalCard')?.setAttribute('tabindex','-1');
   q('#prepModal')?.setAttribute('aria-labelledby','stitch-modal-title');
   q('#prepModalCard h2')?.setAttribute('id','stitch-modal-title');
   (q('#prepModal') as HTMLElement).onclick=e=>{if(e.target===q('#prepModal'))current.current.close()};
   q('#prepModalCard')?.removeAttribute('data-onclick');
   const nav=root.querySelectorAll('header nav a');
   const timeline=q('[data-purpose="refined-24h-timeline"]')!;
   const track=timeline.querySelector('.shadow-inner')!,ruler=track.previousElementSibling!;
   const scroller=document.createElement('div'),scale=document.createElement('div');
   scroller.className='stitch-timeline-scroll';scale.className='stitch-timeline-scale';ruler.parentElement!.insertBefore(scroller,ruler);scroller.append(scale);scale.append(ruler,track);
   const journey=q('[data-purpose="mosque-route-journey"]')!,cards=journey.querySelector('.md\\:grid-cols-5') as HTMLElement;
   cards.id='journeyDetails';cards.hidden=true;
   cards.querySelectorAll<HTMLElement>(':scope > div').forEach((card,i)=>{
    card.dataset.stage=String(i);card.className='journey-detail';
    const number=card.querySelector('.w-7')!;number.className='journey-number';
   });
   const compact=document.createElement('div');compact.id='journeyCompact';compact.className='journey-compact';
   cards.querySelectorAll(':scope > div').forEach((card,i)=>{
    const stage=document.createElement('div');stage.className='journey-mini';stage.dataset.stage=String(i);
    stage.innerHTML='<span class="journey-number"></span><strong dir="ltr"></strong><span class="journey-mini-label"></span><small></small>';
    stage.firstElementChild!.textContent=(i+1).toLocaleString('ar-EG');
    const icon=card.querySelector('svg')?.cloneNode(true);if(icon)stage.querySelector('.journey-mini-label')!.append(icon);
    const label=document.createElement('span');stage.querySelector('.journey-mini-label')!.append(label);compact.append(stage);
   });cards.before(compact);
   const toggle=document.createElement('button');toggle.id='journeyToggle';toggle.className='journey-toggle';toggle.type='button';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','journeyDetails');toggle.textContent='عرض التفاصيل ⌄';
   toggle.onclick=()=>{const expanded=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(expanded));cards.hidden=!expanded;compact.hidden=expanded;toggle.textContent=expanded?'عرض مختصر ⌃':'عرض التفاصيل ⌄'};
   journey.firstElementChild!.append(toggle);
   text(nav[1],'الإحصائيات');(nav[1] as HTMLElement).onclick=e=>{e.preventDefault();current.current.navigate('activity')};
   const settingsButton=q('header button[title="الإعدادات"]') as HTMLElement;settingsButton.onclick=()=>current.current.navigate('settings');
   const counter=document.createElement('strong');counter.id='reminderCountdown';counter.className='reminder-countdown';counter.dir='ltr';
   const progress=document.createElement('progress');progress.id='reminderProgress';progress.max=1;
   q('#sideReminderWidget')?.insertBefore(counter,q('#sideReminderWidget p'));q('#sideReminderWidget')?.insertBefore(progress,q('#sideReminderWidget p'));
   const detail=document.createElement('p');detail.id='modalLimits';detail.className='text-xs text-stone-500 mb-4';
   q('#prepModalCard')?.insertBefore(detail,q('#prepModalCard .w-full.flex'));
   const honest=document.createElement('p');honest.className='text-xs text-stone-500 mt-4';honest.textContent='تأكيد الصلاة يتم بعد الانتهاء بزر «صليت».';q('#prepModalCard')?.append(honest);
   const options=document.createElement('div');options.id='planOptions';options.className='plan-options';options.hidden=true;options.innerHTML='<p>تغيير الخطة لا يسجّل الصلاة مكتملة.</p><button type="button">هصلي في البيت</button><button type="button">عذر لهذه الصلاة</button><button type="button">رجوع</button>';const optionButtons=options.querySelectorAll('button');optionButtons[0].onclick=()=>current.current.act('going','home');optionButtons[1].onclick=()=>current.current.act('excuse');optionButtons[2].onclick=()=>options.hidden=true;q('#prepModalCard')!.append(options);
   lastText(q('[data-onclick*="handleModalAction"][data-onclick*="عذر"]'),'عذر أو تغيير الخطة');
   lastText(q('[data-onclick*="handleToastAction"][data-onclick*="إنهاء"]'),'هقوم دلوقتي');
   const away=document.createElement('div');away.id='awayState';away.className='away-state';away.innerHTML='<span></span><div><button type="button">صليت</button><button type="button" class="prayer-secondary">لسه ما صليتش</button></div><div class="confirmation-options" hidden><span>الصلاة لسه غير مؤكدة.</span><button type="button">هقوم دلوقتي</button><button type="button">ذكّرني بعد خمس دقائق</button><details><summary>تغيير الخطة</summary><button type="button">هصلي في البيت</button></details></div>';
   const pendingPlan=()=>{const v=current.current;return v.plans.find(p=>(!p.endsAt||+v.now<+p.endsAt)&&v.state[p.key]?.kind==='going'&&!v.records?.[p.key]&&!v.state[p.key]?.returnedAt&&(v.state[p.key]?.confirmAfter||0)<=+v.now)};
   const awayButtons=away.querySelectorAll<HTMLButtonElement>(':scope > div:first-of-type > button');awayButtons[0].onclick=()=>current.current.returned(pendingPlan()?.key);awayButtons[1].onclick=()=>{(away.querySelector('.confirmation-options') as HTMLElement).hidden=false};
   const confirmation=away.querySelector('.confirmation-options') as HTMLElement,confirmationButtons=confirmation.querySelectorAll('button');confirmationButtons[0].onclick=()=>{confirmation.hidden=true;current.current.postponeConfirmation?.(pendingPlan()?.key||current.current.upcoming.key)};confirmationButtons[1].onclick=()=>{confirmation.hidden=true;current.current.postponeConfirmation?.(pendingPlan()?.key||current.current.upcoming.key)};confirmationButtons[2].onclick=()=>{confirmation.hidden=true;current.current.act('going','home',pendingPlan()?.key)};q('main')?.prepend(away);
  
   const utility=document.createElement('div');utility.className='stitch-utility';utility.id='runtimeStatus';utility.innerHTML='<span></span><button type="button">تجربة المسار</button><button type="button">تقدّم دقيقة</button><button type="button">إنهاء التجربة</button><button type="button">وقت القيام</button>';
   const buttons=utility.querySelectorAll('button');(buttons[0] as HTMLElement).onclick=()=>current.current.startDemo();(buttons[1] as HTMLElement).onclick=()=>current.current.advanceDemo();(buttons[2] as HTMLElement).onclick=()=>current.current.endDemo();(buttons[3] as HTMLElement).onclick=()=>current.current.jumpDemo();q('main')?.prepend(utility);
   buttons[0].classList.add('demo-start');buttons[0].innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-bell" aria-hidden="true"><path d="M10.268 21a2 2 0 0 0 3.464 0"></path><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"></path></svg><span>تجربة المسار</span>';
  }else{
   const main=q('main')!;main.classList.remove('pt-20');

   const top=document.createElement('div');top.className='settings-back';top.innerHTML='<button type="button">رجوع ليومك</button><button type="button">المساجد ومدد كل صلاة</button>';
   (top.children[0] as HTMLElement).onclick=()=>current.current.navigate('day');(top.children[1] as HTMLElement).onclick=()=>current.current.navigate('mosques');main.prepend(top);
   text(q('h1 + p'),'خصّص الحسابات والتنبيه ومسار المسجد، ثم احفظ التفضيلات على جهازك.');
   text(q('h1')?.parentElement?.querySelector('.uppercase')||null,'تفضيلات رفيق');
   (q('#btn-save') as HTMLElement).onclick=()=>current.current.save();(q('#btn-reset') as HTMLElement).onclick=()=>current.current.setDraft(structuredClone(defaults));
   text(q('#save-alert .font-label-md'),'تم حفظ التفضيلات محليًا.');
   const cards=main.querySelectorAll('.lg\\:col-span-7 > div, .lg\\:col-span-5 > div');
   cards.forEach((card,i)=>card.setAttribute('data-card',String(i)));
   const location=q('[data-card="0"] .bg-surface-container-low')!;
   location.classList.remove('flex','flex-col','sm:flex-row');location.classList.add('grid','grid-cols-1','sm:grid-cols-2');
   location.innerHTML='';const values=current.current.draft;
   location.append(field('المدينة','city',values.city),field('خط العرض','latitude',values.latitude,'number'),field('خط الطول','longitude',values.longitude,'number'),field('المنطقة الزمنية','timeZone',values.timeZone));
   const method=q('[data-card="0"] select') as HTMLSelectElement;method.innerHTML='';builtInMethods.forEach(m=>{const o=document.createElement('option');o.value=m.id;o.textContent=methodNames[m.id]||m.displayName;method.append(o)});method.dataset.field='method';
   root.querySelectorAll<HTMLInputElement>('input[name="madhab"]').forEach(input=>{input.onchange=()=>current.current.setDraft({...current.current.draft,hanafi:input.value==='hanafi'})});
   text(q('[data-card="0"] .font-body-sm'),'مواقيت محسوبة محليًا؛ راجع مطابقتها مع مسجدك.');
   const notifications=q('[data-card="1"]')!;
   text(notifications.querySelector('.font-headline-sm'),'التنبيهات والمعاينة');
   text(notifications.querySelector('.font-body-sm'),'اختيار الصوت والخلفية وتجربة شكل التنبيه.');
   const badge=notifications.querySelector(':scope > div > span');text(badge,'معاينة التنبيهات');
   const controls=notifications.querySelector(':scope > .flex.flex-col.gap-space-md')!;
   controls.innerHTML='';
   controls.append(field('التهيئة قبل الأذان بالدقائق','lead',values.lead,'number'),field('إنهاء ما في يدك بالدقائق','windDown',values.windDown,'number'),field('الوصول قبل الأذان بالدقائق','early',values.early,'number'),field('مدة التأجيل بالدقائق','snooze',values.snooze,'number'),field('أقصى عدد تأجيلات','maxSnoozes',values.maxSnoozes,'number'));
   const mute=document.createElement('button');mute.id='settingsMute';mute.type='button';mute.className='stitch-control';mute.onclick=()=>current.current.toggleMute();controls.append(mute);
   const sample=document.createElement('button');sample.type='button';sample.textContent='استماع لنغمة التنبيه';sample.className='stitch-control';sample.onclick=()=>current.current.sound();controls.append(sample);
   const previews=document.createElement('div');previews.className='settings-previews';previews.innerHTML='<h3>معاينة التنبيهات</h3><p>تجربة مستقلة بساعة افتراضية؛ تسجيلاتها لا تُحفظ في إحصائياتك الحقيقية.</p><div><button type="button">معاينة التنبيه الجانبي</button><button type="button">معاينة نافذة الاستعداد</button></div>';
   const previewButtons=previews.querySelectorAll('button');previewButtons[0].className='stitch-control';previewButtons[1].className='stitch-control';previewButtons[0].onclick=()=>current.current.preview('toast');previewButtons[1].onclick=()=>current.current.preview('modal');controls.append(previews);
   const startup=document.createElement('label');startup.className='stitch-field';startup.innerHTML='<span>بدء رفيق مع ويندوز</span><input type="checkbox" data-field="launchAtLogin">';(startup.querySelector('input') as HTMLInputElement).disabled=!('__TAURI_INTERNALS__' in window);controls.append(startup);
   const route=q('[data-card="2"]')!;
   const routeContent=route.querySelector(':scope > .bg-surface-container-low')!;routeContent.id='settingsRoute';
   const mosqueButton=routeContent.querySelector('button') as HTMLElement;mosqueButton.onclick=()=>current.current.navigate('mosques');
   const lead=q('#lead-time') as HTMLInputElement;lead.dataset.field='lead';lead.min='0';lead.max='120';
   text(route.querySelector('label[for="lead-time"]'),'التهيئة قبل الأذان');
   const stepper=route.querySelector(':scope > .pt-space-xs')!;stepper.id='settingsStepper';
   stepper.querySelectorAll('.relative.z-10').forEach((step,i)=>step.setAttribute('data-route-step',String(i)));
   const link=document.createElement('button');link.className='stitch-control';link.textContent='تخصيص المساجد ومدد الاستعداد والمشي والإقامة';link.onclick=()=>current.current.navigate('mosques');route.append(link);
   const privacy=q('[data-card="3"]')!;

   text(privacy.querySelector('.font-body-sm'),'حفظ محلي');text(privacy.querySelector(':scope > div > span'),'على جهازك');
   text(privacy.querySelector('p'),'الإعدادات وتسجيلات الصلاة وتفاعلات التنبيهات محفوظة على هذا الجهاز. يمكنك تصدير الإعدادات وسجل الصلاة أو استيرادهما.');
   text(privacy.querySelector('.font-mono'),'rafeeq.config · rafeeq.responses · rafeeq.logs');
   const privacyButtons=privacy.querySelectorAll('button');const download=privacyButtons[0] as HTMLButtonElement;
   const choices=document.createElement('div');choices.className='settings-presets';
   function backupChoice(title:string){const label=document.createElement('label');const box=document.createElement('input');box.type='checkbox';box.checked=true;label.append(box,' '+title);choices.append(label);return box;}
   const settingsChoice=backupChoice('الإعدادات'),historyChoice=backupChoice('سجل الصلاة والإحصائيات');
   const exportStatus=document.createElement('p');exportStatus.setAttribute('role','status');
   const exportPath=document.createElement('bdi');exportPath.dir='ltr';exportPath.style.overflowWrap='anywhere';
   const openFolder=document.createElement('button');openFolder.type='button';openFolder.className='stitch-control';
   openFolder.textContent='فتح مجلد التنزيلات';openFolder.hidden=true;
   openFolder.onclick=async()=>{try{const {invoke}=await import('@tauri-apps/api/core');await invoke('open_backup_folder');}catch{exportStatus.textContent='الملف محفوظ، لكن تعذّر فتح المجلد.';}};
   let exporting=false;
   const refreshExport=()=>{download.disabled=exporting||(!settingsChoice.checked&&!historyChoice.checked);};
   for(const box of [settingsChoice,historyChoice])box.onchange=refreshExport;
   download.before(choices);download.textContent='تصدير البيانات';
   download.after(exportStatus,exportPath,openFolder);
   download.onclick=async()=>{
    if(download.disabled)return;
    exporting=true;refreshExport();exportPath.textContent='';openFolder.hidden=true;
    exportStatus.textContent='جاري تصدير البيانات…';
    try{
     const path=await current.current.backup(settingsChoice.checked,historyChoice.checked);
     exportStatus.textContent=path?'تم تصدير البيانات بنجاح. مكان الملف':'بدأ تنزيل ملف البيانات. راجع تنزيلات المتصفح.';
     exportPath.textContent=path??'';openFolder.hidden=!path;
    }catch{exportStatus.textContent='تعذّر حفظ ملف البيانات. حاول مرة تانية.';}
    finally{exporting=false;refreshExport();}
   };
   privacyButtons[1].textContent='استيراد البيانات';
   const upload=document.createElement('input');upload.type='file';upload.accept='.json';upload.hidden=true;upload.onchange=()=>{if(upload.files?.[0])current.current.restore(upload.files[0]);upload.value=''};privacy.append(upload);(privacyButtons[1] as HTMLElement).onclick=()=>upload.click();
   privacy.lastElementChild?.previousElementSibling?.querySelectorAll('span').forEach((span,i)=>text(span,i===0?appVersionLabel:'المواقيت تعمل دون اتصال'));
   root.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-field]').forEach(input=>{input.oninput=()=>{const v=current.current;const key=input.dataset.field!;v.setDraft({...v.draft,[key]:input.type==='checkbox'?(input as HTMLInputElement).checked:input.type==='number'?numericDraft(input.value):input.value})}});
   const updateTabs=initializeSettingsTabs(root,()=>current.current),updateUX=initializeSettingsUX(root,()=>current.current);
   updateSettings.current=()=>{updateTabs();updateUX()};
   updateSettings.current();
   const tourFooter=document.createElement('footer');tourFooter.className='rafeeq-about-footer';const replay=document.createElement('button');replay.type='button';replay.id='settingsTourReplay';replay.textContent='جولة تعريفية';replay.onclick=()=>window.dispatchEvent(new Event('rafeeq-start-tour'));tourFooter.append(replay);main.append(tourFooter);
  }
  const keys=(e:KeyboardEvent)=>{
   const v=current.current;if(e.key==='Escape'){if(v.demo&&v.modal)v.close();else if(!v.modal)v.hideReminder()}
   if(e.key!=='Tab'||!v.modal)return;
   const card=root.querySelector('#prepModalCard'),buttons=card?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');if(!buttons?.length)return;
   const first=buttons[0],last=buttons[buttons.length-1];if(!card?.contains(document.activeElement)){e.preventDefault();first.focus()}else if(e.shiftKey&&(document.activeElement===first||document.activeElement===card)){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  };document.addEventListener('keydown',keys);
  return()=>document.removeEventListener('keydown',keys);
 },[html]);
 useLayoutEffect(()=>{
  const root=ref.current!,q=(s:string)=>root.querySelector(s),v=p;
  text(q('#headerHijri'),v.now.toLocaleDateString('ar-EG-u-ca-islamic',{timeZone:v.config.timeZone,day:'numeric',month:'long',year:'numeric'}));
  text(q('#headerGregorian'),v.now.toLocaleDateString('ar-EG',{timeZone:v.config.timeZone,weekday:'long',day:'numeric',month:'long',year:'numeric'}));
  text(q('#headerLocation'),v.config.city);
  if(history){updateHistory.current?.();updateReview.current?.();return;}
  if(settings){
   updateSettings.current?.();
   root.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-field]').forEach(input=>{const value=v.draft[input.dataset.field as keyof CompanionConfig];if(input.type==='checkbox')(input as HTMLInputElement).checked=Boolean(value);else if(document.activeElement!==input){const display=typeof value==='number'&&!Number.isFinite(value)?'':String(value);if(input.value!==display)input.value=display}});
   root.querySelectorAll<HTMLInputElement>('input[name="madhab"]').forEach(input=>input.checked=(input.value==='hanafi')===v.draft.hanafi);
   Object.entries(v.draft.offsets).forEach(([key,value])=>text(q('#val-'+key),String(value)));
   const muteControl=q('#settingsMute')!;const muteLabel=v.muted?'الصوت مكتوم — تشغيل صوت التنبيه المبدئي':'الصوت مفعّل — كتم صوت التنبيه المبدئي';muteControl.setAttribute('aria-label',muteLabel);muteControl.setAttribute('title',muteLabel);muteControl.setAttribute('data-muted',String(v.muted));text(q('#settingsMuteHint'),muteLabel);
   const previewConfig=validConfig(v.draft)||v.config;
   const preview=buildCompanionPlans(v.now,previewConfig).find(plan=>+plan.estimatedIqamahAt>+v.now)||v.upcoming;
   const previewTime=(date:Date)=>formatClock(date,previewConfig);
   const routeInfo=q('#settingsRoute > .items-start .flex-col')!;text(routeInfo.firstElementChild,preview.mosque.name);text(routeInfo.lastElementChild,`${preview.mosque.journeyMinutes!==undefined?`استعداد ووصول ${preview.mosque.journeyMinutes}`:`طريق ${preview.mosque.travel}`} دقائق • العودة ${preview.mosque.returnMinutes} دقائق`);
   text(q('#slider-display'),String(v.draft.lead));
   const stepper=q('#settingsStepper')!;text(stepper.querySelector(':scope > .justify-between > span:first-child'),`مسار صلاة ${prayerNames[preview.prayer]} القادمة`);text(stepper.querySelector(':scope > .justify-between > span:last-child'),'مسار تقديري');
   const descriptions=[`احفظ نقطة للرجوع؛ القيام والوضوء ${previewTime(preview.stopWorkAt)}`,preview.mosque.journeyMinutes!==undefined?`استعداد ووصول ${preview.mosque.journeyMinutes} دقائق`:`طريق ${preview.mosque.travel} دقائق`, `الوصول قبل الأذان بـ ${previewConfig.early} دقائق`, `الأذان ${previewTime(preview.adhanAt)} • مدة الجماعة ${preview.mosque.congregation} دقيقة`];
   const times=[preview.windDownAt,preview.leaveHomeAt,preview.arriveAt,preview.estimatedIqamahAt];
   stepper.querySelectorAll('[data-route-step]').forEach((step,i)=>{text(step.querySelector('.justify-between > span:last-child'),previewTime(times[i]));text(step.querySelector('.min-w-0 > span'),descriptions[i]);if(i===3)text(step.querySelector('.justify-between > span:first-child'),'الإقامة التقديرية')});
   return;
  }
  const name=prayerNames[v.upcoming.prayer],route=q('[data-purpose="mosque-route-journey"]')!,top=q('[data-purpose="top-bento-cards"]')!;
  const afterAdhan=+v.now>=+v.upcoming.adhanAt;
  text(q('#countdownClock'),v.duration(Math.abs(+v.upcoming.adhanAt-+v.now)));q('#countdownClock')?.setAttribute('dir','ltr');
  text(q('#countdownClock')?.parentElement?.previousElementSibling?.lastElementChild,afterAdhan?'مضى على أذان الصلاة':'الوقت المتبقي للأذان القادم');
  text(top.querySelector('h1'),`صلاة ${name}`);
  const tags=top.querySelector('h1')?.nextElementSibling?.children;
  if(tags){text(tags[0],`موعد الأذان: ${v.time(v.upcoming.adhanAt)}`);text(tags[2],`الاستعداد: ${v.time(v.upcoming.stopWorkAt)}`)}
  const nextFoot=top.firstElementChild?.lastElementChild?.querySelector('div span:last-child');
  const workMinutes=Math.round((+v.upcoming.stopWorkAt-+v.upcoming.windDownAt)/60000),journeyMinutes=Math.round((+v.upcoming.arriveAt-+v.upcoming.stopWorkAt)/60000),totalMinutes=Math.round((+v.upcoming.adhanAt-+v.upcoming.windDownAt)/60000);
  text(nextFoot,`الاستعداد قبل الأذان بـ ${totalMinutes} دقيقة (${workMinutes} دقيقة تقفيل الشغل + ${journeyMinutes} دقيقة للتجهيز والوصول للمسجد${v.config.early?` + ${v.config.early} دقيقة وصول مبكر`:''})`);
  nextFoot?.previousElementSibling?.setAttribute('hidden','');
  if(tags){tags[1]?.setAttribute('hidden','');tags[2]?.setAttribute('hidden','');}

  text(top.querySelector('.font-quran'),`«${v.verse[0]}»`);text(top.lastElementChild?.querySelector('.text-\\[11px\\]')||null,v.verse[1]?.startsWith('سورة')||v.verse[1]?.startsWith('خاطرة')?v.verse[1]:`سورة ${v.verse[1]}`);top.lastElementChild?.setAttribute('data-reflection-variant',v.verse[4]||'0');top.lastElementChild?.classList.toggle('reflection-thought',v.verse[3]==='thought');const reflectionNote=top.lastElementChild?.lastElementChild?.querySelector('span') as HTMLElement|null;if(reflectionNote){text(reflectionNote,v.verse[2]||'');reflectionNote.parentElement!.hidden=!v.verse[2]?.trim();}
  text(q('#headerHijri'),v.now.toLocaleDateString('ar-EG-u-ca-islamic',{timeZone:v.config.timeZone,day:'numeric',month:'long',year:'numeric'}));
  text(q('#headerGregorian'),v.now.toLocaleDateString('ar-EG',{timeZone:v.config.timeZone,weekday:'long',day:'numeric',month:'long',year:'numeric'}));
  text(q('#headerLocation'),v.config.city);
  const timeline=q('[data-purpose="refined-24h-timeline"]')!,track=timeline.querySelector('.shadow-inner') as HTMLElement;
  track.previousElementSibling?.querySelectorAll('span').forEach((label,i)=>{text(label,formatClockMinute(i*180,v.config.timeFormat));label.setAttribute('dir','auto')});
  const sig=v.config.timeFormat+'|'+v.today.map(plan=>`${plan.key}:${+plan.windDownAt}:${+plan.availableAgainAt}`).join('|');
  if(track.dataset.signature!==sig){
   track.dataset.signature=sig;const children=Array.from(track.children),prayerClasses=children[2]?.className||'',freeClasses=children[3]?.className||'',highlightClasses=children[8]?.className||'';
   track.dataset.prayerClass ||= prayerClasses;track.dataset.freeClass ||= freeClasses;track.dataset.highlightClass ||= highlightClasses;
   track.innerHTML='';let cursor=0;
   const segment=(start:number,end:number,plan?:PrayerPlan)=>{if(end<=start)return;const node=document.createElement(plan?'button':'div');node.className=(plan?(plan.key===v.shown.key?track.dataset.highlightClass:track.dataset.prayerClass):track.dataset.freeClass)||'';node.style.width=`${(end-start)/14.4}%`;node.style.margin='0';node.style.flexShrink='0';node.style.overflow='hidden';node.style.minWidth='0';
    if(plan){node.dataset.plan=plan.key;node.title=`${prayerNames[plan.prayer]} • الأذان ${v.time(plan.adhanAt)} • المسار ${v.time(plan.windDownAt)} إلى ${v.time(plan.availableAgainAt)}`;node.setAttribute('aria-label',`عرض مسار ${prayerNames[plan.prayer]}`);const label=document.createElement('span'),clock=document.createElement('span');label.textContent=prayerNames[plan.prayer];clock.className='timeline-adhan';clock.dir='ltr';clock.textContent=v.time(plan.adhanAt);node.append(label,clock);node.onclick=()=>current.current.select(plan.key)}else{node.title=`فترة متاحة: ${Math.round(end-start)} دقيقة`;node.textContent=end-start>=90?'وقت متاح':''}track.append(node)};
   for(const plan of v.today){const start=Math.max(cursor,dayKey(plan.windDownAt,v.config.timeZone)===plan.dateKey?minuteInDay(plan.windDownAt,v.config.timeZone):0),end=dayKey(plan.availableAgainAt,v.config.timeZone)===plan.dateKey?minuteInDay(plan.availableAgainAt,v.config.timeZone):1440;segment(cursor,start);segment(start,end,plan);cursor=Math.max(cursor,end)}segment(cursor,1440);
   const pin=document.createElement('div');pin.id='livePin';pin.className='absolute -top-7 z-30 pointer-events-none flex flex-col items-center';pin.innerHTML='<div class="bg-[#8A4F0D] text-white text-[10px] font-extrabold px-2 py-0.5 rounded shadow whitespace-nowrap"></div><div class="w-0.5 h-7 bg-[#8A4F0D] mt-0.5"></div>';track.append(pin);
   const gaps=timeline.querySelector('.mt-3\\.5 > div:last-child')!;gaps.innerHTML='';
   v.today.forEach((plan,i)=>{const next=v.today[i+1]||v.plans.find(x=>x.dateKey!==plan.dateKey&&x.prayer==='fajr');if(!next)return;const span=document.createElement('span');span.className='inline-flex items-center gap-1 bg-stone-50 border border-stone-200/80 px-2 py-0.5 rounded-md';const minutes=Math.max(0,Math.round((+next.windDownAt-+plan.availableAgainAt)/60000));span.textContent=`${prayerNames[plan.prayer]} ← ${prayerNames[next.prayer]}: ${Math.floor(minutes/60)} س ${minutes%60} د`;gaps.append(span)});
   text(timeline.querySelector('.mt-3\\.5 > div:first-child span:last-child'),'الوقت المتاح بين المسارات:');
  }
  track.querySelectorAll<HTMLElement>('[data-plan]').forEach(node=>{node.className=(node.dataset.plan===v.shown.key?track.dataset.highlightClass:track.dataset.prayerClass)||'';node.setAttribute('aria-pressed',String(node.dataset.plan===v.shown.key))});
  const pin=q('#livePin') as HTMLElement;pin.style.right=`${Math.min(99,minuteInDay(v.now,v.config.timeZone)/14.4)}%`;pin.style.transform='translateX(50%)';text(pin.firstElementChild,`الآن ${v.time(v.now)}`);
  const legend=timeline.querySelectorAll('.gap-4 > span');lastText(legend[1],`المسار المختار (${prayerNames[v.shown.prayer]})`);lastText(legend[2],'وقت متاح تختاره بنفسك');
  text(route.querySelector('h3'),`مسار صلاة ${prayerNames[v.shown.prayer]} للمسجد والعودة`);route.querySelector('h3 + p')?.setAttribute('hidden','');text(route.querySelector('h3 + p'),`تقفيل الشغل ${Math.round((+v.shown.stopWorkAt-+v.shown.windDownAt)/60000)} دقيقة • التجهيز والوصول ${Math.round((+v.shown.adhanAt-+v.shown.stopWorkAt)/60000)} دقيقة`);
  const reserved=route.querySelector('.self-start span:not(.material-symbols-outlined)');text(reserved,`المدة الكلية المحجوزة: ${Math.round((+v.shown.availableAgainAt-+v.shown.windDownAt)/60000)} دقيقة`);
  const times=journeyTimes(v.shown),active=activeJourneyStage(v.shown,+v.now);
  const lengths=[Math.round((+v.shown.stopWorkAt-+v.shown.windDownAt)/60000),Math.round((+v.shown.adhanAt-+v.shown.stopWorkAt)/60000),Math.round((+v.shown.estimatedIqamahAt-+v.shown.adhanAt)/60000),v.shown.mosque.congregation,v.shown.mosque.returnMinutes];
  const labels=['التهيئة وتقفيل الشغل','التجهيز والوصول للمسجد','الأذان','الإقامة التقديرية','العودة'];
  const descriptions=[`خلص ما في إيدك قبل القيام عند ${v.time(v.shown.stopWorkAt)}.`,`الوضوء واللبس والنزول والطريق ضمن هذه المدة.${v.config.early?` الوصول قبل الأذان بـ ${v.config.early} دقائق.`:' الوصول على الأذان.'}`,`موعد الأذان؛ بعده ${lengths[2]} دقيقة حتى الإقامة التقديرية.`,`تبدأ الجماعة تقديريًا عند ${v.time(v.shown.estimatedIqamahAt)}.`,`استئناف العمل تقديريًا عند ${v.time(v.shown.availableAgainAt)}.`];
  route.querySelectorAll<HTMLElement>('#journeyDetails > div').forEach((card,i)=>{text(card.querySelector('.justify-between.mb-3 > span'),v.time(times[i]));text(card.querySelector('h4'),labels[i]);text(card.querySelector('p'),descriptions[i]);text(card.lastElementChild?.lastElementChild||null,`${lengths[i]} دقيقة`);text(card.lastElementChild?.firstElementChild||null,['تقفيل الشغل','التجهيز والطريق','انتظار الإقامة','الصلاة جماعة','العودة'][i]);card.classList.toggle('journey-adhan',i===2);card.classList.toggle('journey-iqamah',i===3)});
  route.querySelectorAll<HTMLElement>('#journeyCompact > div').forEach((stage,i)=>{text(stage.querySelector('strong'),v.time(times[i]));text(stage.querySelector('.journey-mini-label > span'),labels[i]);text(stage.querySelector('small'),i===2?`الإقامة بعد ${lengths[i]} دقيقة`:i===4?`استئناف العمل ${v.time(v.shown.availableAgainAt)}`:`${lengths[i]} دقيقة`);stage.classList.toggle('journey-adhan',i===2);stage.classList.toggle('journey-iqamah',i===3)});
  route.querySelectorAll<HTMLElement>('[data-stage]').forEach(stage=>{const selected=Number(stage.dataset.stage)===active;stage.classList.toggle('stage-active',selected);if(selected)stage.setAttribute('aria-current','step');else stage.removeAttribute('aria-current')});
  const modal=q('#prepModal') as HTMLElement;modal.classList.toggle('hidden-state',!v.modal);modal.inert=!v.modal;modal.setAttribute('aria-hidden',String(!v.modal));
  root.querySelectorAll<HTMLElement>('header,main,footer').forEach(node=>node.inert=Boolean(v.modal));
  const modalPlan=v.modal||v.upcoming;
  text(q('#prepModalCard h2'),`استعد لصلاة ${prayerNames[modalPlan.prayer]}`);const capsule=q('#prepModalCard .mb-6');const parts=capsule?.querySelectorAll(':scope > div > span:not(.material-symbols-outlined)');if(parts){text(parts[0],`${modalPlan.mosque.name} • طريق ${modalPlan.mosque.travel} دقائق`);text(parts[1],`الأذان: ${v.time(modalPlan.adhanAt)}`)}text(capsule?.querySelector(':scope > span'),'|');text(q('#modalLimits'),`آخر مغادرة ${v.time(modalPlan.latestLeaveHomeAt)} • الإقامة التقديرية ${v.time(modalPlan.estimatedIqamahAt)}`);const snooze=q('[data-onclick*="handleModalAction"][data-onclick*="تأجيل"]') as HTMLButtonElement;snooze.disabled=!snoozeResponse(modalPlan,+v.now,v.config,v.state[modalPlan.key]);lastText(snooze,v.config.snooze===2?'تأجيل دقيقتين':`تأجيل ${v.config.snooze} دقيقة`);
  lastText(q('[data-onclick*="handleToastAction"][data-onclick*="تأجيل"]'),`تأجيل ${v.config.snooze} دقيقة`);
  const reminder=q('#sideReminderWidget') as HTMLElement;reminder.classList.toggle('hidden-toast',!v.showReminder||!!v.modal);reminder.inert=!v.showReminder||!!v.modal;
  text(q('#sideReminderWidget h4'),`الاستعداد لصلاة ${name}`);text(q('#sideReminderWidget h4')?.parentElement?.parentElement?.lastElementChild||null,v.target.label);
  text(q('#sideReminderWidget p'),`الأذان ${v.time(v.upcoming.adhanAt)} • احفظ نقطة ترجع لها واستعد للذهاب إلى ${v.upcoming.mosque.name}.`);
  text(q('#reminderCountdown'),v.duration(v.target.at-+v.now));(q('#reminderProgress') as HTMLProgressElement).value=Math.max(0,Math.min(1,v.target.progress));
  root.querySelectorAll('#navSoundIcon,#toastSoundIcon').forEach(icon=>text(icon,v.muted?'volume_off':'volume_up'));text(q('#sideReminderWidget .graphic_eq'), '');
  const audioLabel=q('#sideReminderWidget .pb-3 > span > span:last-child');text(audioLabel,v.muted?'نغمة التنبيه مكتومة':'نغمة تنبيه هادئة');
  const content=reminderContent(v.upcoming.key,v.target.phase,v.state[v.upcoming.key]?.count||0,v.config),modalContent=reminderContent(modalPlan.key,modalPlan.key===v.upcoming.key?v.target.phase:'prepare',v.state[modalPlan.key]?.count||0,v.config);text(q('#sideReminderWidget p'),`${content.text} الأذان ${v.time(v.upcoming.adhanAt)} • ${v.upcoming.mosque.name}`);reminder.setAttribute('data-surface-variant',String(content.theme));q('#prepModalCard')?.setAttribute('data-surface-variant',String(modalContent.theme));applyNotificationBackgrounds(root);text(q('#prepModalCard h2 + p'),v.config.strictMode&&+v.now>=+modalPlan.adhanAt?coachingMessages.adhan[Math.abs(Math.floor(+modalPlan.adhanAt/1000))%coachingMessages.adhan.length]:modalContent.text);
  const toast=q('#quickToast') as HTMLElement;toast.classList.toggle('opacity-0',!v.message);text(q('#quickToastMessage'),v.message);
  const away=q('#awayState') as HTMLElement;const going=v.plans.find(plan=>(!plan.endsAt||+v.now<+plan.endsAt)&&v.state[plan.key]?.kind==='going'&&!v.records?.[plan.key]&&!v.state[plan.key]?.returnedAt&&(v.state[plan.key]?.confirmAfter||0)<=+v.now);away.hidden=true;if(going)text(away.firstElementChild,`اخترت القيام لصلاة ${prayerNames[going.prayer]}${v.state[going.key]?.place==='home'?' في البيت':''} • بعد ما تخلص، أكّد إنك صليت لتتسجّل.`);
  const status=q('#runtimeStatus')!;text(status.firstElementChild,v.demo?`ساعة تجربة ${v.time(v.now)} • لا تُضاف للسجل`:v.storageError?'تعذر الحفظ المحلي؛ صدّر إعداداتك.':'__TAURI_INTERNALS__' in window?(/Macintosh|Mac OS X/.test(navigator.userAgent)?'نسخة الماك • المواقيت محسوبة محليًا':'نسخة ويندوز • المواقيت محسوبة محليًا'):'معاينة متصفح محلية • التنبيه يتطلب بقاء الصفحة مفتوحة • المواقيت محسوبة');[2,3,4].forEach(i=>(status.children[i] as HTMLElement).hidden=!v.demo);
  updateReview.current?.();
 },[p]);
 const modalKey=p.modal?.key;
 useLayoutEffect(()=>{if(!modalKey)return;const id=requestAnimationFrame(()=>ref.current?.querySelector<HTMLElement>('#prepModalCard')?.focus({preventScroll:true}));return()=>cancelAnimationFrame(id)},[modalKey,html]);
 return <div ref={ref} dir="rtl" className="stitch min-h-full bg-[#FAF8F5] text-stone-800 flex flex-col justify-between selection:bg-[#102E26] selection:text-white antialiased relative"/>;
}
import {defaultCompanionConfig as defaults} from '../core/companionModel';

