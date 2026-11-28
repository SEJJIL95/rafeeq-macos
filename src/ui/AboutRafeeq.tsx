import {findWindowsUpdate} from '../core/windowsUpdate';
import {facebookUrl} from '../core/communityLinks';
import {appVersion} from '../core/appVersion';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {X,ExternalLink,Linkedin,Facebook} from 'lucide-react';
import windowsLicense from './aboutLicenses/windows.txt?raw';
import macosLicense from './aboutLicenses/macos.txt?raw';
import './aboutRafeeq.css';
const links={linkedin:'https://www.linkedin.com/in/kareem-selim',company:'https://sinaitechventures.com/en',windows:'https://github.com/wdmahbubur/prayer-time-windows',macos:'https://github.com/tareq1988/prayer-times-macos'};
function External({href,children,label,iconOnly=false}:{href:string;children:React.ReactNode;label?:string;iconOnly?:boolean}){
 const [error,setError]=useState(false),opening=useRef(false);
 const content=<>{children}{!iconOnly&&<ExternalLink size={12} aria-hidden="true"/>}</>;
 async function openExternal(){if(opening.current)return;opening.current=true;try{const {open}=await import('@tauri-apps/plugin-shell');await open(href);setError(false)}catch{setError(true)}finally{opening.current=false}}
 return <>{'__TAURI_INTERNALS__' in window?<button type="button" className={iconOnly?"rafeeq-about-link rafeeq-social-icon":"rafeeq-about-link"} aria-label={label} title={label} data-external-url={href} onClick={()=>void openExternal()}>{content}</button>:<a href={href} className={iconOnly?"rafeeq-social-icon":undefined} aria-label={label} title={label} target="_blank" rel="noopener noreferrer">{content}</a>}{error&&<span role="status">تعذر فتح الرابط. يمكنك نسخه من هنا: <bdi>{href}</bdi></span>}</>;
}

const updateCheckEnabled=false;

function UpdateCheck(){
 const endpoint="https://rafeeq.sinaitechventures.com/latest-windows.json";
 const downloadPage="https://rafeeq.sinaitechventures.com/";
 const [checking,setChecking]=useState(false);
 const [message,setMessage]=useState('');
 const [latest,setLatest]=useState<string|null>(null);
 async function check(){
  setChecking(true);setMessage('');setLatest(null);
  try{
   const result=await findWindowsUpdate(endpoint,appVersion);
   setLatest(result);
   if(!result)setMessage('مفيش تحديث أحدث متاح حاليًا.');
  }catch{
   setMessage('تعذّر التحقق من التحديثات. جرّب مرة تانية.');
  }finally{
   setChecking(false);
  }
 }
 return <div className="rafeeq-about-update">
  <button type="button" className="rafeeq-about-link" aria-disabled={checking} onClick={()=>{if(!checking)void check()}}>
   {checking?'جاري التحقق…':'تحقّق من وجود تحديث'}
  </button>
  <div role="status">{latest?<>نسخة جديدة متاحة <bdi>{latest}</bdi></>:message}</div>
  {latest&&<External href={downloadPage}>افتح صفحة التحميل</External>}
 </div>;
}
export function AboutRafeeq(){
 const [visible,setVisible]=useState(false);
 useEffect(()=>{
  const show=()=>{if(!document.documentElement.classList.contains('strict-final-active'))setVisible(true)};const blocking=(e:Event)=>{if((e as CustomEvent<boolean>).detail)setVisible(false)};window.addEventListener('rafeeq-open-about',show);window.addEventListener('rafeeq-final-blocking',blocking);
  let disposed=false,off:(()=>void)|undefined;
  if('__TAURI_INTERNALS__' in window)void import('@tauri-apps/api/window').then(async({getCurrentWindow})=>{const remove=await getCurrentWindow().listen('rafeeq-open-about',show);if(disposed)remove();else off=remove}).catch(()=>{});
  return()=>{disposed=true;off?.();window.removeEventListener('rafeeq-open-about',show);window.removeEventListener('rafeeq-final-blocking',blocking)};
 },[]);
 return visible?<AboutDialog close={()=>setVisible(false)}/>:null;
}
function AboutDialog({close}:{close:()=>void}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;const overflow=document.body.style.overflow;document.body.style.overflow='hidden';ref.current?.querySelector<HTMLButtonElement>('button')?.focus();return()=>{document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus()}},[]);
 return createPortal(<div className="rafeeq-about-backdrop" onClick={e=>{if(e.target===e.currentTarget)close()}}><div ref={ref} className="rafeeq-about" role="dialog" aria-modal="true" aria-labelledby="rafeeq-about-title" dir="rtl" onKeyDown={e=>{
 if(e.key==='Escape'){e.preventDefault();close()}
 if(e.key==='Tab'){const items=Array.from(ref.current!.querySelectorAll<HTMLElement>('button,a,summary')).filter(el=>{let p=el.parentElement;while(p&&p!==ref.current){if(p.tagName==='DETAILS'&&!p.hasAttribute('open')&&!(el.tagName==='SUMMARY'&&p===el.parentElement))return false;p=p.parentElement}return true});const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}
 }}><button type="button" className="rafeeq-about-close" aria-label="إغلاق عن رفيق" onClick={close}><X size={19}/></button>
 <header><span className="rafeeq-about-mark" aria-hidden="true"><img src="/brand/rafeeq-mark.svg" alt="" width="64" height="64"/></span><h1 id="rafeeq-about-title">عن رفيق</h1><p>رفيق — صاحبك في وقت الصلاة.</p><small>إصدار <bdi>{appVersion}</bdi> · نسخة تجريبية لويندوز</small>{updateCheckEnabled?<UpdateCheck/>:<div className="rafeeq-about-update"><small>التحقّق من التحديثات قريبًا</small></div>}<div className="rafeeq-about-social"><External href={facebookUrl} label="رفيق على فيسبوك" iconOnly><Facebook size={19} aria-hidden="true"/></External></div></header>
 <figure className="rafeeq-about-verse"><blockquote lang="ar">إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا</blockquote><figcaption>النساء: ١٠٣</figcaption></figure>
 <p>رفيق مشروع شخصي بيساعدك ترتّب يومك حوالين الصلاة وتديها وقتها. علشان كده، نظامه الافتراضي صارم: يديك مهلة تقفل شغلك وتستعد، وبعدها يوقفك عند وقت الصلاة. وقفة مقصودة تساعدك تقوم فعلًا، مع إتاحة فتح مؤقت لمدة وعدد مرات محدودين، عند الضرورة.</p>
 <details className="rafeeq-about-story"><summary title="اقرأ القصة الشخصية وراء رفيق">ليه عملت رفيق؟</summary><p>أنا معظم وقتي شغال من البيت، وساعات بتسحل في الشغل أو التصفح، وأقول «هخلّص اللي في إيدي وأقوم أصلي»… والوقت يعدّي. بدأت رفيق علشان يساعدني أنا على الالتزام، وحبيت أشاركه يمكن ينفع حد تاني زيّي.</p></details>
 <section><h2>وراء رفيق</h2><p>أنا كريم محمد سليم، بحب أحوّل الأفكار لحاجات بسيطة ونافعة، وبهتم بالتفاصيل اللي بتخلّي استخدامها مريح. رفيق جزء من رحلتي في تعلّم بناء التطبيقات بمساعدة الذكاء الاصطناعي.</p><div className="rafeeq-about-contact"><External href={links.linkedin}><Linkedin size={14} aria-hidden="true"/> كريم على لينكدإن</External></div></section>
 <section className="rafeeq-about-dedication"><h2>الإهداء</h2><p>أرجو من الله أن يجعل رفيق صدقة جارية عني وعن والديّ، وعلمًا يُنتفع به.</p><p>لو لقيت فيه نفع، افتكرنا بدعوة صادقة؛ ربنا يغفر لنا ولوالدينا ويجزيهم عنا خيرًا.</p></section>
 <section><h2>الشكر</h2><p>شكر خاص لشركتنا <External href={links.company}><bdi>SinAI Tech Ventures</bdi></External>، اللي أتاحت لي المساحة للتعلّم والتجربة، وكانت سبب دخولي عالم بناء التطبيقات بمساعدة الذكاء الاصطناعي.</p></section>
 <button type="button" className="rafeeq-about-tour" onClick={()=>{close();window.dispatchEvent(new Event('rafeeq-start-tour'))}}>جولة تعريفية</button>
 <details className="rafeeq-about-sources"><summary>المصادر والتراخيص</summary><p>يستخدم رفيق محرك حساب مواقيت الصلاة وأجزاءً من تكامل ويندوز من <External href={links.windows}>مشروع مواقيت الصلاة لويندوز</External>، مع تعديلات وإضافات خاصة برفيق. شكرًا لصاحب المشروع ومساهميه.</p><p>والشكر لطارق حسن و<External href={links.macos}>مشروع مواقيت الصلاة للماك</External>، الذي نُقل عنه الأساس الحسابي عبر نسخة ويندوز.</p><p>تستخدم الواجهة مكتبات وأصولًا مساعدة، منها <bdi>Tauri، React، Lucide</bdi> وخطّا الإسكندرية وأميري. إشعارات حقوق المشروعين محفوظة أدناه.</p><details><summary>ترخيص مشروع ويندوز</summary><pre dir="ltr">{windowsLicense}</pre></details><details><summary>ترخيص مشروع الماك</summary><pre dir="ltr">{macosLicense}</pre></details></details>
 </div></div>,document.body);
}


