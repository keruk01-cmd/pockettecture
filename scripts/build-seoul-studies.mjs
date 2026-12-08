import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {studies} from './seoul-study-models.mjs';

const out=path.resolve('apps/web/public/studies/seoul-five');fs.mkdirSync(out,{recursive:true});
const directions=[
 {n:[1,0,0],v:[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]},
 {n:[-1,0,0],v:[[0,0,1],[0,1,1],[0,1,0],[0,0,0]]},
 {n:[0,1,0],v:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]},
 {n:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]},
 {n:[0,0,1],v:[[1,0,1],[1,1,1],[0,1,1],[0,0,1]]},
 {n:[0,0,-1],v:[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]},
];
function faces(model){
 const occupied=new Set(model.cells.map(c=>`${c.x},${c.y},${c.z}`)),result=[];
 for(const c of model.cells)for(const d of directions)if(!occupied.has(`${c.x+d.n[0]},${c.y+d.n[1]},${c.z+d.n[2]}`))result.push({n:d.n,v:d.v.map(v=>[v[0]+c.x,v[1]+c.y,v[2]+c.z]),color:c.color,part:c.part});
 return result;
}
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const linear=n=>n/255<=.04045?n/255/12.92:((n/255+.055)/1.055)**2.4;
function glb(model,faces){
 const buffers=[],views=[],accessors=[],meshes=[],nodes=[];let offset=0;
 const add=(array,type,components)=>{const data=Buffer.from(array.buffer);const view=views.length;views.push({buffer:0,byteOffset:offset,byteLength:data.length});buffers.push(data);offset+=data.length;
  const accessor={bufferView:view,componentType:array instanceof Uint32Array?5125:5126,count:array.length/components,type};
  if(type==='VEC3'){accessor.min=[Infinity,Infinity,Infinity];accessor.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<array.length;i++) {const k=i%3;accessor.min[k]=Math.min(accessor.min[k],array[i]);accessor.max[k]=Math.max(accessor.max[k],array[i]);}}
  accessors.push(accessor);return accessors.length-1;};
 for(const part of ['building','site','landscape']){
  const pos=[],normal=[],color=[],indices=[];
  for(const f of faces.filter(f=>f.part===part)){const base=pos.length/3;for(const v of f.v){pos.push(...v.map(n=>n*model.pitch));normal.push(...f.n);color.push(...rgb(f.color).map(linear));}indices.push(base,base+1,base+2,base,base+2,base+3);}
  if(!pos.length)continue;
  meshes.push({name:part,primitives:[{attributes:{POSITION:add(new Float32Array(pos),'VEC3',3),NORMAL:add(new Float32Array(normal),'VEC3',3),COLOR_0:add(new Float32Array(color),'VEC3',3)},indices:add(new Uint32Array(indices),'SCALAR',1),material:0}]});nodes.push({name:part,mesh:meshes.length-1});
 }
 const doc={asset:{version:'2.0',generator:'POCKETTECTURE voxel studies v01'},scene:0,scenes:[{name:model.english,nodes:nodes.map((_,i)=>i)}],nodes,meshes,materials:[{name:'Voxel matte',pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.88}}],buffers:[{byteLength:offset}],bufferViews:views,accessors,extras:{assetId:model.id,units:'meters',voxelPitch:model.pitch,designStudy:true,notSurveyed:true}};
 let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const bin=Buffer.concat(buffers),header=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);jh.writeUInt32LE(json.length);jh.writeUInt32LE(0x4e4f534a,4);bh.writeUInt32LE(bin.length);bh.writeUInt32LE(0x004e4942,4);return Buffer.concat([header,jh,json,bh,bin]);
}
const crcTable=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function chunk(type,data){const t=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);let n=0xffffffff;for(const b of Buffer.concat([t,data]))n=crcTable[(n^b)&255]^(n>>>8);crc.writeUInt32BE((n^0xffffffff)>>>0);return Buffer.concat([len,t,data,crc]);}
function png(w,h,pixels){const header=Buffer.alloc(13);header.writeUInt32BE(w);header.writeUInt32BE(h,4);header[8]=8;header[9]=2;const raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++)pixels.copy(raw,y*(w*3+1)+1,y*w*3,(y+1)*w*3);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);}
function render(faces){
 const w=1000,h=900,pixels=Buffer.alloc(w*h*3),depth=new Float32Array(w*h).fill(-Infinity);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=((x-w*.5)/w)**2+((y-h*.45)/h)**2,shade=Math.round(5*d);pixels.set([238-shade,242-shade,235-shade],(y*w+x)*3);}
 const project=v=>[(v[0]-v[2])*.7071,(v[0]+v[2])*.4082-v[1]*.8165,(v[0]+v[1]+v[2])*.57735];
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const f of faces)for(const v of f.v){const [x,y]=project(v);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 const scale=Math.min(800/(maxX-minX),730/(maxY-minY)),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
 // Soft ground shadow is a presentation aid; the geometry remains unchanged.
 const groundY=h/2+(maxY-cy)*scale;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=((x-w/2)/290)**2+((y-groundY+30)/55)**2,alpha=.14*Math.exp(-q*2);if(alpha<.001)continue;const k=(y*w+x)*3;for(let c=0;c<3;c++)pixels[k+c]=Math.round(pixels[k+c]*(1-alpha));}
 const edge=(a,b,x,y)=>(x-a[0])*(b[1]-a[1])-(y-a[1])*(b[0]-a[0]);
 for(const f of faces){if(f.n[0]+f.n[1]+f.n[2]<=0)continue;const pts=f.v.map(v=>{const p=project(v);return [(p[0]-cx)*scale+w/2,(p[1]-cy)*scale+h/2,p[2]];});
  const tint=f.n[1]?1.02:f.n[0]?.76:.90,variation=1+(((f.v[0][0]*13+f.v[0][1]*7+f.v[0][2]*19)%7)-3)*.006,col=rgb(f.color).map(c=>Math.min(255,Math.round(c*tint*variation)));
  for(const ids of [[0,1,2],[0,2,3]]){const [a,b,c]=ids.map(i=>pts[i]),area=edge(a,b,c[0],c[1]);if(Math.abs(area)<1e-9)continue;
   const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const wa=edge(b,c,x+.5,y+.5)/area,wb=edge(c,a,x+.5,y+.5)/area,wc=1-wa-wb;if(wa<0||wb<0||wc<0)continue;const z=wa*a[2]+wb*b[2]+wc*c[2],i=y*w+x;if(z>depth[i]){depth[i]=z;pixels.set(col,i*3);}}
  }
 }
 return png(w,h,pixels);
}
const manifest=[];
for(const model of studies){const meshFaces=faces(model),filename=`${model.id}_${model.english.replaceAll(' ','')}_v01`;fs.writeFileSync(path.join(out,filename+'.glb'),glb(model,meshFaces));fs.writeFileSync(path.join(out,filename+'.png'),render(meshFaces));fs.writeFileSync(path.join(out,filename+'.voxels.json'),JSON.stringify({id:model.id,pitch:model.pitch,units:'meters',cells:model.cells}));const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const c of model.cells)for(const [i,key]of ['x','y','z'].entries()){min[i]=Math.min(min[i],c[key]);max[i]=Math.max(max[i],c[key]+1);}manifest.push({id:model.id,name:model.name,english:model.english,description:model.description,filename,voxels:model.cells.length,triangles:meshFaces.length*2,voxelMeters:model.pitch,dimensions:max.map((v,i)=>Math.round((v-min[i])*model.pitch*10)/10),palette:[...new Set(model.cells.map(c=>c.color))]});console.log(model.id,model.cells.length,'voxels,',meshFaces.length*2,'triangles');}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));
// Raster overview, using the same renders; a tiny pixel font keeps it self-contained.
const font={A:'01110/10001/10001/11111/10001/10001/10001',B:'11110/10001/10001/11110/10001/10001/11110',C:'01111/10000/10000/10000/10000/10000/01111',D:'11110/10001/10001/10001/10001/10001/11110',E:'11111/10000/10000/11110/10000/10000/11111',F:'11111/10000/10000/11110/10000/10000/10000',G:'01111/10000/10000/10111/10001/10001/01111',H:'10001/10001/10001/11111/10001/10001/10001',I:'11111/00100/00100/00100/00100/00100/11111',J:'00111/00010/00010/00010/10010/10010/01100',K:'10001/10010/10100/11000/10100/10010/10001',L:'10000/10000/10000/10000/10000/10000/11111',M:'10001/11011/10101/10101/10001/10001/10001',N:'10001/11001/10101/10011/10001/10001/10001',O:'01110/10001/10001/10001/10001/10001/01110',P:'11110/10001/10001/11110/10000/10000/10000',Q:'01110/10001/10001/10001/10101/10010/01101',R:'11110/10001/10001/11110/10100/10010/10001',S:'01111/10000/10000/01110/00001/00001/11110',T:'11111/00100/00100/00100/00100/00100/00100',U:'10001/10001/10001/10001/10001/10001/01110',V:'10001/10001/10001/10001/10001/01010/00100',W:'10001/10001/10001/10101/10101/10101/01010',X:'10001/10001/01010/00100/01010/10001/10001',Y:'10001/10001/01010/00100/00100/00100/00100',Z:'11111/00001/00010/00100/01000/10000/11111','0':'01110/10001/10011/10101/11001/10001/01110','1':'00100/01100/00100/00100/00100/00100/01110','2':'01110/10001/00001/00010/00100/01000/11111','3':'11110/00001/00001/01110/00001/00001/11110','4':'00010/00110/01010/10010/11111/00010/00010','5':'11111/10000/10000/11110/00001/00001/11110','6':'01110/10000/10000/11110/10001/10001/01110','7':'11111/00001/00010/00100/01000/01000/01000','8':'01110/10001/10001/01110/10001/10001/01110','9':'01110/10001/10001/01111/00001/00001/01110','-':'00000/00000/00000/11111/00000/00000/00000','/':'00001/00010/00010/00100/01000/01000/10000'};
const boardW=1600,boardH=1210,board=Buffer.alloc(boardW*boardH*3);for(let i=0;i<boardW*boardH;i++)board.set([24,62,56],i*3);
const text=(str,x,y,size,color)=>{for(const ch of str.toUpperCase()){const glyph=font[ch];if(glyph)glyph.split('/').forEach((row,ry)=>[...row].forEach((bit,rx)=>{if(bit==='1')for(let dy=0;dy<size;dy++)for(let dx=0;dx<size;dx++)board.set(color,((y+ry*size+dy)*boardW+x+rx*size+dx)*3);}));x+=6*size;}};
text('POCKETTECTURE / SEOUL FIVE',45,38,5,[242,240,217]);text('VOXEL ARCHITECTURE STUDIES / V01',46,95,2,[182,205,188]);
const labels=['SEOUL LIBRARY','SEOUL CITY HALL','DDP','N SEOUL TOWER','LOTTE WORLD TOWER'];
for(const [i,m]of manifest.entries()){const file=fs.readFileSync(path.join(out,m.filename+'.png')),idats=[];for(let p=8;p<file.length;){const length=file.readUInt32BE(p),type=file.toString('ascii',p+4,p+8);if(type==='IDAT')idats.push(file.subarray(p+8,p+8+length));p+=length+12;}const raw=zlib.inflateSync(Buffer.concat(idats)),x0=40+(i%3)*520,y0=145+Math.floor(i/3)*515;
 for(let y=0;y<432;y++)for(let x=0;x<480;x++){const sx=Math.floor(x/480*1000),sy=Math.floor(y/432*900),p=sy*3001+1+sx*3;board.set(raw.subarray(p,p+3),((y0+y)*boardW+x0+x)*3);}
 text(m.id+' / '+labels[i],x0,y0+451,2,[237,240,218]);
}
text('FIVE PLACES',1100,820,4,[237,240,218]);text('FIVE SILHOUETTES',1100,872,3,[237,240,218]);text('GLB / PNG / VOXELS',1100,960,2,[182,205,188]);text('DESIGN STUDY',1100,1000,2,[182,205,188]);text('NOT TO COMMON SCALE',1100,1040,2,[182,205,188]);
fs.writeFileSync(path.join(out,'Seoul_Five_Overview.png'),png(boardW,boardH,board));
// A standalone contact sheet, embedding the exact geometry renders for sharing.
const cards=manifest.map((m,i)=>{const x=50+(i%3)*540,y=155+Math.floor(i/3)*600;return `<g transform="translate(${x},${y})"><rect width="510" height="565" rx="18" fill="#eef2eb"/><image x="0" y="0" width="510" height="459" href="data:image/png;base64,${fs.readFileSync(path.join(out,m.filename+'.png')).toString('base64')}"/><text x="24" y="492" font-size="22" fill="#193e39">${m.id} / ${m.name}</text><text x="24" y="525" font-size="16" fill="#64746a">${m.english}</text></g>`;}).join('');
fs.writeFileSync(path.join(out,'Seoul_Five_ContactSheet.svg'),`<svg xmlns="http://www.w3.org/2000/svg" width="1720" height="1430" viewBox="0 0 1720 1430"><rect width="1720" height="1430" fill="#183e38"/><g font-family="Malgun Gothic,Arial,sans-serif"><text x="50" y="72" font-size="38" fill="#f4f1de">POCKETTECTURE / SEOUL FIVE</text><text x="50" y="115" font-size="20" fill="#bbcfbd">복셀 건축 수집품 · 형태 및 색상 시안 v01 · 개별 크기 맞춤, 축척 비교 아님</text>${cards}<text x="1130" y="920" fill="#eef2d5" font-size="27">작은 조각에 남긴</text><text x="1130" y="964" fill="#eef2d5" font-size="27">서울의 다섯 가지 실루엣.</text><text x="1130" y="1040" fill="#bbcfbd" font-size="19">GLB + voxel source + PNG</text><text x="1130" y="1080" fill="#bbcfbd" font-size="19">실측 복원이 아닌 디자인 시안</text></g></svg>`);
