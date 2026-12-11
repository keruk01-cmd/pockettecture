import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {build} from 'esbuild';
import {animalFigure} from '../apps/web/src/animalFigures.ts';
import {VoxelModel} from './seoul-study-models.mjs';
import {extendEccLandings} from './ecc-landings.mjs';
import {faces,glb} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';

const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
const models=new URL('models/',root);
const originals=new URL('../seoul-100/',root);
fs.mkdirSync(models,{recursive:true});
const catalog=[];
const reports={};
const file=(id,v)=>id+'_'+v+'.glb';
const original=(stem)=>JSON.parse(fs.readFileSync(new URL(stem+'.voxels.json',originals)));
function stats(bytes){
  const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  const triangles=doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+doc.accessors[p.indices??p.attributes.POSITION].count/3,0);
  return {bytes:bytes.length,gzip:gzipSync(bytes,{level:9}).length,triangles,meshes:doc.meshes.length};
}
function addModel(model,rev,transformY=y=>y){
  const exposed=faces(model);
  const changeHeight=mesh=>mesh.map(f=>({...f,v:f.v.map(([x,y,z])=>[x,transformY(y),z])}));
  const raw=glb(model,changeHeight(exposed));
  const packed=glb(model,changeHeight(greedyFaces(exposed)),{shareVertices:true});
  reports[model.id]={raw:stats(raw),final:stats(packed)};
  fs.writeFileSync(new URL(file(model.id,rev),models),packed);
}
// The rendered height multiplier is relative to ground, including adjoining elevated paths.
const ddp=original('PT-007_DDP_v04');
ddp.english='DDP - vertical relief study';
addModel(ddp,'v05',y=>y<=3?y:3+(y-3)*1.2);

const ecc=original('PT-017_Civic_v02');
const garden=new VoxelModel(ecc.id,'ECC','ECC - continuous roof gardens',ecc.pitch,'');
for(const c of ecc.cells)garden.put(c.x,c.y,c.z,c.color,c.part);
extendEccLandings(garden,ecc.cells,false);
for(const sign of [-1,1])for(let z=45;z<=49;z++){
  for(let x=-22;x<=22;x++){
    const col=[...garden.cells.values()].filter(c=>c.x===x&&c.z===sign*z);
    const highest=col.reduce((a,b)=>a.y>b.y?a:b);
    assert.equal(highest.part,Math.abs(x)<=5?'site':'landscape');
  }
}
addModel(garden.finish(),'v04');
fs.copyFileSync(new URL('../docs/modeling/records/PT-017_v03/PT-017_Civic_v03.glb',import.meta.url),new URL(file('PT-017','v03'),models));

const gate=new VoxelModel('PT-019','독립문','Independence Gate - symmetric stepped plinth',2,'');
const stone='#d4c7ad',trim='#eee4cd';
gate.base(20,17);
for(let i=0;i<3;i++)gate.box(-15+i,3+i,-10+i,15-i,3+i,10-i,i===2?stone:'#c8bfad','site');
for(let x=-10;x<=10;x++){
  const arch=Math.abs(x)<=4?14+Math.floor(Math.sqrt(16-x*x)):5;
  gate.box(x,arch+1,-4,x,25,4,stone);
  if(Math.abs(x)<=4)gate.box(x,arch+1,-3,x,arch+1,3,'#965f4b');
  if(Math.abs(x)>=8)gate.box(x,6,-5,x,25,5,'#dacfba');
}
gate.box(-11,26,-6,11,27,6,trim);
for(const z of [-5,5]){
  gate.box(-10,30,z,10,30,z,stone);
  for(let x=-10;x<=10;x+=2)gate.box(x,28,z,x,29,z,stone);
}
for(const x of [-10,10]){
  gate.box(x,30,-5,x,30,5,stone);
  for(let z=-5;z<=5;z+=2)gate.box(x,28,z,x,29,z,stone);
}
for(const x of [-9,9])for(const z of [-4,4])gate.box(x-1,28,z-1,x+1,31,z+1,'#c6bca7');
for(const c of gate.cells.values()){
  assert.equal(gate.cells.get([-c.x,c.y,c.z].join(','))?.color,c.color);
  if(c.part==='building'&&c.y===6)assert.equal(gate.cells.get([c.x,5,c.z].join(','))?.part,'site');
}
// Shallow risers keep the raised platform legible at the original two-metre pitch.
addModel(gate.finish(),'v03',y=>y<=3?y:y<=6?3+(y-3)*.25:y-2.25);

const buildings=[
  ['007','DDP','비정형 외피','지면 위 높이만 1.2배 강조해 낮은 북측과 높은 남측의 순서를 보존했습니다.','v05'],
  ['001','경복궁 경회루','전통 누각','v02의 팔작지붕과 48개 누하주를 비교 기준으로 유지했습니다.','v02'],
  ['017','이화여대 ECC','선큰 캠퍼스','v04에서 양옆 녹지를 남북 끝까지 이었습니다. 가운데 경사로와 대계단은 v03의 높이 그대로입니다.','v03','v04'],
  ['028','롯데월드타워','초고층','기단에서 정상까지 이어지는 두 갈래의 크라운을 확인하세요.','v02'],
  ['019','독립문','기념물','v03은 홍예 중심을 기준으로 좌우가 대칭입니다. 계단의 최상단이 문기둥과 통로 전체를 받칩니다.','v02','v03'],
  ['005','서울도서관','공공도서관','중앙 시계와 녹청색 돔, 석재 입면의 반복을 비교하세요.'],
  ['006','서울시청 신청사','공공청사','앞으로 굽은 유리 입면과 깊은 처마 아래 공간을 비교하세요.'],
  ['008','서소문성지 역사박물관','지하 박물관','공원 지면과 붉은 벽돌 선큰 마당 사이의 단차를 비교하세요.'],
  ['009','국립중앙박물관','대형 전시관','긴 지붕 아래 열린마당이 앞뒤로 통하는지 돌려 보세요.'],
  ['014','서울새활용플라자','산업·문화 시설','두 작업동 사이의 연결동과 비워진 하부를 비교하세요.']
];
const list=fs.readdirSync(originals);
function version(key,url){
  const bytes=fs.readFileSync(new URL(url,root));
  return {key,url,...stats(bytes)};
}
for(const [num,name,type,note,...extra] of buildings){
  const id='PT-'+num;
  const versions=list.filter(n=>n.startsWith(id+'_')&&/_v\d+\.glb$/.test(n)).map(n=>version(n.match(/_(v\d+)\.glb$/)[1],'../seoul-100/'+n));
  for(const key of extra)if(!versions.some(v=>v.key===key))versions.push(version(key,'models/'+file(id,key)));
  versions.sort((a,b)=>a.key.localeCompare(b.key));
  assert.equal(new Set(versions.map(v=>v.key)).size,versions.length,id);
  catalog.push({id,name,type,note,category:'building',versions});
}

const animals=[
 ['elephant','코끼리','어린이대공원','코끝이 위로 말린 윤곽을 길게 잡았습니다.'],
 ['tiger','호랑이','북한산','이마 윗면까지 짙은 줄무늬를 이었습니다.'],
 ['deer','사슴','서울숲','좌우 뿔 끝에 뒤로 벌어지는 가지를 더했습니다.'],
 ['zebra','얼룩말','어린이대공원','갈기가 목 뒤에서 귀 아래까지 이어집니다.'],
 ['fox','여우','불암산','꼬리 뿌리는 굵게, 흰 끝은 가늘게 잡았습니다.'],
 ['squirrel','다람쥐','관악산','꼬리 끝이 등을 향해 다시 꺾입니다.'],
 ['rabbit','토끼','선유도공원','접힌 뒷다리 아래 긴 뒷발이 앞으로 나옵니다.'],
 ['duck','청둥오리','밤섬 물가','넓고 얇은 부리가 머리 앞에서 분리됩니다.'],
 ['crane','두루미','강서습지생태공원','길고 가는 부리 끝을 한 단 더 좁혔습니다.'],
 ['dolphin','돌고래','반포한강공원 앞 한강','가늘어진 꼬리 뒤로 수평 꼬리지느러미가 벌어집니다.']
];
globalThis.FileReader=class {readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.();});}};
const exporter=new GLTFExporter();
function cycle(root,kind){
  const tracks=[],times=Array.from({length:17},(_,i)=>i/8);
  root.children.forEach((joint,i)=>{
    const role=joint.name;
    joint.name=role+'_'+i;
    if(role==='body')return;
    const values=times.flatMap(t=>{
      const phase=t*Math.PI, r=new THREE.Euler();
      if(role==='leg')r.z=kind==='crane'?-1.05:Math.sin(phase+(joint.userData.phase??0))*(kind==='elephant'?.19:.48);
      if(role==='wing')r.x=joint.userData.side*(kind==='crane'?-.72+.64*Math.sin(phase):.08*Math.sin(phase));
      if(role==='tail'){r.y=Math.sin(phase)*.27;r.z=Math.cos(phase)*.12;}
      if(role==='trunk')r.z=Math.sin(phase)*.18;
      return new THREE.Quaternion().setFromEuler(r).toArray();
    });
    tracks.push(new THREE.QuaternionKeyframeTrack(joint.name+'.quaternion',times,values));
  });
  return new THREE.AnimationClip('Cycle',2,tracks);
}
for(const [kind,name,type,note] of animals){
  const id='EG-'+kind,versions=[];
  for(const rev of ['v01','v02']){
    const figure=animalFigure(kind,rev==='v01'?'map':'study');
    const animation=cycle(figure,kind),opts={binary:true,animations:[animation]};
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
    for(const joint of figure.children)joint.material=mat;
    const write=async()=>Buffer.from(await exporter.parseAsync(figure,opts));
    let bytes=await write();
    if(rev==='v02'){
      const raw=stats(bytes);
      for(const joint of figure.children){
        const original=joint.geometry;
        const packed=mergeVertices(original,1e-6);
        assert.equal(packed.index.count,original.attributes.position.count);
        for(const attr of ['position','normal','color']){
          const a=original.attributes[attr],b=packed.attributes[attr];
          for(let i=0;i<a.count;i++)for(let k=0;k<a.itemSize;k++)
            assert.ok(Math.abs(a.getComponent(i,k)-b.getComponent(packed.index.getX(i),k))<1e-6);
        }
        // glTF uses flat face normals when NORMAL is absent. Keep the hard-edge
        // vertex splits already checked above; the box faces need no normal stream.
        packed.deleteAttribute('normal');
        joint.geometry=packed;original.dispose();
      }
      bytes=await write();reports[id]={raw,final:stats(bytes)};
    }
    fs.writeFileSync(new URL(file(id,rev),models),bytes);
    versions.push(version(rev,'models/'+file(id,rev)));
  }
  catalog.push({id,name,type,note,category:'animal',versions});
}
fs.writeFileSync(new URL('catalog.json',root),JSON.stringify(catalog,null,2)+'\n');
await build({entryPoints:['apps/web/src/comparisonViewer.mjs'],bundle:true,minify:true,format:'esm',
  legalComments:'eof',outfile:'apps/web/public/studies/model-rules/viewer.js'});
console.log(JSON.stringify(reports,null,2));
