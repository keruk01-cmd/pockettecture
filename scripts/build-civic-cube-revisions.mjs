import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {VoxelModel} from './seoul-study-models.mjs';
import {faces,glb} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';
import {station} from './civic-study-models.mjs';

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
  model.phase=['PT-009','PT-014','PT-519'].includes(id)?1:2;
  const final=measure(packed);costs[id]={raw:measure(raw),final};
  model.versions=model.versions.filter(v=>v.key!==key).concat({key,url,...final});
  model.note=note;
  fs.writeFileSync(new URL(url,root),packed);
}
function plate(m,x0,x1,z0,z1){
  m.box(x0,0,z0,x1,1,z1,'#b1ada0','site');m.box(x0,2,z0,x1,2,z1,'#c8c4b6','site');
}


function write(model,revision,note){
  const exposed=faces(model.finish());
  const merged=greedyFaces(exposed);
  publish(model.id,revision,note,glb(model,exposed),glb(model,merged,{
    shareVertices:true,compactFlat:true,shareFlatCorners:true
  }));
}
function gate(definedTreads = false){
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
  // The previous 1.2 m risers become one 1 m course. Preserve the 2 m plan modules.
  const m=voxel('PT-019',1);
  for(const c of gate.cells.values()){
    const level=y=>y<=3?2*y:y<=6?6+y-3:9+2*(y-6);
    m.box(2*c.x,level(c.y),2*c.z,2*c.x+1,level(c.y+1)-1,2*c.z+1,c.color,c.part);
  }
  if(definedTreads){
    // Edge stones on each exposed tread read at map scale without raising the entire arch.
    for(let step=0;step<3;step++){
      const x=30-2*step,z=20-2*step,y=6+step;
      for(const end of [-z,z+1])m.box(-x,y,end,x+1,y,end,'#b4a994','site');
      for(const side of [-x,x+1])m.box(side,y,-z,side,y,z+1,'#b4a994','site');
    }
    write(m,'v06','정면에서 대칭 홍예를 확인하고 낮은 사선에서 단 가장자리와 최상단에 놓인 문기둥을 보세요.');
  }else write(m,'v05','세 단을 올라 좌우 문기둥에 닿는 기단과 관통 홍예를 정면에서 비교하세요.');
}
function library(frontOnly = false){
  const src=load('PT-005_Civic_v02'),m=voxel(src.id,src.pitch);
  plate(m,-43,43,-29,20);
  for(const c of src.cells){
    if(c.y<2||c.color==='#637e76')continue;
    const chamfer=.68*Math.max(0,Math.abs(c.x)-24);
    const depth=frontOnly?Math.max(0,Math.min(1,(c.z+5)/12)):1;
    const setback=c.part==='site'?0:Math.round(chamfer*depth);
    m.put(c.x,c.y,c.z-setback,c.color,c.part);
  }
  m.box(-4,19,-3,4,23,4,'#c4c2b7');
  for(let x=-3;x<=3;x+=2)m.box(x,21,5,x,23,5,'#677572');
  for(let y=24;y<=28;y++){
    const r=28-y;
    m.box(-r,y,1-r,r,y,1+r,'#768783');
  }
  m.put(0,29,1,'#656d67');
  if(frontOnly)write(m,'v05','상공에서 정면 모따기가 측벽에서 끝나고 뒷벽은 곧게 이어지는지 확인하세요.');
  else write(m,'v04','사선으로 물러나는 양 날개와 층마다 네 면이 좁아지는 사각 첨탑을 비교하세요.');
  return [...m.cells.values()].filter(c=>c.part==='building');
}
function cityHall(context){
  const m=voxel('PT-006',1.8);
  plate(m,-57,46,-22,35);
  for(let x=-39;x<=39;x++){
    const u=(x+39)/78;
    const h=Math.round(31.2+1.8*u);
    for(let y=3;y<=h+3;y++){
      const t=(y-3)/h,plan=1.3+2.7*Math.sin(2*Math.PI*u-1.1);
      const pod=7.8*Math.exp(-((u-.73)**2/.037+(t-.31)**2/.060));
      const fold=Math.max(0,(t-.54)/.46);
      const front=Math.round(plan+(15.1+.6*u-plan)*fold**2*(3-2*fold)+pod);
      const roof=y===h+3,frame=(x+39)%5===0||(y-3)%5===0;
      m.box(x,y,-17,x,y,front-1,roof?'#82999a':'#abb4b1');
      m.put(x,y,front,roof?'#82999a':frame?'#596e70':t>.72?'#68898c':'#83a9ae',roof||frame?'building':'glass');
    }
  }
  for(const x of [-30,-13,4,21]){
    m.box(x,33,-16,x+12,36,-6,'#bbc1ba');
    for(let k=1;k<=10;k+=3)m.box(x+k,37,-15,x+k+1,37,-7,'#637985');
  }
  // Inverse sampling preserves the plaza-facing old hall as a single connected volume.
  const original=new Map(context.map(c=>[[c.x,c.y,c.z].join(','),c]));
  for(let x=-54;x<=4;x++)for(let y=3;y<=21;y++)for(let z=10;z<=36;z++){
    const c=original.get([Math.floor((x+.5+25)/.62),Math.floor((y+.5-1.8)/.60),Math.floor((z+.5-25)/.55)].join(','));
    if(c)m.put(x,y,z,c.color,c.part);
  }
  write(m,'v06','옛 청사 뒤로 휘어 나오는 유리 로비와 상층 처마를 광장 쪽과 동측에서 비교하세요.');
}
function detachedCityHall(){
  const m=voxel('PT-006',1.8);
  plate(m,-44,44,-24,21);
  for(let x=-38;x<=38;x++){
    const span=x/38;
    const boundary=Math.round(14+3*span*span);
    for(let z=-19;z<=boundary;z++){
      const slope=Math.max(0,(z+3)/(boundary+3));
      const top=Math.round(35+span-6*slope*slope);
      const foot=Math.round(2+2*Math.sin(2.6*span));
      const undercut=Math.max(0,(z-foot)/(boundary-foot));
      const bottom=3+Math.round((top-4)*Math.sqrt(undercut));
      for(let y=bottom;y<=top;y++){
        const frame=(x+38)%5===0||(y-3)%5===0;
        const exposed=z>=foot && y<=bottom+3;
        const side=Math.abs(x)>=37;
        const color=y===top?'#889d9c':exposed?(frame?'#556f73':'#78a5ac'):side?(Math.floor((z+19)/5+y/6)%2?'#9daeb0':'#c2c9c4'):z===-19&&y%4<2?'#82999e':'#b9c0ba';
        m.put(x,y,z,color,exposed&&!frame&&y!==top?'glass':'building');
      }
    }
  }
  for(const x of [-26,-6,14])m.box(x,35,-16,x+10,36,-9,'#a9b2ad');
  // Raised, shallow oval at the short end, inset from the leading roof edge.
  for(let y=17;y<=29;y++)for(let z=-15;z<=10;z++){
    const d=((y-23)/5.2)**2+((z+3)/11.5)**2;
    if(d<=1)m.box(38,y,z,38+Math.ceil(2*Math.sqrt(1-d)),y,z,d>.70?'#c6ceca':'#89a7ab');
  }
  write(m,'v07','신청사만 돌려 보며 후면에서 광장으로 낮아지는 처마와 측면 상부의 타원형 돌출을 확인하세요.');
}
function park(revised = false){
  const m=voxel('PT-008',1.95);
  const brick='#9b6352', soil='#afa998',grass='#859478', paving='#c4bbad';
  // The 1F axonometric orders the entry court and the larger sky court along the park.
  const atGrade=15, b1=10, b3=4;
  for(let x=-45;x<=45;x++)for(let z=-18;z<=18;z++){
    const entry=revised ? x>=-9&&x<=3&&z>=-8&&z<=4&&((x+3)/8.1)**2+((z+4)/9)**2<1.52 : x>=-9&&x<=1&&z>=-8&&z<=1;
    const sky=revised ? x>=20&&x<=38&&z>=-7&&z<=10 : x>=16&&x<=32&&z>=-7&&z<=8;
    const ramp=x>=-6&&x<=(revised?20:40)&&z>=-13&&z<=-11;
    const bend=x>=-9&&x<=-6&&z>=-13&&z<=-8;
    let top=entry||bend?b1:sky?b3:atGrade;
    if(ramp)top=b1;
    m.box(x,0,z,x,top-1,z,entry||sky||ramp||bend?brick:soil,'site');
    if(!ramp)m.put(x,top-1,z,entry||sky||bend?'#b7846b':Math.abs(z-11)<=1||Math.abs(x+25)<=1||z===-15?paving:grass,'site');
    if(!entry&&!sky&&!ramp&&!bend){
      const nearSky=revised ? x>=19&&x<=39&&z>=-8&&z<=11 : x>=15&&x<=33&&z>=-8&&z<=9;
      const nearEntry=x>=-10&&x<=(revised?4:2)&&z>=-9&&z<=(revised?5:2);
      const nearRamp=x>=-10&&x<=41&&z>=-14&&z<=-7;
      if(nearSky||nearEntry||nearRamp)m.box(x,nearSky?b3:b1,z,x,atGrade-1,z,brick,'building');
    }
  }

  const end=revised?20:40;
  for(let x=-6;x<=end;x++){
    const level=b1+Math.round((atGrade-b1)*(x+6)/(end+6));
    m.box(x,b1-1,-13,x,level-1,-11,paving,'site');
  }
  // A shaded portal in the B1 landing, and the low gap in the B3 brick wall.
  m.cut(-9,b1,0,-7,b1+2,3);m.box(-9,b1-1,0,-7,b1-1,3,paving,'site');
  const slitX=revised?21:17;
  m.cut(slitX,b3,-9,slitX+13,b3+1,-8);m.box(slitX,b3-1,-9,slitX+13,b3-1,-8,'#a67a67','site');
  for(const [x,z] of [[-39,-12],[-32,-12],[-24,-12],[-18,-12],[-35,15],[-17,14],[1,13],[11,14],[37,13]])m.tree(x,15,z,3);
  for(let i=0;i<3;i++)m.box(-33+i*2,15,2,-33+i*2,22-i,3,'#b4b5a9');
  if(revised)write(m,'v05','상공에서 두 광장의 거리와 크기를, 작은 광장 뒤에서 짧아진 진입 경사로와 굽은 벽을 비교하세요.');
  else write(m,'v04','공원에서 낮아지는 접근로와 서로 깊이가 다른 두 지하 광장을 확인하세요.');
}
function museum(raisedDrum = false){
  const src=load('PT-009_Civic_v02'),m=voxel(src.id,src.pitch);
  for(const c of src.cells)if(c.part==='site')m.put(c.x,c.y,c.z,c.color,c.part);
  const stone='#c9c6bb',roof='#bdbeb5';
  m.box(-60,2,-17,-26,15,6,stone);m.box(-1,2,-17,60,15,6,stone);
  m.cut(-1,4,-11,1,14,1);m.box(-6,3,-10,1,3,1,'#bab9af','site');
  m.box(-60,16,-18,61,16,7,roof);m.box(-26,16,8,-2,16,10,roof);
  m.box(-60,15,7,61,16,7,'#d7d5cb');
  // Level parapet, with the west glazing band and small separate openings to the east.
  m.box(-58,6,7,-34,12,7,'#769398');
  for(let x=-58;x<=-34;x+=3)m.box(x,6,8,x,12,8,'#99a6a2');
  m.box(20,3,7,29,5,7,'#8b9993');m.box(11,3,7,12,13,7,'#648894');
  for(let x=48;x<=56;x+=3)m.box(x,3,7,x,6,7,'#7a8682');
  m.box(0,16,-8,52,16,-6,'#a1b3b5');

  // The 48 m rotunda crosses the west face of the exhibition wing. Clear the entire
  // floor plate at this junction before rebuilding the drum so no stone wall bisects it.
  const cx=2,cz=-5,radius=7.5;
  for(let x=-7;x<=10;x++)for(let z=-14;z<=3;z++){
    const dx=x+.5-cx,dz=z+.5-cz;
    if(Math.hypot(dx,dz)>radius)continue;
    m.cut(x,3,z,x,raisedDrum ? 18 : 14,z);
    m.put(x,3,z,'#b6b3a8','site');
    if(raisedDrum){
      // The clerestory rises through the flat roof. Only the inner cap rises a second course.
      const insideCap = Math.hypot(dx,dz) <= radius - 1.5;
      m.put(x,18,z,'#a9ada6');
      if(insideCap)m.put(x,19,z,'#9fa69f');
    }else m.put(x,14,z,'#b2b9b6');
    const rim=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>Math.hypot(dx+a,dz+b)>radius);
    if(!rim)continue;
    for(let y=4;y<(raisedDrum ? 18 : 14);y++){
      if((x<0&&Math.abs(dz)<2&&y<7)||(x>cx&&Math.abs(dz)<2&&y<8))continue;
      const band=y===8||y===12;
      m.put(x,y,z,band?'#596f73':'#71999e',band?'building':'glass');
    }
  }
  if(raisedDrum)write(m,'v05','열린마당에서 동관에 물린 유리 외주를 확인하고 상공에서 처마를 넘어 솟은 원형 덮개를 비교하세요.');
  else write(m,'v04','열린마당 쪽으로 드러난 으뜸홀의 유리 외주와 동관 속으로 이어지는 원통형 공간을 비교하세요.');
}
function upcycling(openDeck = false){
  const m=voxel('PT-014',1.7);
  plate(m,-38,38,-22,34);
  m.box(-38,2,5,38,2,21,'#848981','site');
  const slab='#c1bdb0',frame='#58696a',glass='#709497';
  // A recessed glazed spine connects the separate upper boxes; use a distinct optical material.
  m.box(-32,3,-15,32,20,-8,'#adb4b0');
  m.box(-32,3,-7,32,3,4,slab);
  for(const y of [9,15,21])m.box(-32,y,-7,32,y,3,slab);
  for(const x of [-31,-22,-12,-3,8,18,31])m.box(x,3,-6,x,20,-5,frame);
  for(let x=-32;x<=32;x++)for(let y=4;y<=20;y++)if(y!==9&&y!==15){
    if(x>=2&&x<=5&&y>=10&&y<=13)continue;
    m.put(x,y,2,x%4===0?frame:glass,x%4===0?'building':'glass');
  }
  // West timber shop, tall weathering-steel core, concrete middle and dark east workshop.
  const blocks=[[-32,-19,11,19,6,'#74624e'],[-15,-9,9,23,5,'#8d5144'],[-4,10,14,19,7,'#d5d1c4'],[15,31,11,21,8,'#555b59']];
  for(const [l,r,b,t,z,color] of blocks){
    m.box(l,b,-7,r,t,z,color);
    if(l===-32)m.box(l+1,t-4,z+1,r-1,t-2,z+1,'#535957');
    else for(let x=l+2;x<r;x+=3)m.box(x,t-4,z+1,x,t-2,z+1,'#70848a');
    if(!openDeck)m.box(l,t+1,-6,r,t+1,z-1,'#aaa99e');
    else m.box(l,t,-7,r,t,z,color);
  }
  // The front stair rises to a common deck. Two roof openings bring daylight below.
  for(let z=23;z<=32;z++){
    const level=3+Math.round(6*(32-z)/9);
    m.box(-23,3,z,23,level,z,slab,'site');
  }
  for(let x=-23;x<=23;x++)for(let z=3;z<=22;z++){
    const westVoid=x>=-18&&x<=-4&&z>=6&&z<=19;
    const eastVoid=x>=8&&x<=18&&z>=6&&z<=19;
    if(!westVoid&&!eastVoid)m.put(x,9,z,slab,'site');
  }
  for(const x of [-22,-2,20])for(const z of [6,20])m.box(x,3,z,x,8,z,'#bdbbad');

  for(const [left,right] of openDeck ? [] : [[-19,-3],[7,19]]){
    for(const x of [left,right]){
      m.box(x,11,5,x,11,20,frame);
      for(const z of [5,10,15,20])m.put(x,10,z,frame);
    }
    for(const z of [5,20])m.box(left,11,z,right,11,z,frame);
  }
  m.box(2,9,-5,5,9,3,slab,'site');
  if(openDeck)write(m,'v05','큰 계단에서 중앙 브리지를 따라 두 빛우물 사이로 이동하고, 네 작업동의 상면 색과 후퇴한 유리층을 비교하세요.');
  else write(m,'v04','계단에서 건물 안까지 브리지 바닥을 따라가고 양쪽 빛우물과 돌출 작업동 사이의 유리층을 비교하세요.');
}
const target = process.argv[2];
if(target === 'PT-009_v05'){
  museum(true);
}else if(target === 'PT-006_v07'){
  detachedCityHall();
}else if(target === 'PT-008_v05'){
  park(true);
}else if(target === 'PT-014_v05'){
  upcycling(true);
}else if(target === 'PT-019_v06'){
  gate(true);
}else if(target === 'PT-005_v05'){
  library(true);
}else if(target === 'PT-519_v03'){
  write(station(true),'v03','중앙 여객홀의 높이와 깊이, 양끝 금속 외피와 안쪽 유리 출입면을 광장과 상공에서 확인하세요.');
}else if(!target){
  gate();
  cityHall(library());
  park();
  museum();
  upcycling();
}else throw new Error('Unknown revision: '+target);
fs.writeFileSync(new URL('catalog.json',root),JSON.stringify(catalog,null,2)+'\n');
console.log(JSON.stringify(costs,null,2));
