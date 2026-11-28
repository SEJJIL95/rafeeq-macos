import {it,expect,vi} from 'vitest';
import {act} from 'react';import {createRoot} from 'react-dom/client';
import {Companion} from './Companion';
const {invoke}=vi.hoisted(()=>({invoke:vi.fn()}));
vi.mock('@tauri-apps/api/core',()=>({invoke}));
vi.mock('@tauri-apps/api/event',()=>({listen:vi.fn(async()=>()=>{})}));
vi.mock('./chime',()=>({playChime:()=>Promise.resolve(),playStrictChime:()=>Promise.resolve(),unlockAudio:()=>Promise.resolve()}));
it('reveals the rejected schedule command and clears the warning after retry without changing prayer data',async()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('__TAURI_INTERNALS__',{});vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-16T09:00:00Z'));localStorage.clear();invoke.mockImplementation((command:string)=>command==='sync_runtime_schedule_command'?Promise.reject('invalid payload: test diagnostic'):Promise.resolve());
 const container=document.createElement('div');document.body.append(container);const root=createRoot(container);
 try{
 await act(async()=>{root.render(<Companion/>);await vi.dynamicImportSettled()});await act(async()=>{await vi.advanceTimersByTimeAsync(3000);await vi.dynamicImportSettled()});
 expect(container.querySelector('.native-runtime-error')!.textContent).toContain('إرسال جدول التنبيهات');expect(container.querySelector('.native-runtime-error pre')!.textContent).toContain('invalid payload');expect(localStorage.getItem('rafeeq.lastRuntimeScheduleError')).toContain('invalid payload');
 invoke.mockResolvedValue(undefined);await act(async()=>{container.querySelector<HTMLButtonElement>('.native-runtime-error button')!.click();await vi.dynamicImportSettled()});expect(container.querySelector('.native-runtime-error')).toBeNull();expect(JSON.parse(localStorage.getItem('rafeeq.prayers')!)).toEqual({});
 }finally{await act(async()=>{root.unmount();await vi.dynamicImportSettled()});container.remove();localStorage.clear();vi.useRealTimers();vi.unstubAllGlobals()}
});
