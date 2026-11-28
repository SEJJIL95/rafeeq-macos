import {Check,X} from 'lucide-react';
export function pauseClock(ms:number){const n=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`}
export function PauseStrip({remaining,onReturn,onHide,onDrag,onResize}:{remaining:number;onReturn:()=>void;onHide:()=>void;onDrag?:()=>void;onResize?:()=>void}){
 return <div className="pause-strip" dir="rtl" onPointerDown={e=>{if(!(e.target as HTMLElement).closest('button'))onDrag?.()}}>
  <div className="pause-strip-time"><span>فتح مؤقت</span><strong dir="ltr" aria-label="المتبقي للرجوع لتنبيه الصلاة">{pauseClock(remaining)}</strong></div>
  <div className="pause-strip-controls"><button type="button" aria-label="خلصت، ارجع لتنبيه الصلاة" title="خلصت، ارجع لتنبيه الصلاة" onClick={onReturn}><Check size={18}/></button><button type="button" aria-label="إخفاء العداد فقط" title="إخفاء العداد فقط؛ تنبيه الصلاة هيرجع في موعده" onClick={onHide}><X size={16}/></button></div>
  {onResize&&<span className="pause-resize" role="separator" aria-label="اسحب لتغيير حجم العداد" title="اسحب لتغيير الحجم" onPointerDown={e=>{e.stopPropagation();e.preventDefault();onResize()}}>◢</span>}
 </div>;
}
