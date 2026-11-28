const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function versionParts(version: string) {
  if (!versionPattern.test(version)) throw new Error('Invalid release version');
  const parts = version.split('.').map(Number);
  if (!parts.every(Number.isSafeInteger)) throw new Error('Invalid release version');
  return parts;
}

export async function findWindowsUpdate(endpoint: string, installedVersion: string) {
  const response = await fetch(endpoint, {
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Release information unavailable');
  const release: unknown = await response.json();
  if (typeof release !== 'object' || !release || !('version' in release) || typeof release.version !== 'string') {
    throw new Error('Invalid release information');
  }
  const available = versionParts(release.version);
  const installed = versionParts(installedVersion);
  const difference = available.map((part, index) => part - installed[index]).find(part => part !== 0) ?? 0;
  return difference > 0 ? release.version : null;
}
