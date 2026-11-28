import {it,expect,afterEach} from 'vitest';
import {defaultCompanionConfig as config} from '../core/companionModel';
import {finalLibraryItems,readFinalBackgrounds,saveFinalBackgrounds,pickFinalBackground,finalBackgroundControls} from './finalBackgroundLibrary';
import {saveUploadedBackgrounds} from './notificationBackgrounds';
afterEach(()=>{localStorage.clear();sessionStorage.clear()});
it('preserves a curated strict choice and the old uploaded library while keeping old preferences',()=>{
 const old={main:'rotate',mainPool:['cream','upload-a'],motion:false,side:'sunrise'};localStorage.setItem('rafeeq.notificationBackgrounds',JSON.stringify(old));saveUploadedBackgrounds([{id:'upload-a',name:'صورتي',image:'data:image/png;base64,YQ=='}]);
 const prefs=readFinalBackgrounds({...config,strictFinalBackground:'soft8',strictFinalBackgroundMotion:false});expect(prefs).toMatchObject({choice:'soft8',pool:['cream','upload-a'],motion:false});expect(finalLibraryItems()).toHaveLength(9);
 saveFinalBackgrounds({...prefs,choice:'upload-a'});expect(readFinalBackgrounds().choice).toBe('upload-a');expect(JSON.parse(localStorage.getItem('rafeeq.notificationBackgrounds')!)).toEqual(old);
});
it('rotates across new and old images once per appearance and isolates previews',()=>{
 const prefs={choice:'rotate',pool:['cream','soft8'],motion:true,forceMotion:false};expect(pickFinalBackground(prefs,'one').id).toBe('cream');expect(pickFinalBackground(prefs,'one').id).toBe('cream');expect(pickFinalBackground(prefs,'two').id).toBe('soft8');pickFinalBackground(prefs,'preview',true);expect(pickFinalBackground(prefs,'two').id).toBe('soft8');expect(pickFinalBackground(prefs,'three').id).toBe('cream');
});
it('random mode avoids the previous image and safely handles empty or single pools',()=>{
 const prefs={choice:'random',pool:['aurora18','sunrise'],motion:true,forceMotion:false},first=pickFinalBackground(prefs,'a');expect(pickFinalBackground(prefs,'b').id).not.toBe(first.id);expect(pickFinalBackground({...prefs,pool:['arch16']},'c').id).toBe('arch16');expect(pickFinalBackground({...prefs,pool:[]},'d').id).toBe('sage');
});
it('updates the actual common preference and safely removes and restores uploaded choices',()=>{
 saveUploadedBackgrounds([{id:'upload-a',name:'صورتي',image:'data:image/png;base64,YQ=='}]);saveFinalBackgrounds({choice:'upload-a',pool:['upload-a'],motion:true,forceMotion:false});const parent=document.createElement('div');finalBackgroundControls(parent,()=>config,()=>{});
 parent.querySelector<HTMLButtonElement>('[aria-label="حذف خلفية: صورتي"]')!.click();expect(readFinalBackgrounds().choice).toBe('sage');expect(readFinalBackgrounds().pool).toEqual(['sage']);parent.querySelector<HTMLButtonElement>('#undoFinalBackground')!.click();expect(readFinalBackgrounds().choice).toBe('upload-a');expect(finalLibraryItems().find(v=>v.id==='upload-a')).toBeDefined();
});

it('removes the duplicate green aurora and migrates fixed and rotation choices to the warm aurora',()=>{
 localStorage.setItem('rafeeq.finalBackgroundLibrary',JSON.stringify({choice:'aurora',pool:['aurora','aurora18','cream'],motion:true,forceMotion:false}));const prefs=readFinalBackgrounds();expect(prefs.choice).toBe('aurora18');expect(prefs.pool).toEqual(['aurora18','cream']);expect(finalLibraryItems().some(v=>v.id==='aurora')).toBe(false);expect(pickFinalBackground(prefs,'test').id).toBe('aurora18');saveFinalBackgrounds(prefs);expect(JSON.parse(localStorage.getItem('rafeeq.finalBackgroundLibrary')!).pool).toEqual(['aurora18','cream']);const parent=document.createElement('div');finalBackgroundControls(parent,()=>config,()=>{});expect(parent.textContent).not.toContain('الشفق الأخضر');expect(parent.textContent).toContain('الشفق الدافئ');
});

it('keeps photo motion enabled independently of Windows without changing the selection',()=>{localStorage.setItem('rafeeq.finalBackgroundLibrary',JSON.stringify({choice:'aurora18',pool:['aurora18'],motion:true,forceMotion:true}));expect(readFinalBackgrounds()).toMatchObject({choice:'aurora18',motion:true,forceMotion:true})});
