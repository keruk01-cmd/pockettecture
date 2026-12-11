import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {VoxelModel} from './seoul-study-models.mjs';
import {faces,glb} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';
import {profile,reference} from './ddp-reviewed-study.mjs';
import MeshoptSimplifier from 'meshoptimizer/meshopt_simplifier.js';

const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
const catalog=JSON.parse(fs.readFileSync(new URL('catalog.json',root)));
const costs={};
const load=stem=>JSON.parse(fs.readFileSync(new URL('../seoul-100/'+stem+'.voxels.json',root)));
const voxel=(id,pitch)=>new VoxelModel(id,id,id+' architectural review',pitch,'');
function measure(bytes){
  const d=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  return {bytes:bytes.length,gzip:gzipSync(bytes,{level:9}).length,triangles:d.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+d.accessors[p.indices].count/3,0),meshes:d.meshes.length};
}
function publish(id,key,note,raw,packed){
  const url='models/'+id+'_'+key+'.glb';
  const model=catalog.find(e=>e.id===id);
  const final=measure(packed);costs[id]={raw:measure(raw),final};
  model.versions=model.versions.filter(v=>v.key!==key).concat({key,url,...final});
  model.note=note;
  fs.writeFileSync(new URL(url,root),packed);
}
function plate(m,x0,x1,z0,z1){
  m.box(x0,0,z0,x1,1,z1,'#b1ada0','site');m.box(x0,2,z0,x1,2,z1,'#c8c4b6','site');
}

function ddp(){
  const src=load('PT-007_DDP_v04'),m=voxel(src.id,src.pitch),columns=new Map();
  const cap=30;
  plate(m,-104,147,-136,134);
  for(const c of src.cells){
    if(c.part==='site'){
      // Raised garden islands are solid stacks on the old site. Discard the detached approach strips.
      if(c.y>=3&&['#798574','#a5ac95'].includes(c.color))m.put(c.x,c.y,c.z,c.color,'landscape');
      continue;
    }
    const key=c.x+','+c.z;
    if(!columns.has(key))columns.set(key,[]);
    columns.get(key).push(c);
  }
  for(const cells of columns.values()){
    cells.sort((a,b)=>a.y-b.y);
    const crown=cells.at(-1),{x,z}=crown;
    const tip=Math.round(5*Math.min(1,Math.max(0,(-52-z)/47)));
    const height=crown.y+tip;
    const axis=2+.28*(x+10);
    const distance=Math.abs(z-axis);
    const soffit=distance<=15?Math.round(7+6*Math.sqrt(1-(distance/16)**2)):0;
    const ceiling=Math.min(soffit,height-2);
    const last=cap-1;
    for(let y=cells[0].y;y<=last;y++){
      if(y<ceiling)continue;
      const top=y===last,source=cells.find(c=>c.y===y);
      const lining=ceiling>3&&y===ceiling;
      const color=top?crown.color:lining?'#8e9b9c':source?.color==='#50676b'?'#50676b':'#b8c2c7';
      m.put(x,y,z,color,'building');
    }
  }
  // The public route enters from open paving and exits into the eastern court.
  for(let x=-51;x<=48;x++){
    const axis=2+.28*(x+10);
    for(let z=Math.ceil(axis-7);z<=axis+7;z++)m.put(x,2,z,'#b7b2a5','site');
  }
  writeDdpRoof(m,cap);
}

function writeDdpRoof(m,cap){
  const exposed=faces(m.finish());
  const onRoof=f=>f.part==='building'&&f.n[1]===1&&f.v[0][1]===cap;
  const tiles=exposed.filter(onRoof),rows=new Map(),peaks=new Map();
  for(const tile of tiles)for(const [x,,z] of tile.v){
    if(!rows.has(z))rows.set(z,new Map());
    const row=rows.get(z);
    if(row.has(x))continue;
    const planScale=m.pitch*reference.pixelsPerMeter;
    const original=profile(reference.origin[0]+(x-.5)*planScale,reference.origin[1]+(z-.5)*planScale);
    const top=4+original.top/m.pitch;
    row.set(x,top);peaks.set(z,Math.max(peaks.get(z)??0,top));
  }
  const stations=[...peaks.keys()].sort((a,b)=>a-b);
  const tip=stations[0],summit=stations.reduce((best,z)=>peaks.get(z)>peaks.get(best)?z:best);
  const tipHeight=14,peak=peaks.get(summit);
  for(const z of stations){
    if(z>summit)continue;
    const t=(z-tip)/(summit-tip);
    const crest=tipHeight+(peak-tipHeight)*Math.sin(t*Math.PI/2);
    const lift=crest-peaks.get(z);
    for(const [x,y] of rows.get(z))rows.get(z).set(x,y+lift);
    peaks.set(z,crest);
  }
  // The transverse maximum can move sideways by several cells between sections.
  // Give each strip an actual longitudinal mesh edge on its crown, even between sample planes.
  const joins=new Map();
  for(const tile of tiles){
    const z=Math.min(...tile.v.map(p=>p[2]));
    if(z>=summit)continue;
    for(const [x,,vz] of tile.v){
      if(vz!==z)continue;
      const loss=Math.max(peaks.get(z)-rows.get(z).get(x),peaks.get(z+1)-rows.get(z+1).get(x));
      if(loss<(joins.get(z)?.loss??Infinity))joins.set(z,{x,loss});
    }
  }
  for(const [z,{x}] of joins)for(const station of [z,z+1]){
    const row=rows.get(station),lift=peaks.get(station)-row.get(x);
    for(let dx=-3;dx<=3;dx++)if(row.has(x+dx)){
      row.set(x+dx,Math.min(peaks.get(station),row.get(x+dx)+lift*(1-Math.abs(dx)/4)));
    }
  }
  // Keep the material seams and the underside. Adjacent roof and rim faces share each sampled point.
  function shapeFace(f){
    const v=f.v.map(([x,y,z])=>{
      if(f.part==='building'&&y===cap)y=rows.get(z).get(x);
      return [x,y<=3?y:3+(y-3)*1.2,z];
    });
    return {...f,v};
  }
  const walls=new Map(),lower=[],rim=[];
  for(const f of exposed){
    if(onRoof(f))continue;
    if(f.part!=='building'||f.n[1]!==0){lower.push(f);continue;}
    const [x,y,z]=[0,1,2].map(axis=>Math.min(...f.v.map(v=>v[axis])));
    const key=[x,z,...f.n].join(',');
    if(!walls.has(key))walls.set(key,new Map());
    walls.get(key).set(y,f);
  }
  for(const wall of walls.values()){
    const last=wall.get(cap-1);
    if(last){
      let bottom=cap-1;
      while(wall.get(bottom-1)?.color==='#b8c2c7')bottom--;
      const side={...last,color:'#b8c2c7',v:last.v.map(([x,y,z])=>[x,y===cap?cap:bottom,z])};
      for(const [x,y,z] of side.v)if(y===cap&&rows.get(z).get(x)<=bottom)throw Error('Roof below rim');
      rim.push(side);
      for(let y=bottom;y<cap;y++)wall.delete(y);
    }
    lower.push(...wall.values());
  }
  const crestTile=f=>f.v.some(([x,,z])=>Math.abs(rows.get(z).get(x)-peaks.get(z))<1e-6);
  const fixed=tiles.filter(crestTile).map(shapeFace);
  const interior=tiles.filter(f=>!crestTile(f)).map(shapeFace);
  const skin=[...rim.map(shapeFace),...fixed,...simplifyRoof(interior)];
  const packed=glb(m,[...greedyFaces(lower).map(shapeFace),...skin],{shareVertices:true,compactFlat:true});
  publish(m.id,'v07','지붕 종단선에서 남측 최고점부터 북측의 뾰족한 모서리까지 이어지는 내리막을 비교하세요.',
    glb(m,[...lower,...rim,...tiles].map(shapeFace)),packed);
}

function simplifyRoof(tiles){
  const simplified=[];
  for(const [color,group] of Map.groupBy(tiles,t=>t.color)){
    const vertices=[],positions=[],ids=new Map(),indices=[];
    for(const tile of group){
      const corners=tile.v.map(point=>{
        const key=point.join(',');
        if(!ids.has(key)){ids.set(key,vertices.length);vertices.push(point);positions.push(...point);}
        return ids.get(key);
      });
      indices.push(corners[0],corners[1],corners[2],corners[0],corners[2],corners[3]);
    }
    // Keep the exact outline and colour boundaries, including the reserved strip at the crown.
    const [reduced]=MeshoptSimplifier.simplify(Uint32Array.from(indices),Float32Array.from(positions),3,
      3*Math.floor(indices.length/24),.08,['LockBorder','ErrorAbsolute']);
    for(let i=0;i<reduced.length;i+=3){
      const v=[vertices[reduced[i]],vertices[reduced[i+1]],vertices[reduced[i+2]]];
      simplified.push({v,n:[0,1,0],color,part:'building'});
    }
  }
  return simplified;
}

await MeshoptSimplifier.ready;
ddp();
const ddpEntry=catalog.find(e=>e.id==='PT-007');
ddpEntry.reviewView={label:'지붕 종단선',direction:[1,.07,.015],point:[-5,17,0],distance:.62};
fs.writeFileSync(new URL('catalog.json',root),JSON.stringify(catalog,null,2)+'\n');
console.log(JSON.stringify(costs,null,2));
