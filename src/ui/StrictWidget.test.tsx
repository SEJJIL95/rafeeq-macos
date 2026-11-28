import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {act} from 'react';import {createRoot,type Root} from 'react-dom/client';import {StrictWidget} from './StrictWidget';
const {invoke,emit,handlers}=vi.hoisted(()=>({invoke:vi.fn().mockResolvedValue(undefined),emit:vi.fn().mockResolvedValue(undefined),handlers:new Map<string,Function>()}));
vi.mock('@tauri-apps/api/core',()=>({invoke}));vi.mock('@tauri-apps/api/event',()=>({emit,listen:vi.fn(async(name:string,handler:Function)=>{handlers.set(name,handler);return()=>handlers.delete(name)})}));
vi.mock('@tauri-apps/api/window',()=>({availableMonitors:vi.fn().mockResolvedValue([]),getCurrentWindow:()=>({scaleFactor:vi.fn().mockResolvedValue(1),onMoved:vi.fn().mockResolvedValue(()=>{}),onResized:vi.fn().mockResolvedValue(()=>{}),setSize:vi.fn().mockResolvedValue(undefined)})}));
vi.mock('@tauri-apps/api/dpi', () => ({
 PhysicalSize: class { constructor(public width: number, public height: number) {} },
 PhysicalPosition: class { constructor(public x: number, public y: number) {} },
}));
let root:Root,container:HTMLDivElement;
const settle=()=>act(async()=>{await vi.dynamicImportSettled()});
function preview(){const start=Date.now();localStorage.setItem('rafeeq.strictPreview',JSON.stringify({start,ready:start+10000,adhan:start+20000,name:'test',variant:'ring',demo:true}));window.dispatchEvent(new Event('storage'));handlers.get('strict-preview-started')?.({payload:{}})}
beforeEach(async()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('__TAURI_INTERNALS__',{invoke});vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-15T12:00:00Z'));localStorage.clear();invoke.mockClear();emit.mockClear();handlers.clear();container=document.createElement('div');document.body.append(container);root=createRoot(container);await act(async()=>{root.render(<StrictWidget variant="ring"/>)});await settle();});
afterEach(()=>{act(()=>root.unmount());container.remove();localStorage.clear();vi.useRealTimers();vi.unstubAllGlobals()});
it('can start again after cancelling a preview',async()=>{await act(async()=>preview());await settle();expect(container.querySelector('main')!.title).not.toContain('تعذر');expect(invoke.mock.calls.some(([command,payload])=>command==='set_reminder_widget'&&payload?.variant==='ring'&&payload?.visible===true)).toBe(true);await act(async()=>container.querySelector<HTMLButtonElement>('.strict-preview-close')!.click());expect(localStorage.getItem('rafeeq.strictPreview')).toBeNull();act(()=>vi.advanceTimersByTime(1000));invoke.mockClear();await act(async()=>preview());await settle();expect(container.querySelector('main')!.title).not.toContain('تعذر');expect(invoke.mock.calls.some(([command,payload])=>command==='set_reminder_widget'&&payload?.variant==='ring'&&payload?.visible===true)).toBe(true);expect(localStorage.getItem('rafeeq.strictPreview')).not.toBeNull();});
it('can start again after a completed preview and does not delete the new session',async()=>{await act(async()=>preview());await settle();await act(async()=>vi.advanceTimersByTime(21000));await settle();expect(emit).toHaveBeenCalledWith('strict-preview-adhan');expect(localStorage.getItem('rafeeq.strictPreview')).toBeNull();invoke.mockClear();await act(async()=>preview());await settle();const next=localStorage.getItem('rafeeq.strictPreview');await act(async()=>vi.advanceTimersByTime(1000));expect(localStorage.getItem('rafeeq.strictPreview')).toBe(next);expect(invoke.mock.calls.some(([command,payload])=>command==='set_reminder_widget'&&payload?.variant==='ring'&&payload?.visible===true)).toBe(true);});

it('keeps the timer alive after a deferred hold and never reopens the checkpoint',async()=>{
 await act(async()=>preview());act(()=>vi.advanceTimersByTime(11000));await settle();const timing=JSON.parse(localStorage.getItem('rafeeq.strictPreview')!);
 localStorage.setItem('rafeeq.ringAcknowledgement',JSON.stringify({key:timing.start,kind:'emergency',at:Date.now()}));await act(async()=>window.dispatchEvent(new Event('storage')));await settle();
 const button=()=>container.querySelector<HTMLButtonElement>('.floating-go');expect(button()!.getAttribute('aria-label')).toBe('خلصت الحمد لله.. أنا قايم أهو');expect(button()!.classList.contains('conscious-hold')).toBe(false);expect(container.querySelector('.floating-go-tip')!.textContent).toContain('اضغط باستمرار ٥ ثوانٍ');expect(container.querySelector('.strict-clock')).not.toBeNull();act(()=>button()!.click());expect(container.querySelector('.floating-go-tip')!.getAttribute('data-visible')).toBe('true');expect(JSON.parse(localStorage.getItem('rafeeq.ringAcknowledgement')!).kind).toBe('emergency');
 act(()=>button()!.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true,cancelable:true})));act(()=>vi.advanceTimersByTime(2000));expect(container.querySelector<HTMLElement>('.floating-go-fill')!.style.transform).toMatch(/scaleX\(0\.(?:39|40)/);act(()=>button()!.dispatchEvent(new KeyboardEvent('keyup',{key:' ',bubbles:true})));act(()=>vi.advanceTimersByTime(500));expect(button()).not.toBeNull();
 act(()=>button()!.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true,cancelable:true})));await act(async()=>vi.advanceTimersByTime(5100));await settle();expect(button()).toBeNull();expect(container.querySelector('.strict-clock')).not.toBeNull();expect(JSON.parse(localStorage.getItem('rafeeq.ringAcknowledgement')!).kind).toBe('going');expect(localStorage.getItem('rafeeq.prayers')).toBeNull();expect(invoke).toHaveBeenCalledWith('set_ring_checkpoint',{visible:false});
});

it('restores the compact height saved by v45 without moving the timer',async()=>{
 act(()=>root.unmount());localStorage.setItem('rafeeq.ringWidgetSize',JSON.stringify({width:300,height:136}));root=createRoot(container);await act(async()=>root.render(<StrictWidget variant="ring"/>));await settle();expect(JSON.parse(localStorage.getItem('rafeeq.ringWidgetSize')!)).toEqual({width:300,height:56});expect(localStorage.getItem('rafeeq.ringWidgetPosition')).toBeNull();
});

it('retains gentle motion with clear sound even when Windows requests reduced motion',async()=>{vi.stubGlobal('matchMedia',()=>({matches:true}));await act(async()=>preview());await settle();expect(container.querySelector('main')!.classList.contains('motion-override')).toBe(true);expect(container.querySelector('main')!.classList.contains('attention-gentle')).toBe(true);expect(emit).toHaveBeenCalledWith('strict-attention',{kind:'entry',strength:'clear'})});

it('retries a transient reminder presentation failure without repeating a successful show',async()=>{
 let attempts=0;invoke.mockImplementation(async(command,payload)=>{if(command==='set_reminder_widget'&&payload.visible&&++attempts===1)throw new Error('temporary window failure')});
 await act(async()=>preview());await settle();expect(attempts).toBe(1);await act(async()=>vi.advanceTimersByTimeAsync(600));await settle();expect(attempts).toBe(2);await act(async()=>vi.advanceTimersByTimeAsync(2000));expect(attempts).toBe(2);invoke.mockResolvedValue(undefined);
});
it('cancels pending show retries when the preview is cancelled',async()=>{
 let attempts=0;invoke.mockImplementation(async(command,payload)=>{if(command==='set_reminder_widget'&&payload.visible){attempts++;throw new Error('temporary window failure')}});
 await act(async()=>preview());await settle();expect(attempts).toBe(1);await act(async()=>container.querySelector<HTMLButtonElement>('.strict-preview-close')!.click());await settle();await act(async()=>vi.advanceTimersByTimeAsync(2000));expect(attempts).toBe(1);invoke.mockResolvedValue(undefined);
});

it('bounds persistent failures to three attempts and retains a diagnostic',async()=>{
 let attempts=0;invoke.mockImplementation(async(command,payload)=>{if(command==='set_reminder_widget'&&payload.visible){attempts++;throw new Error('persistent window failure')}});
 await act(async()=>preview());await settle();await act(async()=>vi.advanceTimersByTimeAsync(600));await settle();await act(async()=>vi.advanceTimersByTimeAsync(1200));await settle();expect(attempts).toBe(3);await act(async()=>vi.advanceTimersByTimeAsync(2000));expect(attempts).toBe(3);expect(JSON.parse(localStorage.getItem('rafeeq.lastReminderWindowError')!)).toMatchObject({variant:'ring',detail:'Error: persistent window failure'});invoke.mockResolvedValue(undefined);
});
