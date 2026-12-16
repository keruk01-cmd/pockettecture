import channels from './riverChannels.json' with {type:'json'};
import {localMeters,type Coordinate} from './planetGeometry.ts';
import {makeRoute,sampleRoute} from './cityRoutes.ts';

const railOnly=new Set(['PT-228','magokRail','dangsan']);
export const crossings=Object.entries(channels).map(([id,waterSpans])=>{
 const spans:{a:number[];b:number[];water:boolean;length:number}[]=[];
 function span(a:number[],b:number[],water:boolean){
  const offset=localMeters({longitude:b[0],latitude:b[1]},{longitude:a[0],latitude:a[1]});
  const length=Math.hypot(offset.x,offset.z);
  if(length>.05)spans.push({a,b,water,length});
 }
 waterSpans.forEach(([a,b],i)=>{
  if(i)span(waterSpans[i-1][1],a,false);
  span(a,b,true);
 });
 const points=[spans[0].a,...spans.map(s=>s.b)].map(([longitude,latitude])=>({longitude,latitude}));
 const route=makeRoute(points)!;route.bridge=id;
 return {id,spans,route,road:!railOnly.has(id)};
});

export function bridgeDeckHeights(center:Coordinate,ground:(c:Coordinate)=>number){
 const heights=new Map<string,number>();
 for(const {id,route} of crossings){
  const midpoint=sampleRoute(route,route.length/2).coordinate,d=localMeters(midpoint,center);
  if(Math.hypot(d.x,d.z)>5200+route.length/2)continue;
  let terrain=Math.max(ground(route.points[0]),ground(route.points.at(-1)!));
  for(let d=0;d<route.length;d+=14)terrain=Math.max(terrain,ground(sampleRoute(route,d).coordinate));
  heights.set(id,terrain+8);
 }
 return heights;
}
