// Reconstruct occupied spans from the horizontal exterior faces of the finished GLB.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Vector3} from 'three';
import {checkCubeFaces} from './check-building-cubes.mjs';
export async function inspectSupports(file,verifyColumns){
 const data=fs.readFileSync(file);
 const {scene,parser}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
 const pitch=parser.json.extras.voxelPitch;
 const rectangles=checkCubeFaces(scene,pitch);
 const columns=new Map(),sample=new Vector3();
 scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const pos=mesh.geometry.attributes.position,idx=mesh.geometry.index;
  const corners=Array.from({length:pos.count},(_,i)=>sample.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).divideScalar(pitch).round().clone());
  for(let i=0;i<(idx?.count??pos.count);i+=6){
   const [a,b,c]=[0,1,2].map(j=>corners[idx?idx.getX(i+j):i+j]);
   if(a.y!==b.y||a.y!==c.y)continue;
   const x0=Math.min(a.x,c.x),z0=Math.min(a.z,c.z);
   for(let x=x0;x<Math.max(a.x,c.x);x++)for(let z=z0;z<Math.max(a.z,c.z);z++){
    const key=x+','+z;
    if(!columns.has(key))columns.set(key,[]);
    columns.get(key).push(a.y);
   }
  }
 });
 if(verifyColumns){
  const column=(x,z)=>[...(columns.get(x+','+z)??[])].sort((a,b)=>a-b);
  verifyColumns(column);
 }
 let low=Infinity,high=-Infinity,minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 for(const [key,ys] of columns){
  const [x,z]=key.split(',').map(Number);
  minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
  low=Math.min(low,...ys);high=Math.max(high,...ys);
 }
 const width=maxX-minX+3,depth=maxZ-minZ+3,layer=width*depth,filled=new Uint8Array(layer*(high-low+2));
 for(const [key,ys] of columns){
  const [x,z]=key.split(',').map(Number);ys.sort((a,b)=>a-b);assert.equal(ys.length%2,0,file);
  for(let i=0;i<ys.length;i+=2)for(let y=ys[i];y<ys[i+1];y++)filled[(y-low+1)*layer+(z-minZ+1)*width+x-minX+1]=1;
 }
 const detached=[];
 for(let i=0;i<filled.length;i++){
  if(!filled[i])continue;
  const stack=[i];filled[i]=0;let size=0;
  while(stack.length){
   const cell=stack.pop();size++;
   for(const adj of [cell-1,cell+1,cell-width,cell+width,cell-layer,cell+layer])
    if(filled[adj]){filled[adj]=0;stack.push(adj);}
  }
  if(i>=2*layer)detached.push({size,x:minX+i%width-1,y:Math.floor(i/layer)+low-1,z:minZ+Math.floor(i%layer/width)-1});
 }
 return {rectangles,pitch,detached:detached.sort((a,b)=>b.size-a.size)};
}
const ids=process.argv.slice(2);
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href&&ids.length){
 if(ids[0]==='--map'){
  const {runtimeModelUrl}=await import('../apps/web/src/mobileModels.ts');
  const sites=JSON.parse(fs.readFileSync('apps/web/public/studies/seoul-100/locations.json'));
  for(const site of sites){
   const url=runtimeModelUrl('/studies/seoul-100/'+site.filename+'.glb');
   const result=url.startsWith('/studies/bridges/')?{kind:'bridge'}:await inspectSupports('apps/web/public'+url);
   console.log(JSON.stringify({id:site.id,name:site.name,url,...result}));
  }
 }else{
 const current=JSON.parse(fs.readFileSync('apps/web/src/buildingRevisions.json'));
 const folder='apps/web/public/studies/model-rules/models/';
 for(const id of ids[0]==='--all'?Object.keys(current):ids){
  const file=folder+id+'_'+current[id]+'.glb';
  console.log(JSON.stringify({id,revision:current[id],...await inspectSupports(file)}));
 }
 }
}
