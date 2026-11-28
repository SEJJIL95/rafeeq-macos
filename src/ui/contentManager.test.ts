import {it,expect,afterEach} from 'vitest';
import {openContentManager} from './contentManager';
import {coachingItems,coachingPool,pickCoachingMessage} from './coachingContent';
import {reflectionItems,dailyReflection} from '../core/dailyContent';
import {defaultCompanionConfig} from '../core/companionModel';
import {readContentLibrary,saveContentLibrary} from '../core/contentLibrary';
const q=<T extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<T>(s)!;
const click=(s:string)=>q<HTMLButtonElement>(s).click();
const input=(label:string,value:string)=>{const e=q<HTMLInputElement>(`[aria-label="${label}"]`);e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}))};
afterEach(()=>{document.querySelector<HTMLButtonElement>('[data-action="cancel"]')?.click();document.body.replaceChildren();localStorage.clear()});
it('keeps original text intact, cancels visibility edits, saves exclusion and restores it',()=>{
 openContentManager('coaching');click('.content-manager-list button');click('[aria-label="إظهار هذا النص"]');click('[data-action="cancel"]');expect(coachingPool('intention')).toContain(coachingItems[0].text);
 openContentManager('coaching');click('.content-manager-list button');expect(q<HTMLTextAreaElement>('[aria-label="نص المحتوى"]').readOnly).toBe(true);click('[aria-label="إظهار هذا النص"]');click('[data-action="save"]');expect(coachingPool('intention')).not.toContain(coachingItems[0].text);
 openContentManager('coaching');click('.content-manager-list button');click('[aria-label="إظهار هذا النص"]');click('[data-action="save"]');expect(coachingPool('intention')).toContain(coachingItems[0].text);
});
it('adds, edits and deletes personal messages with cancellation isolated from stored data',()=>{
 openContentManager('coaching');click('[data-action="add"]');input('نص المحتوى','رسالة خاصة');click('[data-action="save"]');expect(coachingPool('intention')).toContain('رسالة خاصة');expect(coachingPool('prepare')).not.toContain('رسالة خاصة');
 const id=readContentLibrary('coaching').custom[0].id;openContentManager('coaching');click(`[data-content-id="${id}"]`);input('نص المحتوى','تعديل محفوظ');click('[data-action="save"]');expect(coachingPool('intention')).toContain('تعديل محفوظ');
 openContentManager('coaching');click(`[data-content-id="${id}"]`);click('[data-action="delete"]');click('[data-action="cancel"]');expect(coachingPool('intention')).toContain('تعديل محفوظ');
 openContentManager('coaching');click(`[data-content-id="${id}"]`);click('[data-action="delete"]');click('[data-action="save"]');expect(coachingPool('intention')).not.toContain('تعديل محفوظ');
});
it('requires a source for personal verses and uses the selected reflection category',()=>{
 openContentManager('reflection');click('[data-action="add"]');input('نص المحتوى','نص آية للتجربة');click('[data-action="save"]');expect(document.querySelector('[role="dialog"]')).not.toBeNull();expect(readContentLibrary('reflection').custom).toHaveLength(0);input('مصدر المحتوى','سورة ورقم آية — اختبار');click('[data-action="save"]');expect(readContentLibrary('reflection').custom[0].group).toBe('verse');
 saveContentLibrary('reflection',{...readContentLibrary('reflection'),disabled:reflectionItems.map(r=>r.id)});const result=dailyReflection(new Date(),{...defaultCompanionConfig,reflectionKind:'verse'});expect(result.text).toBe('نص آية للتجربة');expect(result.source).toContain('اختبار');
});
it('does not silently reactivate disabled originals when a pool is empty',()=>{
 saveContentLibrary('coaching',{disabled:coachingItems.filter(r=>r.group==='near').map(r=>r.id),custom:[]});expect(pickCoachingMessage('near',new Set())).toBeNull();saveContentLibrary('reflection',{disabled:reflectionItems.map(r=>r.id),custom:[]});expect(dailyReflection(new Date(),defaultCompanionConfig).text).toContain('متوقف');
});
it('preserves edits when selecting another entry and renders user text safely',()=>{
 openContentManager('coaching');click('[data-action="add"]');input('نص المحتوى','<img src=x onerror=alert(1)>');click('.content-manager-list button');click('[data-action="save"]');expect(readContentLibrary('coaching').custom[0].text).toContain('<img');openContentManager('coaching');expect(document.querySelector('.content-manager-list img')).toBeNull();
});
it('restores focus and background interactivity on Escape without saving',()=>{
 const button=document.createElement('button');document.body.append(button);button.focus();openContentManager('reflection');expect(button.inert).toBe(true);q('[role="dialog"]').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));expect(button.inert).toBe(false);expect(document.activeElement).toBe(button);expect(readContentLibrary('reflection').custom).toEqual([]);
});

it('temporarily yields to the final prayer screen and resumes its unsaved draft',()=>{
 openContentManager('coaching');click('[data-action="add"]');input('نص المحتوى','مسودة محفوظة بالنافذة');window.dispatchEvent(new CustomEvent('rafeeq-final-blocking',{detail:true}));expect(q('.content-manager-backdrop').style.display).toBe('none');expect(readContentLibrary('coaching').custom).toHaveLength(0);window.dispatchEvent(new CustomEvent('rafeeq-final-blocking',{detail:false}));expect(q('.content-manager-backdrop').style.display).toBe('');expect(q<HTMLTextAreaElement>('[aria-label="نص المحتوى"]').value).toBe('مسودة محفوظة بالنافذة');click('[data-action="cancel"]');expect(readContentLibrary('coaching').custom).toHaveLength(0);
});
