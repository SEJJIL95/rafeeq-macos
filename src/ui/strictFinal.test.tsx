import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {Companion} from './Companion';
import {buildCompanionPlans,defaultCompanionConfig,validConfig} from '../core/companionModel';
import {nativeEvents} from './nativeSchedule';
import {finalCanRecord,finalPhase,newFinalSession,pauseFinal,matchesChallenge,finalSettings} from './strictFinalModel';
vi.mock('./chime',()=>({playChime:()=>Promise.resolve(),playStrictChime:()=>Promise.resolve(),unlockAudio:()=>Promise.resolve()}));
let container:HTMLDivElement,root:Root;
const click=(s:string)=>act(()=>container.querySelector<HTMLButtonElement>(s)!.click());
const advance=(ms:number)=>act(()=>vi.advanceTimersByTime(ms));
function select(s:string,value:string){act(()=>{const el=container.querySelector<HTMLSelectElement>(s)!;el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}))})}
function input(s:string,value:string){act(()=>{const el=container.querySelector<HTMLInputElement>(s)!;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}))})}
function preview(method='confirm'){click('header button[title="الإعدادات"]');select('#strictFinalMethod',method);click('#previewStrictFinal')}
beforeEach(()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-16T09:00:00Z'));localStorage.clear();sessionStorage.clear();container=document.createElement('div');document.body.append(container);root=createRoot(container);act(()=>root.render(<Companion/>))});
afterEach(()=>{act(()=>root.unmount());container.remove();localStorage.clear();sessionStorage.clear();vi.useRealTimers();vi.unstubAllGlobals()});
it('keeps the original modal available while previewing the new default separately',()=>{
 expect(container.querySelector('#prepModal')).not.toBeNull();preview();expect(container.querySelector('#strictFinalModal')).not.toBeNull();expect(container.querySelector('#strictFinalModal')!.classList.contains('notification-fullscreen')).toBe(true);expect(container.querySelector('#strictFinalModal')!.classList.contains('backdrop-blur-sm')).toBe(false);expect(JSON.parse(localStorage.getItem('rafeeq.config')!).strictFinalExperimental).toBe(true);expect(container.querySelector('#strictFinalCard .custom-notification-background')).toBeNull();expect(container.querySelector('#strictFinalCard')!.getAttribute('data-background')).toBe('aurora18');click('.strict-final-preview button:last-child');expect(container.querySelector('#strictFinalModal')).toBeNull();expect(container.querySelector('#settingsStrictFinal')).not.toBeNull();click('header nav a');expect(container.querySelector('#prepModal')).not.toBeNull();
});
it('requires a separate confirmation and restarts five minutes after each temporary opening',()=>{
 preview();const record=()=>container.querySelector<HTMLButtonElement>('.strict-final-actions>.strict-final-primary')!;expect(record().disabled).toBe(true);advance(240000);click('.strict-final-open');expect(container.querySelector('.strict-final-pause')).toBeNull();click('.strict-final-challenge [type="submit"]');expect(container.querySelector('.strict-final-pause')).not.toBeNull();advance(120000);expect(record().disabled).toBe(true);expect(container.querySelector('[data-testid="final-record-count"]')!.textContent).toBe('5:00');advance(299000);expect(record().disabled).toBe(true);advance(1000);expect(record().disabled).toBe(false);expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toEqual({});expect(JSON.parse(localStorage.getItem('rafeeq.strictFinalUsage')!)).toEqual([]);
});
it('keeps the digit challenge stable and requires explicit confirmation after a match',()=>{
 preview('digits');click('.strict-final-open');const code=container.querySelector('.strict-final-code')!.textContent!;expect(code).toMatch(/^\d{5}$/);input('.strict-final-challenge input','wrong');expect(container.querySelector<HTMLButtonElement>('[type="submit"]')!.disabled).toBe(true);expect(container.querySelector('.strict-final-code')!.textContent).toBe(code);input('.strict-final-challenge input',code);expect(container.querySelector('.strict-final-pause')).toBeNull();expect(container.querySelector<HTMLButtonElement>('[type="submit"]')!.disabled).toBe(false);click('.strict-final-challenge [type="submit"]');expect(container.querySelector('.strict-final-pause')).not.toBeNull();
});
it('offers the fixed word as a third distinct option',()=>{preview('word');click('.strict-final-open');input('.strict-final-challenge input','رفيق');expect(container.querySelector<HTMLButtonElement>('[type="submit"]')!.disabled).toBe(false);click('.strict-final-challenge [type="submit"]');expect(container.querySelector('.strict-final-pause')).not.toBeNull()});
it('opens the existing entry form, cancellation keeps the screen, and preview saving is isolated',()=>{
 preview();click('.strict-final-preview button');click('.strict-final-actions>.strict-final-primary');expect(container.querySelector('.prayer-entry-dialog')).not.toBeNull();click('.prayer-entry-actions button:nth-child(2)');expect(container.querySelector('#strictFinalModal')).not.toBeNull();click('.strict-final-actions>.strict-final-primary');click('.prayer-entry-actions .prayer-primary');expect(container.querySelector('#strictFinalModal')).toBeNull();expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toEqual({});
});
it('caps daily temporary openings and never extends the route deadline',()=>{preview();const end=container.querySelector('[data-testid="final-route-count"]')!.textContent;for(let i=0;i<4;i++){click('.strict-final-open');click('.strict-final-challenge [type="submit"]');click('.strict-final-pause button');}expect(container.querySelector<HTMLButtonElement>('.strict-final-open')!.disabled).toBe(true);expect(container.querySelector('[data-testid="final-route-count"]')!.textContent).toBe(end);click('.strict-final-preview button:nth-of-type(2)');expect(container.querySelector('#strictFinalModal')).toBeNull();expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toEqual({})});
it('blocks Escape and backdrop dismissal but allows cancelling the inline challenge',()=>{preview();click('.strict-final-open');act(()=>container.querySelector('#strictFinalModal')!.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));expect(container.querySelector('.strict-final-challenge')).toBeNull();click('#strictFinalModal');expect(container.querySelector('#strictFinalModal')).not.toBeNull()});
it('validates final settings with the new strict default',()=>{expect(validConfig({...defaultCompanionConfig,strictFinalMinutes:0})).toBeNull();expect(validConfig({...defaultCompanionConfig,strictFinalDailyLimit:1.5})).toBeNull();expect(validConfig({...defaultCompanionConfig,strictFinalMethod:'other'})).toBeNull();expect(validConfig(defaultCompanionConfig)!.strictFinalExperimental).toBe(true)});
it('uses route end even when it arrives before the restarted five-minute gate',()=>{const plan=buildCompanionPlans(new Date(),defaultCompanionConfig)[0];const s={...newFinalSession(plan,1000),end:180000};const paused=pauseFinal(s,10000,2);expect(paused.end).toBe(180000);expect(finalCanRecord(paused,179999)).toBe(false);expect(finalPhase(paused,180000)).toBe('ended')});
it('accepts Arabic digits without treating arbitrary text as a successful challenge',()=>{expect(matchesChallenge('digits','١٢٣٤٥','12345')).toBe(true);expect(matchesChallenge('word','رفيق','00000')).toBe(true);expect(matchesChallenge('word','رفيقي','00000')).toBe(false)});

it('persists actual temporary opening across reload and saves actual prayer only through the existing form',()=>{
 act(()=>root.unmount());const c={...structuredClone(defaultCompanionConfig),strictMode:true,strictFinalExperimental:true};const p=buildCompanionPlans(new Date(),c).find(p=>+p.adhanAt>Date.now())!;vi.setSystemTime(+p.adhanAt);localStorage.setItem('rafeeq.config',JSON.stringify(c));root=createRoot(container);act(()=>root.render(<Companion/>));expect(container.querySelector('#strictFinalModal')).not.toBeNull();click('.strict-final-open');click('.strict-final-challenge [type="submit"]');expect(JSON.parse(localStorage.getItem('rafeeq.strictFinalUsage')!)).toHaveLength(1);act(()=>root.unmount());root=createRoot(container);act(()=>root.render(<Companion/>));expect(container.querySelector('.strict-final-pause')).not.toBeNull();advance(120000);expect(container.querySelector('[data-testid="final-record-count"]')!.textContent).toBe('5:00');advance(300000);click('.strict-final-actions>.strict-final-primary');click('.prayer-entry-actions .prayer-primary');expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)[p.key].place).toBe('mosque');expect(container.querySelector('#strictFinalModal')).toBeNull();
});

it('keeps the native experimental event separate and extends catch-up only to route end',()=>{
 const plans=buildCompanionPlans(new Date(),defaultCompanionConfig);const old=nativeEvents(plans,{}, {},true);const trial=nativeEvents(plans,{}, {},true,'ring',true);expect(old[1].finalExperimental).toBe(false);expect(trial[1].finalExperimental).toBe(true);expect(trial[1].expiresAtMs).toBe(+plans[0].availableAgainAt);expect(trial[0].showStrict).toBe(true);
});
it('keeps a persisted previous-day session alive across local midnight',()=>{
 act(()=>root.unmount());const c={...structuredClone(defaultCompanionConfig),strictMode:true,strictFinalExperimental:true};const at=new Date('2026-10-16T21:01:00Z');vi.setSystemTime(at);const p=buildCompanionPlans(new Date('2026-10-16T12:00:00Z'),c).find(p=>p.prayer==='isha')!;localStorage.setItem('rafeeq.config',JSON.stringify(c));localStorage.setItem('rafeeq.strictFinalSessions',JSON.stringify({[p.key]:{key:p.key,end:+at+600000,shownAt:+at-60000,pauseUntil:0,done:false}}));root=createRoot(container);act(()=>root.render(<Companion/>));expect(container.querySelector('#strictFinalModal')).not.toBeNull();expect(container.querySelector('#strict-final-title')!.textContent).toContain('العشاء');
});

it('hides only the pause strip and still returns at the original deadline with no extension button',()=>{
 preview();click('.strict-final-open');click('.strict-final-challenge [type="submit"]');expect(container.querySelector('.pause-strip-time strong')!.textContent).toBe('2:00');expect(container.textContent).not.toContain('تقديم مدة الفتح');click('[aria-label="إخفاء العداد فقط"]');expect(container.querySelector('.strict-final-pause')).toBeNull();advance(119000);expect(container.querySelector('#strictFinalModal')).toBeNull();advance(1000);expect(container.querySelector('#strictFinalModal')).not.toBeNull();expect(container.querySelector('[data-testid="final-record-count"]')!.textContent).toBe('5:00');
});
it('keeps the registration wait in its button and releases page scroll locking when preview ends',()=>{
 preview();expect(document.documentElement.classList.contains('strict-final-active')).toBe(true);expect(container.querySelector('.strict-final-record [data-testid="final-record-count"]')).not.toBeNull();expect(container.querySelector('.strict-final-wait')).toBeNull();const hint=container.querySelector<HTMLButtonElement>('.final-help button')!;expect(container.querySelector('[id="'+hint.getAttribute('aria-describedby')+'"]')!.getAttribute('role')).toBe('tooltip');click('.strict-final-preview button:last-child');expect(document.documentElement.classList.contains('strict-final-active')).toBe(false);
});

it('uses an unambiguous duration label without the separator that resembled a zero',()=>{preview();expect(container.querySelector('.strict-final-open')!.textContent).toContain('فتح مؤقت لدقيقتين');expect(container.querySelector('.strict-final-open')!.textContent).not.toContain('•');click('.strict-final-open');expect(container.querySelector('.strict-final-challenge p')!.textContent).toContain('الجهاز هيفتح لدقيقتين')});
it('previews every curated photo with normal image motion and no live engine',()=>{
 click('header button[title="الإعدادات"]');
 for(const id of ['aurora18','soft8','arch16','horizon17','steps19']){
 select('#finalBackgroundChoice',id);click('#previewStrictFinal');
 const card=container.querySelector('#strictFinalCard')!;
 expect(card.getAttribute('data-final-background')).toBe(id);expect(card.querySelector('.final-background-clip[aria-hidden="true"] > .final-background-art')).not.toBeNull();
 expect(card.classList.contains('final-photo-light')).toBe(['soft8','arch16'].includes(id));
 expect(card.classList.contains('notification-background-motion')).toBe(true);
 expect(card.querySelector('canvas')).toBeNull();
 click('.strict-final-preview button:last-child');
 }
});
it('can disable the trial photo motion independently',()=>{
 click('header button[title="الإعدادات"]');select('#finalBackgroundChoice','soft8');click('#finalBackgroundMotion');click('#previewStrictFinal');
 expect(container.querySelector('#strictFinalCard')!.classList.contains('notification-background-motion')).toBe(false);
});

it('archives a saved legacy selection and enables only strict without losing route settings',()=>{act(()=>root.unmount());const old={...structuredClone(defaultCompanionConfig),notificationStyle:'legacy',lead:23};localStorage.setItem('rafeeq.config',JSON.stringify(old));root=createRoot(container);act(()=>root.render(<Companion/>));expect(JSON.parse(localStorage.getItem('rafeeq.config')!)).toMatchObject({notificationStyle:'strict',strictMode:true,strictStyle:'ring',strictFinalExperimental:true,lead:23});expect(JSON.parse(localStorage.getItem('rafeeq.archivedLegacyConfig')!)).toMatchObject(old);click('header button[title="الإعدادات"]');expect(container.querySelector('#notificationStyle')).toBeNull();expect(container.querySelector('#settingsLegacy')).toBeNull();expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toEqual({})});
it('migrates previous settings to the strict default without losing route preferences',()=>{
 const previous={...defaultCompanionConfig,notificationStyle:undefined,strictMode:false,strictStyle:'classic',strictFinalExperimental:false,city:'مدينة محفوظة',lead:21};
 expect(validConfig(previous)).toMatchObject({city:'مدينة محفوظة',lead:21,notificationStyle:'strict',strictMode:true,strictStyle:'ring',strictFinalExperimental:true});
 expect(validConfig({...previous,notificationStyle:'other'})).toBeNull();
 expect(validConfig({...previous,notificationStyle:'legacy',strictMode:true,strictFinalExperimental:true})).toMatchObject({strictMode:false,strictFinalExperimental:false});
});

it('shows strict at adhan even when the saved system used to be legacy',()=>{act(()=>root.unmount());const c=structuredClone(defaultCompanionConfig),p=buildCompanionPlans(new Date(),c).find(p=>+p.adhanAt>Date.now())!;vi.setSystemTime(+p.adhanAt);localStorage.setItem('rafeeq.config',JSON.stringify({...c,notificationStyle:'legacy'}));root=createRoot(container);act(()=>root.render(<Companion/>));expect(container.querySelector('#strictFinalModal')).not.toBeNull();expect(container.querySelector('#prepModal')!.classList.contains('hidden-state')).toBe(true)});
it('offers immediate recording only on a first late arrival and preserves the not-yet gate across reload',()=>{
 act(()=>root.unmount());const c=structuredClone(defaultCompanionConfig),p=buildCompanionPlans(new Date(),c).find(p=>+p.adhanAt>Date.now())!;vi.setSystemTime(+p.adhanAt+300000);localStorage.setItem('rafeeq.config',JSON.stringify(c));root=createRoot(container);act(()=>root.render(<Companion/>));
 expect(container.querySelector('.strict-final-arrival')).not.toBeNull();expect(JSON.parse(localStorage.getItem('rafeeq.strictFinalSessions')!)[p.key].end).toBe(+p.availableAgainAt);
 click('.strict-final-arrival button');expect(container.querySelector('.prayer-entry-dialog')).not.toBeNull();click('.prayer-entry-actions button:nth-child(2)');expect(container.querySelector('.strict-final-arrival')).not.toBeNull();
 click('.strict-final-arrival button:last-child');expect(container.querySelector('[data-testid="final-record-count"]')!.textContent).toBe('5:00');advance(60000);
 act(()=>root.unmount());root=createRoot(container);act(()=>root.render(<Companion/>));expect(container.querySelector('.strict-final-arrival')).toBeNull();expect(container.querySelector('[data-testid="final-record-count"]')!.textContent).toBe('4:00');
});
it('leaves recording to the existing review list after a missed route without a duplicate prompt',()=>{
 act(()=>root.unmount());const c=structuredClone(defaultCompanionConfig),p=buildCompanionPlans(new Date(),c).find(p=>+p.adhanAt>Date.now())!;vi.setSystemTime(+p.availableAgainAt+60000);localStorage.setItem('rafeeq.config',JSON.stringify(c));root=createRoot(container);act(()=>root.render(<Companion/>));
 expect(container.querySelector('#strictFinalModal')).toBeNull();expect(document.documentElement.classList.contains('strict-final-active')).toBe(false);expect(container.querySelector('.strict-final-ended')).toBeNull();expect(container.querySelector('[data-prayer-key="'+p.key+'"]')).not.toBeNull();expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toEqual({});
});
it('omits the legacy placeholder and keeps sound and the unified library accessible',()=>{click('header button[title="الإعدادات"]');expect(container.querySelector('#settingsLegacy')).toBeNull();expect(container.querySelector('#settingsStrictMode #settingsMute')).not.toBeNull();expect(container.querySelector('#settingsStrictFinal #finalBackgroundChoice')).not.toBeNull();expect(container.querySelector('#settingsStrictMode #finalBackgroundChoice')).toBeNull()});

it('uses four openings for new users while preserving older saved limits and missing-field fallback',()=>{expect(finalSettings(defaultCompanionConfig).limit).toBe(4);expect(finalSettings({...defaultCompanionConfig,strictFinalDailyLimit:2}).limit).toBe(2);expect(finalSettings({...defaultCompanionConfig,strictFinalDailyLimit:0}).limit).toBe(0);expect(finalSettings({...defaultCompanionConfig,strictFinalDailyLimit:undefined}).limit).toBe(2)});
