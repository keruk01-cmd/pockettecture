import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as THREE from 'three';
import {PLANET_RADIUS,fromMeters,localMeters} from './planetGeometry.ts';
import {Terrain} from './terrain.ts';

function moduleURL(name){
 const file=new URL(name,import.meta.url);
 // Expose callback bodies on the prototype so frame tests need no WebGL/DOM constructor.
 const source=readFileSync(file,'utf8').replace('commitTiles=()=>{','commitTiles(){').replace('animate=()=>{','animate(){');
 let code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 code=code.replace(/from ['"]([^'"]+)['"]/g,(_,specifier)=>{
  const url=['./WeatherSky','./landmarkVisibility','./CityLife','./cityLifeModels.ts'].includes(specifier)?moduleURL(specifier.endsWith('.ts')?specifier:specifier+'.ts'):specifier.startsWith('.')?new URL(specifier.endsWith('.ts')?specifier:specifier+'.ts',file).href:import.meta.resolve(specifier);
  return 'from '+JSON.stringify(url);
 });
 return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
}
const {PlanetScene}=await import(moduleURL('./PlanetScene.ts'));
const origin={longitude:126.991,latitude:37.566};
function fixture(){const p=Object.create(PlanetScene.prototype);Object.assign(p,{radius:PLANET_RADIUS,models:new THREE.Group(),studyModels:new THREE.Group(),visited:new Set(),terrain:{height:()=>0},previewReveal:null,person:new THREE.Group(),origin:{...origin},viewCenter:{...origin},targetCenter:{...origin},displayPosition:null,position:null,following:false,flight:null});return p;}
const fix=p=>({...p,accuracy:5,timestamp:Date.now()});

test('the camera can frame the plaza but has no avatar until a Seoul fix',()=>{
 const p=fixture();
 Object.assign(p,{avatar:new THREE.Group(),sky:{bearing:()=>.6},terrain:{height:()=>120}});
 p.startCamera();
 assert.equal(p.person.visible,false);
 p.updatePosition(fix({longitude:129.07,latitude:35.17}));
 assert.equal(p.person.visible,false);p.updatePosition(null);
 assert.equal(p.position,null);assert.equal(p.displayPosition,null);
 assert.equal(p.visited.size,0);
 assert.equal(p.altitude,182);assert.equal(p.yaw,.6);
 const target=fromMeters(150,40,origin);
 p.updatePosition(fix(target));p.focusAvatar(target);
 assert.equal(p.flight.duration,1);
 assert.deepEqual(p.displayPosition,target);
 assert.equal(p.targetDistance,205);
 assert.equal(p.avatarFrame,true);
 p.faceSky();
 assert.equal(p.avatarFrame,false);
 assert.equal(p.targetYaw,.6);
 assert.equal(p.targetPitch,7);
});

test('night light follows the avatar and turns off in daylight or away from the user',()=>{
 const p=fixture();
 Object.assign(p,{camera:new THREE.PerspectiveCamera(),avatarLamp:new THREE.PointLight(),avatarView:{value:new THREE.Vector3()},
  lanterns:[],sky:{lightCycle:{value:0}},distance:205,yaw:0});
 p.camera.position.z=205;p.updatePosition(fix(origin));p.lightLandmarks();
 assert.ok(p.avatarLamp.intensity>0&&p.avatarView.value.z>0);
 p.person.position.x+=8;p.lightLandmarks();assert.equal(p.avatarLamp.position.x,8);
 p.sky.lightCycle.value=1;p.lightLandmarks();assert.equal(p.avatarLamp.intensity,0);
 p.sky.lightCycle.value=0;p.person.visible=false;p.lightLandmarks();
 assert.equal(p.avatarLamp.intensity,0);assert.equal(p.avatarView.value.z,0);
});

test('tile commits update during dragging, wait for complete tiles, and coalesce duplicate idle events',()=>{
 const p=fixture();let moving=false,loaded=false,rebuilds=0,paints=0,city=0,routes=0;
 p.pointers=new Map([[1,{x:1,y:1}]]);p.map={getCenter:()=>({lng:127,lat:37.56}),getZoom:()=>15,isMoving:()=>moving,areTilesLoaded:()=>loaded};
 p.recenter=()=>{rebuilds++;p.origin={longitude:127,latitude:37.56};};p.cityUpdate=()=>city++;p.life={refresh:()=>routes++};p.paintTexture=()=>paints++;
 p.commitTiles();p.commitTiles();p.flushTiles();assert.equal(rebuilds,0);assert.equal(p.pendingCommit,true);
 loaded=true;moving=true;p.flushTiles();assert.equal(rebuilds,0);
 moving=false;p.flushTiles();assert.equal(rebuilds,1);assert.equal(paints,1);assert.equal(city,1);assert.equal(routes,1);
 p.commitTiles();p.flushTiles();assert.equal(rebuilds,1);assert.equal(city,1);assert.equal(routes,1);
});

test('the first rendered frame after a tile rebase uses the new origin rotation',()=>{
 const p=fixture(),previous={document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame};
 globalThis.document={hidden:false};globalThis.requestAnimationFrame=()=>1;
 try{
  const destination=fromMeters(210,0,origin);Object.assign(p,{viewCenter:destination,targetCenter:destination,world:new THREE.Group(),camera:new THREE.PerspectiveCamera(),lastFrame:0,lastTileMove:performance.now(),lastTexture:0,dead:false,pendingCommit:true,yaw:0,targetYaw:0,pitch:32.65,targetPitch:32.65,distance:430,targetDistance:430,altitude:225,targetAltitude:225,dirty:false,sky:{update(){}},life:{refresh(){},update(){}},ground:new THREE.Mesh(new THREE.PlaneGeometry())});
  p.map={getCenter:()=>({lng:destination.longitude,lat:destination.latitude}),getZoom:()=>15,isMoving:()=>false,areTilesLoaded:()=>true};
  p.recenter=()=>{p.origin={...destination};};p.cityUpdate=()=>{};p.paintTexture=()=>{};
  let renders=0;p.renderer={render(){renders++;assert.ok(p.world.quaternion.angleTo(new THREE.Quaternion())<1e-6,'old-origin rotation must not survive the rebase frame');}};
  p.updateCurvature=()=>{};p.animate();assert.equal(renders,1);p.ground.geometry.dispose();p.ground.material.dispose();
 }finally{Object.assign(globalThis,previous);}
});

test('terrain exaggeration raises the actual ground mesh, landmark and GPS character together',()=>{
 const p=fixture();p.terrain=new Terrain();p.terrain.grid={width:2,height:2,bounds:[126,37,128,38],values:[100,100,100,100]};p.content=new THREE.Group();p.addStudyModel('terrain-test',new THREE.Group(),origin);p.displayPosition={...origin};
 const geometry=new THREE.PlaneGeometry(1,1,8,8);geometry.userData.surfaceIndices=Array.from(geometry.index.array);p.ground=new THREE.Mesh(geometry);
 p.map={isStyleLoaded:()=>false,getCenter:()=>({lng:origin.longitude,lat:origin.latitude}),unproject:([x,y])=>{const c=fromMeters((x/1024-.5)*1000,(y/1024-.5)*1000,origin);return {lng:c.longitude,lat:c.latitude};}};
 for(const multiplier of [1,2,4]){p.setTerrainMultiplier(multiplier);const position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');
  for(let i=0;i<position.count;i++){const point=new THREE.Vector3().fromBufferAttribute(position,i).add(new THREE.Vector3(0,PLANET_RADIUS,0));assert.ok(Math.abs(point.length()-(PLANET_RADIUS+100*multiplier))<.001);assert.ok(Number.isFinite(normal.getX(i)));}
  assert.ok(Math.abs(p.person.position.y-(100*multiplier+.8))<1e-6);assert.ok(Math.abs(p.studyModels.children[0].position.y-(100*multiplier+.5))<1e-6);
 }
 geometry.dispose();p.ground.material.dispose();
});

test('camera clears amplified terrain even when the camera stands over a higher neighboring ridge',()=>{
 const p=fixture();p.world=new THREE.Group();p.camera=new THREE.PerspectiveCamera();p.terrain={height:()=>1400};p.camera.position.set(100,225,430);p.keepCameraAboveTerrain();
 assert.ok(p.camera.position.clone().add(new THREE.Vector3(0,PLANET_RADIUS,0)).length()>=2440);
 const before=p.camera.position.clone();p.keepCameraAboveTerrain();assert.ok(before.distanceTo(p.camera.position)<.001);
});

test('development preview keeps unexplored models colored without changing exploration state',()=>{
 const p=fixture();p.content=new THREE.Group();const material=new THREE.MeshStandardMaterial({vertexColors:true,color:'#dd8844'}),mesh=new THREE.Mesh(new THREE.BoxGeometry(),material);
 p.addStudyModel('PT-test',mesh,origin);assert.equal(mesh.material,material);assert.equal(mesh.material.vertexColors,true);
 p.viewCenter=fromMeters(100,0,origin);p.updateLandmarkVisibility();assert.equal(mesh.material,material);assert.equal(p.visited.size,0);
 p.displayPosition={...origin};p.updateLandmarkVisibility();assert.equal(mesh.material,material);assert.equal(mesh.material.vertexColors,true);
 p.visited.add('0:0');p.displayPosition=fromMeters(600,0,origin);p.updateLandmarkVisibility();assert.equal(mesh.material,material);
 p.visited.clear();p.updateLandmarkVisibility();assert.equal(mesh.material,material);assert.equal(p.visited.size,0);
 let freed=0;material.addEventListener('dispose',()=>freed++);p.removeStudyModel('PT-test');assert.equal(p.studyModels.children.length,0);assert.equal(freed,1);
});

test('study GLBs share the map sphere and hide outside their geographic neighborhood',()=>{
 const p=fixture();p.content=new THREE.Group();p.studyModels=new THREE.Group();const root=new THREE.Group();
 p.addStudyModel('PT-005',root,origin);assert.equal(p.studyModels.parent,p.content);assert.equal(p.studyModels.children[0].children[0],root);assert.equal(p.studyModels.children[0].visible,false);
 p.studyModels.children[0].userData.motion.start-=1000;p.placeStudyModels();assert.equal(p.studyModels.children[0].visible,true);
 p.viewCenter=fromMeters(5000,0,origin);p.placeStudyModels();assert.equal(p.studyModels.children[0].visible,false);
 p.viewCenter={...origin};p.placeStudyModels();assert.equal(p.studyModels.children[0].visible,true);
});

test('north reset changes bearing without moving position or exploration',()=>{const p=fixture();p.targetYaw=2.4;p.targetPitch=40;const before={...p.viewCenter};p.resetNorth();assert.equal(p.targetYaw,0);assert.equal(p.targetPitch,40);assert.deepEqual(p.viewCenter,before);assert.equal(p.visited.size,0);});

test('wide map triangles stay outside the backing globe, including their chord interiors',()=>{
 const p=fixture(),geometry=new THREE.PlaneGeometry(1,1,128,128);geometry.userData.surfaceIndices=Array.from(geometry.index.array);p.ground=new THREE.Mesh(geometry);
 // Larger than the zoom-13 map footprint in Seoul; checks geometric overlap, not only vertices.
 p.map={getCenter:()=>({lng:origin.longitude,lat:origin.latitude}),unproject:([x,y])=>{const c=fromMeters((x/1024-.5)*12000,(y/1024-.5)*12000,origin);return {lng:c.longitude,lat:c.latitude};}};
 p.recenter();const positions=geometry.getAttribute('position'),indices=geometry.index.array,center=new THREE.Vector3(0,PLANET_RADIUS,0),v=new THREE.Vector3();let minimum=Infinity;
 for(let i=0;i<geometry.drawRange.count;i+=3){v.set(0,0,0);for(let k=0;k<3;k++)v.add(new THREE.Vector3().fromBufferAttribute(positions,indices[i+k]));minimum=Math.min(minimum,v.multiplyScalar(1/3).add(center).length());}
 assert.ok(minimum>PLANET_RADIUS-8,`map chord radius ${minimum} intersects backing globe`);assert.ok(geometry.drawRange.count>0);geometry.dispose();p.ground.material.dispose();
});

test('GPS character cannot reappear after dragging one or multiple sphere circumferences',()=>{
 const p=fixture();p.updatePosition(fix(origin));assert.equal(p.person.visible,true);
 for(const distance of [1600,2*Math.PI*PLANET_RADIUS,4*Math.PI*PLANET_RADIUS,12000]){
  p.viewCenter=fromMeters(distance,0,origin);p.placePerson();assert.equal(p.person.visible,false);
  p.origin={...p.viewCenter};p.placePerson();assert.equal(p.person.visible,false);
 }
 p.origin={...origin};p.viewCenter={...origin};p.placePerson();assert.equal(p.person.visible,true);
});

test('GPS animation interpolates from current rendered position without changing raw location',()=>{
 const p=fixture();p.updatePosition(fix(origin));const next=fix(fromMeters(30,0,origin));p.updatePosition(next);
 assert.equal(p.displayPosition.longitude,origin.longitude);assert.equal(p.position,next);
 p.advancePosition(1/60);let meters=localMeters(p.displayPosition,origin).x;assert.ok(meters>0&&meters<3);
 const rendered={...p.displayPosition};p.updatePosition(fix(fromMeters(45,0,origin)));assert.deepEqual(p.displayPosition,rendered);
 let previous=meters;for(let i=0;i<180;i++){p.advancePosition(1/60);meters=localMeters(p.displayPosition,origin).x;assert.ok(meters>=previous&&meters<=45.000001);previous=meters;}
 assert.ok(Math.abs(meters-45)<.03);
 p.updatePosition(null);assert.equal(p.person.visible,false);
});

test('manual map movement pauses camera following while GPS animation continues; resume follows again',()=>{
 const p=fixture();p.updatePosition(fix(origin));p.setFollowing(true);p.updatePosition(fix(fromMeters(20,0,origin)));p.advancePosition(1/60);assert.deepEqual(p.targetCenter,p.displayPosition);
 p.setFollowing(false);const saved={...p.targetCenter};p.advancePosition(1/60);assert.deepEqual(p.targetCenter,saved);assert.notDeepEqual(p.displayPosition,saved);
 p.setFollowing(true);p.advancePosition(1/60);assert.deepEqual(p.targetCenter,p.displayPosition);
});
test('curvature changes preserve committed tile origin and move ground, buildings and globe together',()=>{
 const p=fixture();p.world=new THREE.Group();p.content=new THREE.Group();p.globe=new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS-8));p.city=new THREE.Group();p.altitude=90;
 const geometry=new THREE.PlaneGeometry(1,1,8,8);geometry.userData.surfaceIndices=Array.from(geometry.index.array);p.ground=new THREE.Mesh(geometry);
 let longitude=origin.longitude;p.map={getCenter:()=>({lng:longitude,lat:origin.latitude}),unproject:([x,y])=>{const c=fromMeters((x/1024-.5)*2000,(y/1024-.5)*2000,origin);return {lng:c.longitude,lat:c.latitude};}};
 p.recenter();const committed={...p.origin};longitude+=.01;p.updateCurvature();assert.deepEqual(p.origin,committed);assert.equal(p.radius,40000);assert.equal(p.world.position.y,-p.radius);assert.equal(p.content.position.y,p.radius);assert.equal(p.globe.position.y,-p.radius);
 const positions=geometry.getAttribute('position');for(let i=0;i<positions.count;i++){const point=new THREE.Vector3().fromBufferAttribute(positions,i);assert.ok(Math.abs(point.add(new THREE.Vector3(0,p.radius,0)).length()-p.radius)<.01);}
 geometry.dispose();p.ground.material.dispose();p.globe.geometry.dispose();p.globe.material.dispose();
});

test('curvature reprojects urban instances without losing measured dimensions or heading',()=>{
 const p=fixture();p.world=new THREE.Group();p.content=new THREE.Group();p.globe=new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS-8));p.city=new THREE.Group();p.altitude=90;p.projectGround=()=>{};
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial(),1);mesh.userData.surfaceInstances=[{x:200,z:100,elevation:35,width:30,depth:12,height:50,angle:.7}];p.city.add(mesh);p.updateCurvature();
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),rotation=new THREE.Quaternion(),scale=new THREE.Vector3();mesh.getMatrixAt(0,matrix);matrix.decompose(position,rotation,scale);assert.ok(scale.distanceTo(new THREE.Vector3(30,50,12))<1e-5);assert.ok(Math.abs(position.clone().add(new THREE.Vector3(0,p.radius,0)).length()-p.radius-35)<.001);
 const normal=position.clone().add(new THREE.Vector3(0,p.radius,0)).normalize(),up=new THREE.Vector3(0,1,0).applyQuaternion(rotation);assert.ok(up.distanceTo(normal)<1e-6);mesh.geometry.dispose();mesh.material.dispose();p.globe.geometry.dispose();p.globe.material.dispose();
});

test('moving origin follows every movement frame while cached geographic anchors remain fixed',()=>{
 const p=fixture();p.ground=new THREE.Mesh(new THREE.PlaneGeometry());p.city=new THREE.Group();const anchor=fromMeters(600,-300,origin),point={...localMeters(anchor,origin),height:50};p.ground.geometry.userData.surfacePoints=[point];
 for(let i=1;i<=20;i++){p.viewCenter=fromMeters(i*10,0,origin);p.advanceOrigin();assert.deepEqual(p.origin,p.viewCenter);const recovered=fromMeters(point.x,point.z,p.origin);assert.ok(Math.abs(recovered.longitude-anchor.longitude)<1e-10);assert.ok(Math.abs(recovered.latitude-anchor.latitude)<1e-10);assert.equal(point.height,50);}
 p.ground.geometry.dispose();p.ground.material.dispose();
});

test('a small pan updates the globe orientation without rebuilding terrain buffers',()=>{
 const p=fixture();p.radius=30000;p.world=new THREE.Group();p.viewCenter=fromMeters(16,0,origin);
 p.advanceOrigin();p.alignWorld();assert.deepEqual(p.origin,origin);
 const {x,z}=localMeters(p.viewCenter,p.origin);
 const normal=new THREE.Vector3(Math.sin(x/p.radius),Math.cos(x/p.radius),z/p.radius).normalize().applyQuaternion(p.world.quaternion);
 assert.ok(normal.distanceTo(new THREE.Vector3(0,1,0))<1e-7);
});

test('split a city after its individual models arrive and finish at their anchors',()=>{
 const p=fixture(),marker=new THREE.Group(),members=['a','b','c'].map(id=>({id,name:id,...origin}));
 marker.userData={coordinate:origin,members};
 Object.assign(p,{groupedLandmarks:new Set(),distance:250,openingCities:new Map([['city',{marker,queued:0}]])});
 p.animateCityOpenings(3000);
 assert.equal(p.openingCities.size,1);
 for(const member of members){const model=new THREE.Group();model.userData.id=member.id;p.studyModels.add(model);}
 const frame=t=>{
  p.studyModels.children.forEach((model,i)=>{model.position.set(12*(i+1),0,0);model.visible=true;model.scale.setScalar(.6);});
  p.animateCityOpenings(t);
 };
 frame(3100);assert.ok(p.studyModels.children.every(model=>!model.visible));
 frame(3375);assert.ok(p.studyModels.children.every(model=>model.visible&&model.scale.x>0&&model.scale.x<.6));
 frame(3650);assert.equal(p.openingCities.size,0);assert.equal(p.studyModels.children[2].position.x,36);
});
