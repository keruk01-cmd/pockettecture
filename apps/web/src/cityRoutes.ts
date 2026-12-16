import {localMeters,type Coordinate} from './planetGeometry.ts';

export type Route={bridge?:string;key:string;points:Coordinate[];lengths:number[];length:number};
export type LineFeature={properties?:Record<string,unknown>|null;geometry:{type:string;coordinates?:any}};
export function makeRoute(points:Coordinate[]):Route|null{
 const clean=points.filter((p,i)=>Number.isFinite(p.longitude)&&Number.isFinite(p.latitude)&&(!i||p.longitude!==points[i-1].longitude||p.latitude!==points[i-1].latitude));
 if(clean.length<2)return null;const lengths=[0];for(let i=1;i<clean.length;i++){const m=localMeters(clean[i],clean[i-1]);lengths.push(lengths[i-1]+Math.hypot(m.x,m.z));}
 const key=clean.map(p=>`${p.longitude.toFixed(6)},${p.latitude.toFixed(6)}`).join(';'),reverse=clean.slice().reverse().map(p=>`${p.longitude.toFixed(6)},${p.latitude.toFixed(6)}`).join(';');
 return {key:key<reverse?key:reverse,points:clean,lengths,length:lengths.at(-1)!};
}
export function lines(features:LineFeature[]):Coordinate[][]{
 return features.flatMap(f=>f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.type==='MultiLineString'?f.geometry.coordinates:[]).map((line:number[][])=>line.map(p=>({longitude:p[0],latitude:p[1]})));
}
export function sampleRoute(route:Route,distance:number){
 const d=Math.max(0,Math.min(route.length,distance));let lo=0,hi=route.lengths.length-1;
 while(lo+1<hi){const mid=(lo+hi)>>1;if(route.lengths[mid]<=d)lo=mid;else hi=mid;}
 const a=route.points[lo],b=route.points[hi],t=(d-route.lengths[lo])/(route.lengths[hi]-route.lengths[lo]||1),m=localMeters(b,a);
 return {coordinate:{longitude:a.longitude+(b.longitude-a.longitude)*t,latitude:a.latitude+(b.latitude-a.latitude)*t},heading:Math.atan2(m.x,m.z)};
}
export function roadRoutes(features:LineFeature[],kind:'car'|'bus'|'bike'){
 const classes=kind==='bus'?['primary','secondary','tertiary']:kind==='car'?['motorway','trunk','primary','secondary','tertiary','minor','service']:['cycleway','path','minor','service'];
 const selected=features.filter(f=>{const p=f.properties||{};return p.route!=='ferry'&&p.subclass!=='ferry'&&classes.includes(String(p.class))&&p.brunnel!=='tunnel'&&p.access!=='private'&&p.access!=='no'&&(kind!=='bike'||p.bicycle!=='no')&&(p.class!=='path'||p.subclass==='cycleway'||p.bicycle==='yes'||p.bicycle==='designated');});
 const unique=new Map<string,Route>();for(const points of lines(selected)){const r=makeRoute(points);if(r&&r.length>=80)unique.set(r.key,r);}return [...unique.values()];
}
export function pointSegmentDistance(p:Coordinate,a:Coordinate,b:Coordinate){const v=localMeters(b,a),w=localMeters(p,a),t=Math.max(0,Math.min(1,(w.x*v.x+w.z*v.z)/(v.x*v.x+v.z*v.z||1)));return Math.hypot(w.x-v.x*t,w.z-v.z*t);}
export function roadClearance(road:LineFeature){const c=road.properties?.class;return c==='motorway'||c==='trunk'?22:c==='primary'?18:c==='secondary'?15:c==='tertiary'?12:c==='minor'?9:6;}
// Test the whole decorative footprint, not just its center. Includes paths/railways.
export function overlapsRoad(c:Coordinate,roads:LineFeature[],halfDiagonal=Math.SQRT2*5){
 for(const road of roads){if(road.properties?.brunnel==='tunnel')continue;const clearance=roadClearance(road)+halfDiagonal;for(const line of lines([road]))for(let i=1;i<line.length;i++)if(pointSegmentDistance(c,line[i-1],line[i])<clearance)return true;}return false;
}
export function roadGuard(roads:LineFeature[],origin:Coordinate){
 const cells=new Map<string,{a:Coordinate;b:Coordinate;clearance:number}[]>(),size=80;
 for(const road of roads){if(road.properties?.brunnel==='tunnel')continue;const clearance=roadClearance(road)+Math.SQRT2*5;
  for(const line of lines([road]))for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],u=localMeters(a,origin),v=localMeters(b,origin),entry={a,b,clearance};for(let x=Math.floor((Math.min(u.x,v.x)-clearance)/size);x<=Math.floor((Math.max(u.x,v.x)+clearance)/size);x++)for(let z=Math.floor((Math.min(u.z,v.z)-clearance)/size);z<=Math.floor((Math.max(u.z,v.z)+clearance)/size);z++){const key=`${x}:${z}`,bucket=cells.get(key)||[];bucket.push(entry);cells.set(key,bucket);}}
 }return (c:Coordinate,halfDiagonal=Math.SQRT2*5)=>{const m=localMeters(c,origin),extra=Math.max(0,halfDiagonal-Math.SQRT2*5);for(let x=Math.floor((m.x-extra)/size);x<=Math.floor((m.x+extra)/size);x++)for(let z=Math.floor((m.z-extra)/size);z<=Math.floor((m.z+extra)/size);z++)if((cells.get(`${x}:${z}`)||[]).some(e=>pointSegmentDistance(c,e.a,e.b)<e.clearance+extra))return true;return false;};
}
function inRing(c:Coordinate,ring:number[][]){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>c.latitude)!==(b[1]>c.latitude)&&c.longitude<(b[0]-a[0])*(c.latitude-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
// A committed tile's water polygons are queried for many vehicles and footprints.
// Reject by their bounding boxes before testing shorelines and island holes.
export function waterLookup(features:LineFeature[]){
 const polygons:{rings:number[][][];west:number;east:number;south:number;north:number}[]=[];
 for(const f of features){
  const g=f.geometry,parts=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
  for(const rings of parts as number[][][][]){
   if(!rings[0]?.length)continue;
   let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
   for(const [x,y] of rings[0]){west=Math.min(west,x);east=Math.max(east,x);south=Math.min(south,y);north=Math.max(north,y);}
   polygons.push({rings,west,east,south,north});
  }
 }
 return (p:Coordinate)=>polygons.some(({rings,west,east,south,north})=>
  p.longitude>=west&&p.longitude<=east&&p.latitude>=south&&p.latitude<=north&&
  inRing(p,rings[0])&&!rings.some((hole,i)=>i>0&&inRing(p,hole)));
}
export function inWater(c:Coordinate,water:LineFeature[]){return water.some(f=>{const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[];return polygons.some((rings:number[][][])=>inRing(c,rings[0])&&!rings.slice(1).some(r=>inRing(c,r)));});}
// Decorative Han centerline. Water polygons gate every 10 m sample and a hull-sized margin.
// This is not the scheduled Hangang Bus route.
const han=[[126.81,37.58],[126.86,37.557],[126.90,37.546],[126.925,37.537],[126.95,37.527],[126.975,37.517],[127.00,37.522],[127.025,37.529],[127.05,37.532],[127.07,37.527],[127.09,37.535],[127.105,37.55],[127.12,37.568]];
export function riverRoutes(water:LineFeature[],center:Coordinate,transport:LineFeature[]=[],wet=waterLookup(water)){
 if(!water.length)return [];
 function clip(points:Coordinate[][]){
  const routes=new Map<string,Route>();
  for(const line of points){
   const full=makeRoute(line);if(!full)continue;
   let safePoints:Coordinate[]=[];
   const flush=()=>{const r=makeRoute(safePoints);if(r&&r.length>120)routes.set(r.key,r);safePoints=[];};
   for(let d=0;d<=full.length;d+=10){
    const c=sampleRoute(full,d).coordinate,m=localMeters(c,center);
    if(Math.hypot(m.x,m.z)>2100){flush();continue;}
    const safe=[c,{...c,latitude:c.latitude+.0002},{...c,latitude:c.latitude-.0002},{...c,longitude:c.longitude+.00026},{...c,longitude:c.longitude-.00026}].every(wet);
    if(safe)safePoints.push(c);else flush();
   }
   flush();
  }
  return [...routes.values()];
 }
 const ferries=clip(lines(transport.filter(f=>[f.properties?.class,f.properties?.subclass,f.properties?.route].includes('ferry'))));
 if(ferries.length)return ferries;
 const channel=clip(lines(transport.filter(f=>f.properties?.class==='river'&&/한강|Han River|Hangang/i.test(String(f.properties.name??f.properties['name:en']??'')))));
 return channel.length?channel:clip([han.map(([longitude,latitude])=>({longitude,latitude}))]);
}
export function dryRoad(route:Route,water:LineFeature[],onBridge?:(p:Coordinate)=>boolean,wet=waterLookup(water)){
 const blocked=(p:Coordinate)=>wet(p)||onBridge?.(p);
 for(let d=0;d<route.length;d+=6)if(blocked(sampleRoute(route,d).coordinate))return false;
 return !blocked(route.points.at(-1)!);
}
