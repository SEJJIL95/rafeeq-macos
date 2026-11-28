export const bubbleShapes={note:'ملاحظة بعلامة',strip:'شريط تعليق',speech:'فقاعة حوار',tongue:'لسان متصل',lit:'نص مضاء',free:'نص خفيف',pill:'كبسولة زجاجية — تجريبية',card:'بطاقة هادئة'};
export const bubbleMotions={side:'ستارة جانبية',reveal:'كشف من التايمر',soft:'ستارة بحافة ناعمة — تجريبية'};
export const availableBubbleShapes={note:bubbleShapes.note,strip:bubbleShapes.strip,speech:bubbleShapes.speech};
export const availableBubbleMotions={side:bubbleMotions.side,reveal:bubbleMotions.reveal};
export type CoachingAppearance={shape:keyof typeof bubbleShapes;motion:keyof typeof bubbleMotions;forceMotion?:boolean};
export function readCoachingAppearance():CoachingAppearance{try{const v=JSON.parse(localStorage.getItem('rafeeq.coachingAppearance')||'null');return {shape:Object.hasOwn(availableBubbleShapes,v?.shape)?v.shape:'note',motion:Object.hasOwn(availableBubbleMotions,v?.motion)?v.motion:'side'}}catch{return {shape:'note',motion:'side'}}}
export const bubbleMotionDuration=1440;
export const bubbleMotionEasing='cubic-bezier(.23,1,.32,1)';
export function bubbleFrames(motion:CoachingAppearance['motion'],below:boolean,reduced:boolean):Keyframe[]{if(reduced)return [{opacity:0},{opacity:1}];if(motion==='soft')return [{'--reveal':'0%',opacity:1},{'--reveal':'112%',opacity:1}];return [{opacity:1,clipPath:motion==='side'?'inset(0 0 0 100% round 11px)':below?'inset(0 0 100% 0 round 11px)':'inset(100% 0 0 0 round 11px)'},{opacity:1,clipPath:'inset(0 0 0 0 round 11px)'}]}

export function reduceBubbleMotion(){return false}
