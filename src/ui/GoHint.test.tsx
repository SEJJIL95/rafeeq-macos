import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {it,expect,vi} from 'vitest';
import {GoHint} from './GoHint';
const {handlers,remove}=vi.hoisted(()=>({handlers:new Map<string,Function>(),remove:vi.fn()}));
vi.mock('@tauri-apps/api/event',()=>({listen:vi.fn(async(name:string,handler:Function)=>{handlers.set(name,handler);return remove})}));
it('shows native hold progress and hides after cancellation without becoming an interactive timer',async()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);const container=document.createElement('div');document.body.append(container);const root=createRoot(container);
 try{await act(async()=>root.render(<GoHint/>));await act(async()=>{await vi.dynamicImportSettled()});
  expect(container.querySelector<HTMLElement>('.go-hint-panel')!.hidden).toBe(true);
  await act(async()=>handlers.get('go-hint-state')!({payload:{visible:true,progress:.5,message:'كمّل الضغط… ٣'}}));
  expect(container.querySelector<HTMLElement>('.go-hint-panel')!.hidden).toBe(false);expect(container.querySelector<HTMLElement>('.floating-go-fill')!.style.transform).toBe('scaleX(0.5)');expect(container.textContent).toContain('كمّل الضغط');expect(container.querySelector('button')).toBeNull();
  await act(async()=>handlers.get('go-hint-state')!({payload:{visible:false,progress:0,message:''}}));expect(container.querySelector<HTMLElement>('.go-hint-panel')!.hidden).toBe(true);
 }finally{act(()=>root.unmount());container.remove();vi.unstubAllGlobals()}
 expect(remove).toHaveBeenCalled();
});
