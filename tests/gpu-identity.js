import {sysfsGpuIdentity, migrateGpuEntries, migrateGpuSettings} from '../src/runtime/gpuIdentity.js';

function assert(value, message) { if (!value) throw new Error(message); }
const equal = (a,b,message) => assert(JSON.stringify(a)===JSON.stringify(b),message);
function descriptor(card, address, name, deviceId='0x1234', vendor='amd') {
  return {card, name, deviceId, ...sysfsGpuIdentity(vendor,card,`../../../${address}`)};
}
// Distinct model names and capacities stand in for a discrete GPU and an APU.
const discrete=descriptor('card0','0000:05:00.0','Radeon RX 7800 XT');
const integrated=descriptor('card1','0000:0f:00.0','Radeon 760M','0xabcd');
const saved=[
  {version:2,type:'gpu',device:'amd:card1',name:discrete.name,displayName:'Compute',usage:true,memory:true},
  {version:2,type:'gpu',device:'amd:card2',name:integrated.name,displayName:integrated.name,usage:false,memory:false},
];
const migrated=migrateGpuEntries(saved,[discrete,integrated]);
assert(migrated[0].device===discrete.device,'Renumbered card selected the APU instead of the saved discrete GPU');
assert(migrated[0].displayName==='Compute' && migrated[0].usage && migrated[0].memory,'Custom label or monitored metrics lost');
assert(migrated[1].device===integrated.device && !migrated[1].usage && !migrated[1].memory,'Unselected GPU preference lost');
assert(discrete.metricBasePath==='/sys/bus/pci/devices/0000:05:00.0','Telemetry must use a PCI path independent of card numbering');

const nextBoot=[{...discrete,card:'card7'},{...integrated,card:'card0'}];
equal(migrateGpuEntries(migrated,nextBoot),migrated,'A second DRM renumbering changed the saved identity');
const replacement=descriptor('card0','0000:06:00.0',discrete.name);
equal(migrateGpuEntries([migrated[0]],[replacement]),[migrated[0]],'An absent stable device was silently reassigned');
const duplicate=descriptor('card2','0000:06:00.0',discrete.name);
equal(migrateGpuEntries([saved[0]],[discrete,duplicate]),[saved[0]],'Identical adapters were guessed during legacy migration');
equal(migrateGpuEntries([{...saved[0],name:'Unknown GPU'}],[discrete,integrated]),
  [{...saved[0],name:'Unknown GPU'}],'Unknown saved hardware fell back to its stale card number');
const generic={...saved[0],name:'AMD GPU 0xabcd'};
assert(migrateGpuEntries([generic],[discrete,integrated])[0].device===integrated.device,'Unique legacy PCI device ID did not migrate');
const duplicateEntries=[saved[0],{...saved[0],device:'amd:card9'}];
equal(migrateGpuEntries(duplicateEntries,[discrete]),duplicateEntries,'Two old preferences were merged into one device');
const nvidia={version:2,type:'gpu',device:'GPU-fixture',name:'GeForce RTX 4080',usage:true};
equal(migrateGpuEntries([nvidia],[discrete]),[nvidia],'NVIDIA UUID preference changed');
assert(sysfsGpuIdentity('intel','card3','../../../0000:AF:01.0').device==='intel:pci:0000:af:01.0','Intel PCI address was not normalized');
assert(sysfsGpuIdentity('amd','card3',null).device==='amd:card3','Non-PCI fallback disappeared');
assert(sysfsGpuIdentity('amd','card3','../../../not-pci').pciAddress===null,'Non-PCI path treated as PCI');

const values=new Map([
  ['gpudeviceslist',[...saved.map(JSON.stringify),'malformed',JSON.stringify(nvidia)]],
  ['thermalgputemperaturedeviceslist',[JSON.stringify({version:2,type:'thermal-gpu',device:'amd:card1',name:discrete.name,monitor:true})]],
]);
let writes=0;
const settings={get_strv:key=>values.get(key),set_strv:(key,value)=>{values.set(key,value); writes++;}};
migrateGpuSettings(settings,[discrete,integrated]);
assert(writes===2,'GPU and temperature selections must both migrate');
assert(JSON.parse(values.get('thermalgputemperaturedeviceslist')[0]).device===discrete.device,'Temperature selected the wrong GPU');
assert(values.get('gpudeviceslist')[2]==='malformed','Invalid saved entry was destroyed');
migrateGpuSettings(settings,nextBoot);
assert(writes===2,'Unchanged migrated settings were written again');
console.log('GPU identity tests passed: DRM renumbering, stable PCI paths, safe legacy migration, ambiguity, temperatures and idempotence.');
