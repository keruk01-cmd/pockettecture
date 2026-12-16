import {cityLayer} from './cityTile.ts';
import * as THREE from 'three';
import {winterTree,canopy,understory,swatches,stand,hash,planting,FoliageBudget,seoulSeason,type Season} from './grove.ts';
import type {Map as TileMap} from 'maplibre-gl';
import {inSeoul} from '../../../packages/contracts/seoul.ts';
import {fromMeters,localMeters,placeOnSurface,type Coordinate} from './planetGeometry.ts';
import {backgroundOverlaps,type ReservedFootprint} from './buildingClearance.ts';
import {roadClearance,type LineFeature} from './cityRoutes.ts';
import type {Terrain} from './terrain.ts';

const raster=1024;
const ridgeCrown:typeof understory=[[0,5,0,12,8,11,1],[-1,10,0,9,5,8,2]];
const ridgePine:typeof understory=[[0,5.5,0,10,10,10,1],[0,12,0,6,6,6,2]];
const colors=Object.fromEntries(Object.entries(swatches).map(([season,rows])=>
 [season,rows.map(row=>row.map(value=>new THREE.Color(value)))]
)) as Record<Season,THREE.Color[][]>;
const anchor={longitude:126.98,latitude:37.56},spacing=26,range=985;
type Plant={p:Coordinate;h:number;scale:number;angle:number;shape:number;palette:number;distance:number;rank:number};
function batch(capacity:number,shadow:boolean,snow:{value:number}){
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial({flatShading:true}),capacity);
 // The top and lip of each voxel collect snow together. Use local normals
 // so crowns follow the curved ground, even towards the edge of the globe.
 mesh.material.onBeforeCompile=shader=>{
  shader.uniforms.snowDepth=snow;
  shader.vertexShader='varying vec4 ledge;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float span=length(instanceMatrix[0].xyz);
   ledge=vec4(normal.y,(.5-position.y)*length(instanceMatrix[1].xyz),span,(position.x+position.z)*span);`);
  shader.fragmentShader='uniform float snowDepth; varying vec4 ledge;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float cap=smoothstep(.01,.72,snowDepth)*max(0.,ledge.x);
   float scallop=fract(floor(ledge.w*.7)*.618+ledge.z*.19);
   float shelf=.44+.45*fract(ledge.z*.371)+.37*step(.59,scallop)+.35*step(.86,scallop);
   float lip=(1.-smoothstep(.01,.09,ledge.y-snowDepth*shelf))*smoothstep(.08,.8,snowDepth);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.67,.79,.93),vec3(.94,.98,1.),cap),max(cap,lip));`);
 };
 mesh.count=0;
 mesh.frustumCulled=false;
 mesh.castShadow=shadow;
 mesh.receiveShadow=shadow;
 mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 mesh.setColorAt(0,new THREE.Color());
 mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
 return mesh;
}
export function treeDensity(elevation:number,park:boolean){
 const t=THREE.MathUtils.smoothstep(elevation,55,480);
 return (park?.41:.095)+(park?.48:.76)*t;
}
export class Forest extends THREE.Group{
 season=seoulSeason();
 private clip=new THREE.Frustum();
 private transform=new THREE.Matrix4();
 private bounds=new THREE.Sphere(new THREE.Vector3(),46);
 snow={value:0};
 private close=batch(2100,true,this.snow);
 private distant=batch(3600,false,this.snow);
 private trees:Plant[]=[];
 private focus?:Coordinate;
 private budget=new FoliageBudget();
 get detail(){return this.budget.detailed;}
 private tint=new THREE.Color();
 private dummy=new THREE.Object3D();
 private part=new THREE.Matrix4();
 private cache='';private last='';private mask=document.createElement('canvas');
 constructor(){
  super();
  this.mask.width=this.mask.height=raster;
  this.add(this.close,this.distant);
 }
 release(){
  this.close.dispose();this.distant.dispose();
 }
 refresh(map:TileMap,terrain:Terrain,origin:Coordinate,reserved:ReservedFootprint[],roads:LineFeature[],tileRevision=0,groundHeight=terrain.height){
  if(!terrain.grid||map.getZoom()<12)return;
  const c=map.getCenter(),key=[c.lng,c.lat,map.getZoom(),terrain.multiplier,tileRevision,reserved.length].join(',');
  if(key===this.cache)return;this.cache=key;this.last='';this.trees=[];this.focus=origin;
  // Sample a raster land-use mask once per committed tile. Black pixels exclude roofs and water.
  // The source canvas is north-up Web Mercator. Calibrate once, then project
  // polygons and thousands of root positions without MapLibre object allocation.
  const centre=map.project([c.lng,c.lat]),pxPerDegree=map.project([c.lng+1,c.lat]).x-centre.x;
  const pixelScale=pxPerDegree/(111320*Math.cos(c.lat*Math.PI/180));
  const mercator=(lat:number)=>Math.asinh(Math.tan(lat*Math.PI/180))*180/Math.PI;
  const north=mercator(c.lat);
  const projectX=(lng:number)=>centre.x+(lng-c.lng)*pxPerDegree;
  const projectY=(lat:number)=>centre.y+(north-mercator(lat))*pxPerDegree;
  const side=Math.min(raster,Math.ceil(pixelScale*(range+20))*2);
  const left=Math.round(projectX(origin.longitude)-side/2),top=Math.round(projectY(origin.latitude)-side/2);
  const path=(points:number[][])=>{
   for(let i=0;i<points.length;i++){
    const x=projectX(points[i][0])-left,y=projectY(points[i][1])-top;
    if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
   }
  };
  if(this.mask.width!==side)this.mask.width=this.mask.height=side;
  const ctx=this.mask.getContext('2d',{willReadFrequently:true})!;ctx.fillStyle='#888';ctx.fillRect(0,0,side,side);
  const paint=(features:LineFeature[],color:string)=>{ctx.fillStyle=color;
   for(const f of features){const {type,coordinates}=f.geometry;
    const polygons=type==='Polygon'?[coordinates]:type==='MultiPolygon'?coordinates:[];
    for(const rings of polygons){ctx.beginPath();for(const ring of rings){path(ring);ctx.closePath();}ctx.fill('evenodd');}
   }};
  paint(cityLayer(map,'park'),'#fff');
  paint(cityLayer(map,'landcover').filter(f=>['wood','forest','grass'].includes(String(f.properties.class))),'#fff');
  paint(cityLayer(map,'water'),'#000');paint(cityLayer(map,'building'),'#000');
  // Paths need less room than the clearance reserved for a building foundation.
  ctx.strokeStyle='#000';ctx.lineCap=ctx.lineJoin='round';
  for(const road of roads){
   if(road.properties?.brunnel==='tunnel')continue;
   ctx.lineWidth=Math.max(1,pixelScale*(road.properties?.class==='path'?4:roadClearance(road)*1.6));
   ctx.beginPath();
   const {type,coordinates}=road.geometry;
   if(type==='LineString')path(coordinates);
   if(type==='MultiLineString')for(const line of coordinates)path(line);
   ctx.stroke();
  }
  const pixels=ctx.getImageData(0,0,side,side).data,offset=localMeters(origin,anchor),ix=Math.round(offset.x/spacing),iz=Math.round(offset.z/spacing),n=Math.ceil(range/spacing);
  const near=reserved.filter(r=>{const d=localMeters(r,origin);return Math.hypot(d.x,d.z)<range+120;});
  for(let x=ix-n;x<=ix+n;x++)for(let z=iz-n;z<=iz+n;z++){
   const members=stand(x,z),seed=members[0],roll=hash(x,z,67291);
   const elevation=terrain.height(fromMeters(seed.px,seed.pz,anchor))/terrain.multiplier;
   const family=planting(x,z,elevation);
   for(let k=0;k<members.length;k++){
    const {px,pz,scale,angle}=members[k],distance=Math.hypot(px-offset.x,pz-offset.z);
    if(distance>range||(k>0&&distance>680)||(k>1&&distance>540-k*28+240))continue;
    const p=fromMeters(px,pz,anchor),u=Math.floor(projectX(p.longitude))-left,v=Math.floor(projectY(p.latitude))-top;
    if(u<0||u>=side||v<0||v>=side)continue;
    const land=pixels[(v*side+u)*4];
    if(land<100)continue;
    const park=land>220,hill=THREE.MathUtils.smoothstep(elevation,55,150);
    const density=treeDensity(elevation,park)+(park?.33:.16)+hill*.25;
    const shrub=k===members.length-1;
    if(roll>density&&(!shrub||roll>density+.12))continue;
    if(!park&&hill<.3&&k>=3&&!shrub)continue;
    const clearance=(shrub?3:6)*scale;
    const margin=Math.max(1,Math.round(clearance*pixelScale));
    if(u<margin||u>=side-margin||v<margin||v>=side-margin)continue;
    let clear=true;
    for(let j=v-margin;j<=v+margin&&clear;j++)for(let i=u-margin;i<=u+margin;i++){
     if(pixels[(j*side+i)*4]<100){clear=false;break;}
    }
    if(!clear||!inSeoul(p)||backgroundOverlaps(p,near,clearance))continue;
    const style=shrub?{shape:-1,palette:5}:k===0||hash(x,z,k+131)<.53?family:planting(x*9+k,z,elevation);
    this.trees.push({p,h:groundHeight(p),scale:scale*(.84+.16*hill),angle,distance,rank:k,...style});
   }
  }
  this.trees.sort((a,b)=>a.distance-b.distance);
 }
 project(origin:Coordinate,radius:number,distance:number,dt:number,camera:THREE.PerspectiveCamera,center:Coordinate){
  this.visible=distance<2550;
  if(!this.visible)return;
  this.budget.sample(dt);
  const fade=(1-THREE.MathUtils.smoothstep(distance,1900,2550))*(1+.48*THREE.MathUtils.smoothstep(distance,680,1650));
  const detailed=this.detail&&distance<660,mid=distance>=950;
  // Reuse the batches between small camera movements. The padded frustum
  // includes nearby shadow casters and hides the quantisation at the edges.
  const shift=this.focus&&localMeters(center,this.focus);
  if(!shift||Math.abs(shift.x)+Math.abs(shift.z)>45){
   this.focus=center;this.last='';
   for(const t of this.trees){
    const d=localMeters(t.p,center);t.distance=Math.hypot(d.x,d.z);
   }
   this.trees.sort((a,b)=>a.distance-b.distance);
  }
  const q=camera.quaternion,pos=camera.position;
  const key=[origin.longitude,origin.latitude,Math.round(center.latitude*11057),Math.round(center.longitude*8810),radius,fade,detailed,mid,this.season,camera.aspect,camera.fov,
   ...[pos.x,pos.y,pos.z].map(n=>Math.round(n/5)),...[q.x,q.y,q.z,q.w].map(n=>Math.round(n*100))].join(',');
  if(key===this.last)return;
  this.last=key;
  camera.updateMatrixWorld();this.updateWorldMatrix(true,false);
  this.transform.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.matrixWorld);
  this.clip.setFromProjectionMatrix(this.transform);
  this.close.count=this.distant.count=0;
  const shadowLimit=detailed?2100:1160,farLimit=detailed||mid?3600:2000;
  for(const t of this.trees){
   const near=!mid&&t.distance<(detailed?218:158);
   // Sample entire stands across the slope instead of exhausting the batch
   // on a dense disk of nearest trees. Retain the same roots as we approach.
   if(mid&&(t.rank!==0||t.scale<1.19))continue;
   if(this.season==='winter'&&t.shape>=0&&!winterTree(t.rank,t.shape,t.distance))continue;
   if(t.shape<0&&(!near||!detailed))continue;
   if(!near&&this.distant.count>=farLimit-5)break;
   if(t.rank>1&&t.distance>(detailed?540:430)-t.rank*28)continue;
   const {x,z}=localMeters(t.p,origin);
   const r=radius+t.h+8,a=Math.hypot(x,z)/radius,s=a?Math.sin(a)*r/(a*radius):1;
   this.bounds.center.set(x*s,Math.cos(a)*r-radius,z*s);
   if(!this.clip.intersectsSphere(this.bounds))continue;
   const tree=canopy(t.shape,this.season);
   const cost=t.shape<0?understory.length:tree.base.length+(detailed?tree.tips.length:0);
   const full=near&&this.close.count+cost<=shadowLimit;
   if(!full&&t.shape<0)continue;
   const mesh=full?this.close:this.distant;
   if(!full&&mesh.count>farLimit-5)continue;
   let parts=t.shape<0?understory:full?tree.base:tree.distant;
   if(mid&&t.shape===1)parts=ridgePine;
   else if(mid&&this.season!=='winter')parts=ridgeCrown;
   placeOnSurface(this.dummy,t.p,origin,t.h,radius);
   this.dummy.rotateY(t.angle);
   this.dummy.scale.setScalar(t.scale*fade*(mid?1-THREE.MathUtils.smoothstep(t.distance,650,980):1));
   if(this.season==='summer'&&t.shape>=0){
    this.dummy.scale.x*=1.12;this.dummy.scale.z*=1.12;this.dummy.scale.y*=1.06;
   }
   if(this.season==='winter'&&t.shape!==1){
    this.dummy.scale.y*=t.shape===3?.97:t.shape===2?1.28:1.12;
    this.dummy.scale.x*=t.shape===2?.73:1.05;
   }
   this.dummy.updateMatrix();
   this.draw(mesh,parts,this.season==='winter'&&t.shape<0?1:t.palette,t.scale);
   if(t.shape>=0&&full&&detailed)this.draw(mesh,tree.tips,t.palette,t.scale);
  }
  for(const m of [this.close,this.distant]){
   m.visible=m.count>0;
   for(const attr of [m.instanceColor!,m.instanceMatrix]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true;
   }
  }
 }
 private draw(mesh:THREE.InstancedMesh,parts:typeof understory,palette:number,scale:number){
  // Keep intersecting layers with different leaf tones off the same depth plane.
  for(const [x,y,z,w,h,d,tone] of parts){
   const inset=tone*.012;
   this.part.makeScale(w-inset,h-inset,d-inset).setPosition(x,y,z).premultiply(this.dummy.matrix);
   mesh.setMatrixAt(mesh.count,this.part);
   mesh.setColorAt(mesh.count++,this.tint.copy(colors[this.season][palette][tone]).multiplyScalar(1.24-.22*scale));
  }
 }
}
