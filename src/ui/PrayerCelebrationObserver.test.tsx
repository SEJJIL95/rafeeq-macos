import {it,expect,vi} from 'vitest';
import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {PrayerCelebrationObserver} from './PrayerCelebrationObserver';
// @ts-expect-error Node test runner provides fs; application has browser-only typings.
import {readFileSync} from 'node:fs';
const bridge=readFileSync('src/ui/stitch/bridge.css','utf8');

it('keeps the celebration host out of the page height while retaining Stitch typography',()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 // Isolate the shared root rule: jsdom cannot parse all modern stylesheet layers.
 const rule=bridge.match(/\.stitch\{[^}]+\}/)?.[0];expect(rule).toBeTruthy();
 const style=document.createElement('style');style.textContent=rule!;document.head.append(style);
 const container=document.createElement('div');document.body.append(container);
 const root=createRoot(container);
 try{
  act(()=>root.render(<PrayerCelebrationObserver records={{}} demo={false}/>));
  const host=container.firstElementChild!;
  // The actual shared stylesheet gives ordinary Stitch roots a whole viewport.
  const page=document.createElement('div');page.className='stitch';container.append(page);
  expect(getComputedStyle(page).minHeight).toBe('100vh');
  expect(getComputedStyle(host).minHeight).toMatch(/^0(px)?$/);
  expect(getComputedStyle(host).fontFamily).toContain('Alexandria');
 }finally{act(()=>root.unmount());container.remove();style.remove();vi.unstubAllGlobals()}
});
