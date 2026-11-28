type Choice={day:string;id:string};
const memory=new Map<string,Choice>();
export function selectDailyReflection(ids:string[],day:string,category:string,temporary=false,shuffle=false){
 if(!ids.length)return undefined;
 const key='rafeeq.dailyReflection.'+(temporary?'preview.':'')+category;
 let previous:Choice|undefined=temporary?memory.get(key):undefined;
 try{const value=temporary?previous:JSON.parse(localStorage.getItem(key)||'null');if(value&&typeof value.day==='string'&&typeof value.id==='string')previous=value}catch{previous=memory.get(key)}
 if(!shuffle&&previous?.day===day&&ids.includes(previous.id))return previous.id;
 const alternatives=ids.filter(id=>id!==previous?.id),pool=alternatives.length?alternatives:ids;
 const id=pool[Math.floor(Math.random()*pool.length)];
 const next={day,id};
 try{if(temporary)memory.set(key,next);else localStorage.setItem(key,JSON.stringify(next))}catch{memory.set(key,next)}
 return id;
}
