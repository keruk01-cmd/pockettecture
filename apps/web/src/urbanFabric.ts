import {PIXELATE_PRESETS} from './pixelateStyle.ts';
﻿import * as THREE from 'three';
import {localMeters,fromMeters,type Coordinate} from './planetGeometry.ts';
import type {LineFeature} from './cityRoutes.ts';
export type UrbanBuilding=Coordinate&{key:string;width:number;depth:number;height:number;minHeight:number;angle:number;type:'lowrise'|'slab'|'tower';heightSource:'height'|'levels'|'estimated';color:string};
export function stableHash(value:string){let h=2166136261;for(const c of value)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
const positive=(v:unknown)=>{const n=Number(v);return Number.isFinite(n)&&n>0?n:0;};
function inside(x:number,z:number,ring:{x:number;z:number}[]){let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)hit=!hit;}return hit;}
// Conservative oriented mass inside the source footprint; it is not a survey reconstruction.
export function urbanBuildings(feature:LineFeature&{id?:string|number}):UrbanBuilding[]{
 const polygons:number[][][][]=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.type==='MultiPolygon'?feature.geometry.coordinates:[];
 return polygons.flatMap((rings,part)=>{
  if(!rings[0]?.length||rings.some(r=>r.some(p=>!Number.isFinite(p[0])||!Number.isFinite(p[1]))))return [];
  const origin={longitude:rings[0][0][0],latitude:rings[0][0][1]},local=rings.map(r=>r.map(p=>localMeters({longitude:p[0],latitude:p[1]},origin))),outer=local[0];let angle=0,longest=0;
  for(let i=1;i<outer.length;i++){const dx=outer[i].x-outer[i-1].x,dz=outer[i].z-outer[i-1].z,len=dx*dx+dz*dz;if(len>longest){longest=len;angle=Math.atan2(-dz,dx);}}
  const cos=Math.cos(angle),sin=Math.sin(angle),uv=outer.map(p=>({x:p.x*cos-p.z*sin,z:p.x*sin+p.z*cos})),xs=uv.map(p=>p.x),zs=uv.map(p=>p.z),cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2;
  let width=(Math.max(...xs)-Math.min(...xs))*.94,depth=(Math.max(...zs)-Math.min(...zs))*.94;
  const point=(u:number,v:number)=>({x:u*cos+v*sin,z:-u*sin+v*cos}),fits=()=>[-.5,-.25,0,.25,.5].every(u=>[-.5,-.25,0,.25,.5].every(v=>{const p=point(cx+u*width,cz+v*depth);return inside(p.x,p.z,outer)&&!local.slice(1).some(r=>inside(p.x,p.z,r));}));
  for(let n=0;n<10&&!fits();n++){width*=.8;depth*=.8;}if(width<3||depth<3||width>500||depth>500||!fits())return [];
  const center=point(cx,cz),coordinate=fromMeters(center.x,center.z,origin),p=feature.properties||{},key=feature.id!==undefined?String(feature.id)+':'+part:rings[0].map(p=>p.map(n=>n.toFixed(6)).join(',')).sort().join(';'),seed=stableHash(key),heightValue=positive(p.render_height)||positive(p.height),levels=positive(p['building:levels'])||positive(p.levels),use=String(p['building']||p.class||p.subclass||'');
  const heightSource=heightValue?'height':levels?'levels':'estimated',height=heightValue||levels*3.2||(/apartments/.test(use)?24+(seed%8)*3:7+(seed%5)*3),minHeight=Math.min(height-.5,positive(p.render_min_height)||positive(p.min_height)),type=height>=45?'tower':width/depth>2.2&&height>16?'slab':'lowrise';
  const palette=[PIXELATE_PRESETS.daylight.building,'#EADFC8','#EDE5D5','#E3DCCB'];
  return [{...coordinate,key,width,depth,height,minHeight,angle,type,heightSource,color:palette[seed%palette.length]} as UrbanBuilding];
 });
}
export type UrbanPart={width:number;depth:number;height:number;bottom:number;color:string};
export function urbanParts(b:UrbanBuilding):UrbanPart[]{
 const roof=b.type==='tower'?Math.min(2,(b.height-b.minHeight)*.12):b.type==='lowrise'?Math.min(1.5,(b.height-b.minHeight)*.12):0;
 const parts=[{width:b.width,depth:b.depth,height:b.height-b.minHeight-roof,bottom:b.minHeight,color:b.color}];
 // Upper mass is an artistic variant, wholly within the measured base; no new footprint.
 if(b.type==='tower')parts.push({width:b.width*.65,depth:b.depth*.65,height:roof,bottom:b.height-roof,color:'#D7D6C6'});
 else if(b.type==='lowrise')parts.push({width:b.width*.38,depth:b.depth*.42,height:roof,bottom:b.height-roof,color:'#C5C6B5'});
 return parts;
}
export function urbanModel(b:UrbanBuilding,detail=true){const root=new THREE.Group();for(const p of (detail?urbanParts(b):urbanParts(b).slice(0,1))){const mesh=new THREE.Mesh(new THREE.BoxGeometry(p.width,p.height,p.depth),new THREE.MeshStandardMaterial({color:p.color,roughness:1}));mesh.position.y=p.bottom+p.height/2;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);}return root;}

/** Reuse fitted masses from overlapping vector tiles. A clipped polygon, changed
 * height tag or a different feature ID gives a distinct entry. Retain one view. */
export class UrbanFootprints{
 private previous=new Map<string,UrbanBuilding[]>();
 private inputs:(LineFeature&{id?:string|number})[]|null=null;private result:UrbanBuilding[]=[];
 read(features:(LineFeature&{id?:string|number})[]){
  if(this.inputs===features)return this.result;
  const current=new Map<string,UrbanBuilding[]>(),result:UrbanBuilding[]=[];
  for(const f of features){
   const geometry=f.geometry,properties=f.properties,id=f.id;
   const key=JSON.stringify([id,geometry.type,geometry.coordinates,properties]);
   if(current.has(key))continue;
   const shapes=this.previous.get(key)??urbanBuildings({id,geometry,properties});
   current.set(key,shapes);result.push(...shapes);
  }
  this.previous=current;this.inputs=features;this.result=result;return result;
 }
}
