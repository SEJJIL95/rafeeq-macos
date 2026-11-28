import {it,expect,vi} from 'vitest';
import {act} from 'react';import {createRoot} from 'react-dom/client';
import {QuickStartup} from './QuickStartup';
const {isEnabled}=vi.hoisted(()=>({isEnabled:vi.fn()}));
vi.mock('@tauri-apps/plugin-autostart',()=>({isEnabled}));
it('enables only after an explicit click and reports success after the callback finishes',async()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('__TAURI_INTERNALS__',{});isEnabled.mockResolvedValue(false);const enable=vi.fn().mockResolvedValue(undefined),host=document.createElement('div'),root=createRoot(host);document.body.append(host);
 try{await act(async()=>{root.render(<QuickStartup saved={false} onEnable={enable}/>);await vi.dynamicImportSettled()});expect(enable).not.toHaveBeenCalled();await act(async()=>{host.querySelector('button')!.click()});expect(enable).toHaveBeenCalledOnce();await act(async()=>{root.render(<QuickStartup saved onEnable={enable}/>);isEnabled.mockResolvedValue(true);await vi.dynamicImportSettled()});expect(host.querySelector('[role=status]')?.textContent).toContain('مفعّل');expect(host.querySelector('button')).toBeNull()}finally{act(()=>root.unmount());host.remove();vi.unstubAllGlobals()}
});
it('keeps retry available and does not claim activation when the callback fails',async()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('__TAURI_INTERNALS__',{});isEnabled.mockResolvedValue(false);const host=document.createElement('div'),root=createRoot(host);document.body.append(host);
 try{await act(async()=>{root.render(<QuickStartup saved={false} onEnable={async()=>{throw Error('denied')}}/>);await vi.dynamicImportSettled()});await act(async()=>{host.querySelector('button')!.click()});expect(host.querySelector('[role=alert]')).not.toBeNull();expect(host.querySelector('[role=status]')).toBeNull();expect(host.querySelector('button')!.disabled).toBe(false)}finally{act(()=>root.unmount());host.remove();vi.unstubAllGlobals()}
});

it('shows the temporary-folder refusal and never claims startup was enabled',async()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('__TAURI_INTERNALS__',{});isEnabled.mockResolvedValue(false);const host=document.createElement('div'),root=createRoot(host);document.body.append(host);
 try{await act(async()=>{root.render(<QuickStartup saved={false} onEnable={async()=>{throw 'فك الضغط وانقل رفيق إلى مجلد دائم';}}/>);await vi.dynamicImportSettled()});await act(async()=>host.querySelector('button')!.click());expect(host.querySelector('[role=alert]')!.textContent).toContain('فك الضغط');expect(host.querySelector('[role=status]')).toBeNull()}finally{act(()=>root.unmount());host.remove();vi.unstubAllGlobals()}
});
