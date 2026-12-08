import * as THREE from 'three';
import {cellCenter,EXPLORE_RADIUS} from '../../../packages/contracts/exploration';
import {localMeters,type Coordinate} from './planetGeometry';
// Temporary model-review override. Set false to restore exploration silhouettes.
// This changes materials only; discovery and collection state stay untouched.
export const DEVELOPMENT_SHOW_LANDMARK_COLORS=true;
// Match the fully revealed inner disk of the ground's exploration mask.
export function isLandmarkRevealed(c:Coordinate,visited:Set<string>,position:Coordinate|null,preview:Coordinate|null=null){
 const near=(p:Coordinate)=>{const d=localMeters(c,p);return Math.hypot(d.x,d.z)<=EXPLORE_RADIUS*.65;};
 if(position&&near(position)||preview&&near(preview))return true;
 for(const key of visited)if(near(cellCenter(key)))return true;
 return false;
}
export function setLandmarkRevealed(root:THREE.Object3D,revealed:boolean){
 revealed=DEVELOPMENT_SHOW_LANDMARK_COLORS||revealed;
 if(root.userData.revealed===revealed)return;root.userData.revealed=revealed;
 root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;
  if(!o.userData.landmarkOriginal){o.userData.landmarkOriginal=o.material;o.userData.landmarkBlack=new THREE.MeshBasicMaterial({color:0x000000,side:THREE.DoubleSide,fog:false});}
  o.material=revealed?o.userData.landmarkOriginal:o.userData.landmarkBlack;
 });
}
export function disposeLandmark(root:THREE.Object3D){
 const materials=new Set<THREE.Material>();root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;o.geometry.dispose();for(const value of [o.material,o.userData.landmarkOriginal,o.userData.landmarkBlack])for(const m of Array.isArray(value)?value:[value])if(m)materials.add(m);});
 for(const m of materials)m.dispose();root.clear();
}
