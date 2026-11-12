import {lookupPciGpuName, normalizeGpuName} from '../src/runtime/gpuNames.js';
import {resolveGpuDisplayName} from '../src/common.js';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
const database = `# Fixture: one PCI device ID shared by multiple board models.
1002  AMD
\tabcd  Example chip [Radeon RX 7700/7800 Series]
\t\t1234 1111  Gaming Radeon RX 7800 XT OC
\t\t1234 2222  Radeon RX 7700 XT
\tabce  Example APU [Radeon 760M]
\t\t1234 3333  Device 3333
8086  Intel
\t1234  Example [Arc A770]
`;
function identify(device, subsystem) {
  return lookupPciGpuName(database, {vendor: '0x1002', device,
    subsystem_vendor: '0x1234', subsystem_device: subsystem});
}
assert(identify('0xabcd', '0x1111') === 'Radeon RX 7800 XT', 'Specific subsystem model not selected');
assert(identify('0xabcd', '0x2222') === 'Radeon RX 7700 XT', 'Shared device ID confused different boards');
assert(identify('0xabce', '0x3333') === 'Radeon 760M', 'Generic motherboard name replaced the GPU model');
assert(identify('0xabcd', '0xffff') === 'Radeon RX 7700/7800 Series', 'Unknown subsystem guessed a specific board');
assert(identify('0xffff', '0xffff') === null, 'Unknown device should use the caller fallback');
assert(lookupPciGpuName('', {}) === null, 'Missing database should fall back');
assert(normalizeGpuName('TU102 [GeForce RTX 2080 Ti]') === 'GeForce RTX 2080 Ti', 'NVIDIA model normalization failed');
assert(lookupPciGpuName(database, {vendor:'8086',device:'1234'}) === 'Arc A770', 'Intel PCI model lookup failed');
assert(resolveGpuDisplayName({name:'AMD GPU 0xabcd',displayName:'AMD GPU 0xabcd'},'Radeon RX 7800 XT') === 'Radeon RX 7800 XT', 'Old automatic label did not update');
assert(resolveGpuDisplayName({name:'AMD GPU 0xabcd',displayName:'My GPU'},'Radeon RX 7800 XT') === 'My GPU', 'Custom label was lost');
console.log('GPU name tests passed: subsystem matching, new hardware, missing database and saved labels.');
