import fs from 'node:fs';
import zlib from 'node:zlib';
import {makeStudy,authoredIds} from './seoul-100-models.mjs';
import {faces,glb,render,png} from './voxel-artifacts.mjs';
const catalog=JSON.parse(fs.readFileSync('scripts/seoul-100-catalog.json','utf8'));
const original='apps/web/public/studies/seoul-five/',out='apps/web/public/studies/seoul-100/';
fs.mkdirSync(out,{recursive:true});
const old=JSON.parse(fs.readFileSync(original+'manifest.json','utf8')),manifest=[];
if(authoredIds.length!==95||catalog.length!==100)throw Error('Catalog coverage');
for(const row of catalog){
 const previous=old.find(m=>m.id===row.id);
 if(previous){for(const ext of ['glb','png','voxels.json'])fs.copyFileSync(original+previous.filename+'.'+ext,out+previous.filename+'.'+ext);manifest.push({...previous,district:row.district,brief:row.brief,reviewStatus:[6,7].includes(row.number)?'기존 시안 · 곡면 재제작 필요':'기존 5종 시안 · 외관 대조 필요'});continue;}
 const model=makeStudy(row),mesh=faces(model),filename=`${row.id}_${model.english}_v01`;
 fs.writeFileSync(out+filename+'.glb',glb(model,mesh));fs.writeFileSync(out+filename+'.png',render(mesh));fs.writeFileSync(out+filename+'.voxels.json',JSON.stringify({id:model.id,pitch:model.pitch,units:'meters',cells:model.cells}));
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const c of model.cells)for(const [i,k]of ['x','y','z'].entries()){min[i]=Math.min(min[i],c[k]);max[i]=Math.max(max[i],c[k]+1);}
 manifest.push({...row,english:model.english,description:row.brief,filename,voxels:model.cells.length,triangles:mesh.length*2,voxelMeters:model.pitch,dimensions:max.map((v,i)=>(v-min[i])*model.pitch),palette:[...new Set(model.cells.map(c=>c.color))],reviewStatus:model.reviewStatus});
 console.log(row.id,row.name,model.cells.length);
}
fs.writeFileSync(out+'manifest.json',JSON.stringify(manifest,null,2));
for(let page=0;page<10;page++){
 const w=1500,h=540,board=Buffer.alloc(w*h*3,235);
 for(let i=0;i<10;i++){
  const m=manifest[page*10+i],file=fs.readFileSync(out+m.filename+'.png'),parts=[];
  for(let p=8;p<file.length;){const n=file.readUInt32BE(p);if(file.toString('ascii',p+4,p+8)==='IDAT')parts.push(file.subarray(p+8,p+8+n));p+=n+12;}
  const raw=zlib.inflateSync(Buffer.concat(parts)),x0=i%5*300,y0=Math.floor(i/5)*270;
  for(let y=0;y<270;y++)for(let x=0;x<300;x++){const p=Math.floor(y/270*900)*3001+1+Math.floor(x/300*1000)*3;board.set(raw.subarray(p,p+3),((y+y0)*w+x+x0)*3);}
 }
 fs.writeFileSync(out+`overview-${page+1}.png`,png(w,h,board));
}
fs.writeFileSync(out+'README.txt','POCKETTECTURE 서울 100종 복셀 형태 시안 v01\n기존 5종 + 추가 95종. 실제 건물 외관 대조 전의 목록 기반 디자인 시안입니다.\n서울시청·DDP는 기존 버전을 보존했으며 곡면 재제작 대상입니다.\nGLB / PNG / voxels.json. 모델별 크기 맞춤 표시이며 실측 축척이 아닙니다.\nmanifest.json에서 ID, 이름, 지역, 원래 모델링 요청, 검토 상태를 확인하세요.\noverview 1~10은 ID 순서로 각 10개, 왼쪽에서 오른쪽, 위에서 아래입니다.\nsource 폴더의 생성기는 저장소 루트에서 node scripts/build-seoul-100.mjs로 실행합니다. 기존 5종 파일 필요.\n');
console.log('Complete:',manifest.length,'models');
