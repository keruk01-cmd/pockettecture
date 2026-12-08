import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {PLANET_RADIUS,surfacePoint,localMeters,fromMeters,placeOnSurface,groundOccludes} from './planetGeometry.ts';
test('ground lies on a real sphere and GPS coordinates round trip without screen distortion',()=>{
 const origin={longitude:126.991,latitude:37.566},p={longitude:126.993,latitude:37.569};
 const m=localMeters(p,origin),restored=fromMeters(m.x,m.z,origin);assert.ok(Math.abs(restored.longitude-p.longitude)<1e-9);assert.ok(Math.abs(restored.latitude-p.latitude)<1e-9);
 for(const [x,z] of [[0,0],[50,-200],[300,-600]])assert.ok(Math.abs(surfacePoint(x,z).distanceTo(new THREE.Vector3(0,-PLANET_RADIUS,0))-PLANET_RADIUS)<1e-8);
 const g=new THREE.Group();placeOnSurface(g,p,origin);const up=new THREE.Vector3(0,1,0).applyQuaternion(g.quaternion),normal=g.position.clone().add(new THREE.Vector3(0,PLANET_RADIUS,0)).normalize();assert.ok(up.distanceTo(normal)<1e-8);
});
test('horizon hides the foot of a building before its roof, then the whole building',()=>{
 const camera=new THREE.Vector3(0,170,320),angle=Math.acos(PLANET_RADIUS/camera.distanceTo(new THREE.Vector3(0,-PLANET_RADIUS,0)))-Math.atan2(camera.z,camera.y+PLANET_RADIUS),horizon=angle*PLANET_RADIUS;
 assert.equal(groundOccludes(camera,surfacePoint(0,-horizon*.5)),false);
 assert.equal(groundOccludes(camera,surfacePoint(0,-horizon-55)),true);
 assert.equal(groundOccludes(camera,surfacePoint(0,-horizon-55,18)),false);
 assert.equal(groundOccludes(camera,surfacePoint(0,-horizon-500,18)),true);
});
test('one world rotation brings the target under the camera without moving individual buildings',()=>{
 const target=surfacePoint(180,-90).add(new THREE.Vector3(0,PLANET_RADIUS,0)),rotation=new THREE.Quaternion().setFromUnitVectors(target.clone().normalize(),new THREE.Vector3(0,1,0));
 assert.ok(target.clone().applyQuaternion(rotation).distanceTo(new THREE.Vector3(0,PLANET_RADIUS,0))<1e-8);
 const a=surfacePoint(15,20),b=surfacePoint(80,120),before=a.distanceTo(b);a.add(new THREE.Vector3(0,PLANET_RADIUS,0)).applyQuaternion(rotation);b.add(new THREE.Vector3(0,PLANET_RADIUS,0)).applyQuaternion(rotation);assert.ok(Math.abs(a.distanceTo(b)-before)<1e-8);
});
