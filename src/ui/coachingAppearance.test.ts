import {it,expect,afterEach,vi} from 'vitest';
import {availableBubbleShapes,availableBubbleMotions,bubbleFrames,readCoachingAppearance,bubbleMotionDuration,reduceBubbleMotion} from './coachingAppearance';
afterEach(()=>localStorage.clear());
it('defaults to approved note and side, preserving older preferences without migration',()=>{expect(readCoachingAppearance()).toEqual({shape:'note',motion:'side'});localStorage.setItem('rafeeq.coachingAppearance',JSON.stringify({shape:'bad',motion:'bad'}));expect(readCoachingAppearance()).toEqual({shape:'note',motion:'side'});expect(bubbleMotionDuration).toBe(1440)});
it('keeps selected shapes and motion and only uses a gentle fade for reduced motion',()=>{localStorage.setItem('rafeeq.coachingAppearance',JSON.stringify({shape:'lit',motion:'soft'}));expect(readCoachingAppearance()).toEqual({shape:'note',motion:'side'});expect(JSON.parse(localStorage.getItem('rafeeq.coachingAppearance')!)).toEqual({shape:'lit',motion:'soft'});expect(bubbleFrames('side',false,false)[0]).toMatchObject({opacity:1,clipPath:'inset(0 0 0 100% round 11px)'});expect(bubbleFrames('reveal',true,false)[0].clipPath).toContain('100%');expect(bubbleFrames('side',false,true)).toEqual([{opacity:0},{opacity:1}])});

it('keeps the approved bubble motion active regardless of Windows motion flags',()=>{
 vi.stubGlobal('matchMedia',()=>({matches:true}));expect(reduceBubbleMotion()).toBe(false);localStorage.setItem('rafeeq.config',JSON.stringify({strictForceMotion:true}));expect(reduceBubbleMotion()).toBe(false);localStorage.removeItem('rafeeq.config');localStorage.setItem('rafeeq.coachingAppearance',JSON.stringify({forceMotion:true}));expect(reduceBubbleMotion()).toBe(false);vi.unstubAllGlobals();
});

it('offers only three approved shapes and two motions while preserving experimental code',()=>{expect(Object.keys(availableBubbleShapes)).toEqual(['note','strip','speech']);expect(Object.keys(availableBubbleMotions)).toEqual(['side','reveal']);expect(bubbleFrames('soft',false,false)[0]).toHaveProperty('--reveal')});

it('does not disable animation without an operating system reduced-motion request',()=>{vi.stubGlobal('matchMedia',()=>({matches:false}));try{expect(reduceBubbleMotion()).toBe(false)}finally{vi.unstubAllGlobals()}});
