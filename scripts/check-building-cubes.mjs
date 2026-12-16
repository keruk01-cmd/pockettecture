import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Project exporters write one rectangle as two consecutive triangles sharing its diagonal.
export function checkCubeFaces(scene,pitch,origin=[0,0,0]){
  assert.ok(Number.isFinite(pitch)&&pitch>0,'missing voxel pitch');
  const offset=new Vector3(...origin);
  let count=0;
  scene.updateMatrixWorld(true);
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const {attributes,index}=mesh.geometry;
    const corners=Array.from({length:attributes.position.count},(_,i)=>{
      const p=new Vector3().fromBufferAttribute(attributes.position,i).applyMatrix4(mesh.matrixWorld).sub(offset).divideScalar(pitch);
      const snapped=p.clone().round();
      assert.ok(snapped.distanceTo(p)<1e-4,'off-grid vertex');
      return snapped;
    });
    const n=index?index.count:corners.length;
    assert.equal(n%6,0,'incomplete rectangle');
    for(let i=0;i<n;i+=6){
      const [a,b,c,d,e,f]=Array.from({length:6},(_,j)=>corners[index?index.getX(i+j):i+j]);
      assert.ok(a.equals(d)&&c.equals(e),'unexpected triangle pairing');
      const u=b.clone().sub(a),v=f.clone().sub(a);
      assert.ok([u,v].every(edge=>edge.toArray().filter(x=>x!==0).length===1)&&u.dot(v)===0,'non-orthogonal or degenerate rectangle');
      assert.ok(a.clone().add(u).add(v).equals(c),'missing rectangle corner');
      count++;
    }
  });
  assert.ok(count>0,'empty building');
  return count;
}
async function inspectFile(file,pitch,{oneMeter=false}={}){
  const buf=fs.readFileSync(file);
  const {scene,parser}=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
  if(oneMeter){
    assert.equal(parser.json.extras?.units,'meters','건물 GLB 단위는 meters여야 합니다');
    assert.equal(parser.json.extras?.voxelPitch,1,'건물 복셀 간격은 1 m여야 합니다');
    return checkCubeFaces(scene,1);
  }
  return checkCubeFaces(scene,Number(pitch??parser.json.extras?.voxelPitch));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv[2]==='--manifest'){
    const file=process.argv[3],rows=JSON.parse(fs.readFileSync(file));
    const findings={};
    for(const entry of rows){
      try{
        await inspectFile(path.resolve(path.dirname(file),entry.filename+'.glb'));
        (findings.passed??=[]).push(entry.id);
      }catch(error){(findings[error.message.split('\n')[0]]??=[]).push(entry.id);}
    }
    console.log(JSON.stringify(findings,null,2));
  }else if(process.argv[2]==='--one-meter'){
    console.log(await inspectFile(process.argv[3],1,{oneMeter:true}),'one-meter grid rectangles');
  }else console.log(await inspectFile(process.argv[2],process.argv[3]),'grid rectangles');
}
