import {it,expect,afterEach} from 'vitest';
import {applyNotificationBackgrounds,nextBackground,uploadedBackgrounds,saveUploadedBackgrounds,notificationBackgroundControls} from './notificationBackgrounds';
afterEach(()=>{localStorage.removeItem('rafeeq.notificationBackgrounds');localStorage.removeItem('rafeeq.uploadedBackgrounds');sessionStorage.clear()});
it('cycles all remaining backgrounds once per appearance and keeps the selected art stable while visible',()=>{
 localStorage.setItem('rafeeq.notificationBackgrounds',JSON.stringify({main:'rotate',side:'rotate'}));const root=document.createElement('div');root.innerHTML='<div id="prepModal" class="hidden-state"><div id="prepModalCard"></div></div><div id="sideReminderWidget" class="hidden-toast"></div>';const modal=root.querySelector('#prepModal')!,card=root.querySelector<HTMLElement>('#prepModalCard')!,seen:string[]=[];
 for(let i=0;i<6;i++){modal.classList.add('hidden-state');applyNotificationBackgrounds(root);modal.classList.remove('hidden-state');applyNotificationBackgrounds(root);seen.push(card.dataset.background!);applyNotificationBackgrounds(root);expect(card.dataset.background).toBe(seen[i])}
 expect(seen).toEqual(['sage','cream','sunrise','aurora','sage','cream']);
});
it('random choices can reach every alternative without repeating the previous background',()=>{for(let previous=0;previous<4;previous++){const choices=[0,.34,.99].map(random=>nextBackground('random',previous,random));expect(new Set(choices).size).toBe(3);expect(choices).not.toContain(previous)}});
it('fixed choices stay independent for main and side',()=>{localStorage.setItem('rafeeq.notificationBackgrounds',JSON.stringify({main:'cream',side:'aurora'}));const root=document.createElement('div');root.innerHTML='<div id="prepModal"><div id="prepModalCard"></div></div><div id="sideReminderWidget"></div>';applyNotificationBackgrounds(root);expect(root.querySelector<HTMLElement>('#prepModalCard')!.dataset.background).toBe('cream');expect(root.querySelector<HTMLElement>('#sideReminderWidget')!.dataset.background).toBe('aurora')});

it('uses only the selected rotation pool including uploaded pictures',()=>{
 saveUploadedBackgrounds([{id:'upload-a',name:'صورة اختبار',image:'data:image/webp;base64,YQ=='}]);localStorage.setItem('rafeeq.notificationBackgrounds',JSON.stringify({main:'rotate',mainPool:['upload-a'],side:'classic'}));const root=document.createElement('div');root.innerHTML='<div id="prepModal"><div id="prepModalCard"></div></div>';applyNotificationBackgrounds(root);const card=root.querySelector<HTMLElement>('#prepModalCard')!;expect(card.dataset.background).toBe('upload-a');expect(card.classList.contains('custom-notification-background')).toBe(true);expect(card.style.getPropertyValue('--notification-art')).toContain('YQ==');expect(nextBackground('random',0,.9,1)).toBe(0);
});
it('rejects oversized storage writes without replacing the previous library',()=>{saveUploadedBackgrounds([{id:'upload-a',name:'صورة',image:'data:image/png;base64,YQ=='}]);expect(()=>saveUploadedBackgrounds([{id:'upload-b',name:'كبيرة',image:'x'.repeat(3000001)}])).toThrow();expect(uploadedBackgrounds()).toHaveLength(1)});
it('deletes uploaded choices safely and can undo the removal',()=>{
 saveUploadedBackgrounds([{id:'upload-a',name:'صورة اختبار',image:'data:image/png;base64,YQ=='}]);localStorage.setItem('rafeeq.notificationBackgrounds',JSON.stringify({main:'upload-a',mainPool:['upload-a']}));const root=document.createElement('div'),parent=document.createElement('div');root.append(parent);notificationBackgroundControls(root,parent);root.querySelector<HTMLButtonElement>('[aria-label="حذف خلفية: صورة اختبار"]')!.click();expect(uploadedBackgrounds()).toHaveLength(0);expect(JSON.parse(localStorage.getItem('rafeeq.notificationBackgrounds')!).main).toBe('sage');root.querySelector<HTMLButtonElement>('.background-library-upload [data-undo-background]')!.click();expect(uploadedBackgrounds()).toHaveLength(1);expect(JSON.parse(localStorage.getItem('rafeeq.notificationBackgrounds')!).main).toBe('upload-a');
});

it('changes the rotation group independently of fixed choices and the other notification',()=>{
 const root=document.createElement('div'),parent=document.createElement('div');root.append(parent);notificationBackgroundControls(root,parent);const checkbox=root.querySelector<HTMLInputElement>('[aria-label="تضمين في التدوير: الأخضر الهادئ الأصلي"]')!;checkbox.checked=false;checkbox.dispatchEvent(new Event('change',{bubbles:true}));const prefs=JSON.parse(localStorage.getItem('rafeeq.notificationBackgrounds')!);expect(prefs.mainPool).not.toContain('sage');expect(prefs.sidePool).toBeUndefined();expect(prefs.main).toBe('aurora');
});

it('removes the white choice and excludes it from saved rotation pools',()=>{
 localStorage.setItem('rafeeq.notificationBackgrounds',JSON.stringify({main:'classic',mainPool:['classic','cream'],side:'rotate',sidePool:['classic']}));
 const root=document.createElement('div'),parent=document.createElement('div');root.append(parent);notificationBackgroundControls(root,parent);
 expect(root.textContent).not.toContain('الفاتحة الأصلية');
 root.innerHTML='<div id="prepModal"><div id="prepModalCard"></div></div><div id="sideReminderWidget"></div>';applyNotificationBackgrounds(root);
 expect(root.querySelector<HTMLElement>('#prepModalCard')!.dataset.background).toBe('aurora');
 expect(root.querySelector<HTMLElement>('#sideReminderWidget')!.dataset.background).toBe('sage');
});
