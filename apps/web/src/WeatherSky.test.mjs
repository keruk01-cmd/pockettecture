import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as THREE from 'three';
import {PLANET_RADIUS,surfacePoint,groundOccludes} from './planetGeometry.ts';

// Load the actual renderer class without creating a WebGL context or making weather requests.
let source=readFileSync(new URL('./WeatherSky.ts',import.meta.url),'utf8');
for(const name of ['three','suncalc','./planetGeometry','./weather','./skyArt.ts','./cloudLayers.ts','./groundWeather.ts']){
 const url=name.startsWith('.')?new URL(name.endsWith('.ts')?name:name+'.ts',import.meta.url).href:import.meta.resolve(name);
 source=source.replace("from '"+name+"'",'from '+JSON.stringify(url));
}
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {WeatherSky}=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'));

test('billowing clouds track geographic movement, remain independent of the camera, and release resources',()=>{
 const originals={matchMedia:globalThis.matchMedia,document:globalThis.document};
 globalThis.matchMedia=()=>({matches:true});globalThis.document={addEventListener(){},removeEventListener(){}};
 const refresh=WeatherSky.prototype.refresh;WeatherSky.prototype.refresh=async()=>{};
 let sky;
 try{
  const scene=new THREE.Scene();sky=new WeatherSky(scene,{setClearColor(){}});
  const camera=new THREE.PerspectiveCamera();camera.position.set(0,170,320);
  const center={longitude:126.978,latitude:37.5665};sky.update(0,camera,center);
  assert.equal(sky.clouds.parent,scene);assert.equal(sky.clouds.geometry.type,'BoxGeometry');assert.ok(sky.noise.isData3DTexture);
  assert.ok(new Set(sky.cloudSeeds.map(c=>Math.round(c.x))).size>40);
  const before=new THREE.Matrix4(),after=new THREE.Matrix4();sky.clouds.getMatrixAt(0,before);
  camera.position.x+=100;sky.update(0,camera,center);sky.clouds.getMatrixAt(0,after);
  assert.deepEqual(after.elements,before.elements);
  sky.update(0,camera,{...center,longitude:center.longitude+100/(111320*Math.cos(center.latitude*Math.PI/180))});sky.clouds.getMatrixAt(0,after);
  const seed=sky.cloudSeeds[0],wrap=n=>((n+1300)%2600+2600)%2600-1300;
  const expected=surfacePoint(wrap(seed.x-100),wrap(seed.z),seed.y);
  assert.ok(new THREE.Vector3().setFromMatrixPosition(after).distanceTo(expected)<.001);
  assert.deepEqual(sky.group.position.toArray(),[0,-PLANET_RADIUS,0]);
  for(let i=0;i<sky.clouds.count;i++){const matrix=new THREE.Matrix4();sky.clouds.getMatrixAt(i,matrix);const p=new THREE.Vector3().setFromMatrixPosition(matrix);assert.ok(p.distanceTo(new THREE.Vector3(0,-PLANET_RADIUS,0))>PLANET_RADIUS+99);}
  camera.position.set(0,170,320);camera.aspect=390/844;camera.fov=48;camera.updateProjectionMatrix();
  let orbitClouds=0;for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
   camera.position.set(Math.sin(yaw)*430,225,Math.cos(yaw)*430);camera.lookAt(0,-50,0);camera.updateMatrixWorld();
   const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   let visible=0;for(let i=0;i<sky.clouds.count;i++){const matrix=new THREE.Matrix4();sky.clouds.getMatrixAt(i,matrix);const p=new THREE.Vector3().setFromMatrixPosition(matrix),bounds=sky.clouds.geometry.boundingSphere.clone().applyMatrix4(matrix);if(frustum.intersectsSphere(bounds)&&!groundOccludes(camera.position,p))visible++;}
   orbitClouds+=visible;
  }
  assert.ok(orbitClouds>0,'cloud clusters are visible from the portrait orbit; clear sectors are intentional');
  const starPositions=sky.stars.geometry.getAttribute('position');assert.ok(Array.from({length:starPositions.count},(_,i)=>starPositions.getY(i)).some(y=>y<0));
  sky.reduced=false;sky.update(1,camera,center);sky.clouds.getMatrixAt(0,after);assert.notEqual(after.elements[12],before.elements[12]);
  sky.destroy();assert.equal(scene.children.length,0);sky=null;
 }finally{sky?.destroy();WeatherSky.prototype.refresh=refresh;Object.assign(globalThis,originals);}
});

test('day, dusk, night and overcast use actual celestial altitude and visibility',()=>{
 const originals={matchMedia:globalThis.matchMedia,document:globalThis.document,now:Date.now};
 globalThis.matchMedia=()=>({matches:true});globalThis.document={addEventListener(){},removeEventListener(){}};
 const refresh=WeatherSky.prototype.refresh;WeatherSky.prototype.refresh=async()=>{};
 let sky;
 try{
  sky=new WeatherSky(new THREE.Scene(),{setClearColor(){}});const camera=new THREE.PerspectiveCamera(),center={longitude:126.978,latitude:37.5665};
  assert.equal(sky.moon.material.depthTest,true);assert.equal(sky.moon.material.depthWrite,false);
  assert.ok(sky.dome.renderOrder<sky.moon.renderOrder&&sky.moon.renderOrder<0);
  const shader={vertexShader:'#include <project_vertex>'};sky.moon.material.onBeforeCompile(shader);assert.match(shader.vertexShader,/gl_Position.z=gl_Position.w\*0.99999/);
  assert.ok(sky.clouds.material.opacity>=.85);
  for(const [instant,cloud,day] of [['2026-12-07T03:00:00Z',0,true],['2026-12-07T08:00:00Z',0,true],['2026-12-07T15:00:00Z',0,false],['2026-12-07T03:00:00Z',1,true],['2026-12-07T15:00:00Z',1,false]]){
   Date.now=()=>Date.parse(instant);sky.lastAstronomy=0;sky.weather={time:Date.now(),cloud,wind:0,direction:0,code:0,rain:0,showers:0,snowfall:0};sky.update(0,camera,center);
   assert.equal(sky.sun.visible,day,instant+' sun');
   if(day)assert.ok(sky.sun.position.y>0);
   if(!day){assert.equal(sky.moon.visible,true);assert.ok(sky.ambient.intensity>=1.6);assert.ok(sky.stars.material.opacity>.3);}else if(cloud===1)assert.equal(sky.moon.visible,false);
   if(day)assert.equal(sky.stars.material.opacity,0);
   assert.ok(sky.stars.geometry.getAttribute('position').count>=2200);
   assert.equal(sky.dome.material.uniforms.starlight.value===0,day);
  }
 }finally{sky?.destroy();WeatherSky.prototype.refresh=refresh;Date.now=originals.now;globalThis.matchMedia=originals.matchMedia;globalThis.document=originals.document;}
});

test('sky previews are reversible and orbit stars fade on returning to a sunny street',()=>{
 const originals={matchMedia:globalThis.matchMedia,document:globalThis.document};
 const refresh=WeatherSky.prototype.refresh;
 globalThis.matchMedia=()=>({matches:true});
 globalThis.document={addEventListener(){},removeEventListener(){}};
 WeatherSky.prototype.refresh=async()=>{};
 let sky;
 try{
  sky=new WeatherSky(new THREE.Scene(),{setClearColor(){}});
  const camera=new THREE.PerspectiveCamera(),center={longitude:126.978,latitude:37.5665};
  const live={time:Date.now(),cloud:.9,wind:0,direction:0,code:63,rain:1,showers:0,snow:0};
  sky.weather=live;
  const frame=()=>sky.update(.01,camera,center,()=>0,4900);
  camera.position.set(0,140,200);
  sky.setMode('snow');frame();
  assert.ok(sky.snowCover.value>.8);
  assert.ok(sky.precip.drops.visible&&!sky.precip.rain.visible);
  sky.setMode('night');frame();
  assert.ok(sky.artNight&&sky.stars.visible);
  sky.setMode('sunset');frame();
  assert.ok(sky.lightCycle.value>0&&sky.lightCycle.value<.6);
  sky.setMode('clear');frame();
  assert.ok(!sky.stars.visible&&!sky.precip.visible);
  camera.position.set(0,7000,12000);frame();
  assert.ok(sky.stars.visible);
  camera.position.set(0,140,200);frame();
  assert.equal(sky.stars.visible,false);
  sky.setMode('live');frame();
  assert.equal(sky.weather,live);
  assert.equal(sky.snowCover.value,0);
  assert.ok(sky.precip.rain.visible&&!sky.precip.drops.visible);
  assert.ok(sky.precip.rain.geometry.drawRange.count/2<170);
  assert.equal(sky.sheet.visible,false);
  for(const mode of ['live','snow','rain']){
   sky.setMode(mode);
   sky.update(.01,camera,center,()=>0,4900,()=>0,true);
   assert.ok(!sky.precip.visible&&sky.precip.children.every(m=>m.geometry.drawRange.count===0),'globe request clears rain and snow before the camera moves');
   camera.position.set(0,800,1200);
   sky.update(.01,camera,center,()=>0,2000);
   assert.ok(sky.orbit.value>0&&!sky.precip.visible,'no particles during the return from orbit');
   sky.setMode(mode);camera.position.set(0,700,1350);frame();
   assert.ok(sky.precip.visible&&sky.sheet.visible);
   assert.ok(sky.sheet.material.uniforms.amount.value>0&&sky.sheet.material.uniforms.amount.value<1);
   camera.position.set(0,2600,1800);frame();
   assert.equal(sky.precip.visible,false,'high orbit has no precipitation even with a steep camera');
   camera.position.set(0,2900,4800);frame();
   assert.equal(sky.sheet.material.uniforms.amount.value,1);
   assert.equal(sky.sheet.geometry.type,'SphereGeometry');
   assert.ok(sky.sheet.scale.x>4900);
   assert.equal(sky.clouds.count,0);
   assert.equal(sky.precip.visible,false);
   assert.ok(sky.precip.children.every(m=>!m.visible&&m.geometry.drawRange.count===0));
   camera.position.set(0,140,200);frame();
   assert.ok(sky.precip.visible&&!sky.sheet.visible);
  }
 }finally{sky?.destroy();WeatherSky.prototype.refresh=refresh;Object.assign(globalThis,originals);}
});

