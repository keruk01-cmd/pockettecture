import {Terrain} from './terrain.ts';
import {damp,smoothstep,shortestAngle} from '../../../packages/contracts/motion';
import {WeatherSky} from './WeatherSky';
import {CityLife} from './CityLife';
import {roadGuard,inWater} from './cityRoutes';
import {zoomTargets,tileZoom,overviewAmount} from './globeZoom';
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
 world=new THREE.Group();content=new THREE.Group();sky:WeatherSky;viewCenter:Coordinate;targetCenter:Coordinate;targetPitch=32.65;pitch=32.65;targetYaw=-.42;targetDistance=430;targetAltitude=225;lastFrame=0;lastTileMove=0;pendingCommit=false;committedTileKey="";centerTimer:ReturnType<typeof setTimeout>|undefined;flight:{from:Coordinate;to:Coordinate;start:number;duration:number}|null=null;
 terrain=new Terrain();terrainController=new AbortController();
 models=new THREE.Group();city=new THREE.Group();person=new THREE.Group();ground:THREE.Mesh;globe:THREE.Mesh;
 studyModels=new THREE.Group();life:CityLife;previewReveal:Coordinate|null=null;previewDaylight=false;
 map:TileMap;origin:Coordinate;visited:Set<string>;position:Position|null=null;displayPosition:Coordinate|null=null;following=false;pieces:Piece[]=[];
 texture:THREE.CanvasTexture;surface=document.createElement('canvas');mask=document.createElement('canvas');
 yaw=-.42;distance=430;altitude=225;frame=0;observer:ResizeObserver;dirty=true;lastTexture=0;dead=false;
 pointers=new Map<number,{x:number;y:number}>();start={x:0,y:0};moved=false;multi=false;
 constructor(public host:HTMLDivElement,map:TileMap,visited:Set<string>,public coordinates:(p:Piece)=>Coordinate|null,public onSelect:(p:Piece)=>void,public onPan:()=>void,public onCenter:(c:Coordinate)=>void,public onWeather:(s:string)=>void=()=>{},public onTerrainStatus:(s:string)=>void=()=>{}){
  this.map=map;this.visited=visited;const c=map.getCenter();this.origin={longitude:c.lng,latitude:c.lat};this.viewCenter={...this.origin};this.targetCenter={...this.origin};
  this.renderer=new THREE.WebGLRenderer({antialias:true});this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.08;this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.setClearColor('#a4c8d1');host.appendChild(this.renderer.domElement);
  this.sky=new WeatherSky(this.scene,this.renderer,this.onWeather);
  this.surface.width=this.surface.height=this.mask.width=this.mask.height=1024;
  this.texture=new THREE.CanvasTexture(this.surface);this.texture.colorSpace=THREE.SRGBColorSpace;this.texture.anisotropy=4;
  const geometry=new THREE.PlaneGeometry(1,1,128,128);geometry.userData.surfaceIndices=Array.from(geometry.index!.array);this.ground=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({map:this.texture}));
  this.globe=new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS-8,128,96),new THREE.MeshStandardMaterial({color:'#354c61',roughness:1}));this.globe.position.y=-PLANET_RADIUS;
  this.world.position.y=-PLANET_RADIUS;this.content.position.y=PLANET_RADIUS;this.world.add(this.content);this.content.add(this.globe,this.ground,this.city,this.models,this.person);this.scene.add(this.world);
  this.life=new CityLife();this.content.add(this.life.group);
  box(this.person,5,8,4,0,0,0,'#ec8856');box(this.person,4,4,4,0,8,0,'#f4cc8b');this.person.visible=false;
  this.observer=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w&&h){this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}});this.observer.observe(host);
  const el=this.renderer.domElement;el.style.touchAction='none';el.addEventListener('pointerdown',this.down);el.addEventListener('pointermove',this.move);el.addEventListener('pointerup',this.up);el.addEventListener('pointercancel',this.cancel);el.addEventListener('wheel',this.wheel,{passive:false});el.addEventListener('contextmenu',this.context);
  map.on('idle',this.commitTiles);
  this.onTerrainStatus('고도 불러오는 중');void fetch('/terrain/seoul-elevation.json',{signal:this.terrainController.signal}).then(r=>{if(!r.ok)throw Error('DEM');return r.json();}).then(grid=>{if(this.dead)return;this.terrain.grid=grid;this.recenter();if(this.map.isStyleLoaded())this.cityUpdate();this.onTerrainStatus('실제 고도 적용');}).catch(e=>{if(!this.dead&&e.name!=='AbortError')this.onTerrainStatus('고도 연결 지연 · 평면 표시');});
  this.recenter();this.animate();
 }
 markDirty=()=>{this.dirty=true;};
 addStudyModel(id:string,model:THREE.Object3D,coordinate:Coordinate){if(this.studyModels.parent!==this.content)this.content.add(this.studyModels);const extent=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()),wrapper=new THREE.Group();wrapper.userData={id,coordinate,halfX:extent.x/2,halfZ:extent.z/2};wrapper.add(model);this.studyModels.add(wrapper);this.placeStudyModels();this.updateLandmarkVisibility();if(this.map?.isStyleLoaded())this.cityUpdate();}
 removeStudyModel(id:string){const model=this.studyModels.children.find(m=>m.userData.id===id);if(model){this.studyModels.remove(model);dispose(model);}}
 updateLandmarkVisibility(){for(const root of [...this.models.children,...this.studyModels.children]){const c=root.userData.coordinate||this.coordinates(root.userData.piece);if(c)setLandmarkRevealed(root,isLandmarkRevealed(c,this.visited,this.displayPosition,this.previewReveal));}}
 placeStudyModels(){for(const model of this.studyModels.children){const c=model.userData.coordinate as Coordinate;placeOnSurface(model,c,this.origin,.5+this.terrain.height(c));const delta=localMeters(c,this.viewCenter);model.visible=Math.hypot(delta.x,delta.z)<1800;}}
 showStudy(coordinate:Coordinate){this.previewReveal=coordinate;this.flight=null;this.viewCenter={...coordinate};this.targetCenter={...coordinate};this.map.jumpTo({center:[coordinate.longitude,coordinate.latitude]});this.recenter();this.placeStudyModels();this.targetDistance=210;this.targetAltitude=115;this.targetPitch=28;this.dirty=true;const person=fromMeters(40,45,coordinate);this.displayPosition=null;this.updatePosition({...person,accuracy:5,timestamp:Date.now()});}
 updatePosition(p:Position|null){this.position=p;if(!p||!inSeoul(p))this.displayPosition=null;else if(!this.displayPosition)this.displayPosition={longitude:p.longitude,latitude:p.latitude};this.dirty=true;this.placePerson();}
 setTerrainMultiplier(value:number){this.terrain.setMultiplier(value);this.recenter();if(this.map.isStyleLoaded())this.cityUpdate();}
 resetNorth(){this.targetYaw=0;}
 setFollowing(value:boolean){this.following=value;}
 advancePosition(dt:number){if(!this.position||!this.displayPosition)return;const p=this.displayPosition,m=localMeters(this.position,p);if(Math.hypot(m.x,m.z)>.02){p.longitude=damp(p.longitude,this.position.longitude,dt,3);p.latitude=damp(p.latitude,this.position.latitude,dt,3);this.dirty=true;}else{p.longitude=this.position.longitude;p.latitude=this.position.latitude;}if(this.following&&!this.flight)this.targetCenter={...p};this.placePerson();}
 placePerson(){const p=this.displayPosition;if(!p){this.person.visible=false;return;}const fromView=localMeters(p,this.viewCenter),fromOrigin=localMeters(p,this.origin);
  // The decorative sphere is not the Earth: never wrap a distant GPS fix around it.
  this.person.visible=Math.hypot(fromView.x,fromView.z)<1200&&Math.hypot(fromOrigin.x,fromOrigin.z)<1500;
  if(this.person.visible)placeOnSurface(this.person,p,this.origin,.8+this.terrain.height(p));
 }
 tileKey(){const c=this.map.getCenter();return [c.lng,c.lat,this.map.getZoom?.()??0].join(':');}
 commitTiles=()=>{this.pendingCommit=true;};
 flushTiles(){
  if(!this.pendingCommit||this.map.isMoving()||!this.map.areTilesLoaded())return;
  this.pendingCommit=false;const key=this.tileKey();if(key===this.committedTileKey&&!this.dirty)return;
  if(key!==this.committedTileKey){this.recenter();this.cityUpdate();this.life.refresh(this.map,this.viewCenter);this.committedTileKey=key;}
  this.paintTexture();this.dirty=false;
 }
 alignWorld(){const delta=localMeters(this.viewCenter,this.origin),normal=surfacePoint(delta.x,delta.z).add(new THREE.Vector3(0,PLANET_RADIUS,0)).normalize();this.world.quaternion.setFromUnitVectors(normal,new THREE.Vector3(0,1,0));}
 recenter(){const c=this.map.getCenter();this.origin={longitude:c.lng,latitude:c.lat};const geometry=this.ground.geometry,pos=geometry.getAttribute('position'),uv=geometry.getAttribute('uv'),normals=geometry.getAttribute('normal');
  geometry.userData.tileKey=this.tileKey();const nw=this.map.unproject([0,0]),se=this.map.unproject([1024,1024]),valid:boolean[]=[];
  for(let i=0;i<pos.count;i++){const m=localMeters({longitude:nw.lng+(se.lng-nw.lng)*uv.getX(i),latitude:se.lat+(nw.lat-se.lat)*uv.getY(i)},this.origin),p=surfacePoint(m.x,m.z,this.terrain.height(fromMeters(m.x,m.z,this.origin)));valid[i]=Math.hypot(m.x,m.z)<PLANET_RADIUS*Math.PI*.85;pos.setXYZ(i,p.x,p.y,p.z);normals.setXYZ(i,p.x/PLANET_RADIUS,(p.y+PLANET_RADIUS)/PLANET_RADIUS,p.z/PLANET_RADIUS);}
  // Wide tile coverage must never wrap the same map around the sphere twice.
  const original=geometry.userData.surfaceIndices as number[],indices:number[]=[];for(let i=0;i<original.length;i+=3){const a=original[i],b=original[i+1],c=original[i+2];if(valid[a]&&valid[b]&&valid[c])indices.push(a,b,c);}geometry.setIndex(indices);geometry.setDrawRange(0,indices.length);
  pos.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();this.placeModels();this.placePerson();this.placeStudyModels();this.dirty=true;
 };
 flyTo(target:Coordinate,duration=1400){this.flight={from:{...this.viewCenter},to:{...target},start:performance.now(),duration};this.targetCenter={...target};}
 notifyCenter(){clearTimeout(this.centerTimer);this.centerTimer=setTimeout(()=>this.onCenter({...this.viewCenter}),200);}
 setPieces(pieces:Piece[]){this.pieces=pieces;const keep=new Set<string>();for(const p of pieces){const c=this.coordinates(p);if(!c||!inSeoul(c)||(p.id.startsWith('public-')&&!p.blocks)||!!p.modelUrl)continue;keep.add(p.id);const signature=JSON.stringify([p.kind,p.color,p.blocks]),existing=this.models.children.find(g=>g.userData.piece.id===p.id);if(existing&&existing.userData.signature===signature){existing.userData.piece=p;continue;}if(existing){this.models.remove(existing);dispose(existing);}const g=pieceModel(p);g.scale.setScalar(5);g.userData={piece:p,signature};this.models.add(g);}for(const g of [...this.models.children])if(!keep.has(g.userData.piece.id)){this.models.remove(g);dispose(g);}this.placeModels();this.updateLandmarkVisibility();}
 placeModels(){for(const g of this.models.children){const p=g.userData.piece as Piece,c=this.coordinates(p)!;placeOnSurface(g,c,this.origin,.3+this.terrain.height(c));const m=localMeters(c,this.origin);g.visible=Math.hypot(m.x,m.z)<1800;}}
 cityUpdate=()=>{if(this.dead||!this.map.isStyleLoaded())return;dispose(this.city);const seen=new Set<string>(),matrix=new THREE.Matrix4(),dummy=new THREE.Object3D(),instances=[];
  const reserved:ReservedFootprint[]=seeds.filter(p=>p.modelUrl&&p.longitude!==undefined&&p.latitude!==undefined).map(p=>{const loaded=this.studyModels.children.find(m=>m.userData.id===p.id);return {longitude:p.longitude!,latitude:p.latitude!,halfX:loaded?.userData.halfX??32.5,halfZ:loaded?.userData.halfZ??32.5};});
  for(const p of this.pieces){const c=this.coordinates(p);if(c&&!p.modelUrl)reserved.push({...c,halfX:15,halfZ:15});}
  const roads=this.map.querySourceFeatures('city',{sourceLayer:'transportation'}),water=this.map.querySourceFeatures('city',{sourceLayer:'water'});if(!roads.length)return;const blocked=roadGuard(roads,this.origin);
  for(const f of this.map.querySourceFeatures('city',{sourceLayer:'building'})){if(instances.length>=1800)break;const points:number[][]=[];const flatten=(v:unknown)=>{if(!Array.isArray(v))return;if(typeof v[0]==='number')points.push(v as number[]);else v.forEach(flatten);};if('coordinates'in f.geometry)flatten(f.geometry.coordinates);if(!points.length)continue;
   const c={longitude:points.reduce((s,p)=>s+p[0],0)/points.length,latitude:points.reduce((s,p)=>s+p[1],0)/points.length};if(!inSeoul(c)||blocked(c)||inWater(c,water)||backgroundOverlaps(c,reserved))continue;const gridOrigin={longitude:126.991,latitude:37.566},grid=localMeters(c,gridOrigin),gx=Math.round(grid.x/15)*15,gz=Math.round(grid.z/15)*15,{x,z}=localMeters(c,this.origin),key=`${gx}:${gz}`;if(seen.has(key)||Math.hypot(x,z)>1500)continue;seen.add(key);instances.push({x,z,elevation:this.terrain.height(c)});
  }
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(10,6,10),new THREE.MeshStandardMaterial({color:'#bbd1b4',transparent:true,opacity:.28,depthWrite:false,roughness:1}),instances.length);
  instances.forEach((p,i)=>{dummy.position.copy(surfacePoint(p.x,p.z,3+p.elevation));dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dummy.position.clone().add(new THREE.Vector3(0,PLANET_RADIUS,0)).normalize());dummy.updateMatrix();matrix.copy(dummy.matrix);mesh.setMatrixAt(i,matrix);});this.city.add(mesh);
 };
 paintTexture(){const ctx=this.surface.getContext('2d')!,fog=this.mask.getContext('2d')!,tile=this.map.getCanvas();if(!tile.width)return;
  ctx.clearRect(0,0,1024,1024);ctx.drawImage(tile,0,0,1024,1024);fog.globalCompositeOperation='source-over';fog.clearRect(0,0,1024,1024);fog.fillStyle='rgba(37,48,71,.55)';fog.fillRect(0,0,1024,1024);fog.globalCompositeOperation='destination-out';
  const reveal=(c:Coordinate,radius:number)=>{const p=this.map.project([c.longitude,c.latitude]),e=this.map.project([c.longitude+radius/(111320*Math.cos(c.latitude*Math.PI/180)),c.latitude]),r=Math.abs(e.x-p.x);if(p.x+r<0||p.y+r<0||p.x-r>1024||p.y-r>1024)return;const gradient=fog.createRadialGradient(p.x,p.y,r*.65,p.x,p.y,r);gradient.addColorStop(0,'rgba(0,0,0,1)');gradient.addColorStop(1,'rgba(0,0,0,0)');fog.fillStyle=gradient;fog.fillRect(p.x-r,p.y-r,2*r,2*r);};
  for(const cell of this.visited)reveal(cellCenter(cell),EXPLORE_RADIUS);
  // Current approximate position is visible immediately; it is not a collection proof.
  if(this.displayPosition)reveal(this.displayPosition,EXPLORE_RADIUS);
  if(this.previewReveal)reveal(this.previewReveal,EXPLORE_RADIUS);
  ctx.drawImage(this.mask,0,0);this.texture.needsUpdate=true;this.updateLandmarkVisibility();
 }
 keepCameraAboveTerrain(){
  const inverse=this.world.quaternion.clone().invert(),center=new THREE.Vector3(0,PLANET_RADIUS,0);
  for(let i=0;i<12;i++){
   const radial=this.camera.position.clone().add(center),radius=radial.length(),normal=radial.clone().normalize().applyQuaternion(inverse),angle=Math.acos(THREE.MathUtils.clamp(normal.y,-1,1)),horizontal=Math.hypot(normal.x,normal.z),distance=angle*PLANET_RADIUS;
   const coordinate=fromMeters(horizontal?normal.x/horizontal*distance:0,horizontal?normal.z/horizontal*distance:0,this.origin),required=PLANET_RADIUS+this.terrain.height(coordinate)+40;
   if(radius>=required)break;
   this.camera.position.y=Math.sqrt(Math.max(0,required*required-this.camera.position.x**2-this.camera.position.z**2))-PLANET_RADIUS+1;
  }
 }
 animate=()=>{if(this.dead)return;this.frame=requestAnimationFrame(this.animate);const t=performance.now(),dt=this.lastFrame?Math.min((t-this.lastFrame)/1000,.05):1/60;this.lastFrame=t;if(document.hidden)return;this.advancePosition(dt);
  if(this.flight){const f=this.flight,u=smoothstep((t-f.start)/f.duration);this.viewCenter={longitude:f.from.longitude+(f.to.longitude-f.from.longitude)*u,latitude:f.from.latitude+(f.to.latitude-f.from.latitude)*u};if(u===1){this.flight=null;this.notifyCenter();}}
  else {this.viewCenter.longitude=damp(this.viewCenter.longitude,this.targetCenter.longitude,dt);this.viewCenter.latitude=damp(this.viewCenter.latitude,this.targetCenter.latitude,dt);}
  this.pitch=damp(this.pitch,this.targetPitch,dt,22);this.yaw=damp(this.yaw,shortestAngle(this.yaw,this.targetYaw),dt,22);this.distance=damp(this.distance,this.targetDistance,dt);this.altitude=damp(this.altitude,this.targetAltitude,dt);

  const tileCenter=this.map.getCenter(),tileDelta=localMeters(this.viewCenter,{longitude:tileCenter.lng,latitude:tileCenter.lat}),zoom=tileZoom(this.distance);if((Math.hypot(tileDelta.x,tileDelta.z)>220||Math.abs(this.map.getZoom()-zoom)>.18)&&t-this.lastTileMove>700){this.lastTileMove=t;this.map.jumpTo({center:[this.viewCenter.longitude,this.viewCenter.latitude],zoom});}
  this.flushTiles();this.alignWorld();
  if(this.dirty&&this.ground.geometry.userData.tileKey===this.tileKey()&&!this.map.isMoving()&&this.map.areTilesLoaded()&&t-this.lastTexture>150){this.paintTexture();this.lastTexture=t;this.dirty=false;}
  const overview=overviewAmount(this.distance),portrait=1+overview*(1/Math.min(1,this.camera.aspect)-1),cameraDistance=this.distance*portrait,cameraAltitude=this.altitude*portrait+this.terrain.height(this.viewCenter);
  this.camera.position.set(Math.sin(this.yaw)*cameraDistance,cameraAltitude,Math.cos(this.yaw)*cameraDistance);this.keepCameraAboveTerrain();const overviewPitch=THREE.MathUtils.radToDeg(Math.atan2(this.camera.position.y+PLANET_RADIUS*.35,cameraDistance)),pitch=THREE.MathUtils.degToRad(this.pitch+overview*(overviewPitch-32.65));this.camera.lookAt(this.camera.position.x-Math.sin(this.yaw)*Math.cos(pitch)*400,this.camera.position.y-Math.sin(pitch)*400,this.camera.position.z-Math.cos(this.yaw)*Math.cos(pitch)*400);this.sky.update(dt,this.camera,this.viewCenter,this.terrain.height);if(this.previewDaylight){this.sky.ambient.intensity=2.2;this.sky.light.intensity=1.8;}this.placeStudyModels();this.life.update(dt,this.origin,this.viewCenter,this.terrain.height);this.renderer.render(this.scene,this.camera);
 };
 down=(e:PointerEvent)=>{this.flight=null;this.targetCenter={...this.viewCenter};this.host.focus();this.renderer.domElement.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(this.pointers.size===1){this.start={x:e.clientX,y:e.clientY};this.moved=false;this.multi=false;}else this.multi=true;};
 move=(e:PointerEvent)=>{const old=this.pointers.get(e.pointerId);if(!old)return;const before=[...this.pointers.values()];this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(Math.hypot(e.clientX-this.start.x,e.clientY-this.start.y)>6)this.moved=true;
  if(this.pointers.size>=2){this.onPan();const after=[...this.pointers.values()],a=before[0],b=before[1],c=after[0],d=after[1],oldAngle=Math.atan2(b.y-a.y,b.x-a.x),newAngle=Math.atan2(d.y-c.y,d.x-c.x);this.targetPitch=THREE.MathUtils.clamp(this.targetPitch+((c.y+d.y)-(a.y+b.y))*.09,-65,75);this.targetYaw-=Math.atan2(Math.sin(newAngle-oldAngle),Math.cos(newAngle-oldAngle));const ratio=Math.hypot(b.x-a.x,b.y-a.y)/Math.max(1,Math.hypot(d.x-c.x,d.y-c.y));const next=zoomTargets(this.targetDistance,this.targetAltitude,ratio);this.targetDistance=next.distance;this.targetAltitude=next.altitude;return;}
  if(e.buttons===2||e.shiftKey){this.onPan();this.targetYaw-=(e.clientX-old.x)*.007;this.targetPitch=THREE.MathUtils.clamp(this.targetPitch+(e.clientY-old.y)*.18,-65,75);return;}
  if(!this.moved)return;this.onPan();const scale=this.distance/Math.max(250,this.host.clientHeight)*1.6,dx=-(e.clientX-old.x)*scale,dz=-(e.clientY-old.y)*scale,c=fromMeters(dx*Math.cos(this.yaw)+dz*Math.sin(this.yaw),-dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw),this.targetCenter);this.targetCenter={longitude:THREE.MathUtils.clamp(c.longitude,126.64,127.3),latitude:THREE.MathUtils.clamp(c.latitude,37.34,37.82)};this.notifyCenter();
 };
 up=(e:PointerEvent)=>{if(!this.multi&&!this.moved){const rect=this.renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),this.camera);
   // Ground participates in picking: models behind the horizon cannot be tapped.
   const hit=ray.intersectObjects([this.ground,this.globe,...this.models.children.filter(m=>m.visible),...this.studyModels.children.filter(m=>m.visible)],true)[0];if(hit){let obj:THREE.Object3D|null=hit.object;while(obj&&!obj.userData.piece)obj=obj.parent;if(obj?.userData.piece)this.onSelect(obj.userData.piece);}}
  this.pointers.delete(e.pointerId);
 };
 cancel=(e:PointerEvent)=>{this.pointers.delete(e.pointerId);this.multi=true;};
 wheel=(e:WheelEvent)=>{e.preventDefault();this.flight=null;this.onPan();const scale=Math.exp(e.deltaY*.001);const next=zoomTargets(this.targetDistance,this.targetAltitude,scale);this.targetDistance=next.distance;this.targetAltitude=next.altitude;};
 context=(e:Event)=>e.preventDefault();
 destroy(){this.dead=true;this.terrainController.abort();cancelAnimationFrame(this.frame);this.observer.disconnect();this.map.off('idle',this.commitTiles);clearTimeout(this.centerTimer);this.sky.destroy();this.life.destroy();const el=this.renderer.domElement;el.removeEventListener('pointerdown',this.down);el.removeEventListener('pointermove',this.move);el.removeEventListener('pointerup',this.up);el.removeEventListener('pointercancel',this.cancel);el.removeEventListener('wheel',this.wheel);el.removeEventListener('contextmenu',this.context);dispose(this.scene);this.texture.dispose();this.renderer.dispose();this.renderer.forceContextLoss();el.remove();}
}
