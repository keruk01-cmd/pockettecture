import * as THREE from 'three';
import type {ScenicPart} from './scenicParts.ts';

type Focus={value:THREE.Vector3};
function revealAvatar(shader:Parameters<THREE.Material['onBeforeCompile']>[0],focus?:Focus){
 if(!focus)return;
 shader.uniforms.avatarView=focus;
 // vViewPosition points from the surface to the eye. Only soften foreground
 // fragments along the line of sight to a nearby GPS character.
 shader.fragmentShader='uniform vec3 avatarView;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  if(avatarView.z>0.&&vViewPosition.z<avatarView.z-1.){
   vec2 delta=vViewPosition.xy*(avatarView.z/vViewPosition.z)-avatarView.xy;
   float mask=1.-smoothstep(5.,15.,length(delta*vec2(1.38,1.)));
   float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
   if(grain<mask*.92)discard;
  }
  #include <opaque_fragment>`);
}

// Lighting tags describe surfaces of the existing instanced mesh.
// Buildings get lit windows, rail edges get warm dots and piers get cool uplight.
export function lightKind(p:ScenicPart){
 if(!p.pieceId)return 1;
 if(p.pieceId==='PT-122')return 0;
 if(p.width===1.1&&p.height===1.6)return 2;
 if(p.depth===4&&p.height>=2)return 3;
 return 4;
}
export function lightCity(mesh:THREE.InstancedMesh<THREE.BoxGeometry,THREE.MeshStandardMaterial>,
 parts:ScenicPart[],daylight:{value:number},focus?:Focus){
 const tags=new Float32Array(parts.length*2);
 parts.forEach((part,i)=>{
  tags[2*i]=lightKind(part);
  tags[2*i+1]=(part.width*7.1+part.depth*5.3+part.angle*23.6)%83;
 });
 mesh.geometry.setAttribute('lampTag',new THREE.InstancedBufferAttribute(tags,2));
 mesh.material.onBeforeCompile=shader=>{
  shader.uniforms.daylight=daylight;
  const vary='varying vec2 lamp; varying vec3 facade;\n';
  shader.vertexShader='attribute vec2 lampTag;\n'+vary+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   float across=mix(span.x,span.z,abs(normal.x));
   float u=mix(position.x,position.z,abs(normal.x));
   facade=vec3((u+.5)*max(1.,floor(across/3.8)),(position.y+.5)*max(1.,floor(span.y/3.6)),position.z);
   lamp=lampTag;
   if(abs(normal.y)>.5&&lamp.x==1.)lamp.x=0.;`);
  shader.fragmentShader='uniform float daylight;\n'+vary+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float night=1.-smoothstep(.04,.7,daylight);
   if(night>0.&&lamp.x>.5){
    vec3 warm=vec3(1.,.47,.096);
    vec3 ice=vec3(.19,.54,1.);
    if(lamp.x<1.5){
     vec2 flatId=floor(facade.xy);
     float seed=fract(52.982*fract(dot(flatId+lamp.y,vec2(.06711,.00584))));
     vec2 size=abs(fract(facade.xy)-.5);
     vec2 pane=1.-smoothstep(vec2(.18,.22),vec2(.29,.31),size);
     float fogging=1.-smoothstep(.44,1.2,max(fwidth(facade.x),fwidth(facade.y)));
     vec3 windowLight=mix(warm,vec3(.59,.81,1.),step(.82,seed));
     outgoingLight+=night*windowLight*mix(.004,step(.65,seed)*(.004+.062*pane.x*pane.y)*seed,fogging);
    }else if(lamp.x<2.5){
     float pool=1.-smoothstep(.0,.32,abs(facade.z));
     outgoingLight+=night*(warm*(pool*pool*.84+2.6*(1.-smoothstep(.035,.092,abs(facade.z))))+ice*.085);
    }else if(lamp.x<3.5){
     outgoingLight+=night*mix(ice,warm,.25)*(.09+.55*pow(1.-clamp(facade.y*.2,0.,1.),3.));
    }else{
     outgoingLight+=night*vec3(.038,.063,.15);
    }
   }
   #include <opaque_fragment>`);
  revealAvatar(shader,focus);
 };
}

// Shade only the target meshes. Shared materials (including animated joints)
// get one hook per scene, without adding lights to the streets or the water.
export function lightCollectible(root:THREE.Object3D,daylight:{value:number},focus?:Focus){
 lightSubject(root,daylight,'building',focus);
}
export function lightDiscoveries(root:THREE.Object3D,daylight:{value:number}){
 lightSubject(root,daylight,'discovery');
}
function lightSubject(root:THREE.Object3D,daylight:{value:number},kind:'building'|'discovery',focus?:Focus){
 const discovery=kind==='discovery';
 const seen=new Set<THREE.Material>();
 root.traverse(o=>{
  if(!(o instanceof THREE.Mesh))return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(seen.has(m)||!(m instanceof THREE.MeshStandardMaterial||m instanceof THREE.MeshLambertMaterial))continue;
   seen.add(m);
   const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.onBeforeCompile=(shader,renderer)=>{
    previous.call(m,shader,renderer);
    shader.uniforms.collectibleDay=daylight;
    shader.fragmentShader='uniform float collectibleDay;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float accent=1.-smoothstep(.03,.64,collectibleDay);
      if(accent>0.){
       // Lift midtones while leaving black eyes, markings and recesses dark.
       vec3 paint=max(diffuseColor.rgb,vec3(0.));
       float pigment=max(max(paint.r,paint.g),paint.b);
       float tint=smoothstep(.012,.080,pigment);
       // Use a common gain for all channels so red columns and blue tiles
       // retain their colour even on the shaded side of a building.
       paint*=mix(1.,inversesqrt(max(.045,pigment)),tint*.45);
       float key=max(0.,dot(normal,vec3(.48,.74,.47)));
       float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       vec3 warm=${discovery?'vec3(1.,.93,.81)':'vec3(1.,.80,.56)'};
       vec3 cool=vec3(.53,.76,1.);
       vec3 fill=paint*(warm*(.24+.53*key)+cool*(.08+.12*edge));
       fill+=cool*(edge*edge*.043*tint);
       // Nearby lamps already illuminate pale stone and snow.
       outgoingLight+=accent*fill*${discovery?'1.0':'.76'}/(1.+outgoingLight);
      }
      #include <opaque_fragment>`);
    revealAvatar(shader,focus);
   };
   m.customProgramCacheKey=()=>key+'-night-v2-'+kind+(focus?'-focus':'');
   m.needsUpdate=true;
  }
 });
}
