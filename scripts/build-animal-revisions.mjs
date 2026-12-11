import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {MeshStandardMaterial} from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {makeAnimal,compactAnimal,eyes} from './animal-study-shapes.mjs';
import {animalClips} from './animal-study-motion.mjs';

globalThis.FileReader??=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(data=>{this.result=data;this.onloadend?.();});}};
const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
const catalogFile=new URL('catalog.json',root),catalog=JSON.parse(fs.readFileSync(catalogFile));
const stats=bytes=>{
 const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
 return {bytes:bytes.length,gzip:gzipSync(bytes,{level:9}).length,triangles:doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+doc.accessors[p.indices??p.attributes.POSITION].count/3,0),meshes:doc.meshes.length};
};
const costs={},exporter=new GLTFExporter();
for(const entry of catalog.filter(e=>e.category==='animal')){
 const kind=entry.id.slice(3),figure=makeAnimal(kind),{route,clips}=animalClips(figure,kind);
 const material=new MeshStandardMaterial({roughness:1,vertexColors:true});
 figure.children.forEach(j=>j.material=material);
 const write=async()=>Buffer.from(await exporter.parseAsync(route,{binary:true,animations:clips}));
 const raw=stats(await write());compactAnimal(figure);
 const bytes=await write(),final=stats(bytes),url='models/'+entry.id+'_v03.glb';
 fs.writeFileSync(new URL(url,root),bytes);
 entry.versions=entry.versions.filter(v=>v.key!=='v03').concat({key:'v03',url,...final});
 entry.note=(eyes[kind].front?'얼굴 정면':'머리 양옆')+'에 세로로 긴 검은 눈을 두었습니다.'+
  (kind==='zebra'||kind==='tiger'?' 옆구리 줄무늬는 등에서 수직으로 이어집니다.':'');
 costs[entry.id]={raw,final};
}
fs.writeFileSync(catalogFile,JSON.stringify(catalog,null,2)+'\n');
console.log(JSON.stringify(costs,null,2));
