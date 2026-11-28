import {finalBackgrounds} from './strictFinalBackgrounds';
import {backgroundPreferences,uploadedBackgrounds,saveUploadedBackgrounds,compressBackground,nextBackground} from './notificationBackgrounds';
import sunrise from './assets/rafeeq-sunrise.webp?inline';
import type {CompanionConfig} from '../core/companionModel';
const key='rafeeq.finalBackgroundLibrary';
export const finalLibraryItems=()=>[
 {id:'sage',label:'الأخضر الهادئ',image:'',light:true},
 {id:'cream',label:'الكريمي الدافئ',image:'',light:true},
 {id:'sunrise',label:'التدرّج الأخضر الفاتح',image:sunrise,light:true},
 ...finalBackgrounds,...uploadedBackgrounds().map(v=>({id:v.id,label:v.name,image:v.image,light:false}))
];
export type FinalBackgroundPreferences={choice:string;pool:string[];motion:boolean;forceMotion:boolean};
const canonical=(id:string)=>id==='aurora'?'aurora18':id;
const canonicalPool=(ids:string[])=>[...new Set(ids.map(canonical))];
export function readFinalBackgrounds(config?:CompanionConfig):FinalBackgroundPreferences{
 const ids=finalLibraryItems().map(v=>v.id),valid=(id:string)=>ids.includes(id);
 try{const v=JSON.parse(localStorage.getItem(key)||'null');if(v&&typeof v.choice==='string'&&Array.isArray(v.pool))return {choice:valid(canonical(v.choice))||['rotate','random'].includes(v.choice)?canonical(v.choice):'sage',pool:canonicalPool(v.pool.filter((id:unknown)=>typeof id==='string')).filter(valid),motion:v.motion===true,forceMotion:true}}catch{}
 let c=config;try{c??=JSON.parse(localStorage.getItem('rafeeq.config')||'null')}catch{}
 const old=backgroundPreferences(),specific=c?.strictFinalBackground&&c.strictFinalBackground!=='inherit';
 return {choice:specific?c!.strictFinalBackground!:old.main==='aurora'?'aurora18':old.main,pool:canonicalPool(old.mainPool?.length?old.mainPool:['sage','cream','sunrise',...finalBackgrounds.map(v=>v.id)]).filter(valid),motion:c?.strictFinalBackgroundMotion??true,forceMotion:true};
}
export function saveFinalBackgrounds(v:FinalBackgroundPreferences){localStorage.setItem(key,JSON.stringify({...v,choice:canonical(v.choice),pool:canonicalPool(v.pool),forceMotion:true}))}
export function pickFinalBackground(prefs:FinalBackgroundPreferences,appearance:string,preview=false){
 prefs={...prefs,choice:canonical(prefs.choice),pool:canonicalPool(prefs.pool)};
 const items=finalLibraryItems(),pool=items.filter(v=>prefs.pool.includes(v.id));
 if(!['rotate','random'].includes(prefs.choice))return items.find(v=>v.id===prefs.choice)||items[0];
 if(!pool.length)return items[0];
 const store=preview?'rafeeq.finalBackground.preview':'rafeeq.finalBackground.last';
 let previous:{appearance:string;id:string}|null=null;try{previous=JSON.parse(sessionStorage.getItem(store)||'null')}catch{}
 if(previous)previous.id=canonical(previous.id);
 if(previous?.appearance===appearance&&pool.some(v=>v.id===previous!.id))return pool.find(v=>v.id===previous!.id)!;
 const i=nextBackground(prefs.choice as 'rotate'|'random',pool.findIndex(v=>v.id===previous?.id),Math.random(),pool.length),item=pool[i];
 try{sessionStorage.setItem(store,JSON.stringify({appearance,id:item.id}))}catch{}
 return item;
}
export function finalBackgroundControls(parent:HTMLElement,config:()=>CompanionConfig,onPreview:()=>void){
 const section=document.createElement('section');section.id='finalBackgroundLibrary';section.className='settings-native-card';
 section.innerHTML='<h3>خلفيات شاشة الصلاة</h3><p class="settings-hint">مكتبة واحدة لشاشة الصلاة الأساسية. اختار صورة ثابتة أو تنويعًا من الصور المفعّلة. التنبيه المبدئي يحتفظ بشكله الحالي.</p><label class="stitch-field"><span>طريقة اختيار الخلفية</span><select id="finalBackgroundChoice" aria-label="طريقة اختيار خلفية شاشة الصلاة"></select></label><div class="notification-background-library"></div><div class="settings-presets"><button type="button" class="stitch-control" id="addFinalBackground">إضافة خلفيات</button><input hidden type="file" accept="image/png,image/jpeg,image/webp" multiple aria-label="رفع خلفيات شاشة الصلاة"><button type="button" class="stitch-control" id="previewFinalBackground">معاينة الخلفية</button><button type="button" class="stitch-control" id="undoFinalBackground" hidden>تراجع عن حذف الخلفية</button></div><label class="stitch-field"><span>حركة هادئة للخلفية</span><input id="finalBackgroundMotion" type="checkbox"></label><details><summary>خيارات حركة متقدمة</summary><label class="stitch-field"><span>السماح بالحركة رغم تقليل حركة الجهاز</span><input id="finalBackgroundForce" type="checkbox"></label></details><p class="settings-hint">الاختيارات تُحفظ فورًا على هذا الجهاز. الصور المضافة محفوظة محليًا ولا يشملها تصدير إعدادات الصلاة.</p><p class="settings-hint" role="status"></p>';
 parent.append(section);
 const select=section.querySelector<HTMLSelectElement>('select')!,motion=section.querySelector<HTMLInputElement>('#finalBackgroundMotion')!,force=section.querySelector<HTMLInputElement>('#finalBackgroundForce')!,gallery=section.querySelector('.notification-background-library')!,status=section.querySelector('[role="status"]')!,upload=section.querySelector<HTMLInputElement>('input[type="file"]')!,undo=section.querySelector<HTMLButtonElement>('#undoFinalBackground')!;
 let prefs=readFinalBackgrounds(config()),deleted:ReturnType<typeof uploadedBackgrounds>[number]|undefined,deletedPrefs:FinalBackgroundPreferences|undefined;
 function commit(next:FinalBackgroundPreferences){try{saveFinalBackgrounds(next);prefs=next;status.textContent='تم حفظ خلفية شاشة الصلاة.';render();return true}catch{status.textContent='تعذّر الحفظ؛ لم يتغير اختيارك.';render();return false}}
 function render(){select.replaceChildren(...[...finalLibraryItems().map(v=>new Option(v.label,v.id)),new Option('تدوير بالترتيب','rotate'),new Option('اختيار عشوائي','random')]);select.value=prefs.choice;motion.checked=prefs.motion;force.checked=prefs.forceMotion;gallery.replaceChildren();
  for(const item of finalLibraryItems()){
   const tile=document.createElement('div');tile.className='background-library-tile';const b=document.createElement('button');b.type='button';b.className='background-library-item';b.setAttribute('aria-label','اختيار خلفية: '+item.label);b.setAttribute('aria-pressed',String(prefs.choice===item.id));b.dataset.finalBackground=item.id;
   const swatch=document.createElement('span');swatch.className='background-library-swatch '+item.id;if(item.image)swatch.style.backgroundImage=`url("${item.image}")`;const label=document.createElement('span');label.textContent=item.label;b.append(swatch,label);b.onclick=()=>commit({...prefs,choice:item.id});tile.append(b);
   const row=document.createElement('label');row.className='background-pool-choice';const include=document.createElement('input');include.type='checkbox';include.checked=prefs.pool.includes(item.id);include.setAttribute('aria-label','تضمين في التنويع: '+item.label);include.onchange=()=>{const pool=include.checked?[...prefs.pool,item.id]:prefs.pool.filter(v=>v!==item.id);if(!pool.length){include.checked=true;status.textContent='فعّل خلفية واحدة على الأقل للتنويع.';return}commit({...prefs,pool})};row.append(include,document.createTextNode('ضمن التنويع'));tile.append(row);
   if(item.id.startsWith('upload-')){const remove=document.createElement('button');remove.type='button';remove.className='background-library-delete';remove.textContent='حذف';remove.setAttribute('aria-label','حذف خلفية: '+item.label);remove.onclick=()=>{const images=uploadedBackgrounds(),old=images.find(v=>v.id===item.id)!;try{saveUploadedBackgrounds(images.filter(v=>v.id!==item.id));const pool=prefs.pool.filter(v=>v!==item.id),next={...prefs,choice:prefs.choice===item.id?'sage':prefs.choice,pool:pool.length?pool:['sage']};try{saveFinalBackgrounds(next)}catch(error){saveUploadedBackgrounds(images);throw error}deleted=old;deletedPrefs=prefs;prefs=next;undo.hidden=false;render();status.textContent='حُذفت الخلفية؛ يمكنك التراجع.'}catch{status.textContent='تعذّر حذف الخلفية.'}};tile.append(remove)}gallery.append(tile);
  }
 }
 force.closest('details')!.remove();
 select.onchange=()=>commit({...prefs,choice:select.value});motion.onchange=()=>commit({...prefs,motion:motion.checked});force.onchange=()=>commit({...prefs,forceMotion:force.checked});
 const previewButton=section.querySelector<HTMLButtonElement>('#previewFinalBackground')!;previewButton.onclick=onPreview;previewButton.remove();section.querySelector<HTMLButtonElement>('#addFinalBackground')!.onclick=()=>upload.click();
 undo.onclick=()=>{if(!deleted||!deletedPrefs)return;const before=uploadedBackgrounds();try{saveUploadedBackgrounds([...before,deleted]);try{saveFinalBackgrounds(deletedPrefs)}catch(error){saveUploadedBackgrounds(before);throw error}prefs=deletedPrefs;deleted=undefined;undo.hidden=true;render();status.textContent='استُعيدت الخلفية.'}catch{status.textContent='تعذّرت الاستعادة؛ تحقق من مساحة التخزين.'}};
 upload.onchange=async()=>{upload.disabled=true;try{for(const file of Array.from(upload.files||[])){if(uploadedBackgrounds().length>=12)throw Error('الحد ١٢ صورة مضافة.');if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10000000)throw Error('اختر صورة حتى ١٠ ميجابايت بصيغة PNG أو JPG أو WebP.');const image=await compressBackground(file);saveUploadedBackgrounds([...uploadedBackgrounds(),{id:'upload-'+crypto.randomUUID(),name:file.name.replace(/\.[^.]+$/,''),image}])}status.textContent='أضيفت الصور؛ اختارها أو ضمّها للتنويع.'}catch(error){status.textContent=error instanceof Error?error.message:'تعذّر إضافة الصور.'}finally{upload.value='';upload.disabled=false;render()}};render();
}
