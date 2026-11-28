import {type CompanionConfig,type Salah,prayerNames,validConfig} from './companionModel';

import {readyCities} from './readyCities';
import {methodIdForCountryCode} from './adapters';
export const cities=readyCities.map(c=>({...c,method:methodIdForCountryCode(c.countryCode)}));
export function normalizeCityText(value:string){return value.normalize('NFKD').replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLocaleLowerCase().trim().replace(/\s+/g,' ')}
export function matchingReadyCities(query:string){const tokens=normalizeCityText(query).split(' ').filter(Boolean);return cities.map((entry,index)=>({entry,index})).filter(({entry})=>tokens.every(token=>normalizeCityText(entry.label+' '+entry.group+' '+entry.city).includes(token)))}
export const numericDraft=(value:string)=>value.trim()===''?NaN:Number(value);
export function settingsErrors(c:CompanionConfig){
 const errors:Record<string,string>={};
 const range=(key:string,value:number,min:number,max:number)=>{if(!Number.isFinite(value)||value<min||value>max)errors[key]=`أدخل قيمة من ${min} إلى ${max}.`};
 if(!c.city.trim())errors.city='اكتب اسم المكان.';
 range('latitude',c.latitude,-89,89);range('longitude',c.longitude,-180,180);
 try{new Intl.DateTimeFormat('en',{timeZone:c.timeZone}).format()}catch{errors.timeZone='اختر منطقة زمنية صحيحة، مثل Africa/Cairo.'}
 for(const key of ['lead','windDown','early'] as const)range(key,c[key],0,120);
 range('snooze',c.snooze,1,10);range('maxSnoozes',c.maxSnoozes,0,10);
 if(c.simpleJourney)for(const key of ['prepare','travel'] as const)range(`simpleJourney:${key}`,c.simpleJourney[key],0,120);
 for(const m of c.mosques){if(m.journeyMinutes!==undefined)range(`${m.id}:journeyMinutes`,m.journeyMinutes,0,240);if(!m.name.trim())errors[`${m.id}:name`]='اكتب اسم المسجد.';for(const k of ['prepare','travel','returnMinutes','congregation'] as const)range(`${m.id}:${k}`,m[k],0,120);for(const p of Object.keys(prayerNames) as Salah[])range(`${m.id}:iqamah:${p}`,m.iqamah[p],0,90)}
 if(!Object.keys(errors).length&&!validConfig(c))errors.form='راجع بيانات المساجد وطريقة الحساب.';
 return errors;
}
export function replaceMosque(c:CompanionConfig,id:string,replacement:string,remove:boolean){
 if(!c.mosques.some(m=>m.id===id))throw Error('Unknown mosque');
 const assigned=Object.values(c.mosqueByPrayer).includes(id);
 if(remove&&c.mosques.length===1)throw Error('Keep at least one mosque');
 if(assigned&&(!replacement||replacement===id||!c.mosques.some(m=>m.id===replacement)))throw Error('Choose a replacement');
 return {...c,mosques:remove?c.mosques.filter(m=>m.id!==id):c.mosques,mosqueByPrayer:Object.fromEntries(Object.entries(c.mosqueByPrayer).map(([p,m])=>[p,m===id?replacement:m])) as Record<Salah,string>};
}
