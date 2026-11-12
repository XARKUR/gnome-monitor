import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import {refreshDiscovery, getMountedDiskEntries} from '../src/services/runtime.js';

function assert(condition, message) {
    if (!condition) throw new Error(message);
}
const mounts = '/dev/test-disk /media/a\\040b ext4 rw 0 0\n' +
               'tmpfs /run tmpfs rw 0 0\n';
const fixture = async path => new TextEncoder().encode(path === '/proc/self/mounts' ? mounts : '');
await refreshDiscovery(null, fixture);
let entries = getMountedDiskEntries();
assert(entries.length === 1, 'Non-disk mount was included');
assert(entries[0].mountPoint === '/media/a b', 'Mount escapes were not decoded');

// Publish no late result after disable/cancellation.
const cancellable = new Gio.Cancellable();
cancellable.cancel();
let rejected = false;
try {
    await refreshDiscovery(cancellable, async () => new TextEncoder().encode(''));
} catch (_) {
    rejected = true;
}
assert(rejected, 'Cancelled discovery must reject');
assert(getMountedDiskEntries().length === 1, 'Cancelled discovery overwrote the good snapshot');
// An older, slower scan must never overwrite a newer completed scan.
let releaseOld;
const old = refreshDiscovery(null, path => path === '/proc/self/mounts' ?
    new Promise(resolve => {releaseOld = resolve;}) : Promise.resolve(new TextEncoder().encode('')));
await refreshDiscovery(null, fixture);
releaseOld(new TextEncoder().encode(''));
await old;
assert(getMountedDiskEntries().length === 1, 'Stale discovery replaced a newer snapshot');
await refreshDiscovery(null, async () => {throw new Error('not available');});
assert(getMountedDiskEntries().length === 0, 'Missing procfs should yield no mounted disks');
// Read-only native discovery: never invoke nvidia-smi or change system settings.
await refreshDiscovery();
assert(Array.isArray(getMountedDiskEntries()), 'Native async discovery failed');
console.log('Async discovery tests passed: mount parsing, cancellation, missing files and native read-only discovery.');
