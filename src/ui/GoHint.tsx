import {useEffect,useState} from 'react';
import './strictWidget.css';
type Hint={visible:boolean;progress:number;message:string};
export function GoHint(){
 const [hint,setHint]=useState<Hint>({visible:false,progress:0,message:''});
 useEffect(()=>{let closed=false,off:(()=>void)|undefined;void import('@tauri-apps/api/event').then(async({listen})=>{const remove=await listen<Hint>('go-hint-state',e=>setHint(e.payload));if(closed)remove();else off=remove});return()=>{closed=true;off?.()};},[]);
 return <div className="go-hint-panel" dir="rtl" hidden={!hint.visible}><span className="floating-go-fill" aria-hidden="true" style={{transform:`scaleX(${Math.max(0,Math.min(1,hint.progress))})`}}/><span className="floating-go-phrase">خلصت الحمد لله.. أنا قايم أهو</span><small>{hint.message}</small></div>;
}
