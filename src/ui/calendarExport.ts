import {saveCalendarFile} from './calendarSave';
import {buildPrayerCalendar,serializePrayerCalendar,type CalendarVisibility,type CalendarTitleMode} from '../core/prayerCalendar';
import {dayKey,prayerNames,type CompanionConfig,type Salah} from '../core/companionModel';
import {shiftDate} from '../core/prayerRecords';
import {obligatoryPrayers} from '../core/types';
import {formatClock} from '../core/clockDisplay';
type Access={config:CompanionConfig;draft:CompanionConfig;now:Date;demo?:boolean};
const calendarIdKey='rafeeq.calendarExportId.v1';
export function initializeCalendarExport(panel:HTMLElement,access:()=>Access){
 const section=document.createElement('section');section.className='settings-native-card calendar-export';section.id='settingsCalendarExport';
 section.innerHTML='<h2>وقت الصلاة في التقويم</h2><p class="settings-hint">صدّر المواعيد للفترة اللي تختارها، واستوردها في تقويم جوجل أو أوتلوك بحالة «مشغول». الحساب من إعدادات رفيق المحفوظة.</p><label class="calendar-start"><span>بداية الفترة</span><input id="calendarStartDate" type="date" aria-label="بداية فترة التقويم"></label><div class="calendar-export-fields"><label><span>عدد أيام التصدير</span><input id="calendarDays" type="number" min="1" max="90" step="1" value="7" aria-label="عدد أيام التصدير"><small class="settings-hint">من يوم إلى ٩٠ يومًا</small></label><label><span>خصوصية المواعيد</span><select id="calendarVisibility" aria-label="خصوصية المواعيد"><option value="default">حسب إعدادات التقويم</option><option value="private">خاص — إخفاء التفاصيل</option><option value="public">عام — وفق صلاحيات مشاركة التقويم</option></select></label><label><span>العنوان اللي يظهر في التقويم</span><select id="calendarTitleMode" aria-label="عنوان مواعيد التقويم"><option value="prayer">اسم الصلاة</option><option value="busy">مشغول فقط (Busy)</option><option value="custom">عنوان أكتبه بنفسي</option></select></label><label id="calendarCustomTitleRow" hidden><span>العنوان المخصص</span><input id="calendarCustomTitle" type="text" maxlength="80" placeholder="مثال: وقت غير متاح" aria-label="العنوان المخصص للتقويم"></label></div><p class="settings-hint">كل المواعيد بحالة «مشغول». الخصوصية تتحكم في ظهور التفاصيل حسب مشاركة تقويمك؛ الموعد الخاص يقدر يظهر وقتًا مشغولًا من غير تفاصيل.</p><section class="calendar-options"><div class="calendar-export-fields"><label><span>مدة الحجز لكل صلاة</span><select id="calendarWindow"><option value="route">حسب إعدادات رفيق</option><option value="custom">مدة مخصصة حول الأذان</option></select></label></div><div id="calendarWindowFields" class="calendar-export-fields" hidden><label><span>دقائق قبل الأذان</span><input id="calendarBefore" type="number" min="0" max="180" step="1" value="0"></label><label><span>دقائق بعد الأذان</span><input id="calendarAfter" type="number" min="0" max="180" step="1" value="20"></label></div><label class="calendar-winddown"><input type="checkbox" id="calendarIncludeWindDown"><span>ضمّ مهلة تقفيل الشغل للفترة المحجوزة</span></label><p class="settings-hint">التخصيص يغيّر وقت الحجز في الملف بس. شوف إجمالي الدقائق لكل صلاة في المعاينة.</p></section><details class="calendar-options"><summary>اختيار الصلوات</summary><fieldset><legend>الصلوات اللي تحب تحجز وقتها</legend><div class="calendar-prayers"></div></fieldset></details><p id="calendarSavedHint" class="settings-hint"></p><div id="calendarPreview" class="settings-timing-summary" aria-live="polite"></div><p class="settings-hint">ده ملف ثابت، مش مزامنة. تغيير المكان أو المدد في رفيق مش هيعدّل المواعيد المستوردة. إعادة استيراد نفس الفترة ممكن تكرّر المواعيد.</p><button id="exportPrayerCalendar" type="button" class="stitch-control">صدّر ملف التقويم</button><p id="calendarExportStatus" class="settings-hint" role="status"></p><p id="calendarExportPath" class="settings-hint" dir="ltr" hidden></p><details class="calendar-import-help"><summary>أستورد الملف إزاي؟</summary><p>في تقويم جوجل: افتح الإعدادات ثم «الاستيراد والتصدير»، واختار الملف والتقويم المطلوب. في أوتلوك: استخدم استيراد ملف تقويم، أو «إضافة تقويم» ثم التحميل من ملف، حسب نسختك.</p><p>اختار التقويم اللي الآخرين بيراجعوا تفرغك منه، واتأكد بعد الاستيراد إن موعد الصلاة ظاهر «مشغول». ظهورك مشغول يعتمد على إعدادات مشاركة التقويم وأداة الحجز عندك.</p><p>لو هتستبدل نفس الفترة، راجع مواعيد رفيق المستوردة قبل كده لتجنّب التكرار؛ الملف مش بيحذف أو يحدّث القديم تلقائيًا.</p></details>';
 panel.prepend(section);
 const start=section.querySelector<HTMLInputElement>('#calendarStartDate')!,include=section.querySelector<HTMLInputElement>('#calendarIncludeWindDown')!,preview=section.querySelector<HTMLElement>('#calendarPreview')!,hint=section.querySelector<HTMLElement>('#calendarSavedHint')!,status=section.querySelector<HTMLElement>('#calendarExportStatus')!,download=section.querySelector<HTMLButtonElement>('#exportPrayerCalendar')!;
 const days=section.querySelector<HTMLInputElement>('#calendarDays')!,visibility=section.querySelector<HTMLSelectElement>('#calendarVisibility')!,titleMode=section.querySelector<HTMLSelectElement>('#calendarTitleMode')!,customTitle=section.querySelector<HTMLInputElement>('#calendarCustomTitle')!,customRow=section.querySelector<HTMLElement>('#calendarCustomTitleRow')!,path=section.querySelector<HTMLElement>('#calendarExportPath')!;let saving=false;
 const checks=(obligatoryPrayers as Salah[]).map(prayer=>{const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=prayer;input.checked=true;input.setAttribute('aria-label','تصدير صلاة '+prayerNames[prayer]);label.append(input,document.createTextNode(prayerNames[prayer]));section.querySelector('.calendar-prayers')!.append(label);input.onchange=()=>{signature='';status.textContent='';update()};return input});
 start.value=dayKey(access().now,access().config.timeZone);
 const windowMode=section.querySelector<HTMLSelectElement>('#calendarWindow')!;
 const customWindowFields=section.querySelector<HTMLElement>('#calendarWindowFields')!;
 const before=section.querySelector<HTMLInputElement>('#calendarBefore')!,after=section.querySelector<HTMLInputElement>('#calendarAfter')!;
 let signature='';
 const options=()=>({startDate:start.value,prayers:checks.filter(c=>c.checked).map(c=>c.value as Salah),includeWindDown:include.checked,days:days.valueAsNumber,visibility:visibility.value as CalendarVisibility,titleMode:titleMode.value as CalendarTitleMode,customTitle:customTitle.value,customWindow:windowMode.value==='custom'?{before:before.valueAsNumber,after:after.valueAsNumber}:undefined});
 const create=()=>{const v=access();return buildPrayerCalendar(v.config,v.now,options())};
 function update(){customWindowFields.hidden=windowMode.value!=='custom';include.closest('label')!.hidden=!customWindowFields.hidden;customRow.hidden=titleMode.value!=='custom';const v=access(),today=dayKey(v.now,v.config.timeZone);start.min=today;start.max=shiftDate(today,90);hint.textContent=JSON.stringify(v.config)!==JSON.stringify(v.draft)?'عندك تعديلات غير محفوظة؛ احفظ التفضيلات الأول لو عايزها تدخل في التصدير.':'التصدير من الإعدادات المحفوظة، من غير سجل صلواتك أو إحداثيات مكانك.';
  const next=JSON.stringify([v.config,Math.floor(+v.now/60000),options(),v.demo]);if(next===signature)return;signature=next;
  try{if(v.demo)throw Error('اخرج من تجربة المسار علشان تصدّر المواقيت الفعلية.');const calendar=create();if(!calendar.blocks.length)throw Error('مفيش مواعيد متاحة للاختيارات دي.');const date=(value:string)=>new Intl.DateTimeFormat('ar-EG',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}).format(new Date(value+'T12:00:00Z'));
   const summary=document.createElement('p');
   summary.className='calendar-preview-summary';
   summary.textContent=`من ${date(calendar.startDate)} إلى ${date(calendar.endDate)} · ${calendar.blocks.length.toLocaleString('ar-EG')} موعد بحالة «مشغول»`;

   const table=document.createElement('table');
   table.className='calendar-preview-table';
   table.createCaption().textContent='أول حجز لكل صلاة';
   const headings=table.createTHead().insertRow();
   for(const label of ['الصلاة','التاريخ','البداية','النهاية','المدة']){
     const heading=document.createElement('th');
     heading.scope='col';
     heading.textContent=label;
     headings.append(heading);
   }
   const rows=table.createTBody();
   const dayFormat=new Intl.DateTimeFormat('ar-EG',{timeZone:calendar.timeZone,day:'numeric',month:'long'});
   for(const check of checks.filter(check=>check.checked)){
     const block=calendar.blocks.find(block=>block.prayer===check.value);
     if(!block)continue;
     const row=rows.insertRow();
     const name=document.createElement('th');
     name.scope='row';
     name.textContent=prayerNames[block.prayer];
     row.append(name);
     const duration=((+block.end - +block.start) / 60000).toLocaleString('ar-EG');
     for(const value of [dayFormat.format(block.start),formatClock(block.start,v.config),formatClock(block.end,v.config),duration+' دقيقة']){
       row.insertCell().textContent=value;
     }
   }
   preview.replaceChildren(summary,table);
   if(calendar.startDate===today){
     const note=document.createElement('p');
     note.className='calendar-preview-note';
     note.textContent='مواعيد النهارده اللي انتهت مش هتدخل في الملف.';
     preview.append(note);
   }
   download.disabled=saving;
  }catch(error){download.disabled=true;preview.textContent=error instanceof Error?error.message:'تعذّر تجهيز معاينة التقويم.'}
 }
 const changed=()=>{signature='';status.textContent='';path.hidden=true;update()};start.onchange=include.onchange=visibility.onchange=titleMode.onchange=changed;windowMode.onchange=changed;days.oninput=customTitle.oninput=before.oninput=after.oninput=changed;
 download.onclick=async()=>{update();if(download.disabled||saving)return;saving=true;download.disabled=true;path.hidden=true;status.textContent='بنجّهز ملف التقويم…';try{const v=access(),calendar=create();let id=localStorage.getItem(calendarIdKey);if(id===null){id=crypto.randomUUID();localStorage.setItem(calendarIdKey,id)}const content=serializePrayerCalendar(calendar,id,v.now),result=await saveCalendarFile(content,calendar);const count=calendar.blocks.length.toLocaleString('ar-EG');if(result.browserDownload){status.textContent=`تم تجهيز ${count} موعد. هتلاقي الملف في تنزيلات المتصفح.`}else{path.textContent=result.path||'';path.hidden=!result.path;status.textContent=result.folderOpened?`حفظنا ملف فيه ${count} موعد، وفتحنا مكانه في التنزيلات.`:`حفظنا ملف فيه ${count} موعد، لكن تعذّر فتح المجلد تلقائيًا. مكان الملف ظاهر تحت.`}}catch{status.textContent='تعذّر حفظ ملف التقويم. لم نغيّر إعداداتك؛ حاول مرة تانية.'}finally{saving=false;signature='';update()}};
 update();return update;
}
