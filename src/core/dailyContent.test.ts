import {it,expect,afterEach,vi} from 'vitest';
import {dailyReflection,reminderContent,reflections} from './dailyContent';
import {defaultCompanionConfig as config,validConfig} from './companionModel';
afterEach(()=>localStorage.clear());
it('keeps reflection stable within a local day and avoids consecutive repeats',()=>{
 expect(dailyReflection(new Date('2026-10-14T02:00Z'),config)).toEqual(dailyReflection(new Date('2026-10-14T20:00Z'),config));
 const stock=Array.from({length:reflections.length},(_,i)=>dailyReflection(new Date(Date.UTC(2026,9,14+i,12)),config).text);expect(stock.every((value,i)=>i===0||value!==stock[i-1])).toBe(true);
});
it('respects category choice and the local midnight boundary',()=>{
 expect(dailyReflection(new Date('2026-10-14T20:59Z'),config)).not.toEqual(dailyReflection(new Date('2026-10-14T21:01Z'),config));
 expect(dailyReflection(new Date(),{...config,reflectionKind:'verse'}).kind).toBe('verse');expect(dailyReflection(new Date(),{...config,reflectionKind:'thought'}).kind).toBe('thought');
});
it('uses phase-specific content, stable surfaces and a snooze return message',()=>{
 const initial=reminderContent('2026-10-14:dhuhr','wind-down',0,config);expect(reminderContent('2026-10-14:dhuhr','wind-down',0,config)).toEqual(initial);expect(reminderContent('2026-10-14:dhuhr','prepare',1,config).text).toMatch(/التأجيل|التذكير/);
 expect(reminderContent('one','prepare',0,{...config,varyMessages:false,varyBackgrounds:false})).toEqual(reminderContent('two','prepare',0,{...config,varyMessages:false,varyBackgrounds:false}));
});
it('migrates content preferences for old settings without erasing user choices',()=>{
 expect(validConfig({...config,reflectionKind:undefined,varyMessages:undefined,varyBackgrounds:undefined})).toMatchObject({reflectionKind:'mixed',varyMessages:true,varyBackgrounds:true});expect(validConfig({...config,varyMessages:'yes'})).toBeNull();
});

it('persists the daily choice, keeps stable builtin IDs and migrates the merged verses visibility',()=>{
 const c={...config,reflectionKind:'verse' as const},now=new Date('2026-10-17T12:00Z');const first=dailyReflection(now,c);expect(JSON.parse(localStorage.getItem('rafeeq.dailyReflection.verse')!).id).toBe(first.id);expect(dailyReflection(now,c).id).toBe(first.id);
 expect(reflections.filter(r=>r.source.includes('المؤمنون'))).toHaveLength(1);expect(reflections.find(r=>r.source.includes('المؤمنون'))!.text).toContain('خَاشِعُونَ');
 localStorage.setItem('rafeeq.contentLibrary.reflection',JSON.stringify({disabled:['reflection:14'],custom:[]}));for(let i=0;i<30;i++)expect(dailyReflection(new Date(Date.UTC(2026,9,17+i,12)),c).id).not.toBe('reflection:13');
});

it('isolates preview choices from the real daily selection',()=>{const now=new Date('2026-10-17T12:00Z'),first=dailyReflection(now,config);const stored=localStorage.getItem('rafeeq.dailyReflection.mixed');dailyReflection(new Date('2026-10-18T12:00Z'),config,true);expect(localStorage.getItem('rafeeq.dailyReflection.mixed')).toBe(stored);expect(dailyReflection(now,config).id).toBe(first.id)});

it('shuffles immediately within the chosen category and persists for the rest of the day',()=>{
 const now=new Date('2026-10-17T12:00Z'),c={...config,reflectionKind:'verse' as const};
 const first=dailyReflection(now,c),next=dailyReflection(now,c,false,true);
 expect(next.id).not.toBe(first.id);expect(next.kind).toBe('verse');
 expect(JSON.parse(localStorage.getItem('rafeeq.dailyReflection.verse')!).id).toBe(next.id);
 expect(dailyReflection(new Date('2026-10-17T17:00Z'),c).id).toBe(next.id);
 const saved=localStorage.getItem('rafeeq.dailyReflection.verse');dailyReflection(now,c,true,true);
 expect(localStorage.getItem('rafeeq.dailyReflection.verse')).toBe(saved);
});
it('handles shuffle with one or no enabled texts without resurrecting hidden content',()=>{
 const now=new Date('2026-10-17T12:00Z');
 localStorage.setItem('rafeeq.contentLibrary.reflection',JSON.stringify({disabled:reflections.map((_,i)=>'reflection:'+(i<14?i:i+1)).slice(1),custom:[]}));
 expect(dailyReflection(now,config,false,true).id).toBe('reflection:0');
 localStorage.setItem('rafeeq.contentLibrary.reflection',JSON.stringify({disabled:reflections.map((_,i)=>'reflection:'+(i<14?i:i+1)),custom:[]}));
 expect(dailyReflection(now,config,false,true).text).toContain('متوقف');
});

it('draws the shuffled daily selection once and always returns its saved content',()=>{
 const now=new Date('2026-10-17T12:00Z'),random=vi.spyOn(Math,'random').mockReturnValue(.5);
 try{const c={...config,reflectionKind:'verse' as const};dailyReflection(now,c);random.mockClear();const next=dailyReflection(now,c,false,true);expect(random).toHaveBeenCalledTimes(1);expect(next.kind).toBe('verse');expect(next.id).toBe(JSON.parse(localStorage.getItem('rafeeq.dailyReflection.verse')!).id);expect(dailyReflection(now,c).id).toBe(next.id)}finally{random.mockRestore()}
});
