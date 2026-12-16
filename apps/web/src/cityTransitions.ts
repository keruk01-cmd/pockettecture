import * as THREE from 'three';
import {localMeters,type Coordinate} from './planetGeometry.ts';
import type {ScenicPart} from './scenicParts.ts';
import {stableHash} from './urbanFabric.ts';

type Motion={from:number;to:number;start:number;duration:number};
export function phase(key:string){return (stableHash(key)%1009)/1009;}
export function progress(motion:Motion,now:number){
 const t=THREE.MathUtils.smoothstep(now,motion.start,motion.start+motion.duration);
 return motion.from+(motion.to-motion.from)*t;
}
export function transition(key:string,now:number,show:boolean,previous?:Motion):Motion{
 const to=show?1:0;
 if(previous?.to===to)return previous;
 const from=previous?progress(previous,now):1-to;
 const seed=phase(key);
 return {from,to,start:now+(from>0&&from<1?0:seed*(show?450:225)),duration:show?410:310};
}

type Block=ScenicPart&{key:string;site:Coordinate;motion:Motion};
export type Building=Omit<Block,'motion'>;

// Keep the outgoing footprints in the same instanced batch until they finish.
// Tile refreshes may arrive before the previous transition has completed.
export class CityTransitions{
 private previous=new Map<string,Block>();
 private changing:{index:number;block:Block}[]=[];
 private activeCount=0;
 update(parts:ScenicPart[],buildings:Building[],origin:Coordinate,now:number,reduced:boolean){
  const next=new Map<string,Block>();
  this.changing=[];
  const add=(block:Block)=>{
   next.set(block.key,block);
   if(progress(block.motion,now)!==block.motion.to)this.changing.push({index:parts.length,block});
   parts.push(block);
  };
  for(const b of buildings){
   const motion=transition(b.key,now,true,this.previous.get(b.key)?.motion);
   if(reduced)motion.from=1;
   add({...b,motion});
  }
  this.activeCount=parts.length;
  if(!reduced)for(const old of this.previous.values()){
   if(next.has(old.key)||next.size>=buildings.length+5000)continue;
   const offset=localMeters(old.site,origin);
   if(Math.hypot(offset.x,offset.z)>3300)continue;
   const motion=transition(old.key,now,false,old.motion);
   if(progress(motion,now)>0)add({...old,...offset,motion});
  }
  this.previous=next;
 }
 animate(mesh:THREE.InstancedMesh,now:number){
  if(!this.changing.length)return;
  const a=mesh.instanceMatrix.array;
  let remaining=false;
  this.changing=this.changing.filter(({index,block})=>{
   // Scale along each building's local up vector, keeping its base fixed.
   const i=index*16,h=progress(block.motion,now);
   const length=Math.hypot(a[i+4],a[i+5],a[i+6]);
   const ratio=block.height*Math.max(.0001,h)/length;
   // Bring the footprint in during the first part of the rise, avoiding
   // a simultaneous flash of full-width roofs along a newly loaded tile.
   const footprint=Math.max(.0001,THREE.MathUtils.smoothstep(h,0,.32));
   const width=block.width*footprint/Math.hypot(a[i],a[i+1],a[i+2]);
   const depth=block.depth*footprint/Math.hypot(a[i+8],a[i+9],a[i+10]);
   for(let k=0;k<3;k++){
    a[i+k]*=width;a[i+8+k]*=depth;
    const prior=a[i+4+k];
    a[i+4+k]=prior*ratio;
    a[i+12+k]+=(a[i+4+k]-prior)*.5;
   }
   if(h===0&&block.motion.to===0)this.previous.delete(block.key);
   remaining||=h!==block.motion.to;
   return h!==block.motion.to||block.motion.to===0;
  });
  if(!remaining){this.changing=[];mesh.count=this.activeCount;}
  mesh.instanceMatrix.needsUpdate=true;
 }
}
