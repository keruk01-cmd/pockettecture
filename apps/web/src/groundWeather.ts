import * as THREE from 'three';
import {fromMeters,localMeters,surfacePoint,type Coordinate} from './planetGeometry.ts';

type Kind='rain'|'snow'|'none';
const count=240,impactLimit=52,life=.48,range=800;
const anchor={longitude:126.98,latitude:37.56};
function samples(n:number){const v=Math.sin(n*157.73+1.7)*43758.5453;return v-Math.floor(v);}

export class GroundWeather extends THREE.Group{
 private trails=new THREE.BufferAttribute(new Float32Array(count*6),3);
 rain=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#c6e9ff',transparent:true,opacity:.67,depthWrite:false}));
 private points=new THREE.BufferAttribute(new Float32Array(count*3),3);
 private sparks=new THREE.BufferAttribute(new Float32Array(impactLimit*5*3),3);
 drops=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:'#e0eef4',size:2,transparent:true,opacity:.8,depthWrite:false}));
 splashes=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:'#c9e9ff',size:1.65,transparent:true,opacity:.88,depthWrite:false}));
 private particles=Array.from({length:count},(_,i)=>({u:samples(i+1)*range,v:samples(i+501)*range,y:0,cellX:NaN,cellZ:NaN}));
 private impacts:{p:Coordinate;age:number;seed:number}[]=[];
 // Near the camera an additional volume spans the whole frustum, including
 // the corners of wide screens. Ground impacts still use real terrain samples.
 private airCount=850;
 private airPositions=new THREE.BufferAttribute(new Float32Array(this.airCount*6),3);
 private flakes=new THREE.BufferAttribute(new Float32Array(this.airCount*3),3);
 airRain=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#d2edff',transparent:true,depthWrite:false,fog:false}));
 airSnow=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:'#f7fcff',size:1.05,transparent:true,depthWrite:false,fog:false}));
 private previous:Kind='none';private clock=0;
 constructor(){
  super();this.rain.geometry.setAttribute("position",this.trails.setUsage(THREE.DynamicDrawUsage));this.drops.geometry.setAttribute('position',this.points.setUsage(THREE.DynamicDrawUsage));
  this.splashes.geometry.setAttribute('position',this.sparks.setUsage(THREE.DynamicDrawUsage));
  this.airRain.geometry.setAttribute('position',this.airPositions.setUsage(THREE.DynamicDrawUsage));
  this.airSnow.geometry.setAttribute('position',this.flakes.setUsage(THREE.DynamicDrawUsage));
  for(const mesh of [this.drops,this.splashes,this.rain,this.airRain,this.airSnow]){mesh.frustumCulled=false;mesh.geometry.setDrawRange(0,0);this.add(mesh);}
 }
 update(dt:number,kind:Kind,center:Coordinate,height:(c:Coordinate)=>number,radius:number,reduced:boolean,camera?:THREE.PerspectiveCamera,rainMM=2){
  const distance=camera?Math.hypot(camera.position.x,camera.position.z):0;
  // During the orbit tilt the camera climbs much faster than it recedes.
  const altitude=camera?Math.hypot(distance,radius+camera.position.y)-radius:0;
  const atmosphere=(1-THREE.MathUtils.smoothstep(distance,1550,3450))
    *(1-THREE.MathUtils.smoothstep(altitude,1350,2450));
  if(atmosphere<=0)kind='none';
  const changed=kind!==this.previous;this.previous=kind;this.visible=kind!=='none';
  if(changed)this.impacts=[];
  if(!this.visible){
   for(const m of [this.airRain,this.airSnow,this.rain,this.drops,this.splashes]){
    m.visible=false;m.geometry.setDrawRange(0,0);
   }
   return;
  }
  const tick=reduced?0:dt;this.clock+=tick;
  const rain=.56+.44*THREE.MathUtils.smoothstep(rainMM,0,8);
  const snow=kind==='snow',n=snow?220:Math.round(count*rain),offset=localMeters(center,anchor);
  const wide=THREE.MathUtils.smoothstep(distance,140,620);
  const far=THREE.MathUtils.smoothstep(distance,390,1050);
  this.drops.material.opacity=.8*(1-far);
  this.rain.material.opacity=.40*(1-far);
  this.splashes.material.opacity=.55*(1-far);
  this.airRain.visible=!snow&&wide>0;this.airSnow.visible=snow&&wide>0;
  if(camera&&wide>0)this.fillView(camera,snow,wide*atmosphere,rain);
  this.drops.visible=snow&&far<1;this.rain.visible=!snow&&far<1;this.splashes.visible=far<1;
  if(far===1){this.impacts=[];this.splashes.geometry.setDrawRange(0,0);return;}
  this.rain.geometry.setDrawRange(0,2*n);
  this.drops.material.size=4.8;this.drops.geometry.setDrawRange(0,n);
  for(let i=0;i<n;i++){
   const q=this.particles[i],wind=this.clock*(snow?2:6);
   const cellX=Math.round((offset.x-q.u-wind)/range),cellZ=Math.round((offset.z-q.v)/range);
   const x=q.u+wind+cellX*range-offset.x+(snow?Math.sin(this.clock+i)*2:0),z=q.v+cellZ*range-offset.z;
   const p=fromMeters(x,z,center),floor=height(p);
   if(changed||cellX!==q.cellX||cellZ!==q.cellZ)q.y=floor+1+samples(i+321)*265;
   q.cellX=cellX;q.cellZ=cellZ;q.y-=tick*(snow?18:85);
   if(q.y<=floor){
    if(!snow&&tick&&this.impacts.length<impactLimit)this.impacts.push({p,age:0,seed:i});
    q.y=floor+210+samples(i+17)*95;
   }
   const v=surfacePoint(x,z,q.y,radius);if(snow)this.points.setXYZ(i,v.x,v.y,v.z);
   else{
    const length=2.6+samples(i)*4.6;
    this.trails.setXYZ(2*i,v.x,v.y,v.z);
    this.trails.setXYZ(2*i+1,v.x-length*.13,v.y+length,v.z);
   }
  }
  if(snow)this.points.needsUpdate=true;
  else this.trails.needsUpdate=true;
  this.impacts=this.impacts.filter(hit=>hit.age<life);
  let j=0;
  for(const hit of this.impacts){
   const t=Math.min(1,hit.age/life),o=localMeters(hit.p,center),spread=.15+4.3*t;
   for(let k=0;k<5;k++){
    const angle=hit.seed+k*Math.PI*2/5,x=o.x+spread*Math.cos(angle),z=o.z+spread*Math.sin(angle);
    const y=height(fromMeters(x,z,center))+.25+11*t*(1-t);
    const v=surfacePoint(x,z,y,radius);this.sparks.setXYZ(j++,v.x,v.y,v.z);
   }
   hit.age+=tick;
  }
  this.splashes.geometry.setDrawRange(0,j);this.sparks.needsUpdate=true;
 }
 private fillView(camera:THREE.PerspectiveCamera,snow:boolean,opacity:number,rain:number){
  const mesh=snow?this.airSnow:this.airRain;
  const half=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect;
  const n=Math.min(this.airCount,Math.ceil((snow?300:245*rain)*Math.max(.55,aspect)));

  mesh.material.opacity=opacity*(snow?.84:.37);
  mesh.position.copy(camera.position);mesh.quaternion.copy(camera.quaternion);
  mesh.geometry.setDrawRange(0,n*(snow?1:2));
  for(let i=0;i<n;i++){
   const depth=65+samples(i+937)*150,span=2.1*depth*half;
   const t=this.clock*(snow?15:71)/span;
   const x=((samples(i+846)+t*.105/aspect)%1-.5)*span*aspect+(snow?Math.sin(this.clock+i)*1.8:0);
   const y=(.5-(samples(i+209)+t)%1)*span;
   if(snow)this.flakes.setXYZ(i,x,y,-depth);
   else{
    const length=(.65+samples(i)*.82);
    this.airPositions.setXYZ(i*2,x,y,-depth);
    this.airPositions.setXYZ(i*2+1,x-length*.105,y+length,-depth);
   }
  }
  (snow?this.flakes:this.airPositions).needsUpdate=true;
 }
 dispose(){for(const m of [this.drops,this.splashes,this.rain,this.airRain,this.airSnow]){m.geometry.dispose();m.material.dispose();}this.removeFromParent();}
}

export function snowAmount(current:number,seconds:number,snowing:boolean){
 const target=snowing?1:0,rate=snowing?1/28:1/130;
 return target+(current-target)*Math.exp(-Math.max(0,seconds)*rate);
}

// The early hours belong to the preceding Seoul night, including across month boundaries.
export function auroraNight(time:number){
 const day=new Date(time+3*3600000).getUTCDate();return day===7||day===21;
}
