import {mosqueJourney,customMosquesEnabled,simpleJourney,defaultCompanionConfig,prayerNames,type CompanionConfig,type Mosque,type Salah} from '../core/companionModel';
import {numericDraft} from '../core/settingsUX';
type Access={draft:CompanionConfig;setDraft:(c:CompanionConfig)=>void};
const prayers=Object.keys(prayerNames) as Salah[];
function coming(title:string,description:string){const row=document.createElement('div');row.className='coming-feature';const heading=document.createElement('div'),name=document.createElement('strong'),badge=document.createElement('span'),detail=document.createElement('p');name.textContent=title;badge.className='coming-badge';badge.textContent='قريبًا';heading.append(name,badge);detail.textContent=description;row.append(heading,detail);return row}
function panelCard(title:string){const card=document.createElement('section');card.className='settings-native-card';const h=document.createElement('h2');h.textContent=title;card.append(h);return card}
function inputRow(label:string,property:string,value:string|number,mosque?:string,prayer?:Salah){const row=document.createElement('label');row.className='stitch-field';const name=document.createElement('span');name.textContent=label;const input=document.createElement('input');input.type=property==='name'?'text':'number';input.value=String(value);input.dataset.mosque=mosque;input.dataset.property=property;if(prayer)input.dataset.prayer=prayer;if(input.type==='number'){input.min='0';input.max=property==='iqamah'?'90':'120'}row.append(name,input);return row}
export function initializeSettingsTabs(root:HTMLElement,access:()=>Access){
 const q=(s:string)=>root.querySelector<HTMLElement>(s)!;
 const main=q('main');q('.settings-back').remove();
 q('h1').textContent='الإعدادات';q('h1 + p').textContent='خصّص رفيق بما يناسب يومك، ثم احفظ التفضيلات.';
 q('h1').parentElement?.firstElementChild?.remove();
 const grid=q('main .lg\\:grid-cols-12');
 const cards=[0,1,2,3].map(i=>q(`[data-card="${i}"]`));
 cards[0].querySelector(':scope > div > span')?.remove();
 const offsetTitle=cards[0].querySelector('.pt-space-xs .font-label-md');if(offsetTitle)offsetTitle.textContent='مطابقة مواقيت المسجد بالدقائق';
 const nav=document.createElement('div');nav.className='settings-tabs';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','أقسام الإعدادات');
 const panels=document.createElement('div');panels.className='settings-panels';
 const labels=['المواقيت','المساجد والمسار','التنبيهات','التشغيل','البيانات'];
 const icons=['explore','mosque','notifications','desktop_windows','folder'];
 const buttons:HTMLButtonElement[]=[],pages:HTMLElement[]=[];
 let active=0;try{active=Number(sessionStorage.getItem('rafeeq.settingsTab')||0);if(!Number.isInteger(active)||active<0||active>4)active=0}catch{}
 function activate(index:number,focus=false){active=index;buttons.forEach((button,i)=>{button.setAttribute('aria-selected',String(i===index));button.tabIndex=i===index?0:-1;pages[i].hidden=i!==index});try{sessionStorage.setItem('rafeeq.settingsTab',String(index))}catch{}if(focus)buttons[index].focus()}
 labels.forEach((label,i)=>{const button=document.createElement('button');button.type='button';button.id=`settings-tab-${i}`;button.setAttribute('role','tab');button.setAttribute('aria-controls',`settings-panel-${i}`);const icon=document.createElement('span');icon.className='material-symbols-outlined';icon.setAttribute('aria-hidden','true');icon.textContent=icons[i];const text=document.createElement('span');text.textContent=label;button.append(icon,text);button.onclick=()=>activate(i);button.onkeydown=e=>{let next=i;if(e.key==='ArrowLeft')next=(i+1)%5;else if(e.key==='ArrowRight')next=(i+4)%5;else if(e.key==='Home')next=0;else if(e.key==='End')next=4;else return;e.preventDefault();activate(next,true)};const page=document.createElement('div');page.id=`settings-panel-${i}`;page.setAttribute('role','tabpanel');page.setAttribute('aria-labelledby',button.id);page.className='settings-tab-panel';pages.push(page);buttons.push(button);nav.append(button);panels.append(page)});
 pages[0].append(cards[0]);pages[1].append(cards[2]);pages[2].append(cards[1]);pages[4].append(cards[3]);
 grid.replaceWith(nav,panels);activate(active);
 const privacy=cards[3];privacy.querySelector('.font-headline-sm')!.textContent='الإعدادات والبيانات';privacy.querySelector('.font-body-sm')!.textContent='حفظ التفضيلات على جهازك';privacy.querySelector('.font-mono')?.remove();privacy.querySelector(':scope > div:last-of-type')?.remove();
 privacy.querySelector(':scope > div > span')?.remove();
 const reset=q('#btn-reset');privacy.append(reset);
 const startup=q('[data-field="launchAtLogin"]').closest('label')!;
 const system=panelCard('تشغيل رفيق');system.append(startup);const info=document.createElement('p');info.className='settings-hint';info.textContent='__TAURI_INTERNALS__' in window?'عند تسجيل الدخول يعمل رفيق في شريط القوائم. فتحه بنفسك يُظهر النافذة، وإغلاقها يُبقيه في الخلفية. لإنهائه اختر «خروج» من الأيقونة.':'بدء التشغيل والعمل في شريط القوائم متاحان في تطبيق الماك.';system.append(info);
 system.append(coming('توفير الطاقة على البطارية','تقليل العمل غير الضروري مع الحفاظ على مواعيد التنبيه.'));
 pages[3].append(system);
 const additional=panelCard('ميزات مخططة');additional.append(coming('الضحى والسنن والأذكار','تذكيرات اختيارية بعد استقرار تجربة الصلاة الأساسية.'));pages[0].append(additional);
 const mosqueUpcoming=panelCard('تخصيص المسار لاحقًا');mosqueUpcoming.append(coming('التبكير لصلاة الجمعة','مهلة استعداد خاصة للجمعة قابلة للتخصيص.'),coming('مسجد العمل ومسجد الحي','اختيار المسجد تلقائيًا حسب أيام العمل والعطلات.'));pages[1].append(mosqueUpcoming);
 const work=panelCard('ميزات بيئة العمل');work.append(coming('مشاركة الشاشة والاجتماعات','تكييف التنبيه أثناء مشاركة الشاشة بعد اختبارها على الماك.'),coming('التأجيل أثناء المكالمات','تأجيل تلقائي محدود عند المكالمات، دون تجاوز وقت الاستعداد الأخير.'),coming('وضع عدم الإزعاج','تكامل اختياري مع إعدادات التركيز في الماك.'),coming('استراحات الشاشة','تذكيرات اختيارية لترك الشاشة خلال اليوم.'),coming('الورد اليومي','تخصيص الورد يأتي لاحقًا؛ تسجيلات الصلاة متاحة في صفحة الإحصائيات.'));pages[2].append(work);
 const appearanceCard=panelCard('المظهر');pages[3].append(appearanceCard);
   const appearance=document.createElement('label');appearance.className='stitch-field';
   appearance.innerHTML='<span>مظهر رفيق</span><select aria-label="مظهر رفيق"><option value="light">فاتح</option><option value="dark">داكن</option></select>';
   const theme=appearance.querySelector('select')!;
   theme.value=document.documentElement.dataset.rafeeqTheme==='dark'?'dark':'light';
   theme.onchange=()=>{document.documentElement.dataset.rafeeqTheme=theme.value;try{localStorage.setItem('rafeeq.theme',theme.value)}catch{}};
   appearanceCard.append(appearance);
 // Group timing fields by their actual purpose, without creating duplicate controls.
 ['windDown','early'].forEach(key=>{const row=q(`[data-field="${key}"]`).closest('label')!;cards[2].append(row)});
 q('#lead-time').closest('.gap-space-sm')?.remove();
 cards[2].querySelectorAll('button').forEach(button=>button.remove());
 const editor=panelCard('تخصيص المساجد ومدد الصلاة');editor.id='settingsMosqueEditor';
 const assignments=document.createElement('div');assignments.className='mosque-assignments';assignments.id='mosqueAssignments';
 const mosqueList=document.createElement('div');mosqueList.id='editableMosques';mosqueList.className='editable-mosques';
 const add=document.createElement('button');add.type='button';add.className='stitch-control';add.textContent='إضافة مسجد';add.onclick=()=>{const v=access();v.setDraft({...v.draft,mosques:[...v.draft.mosques,{...structuredClone(defaultCompanionConfig.mosques[0]),id:crypto.randomUUID(),name:'مسجد جديد'}]})};
 editor.append(assignments,mosqueList,add);pages[1].insertBefore(editor,mosqueUpcoming);
 // One visible notification tab, retaining advanced controls and their data.
 const advanced=document.createElement('details');advanced.id='settingsAdvancedRoute';advanced.className='settings-route-advanced';
 const advancedTitle=document.createElement('summary');advancedTitle.textContent='إعدادات المسجد المتقدمة';advanced.append(advancedTitle);
 const routeDetails=document.createElement('details');routeDetails.className='settings-route-advanced';const routeTitle=document.createElement('summary');routeTitle.textContent='الوصول المبكر';routeDetails.append(routeTitle,q('[data-field="early"]').closest('label')!);cards[2].hidden=true;advanced.append(cards[2]);advanced.append(editor,routeDetails,mosqueUpcoming);['snooze','maxSnoozes'].forEach(key=>advanced.append(q(`[data-field="${key}"]`).closest('label')!));pages[2].insertBefore(advanced,pages[2].lastElementChild);
 buttons[1].hidden=true;buttons[1].removeAttribute('role');pages[1].hidden=true;
 buttons[2].querySelector('span:last-child')!.textContent='التنبيهات والمسجد';
 const basic=panelCard('متى أنبّهك؟');basic.id='settingsSimpleTiming';
 const leadRow=q('[data-field="lead"]').closest('label')!;basic.append(leadRow);
 const fields=document.createElement('div');fields.className='settings-simple-journey';
 fields.innerHTML='<label class="stitch-field"><span>الوضوء والتجهيز</span><input id="simplePrepareMinutes" type="number" min="0" max="120" aria-label="الوضوء والتجهيز"></label><label class="stitch-field"><span>المشي للمسجد</span><input id="simpleTravelMinutes" type="number" min="0" max="120" aria-label="المشي للمسجد بالدقائق"></label>';
 fields.querySelectorAll('input').forEach(input=>{const value=document.createElement('span');value.className='settings-minute-value';input.before(value);value.append(input);const unit=document.createElement('small');unit.textContent='دقيقة';value.append(unit)});
 const travelLabel=fields.querySelector('#simpleTravelMinutes')!.closest('label')!.querySelector('span')!;const hint=document.createElement('small');hint.className='settings-field-note';hint.textContent='العودة نفس مدة الذهاب';travelLabel.append(hint);
 const concise=document.createElement('p');concise.id='simpleTimingSummary';concise.className='settings-hint';
 const preview=document.createElement('div');preview.id='settingsCompactRoute';preview.setAttribute('aria-label','معاينة مسار الصلاة');preview.innerHTML='<div class="settings-route-heading"><p class="settings-hint" id="compactRouteTitle"></p><span class="settings-icon-action" tabindex="0" role="img" aria-label="أوقات الصلاة والعودة تقديرية"><span aria-hidden="true">ⓘ</span><span class="settings-icon-hint">أوقات الصلاة والعودة تقديرية.</span></span></div><ol class="settings-compact-route"></ol>';
 const customRow=document.createElement('label');customRow.className='stitch-field';customRow.innerHTML='<span>استخدام إعدادات مسجد مخصصة</span><input id="useCustomMosques" type="checkbox">';
 const custom=customRow.querySelector('input')!;custom.onchange=()=>{const v=access();v.setDraft({...v.draft,useCustomMosques:custom.checked,simpleJourney:{...simpleJourney(v.draft)}});if(custom.checked)advanced.open=true};
 basic.append(fields,concise,preview,customRow);pages[2].prepend(basic);basic.after(advanced);
 const prepareInput=fields.querySelector<HTMLInputElement>('#simplePrepareMinutes')!,travelInput=fields.querySelector<HTMLInputElement>('#simpleTravelMinutes')!;
 ([['prepare',prepareInput],['travel',travelInput]] as const).forEach(([key,input])=>{input.oninput=()=>{const v=access();v.setDraft({...v.draft,useCustomMosques:false,simpleJourney:{...simpleJourney(v.draft),[key]:numericDraft(input.value)}})}});
 if(active===1)activate(2);
 const workFold=document.createElement('details');workFold.id='settingsUpcomingWork';workFold.className='settings-route-advanced';
 const workSummary=document.createElement('summary'),workTitle=document.createElement('span'),workBadge=document.createElement('span');workTitle.textContent='ميزات بيئة العمل';workBadge.className='coming-badge';workBadge.textContent='قريبًا';workBadge.style.marginInlineStart='12px';workSummary.append(workTitle,workBadge);workFold.append(workSummary);
 work.querySelector('h2')?.remove();work.querySelectorAll('.coming-badge').forEach(badge=>badge.remove());workFold.append(work);pages[2].append(workFold);
 const visible=[0,2,3,4];buttons.forEach((button,i)=>{button.onkeydown=e=>{const at=visible.indexOf(i);let next=at;if(e.key==='ArrowLeft')next=(at+1)%4;else if(e.key==='ArrowRight')next=(at+3)%4;else if(e.key==='Home')next=0;else if(e.key==='End')next=3;else return;e.preventDefault();activate(visible[next],true)}});
 return function update(){
  const v=access(),signature=v.draft.mosques.map(m=>m.id).join('|');
  const journey=simpleJourney(v.draft),total=journey.prepare+journey.travel,customEnabled=customMosquesEnabled(v.draft);
  custom.checked=customEnabled;
  ([['prepare',prepareInput],['travel',travelInput]] as const).forEach(([key,input])=>{const value=journey[key];input.disabled=customEnabled;input.setAttribute('aria-invalid',String(!Number.isFinite(value)||value<0||value>120));if(document.activeElement!==input)input.value=Number.isFinite(value)?String(value):''});
  concise.textContent=customEnabled?'إعدادات المسجد المخصص مفعّلة.':Number.isFinite(total)&&Number.isFinite(v.draft.lead)?`هننبّهك قبل الأذان بـ${v.draft.lead+total} دقيقة: ${v.draft.lead} لتقفيل الشغل و${total} للتجهيز والوصول.`:'أدخل مدة صحيحة من صفر إلى ١٢٠ دقيقة.';
  assignments.hidden=!customEnabled||v.draft.mosques.length===1;
  routeDetails.hidden=!customEnabled;
  add.hidden=!customEnabled;add.disabled=v.draft.mosques.length>=20;
  if(editor.dataset.signature!==signature){editor.dataset.signature=signature;assignments.replaceChildren();mosqueList.replaceChildren();
   prayers.forEach(prayer=>{const row=document.createElement('label');row.className='stitch-field';const label=document.createElement('span');label.textContent=`مسجد صلاة ${prayerNames[prayer]}`;const select=document.createElement('select');select.dataset.assignment=prayer;select.onchange=()=>{const a=access();a.setDraft({...a.draft,mosqueByPrayer:{...a.draft.mosqueByPrayer,[prayer]:select.value}})};row.append(label,select);assignments.append(row)});
   v.draft.mosques.forEach(m=>{const card=document.createElement('div');card.className='editable-mosque';card.dataset.mosqueId=m.id;card.append(inputRow('اسم المسجد','name',m.name,m.id));([['الوضوء والاستعداد','prepare'],['المشي للمسجد','travel'],['المشي للعودة','returnMinutes'],['مدة الجماعة','congregation']] as const).forEach(([label,key])=>card.append(inputRow(`${label} بالدقائق`,key,m[key],m.id)));const heading=document.createElement('h3');heading.textContent='الإقامة التقديرية بعد الأذان بالدقائق';card.append(heading);const iqamah=document.createElement('div');iqamah.className='mosque-iqamah';prayers.forEach(prayer=>iqamah.append(inputRow(prayerNames[prayer],'iqamah',m.iqamah[prayer],m.id,prayer)));card.append(iqamah);mosqueList.append(card)});
   mosqueList.querySelectorAll<HTMLInputElement>('input').forEach(input=>{input.oninput=()=>{const a=access(),id=input.dataset.mosque!,property=input.dataset.property!,prayer=input.dataset.prayer as Salah;const value=input.type==='number'?numericDraft(input.value):input.value;a.setDraft({...a.draft,mosques:a.draft.mosques.map(m=>m.id===id?(property==='iqamah'?{...m,iqamah:{...m.iqamah,[prayer]:value as number}}:{...m,...(['prepare','travel'].includes(property)?{...mosqueJourney(m),journeyMinutes:undefined}:{}),[property]:value}):m)})}});
  }
  mosqueList.querySelectorAll<HTMLElement>('.editable-mosque').forEach(card=>card.hidden=!customEnabled&&card.dataset.mosqueId!==v.draft.mosques[0].id);

  assignments.querySelectorAll<HTMLSelectElement>('select').forEach(select=>{const signature=v.draft.mosques.map(m=>m.id+':'+m.name).join('|');if(select.dataset.signature!==signature){select.dataset.signature=signature;select.replaceChildren(...v.draft.mosques.map(m=>{const option=document.createElement('option');option.value=m.id;option.textContent=m.name;return option}))}select.value=v.draft.mosqueByPrayer[select.dataset.assignment as Salah]});
  mosqueList.querySelectorAll<HTMLInputElement>('input[data-property]').forEach(input=>{const m=v.draft.mosques.find(m=>m.id===input.dataset.mosque)!;const property=input.dataset.property as keyof Mosque;const value=property==='iqamah'?m.iqamah[input.dataset.prayer as Salah]:property==='prepare'||property==='travel'?mosqueJourney(m)[property]:m[property];const inactive=!customEnabled&&!['congregation','iqamah'].includes(property);input.closest('label')!.hidden=inactive;input.disabled=inactive;const display=typeof value==='number'&&!Number.isFinite(value)?'':String(value);if(document.activeElement!==input&&input.value!==display)input.value=display});
 };
}
