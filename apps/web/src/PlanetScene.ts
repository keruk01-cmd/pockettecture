import {wavePatternTexture} from './wavePattern.ts';
import {makeEggs,positionEggs} from './mapEggs.ts';
import {scenicParts} from './scenicParts.ts';
import {DistantTerrain,geographicFog} from './DistantTerrain.ts';
import {NaturalSurface} from './naturalSurface.ts';
import {urbanBuildings} from './urbanFabric.ts';
import {Terrain} from './terrain.ts';
import {damp,smoothstep,shortestAngle} from '../../../packages/contracts/motion';
import {WeatherSky} from './WeatherSky';
import {CityLife} from './CityLife';
import {roadGuard,inWater} from './cityRoutes';
import {zoomTargets,tileZoom,overviewAmount,curvatureRadius} from './globeZoom';
import {isLandmarkRevealed,setLandmarkRevealed,disposeLandmark} from './landmarkVisibility';
import * as THREE from 'three';
import type {Map as TileMap} from 'maplibre-gl';
import {seeds,type Piece} from '../../../packages/contracts/demo';
import {backgroundOverlaps,type ReservedFootprint} from './buildingClearance.ts';
import type {Position} from '../../../packages/contracts/spatial';
import {cellCenter,EXPLORE_RADIUS} from '../../../packages/contracts/exploration';
import {inSeoul} from '../../../packages/contracts/seoul';
import {pieceModel,box} from './models';
import {PLANET_RADIUS,localMeters,fromMeters,surfacePoint,placeOnSurface,type Coordinate} from './planetGeometry';

const dispose=disposeLandmark;
export class PlanetScene {
 renderer:THREE.WebGLRenderer;scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(48,1,5,30000);
 world=new THREE.Group();content=new THREE.Group();sky:WeatherSky;viewCenter:Coordinate;targetCenter:Coordinate;targetPitch=18;pitch=18;targetYaw=-.42;targetDistance=860;targetAltitude=450;lastFrame=0;lastTileMove=0;pendingCommit=false;committedTileKey="";centerTimer:ReturnType<typeof setTimeout>|undefined;flight:{from:Coordinate;to:Coordinate;start:number;duration:number}|null=null;
 radius=PLANET_RADIUS;originDirty=false;
 terrain=new Terrain();terrainController=new AbortController();
 eggs=makeEggs();distantTerrain=new DistantTerrain();models=new THREE.Group();city=new THREE.Group();person=new THREE.Group();ground:THREE.Mesh;globe:THREE.Mesh;
 studyModels=new THREE.Group();life:CityLife;previewReveal:Coordinate|null=null;previewDaylight=false;
 map:TileMap;origin:Coordinate;visited:Set<string>;position:Position|null=null;displayPosition:Coordinate|null=null;following=false;pieces:Piece[]=[];
 naturalSurface=new NaturalSurface();waterMask=new THREE.CanvasTexture(this.naturalSurface.mask);waveInk=wavePatternTexture();waveTransform=new THREE.Vector3(0,0,1);
 texture:THREE.CanvasTexture;surface=document.createElement('canvas');mask=document.createElement('canvas');
 yaw=-.42;distance=860;altitude=450;frame=0;observer:ResizeObserver;dirty=true;lastTexture=0;dead=false;
 pointers=new Map<number,{x:number;y:number}>();start={x:0,y:0};moved=false;multi=false;
 constructor(public host:HTMLDivElement,map:TileMap,visited:Set<string>,public coordinates:(p:Piece)=>Coordinate|null,public onSelect:(p:Piece)=>void,public onPan:()=>void,public onCenter:(c:Coordinate)=>void,public onWeather:(s:string)=>void=()=>{},public onTerrainStatus:(s:string)=>void=()=>{}){
  this.map=map;this.visited=visited;const c=map.getCenter();this.origin={longitude:c.lng,latitude:c.lat};this.viewCenter={...this.origin};this.targetCenter={...this.origin};
  this.renderer=new THREE.WebGLRenderer({antialias:true});this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.08;this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.setClearColor('#a4c8d1');host.appendChild(this.renderer.domElement);
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;this.sky=new WeatherSky(this.scene,this.renderer,this.onWeather);
  this.surface.width=this.surface.height=this.mask.width=this.mask.height=1024;
  this.texture=new THREE.CanvasTexture(this.surface);this.texture.colorSpace=THREE.SRGBColorSpace;this.texture.anisotropy=4;
  const geometry=new THREE.PlaneGeometry(1,1,128,128);geometry.userData.surfaceIndices=Array.from(geometry.index!.array);this.ground=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({map:this.texture}));this.ground.receiveShadow=true;geographicFog(this.ground.material as THREE.MeshLambertMaterial);
  const land=this.ground.material as THREE.MeshLambertMaterial,applyFog=land.onBeforeCompile.bind(land);
  this.waveInk.wrapS=this.waveInk.wrapT=THREE.RepeatWrapping;this.waveInk.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());
  land.onBeforeCompile=(shader,renderer)=>{applyFog(shader,renderer);Object.assign(shader.uniforms,{waterMask:{value:this.waterMask},waveInk:{value:this.waveInk},waveTransform:{value:this.waveTransform}});
   shader.fragmentShader='uniform sampler2D waterMask;uniform sampler2D waveInk;uniform vec3 waveTransform;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nvec2 waveUV=(vec2(vMapUv.x,1.-vMapUv.y)*1024.-waveTransform.xy)/waveTransform.z;float ink=texture2D(waveInk,waveUV).b*texture2D(waterMask,vMapUv).a;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.98,1.),ink*.85);');
  };land.customProgramCacheKey=()=> 'geographic-fog-white-water-v2';

  this.globe=new THREE.Mesh(new THREE.SphereGeometry(this.radius-8,128,96),new THREE.MeshStandardMaterial({color:'#354c61',roughness:1}));this.globe.position.y=-this.radius;
  this.world.position.y=-this.radius;this.content.position.y=this.radius;this.world.add(this.content);this.content.add(this.eggs,this.distantTerrain,this.globe,this.ground,this.city,this.models,this.person);this.scene.add(this.world);
  this.life=new CityLife();this.content.add(this.life.group);
  box(this.person,5,8,4,0,0,0,'#ec8856');box(this.person,4,4,4,0,8,0,'#f4cc8b');this.person.visible=false;
  this.observer=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w&&h){this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}});this.observer.observe(host);
  const el=this.renderer.domElement;el.style.touchAction='none';el.addEventListener('pointerdown',this.down);el.addEventListener('pointermove',this.move);el.addEventListener('pointerup',this.up);el.addEventListener('pointercancel',this.cancel);el.addEventListener('wheel',this.wheel,{passive:false});el.addEventListener('contextmenu',this.context);
  map.on('idle',this.commitTiles);
  this.onTerrainStatus('고도 불러오는 중');void fetch('/terrain/seoul-elevation.json',{signal:this.terrainController.signal}).then(r=>{if(!r.ok)throw Error('DEM');return r.json();}).then(grid=>{if(this.dead)return;this.terrain.grid=grid;this.recenter();if(this.map.isStyleLoaded())this.cityUpdate();this.onTerrainStatus('실제 고도 적용');}).catch(e=>{if(!this.dead&&e.name!=='AbortError')this.onTerrainStatus('고도 연결 지연 · 평면 표시');});
  this.recenter();this.animate();
 }
 markDirty=()=>{this.dirty=true;};
 addStudyModel(id:string,model:THREE.Object3D,coordinate:Coordinate){if(this.studyModels.parent!==this.content)this.content.add(this.studyModels);const extent=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()),wrapper=new THREE.Group();wrapper.userData={id,coordinate,halfX:extent.x/2,halfZ:extent.z/2};model.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=o.receiveShadow=true;});wrapper.add(model);this.studyModels.add(wrapper);this.placeStudyModels();this.updateLandmarkVisibility();if(this.map?.isStyleLoaded())this.cityUpdate();}
 removeStudyModel(id:string){const model=this.studyModels.children.find(m=>m.userData.id===id);if(model){this.studyModels.remove(model);dispose(model);}}
 updateLandmarkVisibility(){for(const root of [...this.models.children,...this.studyModels.children]){const c=root.userData.coordinate||this.coordinates(root.userData.piece);if(c)setLandmarkRevealed(root,isLandmarkRevealed(c,this.visited,this.displayPosition,this.previewReveal));}}
 placeStudyModels(){for(const model of this.studyModels.children){const c=model.userData.coordinate as Coordinate;placeOnSurface(model,c,this.origin,.5+this.terrain.height(c),this.radius);const delta=localMeters(c,this.viewCenter);const range=model.userData.id==='PT-122'?(this.terrain.grid?850:0):3600;model.visible=Math.hypot(delta.x,delta.z)<range;}}
 showStudy(coordinate:Coordinate){this.previewReveal=coordinate;this.flight=null;this.viewCenter={...coordinate};this.targetCenter={...coordinate};this.map.jumpTo({center:[coordinate.longitude,coordinate.latitude]});this.recenter();this.placeStudyModels();this.targetDistance=210;this.targetAltitude=115;this.targetPitch=28;this.dirty=true;const person=fromMeters(40,45,coordinate);this.displayPosition=null;this.updatePosition({...person,accuracy:5,timestamp:Date.now()});}
 updatePosition(p:Position|null){this.position=p;if(!p||!inSeoul(p))this.displayPosition=null;else if(!this.displayPosition)this.displayPosition={longitude:p.longitude,latitude:p.latitude};this.dirty=true;this.placePerson();}
 setTerrainMultiplier(value:number){this.terrain.setMultiplier(value);this.recenter();if(this.map.isStyleLoaded())this.cityUpdate();}
 resetNorth(){this.targetYaw=0;}
 setFollowing(value:boolean){this.following=value;}
 advancePosition(dt:number){if(!this.position||!this.displayPosition)return;const p=this.displayPosition,m=localMeters(this.position,p);if(Math.hypot(m.x,m.z)>.02){p.longitude=damp(p.longitude,this.position.longitude,dt,3);p.latitude=damp(p.latitude,this.position.latitude,dt,3);this.dirty=true;}else{p.longitude=this.position.longitude;p.latitude=this.position.latitude;}if(this.following&&!this.flight)this.targetCenter={...p};this.placePerson();}
 placePerson(){const p=this.displayPosition;if(!p){this.person.visible=false;return;}const fromView=localMeters(p,this.viewCenter),fromOrigin=localMeters(p,this.origin);
  // The decorative sphere is not the Earth: never wrap a distant GPS fix around it.
  this.person.visible=Math.hypot(fromView.x,fromView.z)<1200&&Math.hypot(fromOrigin.x,fromOrigin.z)<1500;
  if(this.person.visible)placeOnSurface(this.person,p,this.origin,.8+this.terrain.height(p),this.radius);
 }
 tileKey(){const c=this.map.getCenter();return [c.lng,c.lat,this.map.getZoom?.()??0].join(':');}
 commitTiles=()=>{this.pendingCommit=true;};
 flushTiles(){
  if(!this.pendingCommit||this.map.isMoving()||!this.map.areTilesLoaded())return;
  this.pendingCommit=false;const key=this.tileKey();if(key===this.committedTileKey&&!this.dirty)return;
  if(key!==this.committedTileKey){this.recenter();this.cityUpdate();this.life.refresh(this.map,this.viewCenter);this.committedTileKey=key;}
  this.paintTexture();this.dirty=false;
 }
 alignWorld(){const delta=localMeters(this.viewCenter,this.origin),normal=surfacePoint(delta.x,delta.z,0,this.radius).add(new THREE.Vector3(0,this.radius,0)).normalize();this.world.quaternion.setFromUnitVectors(normal,new THREE.Vector3(0,1,0));}
 recenter(){this.origin={...this.viewCenter};const geometry=this.ground.geometry,uv=geometry.getAttribute('uv');
  geometry.userData.tileKey=this.tileKey();
  geometry.userData.surfacePoints=Array.from({length:uv.count},(_,i)=>{const p=this.map.unproject([uv.getX(i)*1024,(1-uv.getY(i))*1024]),coordinate={longitude:p.lng,latitude:p.lat};return {...localMeters(coordinate,this.origin),height:this.terrain.height(coordinate)};});
  this.distantTerrain?.refresh(this.terrain,this.origin,geometry.userData.surfacePoints,this.radius);this.projectGround();this.placeModels();this.placePerson();this.placeStudyModels();this.dirty=true;
 }
 projectGround(){const geometry=this.ground.geometry,pos=geometry.getAttribute('position'),valid:boolean[]=[],distances=new Float32Array(pos.count);
  const points=geometry.userData.surfacePoints as {x:number;z:number;height:number}[];
  points.forEach((m,i)=>{distances[i]=Math.hypot(m.x,m.z);const p=surfacePoint(m.x,m.z,m.height,this.radius);valid[i]=Math.hypot(m.x,m.z)<this.radius*Math.PI*.85;pos.setXYZ(i,p.x,p.y,p.z);});
  // Clip the patch before it can wrap around the globe.
  const original=geometry.userData.surfaceIndices as number[],indices:number[]=[];for(let i=0;i<original.length;i+=3){const a=original[i],b=original[i+1],c=original[i+2];if(valid[a]&&valid[b]&&valid[c])indices.push(a,b,c);}geometry.setIndex(indices);geometry.setDrawRange(0,indices.length);
  geometry.setAttribute('geographicDistance',new THREE.BufferAttribute(distances,1));pos.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
 }
 flightBaseAltitude=450; destinationFrame:Coordinate|null=null;
 flyTo(target:Coordinate,duration=1400){if(!this.destinationFrame)this.flightBaseAltitude=this.targetAltitude;this.destinationFrame=target;this.flight={from:{...this.viewCenter},to:{...target},start:performance.now(),duration};this.targetCenter={...target};}
 notifyCenter(){clearTimeout(this.centerTimer);this.centerTimer=setTimeout(()=>this.onCenter({...this.viewCenter}),200);}
 setPieces(pieces:Piece[]){this.pieces=pieces;const keep=new Set<string>();for(const p of pieces){const c=this.coordinates(p);if(!c||!inSeoul(c)||(p.id.startsWith('public-')&&!p.blocks)||!!p.modelUrl)continue;keep.add(p.id);const signature=JSON.stringify([p.kind,p.color,p.blocks]),existing=this.models.children.find(g=>g.userData.piece.id===p.id);if(existing&&existing.userData.signature===signature){existing.userData.piece=p;continue;}if(existing){this.models.remove(existing);dispose(existing);}const g=pieceModel(p);g.scale.setScalar(5);g.userData={piece:p,signature};this.models.add(g);}for(const g of [...this.models.children])if(!keep.has(g.userData.piece.id)){this.models.remove(g);dispose(g);}this.placeModels();this.updateLandmarkVisibility();}
 placeModels(){for(const g of this.models.children){const p=g.userData.piece as Piece,c=this.coordinates(p)!;placeOnSurface(g,c,this.origin,.3+this.terrain.height(c),this.radius);const m=localMeters(c,this.origin);g.visible=Math.hypot(m.x,m.z)<3600;}}
 cityUpdate=()=>{if(this.dead||!this.map.isStyleLoaded())return;dispose(this.city);const seen=new Set<string>(),dummy=new THREE.Object3D(),instances:Array<{x:number;z:number;elevation:number;width:number;depth:number;height:number;angle:number;tilt?:number;color:string}>=[];
  const reserved:ReservedFootprint[]=seeds.filter(p=>p.modelUrl&&p.longitude!==undefined&&p.latitude!==undefined).map(p=>{const loaded=this.studyModels.children.find(m=>m.userData.id===p.id);return {longitude:p.longitude!,latitude:p.latitude!,halfX:loaded?.userData.halfX??32.5,halfZ:loaded?.userData.halfZ??32.5};});
  for(const p of this.pieces){const c=this.coordinates(p);if(c&&!p.modelUrl)reserved.push({...c,halfX:15,halfZ:15});}
  const roads=this.map.querySourceFeatures('city',{sourceLayer:'transportation'}),water=this.map.querySourceFeatures('city',{sourceLayer:'water'});const blocked=roadGuard(roads,this.origin);
  const candidates=this.map.querySourceFeatures('city',{sourceLayer:'building'}).flatMap(urbanBuildings).sort((a,b)=>{const u=localMeters(a,this.viewCenter),v=localMeters(b,this.viewCenter);return Math.hypot(u.x,u.z)-Math.hypot(v.x,v.z)||a.key.localeCompare(b.key);});
  for(const building of candidates){if(instances.length>=5000)break;const c=building,{x,z}=localMeters(c,this.origin),halfDiagonal=Math.hypot(c.width,c.depth)/2;
   if(seen.has(c.key)||Math.hypot(x,z)>3000||!inSeoul(c)||blocked(c,halfDiagonal)||backgroundOverlaps(c,reserved,halfDiagonal))continue;
   const samples=[c,...[-1,1].flatMap(u=>[-1,1].map(v=>fromMeters(u*c.width/2*Math.cos(c.angle)+v*c.depth/2*Math.sin(c.angle),-u*c.width/2*Math.sin(c.angle)+v*c.depth/2*Math.cos(c.angle),c)))];
   if(samples.some(p=>inWater(p,water)))continue;seen.add(c.key);
   const nearCollectible=reserved.some(site=>Math.hypot(...Object.values(localMeters(c,site)))<100);
   const height=Math.min(nearCollectible?5.8:18,Math.max(3.8,(c.height-c.minHeight)*.83));instances.push({x,z,elevation:this.terrain.height(c)+height/2,width:c.width,depth:c.depth,height,angle:c.angle,color:c.color});
  }
  const points=this.ground.geometry.userData.surfacePoints;
  for(const p of scenicParts(this.origin,this.terrain.height)){
   if(p.pieceId==='PT-122'){
    if(!this.terrain.grid||!points||Math.hypot(p.x,p.z)>900)continue;
    const n=Math.round(Math.sqrt(points.length)),first=points[0],u=(p.x-first.x)/(points[n-1].x-first.x)*(n-1),v=(p.z-first.z)/(points[(n-1)*n].z-first.z)*(n-1);
    if(u<1||v<1||u>=n-2||v>=n-2)continue;
    const i=Math.floor(v)*n+Math.floor(u),f=u%1,g=v%1,h=f+g<=1?points[i].height*(1-f-g)+points[i+1].height*f+points[i+n].height*g:points[i+n+1].height*(f+g-1)+points[i+1].height*(1-g)+points[i+n].height*(1-f);
    p.elevation+=h-this.terrain.height(fromMeters(p.x,p.z,this.origin))-.8;
   }instances.push(p);
  }
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({roughness:1}),instances.length);
  instances.forEach((p,i)=>{dummy.position.copy(surfacePoint(p.x,p.z,p.elevation,this.radius));dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dummy.position.clone().add(new THREE.Vector3(0,this.radius,0)).normalize());dummy.rotateY(p.angle);if(p.tilt)dummy.rotateX(p.tilt);dummy.scale.set(p.width,p.height,p.depth);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(p.color));});mesh.castShadow=mesh.receiveShadow=true;mesh.userData.surfaceInstances=instances;this.city.add(mesh);
 };
 paintTexture(){const ctx=this.surface.getContext('2d')!,fog=this.mask.getContext('2d')!,tile=this.map.getCanvas();if(!tile.width)return;
  ctx.clearRect(0,0,1024,1024);ctx.drawImage(tile,0,0,1024,1024);ctx.drawImage(this.naturalSurface.paint(this.map,this.terrain.grid,this.tileKey(),this.terrain.multiplier),0,0);fog.globalCompositeOperation='source-over';fog.clearRect(0,0,1024,1024);fog.fillStyle='rgba(137,160,155,.35)';fog.fillRect(0,0,1024,1024);fog.globalCompositeOperation='destination-out';
  const reveal=(c:Coordinate,radius:number)=>{const p=this.map.project([c.longitude,c.latitude]),e=this.map.project([c.longitude+radius/(111320*Math.cos(c.latitude*Math.PI/180)),c.latitude]),r=Math.abs(e.x-p.x);if(p.x+r<0||p.y+r<0||p.x-r>1024||p.y-r>1024)return;const gradient=fog.createRadialGradient(p.x,p.y,r*.65,p.x,p.y,r);gradient.addColorStop(0,'rgba(0,0,0,1)');gradient.addColorStop(1,'rgba(0,0,0,0)');fog.fillStyle=gradient;fog.fillRect(p.x-r,p.y-r,2*r,2*r);};
  for(const cell of this.visited)reveal(cellCenter(cell),EXPLORE_RADIUS);
  // Current approximate position is visible immediately; it is not a collection proof.
  if(this.displayPosition)reveal(this.displayPosition,EXPLORE_RADIUS);
  if(this.previewReveal)reveal(this.previewReveal,EXPLORE_RADIUS);
  const wave=this.naturalSurface.wave;this.waveTransform.set(wave.x,wave.y,wave.scale);this.waterMask.needsUpdate=true;ctx.drawImage(this.mask,0,0);this.texture.needsUpdate=true;this.updateLandmarkVisibility();
 }
 advanceOrigin(){
  const next=this.viewCenter,old=this.origin;if(Math.hypot(...Object.values(localMeters(next,old)))<.01)return;
  const shift=(p:{x:number;z:number})=>{const m=localMeters(fromMeters(p.x,p.z,old),next);p.x=m.x;p.z=m.z;};
  (this.ground.geometry.userData.surfacePoints||[]).forEach(shift);
  for(const mesh of this.city?.children||[])(mesh.userData.surfaceInstances||[]).forEach(shift);
  this.distantTerrain?.rebase(old,next);this.origin={...next};this.originDirty=true;
 }
 updateCurvature(){
  const next=curvatureRadius(this.altitude);if(Math.abs(next-this.radius)<.05&&!this.originDirty)return;this.originDirty=false;
  this.radius=next;this.world.position.y=-next;this.content.position.y=next;
  this.globe.position.y=-next;this.globe.scale.setScalar((next-8)/(PLANET_RADIUS-8));
  this.distantTerrain?.project(next);this.projectGround();this.placeModels();this.placePerson();this.placeStudyModels();
  const dummy=new THREE.Object3D();for(const child of this.city.children){if(!(child instanceof THREE.InstancedMesh))continue;
   const instances=child.userData.surfaceInstances as {x:number;z:number;elevation:number;width:number;depth:number;height:number;angle:number;tilt?:number}[];
   instances?.forEach((p,i)=>{dummy.position.copy(surfacePoint(p.x,p.z,p.elevation,next));dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dummy.position.clone().add(new THREE.Vector3(0,next,0)).normalize());dummy.rotateY(p.angle);if(p.tilt)dummy.rotateX(p.tilt);dummy.scale.set(p.width,p.height,p.depth);dummy.updateMatrix();child.setMatrixAt(i,dummy.matrix);});child.instanceMatrix.needsUpdate=true;child.computeBoundingSphere();
  }
 }
 keepCameraAboveTerrain(){
  const inverse=this.world.quaternion.clone().invert(),center=new THREE.Vector3(0,this.radius,0);
  for(let i=0;i<12;i++){
   const radial=this.camera.position.clone().add(center),radius=radial.length(),normal=radial.clone().normalize().applyQuaternion(inverse),angle=Math.acos(THREE.MathUtils.clamp(normal.y,-1,1)),horizontal=Math.hypot(normal.x,normal.z),distance=angle*this.radius;
   const coordinate=fromMeters(horizontal?normal.x/horizontal*distance:0,horizontal?normal.z/horizontal*distance:0,this.origin),required=this.radius+this.terrain.height(coordinate)+40;
   if(radius>=required)break;
   this.camera.position.y=Math.sqrt(Math.max(0,required*required-this.camera.position.x**2-this.camera.position.z**2))-this.radius+1;
  }
 }
 animate=()=>{if(this.dead)return;this.frame=requestAnimationFrame(this.animate);const t=performance.now(),dt=this.lastFrame?Math.min((t-this.lastFrame)/1000,.05):1/60;this.lastFrame=t;if(document.hidden)return;this.advancePosition(dt);
  if(this.flight){const f=this.flight,u=smoothstep((t-f.start)/f.duration);this.viewCenter={longitude:f.from.longitude+(f.to.longitude-f.from.longitude)*u,latitude:f.from.latitude+(f.to.latitude-f.from.latitude)*u};if(u===1){this.flight=null;this.notifyCenter();}}
  else {this.viewCenter.longitude=damp(this.viewCenter.longitude,this.targetCenter.longitude,dt);this.viewCenter.latitude=damp(this.viewCenter.latitude,this.targetCenter.latitude,dt);}
  if(this.destinationFrame){const elevation=this.terrain.height(this.destinationFrame);this.targetAltitude=Math.max(this.flightBaseAltitude,elevation+this.targetDistance*Math.tan(this.targetPitch*Math.PI/180));}
  this.pitch=damp(this.pitch,this.targetPitch,dt,22);this.yaw=damp(this.yaw,shortestAngle(this.yaw,this.targetYaw),dt,22);this.host?.parentElement?.style.setProperty("--north-angle",this.yaw+"rad");this.distance=damp(this.distance,this.targetDistance,dt);this.altitude=damp(this.altitude,this.targetAltitude,dt);

  const tileCenter=this.map.getCenter(),tileDelta=localMeters(this.viewCenter,{longitude:tileCenter.lng,latitude:tileCenter.lat}),zoom=tileZoom(this.distance);if((Math.hypot(tileDelta.x,tileDelta.z)>220||Math.abs(this.map.getZoom()-zoom)>.18)&&t-this.lastTileMove>700){this.lastTileMove=t;this.map.jumpTo({center:[this.viewCenter.longitude,this.viewCenter.latitude],zoom});}
  this.advanceOrigin();this.flushTiles();this.updateCurvature();this.alignWorld();
  if(this.dirty&&this.ground.geometry.userData.tileKey===this.tileKey()&&!this.map.isMoving()&&this.map.areTilesLoaded()&&t-this.lastTexture>150){this.paintTexture();this.lastTexture=t;this.dirty=false;}
  const overview=overviewAmount(this.distance),portrait=1+overview*(1/Math.min(1,this.camera.aspect)-1),cameraDistance=this.distance*portrait,cameraAltitude=this.altitude*portrait;
  this.camera.position.set(Math.sin(this.yaw)*cameraDistance,cameraAltitude,Math.cos(this.yaw)*cameraDistance);this.keepCameraAboveTerrain();const overviewPitch=THREE.MathUtils.radToDeg(Math.atan2(this.camera.position.y+this.radius*.35,cameraDistance)),pitch=THREE.MathUtils.degToRad(this.pitch+overview*(overviewPitch-18));this.camera.lookAt(this.camera.position.x-Math.sin(this.yaw)*Math.cos(pitch)*400,this.camera.position.y-Math.sin(pitch)*400,this.camera.position.z-Math.cos(this.yaw)*Math.cos(pitch)*400);if(this.eggs)positionEggs(this.eggs,this.origin,this.radius,this.terrain.height);this.sky.update(dt,this.camera,this.viewCenter,this.terrain.height,this.radius);if(this.previewDaylight){this.sky.ambient.intensity=2.2;this.sky.light.intensity=1.8;}this.placeStudyModels();this.life.update(dt,this.origin,this.viewCenter,this.terrain.height,this.radius);this.renderer.render(this.scene,this.camera);
 };
 down=(e:PointerEvent)=>{this.destinationFrame=null;this.flight=null;this.targetCenter={...this.viewCenter};this.host.focus();this.renderer.domElement.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(this.pointers.size===1){this.start={x:e.clientX,y:e.clientY};this.moved=false;this.multi=false;}else this.multi=true;};
 move=(e:PointerEvent)=>{const old=this.pointers.get(e.pointerId);if(!old)return;const before=[...this.pointers.values()];this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(Math.hypot(e.clientX-this.start.x,e.clientY-this.start.y)>6)this.moved=true;
  if(this.pointers.size>=2){this.onPan();const after=[...this.pointers.values()],a=before[0],b=before[1],c=after[0],d=after[1],oldAngle=Math.atan2(b.y-a.y,b.x-a.x),newAngle=Math.atan2(d.y-c.y,d.x-c.x);this.targetPitch=THREE.MathUtils.clamp(this.targetPitch+((c.y+d.y)-(a.y+b.y))*.09,-65,75);this.targetYaw-=Math.atan2(Math.sin(newAngle-oldAngle),Math.cos(newAngle-oldAngle));const ratio=Math.hypot(b.x-a.x,b.y-a.y)/Math.max(1,Math.hypot(d.x-c.x,d.y-c.y));const next=zoomTargets(this.targetDistance,this.targetAltitude,ratio);this.targetDistance=next.distance;this.targetAltitude=next.altitude;return;}
  if(e.buttons===2||e.shiftKey){this.onPan();this.targetYaw-=(e.clientX-old.x)*.007;this.targetPitch=THREE.MathUtils.clamp(this.targetPitch+(e.clientY-old.y)*.18,-65,75);return;}
  if(!this.moved)return;this.onPan();const scale=this.distance/Math.max(250,this.host.clientHeight)*1.6,dx=-(e.clientX-old.x)*scale,dz=-(e.clientY-old.y)*scale,c=fromMeters(dx*Math.cos(this.yaw)+dz*Math.sin(this.yaw),-dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw),this.targetCenter);this.targetCenter={longitude:THREE.MathUtils.clamp(c.longitude,126.64,127.3),latitude:THREE.MathUtils.clamp(c.latitude,37.34,37.82)};this.notifyCenter();
 };
 onAnimal?:(name:string,place:string)=>void;
 up=(e:PointerEvent)=>{if(!this.multi&&!this.moved){const rect=this.renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),this.camera);
   // Ground participates in picking: models behind the horizon cannot be tapped.
   const hit=ray.intersectObjects([this.ground,this.globe,...this.eggs.children.filter(m=>m.visible),...this.city.children,...this.models.children.filter(m=>m.visible),...this.studyModels.children.filter(m=>m.visible)],true)[0];if(hit){let animal:THREE.Object3D|null=hit.object;while(animal&&!animal.userData.kind)animal=animal.parent;if(animal?.parent===this.eggs){this.pointers.delete(e.pointerId);this.onAnimal?.(animal.userData.name,animal.userData.place);return;}const id=hit.instanceId===undefined?null:hit.object.userData.surfaceInstances?.[hit.instanceId]?.pieceId;const scenicPiece=id&&seeds.find(p=>p.id===id);if(scenicPiece){this.onSelect(scenicPiece);return;}let obj:THREE.Object3D|null=hit.object;while(obj&&!obj.userData.piece)obj=obj.parent;if(obj?.userData.piece)this.onSelect(obj.userData.piece);}}
  this.pointers.delete(e.pointerId);
 };
 cancel=(e:PointerEvent)=>{this.pointers.delete(e.pointerId);this.multi=true;};
 wheel=(e:WheelEvent)=>{this.destinationFrame=null;e.preventDefault();this.flight=null;this.onPan();const scale=Math.exp(e.deltaY*.001);const next=zoomTargets(this.targetDistance,this.targetAltitude,scale);this.targetDistance=next.distance;this.targetAltitude=next.altitude;};
 context=(e:Event)=>e.preventDefault();
 destroy(){this.dead=true;this.terrainController.abort();cancelAnimationFrame(this.frame);this.observer.disconnect();this.map.off('idle',this.commitTiles);clearTimeout(this.centerTimer);this.sky.destroy();this.life.destroy();const el=this.renderer.domElement;el.removeEventListener('pointerdown',this.down);el.removeEventListener('pointermove',this.move);el.removeEventListener('pointerup',this.up);el.removeEventListener('pointercancel',this.cancel);el.removeEventListener('wheel',this.wheel);el.removeEventListener('contextmenu',this.context);dispose(this.scene);this.waveInk.dispose();this.waterMask.dispose();this.texture.dispose();this.renderer.dispose();this.renderer.forceContextLoss();el.remove();}
}
