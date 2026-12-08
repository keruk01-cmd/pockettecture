import fs from 'node:fs';
import assert from 'node:assert/strict';
const base='apps/web/public/studies/seoul-100/',read=p=>JSON.parse(fs.readFileSync(p,'utf8')),all=read(base+'manifest.json'),batch=all.filter(m=>m.batch==='2026-12-b03'),catalog=read(base+'expansion-catalog.json'),board=read('apps/web/public/studies/seoul-200/manifest.json'),locations=read(base+'locations.json');
assert.equal(batch.length,124);assert.equal(all.length,239);assert.equal(board.length,200);assert.equal(new Set(board.map(m=>m.catalogNumber)).size,200);
assert.deepEqual(new Set(board.map(m=>m.id)),new Set(catalog.map(m=>m.id)));
for(const m of batch){assert.ok(m.massConcept&&m.sources.length&&m.reviewStatus.includes('1차'));assert.equal(m.views.length,2);for(const v of m.views){const p=fs.readFileSync(base+v);assert.equal(p.readUInt32BE(0),0x89504e47);}const l=locations.find(l=>l.id===m.id);assert.ok(l.source&&l.coordinateNote&&l.latitude>37.4&&l.latitude<37.7&&l.longitude>126.75&&l.longitude<127.2);}
const cells=n=>read(base+all.find(m=>m.id==='PT-'+n).filename+'.voxels.json').cells.filter(c=>c.part==='building');
// Warehouse roof must not acquire a detached flat plate above its gable.
assert.equal(cells(202).some(c=>c.x===28&&c.z===22&&c.y===30),false);
// Bridge piers support an elevated deck; the river channel must remain open.
assert.ok(cells(231).some(c=>c.y>=25&&c.x>25));assert.ok(cells(231).some(c=>c.y>=25&&c.x< -25));
// The church courtyard must be an actual gap between its long hall and annex.
assert.equal(cells(148).some(c=>c.x===0&&c.z===15&&c.y===8),false);
const coverage=read(base+'coverage.json');assert.equal(coverage.withModel,200);assert.equal(coverage.missing,0);
console.log('124 additions: 200-list coverage, review views, location provenance, church courtyard, warehouse roof and repeated bridge arches validated.');
