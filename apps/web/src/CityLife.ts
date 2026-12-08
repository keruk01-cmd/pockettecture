import * as THREE from 'three';
import type {Map as TileMap} from 'maplibre-gl';
import {localMeters,placeOnSurface,PLANET_RADIUS,type Coordinate} from './planetGeometry.ts';
import {roadRoutes,riverRoutes,sampleRoute,type Route} from './cityRoutes.ts';
import {vehicleGeometry,balloonModel,type VehicleKind} from './cityLifeModels.ts';
import {trafficColor,trafficScale,trafficLife,TRAFFIC_TRANSITION_SECONDS,voxelTrafficMaterial} from './trafficAppearance.ts';
type Moving={route:Route;phase:number;speed:number;key:string;age:number;retiring?:boolean};
const specs:{kind:VehicleKind;count:number;speed:number}[]=[{kind:'car',count:8,speed:9},{kind:'bus',count:4,speed:7},{kind:'bike',count:4,speed:4},{kind:'cruise',count:3,speed:3},{kind:'riverbus',count:4,speed:5}];
function hash(s:string){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;}
export class CityLife{
 group=new THREE.Group();balloon=balloonModel();clock=0;dummy=new THREE.Object3D();reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 fleets=specs.map(spec=>{const capacity=spec.count*2,geometry=vehicleGeometry(spec.kind),life=new THREE.InstancedBufferAttribute(new Float32Array(capacity),1),tint=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3);geometry.setAttribute('instanceLife',life);geometry.setAttribute('instanceTint',tint);const mesh=new THREE.InstancedMesh(geometry,voxelTrafficMaterial(),capacity);mesh.count=0;mesh.frustumCulled=false;this.group.add(mesh);return {...spec,mesh,life,tint,moving:[] as Moving[]};});
 constructor(){this.group.add(this.balloon);}
 refresh(map:TileMap,center:Coordinate){
  if(!map.isStyleLoaded())return;const roads=map.querySourceFeatures('city',{sourceLayer:'transportation'}),water=map.querySourceFeatures('city',{sourceLayer:'water'}),river=riverRoutes(water,center);
  for(const fleet of this.fleets){const routes=fleet.kind==='cruise'||fleet.kind==='riverbus'?river:roadRoutes(roads,fleet.kind);const nearby=routes.filter(r=>r.points.some(p=>{const m=localMeters(p,center);return Math.hypot(m.x,m.z)<1700;})).sort((a,b)=>{const score=(r:Route)=>{const m=localMeters(sampleRoute(r,r.length*.5).coordinate,center);return Math.hypot(m.x,m.z);};return score(a)-score(b)||a.key.localeCompare(b.key);});
   const ships=fleet.kind==='cruise'||fleet.kind==='riverbus',slots=ships?Math.min(fleet.count,nearby.reduce((n,r)=>n+Math.max(1,Math.floor(r.length/650)),0)):Math.min(fleet.count,nearby.length),old=new Map(fleet.moving.map(m=>[m.key,m]));
   const next:Moving[]=Array.from({length:slots},(_,i)=>{const route=nearby[i%nearby.length],key=route.key+':'+i,existing=old.get(key);return existing?{...existing,retiring:false}:{route,key,age:this.reduced?1:0,phase:ships?route.length*(i+(fleet.kind==='cruise'?.25:.7))/slots:hash(route.key+fleet.kind)%10000/10000*route.length*2,speed:fleet.speed};}),keep=new Set(next.map(m=>m.key));
   fleet.moving=[...next,...fleet.moving.filter(m=>!keep.has(m.key)).map(m=>({...m,retiring:true}))].slice(0,fleet.count*2);
  }
 }
 update(dt:number,origin:Coordinate,view:Coordinate,elevation:(p:Coordinate)=>number=()=>0,radius=PLANET_RADIUS){
  if(!this.reduced)this.clock+=dt;
  for(const fleet of this.fleets){let count=0;for(const moving of fleet.moving){moving.age=this.reduced?(moving.retiring?0:1):THREE.MathUtils.clamp(moving.age+(moving.retiring?-dt:dt)/TRAFFIC_TRANSITION_SECONDS,0,1);const {route}=moving;if(!this.reduced)moving.phase+=dt*moving.speed;const phase=moving.phase%(2*route.length),reverse=phase>route.length,distance=reverse?2*route.length-phase:phase,{coordinate,heading}=sampleRoute(route,distance),m=localMeters(coordinate,view),o=localMeters(coordinate,origin);if(Math.hypot(m.x,m.z)>1650||Math.hypot(o.x,o.z)>1900)continue;
    // Full-sized voxel chunks drift apart and disappear; no whole-model shrinking.
    const life=Math.min(moving.age,trafficLife(distance,route.length,Math.hypot(m.x,m.z),Math.hypot(o.x,o.z),moving.speed)),index=fleet.moving.indexOf(moving),color=new THREE.Color(trafficColor(fleet.kind,index,hash(moving.key)));fleet.life.setX(count,life);fleet.tint.setXYZ(count,color.r,color.g,color.b);this.dummy.scale.setScalar(trafficScale(fleet.kind));placeOnSurface(this.dummy,coordinate,origin,.9+elevation(coordinate),radius);this.dummy.rotateY(heading+(reverse?Math.PI:0));this.dummy.updateMatrix();fleet.mesh.setMatrixAt(count++,this.dummy.matrix);
   }fleet.moving=fleet.moving.filter(m=>!m.retiring||m.age>0);fleet.mesh.count=count;fleet.mesh.instanceMatrix.needsUpdate=true;fleet.life.needsUpdate=true;fleet.tint.needsUpdate=true;
  }
  // One geographically anchored balloon near Yeouido, not a camera-following ornament.
  const c={longitude:126.936+Math.sin(this.clock/160)*.0016,latitude:37.534+Math.cos(this.clock/160)*.001},m=localMeters(c,view),o=localMeters(c,origin);this.balloon.visible=Math.hypot(m.x,m.z)<2000&&Math.hypot(o.x,o.z)<2200;
  if(this.balloon.visible){placeOnSurface(this.balloon,c,origin,145+Math.sin(this.clock/8)*5+elevation(c),radius);this.balloon.rotateY(.2+Math.sin(this.clock/90)*.3);}
 }
 destroy(){for(const f of this.fleets){f.mesh.geometry.dispose();(f.mesh.material as THREE.Material).dispose();}this.balloon.userData.labelTexture.dispose();const materials=new Set<THREE.Material>();this.balloon.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();materials.add(o.material);}});materials.forEach(m=>m.dispose());this.group.clear();this.group.removeFromParent();}
}
