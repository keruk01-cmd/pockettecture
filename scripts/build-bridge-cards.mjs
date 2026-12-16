import fs from 'node:fs';
import {faces,glb} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';

const base='apps/web/public/studies/seoul-100/';
const out='apps/web/public/studies/bridges/';
const windows={
 'PT-227':[-9,47],  // paired arch and abutment
 'PT-228':[-25,24], // parallel tracks and repeating steel portals
 'PT-229':[-35,35], // both decks and the raised Jamsu span
 'PT-230':[-24,24], // under-deck truss and bearings
 'PT-231':[0,46],   // blue arch with the railway through it
 'PT-232':[-31,30], // pylon and cable fan
 'PT-233':[-32,33], // red arch crown and hangers
 'PT-234':[-22,28]  // twin decks and shared piers
};
const catalog=JSON.parse(fs.readFileSync(base+'manifest.json'));
for(const [id,[left,right]] of Object.entries(windows)){
 const row=catalog.find(r=>r.id===id);
 const original=JSON.parse(fs.readFileSync(base+row.filename+'.voxels.json'));
 const cells=original.cells.filter(c=>c.part==='building'&&c.x>=left&&c.x<right);
 const model={...original,cells,english:id+' detail'};
 fs.writeFileSync(out+id+'-detail.glb',glb(model,greedyFaces(faces(model))));
}
