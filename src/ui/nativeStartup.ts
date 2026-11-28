import {invoke} from '@tauri-apps/api/core';
export type StartupStatus={temporary:boolean;enabled:boolean;registeredHere:boolean};
export function readStartupStatus(){return invoke<StartupStatus>('startup_status')}
// Only explicit user requests reach this guarded native command. Mounting the app never calls it.
export function syncAutostart(desired:boolean){return invoke<void>('sync_startup_setting',{desired})}
