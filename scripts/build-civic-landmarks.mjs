import fs from 'node:fs';
import {VoxelModel} from './seoul-study-models.mjs';
import {faces,glb,render} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';
import {civicStudies} from './civic-landmarks.mjs';
const base='apps/web/public/studies/seoul-100/',five='apps/web/public/studies/seoul-five/';
const read=file=>JSON.parse(fs.readFileSync(file,'utf8')),write=(file,rows)=>fs.writeFileSync(file,JSON.stringify(rows,null,2));
const catalog=read(base+'manifest.json'),locations=read(base+'locations.json'),fiveCatalog=read(five+'manifest.json');
const seedPath='packages/contracts/seoul-landmarks.ts',seedSource=fs.readFileSync(seedPath,'utf8'),start=seedSource.indexOf('= [')+2,seeds=JSON.parse(seedSource.slice(start,seedSource.lastIndexOf(']')+1));
for(const [n,build,pitch,description,...sources] of civicStudies){
 const id='PT-'+String(n).padStart(3,'0'),row=catalog.find(r=>r.id===id),revision=n===6?4:2;
 const filename=id+'_Civic_v0'+revision,study=new VoxelModel(id,row.name,row.english,pitch,description);build(study);
 const model=study.finish(),mesh=greedyFaces(faces(model)),views=[filename+'-rear.png',filename+'-top.png'];
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const c of model.cells)for(const [i,k] of ['x','y','z'].entries()){lo[i]=Math.min(lo[i],c[k]);hi[i]=Math.max(hi[i],c[k]+1);}
 const entry={filename,revision,views,voxels:model.cells.length,triangles:mesh.length*2,voxelMeters:pitch,dimensions:hi.map((v,i)=>(v-lo[i])*pitch),palette:[...new Set(model.cells.map(v=>v.color))],description,brief:description,sources,reviewStatus:'PIXELATE v0.4 · 건물별 외관·매스 재제작'};
 Object.assign(row,entry);locations.find(r=>r.id===id).filename=filename;Object.assign(seeds.find(r=>r.id===id),{description,modelUrl:'/studies/seoul-100/'+filename+'.glb'});
 fs.writeFileSync(base+filename+'.glb',glb(model,mesh));fs.writeFileSync(base+filename+'.voxels.json',JSON.stringify({id,pitch,units:'meters',cells:model.cells}));
 for(const [f,azimuth,elevation] of [[filename+'.png',n===17?22:30,n===8||n===17?33:22],[views[0],215,26],[views[1],0,82]])fs.writeFileSync(base+f,render(mesh,{azimuth,elevation}));
 const older=fiveCatalog.find(r=>r.id===id);if(older){Object.assign(older,entry);for(const f of [filename+'.glb',filename+'.voxels.json',filename+'.png',...views])fs.copyFileSync(base+f,five+f);}
 console.log(id,row.name,model.cells.length,mesh.length*2);
}
write(base+'manifest.json',catalog);write(base+'locations.json',locations);write(five+'manifest.json',fiveCatalog);
fs.writeFileSync(seedPath,seedSource.slice(0,start)+JSON.stringify(seeds,null,2)+seedSource.slice(seedSource.lastIndexOf(']')+1));
