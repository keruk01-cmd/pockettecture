import type {Season} from './grove.ts';
import {GroundWeather,auroraNight,snowAmount} from './groundWeather.ts';
import * as THREE from 'three';
import {cloudNoise,cloudLayer,BorderClouds,bankCapacity,orbitalClouds,alignClouds} from './cloudLayers.ts';
import SunCalc from 'suncalc';
import {cloudLayout,skyPalette,galaxyTexture} from './skyArt.ts';
import {PLANET_RADIUS,surfacePoint,localMeters,fromMeters,type Coordinate} from './planetGeometry';
import {WEATHER_URL,parseWeather,precipitation,skySample,type SkyMode,type Weather} from './weather';

// The weather clouds and the fixed boundary banks sample the same 3D density field.
export class WeatherSky {
 season:Season='summer';
 mode:SkyMode='live';
 waterSky={value:new THREE.Color()};
 waterHaze={value:new THREE.Color()};
 overcast={value:0};
 liveSnow=0;
 orbit={value:0};
 starOpacity=0;
 lightCycle={value:1};
 waterTime={value:0};
 bearing(){
  const d=(this.sun.visible?this.sun:this.moon).userData.direction as THREE.Vector3|undefined;
  return d?Math.atan2(-d.x,-d.z):0;
 }
 setMode(mode:SkyMode){
  this.mode=mode;
  this.lastAstronomy=0;
 }
 group=new THREE.Group();weather:Weather|null=null;controller=new AbortController();timer:ReturnType<typeof setInterval>;lastAstronomy=0;elapsed=0;dead=false;artNight=false;sunrise=0;sunset=0;nextRise=0;previousSet=0;solarDay='';
 dome:THREE.Mesh;stars:THREE.Points;clouds:THREE.InstancedMesh;precip=new GroundWeather();snowCover={value:0};sun:THREE.Mesh;moon:THREE.Mesh;
 ambient=new THREE.HemisphereLight('#fff8eb','#34495d',2.2);light=new THREE.DirectionalLight('#fff1ce',2);
 galaxy=galaxyTexture();noise=cloudNoise();border=new BorderClouds();banks=cloudLayer(bankCapacity,this.noise);
 sheet=orbitalClouds(this.noise,this.lightCycle);
 private cloudCover=-1;
 private windOffset=new THREE.Vector2();
 cloudSeeds=cloudLayout();dummy=new THREE.Object3D();reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 constructor(public scene:THREE.Scene,public renderer:THREE.WebGLRenderer,public onStatus:(s:string)=>void=()=>{}){
  const uniforms={orbit:this.orbit,cover:{value:0},middle:{value:new THREE.Color()},planetAxis:{value:new THREE.Vector3()},limb:{value:0},daylight:this.lightCycle,aurora:{value:0},auroraTime:{value:0},galaxyMap:{value:this.galaxy},starlight:{value:0},zenith:{value:new THREE.Color('#639fb7')},horizon:{value:new THREE.Color('#d5e3c8')},bodyDirection:{value:new THREE.Vector3(0,1,0)},glow:{value:new THREE.Color('#ffe5b1')},glowStrength:{value:.2}};
  this.dome=new THREE.Mesh(new THREE.SphereGeometry(2800,32,16),new THREE.ShaderMaterial({uniforms,side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',toneMapped:false,fragmentShader:`varying vec3 direction;
uniform sampler2D galaxyMap;
 uniform float aurora;
 uniform float auroraTime;
uniform float starlight;

uniform float orbit;

uniform vec3 middle;

uniform vec3 planetAxis;

uniform float limb;

uniform float daylight;
uniform float cover;

uniform vec3 zenith;
uniform vec3 horizon;
uniform vec3 bodyDirection;
uniform vec3 glow;
uniform float glowStrength;
void main(){vec3 ray=normalize(direction);

 float h=clamp(ray.y+.155,0.,1.);

 vec3 sky=mix(horizon,middle,smoothstep(.015,.225,h));

 sky=mix(sky,zenith,smoothstep(.14,.47,h));

 // The atmosphere thins into space at the angular radius of the current sphere.
 if(orbit>.001){
   float delta=max(0.,acos(clamp(dot(ray,planetAxis),-1.,1.))-limb);

   vec3 deep=mix(vec3(.008,.011,.059),vec3(.009,.028,.12),daylight);

   vec3 air=mix(vec3(.10,.24,.62),vec3(.10,.64,1.),daylight);

   vec3 space=deep+air*(.34*exp(-delta*9.)+.57*exp(-delta*38.));

   space+=vec3(.47,.88,1.)*exp(-delta*125.);

   sky=mix(sky,space,orbit);

 }
 // Only the high layer lives on the sky dome. The lower clouds still move in 3D.
 if(ray.y>.015 && ray.y<.55 && orbit<.999){
  float azimuth=atan(ray.x,-ray.z)/6.283185+.5;
  vec2 sheet=vec2(azimuth+auroraTime*.00065,ray.y*1.78);
  vec2 texel=floor(sheet*vec2(1536.,128.))/vec2(1536.,128.);
  float n=texture2D(galaxyMap,texel).g+.115*cover;
  float wisps=(.35*smoothstep(.565,.595,n)+.48*smoothstep(.61,.63,n)+.17*smoothstep(.68,.70,n));
  float fade=smoothstep(.015,.095,ray.y)*(1.-smoothstep(.27,.55,ray.y));
  vec3 cloudLight=mix(middle*.70,horizon*(1.08-.32*cover)+vec3(.09,.075,.05),smoothstep(.54,.68,n));
  sky=mix(sky,cloudLight,wisps*fade*(1.-orbit)*(.13+.74*daylight));
 }
 vec3 normal=normalize(vec3(.64,.7,.29));
vec3 axis=normalize(cross(vec3(0.,1.,0.),normal));
float latitude=asin(clamp(dot(ray,normal),-1.,1.));
float longitude=atan(dot(ray,cross(normal,axis)),dot(ray,axis));
vec2 uv=vec2(longitude/6.283185+.5,latitude/.8+.5);
float band=texture2D(galaxyMap,uv).r*(1.-smoothstep(.32,.4,abs(latitude)));
sky+=starlight*band*mix(vec3(.20,.26,.41),vec3(.37,.29,.32),.5+.5*cos(longitude))*mix(smoothstep(-.06,.24,ray.y),.58,orbit);
if(aurora>.001 && ray.y>.02){  float az=atan(ray.x,-ray.z),alt=asin(ray.y),t=auroraTime*.055;
  float north=1.-smoothstep(.65,1.58,abs(az));
  for(int i=0;
i<2;
i++){   float f=float(i),fold=sin(az*4.2+t+f*1.8)+.37*sin(az*9.1-t*1.3);
   float base=.17+.10*f+.058*fold+.09*az*az,above=alt-base;
   float beam=.48+.52*pow(.5+.5*sin(az*79.+fold*3.+t),2.);
   float curtain=smoothstep(-.025,.018,above)*exp(-max(above,0.)*(8.+2.*f));
   vec3 glowColor=mix(vec3(.06,.72,.39),vec3(.43,.16,.55),smoothstep(.04,.30,above));
   sky+=aurora*north*beam*curtain*glowColor*(.85-.25*f);
  } }float halo=pow(max(0.0,dot(ray,bodyDirection)),48.0)*glowStrength;
sky=mix(sky,glow,halo);
sky+=glow*glowStrength*(1.8*pow(max(dot(ray,bodyDirection),0.0),750.0)+0.4*pow(max(dot(ray,bodyDirection),0.0),110.0));
gl_FragColor=vec4(sky,1.0);

 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));this.dome.renderOrder=-10;this.group.add(this.dome);
  let seed=42;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const count=17500,positions=new Float32Array(count*3),colors=new Float32Array(count*3);
  const pole=new THREE.Vector3(.64,.7,.29).normalize(),along=new THREE.Vector3(0,1,0).cross(pole).normalize(),across=pole.clone().cross(along),v=new THREE.Vector3();
  for(let i=0;i<count;i++){
   const az=random()*Math.PI*2,field=i<4500;
   if(field){const y=random()*2-1,r=Math.sqrt(1-y*y);v.set(Math.cos(az)*r,y,Math.sin(az)*r);}
   else{
    const latitude=(random()+random()+random()-1.5)*.18;
    v.copy(along).multiplyScalar(Math.cos(az)).addScaledVector(across,Math.sin(az)).addScaledVector(pole,latitude).normalize();
   }
   v.multiplyScalar(2400).toArray(positions,i*3);
   const flux=field?.36+.64*random():.14+.50*random(),warm=random()>.76;
   colors.set([flux*(warm?1:.82),flux*(warm?.87:.9),flux*(warm?.73:1)],i*3);
  }
  const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));starGeo.setAttribute('color',new THREE.BufferAttribute(colors,3));
  this.stars=new THREE.Points(starGeo,new THREE.PointsMaterial({vertexColors:true,size:2.35,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));const starMaterial=this.stars.material as THREE.PointsMaterial;
  starMaterial.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nfloat magnitude=fract(sin(position.z*.031)*4375.32);').replace('gl_PointSize = size;', 'gl_PointSize = size*(.48+1.28*pow(magnitude,4.));');
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_particle_fragment>','#include <map_particle_fragment>\ndiffuseColor.a*=1.-smoothstep(.05,.51,length(gl_PointCoord-.5));');
  };this.group.add(this.stars);
  this.clouds=cloudLayer(64,this.noise);this.banks.renderOrder=1;this.clouds.renderOrder=2;
  scene.add(this.clouds,this.banks,this.sheet);
  this.sun=new THREE.Mesh(new THREE.SphereGeometry(76,48,32),new THREE.MeshBasicMaterial({color:'#CE3733',fog:false,toneMapped:false,depthTest:true,depthWrite:false}));const moonMaterial=new THREE.MeshBasicMaterial({color:'#FFFFFA',toneMapped:false,fog:false,depthTest:true,depthWrite:false});
  // Screen-directed celestial disks remain readable over the horizon at low orbit angles.
  moonMaterial.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z=gl_Position.w*0.99999;');};
  (this.sun.material as THREE.MeshBasicMaterial).onBeforeCompile=moonMaterial.onBeforeCompile;this.sun.renderOrder=-5;
  this.moon=new THREE.Mesh(new THREE.SphereGeometry(80,48,32),moonMaterial);this.moon.renderOrder=-5;this.group.add(this.sun,this.moon);
  scene.add(this.group,this.precip,this.ambient,this.light);scene.fog=new THREE.Fog('#c1d9df',1400,2900);
  this.light.castShadow=true;this.light.shadow.mapSize.set(1024,1024);Object.assign(this.light.shadow.camera,{left:-550,right:550,top:550,bottom:-550,near:1,far:2200});this.light.shadow.camera.updateProjectionMatrix();this.light.shadow.normalBias=.36;this.light.shadow.bias=-.00015;void this.refresh();this.timer=setInterval(()=>{if(!document.hidden)void this.refresh();},15*60000);document.addEventListener('visibilitychange',this.visibility);
 }
 visibility=()=>{if(!document.hidden&&(!this.weather||Date.now()-this.weather.time>15*60000))void this.refresh();};
 async refresh(){this.onStatus(this.weather?'날씨 갱신 중':'날씨 연결 중');try{const response=await fetch(WEATHER_URL,{signal:AbortSignal.any([this.controller.signal,AbortSignal.timeout(10000)])});if(!response.ok)throw Error('weather');const weather=parseWeather(await response.json());if(!weather)throw Error('weather');if(this.dead)return;this.weather=weather;this.lastAstronomy=0;this.onStatus('서울 날씨 · '+new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hour12:false}).format(weather.time));}catch{if(!this.dead)this.onStatus(this.weather?'날씨 갱신 지연 · 마지막 정보':'날씨 연결 안 됨 · 시간만 반영');}}
 update(dt:number,camera:THREE.PerspectiveCamera,center:Coordinate,elevation:(p:Coordinate)=>number=()=>0,radius=PLANET_RADIUS,groundHeight=elevation,globeView=false,frame?:{origin:Coordinate;world:THREE.Group}){this.elapsed+=dt;this.group.position.set(0,-PLANET_RADIUS,0);const now=Date.now();if(this.weather&&now-this.weather.time>90*60000){this.weather=null;this.lastAstronomy=0;this.onStatus('날씨 갱신 필요 · 시간만 반영');}
  const {time,weather}=skySample(this.mode,now,this.weather);
  if(now-this.lastAstronomy>250){
   this.lastAstronomy=now;
   const date=this.mode==='sunset'?SunCalc.getTimes(new Date(time),37.5665,126.978).sunset:new Date(time);
   const sun=SunCalc.getPosition(date,37.5665,126.978),moon=SunCalc.getMoonPosition(date,37.5665,126.978),cloud=weather?.cloud??.25,palette=skyPalette(sun.altitude,cloud,this.season),{day,dusk,top,horizon}=palette;
   const direction=(az:number,alt:number)=>new THREE.Vector3(-Math.sin(az)*Math.cos(alt),Math.sin(alt),Math.cos(az)*Math.cos(alt));this.sun.position.copy(direction(sun.azimuth,sun.altitude).multiplyScalar(2300));
   // Keep astronomical azimuth and lighting. Fit the symbolic disks into the low sky.
   const diskHeight=(alt:number)=>.078+.067*Math.max(0,Math.sin(alt));
   this.sun.userData.direction=direction(sun.azimuth,diskHeight(sun.altitude));
   this.moon.userData.direction=direction(moon.azimuth,diskHeight(moon.altitude));
   this.sun.visible=sun.altitude>-.03;this.moon.position.copy(direction(moon.azimuth,moon.altitude).multiplyScalar(2300));this.artNight=day<.25;this.moon.visible=!this.sun.visible;
   const material=this.dome.material as THREE.ShaderMaterial;material.uniforms.cover.value=cloud;material.uniforms.middle.value.copy(palette.middle);this.lightCycle.value=day;material.uniforms.starlight.value=(1-THREE.MathUtils.smoothstep(sun.altitude,-.23,-.055))*(1-cloud*.96);material.uniforms.aurora.value=auroraNight(time)?material.uniforms.starlight.value:0;material.uniforms.zenith.value.copy(top);material.uniforms.horizon.value.copy(horizon);material.uniforms.bodyDirection.value.copy(day>.25?this.sun.position:this.moon.position).normalize();material.uniforms.glow.value.copy(new THREE.Color('#bad7eb').lerp(palette.light,day));material.uniforms.glowStrength.value=(.12+day*.18+dusk*.25)*(1-cloud);
   this.waterSky.value.copy(palette.middle);this.waterHaze.value.copy(horizon);this.overcast.value=cloud;
   this.renderer.setClearColor(top);(this.scene.fog as THREE.Fog).color.copy(horizon).lerp(palette.middle,.57);this.ambient.color.copy(palette.ambient);this.ambient.groundColor.copy(palette.ground);this.ambient.intensity=1.65-day*.38;
   this.light.color.copy(palette.light);this.light.intensity=.61+day*2.57*(1-cloud*.83);this.light.position.copy(day>.25?direction(sun.azimuth,Math.max(.12,sun.altitude)):direction(moon.azimuth,Math.max(.22,moon.altitude))).multiplyScalar(1000);
   this.banks.material.color.copy(palette.cloud);this.banks.material.color.multiplyScalar(.53+day*.47);(this.clouds.material as THREE.MeshBasicMaterial).color.copy(this.banks.material.color);this.starOpacity=(1-THREE.MathUtils.smoothstep(sun.altitude,-.2,-.04))*(1-cloud*.65)*.95;
  }
  const cameraRadius=camera.position.distanceTo(this.group.position);this.group.scale.setScalar(Math.max(1,cameraRadius/1500));const fog=this.scene.fog as THREE.Fog;const orbitDistance=Math.max(0,cameraRadius-1500);
  fog.near=550+orbitDistance;fog.far=fog.near+2450+orbitDistance*3;
  // Translate the sky with the observer while preserving geographic azimuth and altitude.
  this.dome.position.copy(camera.position).sub(this.group.position).divideScalar(this.group.scale.x);this.stars.position.copy(this.dome.position);
  const skyMaterial=this.dome.material as THREE.ShaderMaterial;
  for(const body of [this.sun,this.moon]){
   const direction=body.userData.direction as THREE.Vector3|undefined;
   if(direction)body.position.copy(direction).multiplyScalar(2300).add(this.dome.position);
  }
  const activeDirection=(this.sun.visible?this.sun:this.moon).userData.direction;
  if(activeDirection)skyMaterial.uniforms.bodyDirection.value.copy(activeDirection);
  const u=skyMaterial.uniforms;
  u.planetAxis.value.set(0,-radius,0).sub(camera.position);
  const toCore=u.planetAxis.value.length();
  u.planetAxis.value.normalize();
  u.limb.value=Math.asin(Math.min(1,(radius+45)/toCore));
  u.orbit.value=THREE.MathUtils.smoothstep(toCore/radius,1.40,3.1);
  const stars=this.stars.material as THREE.PointsMaterial;
  stars.opacity=Math.max(this.starOpacity,.82*u.orbit.value);
  this.stars.visible=stars.opacity>.001;
  const wind=weather?.direction??.7,speed=this.reduced?0:Math.max(2,weather?.wind??3);
  this.windOffset.x+=Math.sin(wind)*speed*dt;
  this.windOffset.y+=Math.cos(wind)*speed*dt;
  const target=weather?.cloud??.25;
  this.cloudCover=this.cloudCover<0||this.reduced?target:THREE.MathUtils.lerp(this.cloudCover,target,1-Math.exp(-dt*2.2));
  const distance=Math.hypot(camera.position.x,camera.position.z);
  const wide=THREE.MathUtils.smoothstep(distance,490,1860);
  const space=THREE.MathUtils.smoothstep(distance,1550,3650);
  const band=this.sheet.material.uniforms;
  const shellHeight=THREE.MathUtils.lerp(380,850,THREE.MathUtils.smoothstep(toCore-radius,650,2100));
  this.sheet.position.set(0,-radius,0);
  this.sheet.scale.setScalar(radius+shellHeight);
  band.amount.value=wide*(.76+.24*space)*THREE.MathUtils.smoothstep(toCore-radius-shellHeight,0,190);
  this.sheet.visible=band.amount.value>0;
  band.cover.value=this.cloudCover;
  band.sunward.value.copy(this.light.position).normalize();
  alignClouds(this.sheet,frame?.origin??center,radius,frame?.world.quaternion);
  // All sky layers surround the same globe; geographic anchors retain cloud parallax.
  const offset=localMeters(center,{longitude:126.978,latitude:37.5665}),wrap=(n:number)=>((n+1300)%2600+2600)%2600-1300;

  const budget=12+this.cloudCover*21;
  let count=0;
  for(let i=0;i<Math.ceil(budget);i++){
   const c=this.cloudSeeds[i],x=wrap(c.x-offset.x+this.windOffset.x),z=wrap(c.z-offset.z+this.windOffset.y);
   const outer=Math.max(Math.abs(x),Math.abs(z));
   const delay=(i*.618034)%1;
   const fade=(1-THREE.MathUtils.smoothstep(outer,1010+delay*90,1300))
    *(1-THREE.MathUtils.smoothstep(distance,780+delay*620,1720+delay*600))
    *THREE.MathUtils.smoothstep(budget-i,0,1);
   if(fade<.005)continue;
   this.dummy.position.copy(surfacePoint(x,z,c.y+elevation(fromMeters(x,z,center)),radius));
   this.dummy.rotation.y=c.angle;
   const size=c.size*(.72+.22*this.cloudCover)*fade;
   this.dummy.scale.set(size,size*(.29+c.stretch*.09),size*(.62+c.stretch*.16));
   this.dummy.updateMatrix();this.clouds.setMatrixAt(count,this.dummy.matrix);
   this.clouds.geometry.getAttribute('cloudSeed').setX(count++,(i+1)*.618034);
  }
  this.clouds.count=count;this.clouds.instanceMatrix.needsUpdate=true;
  this.clouds.geometry.getAttribute('cloudSeed').needsUpdate=true;
  this.border.update(this.banks,center,radius,elevation,this.dummy,u.orbit.value);
  // Suppress all particles from the first frame of a globe request. Keep
  // them off while zooming back through space, even after a weather change.
  const kind=globeView||u.orbit.value>0?'none':precipitation(weather);
  this.liveSnow=snowAmount(this.liveSnow,dt,precipitation(this.weather)==='snow');
  this.snowCover.value=this.mode==='live'?this.liveSnow:this.mode==='snow'?.91:0;
  this.waterTime.value=this.reduced?0:this.elapsed;
  if(!this.reduced)skyMaterial.uniforms.auroraTime.value=this.elapsed;
  this.precip.update(dt,kind,center,groundHeight,radius,this.reduced,camera,weather?.rain??0);
 }
 destroy(){this.dead=true;this.controller.abort();clearInterval(this.timer);document.removeEventListener('visibilitychange',this.visibility);for(const root of [this.group,this.clouds,this.banks,this.sheet]){root.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points){if(o instanceof THREE.InstancedMesh)o.dispose();o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});this.scene.remove(root);}this.sheet.material.uniforms.cityMask.value.dispose();this.precip.dispose();this.galaxy.dispose();this.noise.dispose();this.scene.remove(this.ambient,this.light);}
}