import fs from 'node:fs';
import {expansionDefinitions,makeExpansion} from './seoul-expansion-b02.mjs';
import {faces,glb,render} from './voxel-artifacts.mjs';
const out='apps/web/public/studies/seoul-b02/';fs.mkdirSync(out,{recursive:true});const manifest=[];
for(const d of expansionDefinitions){const m=makeExpansion(d),mesh=faces(m),filename=m.id+'_SeoulAsset'+d[0]+'_v01',min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const c of m.cells)for(const [i,k]of ['x','y','z'].entries()){min[i]=Math.min(min[i],c[k]);max[i]=Math.max(max[i],c[k]+1);}
 fs.writeFileSync(out+filename+'.glb',glb(m,mesh));fs.writeFileSync(out+filename+'.png',render(mesh,{elevation:24}));fs.writeFileSync(out+filename+'-rear.png',render(mesh,{elevation:24,azimuth:225}));fs.writeFileSync(out+filename+'-top.png',render(mesh,{elevation:80}));fs.writeFileSync(out+filename+'.voxels.json',JSON.stringify({id:m.id,pitch:m.pitch,units:'meters',cells:m.cells}));
 const {cells,...meta}=m;manifest.push({...meta,filename,voxels:cells.length,triangles:mesh.length*2,voxelMeters:m.pitch,dimensions:max.map((v,i)=>(v-min[i])*m.pitch),palette:[...new Set(cells.map(c=>c.color))],views:[filename+'-rear.png',filename+'-top.png']});console.log(m.id,m.name,cells.length);
}fs.writeFileSync(out+'manifest.json',JSON.stringify(manifest,null,2));
const cards=manifest.map(m=>`<article><h2>${m.id} ${m.name}</h2><p>${m.massConcept}</p><img src="${m.filename}.png"><div><img src="${m.filename}-rear.png"><img src="${m.filename}-top.png"></div><a href="${m.sources[0]}">참고 자료</a> · <a href="/?study=seoul-100&model=${m.id}">3D 뷰어</a></article>`).join('');
fs.writeFileSync(out+'index.html',`<!doctype html><meta charset="utf-8"><title>서울 신규 10종 · B02</title><style>body{font:16px sans-serif;background:#eef2eb;color:#263c36;margin:32px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:24px}article{background:white;padding:20px;border-radius:16px}img{width:100%}article div{display:flex}article div img{width:50%}h2{font-size:20px}p{line-height:1.6}</style><h1>서울 신규 10종 · 매스 시안</h1><p>정면·반대편·배치 비교. 비례와 디테일은 픽셀 표현에 맞춰 단순화했습니다.</p><main>${cards}</main>`);
