import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {canResumeGPS,rememberGPS} from './gpsPreference.ts';
import {lightCollectible} from './cityLight.ts';
import {GroundWeather} from './groundWeather.ts';
import {BorderClouds,bankCapacity,cloudLayer,cloudNoise,orbitalClouds,alignClouds,gridOrigin} from './cloudLayers.ts';
import {anchorHaze} from './DistantTerrain.ts';
import {localMeters,fromMeters,surfacePoint} from './planetGeometry.ts';
import {inSeoul} from '../../../packages/contracts/seoul.ts';
import {zoomTargets} from './globeZoom.ts';

test('the cloud opacity mask follows the Seoul polygon on both sides of the boundary',()=>{
 const noise=cloudNoise(),sheet=orbitalClouds(noise,{value:1}),u=sheet.material.uniforms;
 const {width,height,data}=u.cityMask.value.image;
 let inside=0,outside=0;
 for(let row=0;row<height;row+=5)for(let col=0;col<width;col+=5){
  const x=((col+.5)/width-.5)*u.mapSpan.value,z=((row+.5)/height-.5)*u.mapSpan.value;
  const city=inSeoul(fromMeters(x,z,gridOrigin));
  assert.equal(data[row*width+col],city?255:0);
  if(city)inside++;else outside++;
 }
 assert.ok(inside>1000&&outside>1000);
 u.cityMask.value.dispose();sheet.geometry.dispose();sheet.material.dispose();noise.dispose();
});

test('orbital clouds and ground haze sample the same geographic point across pans, zoom and world rotation',()=>{
 const noise=cloudNoise(),sheet=orbitalClouds(noise,{value:1}),u=sheet.material.uniforms;
 const site=fromMeters(250,-480,gridOrigin),geometry=new THREE.BufferGeometry();
 for(const [x,z,radius] of [[0,0,4900],[1200,0,4900],[1200,-800,3800],[-900,500,4500],[0,0,4900]]){
  const origin=fromMeters(x,z,gridOrigin),offset=localMeters(site,origin);
  const rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler(.01,.15,-.01));
  alignClouds(sheet,origin,radius,rotation);
  assert.ok(sheet.quaternion.equals(rotation));
  const n=surfacePoint(offset.x,offset.z,0,radius).add(new THREE.Vector3(0,radius,0)).normalize();
  const horizontal=Math.hypot(n.x,n.z),s=u.surfaceRadius.value*Math.atan2(horizontal,n.y)/horizontal;
  const east=u.originMeters.value.x+n.x*s*u.longScale.value,south=u.originMeters.value.y+n.z*s;
  anchorHaze(geometry,[offset],origin);
  const point=geometry.getAttribute('hazeMeters');
  assert.ok(Math.abs(east-250)<1e-6&&Math.abs(south+480)<1e-6);
  assert.ok(Math.abs(east-point.getX(0))<.001&&Math.abs(south-point.getY(0))<.001);
 }
 geometry.dispose();u.cityMask.value.dispose();sheet.geometry.dispose();sheet.material.dispose();noise.dispose();
});

test('automatic GPS uses current browser permission, respects explicit off and stores no coordinates',async t=>{
 const saved=new Map(),storage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
 let state='prompt';
 const browser={geolocation:{},permissions:{query:async({name})=>{assert.equal(name,'geolocation');return {state};}}};
 for(const [name,value] of Object.entries({window:{isSecureContext:true},navigator:browser,localStorage:storage})){
  const old=Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{value,configurable:true});
  t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name];});
 }
 assert.equal(await canResumeGPS(),false);
 state='granted';assert.equal(await canResumeGPS(),true);
 rememberGPS(false);assert.equal(await canResumeGPS(),false);
 rememberGPS(true);assert.equal(await canResumeGPS(),true);
 assert.deepEqual([...saved.values()],['on']);
 for(state of ['prompt','denied'])assert.equal(await canResumeGPS(),false);
 state='granted';browser.permissions=undefined;assert.equal(await canResumeGPS(),false);
});

test('collection materials keep their base colour and use the shared day cycle',()=>{
 const root=new THREE.Group(),sun={value:1};
 for(const material of [new THREE.MeshStandardMaterial(),new THREE.MeshLambertMaterial()]){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(),material);
  root.add(mesh,mesh.clone());
  lightCollectible(mesh,sun);
  const shader={uniforms:{},fragmentShader:'#include <opaque_fragment>'};
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.collectibleDay,sun);
  assert.match(shader.fragmentShader,/paint=max\(diffuseColor\.rgb/);
  assert.match(shader.fragmentShader,/fill=paint\*/);
  assert.match(shader.fragmentShader,/outgoingLight\+=accent\*fill/);
  assert.equal(material.color.getHex(),0xffffff);
  mesh.geometry.dispose();material.dispose();
 }
});

test('rain and snow reach all four viewport corners across zoom and aspect changes',()=>{
 const field=new GroundWeather(),center={latitude:37.57,longitude:126.98};
 for(const aspect of [390/844,1.6])for(const kind of ['rain','snow'])for(const distance of [700,1550,2450]){
  const camera=new THREE.PerspectiveCamera(48,aspect,5,50000);
  camera.position.set(distance*.6,distance*.7,distance*.8);camera.lookAt(0,0,0);
  field.update(.02,kind,center,()=>15,4900,false,camera);
  const mesh=kind==='snow'?field.airSnow:field.airRain;
  assert.ok(mesh.visible&&mesh.material.opacity>0);
  const corners=new Set(),p=new THREE.Vector3(),pos=mesh.geometry.attributes.position;
  for(let i=0;i<mesh.geometry.drawRange.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(camera.projectionMatrix);
   if(Math.min(Math.abs(p.x),Math.abs(p.y))>.52&&Math.max(Math.abs(p.x),Math.abs(p.y))<1)
    corners.add(Math.sign(p.x)+','+Math.sign(p.y));
  }
  assert.equal(corners.size,4);
  const before=pos.array.slice();
  field.update(.1,kind,center,()=>15,4900,true,camera);
  assert.deepEqual(before,pos.array);
 }
 field.dispose();
});

test('orbital banks extend beyond the street cloud ring without exceeding the instance budget',()=>{
 const noise=cloudNoise(),clouds=cloudLayer(bankCapacity,noise),bank=new BorderClouds();
 const origin={longitude:126.765,latitude:37.555},dummy=new THREE.Object3D(),m=new THREE.Matrix4();
 const count=orbit=>{
  bank.update(clouds,origin,4900,()=>0,dummy,orbit);
  assert.ok(clouds.count<=bankCapacity);
  return clouds.count;
 };
 const local=count(0);assert.ok(count(1)>local);
 let far=0;
 for(let i=0;i<clouds.count;i++){
  clouds.getMatrixAt(i,m);
  const radial=new THREE.Vector3().setFromMatrixPosition(m);radial.y+=4900;radial.normalize();
  if(Math.acos(radial.y)*4900>4000)far++;
  assert.ok(radial.dot(new THREE.Vector3().setFromMatrixColumn(m,1).normalize())>.999);
 }
 assert.ok(far>0);assert.equal(count(0),local);
 clouds.dispose();noise.dispose();clouds.material.dispose();clouds.geometry.dispose();
});

test('close character framing keeps the same angle through a pinch',()=>{
 for(const ground of [0,23,410]){
  const near=zoomTargets(205,ground+62,.5,ground);
  assert.ok(Math.abs((near.altitude-ground)/near.distance-62/205)<.0001);
 }
});
