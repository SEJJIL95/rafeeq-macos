export function settingsPreviewIcon(heading:HTMLElement,button:HTMLButtonElement,label:string){
 const wrapper=document.createElement('span');wrapper.className='settings-icon-action';
 const hint=document.createElement('span');hint.id=button.id+'Hint';hint.className='settings-icon-hint';hint.setAttribute('role','tooltip');hint.textContent=label;
 button.type='button';button.className='stitch-control settings-icon-control';button.setAttribute('aria-label',label);button.setAttribute('aria-describedby',hint.id);button.title=label;
 button.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 11 7-11 7V5Z"/></svg>';
 button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation()});wrapper.append(button,hint);
 if(heading.tagName==='SUMMARY'){heading.classList.add('settings-preview-summary');heading.append(wrapper)}else{const row=document.createElement('div');row.className='settings-section-heading';heading.before(row);row.append(heading,wrapper)}
}
