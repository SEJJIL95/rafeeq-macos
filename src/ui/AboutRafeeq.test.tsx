import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {act} from 'react';import {createRoot,type Root} from 'react-dom/client';import {AboutRafeeq} from './AboutRafeeq';
const {open}=vi.hoisted(()=>({open:vi.fn().mockResolvedValue(undefined)}));vi.mock('@tauri-apps/plugin-shell',()=>({open}));vi.mock('@tauri-apps/api/window',()=>({getCurrentWindow:()=>({listen:async()=>()=>{}})}));
let root:Root,container:HTMLDivElement,trigger:HTMLButtonElement;
beforeEach(()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);container=document.createElement('div');document.body.append(container);trigger=document.createElement('button');trigger.textContent='عن رفيق';document.body.append(trigger);root=createRoot(container);act(()=>root.render(<AboutRafeeq/>));open.mockClear()});
afterEach(()=>{act(()=>root.unmount());container.remove();trigger.remove();delete (window as any).__TAURI_INTERNALS__});
function show(){trigger.focus();act(()=>window.dispatchEvent(new Event('rafeeq-open-about')))}
it('opens only by request, preserves user data and restores focus after Escape',()=>{localStorage.setItem('rafeeq.config','draft');expect(document.querySelector('[role=dialog]')).toBeNull();show();expect(document.querySelector('[role=dialog]')?.textContent).toContain('كريم محمد سليم');expect(document.querySelector('.rafeeq-about-sources')?.hasAttribute('open')).toBe(false);act(()=>document.activeElement!.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));expect(document.querySelector('[role=dialog]')).toBeNull();expect(document.activeElement).toBe(trigger);expect(localStorage.getItem('rafeeq.config')).toBe('draft');localStorage.removeItem('rafeeq.config')});
it('opens the approved company URL through the native external browser',async()=>{(window as any).__TAURI_INTERNALS__={};show();await act(async()=>document.querySelector<HTMLButtonElement>('[data-external-url="https://sinaitechventures.com/en"]')!.click());expect(open).toHaveBeenCalledWith('https://sinaitechventures.com/en');expect(open).toHaveBeenCalledTimes(1);expect(document.querySelector('a[href="https://sinaitechventures.com/en"]')).toBeNull()});
it('traps focus around visible controls and includes original license notices',()=>{show();const close=document.querySelector<HTMLButtonElement>('.rafeeq-about-close')!;close.focus();act(()=>close.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',shiftKey:true,bubbles:true,cancelable:true})));expect(document.activeElement).toBe(document.querySelector('.rafeeq-about-sources>summary'));expect(document.querySelector('.rafeeq-about')!.textContent).toContain('Copyright (c) 2026 Tareq Hasan');expect(document.querySelector('.rafeeq-about')!.textContent).toContain('Copyright (c) 2026 wdmahbubur');act(()=>close.click());expect(document.body.style.overflow).not.toBe('hidden')});

it('yields to the prayer screen',()=>{show();act(()=>window.dispatchEvent(new CustomEvent('rafeeq-final-blocking',{detail:true})));expect(document.querySelector('[role=dialog]')).toBeNull();document.documentElement.classList.add('strict-final-active');show();expect(document.querySelector('[role=dialog]')).toBeNull();document.documentElement.classList.remove('strict-final-active')});

it('opens Facebook through its accessible icon-only button',async()=>{(window as any).__TAURI_INTERNALS__={};show();const icon=document.querySelector<HTMLButtonElement>('[aria-label="رفيق على فيسبوك"]')!;expect(icon).not.toBeNull();expect(icon.textContent).toBe('');expect(icon.querySelectorAll('svg')).toHaveLength(1);await act(async()=>icon.click());expect(open).toHaveBeenCalledWith('https://www.facebook.com/Rafeeq.stv')});
it('can replay the existing tour after closing About',()=>{const replay=vi.fn();window.addEventListener('rafeeq-start-tour',replay);show();act(()=>document.querySelector<HTMLButtonElement>('.rafeeq-about-tour')!.click());expect(document.querySelector('[role=dialog]')).toBeNull();expect(replay).toHaveBeenCalledTimes(1);window.removeEventListener('rafeeq-start-tour',replay)});

it('shows a coming-soon label without an update action in the public build',()=>{
 show();
 const update=document.querySelector('.rafeeq-about-update')!;
 expect(update.textContent).toContain('التحقّق من التحديثات قريبًا');
 expect(update.querySelector('button,a')).toBeNull();
});
