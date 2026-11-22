import {buildSysfsGpuDisplay, parseGpuSmiOutput} from '../src/runtime/gpu.js';
function assert(condition, message) { if (!condition) throw new Error(message); }
const GiB=1024**3;
const gpu={device:'fixture', memoryTotalBytes:24*GiB, memoryUsedBytes:23.5*GiB, usagePercent:100};
const options={memoryMonitor:'used',memoryUnitType:'numeric',temperatureUnit:'c'};
for (const base of ['decimal','binary']) {
  const entry=buildSysfsGpuDisplay([gpu],{...options,memoryScaleBase:base})[0];
  assert(entry.memoryValue===23.5 && entry.memoryUnit==='GiB','Default VRAM display must use GiB independently of the global base');
}
const full=buildSysfsGpuDisplay([{...gpu,memoryUsedBytes:24*GiB}],options)[0];
assert(full.memoryValue===24 && full.memoryUnit==='GiB','24 GiB must not be inflated to decimal GB');
const free=buildSysfsGpuDisplay([gpu],{...options,memoryMonitor:'free'})[0];
assert(free.memoryValue===0.5 && free.memoryUnit==='GiB','Free VRAM must use the same IEC conversion');
const percent=buildSysfsGpuDisplay([gpu],{...options,memoryUnitType:'perc'})[0];
assert(percent.memoryValue===100*23.5/24 && percent.memoryUnit==='%','Percentage mode changed with the unit base');
const small={...gpu,memoryUsedBytes:0.5*GiB};
const explicit=buildSysfsGpuDisplay([small],{...options,memoryUnitMeasure:'g'})[0];
assert(explicit.memoryValue===0.5 && explicit.memoryUnit==='GiB','Explicit GiB must also work below 1 GiB');
const automatic=buildSysfsGpuDisplay([small],{...options,memoryUnitMeasure:'auto'})[0];
assert(automatic.memoryValue===512 && automatic.memoryUnit==='MiB','Automatic mode must label IEC units correctly');
const missing=buildSysfsGpuDisplay([{...gpu,memoryUsedBytes:null}],options)[0];
assert(missing.memoryValue===null && missing.memoryUnit==='GiB','Unavailable VRAM must not fall back to a misleading SI label');
const nvidia=parseGpuSmiOutput('GPU-fixture, 24576, 24064, 512, 100, 60',options)[0];
assert(nvidia.memoryValue===23.5 && nvidia.memoryUnit==='GiB','NVIDIA MiB source must use the same GiB display as sysfs');
console.log('GPU unit tests passed: used/free VRAM, 24 GiB capacity, SI isolation, missing data, automatic units and NVIDIA parity.');
