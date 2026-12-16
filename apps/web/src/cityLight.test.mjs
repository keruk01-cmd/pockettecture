import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {skyPalette} from './skyArt.ts';
import {lightKind,lightCity,lightCollectible,lightDiscoveries} from './cityLight.ts';
import {makeEggs} from './mapEggs.ts';
import {voxelTrafficMaterial} from './trafficAppearance.ts';

test('night lighting reaches every animal and prop once without changing water ripples or geometry',()=>{
 const group=makeEggs(),cycle={value:0},before=new Map();
 group.traverse(m=>{if(m.isMesh)before.set(m,[m.geometry,m.material,m.material.version]);});
 lightDiscoveries(group,cycle);
 let ripples=0;
 for(const anchor of group.children){
  let lit=0;
  anchor.traverse(m=>{
   if(!m.isMesh)return;
   const [geo,material,version]=before.get(m);
   assert.equal(m.geometry,geo);assert.equal(m.material,material);
   if(m.name==='surfaceRipple'){ripples++;assert.equal(material.version,version);return;}
   assert.equal(material.version,version+1);
   const shader={uniforms:{},fragmentShader:'#include <opaque_fragment>'};
   material.onBeforeCompile(shader);
   assert.equal(shader.uniforms.collectibleDay,cycle);
   assert.equal(shader.uniforms.avatarView,undefined);
   assert.equal(shader.fragmentShader.split('uniform float collectibleDay;').length,2);
   lit++;
  });
  assert.ok(lit>0,anchor.userData.name);
 }
 assert.equal(ripples,2);
});

test('building and animal shaders can coexist without sharing avatar cutouts or light tint',()=>{
 const geometry=new THREE.BoxGeometry(),cycle={value:1},focus={value:new THREE.Vector3()};
 const building=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial());
 const pet=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial());
 lightCollectible(building,cycle,focus);lightDiscoveries(pet,cycle);
 assert.notEqual(building.material.customProgramCacheKey(),pet.material.customProgramCacheKey());
 const shader={uniforms:{},fragmentShader:'#include <opaque_fragment>'};
 building.material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.avatarView,focus);
 cycle.value=0;
 assert.equal(shader.uniforms.collectibleDay.value,0);
 geometry.dispose();building.material.dispose();pet.material.dispose();
});

test('season changes affect the daylight dome and haze, preserving overcast and dusk',()=>{
 const seasons=['spring','summer','autumn','winter'];
 for(const layer of ['top','middle','horizon']){
  const values=(altitude,cover)=>new Set(seasons.map(s=>skyPalette(altitude,cover,s)[layer].getHex()));
  assert.equal(values(.72,.2).size,4);
  assert.equal(values(.72,1).size,1);
  assert.equal(values(0,0).size,1);
 }
});

test('one batch distinguishes background windows, bridge lights and unlit city walls',()=>{
 const base={width:8,height:9,depth:10,angle:.5};
 const span={...base,pieceId:'PT-229'};
 const parts=[base,{...base,pieceId:'PT-122'},{...span,width:1.1,height:1.6},{...span,depth:4},span];
 assert.deepEqual(parts.map(lightKind),[1,0,2,3,4]);
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial(),parts.length);
 const sun={value:1};
 lightCity(mesh,parts,sun);
 const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'};
 mesh.material.onBeforeCompile(shader);
 const attr=mesh.geometry.getAttribute('lampTag');
 assert.equal(attr.count,parts.length);
 assert.deepEqual(parts.map((_,i)=>attr.getX(i)),parts.map(lightKind));
 assert.equal(shader.uniforms.daylight,sun);
 const ship=voxelTrafficMaterial(sun,'cruise'),bus=voxelTrafficMaterial(sun,'bus');
 assert.notEqual(ship.customProgramCacheKey(),bus.customProgramCacheKey());
 ship.onBeforeCompile(shader);
 sun.value=0;
 assert.equal(shader.uniforms.trafficSun.value,0);
 mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();ship.dispose();bus.dispose();
});
