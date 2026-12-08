import * as THREE from 'three';
import SunCalc from 'suncalc';
import {cloudLayout,cloudGeometry,skyPalette} from './skyArt.ts';
import {PLANET_RADIUS,surfacePoint,localMeters,fromMeters,type Coordinate} from './planetGeometry';
import {WEATHER_URL,parseWeather,precipitation,type Weather} from './weather';

// One sky mesh, one cloud draw call, one star draw call and one precipitation draw call.
export class WeatherSky {
 group=new THREE.Group();weather:Weather|null=null;controller=new AbortController();timer:ReturnType<typeof setInterval>;lastAstronomy=0;elapsed=0;dead=false;artNight=false;sunrise=0;sunset=0;nextRise=0;previousSet=0;solarDay='';
 dome:THREE.Mesh;stars:THREE.Points;clouds:THREE.InstancedMesh;drops:THREE.Points;sun:THREE.Mesh;moon:THREE.Mesh;
 ambient=new THREE.HemisphereLight('#fff8eb','#34495d',2.2);light=new THREE.DirectionalLight('#fff1ce',2);
 cloudSeeds=cloudLayout();dummy=new THREE.Object3D();reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 constructor(public scene:THREE.Scene,public renderer:THREE.WebGLRenderer,public onStatus:(s:string)=>void=()=>{}){
  const uniforms={zenith:{value:new THREE.Color('#639fb7')},horizon:{value:new THREE.Color('#d5e3c8')},bodyDirection:{value:new THREE.Vector3(0,1,0)},glow:{value:new THREE.Color('#ffe5b1')},glowStrength:{value:.2}};
  this.dome=new THREE.Mesh(new THREE.SphereGeometry(2800,32,16),new THREE.ShaderMaterial({uniforms,side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 direction;uniform vec3 zenith;uniform vec3 horizon;uniform vec3 bodyDirection;uniform vec3 glow;uniform float glowStrength;void main(){vec3 ray=normalize(direction);float h=clamp(ray.y,0.0,1.0);vec3 sky=mix(horizon,zenith,smoothstep(0.0,0.85,pow(h,0.7)));float halo=pow(max(0.0,dot(ray,bodyDirection)),48.0)*glowStrength;sky=mix(sky,glow,halo);sky+=glow*glowStrength*(1.8*pow(max(dot(ray,bodyDirection),0.0),750.0)+0.4*pow(max(dot(ray,bodyDirection),0.0),110.0));sky*=mix(0.65,1.0,smoothstep(-0.7,0.0,ray.y));gl_FragColor=vec4(sky,1.0);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n}'}));this.dome.renderOrder=-10;this.group.add(this.dome);
  const positions=new Float32Array(2200*3);let seed=42;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<2200;i++){const angle=random()*Math.PI*2,y=random()*2-1,r=Math.sqrt(1-y*y);positions.set([Math.cos(angle)*r*2400,y*2400,Math.sin(angle)*r*2400],i*3);}const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));this.stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:'#fff7df',size:2.8,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false}));this.group.add(this.stars);
  this.clouds=new THREE.InstancedMesh(cloudGeometry(),new THREE.MeshLambertMaterial({color:'#fff9ed',vertexColors:true,fog:true,transparent:true,opacity:.88,depthWrite:false}),64);
  (this.clouds.material as THREE.MeshLambertMaterial).onBeforeCompile=shader=>{shader.vertexShader='varying vec3 cloudLocal;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncloudLocal=position;');shader.fragmentShader='varying vec3 cloudLocal;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat softness=mix(0.72,1.0,exp(-2.0*dot(cloudLocal.xz,cloudLocal.xz)));diffuseColor.a*=softness;');};
  this.clouds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.clouds.frustumCulled=false;
  scene.add(this.clouds);
  this.sun=new THREE.Mesh(new THREE.SphereGeometry(55,48,32),new THREE.MeshBasicMaterial({color:'#CE3733',fog:false,toneMapped:false,depthTest:true,depthWrite:false}));const moonMaterial=new THREE.MeshBasicMaterial({color:'#FFFFFA',toneMapped:false,fog:false,depthTest:true,depthWrite:false});
  // Screen-directed celestial disks remain readable over the horizon at low orbit angles.
  moonMaterial.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z=gl_Position.w*0.99999;');};
  (this.sun.material as THREE.MeshBasicMaterial).onBeforeCompile=moonMaterial.onBeforeCompile;this.sun.renderOrder=-5;
  this.moon=new THREE.Mesh(new THREE.SphereGeometry(65,48,32),moonMaterial);this.moon.renderOrder=-5;this.group.add(this.sun,this.moon);
  const dropGeo=new THREE.BufferGeometry(),drops=new Float32Array(420*3);for(let i=0;i<420;i++)drops.set([(random()-.5)*700,random()*650,(random()-.5)*700],i*3);dropGeo.setAttribute('position',new THREE.BufferAttribute(drops,3));
  this.drops=new THREE.Points(dropGeo,new THREE.PointsMaterial({color:'#d5e9ff',size:2,sizeAttenuation:true,transparent:true,opacity:.65,depthWrite:false}));this.drops.visible=false;scene.add(this.group,this.drops,this.ambient,this.light);scene.fog=new THREE.Fog('#c1d9df',1400,2900);
  this.light.castShadow=true;this.light.shadow.mapSize.set(1024,1024);Object.assign(this.light.shadow.camera,{left:-550,right:550,top:550,bottom:-550,near:1,far:2200});this.light.shadow.camera.updateProjectionMatrix();this.light.shadow.normalBias=.4;void this.refresh();this.timer=setInterval(()=>{if(!document.hidden)void this.refresh();},15*60000);document.addEventListener('visibilitychange',this.visibility);
 }
 visibility=()=>{if(!document.hidden&&(!this.weather||Date.now()-this.weather.time>15*60000))void this.refresh();};
 async refresh(){this.onStatus(this.weather?'날씨 갱신 중':'날씨 연결 중');try{const response=await fetch(WEATHER_URL,{signal:AbortSignal.any([this.controller.signal,AbortSignal.timeout(10000)])});if(!response.ok)throw Error('weather');const weather=parseWeather(await response.json());if(!weather)throw Error('weather');if(this.dead)return;this.weather=weather;this.lastAstronomy=0;this.onStatus('서울 날씨 · '+new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hour12:false}).format(weather.time));}catch{if(!this.dead)this.onStatus(this.weather?'날씨 갱신 지연 · 마지막 정보':'날씨 연결 안 됨 · 시간만 반영');}}
 update(dt:number,camera:THREE.Camera,center:Coordinate,elevation:(p:Coordinate)=>number=()=>0,radius=PLANET_RADIUS){this.elapsed+=dt;this.group.position.set(0,-PLANET_RADIUS,0);const now=Date.now();if(this.weather&&now-this.weather.time>90*60000){this.weather=null;this.lastAstronomy=0;this.onStatus('날씨 갱신 필요 · 시간만 반영');}
  if(now-this.lastAstronomy>250){this.lastAstronomy=now;const date=new Date(now),sun=SunCalc.getPosition(date,37.5665,126.978),moon=SunCalc.getMoonPosition(date,37.5665,126.978),cloud=this.weather?.cloud??.25,palette=skyPalette(sun.altitude,cloud),{day,dusk,top,horizon}=palette;
   const direction=(az:number,alt:number)=>new THREE.Vector3(-Math.sin(az)*Math.cos(alt),Math.sin(alt),Math.cos(az)*Math.cos(alt));this.sun.position.copy(direction(sun.azimuth,sun.altitude).multiplyScalar(2300));this.sun.userData.direction=direction(sun.azimuth,sun.altitude);this.moon.userData.direction=direction(moon.azimuth,moon.altitude);this.sun.visible=sun.altitude>-.03;this.moon.position.copy(direction(moon.azimuth,moon.altitude).multiplyScalar(2300));this.artNight=day<.25;this.moon.visible=this.artNight;if(this.artNight&&moon.altitude<.08)this.moon.userData.direction=direction(moon.azimuth,.15);
   const material=this.dome.material as THREE.ShaderMaterial;material.uniforms.zenith.value.copy(top);material.uniforms.horizon.value.copy(horizon);material.uniforms.bodyDirection.value.copy(day>.25?this.sun.position:this.moon.position).normalize();material.uniforms.glow.value.copy(new THREE.Color('#bad7eb').lerp(palette.light,day));material.uniforms.glowStrength.value=(.12+day*.18+dusk*.25)*(1-cloud);
   this.renderer.setClearColor(top);(this.scene.fog as THREE.Fog).color.copy(horizon);this.ambient.color.copy(palette.ambient);this.ambient.groundColor.copy(palette.ground);this.ambient.intensity=1.65+day*.15;
   this.light.color.copy(palette.light);this.light.intensity=.95+day*1.15*(1-cloud*.55);this.light.position.copy(day>.25?direction(sun.azimuth,Math.max(.12,sun.altitude)):direction(moon.azimuth,Math.max(.22,moon.altitude))).multiplyScalar(1000);
   (this.clouds.material as THREE.MeshToonMaterial).color.copy(palette.cloud);(this.stars.material as THREE.PointsMaterial).opacity=(1-THREE.MathUtils.smoothstep(sun.altitude,-.2,-.04))*(1-cloud*.65)*.95;
  }
  const cameraRadius=camera.position.distanceTo(this.group.position);this.group.scale.setScalar(Math.max(1,cameraRadius/1500));const fog=this.scene.fog as THREE.Fog;fog.near=Math.max(2400,cameraRadius-PLANET_RADIUS+1000);fog.far=fog.near+19000;
  // Translate the sky with the observer while preserving geographic azimuth and altitude.
  this.dome.position.copy(camera.position).sub(this.group.position).divideScalar(this.group.scale.x);
  const skyMaterial=this.dome.material as THREE.ShaderMaterial;
  for(const body of [this.sun,this.moon]){
   const direction=body.userData.direction as THREE.Vector3|undefined;
   if(direction)body.position.copy(direction).multiplyScalar(2300).add(this.dome.position);
  }
  const activeDirection=(this.sun.visible?this.sun:this.moon).userData.direction;
  if(activeDirection)skyMaterial.uniforms.bodyDirection.value.copy(activeDirection);
  const drift=this.reduced?0:this.elapsed*Math.max(2,this.weather?.wind??3),wind=this.weather?.direction??.7;
  // All sky layers surround the same globe; geographic anchors retain cloud parallax.
  const offset=localMeters(center,{longitude:126.978,latitude:37.5665}),wrap=(n:number)=>((n+1300)%2600+2600)%2600-1300;
  const count=Math.round(40+(this.weather?.cloud??.25)*24);
  for(let i=0;i<count;i++){const c=this.cloudSeeds[i],x=wrap(c.x-offset.x+Math.sin(wind)*drift),z=wrap(c.z-offset.z+Math.cos(wind)*drift);
   this.dummy.position.copy(surfacePoint(x,z,c.y+elevation(fromMeters(x,z,center)),radius));this.dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),this.dummy.position.clone().add(new THREE.Vector3(0,radius,0)).normalize());this.dummy.rotateY(c.angle);this.dummy.scale.set(c.size,c.size*(.35+c.stretch*.25),c.size*c.stretch);this.dummy.updateMatrix();this.clouds.setMatrixAt(i,this.dummy.matrix);}
  this.clouds.count=count;this.clouds.instanceMatrix.needsUpdate=true;
  const kind=precipitation(this.weather);this.drops.visible=kind!=='none';if(this.drops.visible){this.drops.position.copy(camera.position);const attr=this.drops.geometry.getAttribute('position');const snow=kind==='snow';(this.drops.material as THREE.PointsMaterial).size=snow?3:1.3;this.drops.geometry.setDrawRange(0,snow?220:420);if(!this.reduced){for(let i=0;i<attr.count;i++){let y=attr.getY(i)-dt*(snow?20:200);if(y< -150)y+=650;const x=attr.getX(i)+dt*(snow?Math.sin(this.elapsed+i)*4:8);attr.setXYZ(i,x>350?x-700:x,y,attr.getZ(i));}attr.needsUpdate=true;}}
 }
 destroy(){this.dead=true;this.controller.abort();clearInterval(this.timer);document.removeEventListener('visibilitychange',this.visibility);for(const root of [this.group,this.clouds,this.drops]){root.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});this.scene.remove(root);}this.scene.remove(this.ambient,this.light);}
}
