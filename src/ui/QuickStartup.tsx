import {useEffect,useState} from 'react';
export function QuickStartup({saved,onEnable}:{saved:boolean;onEnable:()=>Promise<void>}){
 const [enabled,setEnabled]=useState<boolean|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const native='__TAURI_INTERNALS__' in window;
 useEffect(()=>{let live=true;if(native)void import('@tauri-apps/plugin-autostart').then(api=>api.isEnabled()).then(value=>{if(live)setEnabled(value)}).catch(()=>{if(live)setError('تعذر قراءة حالة البدء عند تسجيل الدخول. تقدر تحاول تفعيله من هنا.')});return()=>{live=false}},[native,saved]);
 async function enable(){if(busy)return;setBusy(true);setError('');try{await onEnable();setEnabled(true)}catch(cause){setError(typeof cause==='string'?cause:cause instanceof Error?cause.message:'تعذر إكمال التفعيل؛ راجع إعدادات البدء عند تسجيل الدخول وحاول مجددًا.')}finally{setBusy(false)}}
 return <div className="tour-startup"><p>يبدأ عند تسجيل الدخول في الخلفية، علشان ما تحتاجش تفتحه كل مرة. تقدر تغيّر اختيارك من الإعدادات في أي وقت.</p>{!native?<small>التفعيل متاح في تطبيق الماك.</small>:enabled&&saved?<p role="status">مفعّل ✓</p>:<button type="button" disabled={busy} onClick={()=>void enable()}>{busy?'جارٍ التفعيل…':'فعّل البدء عند تسجيل الدخول'}</button>}{error&&<p role="alert">{error}</p>}</div>;
}
