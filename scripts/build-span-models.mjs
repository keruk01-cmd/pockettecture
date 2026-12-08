import fs from 'node:fs';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {bridges,scenicParts} from '../apps/web/src/scenicParts.ts';
globalThis.FileReader=class {readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.();});}};
const dir='apps/web/public/studies/bridges';fs.mkdirSync(dir,{recursive:true});
for(const [id,[a,b]] of Object.entries(bridges)){
 const origin={longitude:(a[0]+b[0])/2,latitude:(a[1]+b[1])/2};
 const parts=scenicParts(origin,()=>0).filter(part=>part.pieceId===id),segments=[];
 for(const p of parts){const g=new THREE.BoxGeometry(p.width,p.height,p.depth);if(p.tilt)g.rotateX(p.tilt);g.rotateY(p.angle);g.translate(p.x,p.elevation,p.z);const rgb=new THREE.Color(p.color),colors=new Float32Array(g.attributes.position.count*3);for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);g.setAttribute('color',new THREE.BufferAttribute(colors,3));segments.push(g);}
 const mesh=new THREE.Mesh(mergeGeometries(segments),new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));mesh.name=id;
 const glb=await new GLTFExporter().parseAsync(mesh,{binary:true});fs.writeFileSync(dir+'/'+id+'.glb',Buffer.from(glb));
}
