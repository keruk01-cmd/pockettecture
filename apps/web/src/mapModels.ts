import * as THREE from 'three';
import {building} from './models.ts';
import type {Piece} from '../../../packages/contracts/demo';

// Map geometry is measured in metres. Each prism keeps its actual base height,
// including unsupported blocks and overhangs from the editor.
export function modelFeatures(piece:Piece,anchor:{longitude:number;latitude:number}):GeoJSON.Feature[] {
 const features:GeoJSON.Feature[]=[];
 const east=1/(111320*Math.cos(anchor.latitude*Math.PI/180)),north=1/110574;
 const prism=(x:number,z:number,w:number,d:number,base:number,height:number,color:string)=>{
  const point=(dx:number,dz:number)=>[anchor.longitude+dx*east,anchor.latitude-dz*north];
  features.push({type:'Feature',properties:{pieceId:piece.id,color,base,height:base+height},geometry:{type:'Polygon',coordinates:[[point(x-w/2,z-d/2),point(x+w/2,z-d/2),point(x+w/2,z+d/2),point(x-w/2,z+d/2),point(x-w/2,z-d/2)]]}});
 };
 if(piece.blocks){
  if(!piece.blocks.length)return features;
  const blocks=piece.blocks,minX=Math.min(...blocks.map(b=>b.x)),maxX=Math.max(...blocks.map(b=>b.x)),minZ=Math.min(...blocks.map(b=>b.z)),maxZ=Math.max(...blocks.map(b=>b.z));
  const unit=18/Math.max(maxX-minX+1,maxZ-minZ+1,Math.max(...blocks.map(b=>b.y))+1);
  const columns=new Map<string,typeof blocks>();
  for(const b of blocks){const key=`${b.x},${b.z}`;const col=columns.get(key)||[];col.push(b);columns.set(key,col);}
  for(const col of columns.values()){
   col.sort((a,b)=>a.y-b.y);
   for(let i=0;i<col.length;i++){const b=col[i];let end=b.y;while(i+1<col.length&&col[i+1].y===end+1&&col[i+1].color===b.color){end++;i++;}
    prism((b.x-(minX+maxX)/2)*unit,(b.z-(minZ+maxZ)/2)*unit,unit*.98,unit*.98,b.y*unit,(end-b.y+.98)*unit,b.color);
   }
  }
 }else if(!piece.id.startsWith('public-')){
  const group=building(piece.kind,piece.color),scale=5;
  group.traverse(obj=>{if(obj instanceof THREE.Mesh){const box=obj.geometry as THREE.BoxGeometry;const {width,height,depth}=box.parameters;const material=obj.material as THREE.MeshStandardMaterial;prism(obj.position.x*scale,obj.position.z*scale,width*scale,depth*scale,(obj.position.y-height/2)*scale,height*scale,'#'+material.color.getHexString());obj.geometry.dispose();material.dispose();}});
 }
 return features;
}
