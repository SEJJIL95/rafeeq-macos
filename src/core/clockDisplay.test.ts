import {it,expect} from 'vitest';
import {formatClockMinute,formatClock} from './clockDisplay';
import {defaultCompanionConfig,validConfig,buildCompanionPlans} from './companionModel';
it('handles midnight, noon and end-of-day labels in both formats',()=>{
 expect(formatClockMinute(0,'12h')).toBe('12:00 صباحًا');expect(formatClockMinute(720,'12h')).toBe('12:00 مساءً');expect(formatClockMinute(945,'12h')).toBe('3:45 مساءً');expect(formatClockMinute(1440,'12h')).toBe('12:00 صباحًا');expect(formatClockMinute(1440,'24h')).toBe('24:00');
 expect(formatClock(new Date('2026-10-14T12:45:00Z'),{timeZone:'Africa/Cairo',timeFormat:'24h'})).toBe('15:45');
});
it('migrates existing settings without losing preferences and rejects bad formats',()=>{
 const legacy={...defaultCompanionConfig,timeFormat:undefined,lead:20};expect(validConfig(legacy)).toMatchObject({timeFormat:'12h',lead:20});expect(validConfig({...legacy,timeFormat:'bad'})).toBeNull();
});
it('changes display without changing calculated prayer times',()=>{
 const now=new Date('2026-10-14T09:00:00Z');expect(buildCompanionPlans(now,{...defaultCompanionConfig,timeFormat:'12h'})).toEqual(buildCompanionPlans(now,{...defaultCompanionConfig,timeFormat:'24h'}));
});
