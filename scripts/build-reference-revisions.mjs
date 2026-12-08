import fs from 'node:fs';
import {makeReferenceStudy,revisedIds} from './seoul-reference-models.mjs';
import {faces,glb,render} from './voxel-artifacts.mjs';
const catalog=JSON.parse(fs.readFileSync('scripts/seoul-100-catalog.json','utf8')),out='apps/web/public/studies/seoul-reviewed/';fs.mkdirSync(out,{recursive:true});const manifest=[];
const districts={110:'용산구',142:'종로구',179:'종로구',229:'서초구',236:'광진구'};
catalog.push(...JSON.parse(fs.readFileSync('scripts/seoul-200-catalog.json','utf8')).filter(r=>[19,61,122,183,192].includes(r.reviewNumber)).map(r=>({...r,number:Number(r.id.slice(3)),district:districts[Number(r.id.slice(3))]})));
for(const row of catalog.filter(r=>revisedIds.includes(r.number))){const model=makeReferenceStudy(row),mesh=faces(model),filename=`${row.id}_SeoulAsset${String(row.number).padStart(3,'0')}_v${String(model.revision).padStart(2,'0')}`,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const c of model.cells)for(const [i,k] of ['x','y','z'].entries()){min[i]=Math.min(min[i],c[k]);max[i]=Math.max(max[i],c[k]+1);}
 fs.writeFileSync(out+filename+'.glb',glb(model,mesh));fs.writeFileSync(out+filename+'.png',render(mesh,{elevation:row.number===2?35:24}));fs.writeFileSync(out+filename+'-rear.png',render(mesh,{elevation:24,azimuth:225}));fs.writeFileSync(out+filename+'-top.png',render(mesh,{elevation:80}));fs.writeFileSync(out+filename+'.voxels.json',JSON.stringify({id:row.id,pitch:model.pitch,units:'meters',cells:model.cells}));
 manifest.push({...row,english:model.english,description:model.description,brief:model.brief,filename,voxels:model.cells.length,triangles:mesh.length*2,voxelMeters:model.pitch,dimensions:max.map((v,i)=>(v-min[i])*model.pitch),palette:[...new Set(model.cells.map(c=>c.color))],reviewStatus:model.reviewStatus,sources:model.sources,revision:model.revision,views:[filename+'-rear.png',filename+'-top.png']});console.log(row.id,row.name,model.cells.length);
}fs.writeFileSync(out+'manifest.json',JSON.stringify(manifest,null,2));
