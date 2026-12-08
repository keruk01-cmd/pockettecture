import fs from 'node:fs';
let p='apps/web/src/WeatherSky.ts',s=fs.readFileSync(p,'utf8');
s=s.replace('elapsed=0;dead=false;','elapsed=0;dead=false;artNight=false;');
s=s.replaceAll('480*3','2200*3').replace('i<480','i<2200').replace('size:3.5','size:2.8');
s=s.replace("new THREE.MeshToonMaterial({color:'#fff9ed',vertexColors:true,fog:true})","new THREE.MeshLambertMaterial({color:'#fff9ed',vertexColors:true,fog:true,transparent:true,opacity:.52,depthWrite:false})");
s=s.replace('  this.clouds.instanceMatrix.setUsage',`  (this.clouds.material as THREE.MeshLambertMaterial).onBeforeCompile=shader=>{shader.vertexShader='varying vec3 cloudLocal;\\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\ncloudLocal=position;');shader.fragmentShader='varying vec3 cloudLocal;\\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\\nfloat softness=exp(-3.0*dot(cloudLocal.xz,cloudLocal.xz));diffuseColor.a*=softness;');};
  this.clouds.instanceMatrix.setUsage`);
s=s.replace('SphereGeometry(40,10,8)','SphereGeometry(65,16,12)').replace("color:'#e8edf1',fog:false","color:'#fff4d8',fog:false,depthTest:false");
s=s.replace('this.group.add(this.sun,this.moon);','this.moon.renderOrder=3;this.group.add(this.sun,this.moon);');
s=s.replace('this.moon.visible=moon.altitude>0&&cloud<.95;','this.artNight=day<.25;this.moon.visible=this.artNight||(moon.altitude>0&&cloud<.95);');
s=s.replace('this.ambient.intensity=.85+day*.65','this.ambient.intensity=1.65+day*.15').replace('this.light.intensity=.5+day*1.6','this.light.intensity=.95+day*1.15');
s=s.replace('(1-cloud)*.9','(1-cloud*.65)*.95');
s=s.replace('  const drift=this.reduced?',`  // Art-directed night moon: keep a readable moon in the upper sky even below the astronomical horizon.
  if(this.artNight){const forward=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion),up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion),right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion),aspect=(camera as THREE.PerspectiveCamera).aspect||1;this.moon.position.copy(camera.position).addScaledVector(forward,1800).addScaledVector(up,620).addScaledVector(right,180*Math.min(1,aspect)).sub(this.group.position).divideScalar(this.group.scale.x);this.moon.scale.setScalar(1/this.group.scale.x);}else this.moon.scale.setScalar(1);
  const drift=this.reduced?`);
s=s.replace('this.dummy.scale.set(c.size,c.size*(.7+c.stretch*.3),c.size*c.stretch)','this.dummy.scale.set(c.size,c.size*(.35+c.stretch*.25),c.size*c.stretch)');
fs.writeFileSync(p,s);
p='apps/web/src/PlanetScene.ts';s=fs.readFileSync(p,'utf8');
s=s.replace("import type {Piece} from '../../../packages/contracts/demo';","import {seeds,type Piece} from '../../../packages/contracts/demo';\nimport {backgroundOverlaps,type ReservedFootprint} from './buildingClearance.ts';");
s=s.replace('const wrapper=new THREE.Group();wrapper.userData={id,coordinate};','const extent=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()),wrapper=new THREE.Group();wrapper.userData={id,coordinate,halfX:extent.x/2,halfZ:extent.z/2};');
s=s.replace('this.studyModels.add(wrapper);this.placeStudyModels();this.updateLandmarkVisibility();','this.studyModels.add(wrapper);this.placeStudyModels();this.updateLandmarkVisibility();if(this.map?.isStyleLoaded())this.cityUpdate();');
s=s.replace("if(this.dead||!this.map.isStyleLoaded())return;dispose(this.city);", "if(this.dead||!this.map.isStyleLoaded())return;dispose(this.city);");
s=s.replace("  const roads=this.map.querySourceFeatures",`  const reserved:ReservedFootprint[]=seeds.filter(p=>p.modelUrl&&p.longitude!==undefined&&p.latitude!==undefined).map(p=>{const loaded=this.studyModels.children.find(m=>m.userData.id===p.id);return {longitude:p.longitude!,latitude:p.latitude!,halfX:loaded?.userData.halfX??32.5,halfZ:loaded?.userData.halfZ??32.5};});
  for(const p of this.pieces){const c=this.coordinates(p);if(c&&!p.modelUrl)reserved.push({...c,halfX:15,halfZ:15});}
  const roads=this.map.querySourceFeatures`);
s=s.replace('blocked(c)||inWater(c,water)','blocked(c)||inWater(c,water)||backgroundOverlaps(c,reserved)');
s=s.replace("rgba(28,38,64,.76)","rgba(37,48,71,.55)");
fs.writeFileSync(p,s);
p='apps/web/src/mapStyle.ts';s=fs.readFileSync(p,'utf8').replace("'line-color':'#75966c'","'line-color':'#526e55'").replace("12,.3,15,.62","12,.65,15,.9").replace("['get','major'],1.4,.65","['get','major'],2.1,1.05");fs.writeFileSync(p,s);
