import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
const catalog=JSON.parse(fs.readFileSync(new URL('catalog.json',root)));
const loader=new GLTFLoader();
async function load(v){
 const b=fs.readFileSync(new URL(v.url,root)),g=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 g.scene.updateMatrixWorld(true);return g;
}
async function pair(id,keys){
 const versions=catalog.find(x=>x.id===id).versions;
 return Promise.all((keys?keys.map(key=>versions.find(v=>v.key===key)):versions.slice(-2)).map(load));
}
const ray=new T.Raycaster();
function shoot(scene,p,dir){
 ray.set(new T.Vector3(...p),new T.Vector3(...dir));
 return ray.intersectObject(scene,true)[0];
}
const ddp=await pair('PT-007',['v04','v05']);
const bounds=ddp.map(g=>new T.Box3().setFromObject(g.scene.getObjectByName('building'),true));
const [b,c]=bounds;for(const axis of ['x','z'])for(const edge of ['min','max'])assert.equal(b[edge][axis],c[edge][axis]);
assert.equal(b.min.y,c.min.y);assert.ok(Math.abs((c.max.y-c.min.y)/(b.max.y-b.min.y)-1.2)<.00001);
console.log('DDP body bounds:',bounds.map(b=>b.getSize(new T.Vector3()).toArray()));
const [old,ecc]=await pair('PT-017'),pitch=2.4;
for(let z=-49;z<=49;z++)for(let x=-5;x<=5;x++){
 const p=[(x+.5)*pitch,200,(z+.5)*pitch];
 assert.equal(shoot(old.scene,p,[0,-1,0]).point.y,shoot(ecc.scene,p,[0,-1,0]).point.y);
}
for(const s of [-1,1])for(let z=45;z<=49;z++)for(let x=-22;x<=22;x++){
 assert.equal(shoot(ecc.scene,[(x+.5)*pitch,200,(s*z+.5)*pitch],[0,-1,0]).object.name,Math.abs(x)>5?'landscape':'site');
}
const [,gate]=await pair('PT-019',['v02','v03']);
const front=(x,y)=>shoot(gate.scene,[(x+.5)*2,y,100],[0,0,-1]);
for(let y=6.25;y<61;y+=.5)for(let x=0;x<=15;x++){
 const a=front(x,y),b=front(-x,y);
 assert.equal(a?.object.name,b?.object.name);assert.equal(a?.point.z,b?.point.z);
}
for(const x of [-9,9]){assert.equal(front(x,7.49).object.name,'site');assert.equal(front(x,7.51).object.name,'building');}
assert.equal(front(0,8),undefined);assert.equal(shoot(gate.scene,[1,10,1],[0,-1,0]).point.y,7.5);
const top=z=>shoot(gate.scene,[1,100,(z+.5)*2],[0,-1,0]).point.y;
assert.deepEqual([11,10,9,8].map(top),[6,6.5,7,7.5]);
console.log('ECC: 1089 matching paving heights and 450 end cells. Gate: reflected front depths, three steps and two pier contacts pass.');
for(const e of catalog.filter(x=>x.category==='animal')){
 const both=await pair(e.id,['v01','v02']);
 assert.deepEqual(...both.map(g=>g.animations[0].tracks.map(t=>t.name)));
 for(const g of both){
  const clip=g.animations[0],m=new T.AnimationMixer(g.scene);m.clipAction(clip).play();let first;
  for(const t of [0,.5,1,1.5,1.999]){
   m.setTime(t);g.scene.updateMatrixWorld(true);
   const box=new T.Box3().setFromObject(g.scene,true);assert.ok(box.getSize(new T.Vector3()).toArray().every(v=>Number.isFinite(v)&&v>0));
   const pose=[];g.scene.traverse(c=>{if(c.isMesh)pose.push(c.quaternion.toArray());});
   if(t===0)first=pose;if(t===.5)assert.notDeepEqual(pose,first);
  }
 }
}
console.log('10 animal pairs: matching joints and five sampled poses');

await import('./check-urban-revisions.mjs');
await import('./check-animal-revisions.mjs');
