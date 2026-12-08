import * as THREE from 'three';
export const PLANET_RADIUS=1000;
export type Coordinate={longitude:number;latitude:number};
export function localMeters(p:Coordinate,origin:Coordinate){return {x:(p.longitude-origin.longitude)*111320*Math.cos(origin.latitude*Math.PI/180),z:-(p.latitude-origin.latitude)*110574};}
export function fromMeters(x:number,z:number,origin:Coordinate):Coordinate{return {longitude:origin.longitude+x/(111320*Math.cos(origin.latitude*Math.PI/180)),latitude:origin.latitude-z/110574};}
export function surfacePoint(x:number,z:number,height=0,radius=PLANET_RADIUS){const d=Math.hypot(x,z),angle=d/radius,r=radius+height,s=d?Math.sin(angle)*r/d:0;return new THREE.Vector3(x*s,Math.cos(angle)*r-radius,z*s);}
export function placeOnSurface(object:THREE.Object3D,p:Coordinate,origin:Coordinate,height=0,radius=PLANET_RADIUS){const {x,z}=localMeters(p,origin);object.position.copy(surfacePoint(x,z,height,radius));const normal=object.position.clone().add(new THREE.Vector3(0,radius,0)).normalize();object.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),normal);}
export function groundOccludes(camera:THREE.Vector3,point:THREE.Vector3){const sphere=new THREE.Sphere(new THREE.Vector3(0,-PLANET_RADIUS,0),PLANET_RADIUS-.5),ray=new THREE.Ray(camera.clone(),point.clone().sub(camera).normalize()),hit=ray.intersectSphere(sphere,new THREE.Vector3());return !!hit&&camera.distanceTo(hit)+.1<camera.distanceTo(point);}
