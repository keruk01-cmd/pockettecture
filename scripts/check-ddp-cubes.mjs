import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Raycaster,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {checkCubeFaces} from './check-building-cubes.mjs';

const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
async function load(key){
  const data=fs.readFileSync(new URL('models/PT-007_'+key+'.glb',root));
  const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  scene.updateMatrixWorld(true);
  return scene;
}
const pitch=1.25;
function audit(scene){
  const rectangles=checkCubeFaces(scene,pitch);
  let volume=0;
  const peaks=new Map();
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const geometry=mesh.geometry,indices=geometry.index.array;
    const p=geometry.attributes.position;
    const points=Array.from({length:p.count},(_,i)=>{
      return new Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).divideScalar(pitch).round();
    });
    for(let i=0;i<indices.length;i+=6){
      const [a,b,c,,,f]=Array.from(indices.subarray(i,i+6),j=>points[j]);
      const ab=b.clone().sub(a),af=f.clone().sub(a);
      const area=ab.cross(af);
      volume+=a.x*area.x;
      if(mesh.name==='building'&&area.y>0){
        for(let z=Math.min(a.z,c.z);z<Math.max(a.z,c.z);z++)peaks.set(z,Math.max(peaks.get(z)??0,a.y));
      }
    }
  });
  return {rectangles,volume,peaks};
}
const before=await load('v07'),current=await load('v08');
assert.throws(()=>audit(before),/off-grid vertex|non-orthogonal or degenerate rectangle/);
const {rectangles,volume,peaks}=audit(current);
const stations=[...peaks.keys()].sort((a,b)=>a-b),top=Math.max(...peaks.values());
const tip=stations[0],crest=stations.findLast(z=>peaks.get(z)===top);
let drops=0;
for(let z=crest;z>tip;z--){
  const fall=peaks.get(z)-peaks.get(z-1);
  assert.ok(fall===0||fall===1,'roof reverses or skips a layer at '+z);
  drops+=fall;
}
assert.ok(drops>=12&&crest-tip>150);
const model=current.getObjectByName('building');
for(const offset of [-4,0,4]){
  const z=x=>(2+.28*(x+10)+offset)*pitch;
  const beam=new Raycaster(new Vector3(-140,7.25,z(-112)),new Vector3(1,0,.28).normalize());
  assert.equal(beam.intersectObject(model).length,0);
  for(const dy of [-1,1]){
    const ray=new Raycaster(new Vector3(-10,7.25,z(-8)),new Vector3(0,dy,0));
    const newHit=ray.intersectObject(current,true)[0],oldHit=ray.intersectObject(before,true)[0];
    assert.ok(newHit&&oldHit&&Math.abs(newHit.distance-oldHit.distance)<=pitch/2);
  }
}
assert.equal(volume,469176,'closed surface must recover the occupied cube count');
console.log(JSON.stringify({rectangles,cubes:volume,stations:crest-tip+1,drops,
  top:top*pitch,middle:peaks.get(Math.round((crest+tip)/2))*pitch,tip:peaks.get(tip)*pitch}));
