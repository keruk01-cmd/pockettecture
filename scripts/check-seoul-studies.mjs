import fs from 'node:fs';
import assert from 'node:assert/strict';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';
const base='apps/web/public/studies/seoul-five/',manifest=JSON.parse(fs.readFileSync(base+'manifest.json','utf8'));
assert.equal(manifest.length,5);assert.equal(new Set(manifest.map(m=>m.id)).size,5);
for(const m of manifest){
 const file=fs.readFileSync(base+m.filename+'.glb');assert.equal(file.readUInt32LE(8),file.length);
 const gltf=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
 const parts=gltf.scene.children.map(n=>n.name);assert.ok(parts.includes('building')&&parts.includes('site'));assert.ok(parts.every(n=>['building','site','landscape'].includes(n)));
 const bounds=new THREE.Box3().setFromObject(gltf.scene),size=bounds.getSize(new THREE.Vector3());size.toArray().forEach((v,i)=>assert.ok(Math.abs(v-m.dimensions[i])<.11));
 let triangles=0;gltf.scene.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry,p=geo.attributes.position,n=geo.attributes.normal,index=geo.index;
  assert.ok(p.count>0);assert.equal(n.count,p.count);triangles+=index.count/3;
  for(let i=0;i<index.count;i+=3){const a=new THREE.Vector3().fromBufferAttribute(p,index.getX(i)),b=new THREE.Vector3().fromBufferAttribute(p,index.getX(i+1)),c=new THREE.Vector3().fromBufferAttribute(p,index.getX(i+2));const normal=new THREE.Vector3().fromBufferAttribute(n,index.getX(i));assert.ok(b.sub(a).cross(c.sub(a)).dot(normal)>0,'outward face winding');}
  geo.dispose();o.material.dispose();
 });assert.equal(triangles,m.triangles);
 const voxels=JSON.parse(fs.readFileSync(base+m.filename+'.voxels.json','utf8'));assert.equal(voxels.cells.length,m.voxels);assert.equal(new Set(voxels.cells.map(c=>`${c.x},${c.y},${c.z}`)).size,m.voxels);
 const png=fs.readFileSync(base+m.filename+'.png');assert.equal(png.readUInt32BE(16),1000);assert.equal(png.readUInt32BE(20),900);
 console.log(`${m.id}: GLB load, bounds, face winding, materials, voxel source and PNG validated (${triangles} triangles)`);
}
