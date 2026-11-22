import {normalizeGpuName} from './gpuNames.js';

// DRM card numbers are enumeration slots, not hardware identities.
export function sysfsGpuIdentity(vendor, card, deviceLink) {
  const address = (deviceLink ?? '').replace(/\/$/, '').split('/').pop();
  const pciAddress = /^[0-9a-f]{4}:[0-9a-f]{2}:[0-9a-f]{2}\.[0-7]$/i.test(address)
    ? address.toLowerCase() : null;
  return {
    device: pciAddress ? `${vendor}:pci:${pciAddress}` : `${vendor}:${card}`,
    pciAddress,
    metricBasePath: pciAddress ? `/sys/bus/pci/devices/${pciAddress}` : null,
  };
}

export function resolveSavedGpu(entry, descriptors) {
  const legacy = /^(amd|intel):card\d+$/.exec(entry.device ?? '');
  if (!legacy)
    return descriptors.find(gpu => gpu.device === entry.device) ?? null;

  // A legacy card number may now name a different adapter. Migrate only if the
  // saved hardware name (never the editable label) uniquely identifies a GPU.
  const name = typeof entry.name === 'string' ? normalizeGpuName(entry.name) : '';
  const deviceId = /^(?:AMD|Intel) GPU (0x[0-9a-f]{4})$/i.exec(name)?.[1]?.toLowerCase();
  const candidates = descriptors.filter(gpu => gpu.device.startsWith(legacy[1]+':') &&
    (deviceId ? gpu.deviceId?.toLowerCase() === deviceId :
      name && name === normalizeGpuName(gpu.name)));
  return candidates.length === 1 ? candidates[0] : null;
}

export function migrateGpuEntries(entries, descriptors) {
  const matches = entries.map(entry => resolveSavedGpu(entry, descriptors));
  return entries.map((entry, i) => {
    const match = matches[i];
    // Do not merge preferences from two old entries into one adapter.
    if (!match || matches.filter(gpu => gpu?.device === match.device).length !== 1)
      return entry;
    const updated = {...entry, device: match.device, name: match.name};
    if ('displayName' in entry && (!entry.displayName || entry.displayName === entry.name))
      updated.displayName = match.name;
    return updated;
  });
}

export function migrateGpuSettings(settings, descriptors) {
  for (const [key, type] of [
    ['gpudeviceslist', 'gpu'],
    ['thermalgputemperaturedeviceslist', 'thermal-gpu'],
  ]) {
    const values = settings.get_strv(key);
    const entries = values.map(value => {
      try {
        const entry = JSON.parse(value);
        return entry?.version === 2 && entry.type === type ? entry : null;
      } catch (_) {
        return null;
      }
    });
    const valid = entries.filter(Boolean);
    const migrated = migrateGpuEntries(valid, descriptors);
    let index = 0;
    const updated = entries.map((entry, i) => {
      if (!entry) return values[i];
      const replacement = migrated[index++];
      return JSON.stringify(entry) === JSON.stringify(replacement)
        ? values[i] : JSON.stringify(replacement);
    });
    if (updated.some((value, i) => value !== values[i]))
      settings.set_strv(key, updated);
  }
}
