import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {VoxelModel} from './seoul-study-models.mjs';
import {faces,glb} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';
const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
const catalogFile=new URL('catalog.json',root);
const catalog=JSON.parse(fs.readFileSync(catalogFile));
const manifest=JSON.parse(fs.readFileSync(new URL('../seoul-100/manifest.json',root)));
const costs={};
function measure(bytes){
  const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  return {bytes:bytes.length,gzip:gzipSync(bytes,{level:9}).length,triangles:doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+doc.accessors[p.indices].count/3,0),meshes:doc.meshes.length};
}
export function publish(model,{type,note,reference}){
  const row=manifest.find(r=>r.id===model.id);
  const oldUrl='../seoul-100/'+row.filename+'.glb';
  const original=fs.readFileSync(new URL(oldUrl,root));
  const exposed=faces(model.finish());
  const merged=greedyFaces(exposed);
  const packed=glb(model,merged,{shareVertices:true,compactFlat:true,shareFlatCorners:true});
  const url='models/'+model.id+'_v02.glb';
  const stats=measure(packed);
  const phase=['PT-300','PT-519'].includes(model.id)?1:3;
  const entry={id:model.id,name:row.name,type,category:'building',phase,reference,note,versions:[
    {key:'v01',url:oldUrl,...measure(original)},{key:'v02',url,...stats}
  ]};
  const existing=catalog.findIndex(r=>r.id===entry.id);
  if(existing===-1)catalog.push(entry);else catalog[existing]=entry;
  costs[model.id]={before:entry.versions[0],raw:measure(glb(model,exposed,{shareVertices:true,compactFlat:true,shareFlatCorners:true})),final:stats};
  fs.writeFileSync(new URL(url,root),packed);
}
export function saveCatalog(){fs.writeFileSync(catalogFile,JSON.stringify(catalog,null,2)+'\n');console.log(JSON.stringify(costs,null,2));}

export function pottery(){
  const m=new VoxelModel('PT-300','봉화산 옹기문화마당','Bonghwasan pottery workshop',.6,'');
  m.base(35,26);
  // The two workshops form an L around the timber deck. The veranda is open at its ends.
  for(let x=-28;x<=27;x++)for(let z=-19;z<=15;z++){
    const long=x>=-26&&x<=25&&z>=-16&&z<=-3;
    const wing=x>=12&&x<=25&&z>=-3&&z<=13;
    if(long||wing){
      m.put(x,3,z,'#978674','site');
      if(x===-26||x===25||z===-16||z===13||(!wing&&z===-3&&x<12)||(wing&&x===12&&z>-3)){
        for(let y=4;y<=10;y++){
          const courtyard=z===-3&&x<12||x===12&&z>-3;
          const bay=z===-3?x+28:z+5;
          const glazed=courtyard&&bay%7!==0&&y<10;
          if(courtyard&&bay>=15&&bay<=17&&y<9)continue;
          m.put(x,y,z,glazed?'#728d88':'#b18b60',glazed?'glass':'building');
        }
      }
    }
    if((x>=-28&&z>=-18&&z<=0)||(x>=10&&z>=-18&&z<=15)){
      const ridgeLong=4-Math.floor(Math.abs(z+9)/2.4);
      const ridgeWing=4-Math.floor(Math.abs(x-18)/2.4);
      const h=11+Math.max(0,z<=0?ridgeLong:0,x>=10?ridgeWing:0);
      m.box(x,11,z,x,h,z,'#778080');
      if(h>11)m.put(x,11,z,'#a88b69');
    }
    if((z>=-3&&z<=2&&x<12)||(x>=7&&x<=12&&z>=-3))m.put(x,3,z,'#a78c72','site');
  }
  return m;
}
export function station(deeperHall = false){
  const m=new VoxelModel('PT-519','수서역 SRT 역사','Suseo SRT terminal',1.45,'');
  m.base(42,21);
  // Main entrance elevation: a long recessed glass opening under a continuous silver
  // fascia. The jambs lean in different directions. Depth comes from the setback.
  for(let x=-37;x<=37;x++){
    const u=(x+37)/74;
    const front=10-Math.round(3*u);
    const hall=Math.min(1,(1-Math.abs(2*u-1))/.66);
    const roof=deeperHall ? 10+Math.round(5*hall+u) : 12+Math.round(3*Math.abs(2*u-1))+Math.round(2*u);
    const rear=deeperHall ? -11-Math.round(4*hall) : -13;
    for(let z=rear;z<=front+1;z++){
      const crown=roof+(deeperHall?Math.max(0,2-Math.floor(Math.abs(z+3)/6)):Math.max(0,3-Math.round(Math.abs(z+4)/3)));
      m.box(x,roof,z,x,crown,z,'#ced2ce');
      if(z===rear||x===-37||x===37){
        for(let y=3;y<roof;y++)m.put(x,y,z,y<=4?'#787b78':(x+z)%4===0?'#808e8d':'#6e8d91');
      }
    }
    for(let y=3;y<roof;y++){
      const t=(y-3)/(roof-3);
      const l=-22-6*t,r=23+8*t;
      const jambWidth=deeperHall?3+Math.round(4*t):4;
      const jamb=(x>=l-jambWidth&&x<=l)||(x>=r&&x<=r+jambWidth);
      if(jamb||y===roof-1)m.box(x,y,front-1,x,y,front+1,'#d5d4c9');
      else if(!(x>=-16&&x<=-12&&y<7)){
        const frame=(x+39)%4===0||y===7;
        m.put(x,y,front-2,frame?'#788b89':'#779ca0',frame?'building':'glass');
      }
      if((x===Math.ceil(l)||x===Math.floor(r)||y===roof-2)&&x>=l&&x<=r)m.put(x,y,front,'#c8b991');
    }
  }
  m.box(-17,7,6,-11,7,13,'#cfd1c8');
  for(const x of [-17,-11])m.box(x,3,13,x,6,13,'#b4bbb4');
  return m;
}

