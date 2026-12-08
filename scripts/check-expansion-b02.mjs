import fs from 'node:fs';
import assert from 'node:assert/strict';
const base='apps/web/public/studies/seoul-100/',read=p=>JSON.parse(fs.readFileSync(p,'utf8')),all=read(base+'manifest.json'),batch=all.filter(m=>m.batch==='2026-12-b02'),locations=read(base+'locations.json');
assert.equal(batch.length,10);
const sets=new Map();for(const m of batch){const v=read(base+m.filename+'.voxels.json');assert.ok(v.cells.every(c=>[c.x,c.y,c.z].every(Number.isInteger)));sets.set(m.id,new Set(v.cells.filter(c=>c.part==='building').map(c=>`${c.x},${c.y},${c.z}`)));const loc=locations.find(l=>l.id===m.id);assert.ok(loc.longitude>126.8&&loc.longitude<127.2&&loc.latitude>37.4&&loc.latitude<37.7);assert.ok(loc.source.startsWith('https://'));assert.ok(m.massConcept&&m.sources.length);for(const view of m.views)assert.ok(fs.existsSync(base+view));}
const has=(id,x,y,z)=>sets.get('PT-'+id).has(`${x},${y},${z}`);
// Spatial relationships must survive export: no painted-on substitutes for air.
assert.equal(has(102,0,82,10),false,'Jongno air gap');assert.equal(has(102,0,95,8),false,'ring aperture');assert.ok(has(102,0,95,23),'ring rim');
for(const x of [-19,4,27])assert.equal(has(149,x,22,0),false,'Welcomm three open slots');
assert.equal(has(155,0,45,12),false,'Monaco courtyard open');assert.equal(has(155,-20,27,18),false,'Monaco garden recess');assert.ok(has(155,-10,27,10),'remaining wing');
assert.equal(has(156,4,8,21),false,'Hive circular aperture');assert.ok(has(156,1,8,21),'Hive shell between apertures');assert.ok(has(156,4,8,17),'recessed glass behind shell');
assert.equal(has(153,0,40,-20),false,'SongEun low neighborhood end');assert.ok(has(153,0,40,20),'SongEun tall street end');
const catalog=read(base+'expansion-catalog.json'),coverage=read(base+'coverage.json');assert.equal(catalog.length,200);assert.equal(coverage.withModel,catalog.filter(r=>all.some(m=>m.id===r.id)).length);assert.equal(coverage.withModel,200);assert.equal(coverage.missing,0);
console.log('10 new models: integer geometry, actual voids, coordinates, references, views and 200-list coverage validated.');
