import channels from './riverChannels.json' with {type:'json'};
﻿import spans from './riverSpans.json' with {type:'json'};
import {fromMeters,localMeters,type Coordinate} from './planetGeometry.ts';

export const bridges:Record<string,number[][]>=spans;
export type ScenicPart={x:number;z:number;elevation:number;width:number;depth:number;height:number;angle:number;tilt?:number;color:string;pieceId?:string};
const coord=(p:number[]):Coordinate=>({longitude:p[0],latitude:p[1]});
// Surviving northern and eastern ridge sections, represented as a simplified alignment.
const walls=[
 [[126.9667,37.5867],[126.9683,37.5895],[126.9721,37.5926],[126.9761,37.5934],[126.9794,37.5951],[126.9815,37.5957],[126.9845,37.594],[126.988,37.5918],[126.9904,37.5884],[126.9918,37.5861]],
 [[127.0062,37.5828],[127.0072,37.5811],[127.0081,37.5792],[127.009,37.5774],[127.0083,37.5756],[127.0091,37.573],[127.0095,37.5716]]
];
export function scenicParts(origin:Coordinate,ground:(c:Coordinate)=>number){
 const parts:ScenicPart[]=[];
 function path(a:number[],b:number[],wall:boolean,id?:string,mainSpan=true){
  const start=localMeters(coord(a),origin),end=localMeters(coord(b),origin),dx=end.x-start.x,dz=end.z-start.z,length=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);
  if(Math.hypot(start.x+dx/2,start.z+dz/2)>4500+length/2)return;
  const count=Math.ceil(length/(wall?9:22)),step=length/count;
  const deck=Math.max(ground(coord(a)),ground(coord(b)))+8;
  for(let i=0;i<count;i++){
   const t=(i+.5)/count,x=start.x+t*dx,z=start.z+t*dz,h=ground(fromMeters(x,z,origin));
   const add=(w:number,d:number,y:number,height:number,color:string,side=0)=>parts.push({x:x+Math.cos(angle)*side,z:z-Math.sin(angle)*side,elevation:y,width:w,depth:d,height,angle,color,pieceId:id});
   if(wall){add(4,step+1,h+3,6,'#a59b84');add(4.5,step+1,h+6.4,.8,'#777766');add(2.5,step*.55,h+7.5,1.6,'#b7ac93');continue;}
   const width=id==='PT-228'?14:24,y=Math.max(deck,h+2);
   add(width,step+.8,y,2.5,'#8e9897');for(const side of [-1,1])add(1.1,step+.8,y+1.8,1.6,'#e1ddcb',side*width/2);
   if(i%3===1)add(width*.66,4,(h+y)/2,Math.max(2,y-h),'#b5b2a6');
   const rail=['PT-228','dangsan','magokRail','dongho','PT-231','jamsilRail','cheongdam'].includes(id||'');
   const lower=id==='PT-229'||id==='cheongdam';
   if(lower)add(width*.72,step+.8,y-4,1.4,'#afa993');
   if(rail)for(const side of [-3.5,-2,2,3.5])add(.45,step+.4,y+(lower?-3:1.55),.45,'#434c51',side);
   const beam=(side:number,z1:number,y1:number,z2:number,y2:number,thick:number,color:string)=>{
    const along=(z1+z2)/2;parts.push({x:x+along*Math.sin(angle)+side*Math.cos(angle),z:z+along*Math.cos(angle)-side*Math.sin(angle),elevation:y+(y1+y2)/2,width:thick,height:thick,depth:Math.hypot(z2-z1,y2-y1),angle,tilt:-Math.atan2(y2-y1,z2-z1),color,pieceId:id});
   };
   const arc=['PT-227','seogang','PT-233','PT-234','PT-231','seongsan'].includes(id||'');
   const truss=['PT-228','PT-230','jamsilRail','magokRail'].includes(id||'');
   const stayed=mainSpan&&(id==='PT-232'||id==='olympic');
   if(arc){const bays=id==='PT-233'?1:id==='seogang'?2:Math.max(2,Math.round(length/110)),rise=id==='PT-233'?32:14;
    const arch=(u:number)=>2+rise*Math.abs(Math.sin(Math.PI*bays*u)),c=id==='PT-231'?'#698fa1':id==='PT-227'?'#92aaa5':'#ad6050';
    for(const side of [-width/2,width/2]){beam(side,-step/2,arch(i/count),step/2,arch((i+1)/count),2,c);add(1,1,y+arch(t)/2,arch(t),c,side);}
   }else if(truss){const c=id==='PT-230'?'#a96947':'#598578';for(const side of [-width/2,width/2]){const top=id==='PT-230'?0:8,low=top-6;beam(side,-step/2,i%2?low:top,step/2,i%2?top:low,1.6,c);add(1.6,step+.4,y+low,1.4,c,side);add(1.6,step+.4,y+top,1.4,c,side);}}
   else if(stayed){const tower=Math.floor(count*(id==='PT-232'?.38:.50)),rise=id==='PT-232'?90:65;if(i===tower)add(6,8,y+rise/2,rise,'#dedbcb');const offset=(tower-i)*step;if(i%2===0&&Math.abs(offset)<210&&Math.abs(offset)>10)beam(0,0,2,offset,rise,1.3,'#ece9de');}
   else{const c=id==='dangsan'?'#61947b':id==='dongho'?'#b98665':id==='cheongdam'?'#599788':'#839391';for(const side of [-width*.42,width*.42])add(1.7,step+.5,y-2.3,2.5,c,side);}

  }
 }
 for(const [id,runs] of Object.entries(channels)){
  const lengths=runs.map(([a,b])=>{const d=localMeters(coord(a),coord(b));return Math.hypot(d.x,d.z);});
  const longest=lengths.indexOf(Math.max(...lengths));
  runs.forEach(([a,b],i)=>path(a,b,false,id,i===longest));
 }
 for(const section of walls)for(let i=1;i<section.length;i++)path(section[i-1],section[i],true,'PT-122');
 return parts;
}
