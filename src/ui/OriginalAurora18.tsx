import {useEffect,useRef,useState} from 'react';
import recipe from './background18Recipe.json';
const frameInterval=50;
export function OriginalAurora18({enabled,active,forceMotion=false}:{enabled:boolean;active:boolean;forceMotion?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null),[live,setLive]=useState(false);
 useEffect(()=>{
  let disposed=false,frame=0,last=0,lastPaint=0,time=recipe.startT,paint:((canvas:HTMLCanvasElement,recipe:unknown,time:number)=>void)|undefined,slow=0,samples=0,maxSide=1280,interval=frameInterval,failed=false,loading=false;
  const canvas=ref.current!,media=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const allowed=()=>enabled&&active&&!document.hidden&&(!media?.matches||forceMotion)&&!failed;
  const stop=()=>{cancelAnimationFrame(frame);frame=0;last=0;lastPaint=0};
  const size=()=>{const rect=canvas.parentElement?.getBoundingClientRect(),w=rect?.width||window.innerWidth,h=rect?.height||window.innerHeight,scale=Math.min(1,maxSide/Math.max(1,w,h));canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))};
  const fail=()=>{failed=true;stop();if(!disposed)setLive(false)};
  const tick=(stamp:number)=>{
   if(disposed||!allowed()){stop();return}
   if(paint&&stamp-lastPaint>=interval){
    time+=last?Math.min(.2,(stamp-last)/1000)*.096:0;last=stamp;lastPaint=stamp;
    const started=performance.now();
    try{paint(canvas,recipe,time);if(!disposed)setLive(true)}catch{fail();return}
    const elapsed=performance.now()-started;
    if(++samples>3){slow=elapsed>80?slow+1:Math.max(0,slow-1);if(slow>=5){if(maxSide>640){maxSide=640;interval=1000/12;slow=0;size()}else if(elapsed>160){fail();return}}}
   }
   frame=requestAnimationFrame(tick);
  };
  const resume=()=>{
   stop();if(disposed||!allowed()){if(!disposed)setLive(false);return}
   if(!paint){
    if(loading||typeof CanvasRenderingContext2D==='undefined')return;
    loading=true;
    try{if(!canvas.getContext('2d'))fail();else void import('./vendor/background18Engine').then(module=>{if(disposed)return;paint=module.paintRecipe;size();resume()}).catch(fail)}catch{fail()}
    return;
   }
   frame=requestAnimationFrame(tick);
  };
  const resize=()=>{size();resume()};
  document.addEventListener('visibilitychange',resume);media?.addEventListener('change',resume);window.addEventListener('resize',resize);
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(resize);if(canvas.parentElement)observer?.observe(canvas.parentElement);
  resume();
  return()=>{disposed=true;stop();observer?.disconnect();document.removeEventListener('visibilitychange',resume);media?.removeEventListener('change',resume);window.removeEventListener('resize',resize)};
 },[enabled,active,forceMotion]);
 return <div className="original-aurora18" data-render={live?'live':'static'} aria-hidden="true"><canvas ref={ref} style={{opacity:live?1:0}}/></div>;
}
