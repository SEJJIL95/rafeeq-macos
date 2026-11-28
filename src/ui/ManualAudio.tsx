import {useEffect,useRef,useState} from 'react';
import {getPersonalTrack} from './personalAudio';
export function useManualAudio({active}:{active:boolean}){
 const audio=useRef<HTMLAudioElement|null>(null),url=useRef(''),loading=useRef(false),generation=useRef(0),activeRef=useRef(active);activeRef.current=active;
 const [playing,setPlaying]=useState(false),[error,setError]=useState(''),[selection,setSelection]=useState(()=>localStorage.getItem('rafeeq.audioSelection')||'');
 useEffect(()=>{const refresh=()=>setSelection(localStorage.getItem('rafeeq.audioSelection')||'');window.addEventListener('storage',refresh);return()=>window.removeEventListener('storage',refresh)},[]);
 function stop(){generation.current++;audio.current?.pause();audio.current=null;if(url.current)URL.revokeObjectURL(url.current);url.current='';setPlaying(false);loading.current=false}
 useEffect(()=>{stop();setError('');return()=>stop()},[selection]);
 useEffect(()=>{if(!active){generation.current++;audio.current?.pause();setPlaying(false)}},[active]);
 async function toggle(){if(!active||!selection||loading.current)return;setError('');if(audio.current&&!audio.current.paused){audio.current.pause();setPlaying(false);return}
 const version=generation.current;loading.current=true;
 try{if(!audio.current){const track=await getPersonalTrack(selection);if(version!==generation.current||!activeRef.current)return;if(!track)throw new Error('اختر ملفًا من مكتبتك في الإعدادات.');url.current=URL.createObjectURL(track.blob);audio.current=new Audio(url.current);audio.current.onended=()=>setPlaying(false);audio.current.onerror=()=>{setPlaying(false);setError('تعذر تشغيل الملف؛ جرّب صيغة أخرى.')}}
 if(version!==generation.current||!activeRef.current)return;const player=audio.current;await player.play();if(version!==generation.current||!activeRef.current){player.pause();return}setPlaying(true)
 }catch{setError('تعذر تشغيل المقطع؛ راجع ملفك في الإعدادات.');setPlaying(false)}finally{loading.current=false}}
 return selection?<button className="strict-audio" aria-label={playing?'إيقاف المقطع مؤقتًا':'تشغيل المقطع المختار'} title={error||'المقطع المختار • تشغيل يدوي'} onClick={()=>void toggle()}>{error?'!':playing?'Ⅱ':'▶'}</button>:null;
}
