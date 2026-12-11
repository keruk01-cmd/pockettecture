import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {Vector3,Raycaster,Box3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {checkCubeFaces} from './check-building-cubes.mjs';
const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
const catalog=JSON.parse(fs.readFileSync(new URL('catalog.json',root)));
const batch=catalog.filter(e=>e.phase);
assert.deepEqual([1,2,3].map(p=>batch.filter(e=>e.phase===p).length),[4,4,46]);
const shapes=new Map();
const loader=new GLTFLoader();
const ray=(s,x,y,z,dx,dy,dz)=>new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,dz)).intersectObject(s,true)[0];
for(const entry of batch){
  const version=entry.versions.at(-1);
  const buf=fs.readFileSync(new URL(version.url,root));
  const {scene,parser}=await loader.parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length),'');
  assert.equal(parser.json.extras.assetId,entry.id);
  scene.updateMatrixWorld(true);
  checkCubeFaces(scene,parser.json.extras.voxelPitch);
  assert.equal(version.bytes,buf.length);assert.equal(version.gzip,gzipSync(buf,{level:9}).length);
  const records=[];
  const bounds=new Box3();
  scene.traverse(obj=>{
    if(!obj.isMesh||obj.name==='site'||obj.name==='landscape')return;
    bounds.expandByObject(obj);
    const {position}=obj.geometry.attributes,index=obj.geometry.index;
    for(let i=0;i<index.count;i+=6){
      const quad=[0,1,2,5].map(k=>new Vector3().fromBufferAttribute(position,index.getX(i+k)).toArray().map(v=>v.toFixed(3)).join(',')).sort().join('|');
      records.push(quad);
    }
  });
  assert.ok(!bounds.isEmpty(),entry.id);
  const hash=createHash('sha256').update(records.sort().join('\n')).digest('hex');
  assert.ok(!shapes.has(hash),'same geometry as '+shapes.get(hash));shapes.set(hash,entry.id);
  if(entry.id==='PT-519'){
    const p=1.45;assert.equal(ray(scene,.4*p,8.5*p,65,0,0,-1).object.name,'glass');
    const roof=x=>ray(scene,x*p,90,0,0,-1,0).point.y;
    assert.ok(roof(-36)>roof(0)&&roof(36)>roof(0));
  }
  if(entry.id==='PT-300'){
    const down=(x,z)=>ray(scene,x*.6,90,z*.6,0,-1,0);
    assert.equal(down(0,9).object.name,'site');assert.equal(down(17,9).object.name,'building');
    assert.equal(down(0,-10).object.name,'building');
  }
}
console.log(batch.length+' comparison GLBs: unique building surfaces, cube rectangles, size statistics and both pilot sections passed.');

