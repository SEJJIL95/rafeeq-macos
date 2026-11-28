import {useEffect,useRef,useState} from 'react';
import {shiftDate,validTrackingDate} from '../core/prayerRecords';

export function allowedTrackingStart(value:string,current:string,today:string){
 return validTrackingDate(value,today)&&(value===current||value>=shiftDate(today,-1));
}
const label=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('ar-EG',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'});
export function TrackingStartDialog({current,today,save,close}:{current:string;today:string;save:(date:string)=>void;close:()=>void}){
 const [value,setValue]=useState(current),ref=useRef<HTMLDivElement>(null);
 const dates=[...new Set([current,today,shiftDate(today,-1)])];
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;ref.current?.focus();return()=>{if(previous?.isConnected)previous.focus()}},[]);
 return <div className="prayer-entry-backdrop" onClick={e=>{if(e.target===e.currentTarget)close()}}><div ref={ref} tabIndex={-1} className="prayer-entry-dialog" role="dialog" aria-modal="true" aria-labelledby="tracking-start-title" dir="rtl" onKeyDown={e=>{
  if(e.key==='Escape'){e.preventDefault();close()}
  if(e.key==='Tab'){const items=ref.current!.querySelectorAll<HTMLElement>('select,button'),first=items[0],last=items[items.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===ref.current)){e.preventDefault();last.focus()}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===ref.current)){e.preventDefault();first.focus()}}
 }}><h2 id="tracking-start-title">بداية المتابعة</h2><p>تبدأ المتابعة تلقائيًا يوم أول استخدام، وتظل بدايتك محفوظة. يمكنك اختيار اليوم أو أمس فقط، أو الاحتفاظ بتاريخك الحالي.</p><label>تاريخ البداية<select aria-label="تاريخ بداية المتابعة" value={value} onChange={e=>setValue(e.target.value)}>{dates.map(date=><option key={date} value={date}>{date===current?'البداية الحالية':date===today?'اليوم':'أمس'} · {label(date)}</option>)}</select></label><p className="settings-hint">من البداية المختارة، أي صلاة ينتهي يومها دون تسجيل تدخل القضاء تلقائيًا. تغيير البداية لا يمسح تسجيلاتك، وتسجيل صلاة قديمة لا يغيّر البداية.</p><div className="prayer-entry-actions"><button className="prayer-primary" disabled={!allowedTrackingStart(value,current,today)} onClick={()=>save(value)}>حفظ البداية</button><button onClick={close}>إلغاء</button></div></div></div>;
}
