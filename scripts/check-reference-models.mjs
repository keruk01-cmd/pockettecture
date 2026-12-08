import fs from 'node:fs';
import assert from 'node:assert/strict';
const base='apps/web/public/studies/seoul-100/',manifest=JSON.parse(fs.readFileSync(base+'manifest.json')),batch=manifest.filter(m=>m.sources?.length&&!['2026-12-b02','2026-12-b03'].includes(m.batch));
assert.equal(batch.length,12);for(let i=1;i<=100;i++)assert.ok(manifest.some(m=>m.id===`PT-${String(i).padStart(3,'0')}`));
const cells=id=>JSON.parse(fs.readFileSync(base+manifest.find(m=>m.id===id).filename+'.voxels.json')).cells;
const hall=cells('PT-002');assert.equal(hall.filter(c=>c.x>=-25&&c.x<=25&&c.z>=5&&c.z<=20&&c.y>5).length,0,'Jongmyo courtyard must remain open');
const dome=cells('PT-065');for(let x=-35;x<=35;x+=5)for(let z=-25;z<=25;z+=5)assert.ok(dome.some(c=>c.x===x&&c.z===z&&c.y>20),'Closed dome roof missing');
const moa=cells('PT-082');assert.ok(moa.some(c=>c.x===0&&c.z===0&&c.y===15),'Central support missing');assert.ok(!moa.some(c=>c.x===20&&c.z===20&&c.y===15),'Cantilever undercroft filled');
const city=cells('PT-006');assert.ok(city.some(c=>c.y>47),'City Hall rolled crown missing');assert.ok(city.some(c=>c.z>=25&&c.y>40),'City Hall projecting upper facade missing');
const nakwon=cells('PT-179');assert.ok(!nakwon.some(c=>Math.abs(c.x)<8&&c.y>=5&&c.y<12),'Nakwon through-road blocked');
for(const m of batch){assert.equal(m.revision,m.id==='PT-007'?4:['PT-002','PT-110'].includes(m.id)?2:3);assert.ok(m.sources.every(s=>s.startsWith('https://')));for(const view of m.views)assert.ok(fs.existsSync(base+view));}
const occupied=id=>new Set(cells(id).map(c=>`${c.x},${c.y},${c.z}`));
const amore=occupied('PT-110');for(const point of [[0,57,37],[-37,32,0],[0,40,-37]])assert.ok(!amore.has(point.join(',')),'Amore three facade openings must remain clear');assert.ok(!amore.has('0,66,0'),'Amore central court blocked');
const citySide=city.filter(c=>c.x===55&&c.z< -10&&c.y>8&&c.y<40);assert.ok(citySide.filter(c=>['#a5aaa9','#c8cbc6','#e0e0d8'].includes(c.color)).length/citySide.length>.9,'City Hall rear side must be opaque gray while the narrow front return remains glazed');
const photo=cells('PT-046');for(const y of [10,24,42])for(const axis of ['x','z'])for(const sign of [-1,1]){const skin=photo.filter(c=>c.y===y&&c.color==='#303d45');assert.ok(skin.some(c=>sign*c[axis]>20),'Four-sided horizontal fins missing');}
const extrema=y=>photo.filter(c=>c.y===y&&c.part==='building').reduce((a,c)=>[Math.min(a[0],c.x),Math.max(a[1],c.x),Math.min(a[2],c.z),Math.max(a[3],c.z)],[Infinity,-Infinity,Infinity,-Infinity]);assert.notDeepEqual(extrema(10),extrema(42),'Photo museum layers must twist');
const apartment=occupied('PT-179');assert.ok(!apartment.has('0,50,0'),'Apartment courtyard is filled');for(const p of [[-30,50,0],[30,50,0],[0,50,-35]])assert.ok(apartment.has(p.join(',')),'U-shaped apartment wing missing');
const space=cells('PT-142');assert.ok(space.some(c=>c.x>18&&c.y>30&&c.color==='#a0b6b1'),'Glass addition missing');
const dream=occupied('PT-236');assert.ok(dream.has('44,15,20'),'Cantilever beam end missing');assert.ok(dream.has('27,42,17'),'External pier must project above roof');
assert.ok(moa.some(c=>c.z===34&&c.y===43&&c.color==='#d4dcd3'),'Front upper W-truss missing');
console.log('12 reference studies: revision IDs, courtyards, three Amore openings, gray City Hall sides, wrapping fins, U-plan apartments, glass addition, external piers / beam ends and trusses checked.');
