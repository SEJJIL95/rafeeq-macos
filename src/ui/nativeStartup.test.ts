import integrationCapability from '../../src-tauri/capabilities/main-integrations.json';
import {afterEach,it,expect,vi} from 'vitest';
import {syncAutostart,readStartupStatus} from './nativeStartup';
const {invoke}=vi.hoisted(()=>({invoke:vi.fn()}));vi.mock('@tauri-apps/api/core',()=>({invoke}));
afterEach(()=>invoke.mockReset());
it('reads status through a read-only command without requesting a registry change',async()=>{const status={temporary:true,enabled:true,registeredHere:false};invoke.mockResolvedValue(status);expect(await readStartupStatus()).toEqual(status);expect(invoke).toHaveBeenCalledExactlyOnceWith('startup_status')});
it('routes an explicit startup request only through the guarded native command',async()=>{invoke.mockResolvedValue(undefined);await syncAutostart(true);expect(invoke).toHaveBeenCalledExactlyOnceWith('sync_startup_setting',{desired:true})});
it('returns a refused temporary-location request instead of falling back to plugin enable',async()=>{invoke.mockRejectedValue('فك الضغط أولًا');await expect(syncAutostart(true)).rejects.toBe('فك الضغط أولًا');expect(invoke).toHaveBeenCalledTimes(1)});
it('allows an explicit disable request through the same guarded main-window command',async()=>{invoke.mockResolvedValue(undefined);await syncAutostart(false);expect(invoke).toHaveBeenCalledExactlyOnceWith('sync_startup_setting',{desired:false})});

it('does not grant frontend direct startup enable or disable permissions',()=>{expect(integrationCapability.windows).toEqual(['main']);expect(integrationCapability.permissions).toContain('autostart:allow-is-enabled');expect(integrationCapability.permissions).not.toContain('autostart:default');expect(integrationCapability.permissions).not.toContain('autostart:allow-enable');expect(integrationCapability.permissions).not.toContain('autostart:allow-disable')});
