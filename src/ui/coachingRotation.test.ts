import {afterEach,it,expect,vi} from 'vitest';
import {pickRotatingCoachingMessage,twoMinuteMessage} from './coachingRotation';
import {coachingPool,coachingItems} from './coachingContent';
afterEach(()=>{localStorage.clear();vi.restoreAllMocks()});
it('uses the entire group across separate prayers before repeating and avoids cycle-boundary repeats',()=>{
 const pool=coachingPool('intention'),cycle=pool.map(()=>pickRotatingCoachingMessage('intention',new Set(),false,()=>0));
 expect(new Set(cycle).size).toBe(pool.length);
 const next=pickRotatingCoachingMessage('intention',new Set(),false,()=>0);expect(next).not.toBe(cycle.at(-1));
});
it('keeps preview rotation isolated from real prayer history',()=>{
 const first=pickRotatingCoachingMessage('finish',new Set(),false,()=>0);
 expect(pickRotatingCoachingMessage('finish',new Set(),true,()=>0)).toBe(first);
 expect(pickRotatingCoachingMessage('finish',new Set(),false,()=>0)).not.toBe(first);
});
it('respects disabled content and picks custom messages, without repeating during the same prayer',()=>{
 localStorage.setItem('rafeeq.contentLibrary.coaching',JSON.stringify({disabled:coachingItems.filter(i=>i.group==='move').map(i=>i.id),custom:[{id:'custom:one',group:'move',text:'رسالة خاصة'}]}));
 const used=new Set<string>();expect(pickRotatingCoachingMessage('move',used)).toBe('رسالة خاصة');expect(pickRotatingCoachingMessage('move',used)).toBeNull();
});
it('never chooses the exact two-minute message as a random late near message',()=>{
 for(let i=0;i<12;i++)expect(pickRotatingCoachingMessage('near',new Set(),false,()=>0)).not.toBe(twoMinuteMessage);
});
it('recovers from invalid history and still shows messages when storage writes fail',()=>{
 localStorage.setItem('rafeeq.coachingRotation.v1.live.intention','broken');
 vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw Error('full')});
 expect(pickRotatingCoachingMessage('intention',new Set(),false,()=>0)).toBeTruthy();
});
