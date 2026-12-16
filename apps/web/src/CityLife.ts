import {cityLayer} from './cityTile.ts';
import {crossings} from './bridgeDecks.ts';
import * as THREE from 'three';
import type {Map as TileMap} from 'maplibre-gl';
import {fromMeters,localMeters,placeOnSurface,PLANET_RADIUS,type Coordinate} from './planetGeometry.ts';
import {dryRoad,roadGuard,waterLookup,roadRoutes,riverRoutes,sampleRoute,type Route} from './cityRoutes.ts';
import {vehicleGeometry,balloonModel,type VehicleKind} from './cityLifeModels.ts';
import {trafficColor,trafficScale,trafficLife,TRAFFIC_TRANSITION_SECONDS,voxelTrafficMaterial} from './trafficAppearance.ts';
type Moving={route:Route;phase:number;speed:number;key:string;age:number;delay:number;retiring?:boolean};
const specs:{kind:VehicleKind;count:number;speed:number}[]=[{kind:'car',count:8,speed:9},{kind:'bus',count:4,speed:7},{kind:'bike',count:4,speed:4},{kind:'cruise',count:3,speed:3},{kind:'riverbus',count:4,speed:5}];
function hash(s:string){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;}
export class CityLife{
 daylight={value:1};
 deckHeights=new Map<string,number>();
 group=new THREE.Group();balloon=balloonModel();clock=0;dummy=new THREE.Object3D();reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 fleets=specs.map(spec=>{const capacity=spec.count*2,geometry=vehicleGeometry(spec.kind),life=new THREE.InstancedBufferAttribute(new Float32Array(capacity),1),tint=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3);geometry.setAttribute('instanceLife',life);geometry.setAttribute('instanceTint',tint);const mesh=new THREE.InstancedMesh(geometry,voxelTrafficMaterial(this.daylight,spec.kind),capacity);mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=true;this.group.add(mesh);return {...spec,mesh,life,tint,moving:[] as Moving[]};});
 constructor(){this.group.add(this.balloon);}
 refresh(map:TileMap,center:Coordinate){
  if(!map.isStyleLoaded())return;const roads=cityLayer(map,'transportation'),water=cityLayer(map,'water'),wet=waterLookup(water),river=riverRoutes(water,center,[...roads,...cityLayer(map,'waterway')],wet);
  const dry=new Map<string,boolean>();
  const localCrossings=crossings.filter(c=>this.deckHeights.has(c.id));
  const decks=localCrossings.filter(c=>c.road).map(c=>c.route);
  const onBridge=roadGuard(localCrossings.map(c=>({properties:{class:'service'},geometry:{
   type:'LineString',coordinates:c.route.points.map(p=>[p.longitude,p.latitude])
  }})),center);
  const distance=(p:Coordinate)=>{const m=localMeters(p,center);return Math.hypot(m.x,m.z);};
  const byDistance=(r:Route)=>distance(sampleRoute(r,r.length*.5).coordinate);
  const availableRoad=(r:Route)=>{
   if(r.bridge)return true;
   if(!dry.has(r.key))dry.set(r.key,dryRoad(r,water,onBridge,wet));
   return dry.get(r.key)!;
  };
  for(const fleet of this.fleets){
   const kind=fleet.kind,ships=kind==='cruise'||kind==='riverbus';
   const routes=ships?river:[...decks,...roadRoutes(roads,kind)];
   const ranked=routes.filter(r=>r.points.some(p=>distance(p)<1700))
    .map(route=>({route,distance:byDistance(route)}))
    .sort((a,b)=>a.distance-b.distance||a.route.key.localeCompare(b.route.key));
   const nearby:Route[]=[];
   if(!ships&&kind!=='bike'){
    const deck=ranked.find(item=>item.route.bridge);
    if(deck)nearby.push(deck.route);
   }
   for(const {route} of ranked){
    if(!ships&&nearby.length>=fleet.count)break;
    if(route!==nearby[0]&&(ships||availableRoad(route)))nearby.push(route);
   }
   const slots=ships?Math.min(fleet.count,nearby.reduce((n,r)=>n+Math.max(1,Math.floor(r.length/650)),0)):Math.min(fleet.count,nearby.length),old=new Map(fleet.moving.map(m=>[m.key,m]));
   const next:Moving[]=Array.from({length:slots},(_,i)=>{const route=nearby[i%nearby.length],key=route.key+':'+Math.floor(i/nearby.length),existing=old.get(key);
    return existing?{...existing,delay:existing.retiring?0:existing.delay,retiring:false}:
     {route,key,age:this.reduced?1:0,delay:hash(fleet.kind+key)%640/1000,phase:ships?route.length*(i+(fleet.kind==='cruise'?.25:.7))/slots:hash(route.key+fleet.kind)%10000/10000*route.length*2,speed:fleet.speed};}),keep=new Set(next.map(m=>m.key));
   fleet.moving=[...next,...fleet.moving.filter(m=>!keep.has(m.key)).filter(m=>m.age>0).map(m=>m.retiring?m:{...m,retiring:true,delay:hash(m.key+fleet.kind)%310/1000})].slice(0,fleet.count*2);
  }
 }
 update(dt:number,origin:Coordinate,view:Coordinate,elevation:(p:Coordinate)=>number=()=>0,radius=PLANET_RADIUS,daylight=1){
  this.daylight.value=daylight;
  if(!this.reduced)this.clock+=dt;
  const occupied:{x:number;z:number;radius:number}[]=[];
  for(const fleet of this.fleets){let count=0;for(const moving of fleet.moving){
    const active=Math.max(0,dt-moving.delay);
    moving.delay=Math.max(0,moving.delay-dt);
    moving.age=this.reduced?(moving.retiring?0:1):THREE.MathUtils.clamp(moving.age+(moving.retiring?-active:active)/(TRAFFIC_TRANSITION_SECONDS*2),0,1);
    if(!moving.age)continue;
    const {route}=moving;if(!this.reduced)moving.phase+=dt*moving.speed;const phase=moving.phase%(2*route.length),reverse=phase>route.length,distance=reverse?2*route.length-phase:phase,{coordinate,heading}=sampleRoute(route,distance),m=localMeters(coordinate,view),o=localMeters(coordinate,origin);if(Math.hypot(m.x,m.z)>1650||Math.hypot(o.x,o.z)>1900)continue;
    // Full-sized voxel chunks drift apart and disappear; no whole-model shrinking.
    const life=Math.min(moving.age,trafficLife(distance,route.length,Math.hypot(m.x,m.z),Math.hypot(o.x,o.z),moving.speed)),index=fleet.moving.indexOf(moving),color=new THREE.Color(trafficColor(fleet.kind,index,hash(moving.key)));fleet.life.setX(count,life);fleet.tint.setXYZ(count,color.r,color.g,color.b);this.dummy.scale.setScalar(trafficScale(fleet.kind));const deck=route.bridge?this.deckHeights.get(route.bridge):undefined;
    if(route.bridge&&deck===undefined)continue;
    const lane=(reverse?-1:1)*(fleet.kind==='bike'?8:fleet.kind==='bus'?6:2.5);
    const channelOffset=fleet.kind==='cruise'?6:fleet.kind==='riverbus'?-6:0;
    const offset=deck===undefined?channelOffset:lane;
    const position=offset?fromMeters(Math.cos(heading)*offset,-Math.sin(heading)*offset,coordinate):coordinate;
    // Crossings and coincident road lines can place two routes in the same space.
    if(!channelOffset){
     const pad=fleet.kind==='bus'?6.8:fleet.kind==='car'?5.9:2.5;
     const {x,z}=localMeters(position,view);
     const gap=occupied.reduce((min,p)=>Math.min(min,Math.hypot(x-p.x,z-p.z)-p.radius-pad),Infinity);
     if(gap<=0)continue;
     fleet.life.setX(count,Math.min(life,gap/3));
     occupied.push({x,z,radius:pad});
    }
    const ground=deck===undefined?elevation(position)+.9:deck+1.25;
    placeOnSurface(this.dummy,position,origin,ground,radius);this.dummy.rotateY(heading+(reverse?Math.PI:0));this.dummy.updateMatrix();fleet.mesh.setMatrixAt(count++,this.dummy.matrix);
   }fleet.moving=fleet.moving.filter(m=>!m.retiring||m.age>0);fleet.mesh.count=count;fleet.mesh.instanceMatrix.needsUpdate=true;fleet.life.needsUpdate=true;fleet.tint.needsUpdate=true;
  }
  // One geographically anchored balloon near Yeouido, not a camera-following ornament.
  const c={longitude:126.936+Math.sin(this.clock/160)*.0016,latitude:37.534+Math.cos(this.clock/160)*.001},m=localMeters(c,view),o=localMeters(c,origin);const lift=1-THREE.MathUtils.smoothstep(Math.max(Math.hypot(m.x,m.z),Math.hypot(o.x,o.z)-200),1640,2000);
  this.balloon.visible=lift>0;this.balloon.scale.setScalar(lift);
  if(this.balloon.visible){placeOnSurface(this.balloon,c,origin,145+Math.sin(this.clock/8)*5+elevation(c),radius);this.balloon.rotateY(.2+Math.sin(this.clock/90)*.3);}
 }
 destroy(){for(const f of this.fleets){f.mesh.geometry.dispose();(f.mesh.material as THREE.Material).dispose();}this.balloon.userData.labelTexture.dispose();const materials=new Set<THREE.Material>();this.balloon.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();materials.add(o.material);}});materials.forEach(m=>m.dispose());this.group.clear();this.group.removeFromParent();}
}
