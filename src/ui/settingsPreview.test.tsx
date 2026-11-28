import {it,expect,vi} from 'vitest';
import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {Companion} from './Companion';
vi.mock('./chime',()=>({playChime:()=>Promise.resolve(),unlockAudio:()=>Promise.resolve()}));
it('saves the clock preference and applies it to the day, timeline and settings preview',()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-14T09:00:00Z'));localStorage.clear();sessionStorage.clear();
 const container=document.createElement('div');document.body.append(container);const root=createRoot(container);
 const click=(selector:string)=>act(()=>container.querySelector<HTMLButtonElement>(selector)!.click());
 try{
  act(()=>root.render(<Companion/>));expect(container.querySelector('.timeline-adhan')!.textContent).toMatch(/صباحًا|مساءً/);
  click('header button[title="الإعدادات"]');const select=container.querySelector<HTMLSelectElement>('[data-field="timeFormat"]')!;
  expect(select.value).toBe('12h');act(()=>{select.value='24h';select.dispatchEvent(new Event('change',{bubbles:true}))});
  expect(container.querySelector('#settingsTimingSummary')!.textContent).not.toMatch(/صباحًا|مساءً/);click('#btn-save');expect(JSON.parse(localStorage.getItem('rafeeq.config')!).timeFormat).toBe('24h');
  click('header nav a');expect(container.querySelector('.timeline-adhan')!.textContent).toMatch(/^\d{2}:\d{2}$/);expect(container.querySelector('.stitch-timeline-scale')!.textContent).toContain('24:00');
  click('header button[title="الإعدادات"]');const next=container.querySelector<HTMLSelectElement>('[data-field="timeFormat"]')!;act(()=>{next.value='12h';next.dispatchEvent(new Event('change',{bubbles:true}))});click('#btn-save');click('header nav a');
  expect(container.querySelector('.timeline-adhan')!.textContent).toMatch(/صباحًا|مساءً/);expect(container.querySelector('#journeyCompact')!.textContent).toContain('مساءً');
 }finally{act(()=>root.unmount());container.remove();localStorage.clear();sessionStorage.clear();vi.useRealTimers();vi.unstubAllGlobals()}
});
it('returns from a settings preview with its draft intact and without a real response',()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-14T09:00:00Z'));localStorage.clear();
 const container=document.createElement('div');document.body.append(container);const root=createRoot(container);
 const click=(selector:string)=>act(()=>container.querySelector<HTMLButtonElement>(selector)!.click());
 try{
  act(()=>root.render(<Companion/>));click('header button[title="الإعدادات"]');
  const city=container.querySelector<HTMLInputElement>('[data-field="city"]')!;
  act(()=>{city.value='مدينة للمراجعة';city.dispatchEvent(new Event('input',{bubbles:true}))});
  click('#previewStrictFinal');expect(container.querySelector('#strictFinalModal')).not.toBeNull();
  click('.strict-final-preview button:last-child');
  expect(container.querySelector<HTMLInputElement>('[data-field="city"]')?.value).toBe('مدينة للمراجعة');
  expect(JSON.parse(localStorage.getItem('rafeeq.logs')||'[]')).toEqual([]);
  expect(JSON.parse(localStorage.getItem('rafeeq.responses')||'{}')).toEqual({});
 }finally{act(()=>root.unmount());container.remove();localStorage.clear();vi.useRealTimers();vi.unstubAllGlobals()}
});
it('preserves edits across navigation, saves only on request, and reloads the saved city data',()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-14T09:00:00Z'));localStorage.clear();sessionStorage.clear();
 const container=document.createElement('div');document.body.append(container);let root=createRoot(container);
 const click=(selector:string)=>act(()=>container.querySelector<HTMLButtonElement>(selector)!.click());
 try{
  act(()=>root.render(<Companion/>));click('header button[title="الإعدادات"]');
  const city=container.querySelector<HTMLSelectElement>('#settingsCity')!;act(()=>{city.value='1';city.dispatchEvent(new Event('change',{bubbles:true}))});
  expect(JSON.parse(localStorage.getItem('rafeeq.config')!).city).toBe('الإسماعيلية');
  click('header nav a');click('header button[title="الإعدادات"]');expect(container.querySelector<HTMLSelectElement>('#settingsCity')!.value).toBe('1');
  expect(container.querySelector<HTMLButtonElement>('#btn-save')!.disabled).toBe(false);click('#btn-save');
  const saved=JSON.parse(localStorage.getItem('rafeeq.config')!);expect(saved).toMatchObject({city:'القاهرة',latitude:30.063,longitude:31.250,timeZone:'Africa/Cairo'});expect(container.querySelector<HTMLButtonElement>('#btn-save')!.disabled).toBe(true);
  act(()=>root.unmount());root=createRoot(container);act(()=>root.render(<Companion/>));expect(container.querySelector('#headerLocation')!.textContent).toBe('القاهرة');
 }finally{act(()=>root.unmount());container.remove();localStorage.clear();sessionStorage.clear();vi.useRealTimers();vi.unstubAllGlobals()}
});
