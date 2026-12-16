import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CityTransitions,transition,progress} from './cityTransitions.ts';
import {CityLife} from './CityLife.ts';

const origin={longitude:126.98,latitude:37.57};

test('cars stagger on route changes and keep their phase when the route ranking changes',()=>{
 const roads=Array.from({length:8},(_,i)=>({
  properties:{class:'primary'},geometry:{type:'LineString',coordinates:[[126.978,37.57+i*.001],[126.982,37.57+i*.001]]}
 }));
 const map=items=>({isStyleLoaded:()=>true,getCenter:()=>({lng:126.98,lat:37.57}),getZoom:()=>14,
  querySourceFeatures:(_,q)=>q.sourceLayer==='transportation'?items:[]});
 const cars={kind:'car',speed:9,count:8,moving:[],mesh:new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),16),
  life:new THREE.InstancedBufferAttribute(new Float32Array(16),1),tint:new THREE.InstancedBufferAttribute(new Float32Array(48),3)};
 const city=Object.assign(Object.create(CityLife.prototype),{fleets:[cars],daylight:{value:1},clock:0,reduced:false,
  deckHeights:new Map(),balloon:new THREE.Group(),dummy:new THREE.Object3D()});
 city.refresh(map(roads),origin);
 assert.equal(cars.moving.length,8);
 assert.ok(new Set(cars.moving.map(m=>m.delay)).size>5);
 city.update(.32,origin,origin);
 assert.ok(new Set(cars.moving.map(m=>m.age)).size>1);
 const before=new Map(cars.moving.map(m=>[m.key,[m.age,m.phase,m.delay]]));
 city.refresh(map(roads),{...origin,latitude:37.577});
 for(const m of cars.moving)assert.deepEqual([m.age,m.phase,m.delay],before.get(m.key));
 city.update(1,origin,origin);
 city.refresh(map([]),origin);
 assert.ok(cars.moving.every(m=>m.retiring));
 assert.ok(new Set(cars.moving.map(m=>m.delay)).size>5);
 city.update(.8,origin,origin);
 assert.equal(cars.mesh.count,0);
 assert.equal(cars.moving.length,0);
 cars.mesh.dispose();cars.mesh.geometry.dispose();cars.mesh.material.dispose();
});
const blocks=Array.from({length:12},(_,i)=>({key:'site-'+i,site:origin,height:10,width:5,depth:8,x:0,z:0,angle:0,elevation:17,color:'#fff'}));

test('arrival and departure are staggered, interruptible and stable across tile updates',()=>{
 const entries=blocks.map(b=>transition(b.key,0,true));
 assert.ok(new Set(entries.map(e=>e.start)).size>8);
 const exits=blocks.map((b,i)=>transition(b.key,1000,false,entries[i]));
 assert.ok(new Set(exits.map(e=>e.start)).size>8);
 const entry=entries[5],now=entry.start+170;
 assert.equal(transition(blocks[5].key,now,true,entry),entry);
 const reverse=transition(blocks[5].key,now,false,entry);
 assert.equal(progress(reverse,now),progress(entry,now));
 assert.equal(progress(reverse,now+400),0);
});

test('tile updates preserve heights, footings and fixed parts while releasing outgoing blocks',()=>{
 const city=new CityTransitions();
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),13);
 const mat=new THREE.Matrix4().makeScale(5,10,8).setPosition(0,17,0);
 const rebuild=(items,t,reduced=false)=>{
  const parts=[{}];city.update(parts,items,origin,t,reduced);
  mesh.count=parts.length;
  parts.forEach((_,i)=>mesh.setMatrixAt(i,mat));
  city.animate(mesh,t);
  assert.equal(mesh.instanceMatrix.array[5],10);
 };
 const heights=()=>Array.from({length:mesh.count-1},(_,i)=>{
  const a=mesh.instanceMatrix.array,offset=(i+1)*16;
  assert.ok(Math.abs(a[offset+13]-a[offset+5]/2-12)<.00001);
  return a[offset+5];
 });
 rebuild(blocks,0);city.animate(mesh,350);
 const first=heights();
 assert.ok(new Set(first).size>3);
 rebuild(blocks,350);assert.deepEqual(heights(),first);
 city.animate(mesh,1000);assert.ok(heights().every(h=>Math.abs(h-10)<.0001));
 rebuild(blocks.slice(0,2),1100);
 assert.equal(mesh.count,13);
 city.animate(mesh,1450);assert.ok(new Set(heights()).size>2);
 city.animate(mesh,1700);assert.equal(mesh.count,3);
 rebuild(blocks,1800,true);assert.ok(heights().every(h=>h===10));
 rebuild([],1850,true);assert.equal(mesh.count,1);
 mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();
});
