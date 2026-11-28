import {selectDailyReflection} from './dailyReflectionSelection';
import {activeContent} from './contentLibrary';
import {dayKey,type CompanionConfig} from './companionModel';
export const reflections=[
 {kind:'verse',text:'إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا',source:'سورة النساء · ١٠٣',note:'اترك للشغل نقطة ترجع لها، وللصلاة مساحة تحضر فيها.'},
 {kind:'thought',text:'احفظ نقطة ترجع لها، ثم خذ وقتك للانتقال بهدوء.',source:'خاطرة من رفيق',note:'وقفة صغيرة تساعدك تبدأ الخطوة التالية بوضوح.'},
 {kind:'thought',text:'مش لازم تنهي كل شيء قبل ما تقوم؛ يكفي تعرف هتكمل منين.',source:'خاطرة من رفيق',note:'اكتب آخر خطوة وصلت لها، واترك الباقي لوقت الرجوع.'},
 {kind:'verse',text:'وَأَقِمِ الصَّلَاةَ لِذِكْرِي',source:'سورة طه · ١٤',note:'اجعل بين انشغال الشغل والاستعداد لحظة تستحضر فيها نيتك.'},
 {kind:'thought',text:'الهدوء يبدأ أحيانًا بخطوة بعيدًا عن الشاشة.',source:'خاطرة من رفيق',note:'اترك لنفسك مساحة للوضوء والمشي دون استعجال.'},
 {kind:'thought',text:'رتّب ما في يدك، وخفّف ما يشغلك في الخطوة الجاية.',source:'خاطرة من رفيق',note:'قائمة قصيرة للرجوع أوضح من محاولة إنهاء كل المهام.'},
 {kind:'verse',text:'وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ',source:'سورة البقرة · ٤٥',note:'خذ خطوة هادئة الآن، وارجع لشغلك بخطوة واضحة بعدها.'},
 {kind:'thought',text:'كل وقفة فرصة ترجع بعدها وأنت أوضح في مقصدك.',source:'خاطرة من رفيق',note:'حافظ على وقت الانتقال كما تحافظ على وقت العمل.'},
 {kind:'thought',text:'ابدأ الاستعداد قبل ما يتحول الوقت إلى استعجال.',source:'خاطرة من رفيق',note:'خطوة بسيطة في وقتها تترك مساحة لبقية الخطوات.'},
 {kind:'thought',text:'شغلك يستناك عند النقطة اللي حفظتها.',source:'خاطرة من رفيق',note:'احفظ ملفاتك وملاحظة صغيرة بما ستكمله.'},
 {kind:'thought',text:'خلّي وقت الصلاة حاضرًا في ترتيب يومك.',source:'خاطرة من رفيق',note:'المساحة المحجوزة تشمل استعدادك وطريقك ووقت الرجوع.'},
 {kind:'thought',text:'راجع نيتك، وخذ الخطوة التالية بسكينة.',source:'خاطرة من رفيق',note:'المطلوب الآن خطوة واحدة واضحة، وليس إنهاء اليوم كله.'},
 {kind:'verse',text:'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',source:'سورة الرعد · ٢٨ (مقتطف)',note:'اترك مساحة للحضور بين انشغال الشغل والخطوة التالية.'},
 {kind:'verse',text:'قَدْ أَفْلَحَ الْمُؤْمِنُونَ ۝ الَّذِينَ هُمْ فِي صَلَاتِهِمْ خَاشِعُونَ',source:'سورة المؤمنون · ١–٢',note:'وقفة قصيرة تستحضر فيها نيتك قبل أن تقوم.'},
 {kind:'verse',text:'إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنْكَرِ',source:'سورة العنكبوت · ٤٥ (مقتطف)',note:'احفظ ما في يدك، وخذ خطوتك للاستعداد.'},
 {kind:'verse',text:'وَأْمُرْ أَهْلَكَ بِالصَّلَاةِ وَاصْطَبِرْ عَلَيْهَا',source:'سورة طه · ١٣٢ (مقتطف)',note:'امنح وقت الصلاة مكانه في ترتيب يومك.'},
] as const;
export const reflectionItems=reflections.map((r,index)=>({id:`reflection:${index<14?index:index+1}`,group:r.kind,...r}));
export function dailyReflection(now:Date,c:CompanionConfig,temporary=false,shuffle=false){const pool=activeContent('reflection',reflectionItems).filter(r=>c.reflectionKind==='mixed'||r.group===c.reflectionKind).map(r=>({...r,kind:r.group as 'verse'|'thought',source:r.source||(r.custom?'من إضافاتك':'خاطرة من رفيق'),note:r.note||''}));const index=Math.floor(Date.parse(dayKey(now,c.timeZone)+'T00:00:00Z')/86400000);const selected=pool.length?selectDailyReflection(pool.map(r=>r.id),dayKey(now,c.timeZone),c.reflectionKind,temporary,shuffle):undefined;return {...(pool.length?pool.find(r=>r.id===selected)!:{id:'',kind:'thought' as const,text:'محتوى وقفة التأمل متوقف من اختياراتك.',source:'إدارة وقفة التأمل',note:'فعّل نصًا أو أضف محتوى لعرضه هنا.'}),theme:c.varyBackgrounds?((index%3)+3)%3:0}}
const messages={
 early:['احفظ نقطة ترجع لها، وجهّز نفسك للوضوء والخروج.','اكتب آخر خطوة في شغلك؛ اقترب وقت الاستعداد للمسجد.','اترك ملفاتك محفوظة، وخذ مساحة هادئة للانتقال للصلاة.','رتّب ما في يدك الآن، علشان تقوم من غير استعجال.'],
 prepare:['حان وقت القيام والوضوء؛ خطوتك التالية تبدأ الآن.','اترك الشاشة عند نقطة محفوظة واستعد للذهاب للمسجد.','ابدأ الاستعداد الآن لتترك وقتًا كافيًا للطريق.','خذ خطوتك للوضوء، وخلّي وقت الطريق حاضرًا في بالك.'],
 leave:['وقت المغادرة اقترب؛ راجع آخر موعد للحاق بالإقامة.','انتهى وقت الاستعداد؛ خذ طريقك للمسجد بهدوء.','الخطوة التالية هي الخروج؛ الوقت المتبقي ظاهر أمامك.','تحرّك للمسجد الآن، وراجع وقت الإقامة التقديري.'],
 snoozed:['رجع التذكير بعد التأجيل؛ حان وقت مراجعة خطوتك التالية.','خلص وقت التأجيل؛ احفظ ما في يدك وابدأ الاستعداد.','التذكير رجع لك؛ راجع وقت المغادرة قبل تأجيل جديد.','بعد التأجيل، خد الخطوة التالية الآن مع مراعاة آخر وقت للاستعداد.'],
};
export function reminderContent(key:string,phase:string,count:number,c:CompanionConfig){const index=[...key].reduce((sum,ch)=>sum+ch.charCodeAt(0),0)+count;const pool=count>0?messages.snoozed:phase==='free'||phase==='wind-down'?messages.early:phase==='prepare'?messages.prepare:messages.leave;return {text:pool[c.varyMessages?index%pool.length:0],theme:c.varyBackgrounds?index%3:0}}
