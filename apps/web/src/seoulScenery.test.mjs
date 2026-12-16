import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Matrix4,Object3D} from 'three';
import {limitSeoulPan,nearestSeoulPoint,inSeoul} from '../../../packages/contracts/seoul.ts';
import {bankCapacity,BorderClouds,cloudNoise,cloudLayer} from './cloudLayers.ts';
import {urbanClearance} from './buildingClearance.ts';
import {fromMeters,localMeters} from './planetGeometry.ts';
import {makeEggs,positionEggs} from './mapEggs.ts';

const center={longitude:126.978,latitude:37.5665};
test('oversized drags stop at the first Seoul edge, including an inlet between legal endpoints',()=>{
 for(const [longitude,latitude] of [[126.5,37.56],[127.5,37.56],[127,37.85],[127,37.3]]){
  const end={longitude,latitude},stop=limitSeoulPan(center,end);
  assert.ok(inSeoul(stop)&&inSeoul(nearestSeoulPoint(end)));
  assert.deepEqual(limitSeoulPan(stop,end),stop);
  assert.deepEqual(limitSeoulPan(stop,center),center);
 }
 const start={longitude:126.91,latitude:37.435},end={longitude:127.045,latitude:37.435};
 assert.ok(inSeoul(start)&&inSeoul(end));assert.ok(limitSeoulPan(start,end).longitude<126.911);
});

test('border cloud banks appear on the outskirts and clear on return to central Seoul',()=>{
 const map=cloudNoise(),mesh=cloudLayer(bankCapacity,map),banks=new BorderClouds(),dummy=new Object3D();
 for(const [point,outside] of [[center,false],[nearestSeoulPoint({longitude:126.74,latitude:37.565}),true],[center,false]]){
  banks.update(mesh,point,40000,()=>0,dummy);assert.equal(mesh.count>0,outside);
  for(let i=0;i<mesh.count;i++){
   const m=new Matrix4();mesh.getMatrixAt(i,m);
   const [x,y,z]=m.elements.slice(12,15),length=Math.hypot(x,40000+y,z),angle=Math.acos((40000+y)/length),scale=40000*angle/Math.hypot(x,z);
   assert.equal(inSeoul(fromMeters(x*scale,z*scale,point)),false);
  }
 }
 map.dispose();mesh.geometry.dispose();mesh.material.dispose();
});

test('the ten longevity motifs occupy ten independent, discoverable Seoul locations',()=>{
 const eggs=makeEggs(),motifs=eggs.children.filter(a=>a.userData.longevity);
 assert.equal(motifs.length,10);assert.equal(new Set(motifs.map(a=>a.userData.kind)).size,10);
 for(const a of eggs.children)assert.ok(inSeoul(a.userData.coordinate),a.userData.place);
 for(const a of motifs)for(const b of motifs)if(a!==b){
  const d=localMeters(a.userData.coordinate,b.userData.coordinate);assert.ok(Math.hypot(d.x,d.z)>1000);
 }
 const deer=motifs.find(a=>a.userData.kind==='deer'),leg=deer.getObjectsByProperty('isMesh',true).find(mesh=>mesh.name.startsWith('leg_'));
 positionEggs(eggs,deer.userData.coordinate,40000,()=>0,1);const angle=leg.rotation.z;
 positionEggs(eggs,deer.userData.coordinate,40000,()=>0,1.2);assert.notEqual(leg.rotation.z,angle);
});

test('only a dense cluster shares a marker in overview, with room for small camera movements',async()=>{
 const {groupLandmarks,landmarkScale}=await import('./landmarkGroups.ts');
 const project=xs=>xs.map((x,i)=>({site:{id:String(i),longitude:x,latitude:0,name:String(i)},x,y:0,width:10,height:10}));
 const dense=project([0,-3,3,11]);
 assert.deepEqual(groupLandmarks(dense,860),[]);
 assert.deepEqual(groupLandmarks(project([0,1]),3500),[]);
 assert.deepEqual(groupLandmarks(project([0,9,18,27]),3500),[]);
 const groups=groupLandmarks(dense,3500);
 assert.deepEqual(groups.map(g=>g.map(m=>m.id)),[['0','1','2']]);
 const spread=project([0,-5,5,11]);
 assert.deepEqual(groupLandmarks(spread,3500),[]);
 assert.deepEqual(groupLandmarks(spread,1850,groups).map(g=>g.map(m=>m.id)),[['0','1','2']]);
 assert.deepEqual(groupLandmarks(spread,1700,groups),[]);
 assert.deepEqual(groupLandmarks(dense,1850),[]);
 assert.equal(landmarkScale(140),1);assert.equal(landmarkScale(250),1);
 assert.equal(landmarkScale(860),1.18);
 assert.equal(landmarkScale(4800),landmarkScale(4300));
 assert.equal(landmarkScale(4800),2.02);
 const reserve=urbanClearance();
 assert.ok(reserve(63,0,30,8,.5));assert.equal(reserve(76,0,12,12,0),false);assert.ok(reserve(100,0,12,12,0));
});

test('city miniatures keep their selectable members without a number sprite',async()=>{
 const {makeCityGroup,releaseCityGroup}=await import('./landmarkGroups.ts');
 const members=['a','b','c'].map(id=>({id,name:id,latitude:0,longitude:0}));
 const group=makeCityGroup(members);
 assert.deepEqual(group.userData.members,members);
 assert.ok(group.children.every(child=>child.isInstancedMesh));
 assert.ok(group.children.some(mesh=>mesh.geometry.type==='ExtrudeGeometry'));
 releaseCityGroup(group);
});
