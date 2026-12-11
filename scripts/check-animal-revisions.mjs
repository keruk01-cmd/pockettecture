import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {eyes} from './animal-study-shapes.mjs';

const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
const catalog=JSON.parse(fs.readFileSync(new URL('catalog.json',root)));
const loader=new GLTFLoader(),near=(a,b)=>Math.abs(a-b)<1e-4;
function worldPositions(objects){
 return objects.flatMap(o=>o.matrixWorld.elements.slice());
}
for(const entry of catalog.filter(e=>e.category==='animal')){
 const kind=entry.id.slice(3),v=entry.versions.find(v=>v.key==='v03');
 const bytes=fs.readFileSync(new URL(v.url,root));
 const {scene,animations}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 const body=scene.getObjectByName('body'),travel=scene.getObjectByName('Travel');
 const meshes=[];scene.traverse(o=>{if(o.isMesh)meshes.push(o);});scene.updateMatrixWorld(true);
 const g=body.geometry,colors=g.attributes.color,pos=g.attributes.position;
 const black=[[],[]];
 for(let i=0;i<colors.count;i++){
  if(colors.getX(i)===0&&colors.getY(i)===0&&colors.getZ(i)===0){
   const point=new T.Vector3().fromBufferAttribute(pos,i);black[Number(point.z>0)].push(point);
  }
 }
 const {front,at}=eyes[kind];
 for(const [i,list] of black.entries()){
  assert.equal(list.length,8,kind+' black eye vertices');
  const box=new T.Box3().setFromPoints(list),sz=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  assert.ok(sz.y>2*(front?sz.z:sz.x));assert.ok(near(center.z,(i?1:-1)*at[2]));
  const axis=front?new T.Vector3(1,0,0):new T.Vector3(0,0,i?1:-1);
  const hit=new T.Raycaster(center.clone().addScaledVector(axis,30),axis.clone().negate()).intersectObject(scene,true)[0];
  assert.equal(hit.object,body,kind+' eye visibility');assert.ok(box.clone().expandByScalar(.001).containsPoint(hit.point),kind+' frontmost eye');
 }
 if(kind==='tiger'||kind==='zebra'){
  const xs=kind==='tiger'?[-3.1,-1.55,.1]:[-3,-1.5,.05,1.28],faceZ=kind==='tiger'?2:1.79;
  for(const side of [-1,1])for(const x of xs){
   const points=[];
   for(let i=0;i<pos.count;i++)if(near(pos.getZ(i),side*faceZ)&&Math.abs(pos.getX(i)-x)<.34&&pos.getY(i)>2.9)
    points.push(new T.Vector3().fromBufferAttribute(pos,i));
   const b=new T.Box3().setFromPoints(points);
   assert.ok(b.max.y-b.min.y>1.4,kind+' stripe');
   for(const h of [b.min.y,b.max.y]){
    const row=points.filter(p=>near(p.y,h)).map(p=>p.x);
    assert.ok(near(Math.min(...row)+Math.max(...row),2*x));
   }
  }
 }
 const names=['Idle',kind==='dolphin'?'Swim':'Walk'];
 assert.deepEqual(animations.map(c=>c.name),names);
 const mixer=new T.AnimationMixer(scene);
 for(const clip of animations){
  const action=mixer.clipAction(clip);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.reset().play();
  const sample=t=>{mixer.setTime(t);scene.updateMatrixWorld(true);return worldPositions(meshes);};
  const a=sample(0),q0=travel.quaternion.clone(),p0=travel.position.clone(),b=sample(.5);
  assert.ok(b.some((v,i)=>Math.abs(v-a[i])>.005),kind+' '+clip.name+' motion');
  if(clip.name==='Idle'){
   assert.ok(travel.position.distanceTo(p0)<.0001);
   for(const leg of meshes.filter(m=>m.name.startsWith('leg')))assert.ok(leg.quaternion.angleTo(new T.Quaternion())<.001);
  }else{
   sample(2);assert.ok(travel.position.distanceTo(p0)>1);assert.ok(travel.quaternion.angleTo(q0)>1);
   for(let t=0;t<clip.duration;t+=.125){sample(t);
    if(kind==='rabbit'||kind==='dolphin')continue;
    const feet=meshes.filter(m=>m.name.startsWith('leg')).map(m=>new T.Box3().setFromObject(m,true).min.y);
    assert.ok(Math.min(...feet)>-.27&&Math.min(...feet)<.35,kind+' stance foot');
   }
  }
  const end=sample(clip.duration);assert.ok(end.every((v,i)=>Math.abs(v-a[i])<.0001),kind+' loop seam');
  mixer.stopAllAction();
 }
 console.log(entry.id,front?'front eyes':'side eyes',names.join(' + '));
}
