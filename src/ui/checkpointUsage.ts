import {dayKey,type CompanionConfig} from '../core/companionModel';
import type {FinalUsage} from './strictFinalModel';
export function chargeCheckpoint(start:number,at:number,config:CompanionConfig|null,preview:boolean){
 const storage=preview?'rafeeq.checkpointPreviewUsage':'rafeeq.strictFinalUsage',key='checkpoint:'+start;
 const raw=JSON.parse(localStorage.getItem(storage)||'[]');
 if(!Array.isArray(raw))throw Error('تعذّر قراءة رصيد الفتح المؤقت.');
 const usage:FinalUsage[]=raw.filter(v=>v&&Number.isFinite(v.at)&&typeof v.key==='string'&&(!preview||v.key===key));
 if(usage.some(v=>v.key===key))return;
 const zone=config?.timeZone||'Africa/Cairo',today=dayKey(new Date(at),zone),limit=preview?Math.max(1,config?.strictFinalDailyLimit??2):config?.strictFinalDailyLimit??2;
 if(usage.filter(v=>dayKey(new Date(v.at),zone)===today).length>=limit)throw Error('استُخدمت فرص الفتح المؤقت اليوم. لتأكيد قيامك، اضغط باستمرار على «أنا قايم أهو، بسم الله» لمدة ٥ ثوانٍ.');
 localStorage.setItem(storage,JSON.stringify([...usage,{at,key,method:'confirm',minutes:0}]));
}
