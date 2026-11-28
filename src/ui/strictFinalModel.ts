import type {CompanionConfig,PrayerPlan} from '../core/companionModel';
export type FinalMethod='confirm'|'digits'|'word';
export type FinalSession={arrivalPending?:boolean;key:string;end:number;shownAt:number;pauseUntil:number;done:boolean};
export type FinalUsage={at:number;key:string;method:FinalMethod;minutes:number};
export const finalWait=5*60000;
export function finalSettings(c:CompanionConfig){return {enabled:!!c.strictMode&&!!c.strictFinalExperimental,method:c.strictFinalMethod||'confirm',minutes:c.strictFinalMinutes??2,limit:c.strictFinalDailyLimit??2}}
export function newFinalSession(plan:PrayerPlan,now:number):FinalSession{return {key:plan.key,end:+plan.availableAgainAt,shownAt:now,pauseUntil:0,done:false}}
export function finalPhase(s:FinalSession,now:number){return s.done||now>=s.end?'ended':now<s.pauseUntil?'paused':'showing'}
export function finalCanRecord(s:FinalSession,now:number){return finalPhase(s,now)==='showing'&&now>=s.shownAt+finalWait}
export function pauseFinal(s:FinalSession,now:number,minutes:number):FinalSession{const until=Math.min(s.end,now+minutes*60000);return {...s,pauseUntil:until,shownAt:until}}
export function normalizeChallenge(value:string){return value.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776))}
export function matchesChallenge(method:FinalMethod,value:string,challenge:string){return method==='confirm'||normalizeChallenge(value)===(method==='word'?'رفيق':challenge)}
export function createChallenge(){const values=new Uint32Array(5);crypto.getRandomValues(values);return Array.from(values,n=>String(n%10)).join('')}

export function temporaryDuration(minutes:number){return minutes===1?"لدقيقة":minutes===2?"لدقيقتين":`لمدة ${minutes.toLocaleString("ar-EG")} دقائق`}
