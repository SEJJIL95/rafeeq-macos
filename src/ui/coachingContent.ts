import {activeContent} from '../core/contentLibrary';
import type {StrictTiming} from './strictTiming';
export const coachingMessages={
 intention:['استعن بربنا… وخد أول خطوة.','بسم الله… نسيب الشغل ونقوم للصلاة.','جدّد نيتك: أنا رايح أصلّي.','افتكر إنت رايح لربنا، أهم من أي شيء.','احتسب وقت استعدادك ومشيك للصلاة.','خلي استعدادك للصلاة جزءًا من اهتمامك بيها.','يا رب أعنّي أسيب اللي في إيدي وأقوم.'],
 finish:['قدامك شوية وقت تخلّص اللي في إيدك بهدوء.','اختار نقطة مناسبة تقف عندها.','احفظ شغلك… وسيب لنفسك علامة ترجع لها.','مش لازم تخلّص كل حاجة قبل ما تقوم.','الشغل مش هيطير.'],
 detach:['خد بالك من «دقيقة كمان»… ساعات بتطوّل.','ممكن توقف هنا وتكمل لما ترجع.','خلّي للصلاة مكان في يومك وسط اللي وراك.','إنت عامل حسابك على الوقت ده… اديه لنفسك.','لنفسك عليك حق.','الخطوة الجديدة تستنى؛ مش هتطير.','سيب للشغل نقطة رجوع، وللصلاة مساحة.'],
 move:['ابعد عينك عن الشاشة لحظة.','عدّل قعدتك… وفكّ إيدك من الماوس شوية.','خد نَفَس هادي، وراجع اللي باقي قبل ما تقوم.','بص حواليك لحظة… مش لازم تفضل جوّه الشغل.','جهّز سبحتك والمسك وإنت رايح تصلي.','البس لبس حلو يليق بالوقوف أمام الله.','لو خلصت اللي في إيدك، ممكن تقوم بدري.','قوم اشرب مية وتنفس.','قوم افرد جسمك شوية.','قوم اعمل ٥ ضغط.'],
 near:['باقي دقيقتين… احفظ اللي في إيدك.','جهّز نفسك تسيب المكتب.','خلاص قربنا… احفظ، واكتب نقطة الرجوع.','اللي باقي يتكمّل بعدين. دلوقتي جهّز أول خطوة للقيام.'],
 prepare:['دلوقتي وقت الوضوء واللبس والنزول.','لو لسه عند المكتب، بسم الله… قوم.','خلي تركيزك دلوقتي على استعدادك للصلاة.','لو جاهز، انزل للمسجد على مهلك.','الأذان قرب؛ خليك جاهز للصلاة.','لو اتأخرت شوية، ما تخليش ده يوقف قيامك.','خد الخطوة اللي تقدر عليها دلوقتي.','اتوضّى والبس وانزل على مهلك.','خد وقتك في الوضوء، بدل ما تستعجل آخر لحظة.','أسبغ الوضوء، واستعد للصلاة بهدوء.','امشِ للمسجد بسكينة.','خلي الطريق فرصة للذكر.','سيب تفاصيل الشغل مكتوبة… بدل ما تاخدها معاك في بالك.','افتكر حاجة بتحبها في مشوارك للمسجد.','في الطريق، خفّف انشغالك بالموبايل.'],
 checkpoint:['يلا، وقت القيام للصلاة.','بسم الله… توكلنا على الله.','دلوقتي نسيب الشغل ونقوم نصلي.','خد أول خطوة… قوم من مكانك.'],
 adhan:['حان وقت الصلاة.','بسم الله… وقت الصلاة دخل.','سيب اللي في إيدك، وقوم للصلاة.','لو لسه ما قمتش، ابدأ دلوقتي.','حتى لو مش هتلحق المسجد، قوم للصلاة.']
};
export type CoachingPreferences={enabled:boolean;mode:'repeat'|'stage';interval:number;duration:number};
export function readCoachingPreferences():CoachingPreferences{try{const v=JSON.parse(localStorage.getItem('rafeeq.coachingPreferences')||'null');return {enabled:v?.enabled!==false,mode:v?.mode==='stage'?'stage':'repeat',interval:typeof v?.interval==='number'&&v.interval>=30&&v.interval<=900?v.interval:180,duration:typeof v?.duration==='number'&&v.duration>=4&&v.duration<=15?v.duration:6}}catch{return {enabled:true,mode:'repeat',interval:180,duration:6}}}
export function coachingSlot(t:StrictTiming,now:number,p:CoachingPreferences){
 if(!p.enabled||now<t.start||now>=t.adhan)return null;
 if(now>=t.ready)return {key:`${t.start}:prepare`,group:'prepare' as const};
 const span=t.ready-t.start,interval=t.demo?Math.max(8000,p.interval*1000*span/900000):p.interval*1000;
 if(p.mode==='stage')return {key:`${t.start}:work`,group:'intention' as const};
 const near=t.demo?span*.2:120000;
 if(span>near&&t.ready-now<=near)return {key:`${t.start}:near`,group:'near' as const};
 const slot=Math.floor((now-t.start)/interval),groups=['intention','finish','detach','move'] as const;
 return {key:`${t.start}:work:${slot}`,group:groups[slot%groups.length]};
}
export const coachingItems=Object.entries(coachingMessages).flatMap(([group,texts])=>texts.map((text,index)=>({id:`coach:${group}:${index}`,group,text})));
export function coachingPool(group:string){return activeContent('coaching',coachingItems).filter(r=>r.group===group).map(r=>r.text)}
export function pickCoachingMessage(group:keyof typeof coachingMessages,used:Set<string>,random=Math.random){const pool=coachingPool(group).filter(text=>!used.has(text));if(!pool.length)return null;const text=pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];used.add(text);return text}
