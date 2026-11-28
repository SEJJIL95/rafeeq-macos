import {it,expect,vi} from 'vitest';
import {readSettingsImport,maxSettingsImportBytes} from './settingsImport';
import {defaultCompanionConfig,validConfig} from './companionModel';
const file=(text:string)=>({size:new TextEncoder().encode(text).length,text:async()=>text} as File);
it('accepts a current settings export for review without writing storage',async()=>{const raw=JSON.stringify(defaultCompanionConfig),before=localStorage.getItem('rafeeq.config');expect(validConfig(await readSettingsImport(file(raw)))).toMatchObject(defaultCompanionConfig);expect(localStorage.getItem('rafeeq.config')).toBe(before)});
it('rejects oversized and empty files before reading their contents',async()=>{const text=vi.fn();for(const size of [0,maxSettingsImportBytes+1])await expect(readSettingsImport({size,text} as unknown as File)).rejects.toThrow();expect(text).not.toHaveBeenCalled()});
it('rejects malformed, excessively nested and prototype-shaped data',async()=>{for(const raw of ['bad','[]','null','{"__proto__":{"polluted":true}}','{"version":1,"extra":{"constructor":{}}}',JSON.stringify({nested:JSON.parse('['.repeat(14)+'0'+']'.repeat(14))})])await expect(readSettingsImport(file(raw))).rejects.toThrow();expect(({} as Record<string,unknown>).polluted).toBeUndefined()});
