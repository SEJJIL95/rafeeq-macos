import {it,expect,vi,beforeEach,afterEach} from 'vitest';
import {act} from 'react';import {createRoot,type Root} from 'react-dom/client';
import {useCoaching} from './useCoaching';
const {invoke}=vi.hoisted(()=>({invoke:vi.fn().mockResolvedValue(undefined)}));vi.mock('@tauri-apps/api/core',()=>({invoke}));
const t={start:1000,ready:901000,adhan:1201000,name:'الفجر'};
function Harness({now,active=true}:{now:number;active?:boolean}){useCoaching(t,now,active,'ring');return null}
let root:Root,container:HTMLDivElement;
async function render(now:number,active=true){await act(async()=>{root.render(<Harness now={now} active={active}/>);await vi.dynamicImportSettled()})}
beforeEach(()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('__TAURI_INTERNALS__',{invoke});localStorage.clear();invoke.mockClear();container=document.createElement('div');document.body.append(container);root=createRoot(container)});
afterEach(()=>{act(()=>root.unmount());container.remove();localStorage.clear();vi.unstubAllGlobals()});
it('shows one message per slot, follows the timer while visible and hides after expiry or cancellation',async()=>{await render(1000);const first=localStorage.getItem('rafeeq.coachingBubble');expect(JSON.parse(first!).text).toBeTruthy();await render(1250);expect(localStorage.getItem('rafeeq.coachingBubble')).toBe(first);expect(invoke.mock.calls.some(c=>c[0]==='set_coaching_bubble'&&c[1].visible)).toBe(true);await render(12000);expect(invoke.mock.calls.at(-1)?.[1].visible).toBe(false);await render(181000);expect(localStorage.getItem('rafeeq.coachingBubble')).not.toBe(first);await render(181250,false);expect(invoke.mock.calls.at(-1)?.[1].visible).toBe(false)});
it('does not show bubbles when disabled and stops at adhan',async()=>{localStorage.setItem('rafeeq.coachingPreferences',JSON.stringify({enabled:false}));await render(1000);expect(localStorage.getItem('rafeeq.coachingBubble')).toBeNull();localStorage.removeItem('rafeeq.coachingPreferences');await render(1250);await render(t.adhan,false);expect(invoke.mock.calls.at(-1)?.[1].visible).toBe(false)});

it('keeps the exact two-minute warning in its time slot and uses another message when opened late',async()=>{
 await render(t.ready-120000);expect(JSON.parse(localStorage.getItem('rafeeq.coachingBubble')!).text).toBe('باقي دقيقتين… احفظ اللي في إيدك.');
 act(()=>root.unmount());root=createRoot(container);localStorage.removeItem('rafeeq.coachingBubble');
 await render(t.ready-60000);expect(JSON.parse(localStorage.getItem('rafeeq.coachingBubble')!).text).not.toBe('باقي دقيقتين… احفظ اللي في إيدك.');
});
it('replaces a malformed saved bubble when the reminder starts',async()=>{
 localStorage.setItem('rafeeq.coachingBubble','{');
 await render(t.start);
 expect(JSON.parse(localStorage.getItem('rafeeq.coachingBubble')!).text).toBeTruthy();
 expect(invoke).toHaveBeenCalledWith('set_coaching_bubble',expect.objectContaining({variant:'ring',visible:true}));
});
