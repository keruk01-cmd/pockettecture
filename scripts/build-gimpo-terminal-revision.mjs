import fs from 'node:fs';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Raycaster,Vector3} from 'three';
import {VoxelModel} from './seoul-study-models.mjs';
import {faces,glb} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';
import {checkCubeFaces} from './check-building-cubes.mjs';

const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
const model=new VoxelModel('PT-437','김포공항 국내선 여객청사','Gimpo Domestic Passenger Terminal',2.4,'');
model.base(64,33);
const glass='#88aaa8',frame='#8e9e99',roof='#8c9b9c',deck='#b8b8a9';
for(let x=-43;x<=43;x++){
  const crown=Math.round(2.5*(1-(x/43)**2));
  for(let z=-12;z<=9;z++){
    const height=11+crown+Math.round(2*(1-Math.min(1,Math.abs(z+2)/9)));
    if(z===-12||z===9||x===-43||x===43){
      for(let y=3;y<=height;y++){
        if(z===9&&y>=8&&y<=10&&(Math.abs(x-20)<=2||Math.abs(x+20)<=2))continue;
        const mullion=(z===9||z===-12?x:z)%5===0||y===7;
        model.put(x,y,z,mullion?frame:glass,mullion?'building':'glass');
      }
    }
    model.put(x,height+1,z,roof);
    if(z===9)model.box(x,height+1,10,x,height+1,12,roof);
  }
}
for(const x of [-59,-41,41,59])model.box(x,3,14,x+1,6,14,'#adaf9f');
for(let x=-58;x<=58;x+=10)model.box(x,3,18,x,6,18,'#adb3a8');
model.box(-59,7,10,59,7,18,deck,'site');
for(let x=-47;x<=49;x+=8)model.box(x,8,16,x,11,16,frame);
model.box(-53,12,14,53,12,17,'#b8c9c4','glass');
// Long airside concourse meets the hall across the rear. Ribbed ends read at map scale.
model.box(-58,3,-22,58,5,-14,'#a2aaa7');
for(let x=-58;x<=58;x++){
  const rib=x%6===0;
  model.box(x,6,-22,x,9,-14,rib?frame:glass,rib?'building':'glass');
  model.box(x,10,-23,x,10,-13,roof);
}
model.box(-23,5,-14,22,10,-11,'#aeb6ac');
for(const x of [-44,-23,0,23,44]){
  model.box(x-1,6,-28,x+1,7,-23,'#b0b7ac');
  model.box(x-1,8,-28,x+1,8,-23,roof);
}
const exposed=faces(model.finish()),merged=greedyFaces(exposed);
const compact={shareVertices:true,compactFlat:true,shareFlatCorners:true};
const pack=glb(model,merged,compact),raw=glb(model,exposed,compact);
const {scene}=await new GLTFLoader().parseAsync(pack.buffer.slice(pack.byteOffset,pack.byteOffset+pack.length),'');
scene.updateMatrixWorld(true);
checkCubeFaces(scene,model.pitch);
const down=(x,z)=>new Raycaster(new Vector3(x*2.4,160,z*2.4),new Vector3(0,-1,0)).intersectObject(scene,true)[0]?.point.y;
assert.ok(down(0,0)>down(42.4,0)&&down(0,0)>down(0,-19));
const entry=new Raycaster(new Vector3(20.4*2.4,9.4*2.4,70),new Vector3(0,0,-1)).intersectObject(scene,true)[0];
assert.ok(entry&&entry.point.z<8*2.4,'public entrance blocked');
const measure=b=>{const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));return {bytes:b.length,gzip:gzipSync(b,{level:9}).length,triangles:doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+doc.accessors[p.indices].count/3,0),meshes:doc.meshes.length};};
const catalogFile=new URL('catalog.json',root),catalog=JSON.parse(fs.readFileSync(catalogFile));
const row=catalog.find(r=>r.id===model.id),url='models/PT-437_v03.glb';
row.versions=row.versions.filter(v=>v.key!=='v03').concat({key:'v03',url,...measure(pack)});
row.reference='https://www.gansam.com/m/works/work.php?idx=4085&ptype=view';
row.note='국내선 여객홀의 넓은 곡면 지붕, 두 높이의 승하차면과 뒤쪽 탑승동을 비교하세요. v01은 공통 유형, v02는 수치지도에 잡힌 좁은 윤곽입니다.';
fs.writeFileSync(new URL(url,root),pack);
fs.writeFileSync(catalogFile,JSON.stringify(catalog,null,2)+'\n');console.log(JSON.stringify({raw:measure(raw),final:measure(pack)}));

