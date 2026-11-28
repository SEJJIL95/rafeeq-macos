import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {RingCheckpoint} from './RingCheckpoint';
const {setSize}=vi.hoisted(()=>({setSize:vi.fn().mockResolvedValue(undefined)}));
vi.mock('@tauri-apps/api/window',()=>({getCurrentWindow:()=>({scaleFactor:vi.fn().mockResolvedValue(1),innerSize:vi.fn().mockResolvedValue({width:530,height:280}),setSize})}));
const {invoke}=vi.hoisted(()=>({invoke:vi.fn().mockResolvedValue(undefined)}));
vi.mock('@tauri-apps/api/core',()=>({invoke}));
vi.mock('@tauri-apps/api/event',()=>({emit:vi.fn().mockResolvedValue(undefined)}));
let root:Root,container:HTMLDivElement;
beforeEach(()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-15T12:00:00Z'));localStorage.clear();invoke.mockClear();localStorage.setItem('rafeeq.strictPreview',JSON.stringify({start:Date.now()-81000,ready:Date.now()-1000,adhan:Date.now()+39000,name:'تجربة',variant:'ring',demo:true}));container=document.createElement('div');document.body.append(container);root=createRoot(container);act(()=>root.render(<RingCheckpoint/>))});
afterEach(()=>{act(()=>root.unmount());container.remove();localStorage.clear();vi.useRealTimers();vi.unstubAllGlobals()});
const press=(type:string)=>act(()=>container.querySelector('.conscious-hold')!.dispatchEvent(new KeyboardEvent(type,{key:' ',bubbles:true,cancelable:true})));
it('cancels an early release, then acknowledges only after a complete hold without recording prayer',async()=>{press('keydown');act(()=>vi.advanceTimersByTime(2000));press('keyup');act(()=>vi.advanceTimersByTime(6000));expect(localStorage.getItem('rafeeq.ringAcknowledgement')).toBeNull();press('keydown');await act(async()=>{vi.advanceTimersByTime(5100)});expect(JSON.parse(localStorage.getItem('rafeeq.ringAcknowledgement')!).kind).toBe('going');expect(container.querySelector('.conscious-hold')!.textContent).toContain('أنا قايم أهو، بسم الله');expect(JSON.parse(localStorage.getItem('rafeeq.coachingBubble')!).text).toBe('الحمد لله، ربنا يعينك.');expect(invoke).toHaveBeenCalledWith('set_ring_checkpoint',{visible:false});expect(localStorage.getItem('rafeeq.prayers')).toBeNull()});
it('keeps only the full hold and emergency exit, with the enlarged label',()=>{expect(container.querySelector('.already-up')).toBeNull();expect(container.querySelector('.hold-label')!.textContent).toBe('أنا قايم أهو، بسم الله');expect(container.querySelector('.hold-fill')).not.toBeNull()});
it('resets the hold when focus leaves the window',()=>{press('keydown');act(()=>vi.advanceTimersByTime(3000));act(()=>window.dispatchEvent(new Event('blur')));act(()=>vi.advanceTimersByTime(4000));expect(localStorage.getItem('rafeeq.ringAcknowledgement')).toBeNull()});

it('defers once, charges only preview quota, and never records prayer',async()=>{
 await act(async()=>container.querySelector<HTMLButtonElement>('footer button')!.click());await act(async()=>container.querySelector<HTMLButtonElement>('.emergency-confirm')!.click());
 expect(JSON.parse(localStorage.getItem('rafeeq.ringAcknowledgement')!).kind).toBe('emergency');expect(JSON.parse(localStorage.getItem('rafeeq.checkpointPreviewUsage')!)).toHaveLength(1);expect(localStorage.getItem('rafeeq.strictFinalUsage')).toBeNull();expect(localStorage.getItem('rafeeq.prayers')).toBeNull();expect(invoke).toHaveBeenCalledWith('set_ring_checkpoint',{visible:false});
});

it('shows the actual native hide failure and stores its diagnostic stage',async()=>{
 invoke.mockRejectedValueOnce('native test failure');await act(async()=>container.querySelector<HTMLButtonElement>('footer button')!.click());await act(async()=>container.querySelector<HTMLButtonElement>('.emergency-confirm')!.click());expect(container.querySelector('[role=status]')!.textContent).toContain('ويندوز');expect(JSON.parse(localStorage.getItem('rafeeq.lastCheckpointError')!)).toMatchObject({stage:'native',detail:'native test failure',preview:true});
});
it('can exit a later preview after previous preview opportunities were used',async()=>{
 localStorage.setItem('rafeeq.checkpointPreviewUsage',JSON.stringify([{at:Date.now(),key:'checkpoint:old1'},{at:Date.now(),key:'checkpoint:old2'}]));await act(async()=>container.querySelector<HTMLButtonElement>('footer button')!.click());await act(async()=>container.querySelector<HTMLButtonElement>('.emergency-confirm')!.click());expect(container.querySelector('[role=status]')).toBeNull();expect(invoke).toHaveBeenCalledWith('set_ring_checkpoint',{visible:false});expect(localStorage.getItem('rafeeq.strictFinalUsage')).toBeNull();
});

it('fits a shorter window to content and expands only for extra confirmation content',async()=>{
 act(()=>root.unmount());vi.stubGlobal('__TAURI_INTERNALS__',{});let measured=180;let resized:()=>void=()=>{};
 vi.stubGlobal('ResizeObserver',class{constructor(callback:()=>void){resized=callback}observe(){}disconnect(){}});
 const rect=vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockImplementation(()=>({height:measured,width:482,x:0,y:0,top:0,bottom:measured,left:0,right:482,toJSON(){}}));setSize.mockClear();root=createRoot(container);
 try{await act(async()=>root.render(<RingCheckpoint/>));await act(async()=>{await vi.dynamicImportSettled()});expect(setSize).toHaveBeenLastCalledWith(expect.objectContaining({width:530,height:280}));
  measured=300;await act(async()=>{container.querySelector<HTMLButtonElement>('footer button')!.click();resized();await vi.dynamicImportSettled()});expect(setSize).toHaveBeenLastCalledWith(expect.objectContaining({width:530,height:340}));
  measured=180;await act(async()=>{container.querySelector<HTMLButtonElement>('footer button')!.click();resized();await vi.dynamicImportSettled()});expect(setSize).toHaveBeenLastCalledWith(expect.objectContaining({width:530,height:280}));expect(container.querySelector('.emergency-confirm')).toBeNull();
 }finally{rect.mockRestore()}
});
