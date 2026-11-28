import {allowedTrackingStart} from './TrackingStartDialog';
import {defaultCompanionConfig} from '../core/companionModel';
import {afterEach,beforeEach,it,expect,vi} from 'vitest';
import {act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {Companion} from './Companion';
vi.mock('./chime',()=>({playChime:()=>Promise.resolve(),unlockAudio:()=>Promise.resolve()}));
let container:HTMLDivElement,root:Root;
const click=(selector:string)=>act(()=>container.querySelector<HTMLButtonElement>(selector)!.click());
const choosePlace=(value:string)=>act(()=>{const el=container.querySelector<HTMLSelectElement>('[aria-label="مكان الصلاة"]')!;el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}))});
const recordCell=(key:string,place='mosque')=>{click(`[data-record-key="${key}"]`);if(container.querySelector('#prayer-review-title'))click('[aria-labelledby="prayer-review-title"] button:first-of-type');choosePlace(place);const timing=container.querySelector<HTMLSelectElement>('[aria-label="أداء الصلاة"]');const existing=JSON.parse(localStorage.getItem('rafeeq.prayers')||'{}')[key];if(timing&&!existing)act(()=>{timing.value='on-time';timing.dispatchEvent(new Event('change',{bubbles:true}))});click('.prayer-entry-actions .prayer-primary')};
beforeEach(()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-14T09:00:00Z'));localStorage.clear();localStorage.setItem('rafeeq.config',JSON.stringify({...defaultCompanionConfig,mosques:defaultCompanionConfig.mosques.map(m=>({...m,prepare:5,travel:8,returnMinutes:8})),notificationStyle:'legacy'}));sessionStorage.clear();container=document.createElement('div');document.body.append(container);root=createRoot(container);act(()=>root.render(<Companion/>))});
afterEach(()=>{act(()=>root.unmount());container.remove();localStorage.clear();sessionStorage.clear();vi.useRealTimers();vi.unstubAllGlobals()});
it('keeps the old modal dormant and isolates current final-screen preview confirmations',()=>{click('header button[title="الإعدادات"]');click('#previewStrictFinal');expect(container.querySelector('#strictFinalModal')).not.toBeNull();act(()=>vi.advanceTimersByTime(301000));click('.strict-final-record');click('.prayer-entry-actions .prayer-primary');expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toEqual({});expect(container.querySelector('#prepModal:not(.hidden-state)')).toBeNull();expect(JSON.parse(localStorage.getItem('rafeeq.responses')!)).toEqual({})});
it('opens a form for new and existing cells, saves consciously and deletes only from the form',()=>{
 click('header nav a:nth-child(2)');expect(container.querySelector('.history-toolbar')).toBeNull();click('[data-record-key="2026-10-14:fajr"]');expect(container.querySelector('[role="dialog"]')).not.toBeNull();expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toEqual({});choosePlace('home');click('.prayer-entry-actions .prayer-primary');
 act(()=>root.unmount());root=createRoot(container);act(()=>root.render(<Companion/>));click('header nav a:nth-child(2)');click('[data-record-key="2026-10-14:fajr"]');expect(container.querySelector<HTMLSelectElement>('[aria-label="مكان الصلاة"]')!.value).toBe('home');choosePlace('mosque');click('.prayer-entry-actions button:nth-child(2)');expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)['2026-10-14:fajr'].place).toBe('home');
 recordCell('2026-10-14:fajr');expect(container.querySelector('#historyMosque')!.textContent).toBe('1');click('[data-record-key="2026-10-14:fajr"]');click('.prayer-entry-actions button:last-child');expect(container.querySelector('#historyCount')!.textContent).toBe('0');expect(JSON.parse(localStorage.getItem('rafeeq.missedPrayers')!)).toEqual({});
});
it('keeps calendar guards and never moves tracking start when saving an old prayer',()=>{
 click('header nav a:nth-child(2)');expect(container.querySelector<HTMLButtonElement>('[data-record-key="2026-10-16:fajr"]')!.disabled).toBe(true);const start=localStorage.getItem('rafeeq.trackingStart');click('[data-record-key="2026-10-10:fajr"]');click('[aria-labelledby="prayer-review-title"] button:last-child');expect(localStorage.getItem('rafeeq.trackingStart')).toBe(start);recordCell('2026-10-10:fajr');expect(localStorage.getItem('rafeeq.trackingStart')).toBe(start);
});
it('keeps first-row and takbir optional and persists explicit choices',()=>{
 click('header nav a:nth-child(2)');expect(container.querySelector('#historyFirstRow')!.textContent).toBe('—');
 click('[data-record-key="2026-10-14:fajr"]');click('.prayer-extra-details label:nth-of-type(1) input');click('.prayer-extra-details label:nth-of-type(1) input');click('.prayer-extra-details label:nth-of-type(2) input');click('.prayer-extra-details label:nth-of-type(3) input');click('.prayer-extra-details label:nth-of-type(4) input');click('.prayer-entry-actions .prayer-primary');
 const record=JSON.parse(localStorage.getItem('rafeeq.prayers')!)['2026-10-14:fajr'];expect(record).toMatchObject({firstRow:true,caughtTakbir:false,adhkar:true,sunnah:true});expect(container.querySelector('#historyFirstRow')!.textContent).toBe('100%');
 click('[data-record-key="2026-10-14:fajr"]');expect(container.querySelectorAll('.prayer-extra-details input:checked')).toHaveLength(3);click('.prayer-entry-actions button:nth-child(2)');

});
it('retains total scope and estimate assumptions across reload without coupling totals to selected week',()=>{
 click('header nav a:nth-child(2)');click('#historyTrackingEdit');const start=container.querySelector<HTMLSelectElement>('[aria-label="تاريخ بداية المتابعة"]')!;act(()=>{start.value='2026-10-13';start.dispatchEvent(new Event('change',{bubbles:true}))});click('[aria-labelledby="tracking-start-title"] .prayer-primary');recordCell('2026-10-14:fajr');const total=container.querySelector('#historyAllTotal')!.textContent;
 click('[aria-label="الأسبوع السابق"]');expect(container.querySelector('#historyCount')!.textContent).toBe('0');expect(container.querySelector('#historyAllTotal')!.textContent).toBe(total);
 const rate=container.querySelector<HTMLInputElement>('#historyMosqueDistance')!;act(()=>{rate.value='500';rate.dispatchEvent(new Event('input',{bubbles:true}))});expect(JSON.parse(localStorage.getItem('rafeeq.routeDistance.v1')!).distanceMeters).toBe(500);
 const unit=container.querySelector<HTMLSelectElement>('#historyDistanceUnit')!;act(()=>{unit.value='1000';unit.dispatchEvent(new Event('change',{bubbles:true}))});expect(rate.value).toBe('0.5');act(()=>{rate.value='-1';rate.dispatchEvent(new Event('input',{bubbles:true}))});expect(JSON.parse(localStorage.getItem('rafeeq.routeDistance.v1')!).distanceMeters).toBe(500);
 act(()=>root.unmount());root=createRoot(container);act(()=>root.render(<Companion/>));click('header nav a:nth-child(2)');expect(container.querySelector('#historyTrackingStart')!.textContent).toContain('١٣ أكتوبر ٢٠٢٦');expect(container.querySelector('#historyAllTotal')!.textContent).toBe(total);expect(container.querySelector('#historyEstimatedSteps')!.textContent).toBe('1,429');
});
it('keeps home behind change-plan and never considers that choice confirmation',()=>{
 click('.demo-start');click('#runtimeStatus button:nth-of-type(4)');expect(container.querySelector<HTMLElement>('#planOptions')!.hidden).toBe(true);
 click('[data-onclick*="handleModalAction"][data-onclick*="عذر"]');expect(container.querySelector<HTMLElement>('#planOptions')!.hidden).toBe(false);click('#planOptions button');
 expect(container.querySelector('#prepModal')!.classList.contains('hidden-state')).toBe(true);expect(container.querySelector('#awayState')!.textContent).toContain('في البيت');expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toEqual({});
});
it('keeps not-yet unclassified in the unified review without restarting intervention',()=>{
 click('.demo-start');click('[data-onclick*="handleToastAction"][data-onclick*="إنهاء"]');act(()=>vi.advanceTimersByTime(31*60000));click('#prayerReturnPrompt button:nth-of-type(2)');
 expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toEqual({});expect(JSON.parse(localStorage.getItem('rafeeq.missedPrayers')!)).toEqual({});expect(container.querySelector('#prayerReview')!.textContent).toContain('غير مسجلة');act(()=>vi.advanceTimersByTime(301000));expect(container.querySelector('#prepModal')!.classList.contains('hidden-state')).toBe(true);
});
it('preserves saved legacy responses without reviving the legacy reminder',()=>{act(()=>root.unmount());const old={'2026-10-14:maghrib':{kind:'snoozed',count:1,updatedAt:Date.now(),until:Date.now()+120000}};localStorage.setItem('rafeeq.responses',JSON.stringify(old));root=createRoot(container);act(()=>root.render(<Companion/>));act(()=>vi.advanceTimersByTime(121000));expect(container.querySelector('#sideReminderWidget')!.classList.contains('hidden-toast')).toBe(true);expect(JSON.parse(localStorage.getItem('rafeeq.responses')!)).toEqual(old);expect(container.querySelector('#prepModal')!.classList.contains('hidden-state')).toBe(true)});

it('separates completed weekly days from streak and toggles awards',()=>{
 act(()=>root.unmount());localStorage.setItem('rafeeq.trackingStart',JSON.stringify('2026-10-10'));root=createRoot(container);act(()=>root.render(<Companion/>));
 click('header nav a:nth-child(2)');
 for(const date of ['2026-10-10','2026-10-11','2026-10-12'])for(const prayer of ['fajr','dhuhr','asr','maghrib','isha'])recordCell(`${date}:${prayer}`);
 expect(container.querySelector('#historyStreak')!.textContent).toBe('3');expect(container.querySelector('#historyCurrentStreak')!.textContent).toContain('0 يوم');expect(container.querySelectorAll('.history-award.gold')).toHaveLength(3);expect(container.querySelector('.history-celebrate')).not.toBeNull();expect(container.querySelector('.history-celebration.gold')).not.toBeNull();act(()=>vi.advanceTimersByTime(5200));expect(container.querySelector('.history-celebration')).toBeNull();expect(container.querySelector('[data-record-key="2026-10-10:fajr"]')!.children).toHaveLength(1);
 recordCell('2026-10-10:fajr','home');expect(container.querySelector('[data-award-date="2026-10-10"]')!.classList.contains('silver')).toBe(true);
 click('[data-record-key="2026-10-10:fajr"]');click('.prayer-entry-actions button:last-child');expect(container.querySelector('[data-award-date="2026-10-10"]')).toBeNull();expect(container.querySelector('#historyStreak')!.textContent).toBe('2');recordCell('2026-10-10:fajr');expect(container.querySelector('#historyStreak')!.textContent).toBe('3');
 for(const prayer of ['fajr','dhuhr','asr','maghrib','isha'])recordCell(`2026-10-13:${prayer}`);expect(container.querySelector('#historyCurrentStreak')!.textContent).toContain('4 يوم');expect(container.querySelector('#historyStreak')!.textContent).toBe('4');
});

it('persists the current unified background without changing dormant legacy settings',()=>{const legacy=localStorage.getItem('rafeeq.notificationBackgrounds');click('header button[title="الإعدادات"]');click('#settings-tab-2');const choice=container.querySelector<HTMLSelectElement>('#finalBackgroundChoice')!;act(()=>{choice.value='cream';choice.dispatchEvent(new Event('change',{bubbles:true}))});expect(JSON.parse(localStorage.getItem('rafeeq.finalBackgroundLibrary')!).choice).toBe('cream');act(()=>root.unmount());root=createRoot(container);act(()=>root.render(<Companion/>));click('header button[title="الإعدادات"]');expect(container.querySelector<HTMLSelectElement>('#finalBackgroundChoice')!.value).toBe('cream');click('#previewStrictFinal');expect(container.querySelector<HTMLElement>('#strictFinalCard')!.dataset.background).toBe('cream');expect(localStorage.getItem('rafeeq.notificationBackgrounds')).toBe(legacy)});

it('classifies a past unknown prayer only by choice and records makeup separately',()=>{
 click('header nav a:nth-child(2)');click('[data-record-key="2026-10-13:fajr"]');expect(container.querySelector('#prayer-review-title')).not.toBeNull();click('[aria-labelledby="prayer-review-title"] button:nth-of-type(2)');expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toEqual({});expect(JSON.parse(localStorage.getItem('rafeeq.missedPrayers')!)['2026-10-13:fajr']).toBeTruthy();
 act(()=>root.unmount());root=createRoot(container);act(()=>root.render(<Companion/>));click('header nav a:nth-child(2)');click('#prayerReview .prayer-review-row button');expect(container.querySelector<HTMLSelectElement>('[aria-label="أداء الصلاة"]')!.value).toBe('makeup');click('.prayer-entry-actions .prayer-primary');expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)['2026-10-13:fajr'].timing).toBe('makeup');expect(container.querySelector('.history-cell.makeup')).not.toBeNull();
});
it('can consciously record a past unknown prayer on time despite logging later',()=>{
 click('header nav a:nth-child(2)');click('[data-record-key="2026-10-13:fajr"]');click('[aria-labelledby="prayer-review-title"] button:first-of-type');expect(container.querySelector<HTMLSelectElement>('[aria-label="أداء الصلاة"]')!.value).toBe('on-time');click('.prayer-entry-actions .prayer-primary');expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)['2026-10-13:fajr'].timing).toBe('on-time');
});
it('does not celebrate an on-time day when changing the place of a makeup record',()=>{
 const records=Object.fromEntries(['fajr','dhuhr','asr','maghrib','isha'].map(prayer=>{const key=`2026-10-13:${prayer}`;return [key,{key,dateKey:'2026-10-13',prayer,place:'home',recordedAt:1,...(prayer==='fajr'?{timing:'makeup'}:{})}]}));
 act(()=>root.unmount());localStorage.setItem('rafeeq.prayers',JSON.stringify(records));root=createRoot(container);act(()=>root.render(<Companion/>));click('header nav a:nth-child(2)');recordCell('2026-10-13:fajr');
 expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)['2026-10-13:fajr'].timing).toBe('makeup');expect(container.querySelector('.history-celebration')).toBeNull();expect(container.querySelector('#historyGoldAwards')!.textContent).toBe('0');expect(container.querySelector('#historySilverAwards')!.textContent).toBe('0');
});

it('saves independent optional details from the main dialog and restores them without changing medals',()=>{
 click('#prayerReturnPrompt button:first-of-type');
 const labels=Array.from(container.querySelectorAll('.prayer-extra-details label span')).map(n=>n.textContent);expect(labels).toEqual(['تكبيرة الإحرام','الصف الأول','أذكار بعد الصلاة','السنة']);
 act(()=>container.querySelectorAll<HTMLInputElement>('.prayer-extra-details input').forEach(input=>input.click()));click('.prayer-entry-actions .prayer-primary');
 const record=JSON.parse(localStorage.getItem('rafeeq.prayers')!)['2026-10-14:fajr'];expect(record).toMatchObject({caughtTakbir:true,firstRow:true,adhkar:true,sunnah:true});
 act(()=>root.unmount());root=createRoot(container);act(()=>root.render(<Companion/>));click('header nav a:nth-child(2)');
 for(const key of ['caughtTakbir','firstRow','adhkar','sunnah'])expect(container.querySelector(`[data-detail="${key}"]`)!.textContent).toContain('1 من 1');
 expect(container.querySelector('#historyGoldAwards')!.textContent).toBe('0');expect(container.querySelector('#historySilverAwards')!.textContent).toBe('0');
});
it('keeps optional details unknown when checkboxes are untouched',()=>{
 click('#prayerReturnPrompt button:first-of-type');click('.prayer-entry-actions .prayer-primary');const record=JSON.parse(localStorage.getItem('rafeeq.prayers')!)['2026-10-14:fajr'];for(const key of ['caughtTakbir','firstRow','adhkar','sunnah'])expect(record[key]).toBeUndefined();
});

it('deleting an explicit missed record before tracking start retains its manual review',()=>{
 click('header nav a:nth-child(2)');click('[data-record-key="2026-10-13:fajr"]');click('[aria-labelledby="prayer-review-title"] button:nth-of-type(2)');click('#prayerReview .prayer-review-row button');click('.prayer-entry-actions .prayer-primary');click('[data-record-key="2026-10-13:fajr"]');click('.prayer-entry-actions button:last-child');expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)['2026-10-13:fajr']).toBeUndefined();expect(JSON.parse(localStorage.getItem('rafeeq.missedPrayers')!)['2026-10-13:fajr']).toBeUndefined();
});
it('moves unregistered tracked prayers to makeup at local midnight and permits an on-time correction before Fajr',()=>{
 act(()=>root.unmount());vi.setSystemTime(new Date('2026-10-14T20:59:58Z'));root=createRoot(container);act(()=>root.render(<Companion/>));expect(container.querySelector('#prayerReturnPrompt')!.textContent).toContain('العشاء');act(()=>vi.advanceTimersByTime(4000));expect(container.querySelector<HTMLElement>('#prayerReview')!.hidden).toBe(true);
 click('header nav a:nth-child(2)');expect(container.querySelectorAll('#prayerReview .prayer-review-row')).toHaveLength(5);click('[data-record-key="2026-10-14:isha"]');const timing=container.querySelector<HTMLSelectElement>('[aria-label="أداء الصلاة"]')!;expect(timing.value).toBe('makeup');click('.prayer-entry-actions button:nth-child(2)');expect(container.querySelectorAll('#prayerReview .prayer-review-row')).toHaveLength(5);
 click('[data-record-key="2026-10-14:isha"]');const correction=container.querySelector<HTMLSelectElement>('[aria-label="أداء الصلاة"]')!;act(()=>{correction.value='on-time';correction.dispatchEvent(new Event('change',{bubbles:true}))});click('.prayer-entry-actions .prayer-primary');expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)['2026-10-14:isha'].timing).toBe('on-time');expect(container.querySelectorAll('#prayerReview .prayer-review-row')).toHaveLength(4);
 act(()=>root.unmount());root=createRoot(container);act(()=>root.render(<Companion/>));click('header nav a:nth-child(2)');expect(container.querySelectorAll('#prayerReview .prayer-review-row')).toHaveLength(4);
});

it('defers the top prayer into a collapsed review, persists that choice and clears both only after save',()=>{
 expect(container.querySelector<HTMLElement>('#prayerReturnPrompt')!.hidden).toBe(false);click('#prayerReturnPrompt button:nth-of-type(2)');expect(container.querySelector<HTMLElement>('#prayerReturnPrompt')!.hidden).toBe(true);expect(container.querySelector<HTMLDetailsElement>('#unregisteredFold')!.open).toBe(false);expect(container.querySelector('#unregisteredFold summary')!.textContent).toContain('١');
 act(()=>root.unmount());root=createRoot(container);act(()=>root.render(<Companion/>));expect(container.querySelector<HTMLElement>('#prayerReturnPrompt')!.hidden).toBe(true);expect(container.querySelector<HTMLDetailsElement>('#unregisteredFold')!.open).toBe(false);click('#unregisteredFold summary');click('#unregisteredFold .prayer-review-row button');click('.prayer-entry-actions button:nth-child(2)');expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toEqual({});expect(container.querySelector<HTMLElement>('#prayerReturnPrompt')!.hidden).toBe(true);click('#unregisteredFold .prayer-review-row button');click('.prayer-entry-actions .prayer-primary');expect(container.querySelector<HTMLElement>('#prayerReview')!.hidden).toBe(true);expect(container.querySelector<HTMLElement>('#prayerReturnPrompt')!.hidden).toBe(true);expect(JSON.parse(localStorage.getItem('rafeeq.missedPrayers')!)).toEqual({});
});

it.each(['mosque','home'])('celebrates the fifth saved prayer from home with %s and does not replay on navigation or reload',place=>{
 act(()=>root.unmount());vi.setSystemTime(new Date('2026-10-14T20:00:00Z'));
 const records=Object.fromEntries(['fajr','dhuhr','asr','maghrib'].map(prayer=>{const key='2026-10-14:'+prayer;return [key,{key,dateKey:'2026-10-14',prayer,place:'mosque',recordedAt:Date.now()}]}));
 localStorage.setItem('rafeeq.prayers',JSON.stringify(records));root=createRoot(container);act(()=>root.render(<Companion/>));expect(container.querySelector('.history-celebration')).toBeNull();
 click('#prayerReturnPrompt button:first-of-type');click('.prayer-entry-actions button:nth-child(2)');expect(container.querySelector('.history-celebration')).toBeNull();
 click('#prayerReturnPrompt button:first-of-type');choosePlace(place);click('.prayer-entry-actions .prayer-primary');
 expect(container.querySelectorAll('.history-celebration')).toHaveLength(1);expect(container.querySelector('.history-celebration.'+(place==='mosque'?'gold':'silver'))).not.toBeNull();
 click('header nav a:nth-child(2)');expect(container.querySelectorAll('.history-celebration')).toHaveLength(1);act(()=>vi.advanceTimersByTime(5200));expect(container.querySelector('.history-celebration')).toBeNull();
 click('header nav a');click('header nav a:nth-child(2)');expect(container.querySelector('.history-celebration')).toBeNull();
 act(()=>root.unmount());root=createRoot(container);act(()=>root.render(<Companion/>));expect(container.querySelector('.history-celebration')).toBeNull();
});

it('defaults tracking to first use, offers only yesterday or today, cancels safely and preserves an older saved start',()=>{
 expect(JSON.parse(localStorage.getItem('rafeeq.trackingStart')!)).toBe('2026-10-14');click('header nav a:nth-child(2)');expect(container.querySelector('#historyTrackingStart')!.textContent).toContain('الأربعاء');expect(container.querySelector('#historyTrackingStart')!.textContent).toContain('١٤ أكتوبر ٢٠٢٦');click('#historyTrackingEdit');
 expect(Array.from(container.querySelectorAll<HTMLSelectElement>('[aria-label="تاريخ بداية المتابعة"] option')).map(o=>o.value)).toEqual(['2026-10-14','2026-10-13']);click('[aria-labelledby="tracking-start-title"] button:last-child');expect(JSON.parse(localStorage.getItem('rafeeq.trackingStart')!)).toBe('2026-10-14');
 expect(allowedTrackingStart('2026-10-12','2026-10-14','2026-10-14')).toBe(false);expect(allowedTrackingStart('2026-10-15','2026-10-14','2026-10-14')).toBe(false);
 act(()=>root.unmount());localStorage.setItem('rafeeq.trackingStart',JSON.stringify('2026-10-01'));root=createRoot(container);act(()=>root.render(<Companion/>));click('header nav a:nth-child(2)');click('#historyTrackingEdit');expect(container.querySelector<HTMLSelectElement>('[aria-label="تاريخ بداية المتابعة"]')!.value).toBe('2026-10-01');expect(allowedTrackingStart('2026-10-01','2026-10-01','2026-10-14')).toBe(true);expect(allowedTrackingStart('2026-09-30','2026-10-01','2026-10-14')).toBe(false);click('[aria-labelledby="tracking-start-title"] .prayer-primary');expect(JSON.parse(localStorage.getItem('rafeeq.trackingStart')!)).toBe('2026-10-01');
});

it('imports a combined backup through Data and preserves an existing prayer on conflict',async()=>{
 click('header nav a:nth-child(2)');
 recordCell('2026-10-14:fajr','home');
 click('header button[title="الإعدادات"]');
 const upload=container.querySelector<HTMLInputElement>('[data-card="3"] input[type="file"]')!;
 const records=Object.fromEntries(['2026-10-13','2026-10-14'].map(dateKey=>{
  const key=dateKey+':fajr';
  return [key,{key,dateKey,prayer:'fajr',place:'mosque',recordedAt:1}];
 }));
 const payload=JSON.stringify({format:'rafeeq-backup',version:1,settings:{...defaultCompanionConfig,lead:22},history:{records,trackingStart:'2026-10-13'}});
 Object.defineProperty(upload,'files',{value:[{size:payload.length,text:async()=>payload}]});
 await act(async()=>upload.dispatchEvent(new Event('change')));
 expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toMatchObject({'2026-10-13:fajr':{place:'mosque'},'2026-10-14:fajr':{place:'home'}});
 expect(JSON.parse(localStorage.getItem('rafeeq.trackingStart')!)).toBe('2026-10-13');
 expect(JSON.parse(localStorage.getItem('rafeeq.config')!).lead).not.toBe(22);
 expect(container.textContent).toContain('تم تحميل الإعدادات للمراجعة');
});

it('previews a custom calendar duration and keeps the appearance preference',()=>{
 click('header button[title="الإعدادات"]');
 click('#settings-tab-3');
 const theme=container.querySelector<HTMLSelectElement>('[aria-label="مظهر رفيق"]')!;
 try{
  act(()=>{theme.value='dark';theme.dispatchEvent(new Event('change'));});
  expect(document.documentElement.dataset.rafeeqTheme).toBe('dark');
  expect(localStorage.getItem('rafeeq.theme')).toBe('dark');
  click('#settings-tab-4');
  const mode=container.querySelector<HTMLSelectElement>('#calendarWindow')!;
  act(()=>{mode.value='custom';mode.dispatchEvent(new Event('change'));});
  expect(container.querySelector<HTMLElement>('#calendarWindowFields')!.hidden).toBe(false);
  expect(container.querySelector('#calendarPreview')!.textContent).toContain('أول حجز لكل صلاة');
 }finally{document.documentElement.removeAttribute('data-rafeeq-theme');}
});
