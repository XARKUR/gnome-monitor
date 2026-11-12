// Resolve model names from the local PCI ID database, including subsystem IDs.
// Subsystems distinguish boards that share the same generic GPU device ID.
const GPU_MODEL = /\b(?:Radeon|GeForce|Quadro|RTX|GTX|RX\s+\d|Arc\s+|UHD Graphics|Iris\s+)/i;

export function normalizeGpuName(value) {
  let name = value.trim();
  for (const match of name.matchAll(/\[([^\]]+)\]/g)) {
    if (GPU_MODEL.test(match[1])) {
      name = match[1];
      break;
    }
  }
  const model = name.match(GPU_MODEL);
  if (model) name = name.slice(model.index);
  return name.replace(/\s+(?:OC(?:\s+Edition)?|Overclocked|Gaming)\s*$/i, '').trim();
}

export function lookupPciGpuName(contents, identity) {
  const id = value => (value ?? '').replace(/^0x/, '').toLowerCase();
  const vendor = id(identity.vendor);
  const device = id(identity.device);
  const subsystemVendor = id(identity.subsystem_vendor);
  const subsystemDevice = id(identity.subsystem_device);
  let currentVendor = '';
  let currentDevice = '';
  let deviceName = '';
  let subsystemName = '';
  for (const line of contents.split('\n')) {
    let match = line.match(/^([0-9a-f]{4})\s+(.+)$/i);
    if (match) {
      currentVendor = match[1].toLowerCase();
      currentDevice = '';
      continue;
    }
    match = line.match(/^\t([0-9a-f]{4})\s+(.+)$/i);
    if (match) {
      currentDevice = match[1].toLowerCase();
      if (currentVendor === vendor && currentDevice === device) deviceName = match[2];
      continue;
    }
    if (currentVendor !== vendor || currentDevice !== device) continue;
    match = line.match(/^\t\t([0-9a-f]{4})\s+([0-9a-f]{4})\s+(.+)$/i);
    if (match && match[1].toLowerCase() === subsystemVendor && match[2].toLowerCase() === subsystemDevice)
      subsystemName = match[3];
  }
  // A motherboard name or an unresolved "Device 1234" is not a GPU model.
  const selected = GPU_MODEL.test(subsystemName) ? subsystemName : deviceName;
  return selected ? normalizeGpuName(selected) : null;
}
