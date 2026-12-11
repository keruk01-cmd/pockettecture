import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {VoxelModel} from './seoul-study-models.mjs';
import {faces,glb} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';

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
function quad(v,color,part='building'){
  const [a,b,c]=v.map(p=>new Vector3(...p));
  const n=b.sub(a).cross(c.sub(a)).normalize().toArray();
  return {v,n,color,part};
}
function write(m,key,note,shape=f=>[f],extras=[]){
  const exposed=faces(m.finish());
  const mesh=source=>source.flatMap(shape).concat(extras);
  publish(m.id,key,note,glb(m,mesh(exposed)),glb(m,mesh(greedyFaces(exposed)),{shareVertices:true,compactFlat:true}));
}
function plate(m,x0,x1,z0,z1){
  m.box(x0,0,z0,x1,1,z1,'#b1ada0','site');m.box(x0,2,z0,x1,2,z1,'#c8c4b6','site');
}

function ddp(){
  const src=load('PT-007_DDP_v04'),m=voxel(src.id,src.pitch),columns=new Map();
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
    for(let y=cells[0].y;y<=height;y++){
      if(y<ceiling)continue;
      const top=y===height,source=cells.find(c=>c.y===y);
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
  write(m,'v06','외피 아래 양쪽으로 열린 통로와 연속 포장, 높아진 북측 끝을 직사각 받침 위에서 비교하세요.',
    f=>[{...f,v:f.v.map(([x,y,z])=>[x,y<=3?y:3+(y-3)*1.2,z])}]);
}
function gate(){
  // Only the three risers change. Translate everything above the landing by the same distance.
  const original=fs.readFileSync(new URL('models/PT-019_v03.glb',root));
  const d=JSON.parse(original.subarray(20,20+original.readUInt32LE(12)));
  const bin=Buffer.from(original.subarray(28+original.readUInt32LE(12)));
  const rise=y=>y<=6?y:y<7.5?6+(y-6)*2.4:y+2.1;
  for(const mesh of d.meshes)for(const p of mesh.primitives){
    const a=d.accessors[p.attributes.POSITION],view=d.bufferViews[a.bufferView];
    const base=(view.byteOffset??0)+(a.byteOffset??0);
    for(let i=0;i<a.count;i++){const at=base+i*12+4;bin.writeFloatLE(rise(bin.readFloatLE(at)),at);}
    a.min[1]=Math.fround(rise(a.min[1]));a.max[1]=Math.fround(rise(a.max[1]));
  }
  const json=Buffer.from(JSON.stringify(d)),pad=Buffer.alloc((4-json.length%4)%4,32);
  const header=Buffer.from(original.subarray(0,20));header.writeUInt32LE(28+json.length+pad.length+bin.length,8);header.writeUInt32LE(json.length+pad.length,12);
  const footer=Buffer.alloc(8);footer.writeUInt32LE(bin.length);footer.write('BIN\0',4);
  const result=Buffer.concat([header,json,pad,footer,bin]);
  publish('PT-019','v04','세 단의 단높이를 2.4배로 강조했습니다. 문기둥과 홍예 아래 통로는 계단참 위에 함께 놓입니다.',result,result);
}
function library(){
  const src=load('PT-005_Civic_v02'),m=voxel(src.id,src.pitch);
  plate(m,-43,43,-29,20);
  for(const c of src.cells){
    if(c.y<2||c.color==='#637e76')continue;
    m.put(c.x,c.y,c.z,c.color,c.part);
  }
  const green='#768783',light='#a4b0a9';
  m.box(-4,19,-3,4,23,4,'#c4c2b7');
  for(let x=-3;x<=3;x+=2)m.box(x,21,5,x,23,5,'#677572');
  const lower=[[-5,24,6],[5,24,6],[5,24,-4],[-5,24,-4]];
  const upper=[[-.65,28.4,1.65],[.65,28.4,1.65],[.65,28.4,.35],[-.65,28.4,.35]];
  const cap=lower.map((p,i)=>quad([p,lower[(i+1)%4],upper[(i+1)%4],upper[i]],i%2?green:light));
  cap.push(quad(upper,green));m.box(0,28,1,0,29,1,'#656d67');
  function splay(f){
    if(f.part==='site')return [f];
    const xs=f.v.map(v=>v[0]),lo=Math.min(...xs),hi=Math.max(...xs);
    const cuts=[lo,...[-24,25].filter(v=>lo<v&&v<hi),hi];
    return cuts.slice(1).map((high,i)=>{
      const v=f.v.map(([x,y,z])=>{x=Math.max(cuts[i],Math.min(high,x));return [x,y,z-.68*Math.max(0,-24-x,x-25)];});
      return quad(v,f.color,f.part);
    });
  }
  write(m,'v03','정면 창열이 양 끝에서 사선으로 돌아가고, 시계 뒤 사각 옥탑은 네 경사면을 따라 좁아집니다.',splay,cap);
  return [...greedyFaces(faces(m.finish())).filter(f=>f.part!=='site').flatMap(splay),...cap];
}

function cityHall(libraryFaces){
  const m=voxel('PT-006',1.8);plate(m,-57,46,-22,35);
  const facade=[],clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  // The public hall pushes out on the east side under a broad, almost level brow.
  function skin(x,t){
    const u=(x+39)/78;
    const h=31.2+1.8*u, crest=15.1+.6*u;
    const plan=1.3+2.7*Math.sin(2*Math.PI*u-1.1);
    const pod=7.8*Math.exp(-((u-.73)**2/.037+(t-.31)**2/.060));
    const fold=clamp((t-.54)/.46,0,1);
    const z=plan+(crest-plan)*(fold*fold*(3-2*fold))+pod;
    return [x,3+t*h,z];
  }
  const panels=36,rows=14;
  for(let i=0;i<panels;i++)for(let j=0;j<rows;j++){
    const x=-39+78*i/panels,step=78/panels,t=j/rows;
    const cell=(a,b)=>skin(x+a*step,t+b/rows);
    facade.push(quad([cell(0,0),cell(1,0),cell(1,1),cell(0,1)],'#536a70'));
    const pane=(a,b)=>{const p=cell(a,b);p[2]+=.12;return p;};
    const tone=j>=10?'#67888c':i>18&&i<33&&j<9?'#88b1b5':'#739899';
    facade.push(quad([pane(.027,.045),pane(.973,.045),pane(.973,.955),pane(.027,.955)],tone));
  }
  // Closed side sections retain the deep undercut at the nose in silhouette.
  for(const sign of [-1,1]){
    const x=sign*39;
    for(let j=0;j<rows;j++){
      const a=skin(x,j/rows),b=skin(x,(j+1)/rows);
      let vs=[[x,a[1],-17],a,b,[x,b[1],-17]];if(sign>0)vs.reverse();
      facade.push(quad(vs,j%3===0?'#b8bcb9':'#a9b3b2'));
    }
  }
  for(let i=0;i<panels;i++){
    const x=-39+78*i/panels,u=x+78/panels,a=skin(x,1),b=skin(u,1);
    facade.push(quad([a,b,[u,b[1]+1.3,-17],[x,a[1]+1.3,-17]],'#82999a'));
    facade.push(quad([[u,3,-17],[x,3,-17],[x,a[1]+1.3,-17],[u,b[1]+1.3,-17]],'#afb6b3'));
  }
  for(const x of [-30,-13,4,21]){
    m.box(x,33,-16,x+12,36,-6,'#bbc1ba');
    for(let stripe=1;stripe<=10;stripe+=3)m.box(x+stripe,37,-15,x+stripe+1,37,-7,'#637985');
  }
  // The old hall is a scaled context model, offset west in the plaza-facing view.
  const context=libraryFaces.map(f=>({...f,v:f.v.map(([x,y,z])=>[x*.62-25,y*.60+1.8,z*.55+25])}));
  write(m,'v05','광장에서 보이는 서쪽 구청사를 함께 두었습니다. 동쪽으로 불룩한 유리 로비와 상층 처마의 깊이를 옆에서 확인하세요.',f=>[f],[...facade,...context]);
}
function park(){
  const m=voxel('PT-008',1.95);
  const brick='#9b6352', soil='#afa998',grass='#859478', paving='#c4bbad';
  // The 1F axonometric orders the entry court and the larger sky court along the park.
  const atGrade=15, b1=10, b3=4, extras=[];
  for(let x=-45;x<=45;x++)for(let z=-18;z<=18;z++){
    const entry=x>=-9&&x<=1&&z>=-8&&z<=1;
    const sky=x>=16&&x<=32&&z>=-7&&z<=8;
    const ramp=x>=-6&&x<=40&&z>=-13&&z<=-11;
    const bend=x>=-9&&x<=-6&&z>=-13&&z<=-8;
    let top=entry||bend?b1:sky?b3:atGrade;
    if(ramp)top=b1;
    m.box(x,0,z,x,top-1,z,entry||sky||ramp||bend?brick:soil,'site');
    if(!ramp)m.put(x,top-1,z,entry||sky||bend?'#b7846b':Math.abs(z-11)<=1||Math.abs(x+25)<=1||z===-15?paving:grass,'site');
    if(!entry&&!sky&&!ramp&&!bend){
      const nearSky=x>=15&&x<=33&&z>=-8&&z<=9;
      const nearEntry=x>=-10&&x<=2&&z>=-9&&z<=2;
      const nearRamp=x>=-10&&x<=41&&z>=-14&&z<=-7;
      if(nearSky||nearEntry||nearRamp)m.box(x,nearSky?b3:b1,z,x,atGrade-1,z,brick,'building');
    }
  }
  const y=x=>b1+(atGrade-b1)*(x+6)/47;
  // Triangular side faces close the thin ramp wedge above the lower floor.
  extras.push(quad([[-6,y(-6),-10],[41,y(41),-10],[41,y(41),-13],[-6,y(-6),-13]],paving,'site'));
  for(const z of [-10,-13]){
    const vertices=[[-6,b1,z],[41,b1,z],[41,atGrade,z],[-6,b1,z]];
    if(z===-13)vertices.reverse();
    const n=z===-10?[0,0,1]:[0,0,-1];extras.push({v:vertices,n,color:brick,part:'building'});
  }
  // A shaded portal in the B1 landing, and the low gap in the B3 brick wall.
  m.cut(-9,b1,0,-7,b1+2,3);m.box(-9,b1-1,0,-7,b1-1,3,paving,'site');
  m.cut(17,b3,-9,30,b3+1,-8);m.box(17,b3-1,-9,30,b3-1,-8,'#a67a67','site');
  for(const [x,z] of [[-39,-12],[-32,-12],[-24,-12],[-18,-12],[-35,15],[-17,14],[1,13],[11,14],[37,13]])m.tree(x,15,z,3);
  for(let i=0;i<3;i++)m.box(-33+i*2,15,2,-33+i*2,22-i,3,'#b4b5a9');
  write(m,'v03','지하 1층 진입광장과 더 깊은 지하 3층 하늘광장을 나눴습니다. 길게 내려가는 경사로는 작은 광장에 닿습니다.',f=>[f],extras);
}
function museum(){
  const src=load('PT-009_Civic_v02'),m=voxel(src.id,src.pitch),surface=[];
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
  // Segment of the entry hall drum on the east jamb; leave the middle of the court open.
  const rim=[];
  for(let i=0;i<=12;i++){
    const a=Math.PI/2+Math.PI*i/12;
    rim.push([-1+5.3*Math.cos(a),-5+6.8*Math.sin(a)]);
  }
  for(let i=0;i<rim.length-1;i++){
    const [x,z]=rim[i],[u,w]=rim[i+1];
    surface.push(quad([[x,15,z],[u,15,w],[u,4,w],[x,4,z]],'#719499','glass'));
    for(const h of [5,9,13,14.8])surface.push(quad([[x-.03,h+.17,z],[u-.03,h+.17,w],[u-.03,h,w],[x-.03,h,z]],'#627775'));
    const end=[x+(u-x)*.08,z+(w-z)*.08];
    surface.push(quad([[x-.05,15,z],[end[0]-.05,15,end[1]],[end[0]-.05,4,end[1]],[x-.05,4,z]],'#677d7c'));
  }
  write(m,'v03','거울못 쪽의 긴 석벽과 수평 처마선을 정리했습니다. 열린마당 동쪽 가장자리에 곡면 유리홀을 두고 가운데 통경을 열었습니다.',f=>[f],surface);
}
function upcycling(){
  const m=voxel('PT-014',1.7),rails=[];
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
    m.box(l,t+1,-6,r,t+1,z-1,'#aaa99e');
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
  // Thin guardrails frame the actual through-openings without filling the view below.
  function railBox(x,y,z,u,h,w){
    const a=[x,y,z],b=[u,y,z],c=[u,y,w],d=[x,y,w];
    const top=[a,b,c,d].map(([x,,z])=>[x,h,z]);
    for(const [i,k] of [[0,1],[1,2],[2,3],[3,0]]){
      const bottom=[a,b,c,d];rails.push(quad([bottom[k],bottom[i],top[i],top[k]],frame));
    }
    rails.push(quad(top.slice().reverse(),frame));
  }
  for(const [left,right] of [[-18,-3],[8,19]]){
    for(const x of [left-.22,right]){
      railBox(x,11.05,5.8,x+.22,11.28,20.2);
      for(const z of [5.8,10.5,15.2,20])railBox(x,10,z,x+.22,11.05,z+.22);
    }
    for(const z of [5.8,20])railBox(left-.22,11.05,z,right+.22,11.28,z+.22);
  }
  // Threshold continues from the bridge through the glazed frontage.
  m.box(2,9,-5,5,9,3,slab,'site');
  write(m,'v03','외부 계단에서 두 보이드 사이 브리지를 건너 유리 출입구까지 이어집니다. 유리층 위로 돌출된 작업동과 브리지 밑을 돌려 보세요.',f=>[f],rails);
}
ddp();gate();cityHall(library());park();museum();upcycling();
// The focal point uses published GLB metres, before the viewer centres each pair.
const views={
  'PT-007':['통로 안쪽',[-1,.075,-.28],[-12,9,3],.30,'https://www.archdaily.com/489604/dongdaemun-design-plaza-zaha-hadid-architects'],
  'PT-019':['계단과 문기둥',[.67,.28,1],[1,16,5],.61,'https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1331100320000&ctptUid=13898859673825200679'],
  'PT-005':['시계탑과 양 날개',[.45,.43,1],[0,22,3],.73,'https://culture.seoul.go.kr/culture/bbs/B0000001/view.do?menuNo=200051&nttId=8405&pageIndex=12'],
  'PT-006':['서울광장 쪽',[.38,.21,1],[0,32,7],.76,'https://www.archdaily.com/457570/seoul-new-city-hall-iarc-architects'],
  'PT-008':['경사로와 두 광장',[.28,1.35,-.82],[12,23,-7],.73,'https://www.seosomun.org/reserveFloor.do?fFloor=B3F'],
  'PT-009':['열린마당 유리홀',[-.78,.22,1],[-33,28,-6],.37,'https://junglim.com/en/natl-museum-of-korea/'],
  'PT-014':['계단과 브리지',[.85,.62,1],[1,15,19],.64,'https://www.seoulup.or.kr/introduce.do?type=Business']
};
for(const entry of catalog)if(views[entry.id]){
  const [label,direction,point,distance,reference]=views[entry.id];
  entry.reviewView={label,direction,point,distance};entry.reference=reference;
}
fs.writeFileSync(new URL('catalog.json',root),JSON.stringify(catalog,null,2)+'\n');
console.log(JSON.stringify(costs,null,2));
