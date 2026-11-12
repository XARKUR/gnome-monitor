import GObject from 'gi://GObject';

// Model the case where the original extension was loaded earlier in the same
// process: disabling it does not unregister its GObject types.
const UpstreamDiskElement = GObject.registerClass(class DiskElement extends GObject.Object {});
const models = await import('../src/prefs/models.js');
if (models.DiskElement.$gtype === UpstreamDiskElement.$gtype)
    throw new Error('Fork reused an upstream GObject type');
for (const name of ['DiskElement', 'ThermalElement', 'ThermalCpuElement', 'ThermalGpuElement', 'GpuElement']) {
    if (!models[name].$gtype.name.startsWith('SystemResourceMonitor'))
        throw new Error(`Model is not isolated: ${name}`);
}
const disk = new models.DiskElement('Root', '/dev/test', '', '/', true, false);
if (disk.displayName !== 'Root' || !disk.getFormattedString().includes('/dev/test'))
    throw new Error('Renamed GObject model stopped working');
console.log('GObject type isolation tests passed with a pre-registered upstream type.');
