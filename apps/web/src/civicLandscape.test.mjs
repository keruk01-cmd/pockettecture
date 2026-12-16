import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Box3,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {elevationTint} from './elevationPalette.ts';
import {treeDensity} from './Forest.ts';
import {buildingVisualReview} from '../../../scripts/building-visual-review.mjs';

const catalogBase=new URL('../public/studies/seoul-100/',import.meta.url);
const read=file=>JSON.parse(readFileSync(file,'utf8'));
test('a rebuilt file cannot promote a failed visual review or inherit a different binary’s review',()=>{
 const file='reviewed_v01',hash='reviewed-digest';
 const evidence={filename:file,sha256:hash,verdict:'improve',reference:'reference drawing',features:'intended open stair',reason:'floor slab closes the stair'};
 assert.deepEqual(buildingVisualReview(evidence,file,hash),{verdict:'improve',reason:evidence.reason,reference:evidence.reference});
 assert.equal(buildingVisualReview(evidence,file,'changed'),undefined);
 assert.equal(buildingVisualReview(undefined,file,hash),undefined);
 assert.equal(buildingVisualReview(evidence,'reviewed_v02',hash),undefined);
});
test('every catalog revision has a decision, with versioned evidence for each verified model',()=>{
 const rows=read(new URL('manifest.json',catalogBase)),audit=read(new URL('../../../scripts/seoul-model-review.json',import.meta.url));
 const evidence=new Map(read(new URL('../../../scripts/seoul-guide-evidence.json',import.meta.url)).map(r=>[r.id,r]));
 assert.equal(audit.length,rows.length);
 for(const r of rows){
  const a=audit.find(item=>item.id===r.id);
  assert.equal(a.filename,r.filename);assert.ok(a.reason&&a.stage);assert.ok(['meets','improve','check'].includes(a.verdict));
  if(a.verdict==='meets'){
   const hash=createHash('sha256').update(readFileSync(new URL(r.filename+'.glb',catalogBase))).digest('hex');
   const verified=buildingVisualReview(evidence.get(r.id),r.filename,hash);
   assert.equal(verified?.verdict,'meets',r.id);
  }
  if(a.matches.length)assert.equal(a.verdict,'improve');
 }
});
test('eight revised civic models load with matching bounds, previews and map filenames',async()=>{
 const rows=read(new URL('manifest.json',catalogBase)),locations=read(new URL('locations.json',catalogBase));
 for(const number of [5,6,8,9,11,12,14,17]){
  const id='PT-'+String(number).padStart(3,'0'),model=rows.find(r=>r.id===id);
  assert.equal(locations.find(r=>r.id===id).filename,model.filename);
  const data=readFileSync(new URL(model.filename+'.glb',catalogBase));
  const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const extent=new Box3().setFromObject(scene).getSize(new Vector3());
  assert.ok(extent.distanceTo(new Vector3(...model.dimensions))<.001);assert.ok(scene.getObjectByName('building')&&scene.getObjectByName('site'));
  for(const file of [model.filename+'.png',...model.views])assert.equal(readFileSync(new URL(file,catalogBase)).readUInt32BE(16),1000);
 }
});
test('natural terrain gets darker with elevation and higher slopes allow denser trees',()=>{
 let light=255,density=-1;
 for(const height of [0,60,120,220,350,470]){
  const [r,g,b]=elevationTint(height,[]),l=.21*r+.72*g+.07*b,d=treeDensity(height,false);
  assert.ok(l<light&&d>density);if(height>100)assert.ok(g>r&&g>b);
  light=l;density=d;
 }
 assert.ok(treeDensity(0,true)>treeDensity(0,false));
});
