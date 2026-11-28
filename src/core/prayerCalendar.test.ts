import {it,expect,vi} from 'vitest';
import {buildPrayerCalendar,serializePrayerCalendar,foldCalendarLine} from './prayerCalendar';
import {defaultCompanionConfig as config,dayKey} from './companionModel';
import * as records from './prayerRecords';
const now=new Date('2026-11-01T00:00:00Z'),options={startDate:'2026-11-01',prayers:['fajr','dhuhr','asr','maghrib','isha'] as const,includeWindDown:false};
const settings=()=>({...options,prayers:[...options.prayers]});
const uid='12345678-1234-4567-89ab-123456789abc';
const unfold=(s:string)=>s.replace(/\r\n[ \t]/g,'');
it('exports seven individually calculated days using the saved preparation, prayer and return durations',()=>{
 const c=buildPrayerCalendar(config,now,settings());expect(c.blocks).toHaveLength(35);expect(new Set(c.blocks.map(b=>b.key.split(':')[0])).size).toBe(7);
 const p=records.plansForDate('2026-11-01',config).find(p=>p.prayer==='dhuhr')!,block=c.blocks.find(b=>b.key===p.key)!;expect(+block.start).toBe(+p.adhanAt-5*60000);expect(+block.end).toBe(+p.adhanAt+33*60000);
 const withLead=buildPrayerCalendar(config,now,{...settings(),includeWindDown:true});expect(+withLead.blocks.find(b=>b.key===p.key)!.start).toBe(+block.start-config.lead*60000);expect(withLead.blocks.map(b=>+b.end)).toEqual(c.blocks.map(b=>+b.end));
});
it('omits ended appointments but retains a currently active prayer block and respects selected prayers',()=>{
 const selected={...settings(),prayers:['dhuhr','asr'] as const};const c=buildPrayerCalendar(config,new Date('2026-11-01T09:40:00Z'),{...selected,prayers:[...selected.prayers]});expect(c.blocks.filter(b=>b.key.startsWith('2026-11-01'))).toHaveLength(2);
 const after=buildPrayerCalendar(config,new Date('2026-11-01T12:00:00Z'),{...selected,prayers:[...selected.prayers]});expect(after.blocks.some(b=>b.key==='2026-11-01:dhuhr')).toBe(false);expect(after.blocks).toHaveLength(13);
});
it('uses the chosen location day and handles Berlin DST per date rather than a fixed UTC offset or recurrence',()=>{
 const berlin={...config,city:'Berlin',latitude:52.52,longitude:13.405,timeZone:'Europe/Berlin',method:'mwl'};
 const c=buildPrayerCalendar(berlin,new Date('2026-10-24T00:00:00Z'),{startDate:'2026-10-24',prayers:['dhuhr'],includeWindDown:false});expect(c.blocks).toHaveLength(7);
 const [before,after]=c.blocks;const localHour=(d:Date)=>Number(new Intl.DateTimeFormat('en-GB',{timeZone:berlin.timeZone,hour:'numeric',hourCycle:'h23'}).format(d));expect(localHour(before.start)-localHour(after.start)).toBe(1);expect(Math.abs((+after.start-+before.start)-86400000)).toBeLessThan(10*60000);
 const shanghai={...config,city:'Shanghai',latitude:31.22222,longitude:121.45806,timeZone:'Asia/Shanghai',method:'mwl'};const east=buildPrayerCalendar(shanghai,new Date('2026-11-01T20:00:00Z'),{...settings(),startDate:'2026-11-02'});expect(east.blocks).toHaveLength(35);expect(east.blocks[0].key).toContain('2026-11-02');expect(dayKey(east.blocks[0].start,shanghai.timeZone)).toBe('2026-11-02');
});
it('writes portable UTC busy events with stable per-calendar UIDs and no invitations, recurrence, records or precise location',()=>{
 const privateConfig={...config,city:'PRIVATE_HOME_NAME',mosques:config.mosques.map(m=>({...m,name:'PRIVATE_MOSQUE_NAME'}))};const c=buildPrayerCalendar(privateConfig,now,settings()),ics=serializePrayerCalendar(c,uid,now),plain=unfold(ics);
 expect(plain.match(/BEGIN:VEVENT/g)).toHaveLength(35);expect(plain.match(/TRANSP:OPAQUE/g)).toHaveLength(35);expect(plain.match(/X-MICROSOFT-CDO-BUSYSTATUS:BUSY/g)).toHaveLength(35);expect(plain).not.toContain('CLASS:');expect(plain).toMatch(/DTSTART:\d{8}T\d{6}Z\r\nDTEND:\d{8}T\d{6}Z/);expect(plain).not.toMatch(/RRULE:|ATTENDEE:|ORGANIZER:|BEGIN:VALARM|GEO:|LOCATION:|PRIVATE_HOME_NAME|PRIVATE_MOSQUE_NAME|30\.5938/);
 const repeat=serializePrayerCalendar(c,uid,new Date(+now+1000));expect(repeat.match(/UID:.+/g)).toEqual(ics.match(/UID:.+/g));expect(serializePrayerCalendar(c,'another-calendar',now).match(/UID:.+/g)).not.toEqual(ics.match(/UID:.+/g));
});
it('folds Arabic UTF-8 lines at 75 bytes without splitting characters and escapes newlines in text properties',()=>{
 const value='DESCRIPTION:'+('الصلاة سكينة، وطمأنينة; '.repeat(10)),folded=foldCalendarLine(value);expect(unfold(folded)).toBe(value);for(const line of folded.split('\r\n'))expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
 const c=buildPrayerCalendar(config,now,settings()),ics=serializePrayerCalendar({...c,timeZone:'Africa/Cairo\r\nATTENDEE:evil@example.com'},uid,now);expect(ics).not.toContain('\r\nATTENDEE:');for(const line of ics.split('\r\n'))expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);expect(ics.endsWith('\r\n')).toBe(true);expect(ics.replace(/\r\n/g,'')).not.toMatch(/[\r\n]/);
});
it('rejects invalid ranges, no prayers, unsafe identifiers and missing times without silently exporting an incomplete week',()=>{
 for(const options of [{...settings(),startDate:'2026-02-30'},{...settings(),startDate:'2026-10-31'},{...settings(),startDate:'2027-11-01'},{...settings(),prayers:[]}])expect(()=>buildPrayerCalendar(config,now,options)).toThrow();expect(()=>serializePrayerCalendar(buildPrayerCalendar(config,now,settings()),'bad\r\nUID:evil',now)).toThrow();
 const spy=vi.spyOn(records,'plansForDate').mockReturnValue([]);try{expect(()=>buildPrayerCalendar(config,now,settings())).toThrow('غير متاحة')}finally{spy.mockRestore()}
});

it('exports a chosen number of days and applies visibility and titles to every event without descriptions',()=>{
 for(const days of [1,14,30,90]){const c=buildPrayerCalendar(config,now,{...settings(),days,visibility:'private',titleMode:'busy'}),ics=unfold(serializePrayerCalendar(c,uid,now));expect(c.blocks).toHaveLength(days*5);expect(ics.match(/SUMMARY:Busy/g)).toHaveLength(days*5);expect(ics.match(/CLASS:PRIVATE/g)).toHaveLength(days*5);expect(ics).not.toContain('DESCRIPTION:');expect(ics).not.toContain('SUMMARY:صلاة')}
 const publicCalendar=buildPrayerCalendar(config,now,{...settings(),days:1,visibility:'public',titleMode:'custom',customTitle:'  وقت خاص، للعمل  '}),ics=unfold(serializePrayerCalendar(publicCalendar,uid,now));expect(ics.match(/CLASS:PUBLIC/g)).toHaveLength(5);expect(ics.match(/SUMMARY:وقت خاص، للعمل/g)).toHaveLength(5);expect(ics).not.toContain('DESCRIPTION:');expect(ics).not.toContain('صلاة الفجر');
});
it('rejects unbounded periods and invalid or multiline custom titles',()=>{for(const days of [0,91,1.5,NaN])expect(()=>buildPrayerCalendar(config,now,{...settings(),days})).toThrow();for(const customTitle of ['', ' '.repeat(4), 'x'.repeat(81),'title\r\nATTENDEE:evil'])expect(()=>buildPrayerCalendar(config,now,{...settings(),titleMode:'custom',customTitle})).toThrow()});

it('sets custom calendar bounds around the adhan without changing the prayer route',()=>{
 const before=JSON.stringify(config);
 const calendar=buildPrayerCalendar(config,now,{...settings(),customWindow:{before:0,after:20}});
 const plan=records.plansForDate('2026-11-01',config).find(p=>p.prayer==='dhuhr')!;
 const block=calendar.blocks.find(b=>b.key===plan.key)!;
 expect(+block.start).toBe(+plan.adhanAt);
 expect(+block.end).toBe(+plan.adhanAt+20*60000);
 expect(JSON.stringify(config)).toBe(before);
 expect(()=>buildPrayerCalendar(config,now,{...settings(),customWindow:{before:0,after:0}})).toThrow();
});
