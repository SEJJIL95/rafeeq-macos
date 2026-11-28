import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {act} from 'react';import {createRoot,type Root} from 'react-dom/client';
import {useManualAudio} from './ManualAudio';
const {getTrack,play,pause}=vi.hoisted(()=>({getTrack:vi.fn(),play:vi.fn(),pause:vi.fn()}));
vi.mock('./personalAudio',()=>({getPersonalTrack:getTrack}));
function Harness({active=true}:{active?:boolean}){return useManualAudio({active})}
let root:Root,container:HTMLDivElement,player:{paused:boolean;play:()=>Promise<void>;pause:()=>void;onended?:()=>void};
beforeEach(()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);localStorage.setItem('rafeeq.audioSelection','one');getTrack.mockResolvedValue({id:'one',name:'اختياري',blob:new Blob(['a'])});play.mockClear();pause.mockClear();player={paused:true,play:async()=>{play();player.paused=false},pause:()=>{pause();player.paused=true}};vi.stubGlobal('Audio',function(){return player});vi.stubGlobal('URL',{createObjectURL:()=> 'blob:test',revokeObjectURL:vi.fn()});container=document.createElement('div');document.body.append(container);root=createRoot(container);act(()=>root.render(<Harness/>))});
afterEach(()=>{act(()=>root.unmount());container.remove();localStorage.clear();vi.unstubAllGlobals()});
it('never autoplays, plays only on click, pauses and stops when the countdown ends',async()=>{expect(play).not.toHaveBeenCalled();await act(async()=>container.querySelector('button')!.click());expect(play).toHaveBeenCalledTimes(1);expect(container.querySelector('button')!.getAttribute('aria-label')).toBe('إيقاف المقطع مؤقتًا');await act(async()=>container.querySelector('button')!.click());expect(player.paused).toBe(true);await act(async()=>container.querySelector('button')!.click());act(()=>root.render(<Harness active={false}/>));expect(player.paused).toBe(true);act(()=>root.render(<Harness/>));expect(play).toHaveBeenCalledTimes(2)});
