import * as THREE from 'three';
import {seoulBoundary} from '../../../packages/contracts/seoul-boundary.ts';
import {inSeoul} from '../../../packages/contracts/seoul.ts';
import {fromMeters,localMeters,surfacePoint,type Coordinate} from './planetGeometry.ts';

// A periodic density field sampled in three dimensions. The shape and lighting
// are integrated along each viewing ray, including when the camera enters fog.
export function cloudNoise(){
 const size=48,voxels=new Uint8Array(size**3);
 function octave(x:number,y:number,z:number,period:number){
  const coord=(a:number)=>{const n=a*period/size,i=Math.floor(n),f=n-i;return [i%period,(i+1)%period,f*f*(3-2*f)];};
  const [a,b,u]=coord(x),[c,d,v]=coord(y),[e,f,w]=coord(z);
  const hash=(x:number,y:number,z:number)=>{let h=Math.imul(x+17,374761393)^Math.imul(y+41,668265263)^Math.imul(z+19,1274126177);h=Math.imul(h^(h>>>13),2246822519);return ((h^(h>>>16))>>>0)/4294967295;};
  const mix=(x:number,y:number,t:number)=>x+(y-x)*t;
  const slice=(z:number)=>mix(mix(hash(a,c,z),hash(b,c,z),u),mix(hash(a,d,z),hash(b,d,z),u),v);
  return mix(slice(e),slice(f),w);
 }
 for(let z=0;z<size;z++)for(let y=0;y<size;y++)for(let x=0;x<size;x++)
  voxels[x+size*(y+size*z)]=255*(octave(x,y,z,4)*.57+octave(x,y,z,8)*.29+octave(x,y,z,16)*.14);
 const map=new THREE.Data3DTexture(voxels,size,size,size);
 map.format=THREE.RedFormat;map.wrapS=map.wrapT=map.wrapR=THREE.RepeatWrapping;
 map.minFilter=map.magFilter=THREE.LinearFilter;map.needsUpdate=true;return map;
}

export function cloudLayer(capacity:number,noise:THREE.Data3DTexture){
 const geometry=new THREE.BoxGeometry(1,1,1);
 const seeds=new THREE.InstancedBufferAttribute(new Float32Array(capacity),1);
 for(let i=0;i<capacity;i++)seeds.setX(i,(i+1)*.618034);
 geometry.setAttribute('cloudSeed',seeds);
 const material=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide});
 material.forceSinglePass=true;
 material.onBeforeCompile=shader=>{
  shader.uniforms.cloudNoise={value:noise};
  shader.vertexShader='varying vec3 rayOrigin; varying vec3 rayFace; varying float seed; attribute float cloudSeed;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   rayOrigin=(inverse(modelMatrix*instanceMatrix)*vec4(cameraPosition,1.)).xyz;
   rayFace=position; seed=cloudSeed;`);
  shader.fragmentShader='varying vec3 rayOrigin; varying vec3 rayFace; varying float seed; uniform highp sampler3D cloudNoise;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   bool inside=all(lessThan(abs(rayOrigin),vec3(.5)));
   if(inside==gl_FrontFacing) discard;
   vec3 ray=normalize(rayFace-rayOrigin);
   vec3 inv=mix(vec3(-1.),vec3(1.),step(vec3(0.),ray))/max(abs(ray),vec3(.000001));
   vec3 a=(-.5-rayOrigin)*inv,b=(.5-rayOrigin)*inv;
   vec3 lo=min(a,b),hi=max(a,b);
   float start=max(0.,max(lo.x,max(lo.y,lo.z))),end=min(hi.x,min(hi.y,hi.z));
   float stepSize=(end-start)/18.;
   if(stepSize<=0.)discard;
   vec3 offset=fract(vec3(seed,seed*1.73,seed*.37));
   float transmittance=1.;vec3 light=vec3(0.);
   for(int i=0;i<18;i++){
    vec3 p=rayOrigin+ray*(start+(float(i)+.5)*stepSize);
    vec3 cell=floor(p*vec3(24.,10.,20.)+.5)/vec3(24.,10.,20.);
    p=mix(p,cell,.28);
    vec3 uv=p*vec3(1.08,.73,1.03)+offset;
    float n=texture(cloudNoise,uv).r*.77+texture(cloudNoise,uv*2.36+.17).r*.23;
    float shell=1.-dot(p*vec3(1.95,2.02,2.),p*vec3(1.95,2.02,2.));
    float density=smoothstep(.03,.47,shell+(n-.53)*2.8)*smoothstep(.00,.15,.5-max(abs(p.x),max(abs(p.y),abs(p.z))));
    if(density<=0.)continue;
    float absorbed=1.-exp(-density*stepSize*5.6);
    vec3 towardsLight=vec3(-.11,.16,.06);
    float sunNoise=texture(cloudNoise,uv+towardsLight).r;
    vec3 samplePos=(p+towardsLight)*2.;
    float shadow=smoothstep(-.1,.8,1.-dot(samplePos,samplePos)+(sunNoise-.53)*2.8);
    float lit=clamp(.92-.60*shadow+.39*p.y-.21*p.x+.8*(.55-n),0.,1.);
    lit=mix(lit,floor(lit*4.+.5)*.25,.9);
    light+=transmittance*absorbed*mix(vec3(.33,.50,.78),vec3(1.48,1.38,1.21),lit);
    transmittance*=1.-absorbed;
   }
   float alpha=1.-transmittance;
   if(alpha<.003)discard;
   diffuseColor.rgb*=light/alpha;diffuseColor.a*=alpha*mix(.08,1.,smoothstep(.18,.85,start));
  `);
 };
 geometry.computeBoundingSphere();
 const mesh=new THREE.InstancedMesh(geometry,material,capacity);
 mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0;return mesh;
}

export const gridOrigin={longitude:126.978,latitude:37.5665},spacing=540,reach=6;
const outerReach=8;
export const bankCapacity=(reach*2+1)**2+(outerReach*2+1)**2;
const up=new THREE.Vector3(0,1,0),radial=new THREE.Vector3();
export class BorderClouds{
 private tile='';
 private anchors:{coordinate:Coordinate;width:number;height:number;lift:number;outer?:boolean}[]=[];
 update(mesh:THREE.InstancedMesh,center:Coordinate,radius:number,elevation:(c:Coordinate)=>number,dummy:THREE.Object3D,orbit=0){
  const {x,z}=localMeters(center,gridOrigin),ix=Math.round(x/spacing),iz=Math.round(z/spacing);
  const tile=[ix,iz,orbit>0].join(',');
  if(this.tile!==tile){
   this.tile=tile;this.anchors=[];
   for(let row=iz-reach;row<=iz+reach;row++)for(let col=ix-reach;col<=ix+reach;col++){
    const a=Math.sin(col*73+row*31),b=Math.cos(col*23-row*83);
    const coordinate=fromMeters((col+.16*a)*spacing,(row+.16*b)*spacing,gridOrigin);
    if(!inSeoul(coordinate))this.anchors.push({coordinate,width:1220+225*a,height:400+130*b,lift:95+55*a});
   }
   // A second, coarser ring covers the visible hemisphere at globe scale.
   if(orbit>0){
    const cx=Math.round(ix/2),cz=Math.round(iz/2);
    for(let j=cz-outerReach;j<=cz+outerReach;j++)for(let i=cx-outerReach;i<=cx+outerReach;i++){
     const a=Math.cos(i*17-j*47),b=Math.sin(i*53+j*31);
     const coordinate=fromMeters((i+.15*a)*spacing*2,(j+.15*b)*spacing*2,gridOrigin);
     if(a>-.35&&!inSeoul(coordinate))this.anchors.push({coordinate,width:1780+350*b,height:520+120*a,lift:172+70*b,outer:true});
    }
   }
  }
  let count=0;
  for(const bank of this.anchors){
   const offset=localMeters(bank.coordinate,center);
   const distance=Math.hypot(offset.x,offset.z);
   const limit=bank.outer?spacing*2*outerReach:spacing*reach;
   const edge=1-THREE.MathUtils.smoothstep(distance,limit*.73,limit);
   const delay=.18*(.5+.5*Math.sin(bank.width));
   const fade=edge*(bank.outer?THREE.MathUtils.smoothstep(orbit,delay,.92)*THREE.MathUtils.smoothstep(distance,1850,3100):1-orbit*.29);
   if(fade<.01||distance>(bank.outer?spacing*2*outerReach:spacing*reach))continue;
   dummy.position.copy(surfacePoint(offset.x,offset.z,elevation(bank.coordinate)+bank.lift,radius));
   radial.copy(dummy.position);radial.y+=radius;
   dummy.quaternion.setFromUnitVectors(up,radial.normalize());
   dummy.rotateY(bank.width*.017);
   dummy.scale.set(bank.width,bank.height,bank.width*.85).multiplyScalar(fade);
   const seed=mesh.geometry.getAttribute("cloudSeed");seed.setX(count,bank.width*.021);seed.needsUpdate=true;dummy.updateMatrix();mesh.setMatrixAt(count++,dummy.matrix);
  }
  mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
 }
}

// Rasterize the same city polygon as the terrain once. One texel is 100 m.
// The texture runs east along x and south along z, just like localMeters.
const maskSpan=44800;
export function cityCloudMask(){
 const size=448,scale=size/maskSpan,data=new Uint8Array(size*size);
 const ring=seoulBoundary.coordinates[0].map(([longitude,latitude])=>{
  const {x,z}=localMeters({longitude,latitude},gridOrigin);
  return {x:size/2+x*scale,z:size/2+z*scale};
 });
 for(let row=0;row<size;row++){
  const z=row+.5,crossings:number[]=[];
  for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i];
   if((a.z>z)!==(b.z>z))crossings.push(a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z));
  }
  crossings.sort((a,b)=>a-b);
  for(let i=0;i+1<crossings.length;i+=2){
   data.fill(255,row*size+Math.ceil(crossings[i]-.5),row*size+Math.ceil(crossings[i+1]-.5));
  }
 }
 const texture=new THREE.DataTexture(data,size,size,THREE.RedFormat);
 texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
 return texture;
}

// Use the terrain's exact origin and orientation between coordinate rebases.
export function alignClouds(layer:ReturnType<typeof orbitalClouds>,origin:Coordinate,radius:number,rotation?:THREE.Quaternion){
 const offset=localMeters(origin,gridOrigin);
 const u=layer.material.uniforms;
 u.originMeters.value.set(offset.x,offset.z);
 u.longScale.value=Math.cos(gridOrigin.latitude*Math.PI/180)/Math.cos(origin.latitude*Math.PI/180);
 u.surfaceRadius.value=radius;
 if(rotation)layer.quaternion.copy(rotation);else layer.quaternion.identity();
}

export function orbitalClouds(noise:THREE.Data3DTexture,daylight:{value:number}){
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:false,
  uniforms:{volume:{value:noise},daylight,amount:{value:0},cover:{value:0},
   cityMask:{value:cityCloudMask()},mapSpan:{value:maskSpan},originMeters:{value:new THREE.Vector2()},
   longScale:{value:1},surfaceRadius:{value:1},sunward:{value:new THREE.Vector3()}},
  vertexShader:`varying vec3 direction,radial,eye;
   void main(){
    direction=position;
    radial=mat3(modelMatrix)*position;
    vec3 viewRay=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    eye=transpose(mat3(modelMatrix))*viewRay;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform highp sampler3D volume;
   uniform vec3 sunward;
   uniform sampler2D cityMask;
   uniform vec2 originMeters;
   uniform float surfaceRadius,longScale,mapSpan;
   uniform float daylight,amount,cover;
   varying vec3 direction,radial,eye;
   float field(vec3 p){return texture(volume,p).r;}
   void main(){
    vec3 n=normalize(direction);
    // Trace through the high shell to the ground. Continue the projection
    // past the tangent so the texture never folds back along the limb.
    vec3 ray=normalize(eye);
    float facing=dot(n,ray);
    float r=length(radial);
    float disc=surfaceRadius*surfaceRadius-r*r*(1.-facing*facing);
    float depth=disc*inversesqrt(max(.045*surfaceRadius*surfaceRadius,abs(disc)));
    n=normalize(n*r-ray*(r*facing-depth));
    // Inverse of surfacePoint. Neither the zoom nor the camera heading
    // changes the noise coordinates at a given longitude and latitude.
    float horizontal=length(n.xz);
    vec2 metres=originMeters+n.xz*vec2(longScale,1.)*
      (surfaceRadius*atan(horizontal,n.y)/max(horizontal,.000001));
    float insideCity=texture2D(cityMask,.5+metres/mapSpan).r;
    vec3 q=vec3(metres.x/4200.,1.17,metres.y/4200.);
    vec3 warp=vec3(field(q+.23),field(q.yzx+.42),field(q.zxy+.78))-.5;
    vec3 flow=q+warp*.34;
    flow.y+=.17*sin(4.*flow.x+2.7*flow.z);
    vec3 p=flow*vec3(.76,1.95,.88);
    float broad=field(p);
    float ridge=.55*broad+.25*field(p*2.4)+.14*field(q*5.6)+.06*field(q*12.);
    float threshold=mix(.594,.485,cover);
    float alpha=smoothstep(threshold-.052,threshold+.092,ridge);
    float veil=smoothstep(threshold-.13,threshold+.015,ridge)*.14;
    float limb=smoothstep(.06,.53,facing);
    float lit=clamp(.59+.28*dot(normalize(radial),sunward)+.8*(broad-field(p+sunward*.06)),0.,1.);
    vec3 base=mix(vec3(.16,.24,.42),vec3(.64,.77,.88),daylight);
    vec3 high=mix(vec3(.64,.76,.97),vec3(1.,.99,.95),daylight);
    gl_FragColor=vec4(mix(base,high,lit),limb*amount*(.74*alpha+veil)*mix(1.,.17,insideCity));
    #include <colorspace_fragment>
   }`
 });
 const layer=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),material);
 layer.renderOrder=3;layer.visible=false;
 return layer;
}
