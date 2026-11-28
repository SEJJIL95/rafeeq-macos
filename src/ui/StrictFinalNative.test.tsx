import {it,expect,vi} from 'vitest';
import {act} from 'react';import {createRoot} from 'react-dom/client';
import {StrictFinalController} from './StrictFinalController';
import {buildCompanionPlans,defaultCompanionConfig} from '../core/companionModel';
const {invoke,handlers}=vi.hoisted(()=>({invoke:vi.fn().mockResolvedValue(undefined),handlers:new Map<string,Function>()}));
vi.mock('@tauri-apps/api/core',()=>({invoke}));
vi.mock('@tauri-apps/api/event',()=>({listen:vi.fn(async(name:string,handler:Function)=>{handlers.set(name,handler);return()=>handlers.delete(name)})}));
it('uses a separate native pause surface and persists an early native return without extending the route',async()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('__TAURI_INTERNALS__',{});vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-16T09:00:00Z'));localStorage.clear();handlers.clear();invoke.mockClear();
 const config={...structuredClone(defaultCompanionConfig),strictMode:true,strictFinalExperimental:true};const plan=buildCompanionPlans(new Date(),config).find(p=>+p.adhanAt>Date.now())!;vi.setSystemTime(+plan.adhanAt);const plans=buildCompanionPlans(new Date(),config),container=document.createElement('div');document.body.append(container);const root=createRoot(container);const click=(s:string)=>act(()=>container.querySelector<HTMLButtonElement>(s)!.click());
 try{
  await act(async()=>{root.render(<StrictFinalController config={config} plans={plans} records={{}} recording={false} suspended={false} onRecord={()=>{}} onBlocking={()=>{}} onPreview={()=>{}} onMessage={()=>{}}/>);await vi.dynamicImportSettled()});
  click('.strict-final-open');click('.strict-final-challenge [type="submit"]');await act(async()=>{await vi.dynamicImportSettled()});expect(container.querySelector('.strict-final-pause')).toBeNull();expect(invoke).toHaveBeenCalledWith('sync_final_focus',{endMs:+plan.availableAgainAt,pauseUntilMs:+plan.adhanAt+120000});
  act(()=>vi.advanceTimersByTime(30000));await act(async()=>{handlers.get('final-pause-returned')!({payload:{atMs:Date.now()}});await vi.dynamicImportSettled()});
  expect(container.querySelector('[data-testid="final-record-count"]')!.textContent).toBe('5:00');expect(invoke).toHaveBeenLastCalledWith('sync_final_focus',{endMs:+plan.availableAgainAt,pauseUntilMs:0});const saved=JSON.parse(localStorage.getItem('rafeeq.strictFinalSessions')!)[plan.key];expect(saved.shownAt).toBe(Date.now());expect(saved.end).toBe(+plan.availableAgainAt);expect(JSON.parse(localStorage.getItem('rafeeq.strictFinalUsage')!)).toHaveLength(1);
 }finally{await act(async()=>{root.unmount();await vi.dynamicImportSettled()});container.remove();localStorage.clear();vi.useRealTimers();vi.unstubAllGlobals()}
});
it('retries a failed native sync without reporting exhausted quota and recovers on explicit retry',async()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('__TAURI_INTERNALS__',{});vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-16T09:00:00Z'));localStorage.clear();handlers.clear();invoke.mockReset();invoke.mockRejectedValue('startup unavailable');
 const config=structuredClone(defaultCompanionConfig),plan=buildCompanionPlans(new Date(),config).find(p=>+p.adhanAt>Date.now())!;vi.setSystemTime(+plan.adhanAt);const container=document.createElement('div');document.body.append(container);const root=createRoot(container);
 try{
 await act(async()=>{root.render(<StrictFinalController config={config} plans={buildCompanionPlans(new Date(),config)} records={{}} recording={false} suspended={false} onRecord={()=>{}} onBlocking={()=>{}} onPreview={()=>{}} onMessage={()=>{}}/>);await vi.dynamicImportSettled()});
 await act(async()=>{await vi.advanceTimersByTimeAsync(2500);await vi.dynamicImportSettled()});
 expect(container.querySelector('.strict-final-error')!.textContent).toContain('ويندوز');expect(container.textContent).not.toContain('استُخدمت فرص اليوم');expect(container.querySelector('.strict-final-remaining')!.textContent).toContain('غير متاح');expect(JSON.parse(localStorage.getItem('rafeeq.strictFinalUsage')!)).toEqual([]);
 invoke.mockResolvedValue(undefined);await act(async()=>{container.querySelector<HTMLButtonElement>('.strict-final-error button')!.click();await vi.dynamicImportSettled()});expect(container.querySelector('.strict-final-error')).toBeNull();expect(container.querySelector<HTMLButtonElement>('.strict-final-open')!.disabled).toBe(false);
 }finally{await act(async()=>{root.unmount();await vi.dynamicImportSettled()});container.remove();localStorage.clear();vi.useRealTimers();vi.unstubAllGlobals();invoke.mockResolvedValue(undefined)}
});
