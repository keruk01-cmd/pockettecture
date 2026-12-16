import {seoulBoundary} from './seoul-boundary.ts';

type Coordinate={longitude:number;latitude:number};
const ring=seoulBoundary.coordinates[0];
const edges=ring.slice(1).map((b,i)=>({a:ring[i],b}));
const band=(lat:number)=>Math.floor(lat*200);
const bands=new Map<number,typeof edges>();
for(const edge of edges){
 const lo=band(Math.min(edge.a[1],edge.b[1])),hi=band(Math.max(edge.a[1],edge.b[1]));
 for(let i=lo;i<=hi;i++){if(!bands.has(i))bands.set(i,[]);bands.get(i)!.push(edge);}
}
export function inSeoul(p:Coordinate){
 let inside=false;
 for(const {a,b} of bands.get(band(p.latitude))??[]){
  if((a[1]>p.latitude)!==(b[1]>p.latitude)&&p.longitude<(b[0]-a[0])*(p.latitude-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }
 return inside;
}
export function nearestSeoulPoint(p:Coordinate):Coordinate{
 if(inSeoul(p))return p;
 const cos=Math.cos(p.latitude*Math.PI/180);
 let best=Infinity,closest=p;
 for(const {a,b} of edges){
  const dx=(b[0]-a[0])*cos,dy=b[1]-a[1],len=dx*dx+dy*dy;
  if(!len)continue;
  const t=Math.max(0,Math.min(1,((p.longitude-a[0])*cos*dx+(p.latitude-a[1])*dy)/len));
  const x=a[0]+(b[0]-a[0])*t,y=a[1]+dy*t,d=((x-p.longitude)*cos)**2+(y-p.latitude)**2;
  if(d>=best)continue;
  // Step a few centimetres into the polygon, including at a convex vertex.
  const u=Math.max(.0001,Math.min(.9999,t)),offset=1e-7/Math.sqrt(len);
  for(const sign of [1,-1]){
   const q={longitude:a[0]+(b[0]-a[0])*u-sign*dy*offset/cos,latitude:a[1]+dy*u+sign*dx*offset};
   if(inSeoul(q)){best=d;closest=q;break;}
  }
 }
 return closest;
}
export function limitSeoulPan(start:Coordinate,end:Coordinate):Coordinate{
 const dx=end.longitude-start.longitude,dy=end.latitude-start.latitude;
 if(!dx&&!dy)return start;
 let first=1;
 for(const {a,b} of edges){
  if(Math.max(start.latitude,end.latitude)<Math.min(a[1],b[1])||Math.min(start.latitude,end.latitude)>Math.max(a[1],b[1]))continue;
  const ex=b[0]-a[0],ey=b[1]-a[1],den=dx*ey-dy*ex;
  if(!den)continue;
  const ax=a[0]-start.longitude,ay=a[1]-start.latitude,t=(ax*ey-ay*ex)/den,u=(ax*dy-ay*dx)/den;
  if(t>=0&&t<first&&u>=0&&u<=1)first=t;
 }
 if(first===1&&inSeoul(end))return end;
 const t=Math.max(0,first-1e-7/Math.hypot(dx,dy));
 return nearestSeoulPoint({longitude:start.longitude+dx*t,latitude:start.latitude+dy*t});
}
export const seoulMask={type:'Feature' as const,properties:{},geometry:{type:'Polygon' as const,coordinates:[[[-180,-85],[180,-85],[180,85],[-180,85],[-180,-85]],ring]}};
