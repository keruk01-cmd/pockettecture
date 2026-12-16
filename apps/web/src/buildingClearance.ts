import {localMeters,type Coordinate} from './planetGeometry.ts';
export type ReservedFootprint=Coordinate&{halfX:number;halfZ:number};
export function backgroundOverlaps(coordinate:Coordinate,reserved:ReservedFootprint[],halfSize=5,padding=6){
 return reserved.some(r=>{const d=localMeters(coordinate,r);return Math.abs(d.x)<r.halfX+halfSize+padding&&Math.abs(d.z)<r.halfZ+halfSize+padding;});
}


// Reserve rotated plan bounds in local metres, including a visible alley between blocks.
export function urbanClearance(){
 type Bounds={left:number;right:number;top:number;bottom:number};
 const buckets=new Map<string,Bounds[]>();
 return (x:number,z:number,width:number,depth:number,angle:number)=>{
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
  const hx=(width*c+depth*s)/2+1,hz=(width*s+depth*c)/2+1;
  const box={left:x-hx,right:x+hx,top:z-hz,bottom:z+hz},keys:string[]=[];
  for(let i=Math.floor(box.left/64);i<=Math.floor(box.right/64);i++)for(let j=Math.floor(box.top/64);j<=Math.floor(box.bottom/64);j++){
   const key=i+','+j;
   if(buckets.get(key)?.some(b=>b.left<box.right&&box.left<b.right&&b.top<box.bottom&&box.top<b.bottom))return false;
   keys.push(key);
  }
  for(const key of keys){if(!buckets.has(key))buckets.set(key,[]);buckets.get(key)!.push(box);}
  return true;
 };
}
