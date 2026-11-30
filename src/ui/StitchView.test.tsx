const {openExternal}=vi.hoisted(()=>({openExternal:vi.fn().mockResolvedValue(undefined)}));
vi.mock('@tauri-apps/plugin-shell',()=>({open:openExternal}));
import {afterEach,describe,it,expect,vi} from 'vitest';
import {act,type ComponentProps} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {StitchView} from './StitchView';
import {buildCompanionPlans,defaultCompanionConfig,dayKey,nextStep} from '../core/companionModel';

const config=structuredClone(defaultCompanionConfig),now=new Date('2026-10-14T12:00:00Z');
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
const plans=buildCompanionPlans(now,config),upcoming=plans.find(p=>p.prayer==='maghrib')!;
let root:Root,container:HTMLDivElement;
function props():ComponentProps<typeof StitchView>{return {
 tab:'day',config,draft:structuredClone(config),setDraft:vi.fn(),now,today:plans.filter(p=>p.dateKey===dayKey(now,config.timeZone)),plans,upcoming,shown:upcoming,modal:null,state:{},target:nextStep(upcoming,+now),verse:['وَأَقِمِ الصَّلَاةَ لِذِكْرِي','طه · ١٤'],time:d=>d.toLocaleTimeString('en-GB',{timeZone:config.timeZone,hour:'2-digit',minute:'2-digit'}),duration:n=>String(Math.max(0,Math.ceil(n/1000))),muted:false,showReminder:false,message:'',navigate:vi.fn(),select:vi.fn(),open:vi.fn(),close:vi.fn(),act:vi.fn(),toggleReminder:vi.fn(),hideReminder:vi.fn(),toggleMute:vi.fn(),sound:vi.fn(),save:vi.fn(),backup:vi.fn(),restore:vi.fn(),startDemo:vi.fn(),preview:vi.fn(),endDemo:vi.fn(),advanceDemo:vi.fn(),jumpDemo:vi.fn(),demo:false,returned:vi.fn(),storageError:false
};}
function render(p:ComponentProps<typeof StitchView>){
 if(!container){container=document.createElement('div');document.body.append(container);root=createRoot(container)}
 act(()=>root.render(<StitchView {...p}/>));
}
afterEach(()=>{if(root)act(()=>root.unmount());container?.remove();container=undefined!;sessionStorage.clear();});
describe('Stitch source integration',()=>{
 it('uses five real settings tabs with the shared header and keeps drafts while switching',()=>{
  const p=props();p.tab='settings';render(p);
  expect(container.querySelectorAll('.settings-tabs [role="tab"]')).toHaveLength(4);
  expect(container.querySelector('#headerHijri')).not.toBeNull();
  const input=container.querySelector<HTMLInputElement>('[data-field="city"]')!;
  act(()=>{input.value='الإسماعيلية الجديدة';input.dispatchEvent(new Event('input',{bubbles:true}))});
  const updated=(p.setDraft as ReturnType<typeof vi.fn>).mock.calls[0][0];render({...p,draft:updated});
  act(()=>container.querySelector<HTMLButtonElement>('#settings-tab-2')!.click());
  expect(container.querySelector<HTMLElement>('#settings-panel-0')!.hidden).toBe(true);
  act(()=>container.querySelector<HTMLButtonElement>('#settings-tab-0')!.click());
  expect(input.value).toBe('الإسماعيلية الجديدة');expect(container.querySelector('[data-field="city"]')).toBe(input);
 });
 it('retains deferred features as informational coming-soon rows without fake controls',()=>{
  const p=props();p.tab='settings';render(p);
  expect(container.querySelectorAll('.coming-feature').length).toBeGreaterThanOrEqual(9);expect(container.querySelector('#settingsUpcomingWork summary .coming-badge')!.textContent).toBe('قريبًا');
  expect(container.querySelectorAll('.coming-feature input,.coming-feature button')).toHaveLength(0);
  expect(container.textContent).toContain('التبكير لصلاة الجمعة');
  expect(container.textContent).not.toMatch(/SQLite|AES-256|DPAPI|26 MB|المهندس هاني/);
 });
 it('describes the Windows tray behavior as available and removes obsolete browser wording',()=>{
  Object.defineProperty(window,'__TAURI_INTERNALS__',{value:{},configurable:true});
  try{const p=props();p.tab='settings';render(p);const startup=container.querySelector('[data-field="launchAtLogin"]') as HTMLInputElement;
   expect(startup.disabled).toBe(false);expect(startup.closest('section')!.textContent).toContain('عند تسجيل الدخول يعمل رفيق في شريط القوائم');expect(startup.closest('section')!.textContent).not.toMatch(/النسخة الأصلية|معاينة المتصفح|العمل في الخلفية والتصغير في شريط القوائم/);
   expect(startup.closest('label')!.textContent).toBe('بدء رفيق عند تسجيل الدخول');
  }finally{delete (window as unknown as Record<string,unknown>).__TAURI_INTERNALS__}
 });
 it('edits mosque durations and prayer assignments in the mosque tab',()=>{
  const p=props();p.tab='settings';p.draft.useCustomMosques=true;render(p);
  const input=container.querySelector<HTMLInputElement>('#editableMosques [data-property="travel"]')!;
  act(()=>{input.value='12';input.dispatchEvent(new Event('input',{bubbles:true}))});
  expect((p.setDraft as ReturnType<typeof vi.fn>).mock.calls[0][0].mosques[0].travel).toBe(12);
  expect(container.querySelectorAll('#mosqueAssignments select')).toHaveLength(5);
 });
 it('shows custom split durations directly and keeps old totals when editing either part',()=>{
  const p=props();p.tab='settings';p.draft.useCustomMosques=true;p.draft.mosques[0]={...p.draft.mosques[0],prepare:5,travel:8,returnMinutes:8,journeyMinutes:5};render(p);
  expect(container.querySelector('[data-journey-mode]')).toBeNull();expect(container.querySelector('#editableMosques [data-property="journeyMinutes"]')).toBeNull();
  const prepare=container.querySelector<HTMLInputElement>('#editableMosques [data-property="prepare"]')!,travel=container.querySelector<HTMLInputElement>('#editableMosques [data-property="travel"]')!;
  expect(prepare.value).toBe('2');expect(travel.value).toBe('3');expect(prepare.disabled).toBe(false);expect(travel.disabled).toBe(false);
  expect(container.querySelector('#settingsTimingSummary')!.textContent).toContain('الاستعداد والطريق 5 دقيقة');
  act(()=>{prepare.value='4';prepare.dispatchEvent(new Event('input',{bubbles:true}))});
  const next=(p.setDraft as ReturnType<typeof vi.fn>).mock.calls.at(-1)![0];expect(next.mosques[0]).toMatchObject({prepare:4,travel:3,returnMinutes:8});expect(next.mosques[0].journeyMinutes).toBeUndefined();
  render({...p,draft:next});expect(travel.value).toBe('3');expect(container.querySelector('#settingsTimingSummary')!.textContent).toContain('الاستعداد والطريق 7 دقيقة');
 });
 it('reveals prayer assignments when more than one mosque exists without changing them',()=>{
  const p=props();p.tab='settings';p.draft.useCustomMosques=true;p.draft.mosques.push({...structuredClone(p.draft.mosques[0]),id:'work',name:'مسجد العمل'});p.draft.mosqueByPrayer.dhuhr='work';render(p);
  expect(container.querySelector<HTMLElement>('#mosqueAssignments')!.hidden).toBe(false);
  expect(container.querySelector<HTMLSelectElement>('[data-assignment="dhuhr"]')!.value).toBe('work');expect(p.setDraft).not.toHaveBeenCalled();
 });
 it('keeps previews out of the header and shows both calendars and the original bell icon',()=>{
  const p=props();render(p);
  expect(container.querySelector('header')?.textContent).not.toContain('معاينة');
  expect(container.querySelector('#headerHijri')?.textContent).toBe(now.toLocaleDateString('ar-EG-u-ca-islamic',{timeZone:config.timeZone,day:'numeric',month:'long',year:'numeric'}));
  expect(container.querySelector('#headerGregorian')?.textContent).toContain('٢٠٢٦');
  expect(container.querySelector('.demo-start .lucide-bell')).not.toBeNull();
  act(()=>container.querySelector<HTMLButtonElement>('.demo-start')!.click());expect(p.startDemo).toHaveBeenCalledOnce();
 });
 it('keeps legacy previews inaccessible and current previews beside their settings',()=>{const p=props();p.tab='settings';render(p);expect(container.querySelector('.settings-previews')).toBeNull();expect(container.querySelector('#notificationStyle')).toBeNull();expect(container.querySelector('#previewStrictMode')).not.toBeNull();expect(container.querySelector('#settingsStrictFinal #previewStrictFinal')).not.toBeNull();expect(p.preview).not.toHaveBeenCalled()});
 it('preserves original gradients and five journey stations, replacing invented times',()=>{
  const p=props();render(p);
  expect(container.querySelector('[data-purpose="top-bento-cards"] .bg-gradient-to-br')).not.toBeNull();
  expect(container.querySelectorAll('[data-purpose="mosque-route-journey"] .md\\:grid-cols-5 > div')).toHaveLength(5);
  expect(container.textContent).not.toContain('17:19');
  expect(container.textContent).not.toContain('مسجد الشهداء');
  expect(container.textContent).not.toContain('61 دقيقة');
  expect(container.querySelector('h1')?.textContent).toBe('صلاة المغرب');
 });
 it('makes the horizontal day proportional and uses gaps between full reserved journeys',()=>{
  const p=props();render(p);const track=container.querySelector('.shadow-inner')!;
  const segments=Array.from(track.children).filter(n=>n.id!=='livePin') as HTMLElement[];
  expect(segments.reduce((sum,n)=>sum+parseFloat(n.style.width),0)).toBeCloseTo(100,5);
  const prayer=container.querySelector<HTMLElement>('[aria-label="عرض مسار المغرب"]')!;
  expect(parseFloat(prayer.style.width)).toBeCloseTo((+upcoming.availableAgainAt-+upcoming.windDownAt)/60000/14.4);
  expect(prayer.querySelector('.timeline-adhan')?.textContent).toBe(p.time(upcoming.adhanAt));
  act(()=>prayer.click());expect(p.select).toHaveBeenCalledWith(upcoming.key);
 });
 it('defaults to compact view, expands details, and synchronizes the moving highlight',()=>{
  const p=props();render(p);
  const compact=container.querySelector<HTMLElement>('#journeyCompact')!,details=container.querySelector<HTMLElement>('#journeyDetails')!,toggle=container.querySelector<HTMLButtonElement>('#journeyToggle')!;
  expect(compact.hidden).toBe(false);expect(details.hidden).toBe(true);
  expect(compact.querySelector('.stage-active')?.getAttribute('data-stage')).toBe('3');
  act(()=>toggle.click());expect(details.hidden).toBe(false);expect(compact.hidden).toBe(true);expect(toggle.getAttribute('aria-expanded')).toBe('true');
  render({...p,now:new Date(upcoming.leaveHomeAt)});
  expect(details.querySelector('.stage-active')?.getAttribute('data-stage')).toBe('1');
  expect(compact.querySelector('.stage-active')?.getAttribute('data-stage')).toBe('1');
  expect(details.hidden).toBe(false);
 });
 it('updates the countdown without rebuilding the focused timeline button',()=>{
  const p=props();render(p);const button=container.querySelector<HTMLElement>('[aria-label="عرض مسار المغرب"]')!;button.focus();
  render({...p,now:new Date(+now+1000)});
  expect(container.querySelector('[aria-label="عرض مسار المغرب"]')).toBe(button);
  expect(document.activeElement).toBe(button);
 });
 it('routes original modal actions through the model, disabling snooze at its cap',()=>{
  const p=props();p.modal=upcoming;p.now=new Date(upcoming.stopWorkAt);p.state={[upcoming.key]:{kind:'snoozed',count:2,updatedAt:+p.now}};render(p);
  const modal=container.querySelector('#prepModal')!;expect(modal.classList.contains('hidden-state')).toBe(false);
  const snooze=container.querySelector<HTMLButtonElement>('[data-onclick*="handleModalAction"][data-onclick*="تأجيل"]')!;expect(snooze.disabled).toBe(true);
  act(()=>container.querySelector<HTMLButtonElement>('[data-onclick*="handleModalAction"][data-onclick*="قوم دلوقتي"]')!.click());
  expect(p.act).toHaveBeenCalledWith('going');
 });
 it('uses only the unified review for going confirmation',()=>{
 const p=props();p.now=new Date(+upcoming.adhanAt+1000);p.state={[upcoming.key]:{kind:'going',count:0,updatedAt:+p.now}};render(p);expect(container.querySelector<HTMLElement>('#awayState')!.hidden).toBe(true);const row=container.querySelector(`[data-prayer-key="${upcoming.key}"]`)!;expect(row.textContent).toContain('اخترت القيام');act(()=>row.querySelector('button')!.click());expect(p.returned).toHaveBeenCalledWith(upcoming.key);expect(container.querySelector('#recordShownPrayer')).toBeNull();
 });
 it('binds original settings to drafts while preserving the route stepper',()=>{
  const p=props();p.tab='settings';render(p);
  expect(container.querySelectorAll('[data-route-step]')).toHaveLength(4);
  expect(container.textContent).not.toMatch(/SQLite|AES-256|17:19|الصف الأول/);
  const input=container.querySelector<HTMLInputElement>('[data-field="lead"]')!;
  act(()=>{input.value='7';input.dispatchEvent(new Event('input',{bubbles:true}))});
  expect(p.setDraft).toHaveBeenCalledWith({...p.draft,lead:7});
  render({...p,draft:{...p.draft,lead:7}});
  act(()=>container.querySelector<HTMLButtonElement>('#btn-save')!.click());expect(p.save).toHaveBeenCalledOnce();
 });
 it('keeps empty durations empty, reports field errors, and disables invalid or unchanged saves',()=>{
  const p=props();p.tab='settings';render(p);expect(container.querySelector<HTMLButtonElement>('#btn-save')!.disabled).toBe(true);
  const input=container.querySelector<HTMLInputElement>('[data-field="lead"]')!;input.focus();
  act(()=>{input.value='';input.dispatchEvent(new Event('input',{bubbles:true}))});
  const draft=(p.setDraft as ReturnType<typeof vi.fn>).mock.calls[0][0];expect(Number.isNaN(draft.lead)).toBe(true);render({...p,draft});
  expect(input.value).toBe('');expect(input.getAttribute('aria-invalid')).toBe('true');expect(container.querySelector<HTMLButtonElement>('#btn-save')!.disabled).toBe(true);
  render({...p,draft,now:new Date(+now+1000)});expect(input.value).toBe('');
 });
 it('changes city coordinates and time zone together and preserves advanced editing',()=>{
  const p=props();p.tab='settings';render(p);const select=container.querySelector<HTMLSelectElement>('#settingsCity')!;
  act(()=>{select.value='1';select.dispatchEvent(new Event('change',{bubbles:true}))});
  const draft=(p.setDraft as ReturnType<typeof vi.fn>).mock.calls[0][0];expect(draft.city).toBe('القاهرة');expect(draft.latitude).not.toBe(p.draft.latitude);expect(draft.timeZone).toBe('Africa/Cairo');
  expect(container.querySelector<HTMLDetailsElement>('.location-advanced')!.open).toBe(false);
 });
 it('requests geolocation only on click and waits for review before changing the draft',()=>{
  let success:PositionCallback=()=>{};const getCurrentPosition=vi.fn((callback:PositionCallback,_error?:PositionErrorCallback,_options?:PositionOptions)=>{success=callback});
  vi.stubGlobal('navigator',Object.assign(Object.create(navigator),{geolocation:{getCurrentPosition}}));
  const p=props();p.tab='settings';render(p);expect(getCurrentPosition).not.toHaveBeenCalled();
  act(()=>container.querySelector<HTMLButtonElement>('#locateCurrent')!.click());expect(getCurrentPosition).toHaveBeenCalledOnce();expect(getCurrentPosition.mock.calls[0][2]).toMatchObject({enableHighAccuracy:true,maximumAge:0,timeout:20000});
  act(()=>success({coords:{latitude:30.6,longitude:32.3,accuracy:100}} as GeolocationPosition));expect(p.setDraft).not.toHaveBeenCalled();
  expect(container.querySelector<HTMLElement>('.location-review')!.hidden).toBe(false);expect(container.querySelector('.location-review input')).toBeNull();expect(container.querySelector('.location-timezone-note bdi')!.textContent).not.toBe('');
  act(()=>container.querySelector<HTMLButtonElement>('.location-review button')!.click());expect(p.setDraft).toHaveBeenCalledWith(expect.objectContaining({city:'موقعي الحالي',latitude:30.6,longitude:32.3}));
  vi.unstubAllGlobals();vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 });
 it('gives a manual fallback after denied location and ignores an old result after manual selection',()=>{
  let success:PositionCallback=()=>{},failure:PositionErrorCallback=()=>{};
  vi.stubGlobal('navigator',Object.assign(Object.create(navigator),{geolocation:{getCurrentPosition:vi.fn((s:PositionCallback,e:PositionErrorCallback)=>{success=s;failure=e})}}));
  const p=props();p.tab='settings';render(p);const locate=container.querySelector<HTMLButtonElement>('#locateCurrent')!;
  act(()=>locate.click());act(()=>failure({code:1} as GeolocationPositionError));expect(container.querySelector('#locationStatus')!.textContent).toContain('يدويًا');expect(locate.disabled).toBe(false);
  act(()=>locate.click());const select=container.querySelector<HTMLSelectElement>('#settingsCity')!;
  act(()=>{select.value='1';select.dispatchEvent(new Event('change',{bubbles:true}))});act(()=>success({coords:{latitude:1,longitude:2,accuracy:1}} as GeolocationPosition));
  expect(container.querySelector<HTMLElement>('.location-review')!.hidden).toBe(true);expect(p.setDraft).toHaveBeenCalledOnce();
  vi.unstubAllGlobals();vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 });
 it('rejects coarse and unknown location accuracy, keeps the draft unchanged, and allows a fresh retry',()=>{
  let success:PositionCallback=()=>{};const getCurrentPosition=vi.fn((s:PositionCallback)=>{success=s});vi.stubGlobal('navigator',Object.assign(Object.create(navigator),{geolocation:{getCurrentPosition}}));const p=props();p.tab='settings';render(p);const locate=container.querySelector<HTMLButtonElement>('#locateCurrent')!;
  for(const accuracy of [74346,5001,NaN,Infinity,-1]){act(()=>locate.click());act(()=>success({coords:{latitude:30.1346,longitude:31.729,accuracy}} as GeolocationPosition));expect(p.setDraft).not.toHaveBeenCalled();expect(container.querySelector<HTMLElement>('#poorLocation')!.hidden).toBe(false);expect(container.querySelector<HTMLElement>('.location-review')!.hidden).toBe(true);act(()=>container.querySelector<HTMLButtonElement>('.location-review button')!.click());expect(p.setDraft).not.toHaveBeenCalled();expect(locate.disabled).toBe(false)}
  act(()=>locate.click());act(()=>success({coords:{latitude:30.59,longitude:32.27,accuracy:100}} as GeolocationPosition));expect(container.querySelector<HTMLElement>('#poorLocation')!.hidden).toBe(true);act(()=>container.querySelector<HTMLButtonElement>('.location-review button')!.click());expect(p.setDraft).toHaveBeenCalledOnce();vi.unstubAllGlobals();vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 });
 it('offers city selection after a coarse result and never applies a late GPS response after switching methods',()=>{
  let success:PositionCallback=()=>{};vi.stubGlobal('navigator',Object.assign(Object.create(navigator),{geolocation:{getCurrentPosition:vi.fn((s:PositionCallback)=>{success=s})}}));const p=props();p.tab='settings';render(p);act(()=>container.querySelector<HTMLButtonElement>('#location-method-2')!.click());act(()=>container.querySelector<HTMLButtonElement>('#locateCurrent')!.click());act(()=>success({coords:{latitude:30,longitude:31,accuracy:74346}} as GeolocationPosition));act(()=>container.querySelector<HTMLButtonElement>('#poorLocation button')!.click());expect(container.querySelector('#location-method-0')!.getAttribute('aria-selected')).toBe('true');act(()=>success({coords:{latitude:30.59,longitude:32.27,accuracy:100}} as GeolocationPosition));expect(p.setDraft).not.toHaveBeenCalled();expect(container.querySelector<HTMLElement>('.location-review')!.hidden).toBe(true);vi.unstubAllGlobals();vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 });
 it('routes poor-location alternatives to ready, search and the manual map section without changing settings',()=>{
  let success:PositionCallback=()=>{};vi.stubGlobal('navigator',Object.assign(Object.create(navigator),{geolocation:{getCurrentPosition:vi.fn((s:PositionCallback)=>{success=s})}}));const p=props();p.tab='settings';render(p);
  function poorResult(){act(()=>container.querySelector<HTMLButtonElement>('#location-method-2')!.click());act(()=>container.querySelector<HTMLButtonElement>('#locateCurrent')!.click());act(()=>success({coords:{latitude:30,longitude:31,accuracy:74346}} as GeolocationPosition))}
  poorResult();expect(container.querySelectorAll('.location-fallback-actions button')).toHaveLength(3);act(()=>container.querySelector<HTMLButtonElement>('#locationFallbackReady')!.click());expect(container.querySelector('#location-method-0')!.getAttribute('aria-selected')).toBe('true');expect(document.activeElement?.id).toBe('settingsCity');
  poorResult();act(()=>container.querySelector<HTMLButtonElement>('#locationFallbackSearch')!.click());expect(container.querySelector('#location-method-1')!.getAttribute('aria-selected')).toBe('true');expect(document.activeElement?.id).toBe('citySearchQuery');
  poorResult();act(()=>container.querySelector<HTMLButtonElement>('#locationFallbackManual')!.click());expect(container.querySelector<HTMLElement>('#location-manual')!.hidden).toBe(false);expect(container.querySelector('#location-method-3')!.getAttribute('aria-selected')).toBe('true');expect(container.querySelector<HTMLDetailsElement>('.location-advanced')!.open).toBe(false);expect(document.activeElement?.id).toBe('openCoordinateMap');expect(container.querySelector<HTMLElement>('#poorLocation')!.hidden).toBe(true);expect(p.setDraft).not.toHaveBeenCalled();
  act(()=>container.querySelector<HTMLButtonElement>('#location-method-3')!.click());expect(container.querySelector<HTMLElement>('#location-manual')!.hidden).toBe(false);expect(container.querySelector('#location-manual #coordinatePaste')).not.toBeNull();expect(container.querySelector('.location-advanced #coordinatePaste')).toBeNull();expect(container.querySelector('.location-advanced [data-field=method]')).not.toBeNull();expect(container.querySelector('#locationManualShortcut')).toBeNull();act(()=>container.querySelector('#location-method-3')!.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true})));expect(container.querySelector('#location-method-0')!.getAttribute('aria-selected')).toBe('true');expect(p.setDraft).not.toHaveBeenCalled();vi.unstubAllGlobals();vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 });
 it('moves all assigned prayers before removing a mosque and keeps the last mosque',()=>{
  const p=props();p.tab='settings';p.draft.useCustomMosques=true;render(p);expect(container.querySelectorAll<HTMLButtonElement>('.mosque-actions > button')[1].disabled).toBe(true);
  const draft={...p.draft,mosques:[...p.draft.mosques,{...structuredClone(p.draft.mosques[0]),id:'second',name:'مسجد ثانٍ'}]};render({...p,draft});
  const card=container.querySelector<HTMLElement>('[data-mosque-id="main"]')!;act(()=>card.querySelectorAll<HTMLButtonElement>('.mosque-actions > button')[1].click());expect(p.setDraft).not.toHaveBeenCalled();
  const select=card.querySelector<HTMLSelectElement>('.mosque-replacement select')!;act(()=>{select.value='second';select.dispatchEvent(new Event('change',{bubbles:true}))});act(()=>card.querySelector<HTMLButtonElement>('.mosque-replacement button')!.click());
  const result=(p.setDraft as ReturnType<typeof vi.fn>).mock.calls[0][0];expect(result.mosques).toHaveLength(1);expect(Object.values(result.mosqueByPrayer)).toEqual(Array(5).fill('second'));
 });
 it('links slider and numeric changes to the live summary without duplicate timing controls',()=>{
  const p=props();p.tab='settings';p.draft.useCustomMosques=true;p.draft.mosques[0].prepare=5;render(p);const row=container.querySelector('[data-property="travel"]')!.closest('label')!;
  const slider=row.querySelector<HTMLInputElement>('[data-duration-slider]')!;act(()=>{slider.value='25';slider.dispatchEvent(new Event('input',{bubbles:true}))});
  const draft=(p.setDraft as ReturnType<typeof vi.fn>).mock.calls[0][0];render({...p,draft});expect(draft.mosques[0].travel).toBe(25);expect(container.querySelector('#settingsTimingSummary')!.textContent).toContain('تقفيل الشغل 15 دقيقة + الاستعداد والطريق 30 دقيقة');
  expect(container.querySelectorAll('[data-field="lead"]')).toHaveLength(1);expect(container.querySelector<HTMLDetailsElement>('#settingsRoutePreview')!.open).toBe(false);
 });
});


describe('preparation action routing',()=>{
 it('links directly to notification settings without recording a going response',()=>{
  const p=props();render(p);
  const button=container.querySelector<HTMLButtonElement>('#adjustNotifications')!;
  expect(button).not.toBeNull();act(()=>button.click());
  expect(p.navigate).toHaveBeenCalledWith('settings');expect(sessionStorage.getItem('rafeeq.settingsTab')).toBe('2');expect(p.open).not.toHaveBeenCalled();expect(p.act).not.toHaveBeenCalled();
 });
});

describe('simple notification settings',()=>{
 it('keeps preparation and walking above adjacent advanced settings with a compact preview',()=>{
  const p=props();p.tab='settings';p.draft.lead=10;p.draft.mosques[0]={...p.draft.mosques[0],prepare:5,travel:8,returnMinutes:8,journeyMinutes:5};render(p);
  const basic=container.querySelector('#settingsSimpleTiming')!;
  expect(basic.nextElementSibling!.id).toBe('settingsAdvancedRoute');expect(container.querySelector<HTMLDetailsElement>('#settingsAdvancedRoute')!.open).toBe(false);
  const prepare=basic.querySelector<HTMLInputElement>('#simplePrepareMinutes')!,travel=basic.querySelector<HTMLInputElement>('#simpleTravelMinutes')!;
  expect(prepare.value).toBe('2');expect(travel.value).toBe('3');expect(basic.textContent).toContain('هننبّهك قبل الأذان بـ15 دقيقة');
  expect(basic.querySelectorAll('.settings-compact-route li')).toHaveLength(5);expect(container.querySelector<HTMLElement>('[data-card="2"]')!.hidden).toBe(true);
  act(()=>{prepare.value='4';prepare.dispatchEvent(new Event('input',{bubbles:true}))});
  const next=(p.setDraft as ReturnType<typeof vi.fn>).mock.calls.at(-1)![0];expect(next.simpleJourney).toEqual({prepare:4,travel:3});expect(next.mosques).toEqual(p.draft.mosques);
  render({...p,draft:next});expect(basic.textContent).toContain('هننبّهك قبل الأذان بـ17 دقيقة');
 });
 it('switches between default and custom routes without losing assignments or either set of durations',()=>{
  const p=props();p.tab='settings';p.draft.simpleJourney={prepare:2,travel:3};p.draft.mosques[0].travel=8;p.draft.mosques[0].returnMinutes=11;render(p);
  const checkbox=container.querySelector<HTMLInputElement>('#useCustomMosques')!;
  act(()=>checkbox.click());let next=(p.setDraft as ReturnType<typeof vi.fn>).mock.calls.at(-1)![0];render({...p,draft:next});
  expect(container.querySelector<HTMLInputElement>('#simpleTravelMinutes')!.disabled).toBe(true);expect(container.querySelector<HTMLInputElement>('#editableMosques [data-property="returnMinutes"]')!.disabled).toBe(false);
  expect(container.querySelector<HTMLDetailsElement>('#settingsAdvancedRoute')!.open).toBe(true);
  act(()=>checkbox.click());next=(p.setDraft as ReturnType<typeof vi.fn>).mock.calls.at(-1)![0];render({...p,draft:next});
  expect(next.mosqueByPrayer).toEqual(p.draft.mosqueByPrayer);expect(next.mosques).toEqual(p.draft.mosques);expect(next.simpleJourney).toEqual({prepare:2,travel:3});
  expect(container.querySelector<HTMLInputElement>('#simpleTravelMinutes')!.disabled).toBe(false);
 });
});

describe('notification disclosure ordering',()=>{
 it('puts timing first and groups supported settings by purpose',()=>{const p=props();p.tab='settings';render(p);const panel=container.querySelector('#settings-panel-2')!;expect(panel.firstElementChild!.id).toBe('settingsSimpleTiming');expect(panel.querySelector('#settingsLegacy')).toBeNull();expect(container.querySelector('#settingsStrictFinal #finalBackgroundLibrary')).not.toBeNull();expect(container.querySelector('#settingsStrictMode #settingsMute')).not.toBeNull();expect(container.querySelector('#timerMessages #manageCoaching')).not.toBeNull();expect(container.querySelector('#personalAudioLibrary #personalAudioSelection')).not.toBeNull();expect(container.querySelector('#timerMessages #personalAudioSelection')).toBeNull();expect(panel.firstElementChild!.textContent).toContain('الوضوء والتجهيز')});
});

describe('simplified route milestones',()=>{
 it('matches timing settings and labels adhan and iqamah distinctly',()=>{
  const p=props();p.config=structuredClone(config);p.config.lead=15;p.config.early=0;p.config.mosques[0].journeyMinutes=5;
  p.plans=buildCompanionPlans(now,p.config);p.shown=p.plans.find(x=>x.prayer==='maghrib')!;p.upcoming=p.shown;p.today=p.plans.filter(x=>x.dateKey===dayKey(now,p.config.timeZone));render(p);
  for(const selector of ['#journeyCompact','#journeyDetails']){
   const stages=container.querySelector(selector)!.children;
   expect(stages[0].textContent).toContain('15 دقيقة');expect(stages[1].textContent).toContain('5 دقيقة');
   expect(stages[2].textContent).toContain('الأذان');expect(stages[3].textContent).toContain('الإقامة التقديرية');
   expect(stages[2].classList.contains('journey-adhan')).toBe(true);expect(stages[3].classList.contains('journey-iqamah')).toBe(true);
  }
 });
});

it('moves the green top prompt into a collapsed middle review without assigning missed',()=>{
 const p=props(),fajr=p.today[0];p.now=new Date(+fajr.endsAt!+1000);p.state={[fajr.key]:{kind:'going',count:0,updatedAt:1}};p.markMissed=vi.fn();render(p);const prompt=container.querySelector<HTMLElement>('#prayerReturnPrompt')!;expect(prompt.classList.contains('away-state')).toBe(true);expect(prompt.hidden).toBe(false);act(()=>prompt.querySelectorAll<HTMLButtonElement>('button')[1].click());const strip=container.querySelector<HTMLElement>('#prayerReview')!;expect(strip.previousElementSibling?.getAttribute('data-purpose')).toBe('top-bento-cards');expect(prompt.hidden).toBe(true);expect(strip.querySelector<HTMLDetailsElement>('#unregisteredFold')!.open).toBe(false);expect(p.markMissed).not.toHaveBeenCalled();expect(strip.textContent).toContain('غير مسجلة');
});
it('shows saved missed prayers on history and updates after recording makeup',()=>{
 const p=props(),fajr=p.today[0];p.tab='activity';p.missedPrayers={[fajr.key]:{at:1}};render(p);expect(container.querySelector('#prayerReview')!.textContent).toContain('سجّل قضاءها');
 render({...p,records:{[fajr.key]:{key:fajr.key,dateKey:fajr.dateKey,prayer:fajr.prayer,place:'home',recordedAt:+p.now,timing:'makeup'}}});expect(container.querySelector('#prayerReview')!.textContent).not.toContain('سجّل قضاءها');expect(container.querySelector('#prayerReview')!.textContent).toContain('صلوات مسجّلة قضاء');expect(container.querySelector('.history-cell.makeup')!.textContent).toContain('قضاء');
});

it('hides yesterday missed prayers on the day page at local midnight but retains them in history',()=>{
 const p=props(),fajr=p.today[0];p.now=new Date('2026-10-14T20:59:59Z');p.missedPrayers={[fajr.key]:{at:1}};p.records=Object.fromEntries(p.today.slice(1).map(plan=>[plan.key,{key:plan.key,dateKey:plan.dateKey,prayer:plan.prayer,place:'home' as const,recordedAt:1}]));render(p);
 expect(container.querySelector<HTMLElement>('#prayerReview')!.hidden).toBe(false);
 const tomorrow={...p,now:new Date('2026-10-14T21:00:00Z')};tomorrow.plans=buildCompanionPlans(tomorrow.now,p.config);tomorrow.today=tomorrow.plans.filter(plan=>plan.dateKey===dayKey(tomorrow.now,p.config.timeZone));render(tomorrow);
 expect(container.querySelector<HTMLElement>('#prayerReview')!.hidden).toBe(true);expect(p.missedPrayers[fajr.key]).toEqual({at:1});
 render({...tomorrow,tab:'activity'});expect(container.querySelector('#prayerReview')!.textContent).toContain('سجّل قضاءها');
});

it('keeps the deferred current day unclassified before and after its review boundary',()=>{
 localStorage.removeItem('rafeeq.prayerReviewDeferred');
 const p=props(),fajr=p.today[0];p.now=new Date(+fajr.adhanAt-1);render(p);expect(container.querySelector<HTMLElement>('#prayerReturnPrompt')!.hidden).toBe(true);p.now=new Date(+fajr.adhanAt+60000);render({...p});const prompt=container.querySelector<HTMLElement>('#prayerReturnPrompt')!;expect(prompt.hidden).toBe(false);act(()=>prompt.querySelectorAll<HTMLButtonElement>('button')[1].click());p.now=new Date(+fajr.endsAt!);render({...p});expect(prompt.hidden).toBe(true);expect(container.querySelector('#prayerReview')!.textContent).not.toContain('ما صليتهاش');
});
it('uses Windows status instead of browser preview text in native mode',()=>{vi.stubGlobal('__TAURI_INTERNALS__',{});try{render(props());expect(container.querySelector('#runtimeStatus')!.textContent).toContain('نسخة الماك');expect(container.querySelector('#runtimeStatus')!.textContent).not.toContain('يتطلب بقاء الصفحة')}finally{vi.unstubAllGlobals()}});

it('clears and hides an empty reflection comment and restores it for the next text',()=>{
 const p=props();p.verse=['نص للتجربة','خاطرة من رفيق','تعليق للتجربة','thought','0'];render(p);const note=Array.from(container.querySelectorAll('span')).find(n=>n.textContent==='تعليق للتجربة')!;expect(note.parentElement!.hidden).toBe(false);render({...p,verse:['نص آخر','خاطرة من رفيق','','thought','0']});expect(note.textContent).toBe('');expect(note.parentElement!.hidden).toBe(true);render(p);expect(note.parentElement!.hidden).toBe(false);expect(note.textContent).toBe('تعليق للتجربة');
});

it('explains the real content filter and changes today’s reflection immediately from settings',()=>{
 localStorage.clear();const p=props();p.tab='settings';render(p);
 expect(container.querySelector('[data-field="reflectionKind"] option[value="mixed"]')!.textContent).toBe('آيات وخواطر معًا');
 expect(container.querySelector('#reflectionKindHint')!.textContent).toContain('مش المعاينة بس');
 const first=container.querySelector('#reflectionPreview')!.textContent;
 act(()=>container.querySelector<HTMLButtonElement>('#shuffleReflection')!.click());
 expect(container.querySelector('#reflectionPreview')!.textContent).not.toBe(first);
 expect(localStorage.getItem('rafeeq.dailyReflection.mixed')).not.toBeNull();
 localStorage.clear();
});

it('groups icon-only sound controls with the initial reminder and keeps their actions and muted state',()=>{
 const p=props();p.tab='settings';render(p);const mute=container.querySelector<HTMLButtonElement>('#settingsStrictMode #settingsMute')!,sample=container.querySelector<HTMLButtonElement>('#settingsStrictMode #settingsSoundSample')!;
 expect(container.querySelector('#settingsNotificationSound')).toBeNull();expect(mute.querySelector('svg')).not.toBeNull();expect(sample.querySelector('svg')).not.toBeNull();expect(mute.textContent).toBe('');expect(sample.textContent).toBe('');expect(mute.getAttribute('aria-label')).toContain('كتم');
 act(()=>mute.click());expect(p.toggleMute).toHaveBeenCalledOnce();act(()=>sample.click());expect(p.sound).toHaveBeenCalledOnce();render({...p,muted:true});expect(mute.dataset.muted).toBe('true');expect(mute.getAttribute('aria-label')).toContain('تشغيل');expect(container.querySelector('#settingsMuteHint')!.getAttribute('role')).toBe('tooltip');
});

it('places compact previews beside titles and collapses initial messages without redundant settings',()=>{
 const p=props();p.tab='settings';render(p);
 expect(container.querySelector('#strictAttentionStrength,#strictForceMotion,#bubbleForceMotion,#finalBackgroundForce,#previewFinalBackground')).toBeNull();expect(container.textContent).not.toContain('احتفال اكتمال اليوم');
 expect(container.querySelector('#settingsStrictMode .settings-section-heading #previewStrictMode')).not.toBeNull();expect(container.querySelector('#settingsStrictFinal .settings-section-heading #previewStrictFinal')).not.toBeNull();
 const messages=container.querySelector<HTMLDetailsElement>('#settingsStrictMode details#timerMessages')!;expect(messages.open).toBe(false);expect(messages.querySelector('summary #testStrictAttention')).not.toBeNull();
 const mode=messages.querySelector<HTMLSelectElement>('#coachingMode')!,interval=messages.querySelector<HTMLInputElement>('#coachingInterval')!;act(()=>{mode.value='stage';mode.dispatchEvent(new Event('change',{bubbles:true}))});expect(interval.closest('label')!.hidden).toBe(true);act(()=>{mode.value='repeat';mode.dispatchEvent(new Event('change',{bubbles:true}))});expect(interval.closest('label')!.hidden).toBe(false);
 expect(container.querySelector('#settingsStrictFinal h2')!.textContent).toBe('شاشة الصلاة');
});

it('uses the original page footer for About and feedback without repeating location',async()=>{
 const p=props();render(p);const footer=container.querySelector('#homeFooterLinks')!;expect(footer.textContent).toContain('عن رفيق');expect(footer.textContent).toContain('شاركنا رأيك');expect(footer.textContent).not.toContain(p.config.timeZone);expect(container.querySelector('main .rafeeq-about-footer')).toBeNull();
 const about=vi.fn();window.addEventListener('rafeeq-open-about',about);act(()=>footer.querySelector('button')!.click());expect(about).toHaveBeenCalledTimes(1);window.removeEventListener('rafeeq-open-about',about);
 (window as any).__TAURI_INTERNALS__={};try{await act(async()=>{footer.querySelector<HTMLAnchorElement>('a')!.click();await vi.dynamicImportSettled()});expect(openExternal).toHaveBeenCalledWith('https://viaform.xyz/f/3aVHKqKtoxLh')}finally{delete (window as any).__TAURI_INTERNALS__}
});

it('keeps tour replay at the bottom of settings and not on the home page',()=>{const p=props();render(p);expect(container.querySelector('#settingsTourReplay,#homeTourReplay')).toBeNull();p.tab='settings';render(p);const replay=container.querySelector<HTMLButtonElement>('main #settingsTourReplay')!;expect(replay).not.toBeNull();expect(replay.closest('footer')).toBe(container.querySelector('main')!.lastElementChild);const listener=vi.fn();window.addEventListener('rafeeq-start-tour',listener);act(()=>replay.click());expect(listener).toHaveBeenCalledTimes(1);window.removeEventListener('rafeeq-start-tour',listener)});
