export const maxSettingsImportBytes=256*1024;
export async function readSettingsImport(file:File,limit=maxSettingsImportBytes):Promise<unknown>{
 if(!file.size||file.size>limit)throw new Error('اختر ملف بيانات غير فارغ ضمن الحجم المسموح.');
 const text=await file.text();if(text.length>limit)throw new Error('ملف الإعدادات أكبر من الحد المسموح.');
 const value:unknown=JSON.parse(text);
 function check(node:unknown,depth=0){if(depth>12)throw new Error('ملف الإعدادات غير صالح.');if(node&&typeof node==='object')for(const [key,child] of Object.entries(node)){if(['__proto__','prototype','constructor'].includes(key))throw new Error('ملف الإعدادات غير صالح.');check(child,depth+1)}}
 check(value);if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('ملف الإعدادات غير صالح.');return value;
}
