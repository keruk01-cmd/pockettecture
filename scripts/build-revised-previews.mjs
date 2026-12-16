import fs from 'node:fs';
import {Color,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {render} from './voxel-artifacts.mjs';

const base='apps/web/public/studies/model-rules/';
const versions=JSON.parse(fs.readFileSync('apps/web/src/catalogModelVersions.json'));
fs.mkdirSync(base+'previews',{recursive:true});
for(const [id,revision] of Object.entries(versions)){
  if(!id.startsWith('PT-'))continue;
  const stem=id+'_'+revision,buffer=fs.readFileSync(base+'models/'+stem+'.glb');
  const {scene}=await new GLTFLoader().parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),'');
  scene.updateMatrixWorld(true);
  const faces=[];
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const {position,color}=mesh.geometry.attributes,index=mesh.geometry.index;
    const vertices=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld));
    const tint=new Color();
    for(let i=0;i<(index?.count??position.count);i+=3){
      const ids=[0,1,2].map(j=>index?index.getX(i+j):i+j),[a,b,c]=ids.map(j=>vertices[j]);
      const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize().toArray();
      tint.copy(mesh.material.color);
      if(color)tint.multiply(new Color().fromBufferAttribute(color,ids[0]));
      faces.push({n,v:[a.toArray(),b.toArray(),c.toArray(),c.toArray()],color:'#'+tint.getHexString()});
    }
  });
  for(const [suffix,options] of [['',{}],['-rear',{azimuth:225}],['-top',{elevation:90,azimuth:0}]]){
    fs.writeFileSync(base+'previews/'+stem+suffix+'.png',render(faces,options));
  }
}

