import {it,expect} from 'vitest';
import config from '../../src-tauri/tauri.conf.json';
const policy=config.app.security.csp;
it('keeps production script execution local and rejects unsafe fallbacks',()=>{
 expect(policy).not.toBeNull();
 for(const [name,value] of Object.entries(policy)){
  if(name.startsWith('script-src')){expect(value).not.toMatch(/unsafe-inline|unsafe-eval|data:|blob:|https?:|\*/)}
 }
 expect(policy['default-src']).toBe("'none'");expect(policy['script-src']).toBe("'self'");expect(policy['object-src']).toBe("'none'");expect(policy['frame-src']).toBe("'none'");expect(policy['base-uri']).toBe("'none'");
 expect(config.app.security).not.toHaveProperty('dangerousDisableAssetCspModification');
});
it('limits production connections to IPC, geocoding, and the Windows release endpoint, with dev HMR isolated',()=>{
 const sources=policy['connect-src'].split(/\s+/);expect(sources).toContain('ipc:');expect(sources).toContain('http://ipc.localhost');expect(sources).toContain('https://ipc.localhost');
 expect(sources.filter(s=>s.startsWith('https://')&&!s.endsWith('ipc.localhost'))).toEqual(['https://geocoding-api.open-meteo.com','https://rafeeq.sinaitechventures.com/latest-windows.json']);expect(sources).not.toContain("'self'");expect(policy['connect-src']).not.toMatch(/127\.0\.0\.1|ws:|wss:|\*/);expect(config.app.security.devCsp['connect-src']).toContain('ws://127.0.0.1:5173');
});
it('retains local media, uploaded images and dynamic style compatibility without allowing script blobs',()=>{
 for(const key of ['img-src','media-src'] as const){expect(policy[key].split(' ')).toEqual(expect.arrayContaining(["'self'",'data:','blob:']))}
 expect(policy['font-src']).toContain("'self'");expect(policy['style-src-attr']).toBe("'unsafe-inline'");expect(policy['script-src']).not.toMatch(/data:|blob:/);
});

it('permits only the two fixed new community destinations and rejects lookalike or arbitrary URLs',()=>{
 const allowed=new RegExp(config.plugins.shell.open);
 for(const url of ['https://rafeeq.sinaitechventures.com/','https://viaform.xyz/f/3aVHKqKtoxLh','https://www.facebook.com/Rafeeq.stv','https://www.google.com/maps','https://www.linkedin.com/in/kareem-selim'])expect(allowed.test(url)).toBe(true);
 for(const url of ['https://viaform.xyz/f/other','https://www.facebook.com/other','https://www.facebook.com/Rafeeq.stv.evil.test','https://evil.test/https://www.facebook.com/Rafeeq.stv','file:///C:/Windows/System32/cmd.exe','https://example.com'])expect(allowed.test(url)).toBe(false);
});
