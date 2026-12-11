import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Box3,Raycaster,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
const sampleStep=1.25/4;
async function load(revision){
  const bytes=fs.readFileSync(new URL('models/PT-007_'+revision+'.glb',root));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  scene.updateMatrixWorld(true);
  return scene;
}
// The maximum of a triangle cut by a transverse plane lies on one of its edges.
function silhouette(mesh){
  const {geometry}=mesh,p=geometry.attributes.position,indices=geometry.index.array;
  const heights=new Map();
  for(let i=0;i<indices.length;i+=3){
    for(let j=0;j<3;j++){
      const a=indices[i+j],b=indices[i+(j+1)%3],za=p.getZ(a),zb=p.getZ(b);
      const ya=p.getY(a),yb=p.getY(b);
      for(let k=Math.ceil(Math.min(za,zb)/sampleStep);k<=Math.floor(Math.max(za,zb)/sampleStep);k++){
        const y=za===zb?Math.max(ya,yb):ya+(yb-ya)*(k*sampleStep-za)/(zb-za);
        heights.set(k,Math.max(heights.get(k)??-Infinity,y));
      }
    }
  }
  return heights;
}
const before=await load('v06'),after=await load('v07');
const mesh=scene=>scene.getObjectByName('building');
const previous=silhouette(mesh(before)),current=silhouette(mesh(after));
const stations=[...current.keys()].sort((a,b)=>a-b);
const tip=stations[0],crest=stations.reduce((best,k)=>current.get(k)>current.get(best)?k:best);
function rises(profile){
  let worst=0,total=0;
  for(let k=crest;k>tip;k--){
    const rise=Math.max(0,profile.get(k-1)-profile.get(k));
    worst=Math.max(worst,rise);total+=rise;
  }
  return {worst,total};
}
assert.ok(rises(previous).total>4,'v06 reproduces the rise near the tip');
assert.ok(rises(current).worst<.002&&rises(current).total<.01,'continuous descent to the north corner '+JSON.stringify(rises(current)));
assert.ok(current.get(crest)-current.get(tip)>12);
const marks=[0,.25,.5,.75,1].map(f=>{
  const k=Math.round(crest+(tip-crest)*f);
  return {z:k*sampleStep,v06:previous.get(k),v07:current.get(k)};
});
for(const name of ['building','site','landscape']){
  const bounds=scene=>new Box3().setFromObject(scene.getObjectByName(name));
  const a=bounds(before),b=bounds(after);
  for(const axis of name==='building'?['x','z']:['x','y','z']){
    assert.equal(a.min[axis],b.min[axis]);assert.equal(a.max[axis],b.max[axis]);
  }
}
for(const offset of [-4,0,4]){
  const z=x=>(2+.28*(x+10)+offset)*1.25;
  const ray=(origin,direction)=>new Raycaster(new Vector3(...origin),new Vector3(...direction).normalize());
  for(const scene of [before,after]){
    assert.equal(ray([-140,7.25,z(-112)],[1,0,.28]).intersectObject(mesh(scene)).length,0);
  }
  for(const sign of [-1,1]){
    const r=ray([-10,7.25,z(-8)],[0,sign,0]);
    assert.equal(r.intersectObject(before,true)[0].distance,r.intersectObject(after,true)[0].distance);
  }
}
console.log(JSON.stringify({sampleStep,count:crest-tip+1,previous:rises(previous),current:rises(current),marks},null,2));
