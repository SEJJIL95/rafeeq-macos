import {it,expect,vi} from 'vitest';
import {initializeCalendarExport} from './calendarExport';
import {defaultCompanionConfig as config} from '../core/companionModel';
it('previews saved settings, exports selected busy periods and preserves the config and prayer records',async()=>{
 localStorage.clear();const root=document.createElement('div');document.body.append(root);const now=new Date('2026-11-01T00:00:00Z'),draft={...config,lead:45,city:'Unstored draft'};localStorage.setItem('rafeeq.prayers','{"untouched":true}');localStorage.setItem('rafeeq.config',JSON.stringify(config));const before=localStorage.getItem('rafeeq.config');type Captured={parts:string[];type:string};class TestBlob {parts:string[];type:string;constructor(parts:string[],options:{type:string}){this.parts=parts;this.type=options.type}}let captured:Captured|undefined;const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{}),revoke=vi.fn();vi.stubGlobal('Blob',TestBlob);vi.stubGlobal('URL',{createObjectURL:(blob:Captured)=>{captured=blob;return'blob:calendar'},revokeObjectURL:revoke});vi.useFakeTimers();
 try{initializeCalendarExport(root,()=>({config,draft,now}));expect(root.querySelector('#calendarPreview')!.textContent).toContain('٣٥');expect(root.querySelector('#calendarSavedHint')!.textContent).toContain('غير محفوظة');
 root.querySelector<HTMLButtonElement>('#exportPrayerCalendar')!.click();await Promise.resolve();await Promise.resolve();expect(click).toHaveBeenCalledOnce();const plain=captured!.parts.join('').replace(/\r\n[ \t]/g,'');expect(plain.match(/BEGIN:VEVENT/g)).toHaveLength(35);expect(plain).not.toContain('Unstored draft');expect(localStorage.getItem('rafeeq.config')).toBe(before);expect(localStorage.getItem('rafeeq.prayers')).toBe('{"untouched":true}');const id=localStorage.getItem('rafeeq.calendarExportId.v1');expect(id).toBeTruthy();
 const asr=root.querySelector<HTMLInputElement>('[aria-label="تصدير صلاة العصر"]')!;asr.checked=false;asr.dispatchEvent(new Event('change'));root.querySelector<HTMLButtonElement>('#exportPrayerCalendar')!.click();await Promise.resolve();await Promise.resolve();const reduced=captured!.parts.join('').replace(/\r\n[ \t]/g,'');expect(reduced.match(/BEGIN:VEVENT/g)).toHaveLength(28);expect(reduced).not.toContain('SUMMARY:صلاة العصر');expect(localStorage.getItem('rafeeq.calendarExportId.v1')).toBe(id);
 root.querySelectorAll<HTMLInputElement>('.calendar-prayers input').forEach(c=>{c.checked=false;c.dispatchEvent(new Event('change'))});expect(root.querySelector<HTMLButtonElement>('#exportPrayerCalendar')!.disabled).toBe(true);vi.runOnlyPendingTimers();expect(revoke).toHaveBeenCalledWith('blob:calendar');
 }finally{root.remove();click.mockRestore();vi.useRealTimers();vi.unstubAllGlobals();localStorage.clear()}
});
it('disables exports in a demo and shows a useful error without changing saved data',()=>{
 const root=document.createElement('div');const update=initializeCalendarExport(root,()=>({config,draft:config,now:new Date('2026-11-01T00:00:00Z'),demo:true}));update();expect(root.querySelector<HTMLButtonElement>('#exportPrayerCalendar')!.disabled).toBe(true);expect(root.querySelector('#calendarPreview')!.textContent).toContain('اخرج من تجربة');
});

it('exposes period, title and independent privacy controls and applies them across the export',async()=>{
 localStorage.clear();const root=document.createElement('div');const now=new Date('2026-11-01T00:00:00Z');type Saved={parts:string[]};let captured:Saved|undefined;const anchor=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});class TestBlob{constructor(public parts:string[]){}}vi.stubGlobal('Blob',TestBlob);vi.stubGlobal('URL',{createObjectURL:(blob:Saved)=>{captured=blob;return'blob:calendar'},revokeObjectURL:vi.fn()});vi.useFakeTimers();
 try{initializeCalendarExport(root,()=>({config,draft:config,now}));const days=root.querySelector<HTMLInputElement>('#calendarDays')!,mode=root.querySelector<HTMLSelectElement>('#calendarTitleMode')!,visibility=root.querySelector<HTMLSelectElement>('#calendarVisibility')!,title=root.querySelector<HTMLInputElement>('#calendarCustomTitle')!;days.value='14';days.dispatchEvent(new Event('input'));mode.value='custom';mode.dispatchEvent(new Event('change'));expect(root.querySelector<HTMLElement>('#calendarCustomTitleRow')!.hidden).toBe(false);expect(root.querySelector<HTMLButtonElement>('#exportPrayerCalendar')!.disabled).toBe(true);title.value='وقت غير متاح';title.dispatchEvent(new Event('input'));visibility.value='public';visibility.dispatchEvent(new Event('change'));root.querySelector<HTMLButtonElement>('#exportPrayerCalendar')!.click();await Promise.resolve();await Promise.resolve();const plain=captured!.parts.join('').replace(/\r\n[ \t]/g,'');expect(plain.match(/BEGIN:VEVENT/g)).toHaveLength(70);expect(plain.match(/SUMMARY:وقت غير متاح/g)).toHaveLength(70);expect(plain.match(/CLASS:PUBLIC/g)).toHaveLength(70);expect(plain).not.toContain('DESCRIPTION:');expect(plain).toContain('TRANSP:OPAQUE');vi.runOnlyPendingTimers();
 }finally{anchor.mockRestore();vi.useRealTimers();vi.unstubAllGlobals();localStorage.clear()}
});

it('shows booking duration for each prayer even when events share a generic title', () => {
 const root = document.createElement('div');
 const now = new Date('2026-11-01T00:00:00Z');
 initializeCalendarExport(root, () => ({config, draft: config, now}));

 const booking = root.querySelector<HTMLSelectElement>('#calendarWindow')!;
 const title = root.querySelector<HTMLSelectElement>('#calendarTitleMode')!;
 const preview = root.querySelector('#calendarPreview')!;
 expect(booking.closest('details')).toBeNull();

 title.value = 'busy';
 title.dispatchEvent(new Event('change'));
 booking.value = 'custom';
 booking.dispatchEvent(new Event('change'));

 expect(root.querySelector<HTMLElement>('#calendarWindowFields')!.hidden).toBe(false);
 const rows = [...preview.querySelectorAll<HTMLTableRowElement>('tbody tr')];
 expect(rows.map(row => row.cells[0].textContent)).toEqual(['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء']);
 expect(rows.map(row => row.cells[4].textContent)).toEqual(Array(5).fill('٢٠ دقيقة'));
});
