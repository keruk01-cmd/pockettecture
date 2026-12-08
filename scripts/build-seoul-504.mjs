import {candidateStudy} from './seoul-504-studies.mjs';
import fs from 'node:fs';
import {VoxelModel,P} from './seoul-study-models.mjs';
import {faces,glb,render} from './voxel-artifacts.mjs';

const dir='apps/web/public/studies/seoul-100/';
const manifest=JSON.parse(fs.readFileSync(dir+'manifest.json'));
const source=fs.readFileSync(process.argv[2],'utf8');
const candidates=[];
let district;
for(const line of source.split(/^## 5\./m)[0].split(/\r?\n/)){
  if(line.startsWith('### ')) district=line.split(' ')[1];
  if(!line.startsWith('| BLD-')) continue;
  const [id,name,category,origin]=line.split('|').slice(1,5).map(v=>v.trim());
  const existing=manifest.find(m=>m.name===name || (origin.startsWith('M') && m.catalogNumber===Number(origin.slice(1))));
  candidates.push({id,name,district,category,origin,modelId:existing?.id??null});
}
if(candidates.length!==504 || new Set(candidates.map(r=>r.id)).size!==504) throw Error('Invalid candidate list');
const studies=[
 ['경사지의 초소와 유리 증축부, 돌출 전망 데크',m=>{
   for(let z=-9;z<=8;z++) m.box(-13,0,z,13,Math.floor((9-z)/3),z,P.earth,'site');
   m.box(-10,5,-6,-3,10,1,P.stone);
   m.box(-2,6,-6,9,11,1,P.glass);
   m.box(-11,11,-7,-3,11,2,P.dark);
   m.box(-3,12,-7,10,12,2,P.dark);
   m.box(-10,5,2,12,5,6,'#a48663');
   for(let x=-9;x<=12;x+=3) m.box(x,6,6,x,7,6,P.dark);
   m.box(-9,8,6,12,8,6,P.dark);
 }],
 ['공원 방향으로 열리는 중첩 박공지붕',m=>{
   for(const [x,z,d] of [[-8,-4,9],[0,-8,11],[8,-5,9]]){
     m.box(x-4,0,z,x+4,5,z+d,P.stone);
     for(let i=-4;i<=4;i++){
       const y=10-Math.abs(i);
       m.box(x+i,2,z+d,x+i,y-1,z+d,P.glass);
       m.box(x+i,y,z-1,x+i,y,z+d+1,'#705e50');
     }
   }
 }],
 ['엇갈린 전시 매스와 수직 루버 입면',m=>{
   m.box(-8,0,-5,8,4,6,P.dark);
   for(const [x,z,y,w,d,h] of [[-12,-5,4,12,10,10],[-2,-9,7,14,12,10],[2,1,4,9,7,9]]){
     m.box(x,y,z,x+w,y+h,z+d,'#868b89');
     for(let i=0;i<=w;i+=2) for(const side of [z-1,z+d+1]) m.box(x+i,y-(i%3),side,x+i,y+h,side,P.silver);
     for(let i=0;i<=d;i+=2) for(const side of [x-1,x+w+1]) m.box(side,y,z+i,side,y+h,z+i,P.light);
   }
 }],
 ['경부·영동선의 긴 본관과 반복되는 승차장 캐노피',m=>{
   m.box(-22,0,-6,22,11,2,P.stone);
   for(const y of [3,6,9]) for(let x=-21;x<=20;x+=3) m.box(x,y,3,x+1,y,3,P.dark);
   m.box(-23,12,-7,23,12,3,P.trim);
   for(let x=-21;x<=19;x+=5){
     m.box(x,0,9,x,3,9,P.dark);
     m.box(x-1,4,3,x+2,4,11,P.silver);
   }
 }]
];
const work=studies.map(([description,build],i)=>({row:candidates.find(r=>r.id==='BLD-0'+(501+i)),number:240+i,description,build,extra:{}}));
let next=244;
for(const row of candidates){
  if((row.modelId && Number(row.modelId.slice(3))<244) || work.some(item=>item.row===row))continue;
  const [description,build,extra={reviewStatus:'유형 기반 개념 모델 · 개별 외관과 치수 미검증'}]=candidateStudy(row);
  work.push({row,number:next++,description,build,extra});
}
for(const {row,number,description,build,extra} of work){
  const bld=row.id,id='PT-'+number;
  if(process.argv.includes('--facades') && !extra.photoUrl && !extra.streetUrl)continue;
  if(process.argv.includes('--outlines') && !extra.sources) continue;
  const prior=manifest.find(r=>r.id===id);
  if(prior && prior.buildingId!==bld) throw Error('ID collision '+id);
  const m=new VoxelModel(id,row.name,id,1,description);
  build(m);
  const model=m.finish(), mesh=faces(model), filename=id+'_SeoulAsset'+number+'_v01';
  const views=[filename+'-rear.png',filename+'-top.png'];
  fs.writeFileSync(dir+filename+'.glb',glb(model,mesh));
  fs.writeFileSync(dir+filename+'.voxels.json',JSON.stringify({id,pitch:model.pitch,units:'meters',cells:model.cells}));
  for(const [file,angle] of [[filename+'.png',{elevation:26}],[views[0],{azimuth:225,elevation:26}],[views[1],{elevation:80}]]) fs.writeFileSync(dir+file,render(mesh,angle));
  const entry={id,buildingId:bld,name:row.name,district:row.district,english:id,description,brief:description,massConcept:description,filename,views,revision:1,reviewStatus:'형태 검토용 매스 시안 · 치수와 배치 미검증',voxels:model.cells.length,triangles:mesh.length*2,voxelMeters:model.pitch,dimensions:['x','y','z'].map(k=>(Math.max(...model.cells.map(c=>c[k]))-Math.min(...model.cells.map(c=>c[k]))+1)*model.pitch),palette:[...new Set(model.cells.map(c=>c.color))],...extra};
  if(prior) Object.assign(prior,entry); else manifest.push(entry);
  row.modelId=id;
}
for(const row of candidates){const entry=manifest.find(m=>m.id===row.modelId);if(entry)entry.buildingId=row.id;}
fs.writeFileSync(dir+'manifest.json',JSON.stringify(manifest,null,2));
fs.writeFileSync(dir+'candidates-504.json',JSON.stringify(candidates,null,2));
