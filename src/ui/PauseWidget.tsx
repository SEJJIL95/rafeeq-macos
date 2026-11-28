import {useEffect,useRef,useState} from 'react';
import {PauseStrip} from './PauseStrip';
import './pauseWidget.css';
type PauseState={active:boolean;pauseUntilMs:number;endMs:number};
export function PauseWidget(){
 const [state,setState]=useState<PauseState>({active:false,pauseUntilMs:0,endMs:0}),[now,setNow]=useState(Date.now()),[error,setError]=useState('');
 const host=useRef<HTMLElement>(null);
 useEffect(()=>{document.documentElement.classList.add('pause-widget-surface');let closed=false,busy=false;const tick=async()=>{setNow(Date.now());if(busy)return;busy=true;try{const {invoke}=await import('@tauri-apps/api/core');const value=await invoke<PauseState>('get_final_pause');if(!closed){setState(value);setError('')}}catch{if(!closed)setError('تعذر قراءة الوقت')}finally{busy=false}};void tick();const id=setInterval(()=>void tick(),500);return()=>{closed=true;clearInterval(id);document.documentElement.classList.remove('pause-widget-surface')}},[]);
 useEffect(()=>{
  let closed=false;const cleanups:(()=>void)[]=[];
  void(async()=>{
   const {getCurrentWindow,availableMonitors}=await import('@tauri-apps/api/window'),{PhysicalSize,PhysicalPosition}=await import('@tauri-apps/api/dpi');
   const win=getCurrentWindow();const saved=JSON.parse(localStorage.getItem('rafeeq.pauseWidgetSize')||'null'),position=JSON.parse(localStorage.getItem('rafeeq.pauseWidgetPosition')||'null');
   if(saved&&Number.isFinite(saved.width)&&Number.isFinite(saved.height)&&saved.width>=240&&saved.width<=2160&&saved.height>=72&&saved.height<=660)await win.setSize(new PhysicalSize(saved.width,saved.height));
   if(position&&Number.isFinite(position.x)&&Number.isFinite(position.y)){const size=await win.outerSize(),monitors=await availableMonitors();if(monitors.some(m=>position.x>=m.position.x&&position.y>=m.position.y&&position.x+size.width<=m.position.x+m.size.width&&position.y+size.height<=m.position.y+m.size.height))await win.setPosition(new PhysicalPosition(position.x,position.y));}
   for(const [event,key] of [[win.onResized.bind(win),'rafeeq.pauseWidgetSize'],[win.onMoved.bind(win),'rafeeq.pauseWidgetPosition']] as const){const off=await event(e=>{try{localStorage.setItem(key,JSON.stringify(e.payload))}catch{}});if(closed)off();else cleanups.push(off)}
  })().catch(()=>setError('تعذر استعادة حجم العداد'));
  return()=>{closed=true;cleanups.forEach(off=>off())};
 },[]);
 useEffect(()=>{if(!host.current)return;const resize=()=>{const width=host.current?.clientWidth||294,height=host.current?.clientHeight||76;host.current?.style.setProperty('--pause-scale',String(Math.max(.82,Math.min(2,(width-12)/282,(height-12)/58))))};resize();if(typeof ResizeObserver==='undefined')return;const observer=new ResizeObserver(resize);observer.observe(host.current);return()=>observer.disconnect()},[state.active]);
 async function resize(){try{const {getCurrentWindow}=await import('@tauri-apps/api/window');await getCurrentWindow().startResizeDragging('SouthEast')}catch{setError('تعذر تغيير الحجم')}}
 async function action(command:'return_final_pause'|'hide_final_pause'){try{const {invoke}=await import('@tauri-apps/api/core');await invoke(command)}catch{setError('تعذر تنفيذ الاختيار')}}
 async function drag(){try{const {getCurrentWindow}=await import('@tauri-apps/api/window');await getCurrentWindow().startDragging()}catch{}}
 return state.active?<main ref={host} className="pause-widget" title={error||'اسحب لتحريك العداد، واسحب الركن لتغيير حجمه'}><PauseStrip remaining={Math.min(state.endMs,state.pauseUntilMs)-now} onReturn={()=>void action('return_final_pause')} onHide={()=>void action('hide_final_pause')} onDrag={()=>void drag()} onResize={()=>void resize()}/></main>:null;
}
