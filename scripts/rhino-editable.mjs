import fs from 'node:fs';
import {createRequire} from 'node:module';
import {Color,Vector3,Box3} from 'three';
const require=createRequire(import.meta.url);
const rhino=await require(process.env.RHINO3DM_MODULE || 'rhino3dm')();
const rgb=n=>({r:n>>16,g:(n>>8)&255,b:n&255,a:255});
export function writeRhino(root,file,unit='Meters'){
 const doc=new rhino.File3dm(),settings=doc.settings,objects=doc.objects,layers=doc.layers,materials=doc.materials;
 settings.modelUnitSystem=rhino.UnitSystem[unit];
 const layerIds=new Map(),matIds=new Map(),p=new Vector3(),c=new Color(),record={objects:0,triangles:0,layers:0};
 const visibleBounds=new Box3();
 root.updateMatrixWorld(true);
 root.traverseVisible(node=>{
  if(!node.isMesh)return;
  const geo=node.geometry,pos=geo.attributes.position,colors=geo.attributes.color,idx=geo.index;
  const groups=new Map(),base=node.material.color??new Color(1,1,1);
  if(Array.isArray(node.material))throw Error('multi-material group '+node.name);
  let part=node.name||node.parent?.name||'model';
  const layerKey=part.replace(/[:<>|]/g,'_').slice(0,90);
  const count=idx?idx.count:pos.count;
  for(let i=0;i<count;i+=3){
   const a=idx?idx.getX(i):i;
   const tint=colors?c.fromBufferAttribute(colors,a).multiply(base).getHex():base.getHex();
   let group=groups.get(tint);
   if(!group){group={coords:[],indices:[],vertices:new Map()};groups.set(tint,group);}
   for(let j=0;j<3;j++){
    const vi=idx?idx.getX(i+j):i+j;
    p.fromBufferAttribute(pos,vi).applyMatrix4(node.matrixWorld);
    const key=p.x+','+p.y+','+p.z;
    let n=group.vertices.get(key);
    if(n===undefined){n=group.coords.length/3;group.coords.push(p.x,-p.z,p.y);group.vertices.set(key,n);visibleBounds.expandByPoint(p);}
    group.indices.push(n);
   }
  }
  if(!layerIds.has(layerKey))layerIds.set(layerKey,layers.addLayer(layerKey,rgb(0x82949a)));
  for(const [color,g] of groups){
   const hex=color.toString(16).padStart(6,'0'),key=hex+'/'+node.material.opacity;
   if(!matIds.has(key)){
    const mat=new rhino.Material();mat.name='#'+hex;mat.diffuseColor=rgb(color);mat.transparency=1-(node.material.opacity??1);
    matIds.set(key,materials.add(mat));mat.delete();
   }
   const mesh=rhino.Mesh.createFromThreejsBuffers({position:new Float32Array(g.coords),index:new Uint32Array(g.indices)},false);
   const attr=new rhino.ObjectAttributes();attr.layerIndex=layerIds.get(layerKey);attr.name=part+' #'+hex;
   attr.materialIndex=matIds.get(key);attr.materialSource=rhino.ObjectMaterialSource.MaterialFromObject;
   attr.objectColor=rgb(color);attr.colorSource=rhino.ObjectColorSource.ColorFromObject;
   objects.addMesh(mesh,attr);record.objects++;record.triangles+=g.indices.length/3;mesh.delete();attr.delete();
  }
 });
 if(!record.objects)throw Error('Empty '+file);
 record.layers=layerIds.size;
 const settingsOut=new rhino.File3dmWriteOptions();settingsOut.version=7;
 const bytes=doc.toByteArrayOptions?doc.toByteArrayOptions(settingsOut):doc.toByteArray(settingsOut);
 fs.writeFileSync(file,bytes);
 const check=rhino.File3dm.fromByteArray(fs.readFileSync(file)),table=check.objects,ls=check.layers,bb=table.getBoundingBox();
 const a=visibleBounds.min,b=visibleBounds.max,expected=[a.x,-b.z,a.y,b.x,-a.z,b.y],actual=[bb.Min.X,bb.Min.Y,bb.Min.Z,bb.Max.X,bb.Max.Y,bb.Max.Z];
 if(table.count!==record.objects||ls.count!==record.layers||expected.some((v,i)=>Math.abs(v-actual[i])>Math.max(.002,Math.abs(v)*.00001)))throw Error('Rhino round-trip '+file+' '+JSON.stringify([actual,expected,table.count,record]));
 check.delete();settingsOut.delete();doc.delete();
 return record;
}
