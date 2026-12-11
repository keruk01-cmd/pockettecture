import zlib from 'node:zlib';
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
function glb(model,faces,{shareVertices=false,compactFlat=false,shareFlatCorners=false}={}){
 const buffers=[],views=[],accessors=[],meshes=[],nodes=[];let offset=0;
 const add=(array,type,components)=>{const data=Buffer.from(array.buffer);const view=views.length;views.push({buffer:0,byteOffset:offset,byteLength:data.length});buffers.push(data);offset+=data.length;
  const accessor={bufferView:view,componentType:array instanceof Uint32Array?5125:array instanceof Uint16Array?5123:array instanceof Uint8Array?5121:5126,count:array.length/components,type};
  if(array instanceof Uint8Array)accessor.normalized=true;
  if(type==='VEC3'){accessor.min=[Infinity,Infinity,Infinity];accessor.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<array.length;i++) {const k=i%3;accessor.min[k]=Math.min(accessor.min[k],array[i]);accessor.max[k]=Math.max(accessor.max[k],array[i]);}}
  accessors.push(accessor);return accessors.length-1;};
 for(const part of ['building','site','landscape','glass']){
  const pos=[],normal=[],color=[],indices=[];
  const vertices=new Map();
  for(const f of faces.filter(f=>f.part===part)){
   const corners=f.v.map(v=>{
    const key=shareVertices ? (compactFlat&&shareFlatCorners?[v,f.color]:[v,f.n,f.color]).join('|') : null;
    if(shareVertices && vertices.has(key))return vertices.get(key);
    const i=pos.length/3;
    pos.push(...v.map(n=>n*model.pitch));normal.push(...f.n);
    const tint=rgb(f.color).map(linear);
    if(compactFlat)color.push(...tint.map(n=>Math.round(n*255)),255);else color.push(...tint);
    if(shareVertices)vertices.set(key,i);
    return i;
   });
   indices.push(corners[0],corners[1],corners[2]);
   if(corners.length===4)indices.push(corners[0],corners[2],corners[3]);
  }
  if(!pos.length)continue;
  const Index=shareVertices&&pos.length/3<65536?Uint16Array:Uint32Array;
  const attributes={POSITION:add(new Float32Array(pos),'VEC3',3)};
  if(!compactFlat)attributes.NORMAL=add(new Float32Array(normal),'VEC3',3);
  attributes.COLOR_0=compactFlat?add(new Uint8Array(color),'VEC4',4):add(new Float32Array(color),'VEC3',3);
  meshes.push({name:part,primitives:[{attributes,indices:add(new Index(indices),'SCALAR',1),material:part==='glass'?1:0}]});nodes.push({name:part,mesh:meshes.length-1});
 }
 const doc={asset:{version:'2.0',generator:'POCKETTECTURE voxel studies v01'},scene:0,scenes:[{name:model.english,nodes:nodes.map((_,i)=>i)}],nodes,meshes,materials:[{name:'Voxel matte',pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.88}}],buffers:[{byteLength:offset}],bufferViews:views,accessors,extras:{assetId:model.id,units:'meters',voxelPitch:model.pitch,designStudy:true,notSurveyed:true}};
 if(meshes.some(mesh=>mesh.name==='glass'))doc.materials.push({name:'Recessed glazing',alphaMode:'BLEND',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[1,1,1,.74],metallicFactor:.12,roughnessFactor:.27}});
 let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const bin=Buffer.concat(buffers),header=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);jh.writeUInt32LE(json.length);jh.writeUInt32LE(0x4e4f534a,4);bh.writeUInt32LE(bin.length);bh.writeUInt32LE(0x004e4942,4);return Buffer.concat([header,jh,json,bh,bin]);
}
const crcTable=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function chunk(type,data){const t=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);let n=0xffffffff;for(const b of Buffer.concat([t,data]))n=crcTable[(n^b)&255]^(n>>>8);crc.writeUInt32BE((n^0xffffffff)>>>0);return Buffer.concat([len,t,data,crc]);}
function png(w,h,pixels){const header=Buffer.alloc(13);header.writeUInt32BE(w);header.writeUInt32BE(h,4);header[8]=8;header[9]=2;const raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++)pixels.copy(raw,y*(w*3+1)+1,y*w*3,(y+1)*w*3);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);}
function render(faces,{elevation=35.26438968,azimuth=45,framePoints}={}){
 const w=1000,h=900,pixels=Buffer.alloc(w*h*3),depth=new Float32Array(w*h).fill(-Infinity);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=((x-w*.5)/w)**2+((y-h*.45)/h)**2,shade=Math.round(5*d);pixels.set([238-shade,242-shade,235-shade],(y*w+x)*3);}
 const angle=elevation*Math.PI/180,sin=Math.sin(angle),cos=Math.cos(angle);
 const yaw=azimuth*Math.PI/180,sx=Math.sin(yaw),sz=Math.cos(yaw);
 const project=v=>[v[0]*sz-v[2]*sx,(v[0]*sx+v[2]*sz)*sin-v[1]*cos,(v[0]*sx+v[2]*sz)*cos+v[1]*sin];
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const include=v=>{const [x,y]=project(v);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);};
 if(framePoints){for(const v of framePoints)include(v);}
 else{for(const f of faces)for(const v of f.v)include(v);}
 const scale=Math.min(800/(maxX-minX),730/(maxY-minY)),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
 // Soft ground shadow is a presentation aid; the geometry remains unchanged.
 const groundY=h/2+(maxY-cy)*scale;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=((x-w/2)/290)**2+((y-groundY+30)/55)**2,alpha=.14*Math.exp(-q*2);if(alpha<.001)continue;const k=(y*w+x)*3;for(let c=0;c<3;c++)pixels[k+c]=Math.round(pixels[k+c]*(1-alpha));}
 const edge=(a,b,x,y)=>(x-a[0])*(b[1]-a[1])-(y-a[1])*(b[0]-a[0]);
 for(const f of faces){if(f.n[0]*sx*cos+f.n[1]*sin+f.n[2]*sz*cos<=0)continue;const pts=f.v.map(v=>{const p=project(v);return [(p[0]-cx)*scale+w/2,(p[1]-cy)*scale+h/2,p[2]];});
  const tint=f.n[1]?1.02:f.n[0]?.76:.90,variation=1+(((f.v[0][0]*13+f.v[0][1]*7+f.v[0][2]*19)%7)-3)*.006,col=rgb(f.color).map(c=>Math.min(255,Math.round(c*tint*variation)));
  for(const ids of [[0,1,2],[0,2,3]]){const [a,b,c]=ids.map(i=>pts[i]),area=edge(a,b,c[0],c[1]);if(Math.abs(area)<1e-9)continue;
   const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const wa=edge(b,c,x+.5,y+.5)/area,wb=edge(c,a,x+.5,y+.5)/area,wc=1-wa-wb;if(wa<0||wb<0||wc<0)continue;const z=wa*a[2]+wb*b[2]+wc*c[2],i=y*w+x;if(z>depth[i]){depth[i]=z;pixels.set(col,i*3);}}
  }
 }
 return png(w,h,pixels);
}

export {faces,glb,render,png};
