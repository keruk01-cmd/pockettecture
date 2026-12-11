import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {VoxelModel} from './seoul-study-models.mjs';
import {profile,reference} from './ddp-reviewed-study.mjs';
import {faces,glb} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';

const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
const source=JSON.parse(fs.readFileSync(new URL('../seoul-100/PT-007_DDP_v04.voxels.json',root)));
const model=new VoxelModel(source.id,'동대문디자인플라자','DDP cube study',source.pitch,'');
const metal='#b8c2c7',glass='#50676b';
model.box(-104,0,-136,147,1,134,'#b1ada0','site');
model.box(-104,2,-136,147,2,134,'#c8c4b6','site');
const columns=new Map(),peaks=new Map();
const planScale=source.pitch*reference.pixelsPerMeter;
for(const c of source.cells){
  if(c.part==='site'){
    if(c.y>=3&&['#798574','#a5ac95'].includes(c.color))model.put(c.x,c.y,c.z,c.color,'landscape');
    continue;
  }
  const key=c.x+','+c.z;
  if(!columns.has(key)){
    const {top}=profile(reference.origin[0]+c.x*planScale,reference.origin[1]+c.z*planScale);
    const roof=4+top/source.pitch;
    columns.set(key,{x:c.x,z:c.z,roof,cells:[]});
    peaks.set(c.z,Math.max(roof,peaks.get(c.z)??0));
  }
  columns.get(key).cells.push(c);
}

// The accentuation is expressed in counts of whole cubic layers above the paving.
const layer=y=>Math.round(3+(y-3)*1.2);
const tip=Math.min(...peaks.keys());
const crest=[...peaks.keys()].reduce((best,z)=>peaks.get(z)>peaks.get(best)?z:best);
const axis=x=>2+.28*(x+10);
for(const {x,z,roof,cells} of columns.values()){
  cells.sort((a,b)=>a.y-b.y);
  const crown=cells.at(-1);
  const t=(z-tip)/(crest-tip);
  const ridge=z<crest?14+(peaks.get(crest)-14)*Math.sin(t*Math.PI/2):peaks.get(z);
  const top=layer(ridge+(roof-peaks.get(z)));
  const distance=Math.abs(z-axis(x));
  const soffit=distance<=15?Math.round(7+6*Math.sqrt(1-(distance/16)**2)):0;
  const legacyTip=Math.round(5*Math.min(1,Math.max(0,(-52-z)/47)));
  const ceiling=Math.min(soffit,crown.y+legacyTip-2);
  const bottom=layer(Math.max(cells[0].y,ceiling));
  if(top<=bottom)throw Error('Missing roof thickness at '+[x,z]);
  const glazing=new Set();
  for(const c of cells)if(c.color===glass){
    for(let y=layer(c.y);y<layer(c.y+1);y++)glazing.add(y);
  }
  for(let y=bottom;y<top;y++){
    let color=glazing.has(y)?glass:metal;
    if(y===layer(ceiling)&&ceiling>3)color='#8e9b9c';
    if(y===top-1&&['#798574','#8a9180','#a5ac9d'].includes(crown.color))color=crown.color;
    model.put(x,y,z,color,'building');
  }
}
for(let x=-51;x<=48;x++)for(let z=Math.ceil(axis(x)-7);z<=axis(x)+7;z++){
  model.put(x,2,z,'#b7b2a5','site');
}

const exposed=faces(model.finish()),packedFaces=greedyFaces(exposed);
const raw=glb(model,exposed);
const packed=glb(model,packedFaces,{shareVertices:true,compactFlat:true,shareFlatCorners:true});
const url='models/PT-007_v08.glb';
fs.writeFileSync(new URL(url,root),packed);
const catalogFile=new URL('catalog.json',root),catalog=JSON.parse(fs.readFileSync(catalogFile));
const entry=catalog.find(item=>item.id===model.id);
const final={bytes:packed.length,gzip:gzipSync(packed,{level:9}).length,triangles:packedFaces.length*2,meshes:3};
entry.versions=entry.versions.filter(v=>v.key!=='v08').concat({key:'v08',url,...final});
entry.note='v08 · 1.25 m 정육면체로 지붕과 처마를 쌓았습니다. 지붕 종단선에서 최고점부터 북측 모서리까지 내려가는 단을 비교하세요.';
fs.writeFileSync(catalogFile,JSON.stringify(catalog,null,2)+'\n');
console.log(JSON.stringify({cubes:model.cells.size,raw:{bytes:raw.length,gzip:gzipSync(raw,{level:9}).length,triangles:exposed.length*2},final}));
