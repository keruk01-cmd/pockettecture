import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {seeds,emptyState,collect,restoreState} from './demo.ts';
import {inSeoul} from './seoul.ts';
test('mapped landmark assets have source-backed Seoul locations and collectible persistence',()=>{
 const rows=JSON.parse(readFileSync(new URL('../../apps/web/public/studies/seoul-100/locations.json',import.meta.url),'utf8'));
 assert.ok(rows.some(r=>r.id==='PT-519'));assert.ok(rows.length>=240);assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 let state=emptyState();for(const row of rows){assert.ok(inSeoul(row),row.id);assert.match(row.source,/^https:\/\//);const p=seeds.find(p=>p.id===row.id);assert.ok(p?.modelUrl);assert.ok(existsSync(new URL('../../apps/web/public'+p.modelUrl,import.meta.url)));state=collect(state,p.id);}
 assert.equal(state.collected.length,rows.length);assert.deepEqual(restoreState(JSON.stringify(state)).collected,state.collected);
 assert.equal(collect(state,'PT-999'),state);
});
test('Seoul boundary includes outer-district landmarks but excludes surrounding cities',()=>{for(const p of [{longitude:126.8941629,latitude:37.5710335},{longitude:127.0472167,latitude:37.6908503}])assert.ok(inSeoul(p));for(const p of [{longitude:126.705,latitude:37.456},{longitude:127.137,latitude:37.738}])assert.equal(inSeoul(p),false);});
