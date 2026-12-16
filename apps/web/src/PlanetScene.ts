import {CityTransitions,transition,progress,phase,type Building} from './cityTransitions.ts';
import {meadow,type Season} from './grove.ts';
import {normalizeLandmark,groupLandmarks,cityGroupExitDistance,landmarkScale,makeCityGroup,releaseCityGroup,type LandmarkAnchor,type ProjectedLandmark} from './landmarkGroups.ts';
import {cityLayer,invalidateCityTile} from './cityTile.ts';
import {ExplorerAvatar} from './ExplorerAvatar.ts';
import {EdgeMotion} from './edgeMotion.ts';
import {bridgeDeckHeights} from './bridgeDecks.ts';
import {Forest} from './Forest.ts';
import {lightCity,lightKind,lightCollectible,lightDiscoveries} from './cityLight.ts';
import {wavePatternTexture,surfaceLight} from './wavePattern.ts';
import {makeEggs,positionEggs} from './mapEggs.ts';
import {scenicParts} from './scenicParts.ts';
import {DistantTerrain,geographicFog,anchorHaze} from './DistantTerrain.ts';
import {OUTSIDE_SEOUL_LAND} from './pixelateStyle.ts';
import {NaturalSurface} from './naturalSurface.ts';
import {UrbanFootprints} from './urbanFabric.ts';
import {Terrain} from './terrain.ts';
import {damp,smoothstep,shortestAngle} from '../../../packages/contracts/motion';
import {WeatherSky} from './WeatherSky';
import {CityLife} from './CityLife';
import {roadGuard,waterLookup} from './cityRoutes';
import {streetFov,zoomTargets,tileZoom,overviewAmount,curvatureRadius} from './globeZoom';
import {isLandmarkRevealed,setLandmarkRevealed,disposeLandmark} from './landmarkVisibility';
import * as THREE from 'three';
import type {Map as TileMap,MapSourceDataEvent} from 'maplibre-gl';
import {seeds,type Piece} from '../../../packages/contracts/demo';
import {backgroundOverlaps,urbanClearance,type ReservedFootprint} from './buildingClearance.ts';
import type {Position} from '../../../packages/contracts/spatial';
import {cellCenter,EXPLORE_RADIUS} from '../../../packages/contracts/exploration';
import {inSeoul,limitSeoulPan,nearestSeoulPoint} from '../../../packages/contracts/seoul';
import {pieceModel} from './models';
import {PLANET_RADIUS,localMeters,fromMeters,surfacePoint,placeOnSurface,type Coordinate} from './planetGeometry';

const dispose=disposeLandmark;
export class PlanetScene {
 renderer:THREE.WebGLRenderer;scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(48,1,5,30000);
 world=new THREE.Group();content=new THREE.Group();sky:WeatherSky;viewCenter:Coordinate;targetCenter:Coordinate;targetPitch=18;pitch=18;targetYaw=-.42;targetDistance=860;targetAltitude=450;lastFrame=0;lastTileMove=0;pendingCommit=false;committedTileKey="";centerTimer:ReturnType<typeof setTimeout>|undefined;flight:{from:Coordinate;to:Coordinate;start:number;duration:number}|null=null;
 private lanterns=Array.from({length:2},()=>new THREE.PointLight('#ffb258',0,78));
 private avatarView={value:new THREE.Vector3()};
 private avatarLamp=new THREE.PointLight('#ffdfaa',0,54);
 private blockTransitions=new CityTransitions();
 avatarFrame=false;
 private lastHeading?:number;
 lastShadow=0;shadowRadius=0;shadowCenter:Coordinate|null=null;shadowDirty=true;
 radius=PLANET_RADIUS;originDirty=false;
 private roadSource:ReturnType<typeof cityLayer>|null=null;private blockedRoad:ReturnType<typeof roadGuard>|null=null;
 footprints=new UrbanFootprints();forest=new Forest();terrain=new Terrain();terrainController=new AbortController();
 avatar=new ExplorerAvatar();edge=new EdgeMotion();
 eggs=makeEggs();distantTerrain:DistantTerrain;models=new THREE.Group();city=new THREE.Group();person=new THREE.Group();ground:THREE.Mesh;globe:THREE.Mesh;
 pieceSites:LandmarkAnchor[]=[];landmarkSites:LandmarkAnchor[]=[];landmarkBounds=new Map<string,{height:number;span:number}>();groupedLandmarks=new Set<string>();cityGroups=new Map<string,THREE.Group>();nextGroupUpdate=0;
 openingCities=new Map<string,{marker:THREE.Group;queued:number;started?:number}>();
 refreshLandmarkQueue?:()=>void;
 onLandmarkGroup?:(members:LandmarkAnchor[])=>void;
 studyModels=new THREE.Group();life:CityLife;previewReveal:Coordinate|null=null;previewDaylight=false;
 map:TileMap;origin:Coordinate;visited:Set<string>;position:Position|null=null;displayPosition:Coordinate|null=null;following=false;pieces:Piece[]=[];
 riverView={value:new THREE.Vector2(0,1)};
 seasonFloor={value:0};meadowTint={value:new THREE.Vector3()};leafTint={value:new THREE.Color()};
 setSeason(season:Season){
  const [r,g,b,leaf]=meadow[season];
  this.seasonFloor.value=season==='autumn'?1:season==='winter'?2:0;
  this.meadowTint.value.set(r,g,b);this.leafTint.value.setHex(leaf);
  this.sky.season=season;this.sky.lastAstronomy=0;this.forest.season=season;this.shadowDirty=true;
 }
 naturalSurface=new NaturalSurface();waterMask=new THREE.CanvasTexture(this.naturalSurface.mask);waveInk=wavePatternTexture();waveTransform=new THREE.Vector3(0,0,1);
 texture:THREE.CanvasTexture;surface=document.createElement('canvas');mask=document.createElement('canvas');
 yaw=-.42;distance=860;altitude=450;frame=0;observer:ResizeObserver;dirty=true;lastTexture=0;dead=false;
 pointers=new Map<number,{x:number;y:number}>();start={x:0,y:0};moved=false;multi=false;
 constructor(public host:HTMLDivElement,map:TileMap,visited:Set<string>,public coordinates:(p:Piece)=>Coordinate|null,public onSelect:(p:Piece)=>void,public onPan:()=>void,public onCenter:(c:Coordinate)=>void,public onWeather:(s:string)=>void=()=>{},public onTerrainStatus:(s:string)=>void=()=>{}){
  this.map=map;this.visited=visited;const c=map.getCenter();this.origin={longitude:c.lng,latitude:c.lat};this.viewCenter={...this.origin};this.targetCenter={...this.origin};
  this.renderer=new THREE.WebGLRenderer({antialias:true});this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.08;this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.setClearColor('#a4c8d1');host.appendChild(this.renderer.domElement);
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.type=THREE.PCFShadowMap;this.sky=new WeatherSky(this.scene,this.renderer,this.onWeather);this.setSeason(this.forest.season);
  lightDiscoveries(this.eggs,this.sky.lightCycle);
  this.distantTerrain=new DistantTerrain(this.sky.orbit,this.sky.lightCycle,this.sky.noise);
  this.surface.width=this.surface.height=this.mask.width=this.mask.height=1024;
  this.texture=new THREE.CanvasTexture(this.surface);this.texture.colorSpace=THREE.SRGBColorSpace;this.texture.anisotropy=4;
  const geometry=new THREE.PlaneGeometry(1,1,128,128);geometry.userData.surfaceIndices=Array.from(geometry.index!.array);this.ground=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({map:this.texture}));this.ground.receiveShadow=true;geographicFog(this.ground.material as THREE.MeshLambertMaterial,this.sky.snowCover,true,this.sky.orbit,this.sky.lightCycle,this.sky.noise);
  const land=this.ground.material as THREE.MeshLambertMaterial,applyFog=land.onBeforeCompile.bind(land);
  this.waveInk.wrapS=this.waveInk.wrapT=THREE.RepeatWrapping;this.waveInk.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());
  land.onBeforeCompile=(shader,renderer)=>{applyFog(shader,renderer);Object.assign(shader.uniforms,{waterSky:this.sky.waterSky,waterHaze:this.sky.waterHaze,overcast:this.sky.overcast,riverView:this.riverView,seasonFloor:this.seasonFloor,meadowTint:this.meadowTint,leafTint:this.leafTint,daylight:this.sky.lightCycle,waterTime:this.sky.waterTime,waterMask:{value:this.waterMask},waveInk:{value:this.waveInk},waveTransform:{value:this.waveTransform}});
   shader.fragmentShader='uniform vec3 waterSky,waterHaze;uniform vec2 riverView;uniform float overcast;uniform float seasonFloor;uniform vec3 meadowTint,leafTint;uniform float daylight;uniform float waterTime;uniform sampler2D waterMask;uniform sampler2D waveInk;uniform vec3 waveTransform;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 waveUV=(vec2(vMapUv.x,1.-vMapUv.y)*1024.-waveTransform.xy)/waveTransform.z;
    vec4 surfaceMask=texture2D(waterMask,vMapUv);
    float water=surfaceMask.b*surfaceMask.a;
    float road=surfaceMask.r*surfaceMask.a;
    // Quantize ground details in projected metres, independent of the camera.
    vec2 cell=floor(waveUV*28.);
    float grain=fract(52.982*fract(dot(cell,vec2(.06711,.00584))));
    float detail=1.-smoothstep(.24,1.,length(fwidth(waveUV*28.)));
    // Two scales of planted ground, with sparse gold flecks on the green surface.
    vec2 patchCell=floor(waveUV*6.);
    float meadow=fract(52.982*fract(dot(patchCell,vec2(.06711,.00584))));
    float vegetation=(1.-smoothstep(.38,.47,diffuseColor.r))*(1.-smoothstep(.0,.22,road+water))*smoothstep(.015,.08,diffuseColor.g-diffuseColor.r);
    diffuseColor.rgb*=mix(vec3(1.),meadowTint,vegetation);
    float grass=detail*vegetation;
    diffuseColor.rgb*=1.+((grain-.5)*.12+(meadow-.5)*.10)*grass;
    float tuft=step(.83,grain)*step(.58,meadow);
    vec2 blade=abs(fract(waveUV*28.)-.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.68,leafTint,step(.92,grain)),
      grass*tuft*step(blade.x,.24)*step(blade.y,.14)*.73);
    if(seasonFloor>1.5){
      float grey=dot(diffuseColor.rgb,vec3(.24,.6,.16));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grey)*vec3(1.04,1.02,1.06),vegetation*.78);
    }else if(seasonFloor>.5){
      // Fallen leaves collect in windrows on grass, leaving paving and water clear.
      vec2 leafCell=waveUV*56.;
      float seed=fract(52.982*fract(dot(floor(leafCell),vec2(.06711,.00584))));
      vec2 edge=abs(fract(leafCell)-.5);
      float litter=step(.54,meadow)*step(.76,seed)*step(edge.x,.34)*step(edge.y,.24);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(leafTint,vec3(.95,.62,.08),step(.88,seed)),litter*grass*.91);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.83,.63),smoothstep(.15,.65,road)*.68);
    `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',surfaceLight+'\n#include <opaque_fragment>');
  };land.customProgramCacheKey=()=> 'seoul-river-light-v4';

  this.globe=new THREE.Mesh(new THREE.SphereGeometry(this.radius-8,128,96),new THREE.MeshStandardMaterial({color:OUTSIDE_SEOUL_LAND,roughness:1,fog:false}));this.globe.position.y=-this.radius;
  this.world.position.y=-this.radius;this.content.position.y=this.radius;this.world.add(this.content);this.content.add(...this.lanterns,this.avatarLamp,this.forest,this.eggs,this.distantTerrain,this.globe,this.ground,this.city,this.models,this.person);this.scene.add(this.world);
  this.life=new CityLife();this.content.add(this.life.group);
  this.person.add(this.avatar);this.person.visible=false;
  this.observer=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w&&h){this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}});this.observer.observe(host);
  const el=this.renderer.domElement;el.style.touchAction='none';el.addEventListener('pointerdown',this.down);el.addEventListener('pointermove',this.move);el.addEventListener('pointerup',this.up);el.addEventListener('pointercancel',this.cancel);el.addEventListener('wheel',this.wheel,{passive:false});el.addEventListener('contextmenu',this.context);
  map.on('sourcedata',this.sourceChanged);map.on('idle',this.commitTiles);
  this.onTerrainStatus('고도 불러오는 중');void fetch('/terrain/seoul-elevation.json',{signal:this.terrainController.signal}).then(r=>{if(!r.ok)throw Error('DEM');return r.json();}).then(grid=>{if(this.dead)return;this.terrain.grid=grid;this.recenter();if(this.map.isStyleLoaded())this.cityUpdate();this.onTerrainStatus('실제 고도 적용');}).catch(e=>{if(!this.dead&&e.name!=='AbortError')this.onTerrainStatus('고도 연결 지연 · 평면 표시');});
  this.recenter();this.animate();
 }
 markDirty=()=>{this.dirty=true;};
 addStudyModel(id:string,model:THREE.Object3D,coordinate:Coordinate){this.shadowDirty=true;if(this.studyModels.parent!==this.content)this.content.add(this.studyModels);const extent=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()),wrapper=new THREE.Group();wrapper.userData={id,coordinate,motion:transition(id,performance.now(),true),halfX:extent.x/2,halfZ:extent.z/2};this.landmarkBounds?.set(id,{height:extent.y,span:Math.max(extent.x,extent.z)});model.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=o.receiveShadow=true;});if(this.sky)lightCollectible(model,this.sky.lightCycle,this.avatarView);wrapper.add(model);this.studyModels.add(wrapper);this.placeStudyModels();this.updateLandmarkVisibility();if(this.map?.isStyleLoaded()&&(extent.x>65.001||extent.z>65.001))this.cityUpdate();}
 keepStudyModel(id:string,show:boolean){
  const model=this.studyModels.children.find(m=>m.userData.id===id);
  if(!model)return false;
  const now=performance.now();
  const motion=transition(id,now,show,model.userData.motion);
  model.userData.motion=motion;
  return show||(!this.sky.reduced&&progress(motion,now)>0);
 }
 private displayScale(model:THREE.Object3D,d:number,range:number,id:string){
  const motion=model.userData.motion;
  const amount=this.sky?.reduced||!motion?1:progress(motion,performance.now());
  const edge=range?1-THREE.MathUtils.smoothstep(d,range*.84,range):0;
  const size=amount*edge;
  const grouped=this.groupedLandmarks?.has(id)??false;
  if(grouped!==!!model.userData.grouped){
   model.userData.grouped=grouped;
   model.userData.groupMotion=transition(id,performance.now(),!grouped,model.userData.groupMotion);
  }
  const groupMotion=model.userData.groupMotion;
  const visible=groupMotion&&!this.sky?.reduced?progress(groupMotion,performance.now()):grouped?0:1;
  model.visible=size*visible>.001;
  model.scale.setScalar(landmarkScale(this.distance??860)*size*visible);
 }
 removeStudyModel(id:string){const model=this.studyModels.children.find(m=>m.userData.id===id);if(model){this.shadowDirty=true;this.studyModels.remove(model);dispose(model);}}
 updateLandmarkVisibility(){for(const root of [...this.models.children,...this.studyModels.children]){const c=root.userData.coordinate||this.coordinates(root.userData.piece);if(c)setLandmarkRevealed(root,isLandmarkRevealed(c,this.visited,this.displayPosition,this.previewReveal));}}
 placeStudyModels(){for(const model of this.studyModels.children){const c=model.userData.coordinate as Coordinate;placeOnSurface(model,c,this.origin,.5+this.terrain.height(c),this.radius);const delta=localMeters(c,this.viewCenter);const range=model.userData.id==='PT-122'?(this.terrain.grid?850:0):3600;this.displayScale(model,Math.hypot(delta.x,delta.z),range,model.userData.id);}}
 showStudy(coordinate:Coordinate){this.avatarFrame=false;this.onViewMove?.();this.easingCenter=null;coordinate=nearestSeoulPoint(coordinate);this.previewReveal=coordinate;this.flight=null;this.viewCenter={...coordinate};this.targetCenter={...coordinate};this.map.jumpTo({center:[coordinate.longitude,coordinate.latitude]});this.recenter();this.placeStudyModels();this.targetDistance=210;this.targetAltitude=115;this.targetPitch=28;this.dirty=true;}
 updatePosition(p:Position|null){this.position=p;if(!p||!inSeoul(p))this.displayPosition=null;else if(!this.displayPosition)this.displayPosition={longitude:p.longitude,latitude:p.latitude};this.dirty=true;this.placePerson();}
 setTerrainMultiplier(value:number){this.terrain.setMultiplier(value);this.recenter();if(this.map.isStyleLoaded())this.cityUpdate();}
 resetNorth(){if(this.targetYaw!==0)this.onViewMove?.();this.targetYaw=0;}
 setFollowing(value:boolean){this.following=value;}
 advancePosition(dt:number){if(!this.position||!this.displayPosition)return;const p=this.displayPosition,before={...p},m=localMeters(this.position,p);if(Math.hypot(m.x,m.z)>.02){p.longitude=damp(p.longitude,this.position.longitude,dt,3);p.latitude=damp(p.latitude,this.position.latitude,dt,3);this.dirty=true;}else{p.longitude=this.position.longitude;p.latitude=this.position.latitude;}const step=localMeters(p,before);this.avatar?.walk(step.x,step.z,dt);if(this.following&&!this.flight){if(Math.hypot(step.x,step.z)>.02)this.onViewMove?.();this.targetCenter=nearestSeoulPoint({...p});}this.placePerson();}
 startCamera(){
  // The initial framing is independent of location permission.
  this.avatarFrame=true;
  this.targetDistance=this.distance=205;
  this.targetPitch=this.pitch=10;
  this.targetAltitude=this.altitude=this.terrain.height(this.viewCenter)+62;
  this.targetYaw=this.yaw=this.sky.bearing();
  this.avatar.rotation.y=this.yaw;
  this.placePerson();
 }
 focusAvatar(p:Coordinate){
  this.targetDistance=205;this.targetPitch=10;
  this.targetAltitude=this.terrain.height(p)+62;
  this.flyTo(p,this.sky.reduced||!this.hasFocusedGPS?1:650);
  this.hasFocusedGPS=true;
  this.destinationFrame=null;
  this.avatarFrame=true;
 }
 private hasFocusedGPS=false;
 faceSky(){
  this.onViewMove?.();
  this.avatarFrame=false;this.destinationFrame=null;
  this.targetDistance=250;
  this.targetAltitude=this.terrain.height(this.targetCenter)+69;
  this.targetPitch=7;
  this.targetYaw=this.sky.bearing();
 }
 placePerson(){const p=this.displayPosition;if(!p){this.person.visible=false;return;}const fromView=localMeters(p,this.viewCenter),fromOrigin=localMeters(p,this.origin);
  // The decorative sphere is not the Earth: never wrap a distant GPS fix around it.
  this.person.visible=Math.hypot(fromView.x,fromView.z)<1200&&Math.hypot(fromOrigin.x,fromOrigin.z)<1500;
  if(this.person.visible)placeOnSurface(this.person,p,this.origin,.8+(this.groundHeight?.(p)??this.terrain.height(p)),this.radius);
 }
 tileRevision=0;
 sourceChanged=(e:MapSourceDataEvent)=>{if(e.sourceId==="city"&&(e.tile||e.sourceDataType==="content")){invalidateCityTile(this.map);this.tileRevision++;this.pendingCommit=true;}};
 projectionKey(){const c=this.map.getCenter();return [c.lng,c.lat,this.map.getZoom?.()??0].join(':');}
 tileKey(){return this.projectionKey()+':'+(this.tileRevision??0);}
 commitTiles=()=>{this.pendingCommit=true;};
 flushTiles(){
  if(!this.pendingCommit||this.map.isMoving()||this.map.isStyleLoaded?.()===false||!this.map.areTilesLoaded())return;
  this.pendingCommit=false;const key=this.tileKey();if(key===this.committedTileKey&&!this.dirty)return;
  if(key!==this.committedTileKey){
   if(this.ground?.geometry.userData.projectionKey!==this.projectionKey())this.recenter();
   else this.ground.geometry.userData.tileKey=key;
   this.cityUpdate();this.life.refresh(this.map,this.viewCenter);this.committedTileKey=key;}
  this.paintTexture();this.dirty=false;
 }
 alignWorld(){const delta=localMeters(this.viewCenter,this.origin),normal=surfacePoint(delta.x,delta.z,0,this.radius).add(new THREE.Vector3(0,this.radius,0)).normalize();this.world.quaternion.setFromUnitVectors(normal,new THREE.Vector3(0,1,0));}
 recenter(){this.origin={...this.viewCenter};const geometry=this.ground.geometry,uv=geometry.getAttribute('uv');
  geometry.userData.projectionKey=this.projectionKey();geometry.userData.tileKey=this.tileKey();
  geometry.userData.surfacePoints=Array.from({length:uv.count},(_,i)=>{const p=this.map.unproject([uv.getX(i)*1024,(1-uv.getY(i))*1024]),coordinate={longitude:p.lng,latitude:p.lat};return {...localMeters(coordinate,this.origin),height:this.terrain.height(coordinate),outside:inSeoul(coordinate)?0:1};});
  // Give display plinths a level patch on gentle slopes. Work on the nearby
  // rendered mesh only, leaving DEM samples, mountains and bridges intact.
  const points=geometry.userData.surfacePoints,n=Math.round(Math.sqrt(points.length));
  const dx=(points[n-1].x-points[0].x)/(n-1),dz=(points[n*(n-1)].z-points[0].z)/(n-1);
  if(dx>0&&dz>0&&dx<40&&dz<40)for(const site of seeds){
   if(!site.modelUrl||site.longitude==null||site.latitude==null||site.id==='PT-122')continue;
   const c={longitude:site.longitude,latitude:site.latitude},m=localMeters(c,this.origin);
   if(Math.hypot(m.x,m.z)>750)continue;
   const h=this.terrain.height(c),u=(m.x-points[0].x)/dx,v=(m.z-points[0].z)/dz;
   for(let j=Math.max(0,Math.ceil(v-85/dz));j<=Math.min(n-1,v+85/dz);j++)
   for(let i=Math.max(0,Math.ceil(u-85/dx));i<=Math.min(n-1,u+85/dx);i++){
    const p=points[j*n+i],d=Math.max(Math.abs(p.x-m.x),Math.abs(p.z-m.z));
    const weight=(1-THREE.MathUtils.smoothstep(d,51,85))*(1-THREE.MathUtils.smoothstep(Math.abs(p.height-h),6,15));
    p.height+=(h-p.height)*weight;
   }
  }
  anchorHaze(geometry,points,this.origin);
  geometry.setAttribute('terrainMeters',new THREE.Float32BufferAttribute(geometry.userData.surfacePoints.map((p:{height:number})=>p.height/this.terrain.multiplier),1));
  geometry.setAttribute('outsideSeoul',new THREE.Float32BufferAttribute(geometry.userData.surfacePoints.map((p:{outside:number})=>p.outside),1));
  this.distantTerrain?.refresh(this.terrain,this.origin,geometry.userData.surfacePoints,this.radius);this.projectGround();this.placeModels();this.placePerson();this.placeStudyModels();this.dirty=true;
 }
 groundHeight=(c:Coordinate)=>{
  const pts=this.ground?.geometry.userData.surfacePoints;if(!pts?.length)return this.terrain.height(c);
  const n=Math.round(Math.sqrt(pts.length)),first=pts[0],m=localMeters(c,this.origin);
  const u=(m.x-first.x)/(pts[n-1].x-first.x)*(n-1),v=(m.z-first.z)/(pts[(n-1)*n].z-first.z)*(n-1);
  if(u<0||v<0||u>=n-1||v>=n-1)return this.terrain.height(c);
  const i=Math.floor(v)*n+Math.floor(u),a=u%1,b=v%1;
  return a+b<=1?pts[i].height*(1-a-b)+pts[i+1].height*a+pts[i+n].height*b:pts[i+n+1].height*(a+b-1)+pts[i+1].height*(1-b)+pts[i+n].height*(1-a);
 };
 projectGround(){const geometry=this.ground.geometry,pos=geometry.getAttribute('position'),valid:boolean[]=[],distances=new Float32Array(pos.count);
  const points=geometry.userData.surfacePoints as {x:number;z:number;height:number}[];
  points.forEach((m,i)=>{distances[i]=Math.hypot(m.x,m.z);const p=surfacePoint(m.x,m.z,m.height,this.radius);valid[i]=Math.hypot(m.x,m.z)<this.radius*Math.PI*.85;pos.setXYZ(i,p.x,p.y,p.z);});
  // Clip the patch before it can wrap around the globe.
  const original=geometry.userData.surfaceIndices as number[],indices:number[]=[];for(let i=0;i<original.length;i+=3){const a=original[i],b=original[i+1],c=original[i+2];if(valid[a]&&valid[b]&&valid[c])indices.push(a,b,c);}geometry.setIndex(indices);geometry.setDrawRange(0,indices.length);
  geometry.setAttribute('geographicDistance',new THREE.BufferAttribute(distances,1));pos.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
 }
 private easingCenter:Coordinate|null=null;
 flightBaseAltitude=450; destinationFrame:Coordinate|null=null;
 flyTo(target:Coordinate,duration=1400){this.avatarFrame=false;this.onViewMove?.();this.edge?.release();this.easingCenter=null;target=nearestSeoulPoint(target);if(!this.destinationFrame)this.flightBaseAltitude=this.targetAltitude;this.destinationFrame=target;this.flight={from:{...this.viewCenter},to:{...target},start:performance.now(),duration};this.targetCenter={...target};}
 notifyCenter(){clearTimeout(this.centerTimer);this.centerTimer=setTimeout(()=>this.onCenter({...this.viewCenter}),200);}
 setPieces(pieces:Piece[]){
  this.pieces=pieces;
  const keep=new Set<string>();
  this.pieceSites=[];
  for(const p of pieces){
   const c=this.coordinates(p);
   if(!c||!inSeoul(c)||p.modelUrl||(p.id.startsWith('public-')&&!p.blocks)||p.blocks?.length===0)continue;
   keep.add(p.id);this.pieceSites.push({id:p.id,name:p.name,...c});
   const signature=JSON.stringify([p.kind,p.color,p.blocks]);
   const existing=this.models.children.find(g=>g.userData.piece.id===p.id);
   if(existing&&existing.userData.signature===signature){existing.userData.piece=p;continue;}
   if(existing){this.models.remove(existing);dispose(existing);}
   const mesh=pieceModel(p),wrapper=new THREE.Group();
   const smallOriginal=p.id==='awning'||p.id==='brick'||p.id==='tower';
   this.landmarkBounds.set(p.id,normalizeLandmark(mesh,smallOriginal?20:undefined));
   wrapper.userData={piece:p,signature,motion:transition(p.id,performance.now(),true)};lightCollectible(mesh,this.sky.lightCycle,this.avatarView);wrapper.add(mesh);this.models.add(wrapper);
  }
  for(const g of [...this.models.children]){
   if(keep.has(g.userData.piece.id))continue;
   this.landmarkBounds.delete(g.userData.piece.id);this.models.remove(g);dispose(g);
  }
  this.nextGroupUpdate=0;this.placeModels();this.updateLandmarkVisibility();
 }
 placeModels(){for(const g of this.models.children){const p=g.userData.piece as Piece,c=this.coordinates(p)!;placeOnSurface(g,c,this.origin,.3+this.terrain.height(c),this.radius);const m=localMeters(c,this.viewCenter);this.displayScale(g,Math.hypot(m.x,m.z),3600,p.id);}}
 cityUpdate=()=>{if(this.dead||!this.map.isStyleLoaded())return;this.shadowDirty=true;for(const m of this.city.children)if(m instanceof THREE.InstancedMesh)m.dispose();dispose(this.city);const seen=new Set<string>(),dummy=new THREE.Object3D(),instances:Array<{x:number;z:number;elevation:number;width:number;depth:number;height:number;angle:number;tilt?:number;color:string}>=[];
  const reserved:ReservedFootprint[]=seeds.filter(p=>p.modelUrl&&p.longitude!==undefined&&p.latitude!==undefined).map(p=>{const loaded=this.studyModels.children.find(m=>m.userData.id===p.id);return {longitude:p.longitude!,latitude:p.latitude!,halfX:loaded?.userData.halfX??32.5,halfZ:loaded?.userData.halfZ??32.5};});
  for(const p of this.pieces){const c=this.coordinates(p);if(c&&!p.modelUrl)reserved.push({...c,halfX:15,halfZ:15});}
  const nearbyReserved=reserved.filter(site=>{
   const d=localMeters(site,this.origin);
   return Math.abs(d.x)<3500+site.halfX&&Math.abs(d.z)<3500+site.halfZ;
  });
  const roads=cityLayer(this.map,'transportation'),water=cityLayer(this.map,'water');if(roads!==this.roadSource||!this.blockedRoad){this.roadSource=roads;this.blockedRoad=roadGuard(roads,this.origin);}
  const blocked=this.blockedRoad,wet=waterLookup(water);
  this.forest.refresh(this.map,this.terrain,this.origin,nearbyReserved,roads,this.tileRevision,this.groundHeight);
  const candidates=this.footprints.read(cityLayer(this.map,'building')).sort((a,b)=>{const u=localMeters(a,this.viewCenter),v=localMeters(b,this.viewCenter);return Math.hypot(u.x,u.z)-Math.hypot(v.x,v.z)||a.key.localeCompare(b.key);});
  const reserveBlock=urbanClearance(),buildings:Building[]=[];
  for(const building of candidates){if(buildings.length>=5000)break;const c=building,{x,z}=localMeters(c,this.origin),halfDiagonal=Math.hypot(c.width,c.depth)/2;
   if(seen.has(c.key)||Math.hypot(x,z)>3000||!inSeoul(c)||blocked(c,halfDiagonal)||backgroundOverlaps(c,nearbyReserved,halfDiagonal))continue;
   const samples=[c,...[-1,1].flatMap(u=>[-1,1].map(v=>fromMeters(u*c.width/2*Math.cos(c.angle)+v*c.depth/2*Math.sin(c.angle),-u*c.width/2*Math.sin(c.angle)+v*c.depth/2*Math.cos(c.angle),c)))];
   if(samples.some(wet)||!reserveBlock(x,z,c.width,c.depth,c.angle))continue;seen.add(c.key);
   const nearCollectible=nearbyReserved.some(site=>Math.hypot(...Object.values(localMeters(c,site)))<100);
   const height=Math.min(nearCollectible?6.5:20,Math.max(4.2,(c.height-c.minHeight)*.93));buildings.push({key:c.key,site:c,x,z,elevation:this.groundHeight(c)+height/2,width:c.width,depth:c.depth,height,angle:c.angle,color:c.color});
  }
  const points=this.ground.geometry.userData.surfacePoints;
  this.life.deckHeights=bridgeDeckHeights(this.origin,this.terrain.height);
  this.naturalSurface.bridgeLights=[];
  for(const p of scenicParts(this.origin,this.terrain.height,this.life.deckHeights)){
   if(p.pieceId==='PT-122'){
    if(!this.terrain.grid||!points||Math.hypot(p.x,p.z)>900)continue;
    const n=Math.round(Math.sqrt(points.length)),first=points[0],u=(p.x-first.x)/(points[n-1].x-first.x)*(n-1),v=(p.z-first.z)/(points[(n-1)*n].z-first.z)*(n-1);
    if(u<1||v<1||u>=n-2||v>=n-2)continue;
    const i=Math.floor(v)*n+Math.floor(u),f=u%1,g=v%1,h=f+g<=1?points[i].height*(1-f-g)+points[i+1].height*f+points[i+n].height*g:points[i+n+1].height*(f+g-1)+points[i+1].height*(1-g)+points[i+n].height*(1-f);
    p.elevation+=h-this.terrain.height(fromMeters(p.x,p.z,this.origin))-.8;
   }
   if(lightKind(p)===2){
    const at=fromMeters(p.x,p.z,this.origin);
    this.naturalSurface.bridgeLights.push([at.longitude,at.latitude]);
   }
   instances.push(p);
  }
  this.blockTransitions.update(instances,buildings,this.origin,performance.now(),this.sky.reduced);
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({roughness:1}),instances.length);
  lightCity(mesh,instances,this.sky.lightCycle,this.avatarView);
  instances.forEach((p,i)=>{dummy.position.copy(surfacePoint(p.x,p.z,p.elevation,this.radius));dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dummy.position.clone().add(new THREE.Vector3(0,this.radius,0)).normalize());dummy.rotateY(p.angle);if(p.tilt)dummy.rotateX(p.tilt);dummy.scale.set(p.width,p.height,p.depth);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(p.color));});mesh.castShadow=mesh.receiveShadow=true;mesh.userData.surfaceInstances=instances;this.city.add(mesh);
 };
 paintTexture(){if(!this.map.isStyleLoaded())return;const ctx=this.surface.getContext('2d')!,fog=this.mask.getContext('2d')!,tile=this.map.getCanvas();if(!tile.width)return;
  ctx.clearRect(0,0,1024,1024);ctx.drawImage(tile,0,0,1024,1024);ctx.drawImage(this.naturalSurface.paint(this.map,this.terrain.grid,this.tileKey(),this.terrain.multiplier),0,0);fog.globalCompositeOperation='source-over';fog.clearRect(0,0,1024,1024);fog.fillStyle='rgba(144,162,148,.17)';fog.fillRect(0,0,1024,1024);fog.globalCompositeOperation='destination-out';
  const reveal=(c:Coordinate,radius:number)=>{const p=this.map.project([c.longitude,c.latitude]),e=this.map.project([c.longitude+radius/(111320*Math.cos(c.latitude*Math.PI/180)),c.latitude]),r=Math.abs(e.x-p.x);if(p.x+r<0||p.y+r<0||p.x-r>1024||p.y-r>1024)return;const gradient=fog.createRadialGradient(p.x,p.y,r*.65,p.x,p.y,r);gradient.addColorStop(0,'rgba(0,0,0,1)');gradient.addColorStop(1,'rgba(0,0,0,0)');fog.fillStyle=gradient;fog.fillRect(p.x-r,p.y-r,2*r,2*r);};
  for(const cell of this.visited)reveal(cellCenter(cell),EXPLORE_RADIUS);
  // Current approximate position is visible immediately; it is not a collection proof.
  if(this.displayPosition)reveal(this.displayPosition,EXPLORE_RADIUS);
  if(this.previewReveal)reveal(this.previewReveal,EXPLORE_RADIUS);
  const wave=this.naturalSurface.wave;this.waveTransform.set(wave.x,wave.y,wave.scale);this.waterMask.needsUpdate=true;ctx.drawImage(this.mask,0,0);this.texture.needsUpdate=true;this.updateLandmarkVisibility();
 }
 advanceOrigin(){
  const next=this.viewCenter,old=this.origin;const delta=localMeters(old,next);
  // alignWorld follows the camera between rebases. Limit tangent-plane drift to
  // a small fraction of the sphere radius before rebuilding the cached meshes.
  if(Math.hypot(delta.x,delta.z)<Math.min(64,Math.max(8,this.radius*.0025)))return;
  const xScale=Math.cos(next.latitude*Math.PI/180)/Math.cos(old.latitude*Math.PI/180);
  const shift=(p:{x:number;z:number})=>{p.x=p.x*xScale+delta.x;p.z+=delta.z;};
  (this.ground.geometry.userData.surfacePoints||[]).forEach(shift);
  for(const mesh of this.city?.children||[])(mesh.userData.surfaceInstances||[]).forEach(shift);
  this.distantTerrain?.rebase(old,next);this.origin={...next};this.originDirty=true;
 }
 orbitScale(){return 1+overviewAmount(this.distance??0)*1.45;}
 updateCurvature(){
  // Expand the overview footprint to include the Han River without exaggerating
  // mountain heights. Camera standoff follows the same scale, preserving framing.
  const next=curvatureRadius(this.altitude)*this.orbitScale();if(Math.abs(next-this.radius)<Math.max(.05,this.radius*.00025)&&!this.originDirty)return;this.originDirty=false;
  this.radius=next;this.world.position.y=-next;this.content.position.y=next;
  this.globe.position.y=-next;// Allow for chord sag of the distant 375 m terrain cells at orbital curvature.
  this.globe.scale.setScalar((next-8-36000/next)/(PLANET_RADIUS-8));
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
  else {const from=this.easingCenter??this.viewCenter;this.viewCenter={longitude:damp(from.longitude,this.targetCenter.longitude,dt),latitude:damp(from.latitude,this.targetCenter.latitude,dt)};}
  const candidate=this.viewCenter;this.viewCenter=nearestSeoulPoint(candidate);
  this.easingCenter=this.viewCenter===candidate?null:candidate;
  if(this.avatarFrame)this.targetAltitude=this.terrain.height(this.viewCenter)+62;
  if(this.destinationFrame){const elevation=this.terrain.height(this.destinationFrame);this.targetAltitude=Math.max(this.flightBaseAltitude,elevation+this.targetDistance*Math.tan(this.targetPitch*Math.PI/180));}
  this.pitch=damp(this.pitch,this.targetPitch,dt,22);this.yaw=damp(this.yaw,shortestAngle(this.yaw,this.targetYaw),dt,22);const heading=Math.round(this.yaw*1000);
  if(this.lastHeading!==heading){
   this.host?.parentElement?.style.setProperty("--north-angle",heading/1000+"rad");
   this.lastHeading=heading;
  }
  this.distance=damp(this.distance,this.targetDistance,dt);this.altitude=damp(this.altitude,this.targetAltitude,dt);

  const tileCenter=this.map.getCenter(),tileDelta=localMeters(this.viewCenter,{longitude:tileCenter.lng,latitude:tileCenter.lat}),zoom=tileZoom(this.distance);if((Math.hypot(tileDelta.x,tileDelta.z)>220||Math.abs(this.map.getZoom()-zoom)>.18)&&t-this.lastTileMove>700){this.lastTileMove=t;this.map.jumpTo({center:[this.viewCenter.longitude,this.viewCenter.latitude],zoom});}
  this.advanceOrigin();this.flushTiles();this.updateCurvature();this.alignWorld();
  const cityBatch=this.city?.children[0];
  if(cityBatch instanceof THREE.InstancedMesh)this.blockTransitions?.animate(cityBatch,t);
  if(this.dirty&&this.committedTileKey===this.tileKey()&&this.ground.geometry.userData.tileKey===this.tileKey()&&!this.map.isMoving()&&this.map.areTilesLoaded()&&t-this.lastTexture>150){this.paintTexture();this.lastTexture=t;this.dirty=false;}
  const overview=overviewAmount(this.distance),portrait=1+overview*(1/Math.min(1,this.camera.aspect)-1),standoff=this.distance*portrait*this.orbitScale();
  // Tilt towards the selected point in orbit so the city remains in the shot
  // even when the camera would otherwise look across the boundary.
  const cameraDistance=standoff*(1-.54*overview);
  const radialHeight=this.radius+this.altitude*portrait*this.orbitScale();
  const cameraAltitude=Math.sqrt(radialHeight**2+standoff**2-cameraDistance**2)-this.radius;
  this.edge?.update(dt,this.edgeLimit());
  const far=Math.max(30000,Math.ceil((cameraDistance+cameraAltitude+2000)*2/5000)*5000);
  const fov=streetFov(this.distance,this.camera.aspect);
  if(far!==this.camera.far||Math.abs(this.camera.fov-fov)>.001){this.camera.fov=fov;this.camera.far=far;this.camera.updateProjectionMatrix();}
  this.camera.position.set(Math.sin(this.yaw)*cameraDistance+(this.edge?.x??0),cameraAltitude,Math.cos(this.yaw)*cameraDistance+(this.edge?.z??0));this.keepCameraAboveTerrain();
  const overviewPitch=THREE.MathUtils.radToDeg(Math.atan2(this.camera.position.y+this.radius*.98,cameraDistance));
  const pitchToFeet=THREE.MathUtils.radToDeg(Math.atan2(this.camera.position.y-this.terrain.height(this.viewCenter),cameraDistance));
  const viewPitch=this.avatarFrame?Math.max(this.pitch,pitchToFeet-6.8):this.pitch;
  const pitch=THREE.MathUtils.degToRad(viewPitch+overview*(overviewPitch-18));
  this.camera.lookAt(this.camera.position.x-Math.sin(this.yaw)*Math.cos(pitch)*400,this.camera.position.y-Math.sin(pitch)*400,this.camera.position.z-Math.cos(this.yaw)*Math.cos(pitch)*400);this.forest?.project(this.origin,this.radius,this.distance,dt,this.camera,this.viewCenter);if(this.eggs)positionEggs(this.eggs,this.origin,this.radius,this.groundHeight);this.riverView?.value.set(-Math.sin(this.yaw),Math.cos(this.yaw));this.sky.update(dt,this.camera,this.viewCenter,this.terrain.height,this.radius,this.groundHeight,overviewAmount(this.targetDistance)===1||overview===1,this);if(this.forest)this.forest.snow.value=this.sky.snowCover.value;if(this.distantTerrain)this.distantTerrain.snowCover.value=this.sky.snowCover.value;if(this.previewDaylight){this.sky.ambient.intensity=2.2;this.sky.light.intensity=1.8;}this.updateLandmarkGroups(t);this.placeModels();this.placeStudyModels();this.lightLandmarks();this.animateCityOpenings(t);this.life.update(dt,this.origin,this.viewCenter,this.groundHeight??this.terrain.height,this.radius,this.sky.lightCycle?.value);this.refreshShadows(t);this.renderer.render(this.scene,this.camera);
 };
 lightLandmarks(){
  if(!this.lanterns)return;
  const night=1-THREE.MathUtils.smoothstep(this.sky.lightCycle.value,0,.64);
  const intensity=night*(1-THREE.MathUtils.smoothstep(this.distance,550,1300));
  const focus=this.avatarView.value;
  if(this.person.visible&&this.displayPosition&&this.distance<450){
   this.camera.updateMatrixWorld();
   this.person.updateWorldMatrix(true,false);
   focus.set(0,7,0).applyMatrix4(this.person.matrixWorld).applyMatrix4(this.camera.matrixWorldInverse).negate();
  }else focus.set(0,0,0);
  this.avatarLamp.intensity=this.person.visible?intensity*940:0;
  if(this.avatarLamp.intensity){
   this.avatarLamp.position.set(10*Math.sin(this.yaw),19,10*Math.cos(this.yaw))
    .applyQuaternion(this.person.quaternion).add(this.person.position);
  }
  for(const lamp of this.lanterns)lamp.intensity=0;
  if(!intensity)return;
  // Two shared pools of warm light, anchored to nearby footprints in content space.
  const nearby=this.studyModels.children.filter(m=>m.visible).map(model=>{
   const p=localMeters(model.userData.coordinate,this.viewCenter);
   return {model,d:Math.hypot(p.x,p.z)};
  }).sort((a,b)=>a.d-b.d);
  for(const [i,lamp] of this.lanterns.entries()){
   const item=nearby[i];
   if(!item)break;
   const {model,d}=item;
   lamp.position.set(-6,19,21).applyQuaternion(model.quaternion).add(model.position);
   lamp.intensity=1250*intensity*(1-THREE.MathUtils.smoothstep(d,100,360));
  }
 }
 refreshShadows(t:number){
  const shadows=this.renderer.shadowMap;if(!shadows)return;
  const old=this.shadowCenter,c=this.viewCenter;
  if(this.shadowDirty||this.radius!==this.shadowRadius||!old||Math.abs(c.latitude-old.latitude)+Math.abs(c.longitude-old.longitude)>1e-6||t-this.lastShadow>=85){
   shadows.needsUpdate=true;this.lastShadow=t;this.shadowDirty=false;this.shadowRadius=this.radius;this.shadowCenter=c;
  }
 }
 updateLandmarkGroups(now:number){
  if(!this.landmarkSites?.length&&!this.pieceSites?.length&&!this.cityGroups?.size)return;
  if(this.distance<cityGroupExitDistance){
   this.groupedLandmarks.clear();
   for(const [key,marker] of this.cityGroups)this.openCity(key,marker,now);
   return;
  }
  const scale=landmarkScale(this.distance);
  for(const marker of this.cityGroups.values()){
   const c=marker.userData.coordinate;
   placeOnSurface(marker,c,this.origin,.5+this.terrain.height(c),this.radius);marker.scale.setScalar(scale*(marker.userData.motion&&!this.sky?.reduced?progress(marker.userData.motion,now):1));
  }
  if(now<this.nextGroupUpdate)return;
  this.nextGroupUpdate=now+125;
  this.camera.updateMatrixWorld();this.content.updateWorldMatrix(true,false);
  const width=this.host.clientWidth,height=this.host.clientHeight,points:ProjectedLandmark[]=[];
  const cameraLocal=this.content.worldToLocal(this.camera.position.clone()),sphereCenter=new THREE.Vector3(0,-this.radius,0);

  for(const site of [...this.landmarkSites,...this.pieceSites]){
   const distance=localMeters(site,this.viewCenter),range=site.id==='PT-122'?(this.terrain.grid?850:0):3600;
   if(Math.hypot(distance.x,distance.z)>=range)continue;
   const d=localMeters(site,this.origin),pos=surfacePoint(d.x,d.z,.5+this.terrain.height(site),this.radius);
   const normal=pos.clone().sub(sphereCenter).normalize();
   if(normal.dot(cameraLocal.clone().sub(pos))<=0)continue;
   const bounds=this.landmarkBounds.get(site.id);
   const top=pos.clone().addScaledVector(normal,scale*(bounds?.height??40));
   const bottomWorld=this.content.localToWorld(pos),topScreen=this.content.localToWorld(top).project(this.camera);
   const depth=-bottomWorld.clone().applyMatrix4(this.camera.matrixWorldInverse).z;
   if(depth<=this.camera.near)continue;
   const ground=bottomWorld.project(this.camera);
   if(Math.abs(ground.x)>1.25||Math.abs(ground.y)>1.35||ground.z>1)continue;
   const pixels=height/(2*depth*Math.tan(this.camera.fov*Math.PI/360));
   const planSpan=bounds?.span??52;
   points.push({site,x:(ground.x+topScreen.x)*width/4,y:(ground.y+topScreen.y)*height/4,
    width:Math.max(8,pixels*planSpan*scale),height:Math.max(8,Math.abs(ground.y-topScreen.y)*height/2+pixels*planSpan*scale*.42)});
  }
  const keep=new Set<string>();this.groupedLandmarks.clear();
  const previous=Array.from(this.cityGroups.values(),marker=>marker.userData.members as LandmarkAnchor[]);
  for(const members of groupLandmarks(points,this.distance,previous)){
   const key=members.map(s=>s.id).sort().join(',');
   keep.add(key);members.forEach(s=>this.groupedLandmarks.add(s.id));
   const existing=this.cityGroups.get(key);
   if(existing){existing.userData.members=members;continue;}
   const marker=makeCityGroup(members);
   if(this.sky)lightCollectible(marker,this.sky.lightCycle);
   const coordinate={longitude:members.reduce((n,s)=>n+s.longitude,0)/members.length,latitude:members.reduce((n,s)=>n+s.latitude,0)/members.length};
   marker.userData.coordinate=coordinate;placeOnSurface(marker,coordinate,this.origin,.5+this.terrain.height(coordinate),this.radius);
   marker.userData.motion=transition(key,now,true);marker.scale.setScalar(this.sky?.reduced?scale:0);this.content.add(marker);this.cityGroups.set(key,marker);
  }
  for(const [key,marker] of this.cityGroups)if(!keep.has(key))this.openCity(key,marker,now);
 }
 openCity(key:string,marker:THREE.Group,now:number){
  this.cityGroups.delete(key);
  const old=this.openingCities.get(key);
  if(old)releaseCityGroup(old.marker);
  marker.userData.openingScale=marker.scale.x/landmarkScale(this.distance);
  this.openingCities.set(key,{marker,queued:now});
  this.refreshLandmarkQueue?.();
 }
 animateCityOpenings(now:number){
  if(!this.openingCities?.size)return;
  const models=new Map([...this.studyModels.children,...this.models.children].map(model=>[model.userData.id??model.userData.piece?.id,model]));
  for(const [key,city] of this.openingCities){
   const {marker}=city, anchor=marker.userData.coordinate;
   const members=(marker.userData.members as LandmarkAnchor[]).filter(site=>!this.groupedLandmarks.has(site.id));
   const delta=localMeters(anchor,this.viewCenter);
   if(!members.length||Math.hypot(delta.x,delta.z)>3600){
    releaseCityGroup(marker);this.openingCities.delete(key);continue;
   }
   placeOnSurface(marker,anchor,this.origin,.5+this.terrain.height(anchor),this.radius);
   const ready=members.filter(site=>models.has(site.id)).length;
   if(city.started===undefined&&(ready===members.length||(ready>=Math.ceil(members.length/2)&&now-city.queued>2500)))city.started=now;
   const progress=city.started===undefined?0:this.sky?.reduced?1:smoothstep(Math.min(1,(now-city.started)/550));
   marker.scale.setScalar(landmarkScale(this.distance)*(marker.userData.openingScale??1)*(1-progress));
   for(const site of members){
    const model=models.get(site.id);
    if(!model?.visible)continue;
    const stagger=this.sky?.reduced?progress:THREE.MathUtils.smoothstep(progress,.32*phase(site.id),1);
    model.position.lerp(marker.position,1-stagger);
    model.scale.multiplyScalar(stagger);
    model.visible=stagger>0;
   }
   if(progress===1){releaseCityGroup(marker);this.openingCities.delete(key);}
  }
 }
 edgeLimit(){return Math.max(18,Math.min(145,this.distance*.16));}
 down=(e:PointerEvent)=>{this.easingCenter=null;this.destinationFrame=null;this.flight=null;this.targetCenter={...this.viewCenter};this.host.focus();this.renderer.domElement.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(this.pointers.size===1){this.start={x:e.clientX,y:e.clientY};this.moved=false;this.multi=false;}else {this.multi=true;this.edge.release();}};
 move=(e:PointerEvent)=>{const old=this.pointers.get(e.pointerId);if(!old)return;const before=[...this.pointers.values()];this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(Math.hypot(e.clientX-this.start.x,e.clientY-this.start.y)>6)this.moved=true;
  if(this.pointers.size>=2){this.avatarFrame=false;this.onPan();const after=[...this.pointers.values()],a=before[0],b=before[1],c=after[0],d=after[1],oldAngle=Math.atan2(b.y-a.y,b.x-a.x),newAngle=Math.atan2(d.y-c.y,d.x-c.x);this.targetPitch=THREE.MathUtils.clamp(this.targetPitch+((c.y+d.y)-(a.y+b.y))*.09,-65,75);this.targetYaw-=Math.atan2(Math.sin(newAngle-oldAngle),Math.cos(newAngle-oldAngle));const ratio=Math.hypot(b.x-a.x,b.y-a.y)/Math.max(1,Math.hypot(d.x-c.x,d.y-c.y));const next=zoomTargets(this.targetDistance,this.targetAltitude,ratio,this.terrain.height(this.viewCenter));this.targetDistance=next.distance;this.targetAltitude=next.altitude;return;}
  if(e.buttons===2||e.shiftKey){this.avatarFrame=false;this.onPan();this.targetYaw-=(e.clientX-old.x)*.007;this.targetPitch=THREE.MathUtils.clamp(this.targetPitch+(e.clientY-old.y)*.18,-65,75);return;}
  if(!this.moved)return;this.avatarFrame=false;this.onPan();const scale=this.distance/Math.max(250,this.host.clientHeight)*1.6,dx=-(e.clientX-old.x)*scale,dz=-(e.clientY-old.y)*scale,c=fromMeters(dx*Math.cos(this.yaw)+dz*Math.sin(this.yaw),-dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw),this.targetCenter);this.targetCenter=limitSeoulPan(this.targetCenter,c);const overflow=localMeters(c,this.targetCenter);if(Math.hypot(overflow.x,overflow.z)>.001)this.edge.drag(overflow.x,overflow.z,this.edgeLimit());else this.edge.release();this.notifyCenter();
 };
 onAnimal?:(name:string,place:string)=>void;
 onViewMove?:()=>void;
 up=(e:PointerEvent)=>{this.edge.release();if(!this.multi&&!this.moved){const rect=this.renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),this.camera);
   // Ground participates in picking: models behind the horizon cannot be tapped.
   const hit=ray.intersectObjects([this.ground,this.globe,...this.eggs.children.filter(m=>m.visible),...this.city.children,...this.cityGroups.values(),...Array.from(this.openingCities.values(),city=>city.marker),...this.models.children.filter(m=>m.visible),...this.studyModels.children.filter(m=>m.visible)],true)[0];if(hit){const group=hit.object.parent?.userData.members;if(group){this.pointers.delete(e.pointerId);this.onLandmarkGroup?.(group);return;}let animal:THREE.Object3D|null=hit.object;while(animal&&!animal.userData.kind)animal=animal.parent;if(animal?.parent===this.eggs){this.pointers.delete(e.pointerId);this.onAnimal?.(animal.userData.name,animal.userData.place);return;}const id=hit.instanceId===undefined?null:hit.object.userData.surfaceInstances?.[hit.instanceId]?.pieceId;const scenicPiece=id&&seeds.find(p=>p.id===id);if(scenicPiece){this.pointers.delete(e.pointerId);this.onSelect(scenicPiece);return;}let obj:THREE.Object3D|null=hit.object;while(obj&&!obj.userData.piece)obj=obj.parent;if(obj?.userData.piece)this.onSelect(obj.userData.piece);}}
  this.pointers.delete(e.pointerId);
 };
 cancel=(e:PointerEvent)=>{this.edge.release();this.pointers.delete(e.pointerId);this.multi=true;};
 wheel=(e:WheelEvent)=>{this.avatarFrame=false;this.destinationFrame=null;e.preventDefault();this.flight=null;this.onPan();const scale=Math.exp(e.deltaY*.001);const next=zoomTargets(this.targetDistance,this.targetAltitude,scale,this.terrain.height(this.viewCenter));this.targetDistance=next.distance;this.targetAltitude=next.altitude;};
 context=(e:Event)=>e.preventDefault();
 destroy(){this.dead=true;this.terrainController.abort();cancelAnimationFrame(this.frame);this.observer.disconnect();this.map.off('sourcedata',this.sourceChanged);this.map.off('idle',this.commitTiles);clearTimeout(this.centerTimer);for(const group of this.cityGroups.values())releaseCityGroup(group);this.cityGroups.clear();for(const city of this.openingCities.values())releaseCityGroup(city.marker);this.openingCities.clear();this.sky.destroy();this.life.destroy();this.forest.release();const el=this.renderer.domElement;el.removeEventListener('pointerdown',this.down);el.removeEventListener('pointermove',this.move);el.removeEventListener('pointerup',this.up);el.removeEventListener('pointercancel',this.cancel);el.removeEventListener('wheel',this.wheel);el.removeEventListener('contextmenu',this.context);this.person.remove(this.avatar);this.avatar.release();dispose(this.scene);this.waveInk.dispose();this.waterMask.dispose();this.texture.dispose();this.renderer.dispose();this.renderer.forceContextLoss();el.remove();}
}
