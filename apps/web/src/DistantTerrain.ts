import {gridOrigin} from './cloudLayers.ts';
import {terrainColor} from './elevationPalette.ts';
import {OUTSIDE_SEOUL_LAND} from './pixelateStyle.ts';
import {inSeoul} from '../../../packages/contracts/seoul.ts';
import * as THREE from 'three';
import {fromMeters,localMeters,surfacePoint,type Coordinate} from './planetGeometry.ts';
import type {Terrain} from './terrain.ts';
// Keep the low haze below the clouds fixed to geographic coordinates too.
export function anchorHaze(geometry:THREE.BufferGeometry,points:{x:number;z:number}[],origin:Coordinate){
 const offset=localMeters(origin,gridOrigin);
 const scale=Math.cos(gridOrigin.latitude*Math.PI/180)/Math.cos(origin.latitude*Math.PI/180);
 const coordinates=new Float32Array(points.length*2);
 for(let i=0;i<points.length;i++){
  coordinates[i*2]=offset.x+scale*points[i].x;
  coordinates[i*2+1]=offset.z+points[i].z;
 }
 geometry.setAttribute('hazeMeters',new THREE.BufferAttribute(coordinates,2));
}
// The same DEM and spherical projection as the foreground, at a lower mesh resolution.
// Depth separation comes only from scene fog; no backdrop silhouettes or invented peaks.
export class DistantTerrain extends THREE.Mesh<THREE.PlaneGeometry,THREE.MeshLambertMaterial>{
 snowCover={value:0};
 private samples:{x:number;z:number;height:number}[]=[];private outside:boolean[]=[];
 constructor(orbit={value:0},daylight={value:1},noise?:THREE.Data3DTexture){super(new THREE.PlaneGeometry(48000,48000,128,128),new THREE.MeshLambertMaterial({color:'#ffffff',vertexColors:true,side:THREE.DoubleSide}));this.visible=false;geographicFog(this.material,this.snowCover,false,orbit,daylight,noise);}
 refresh(terrain:Terrain,origin:Coordinate,patch:{x:number;z:number}[],radius:number){
  if(!terrain.grid){this.visible=false;return;}this.visible=true;
  const minX=Math.min(...patch.map(p=>p.x)),maxX=Math.max(...patch.map(p=>p.x)),minZ=Math.min(...patch.map(p=>p.z)),maxZ=Math.max(...patch.map(p=>p.z));
  const uv=this.geometry.getAttribute('uv'),outsideSeoul=new Float32Array(uv.count),colors=new Float32Array(uv.count*3),meters=new Float32Array(uv.count);
  const rgb=[0,0,0],tint=new THREE.Color();
  this.samples=Array.from({length:uv.count},(_,i)=>{const x=(uv.getX(i)-.5)*48000,z=(.5-uv.getY(i))*48000;this.outside[i]=x<minX||x>maxX||z<minZ||z>maxZ;const c=fromMeters(x,z,origin),height=terrain.height(c);outsideSeoul[i]=inSeoul(c)?0:1;terrainColor(meters[i]=height/terrain.multiplier,rgb,tint).toArray(colors,i*3);return {x,z,height:height-3};});
  anchorHaze(this.geometry,this.samples,origin);
  this.geometry.setAttribute('terrainMeters',new THREE.BufferAttribute(meters,1));this.geometry.setAttribute('outsideSeoul',new THREE.BufferAttribute(outsideSeoul,1));this.geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));this.project(radius);
 }
 rebase(old:Coordinate,next:Coordinate){const delta=localMeters(old,next),xScale=Math.cos(next.latitude*Math.PI/180)/Math.cos(old.latitude*Math.PI/180);
  for(const p of this.samples){p.x=p.x*xScale+delta.x;p.z+=delta.z;}}
 project(radius:number){const pos=this.geometry.getAttribute('position'),valid:boolean[]=[],distances=new Float32Array(pos.count);this.samples.forEach((p,i)=>{distances[i]=Math.hypot(p.x,p.z);const point=surfacePoint(p.x,p.z,p.height,radius);pos.setXYZ(i,point.x,point.y,point.z);valid[i]=Math.hypot(p.x,p.z)<radius*Math.PI*.85;});
  const indices:number[]=[];for(let y=0;y<128;y++)for(let x=0;x<128;x++){const a=y*129+x,b=a+1,c=a+129,d=c+1;if([a,b,c,d].every(i=>valid[i])&&[a,b,c,d].some(i=>this.outside[i]))indices.push(a,c,b,b,c,d);}
  this.geometry.setAttribute('geographicDistance',new THREE.BufferAttribute(distances,1));this.geometry.setIndex(indices);pos.needsUpdate=true;this.geometry.computeVertexNormals();this.geometry.computeBoundingSphere();
 }
}

export function geographicFog(material:THREE.MeshLambertMaterial,snow={value:0},near=false,orbit={value:0},daylight={value:1},noise?:THREE.Data3DTexture){
 material.onBeforeCompile=shader=>{
  shader.uniforms.snowCover=snow;
  shader.uniforms.orbit=orbit;
  shader.uniforms.bankDay=daylight;
  shader.uniforms.bankNoise={value:noise};
  shader.uniforms.outsideLand={value:new THREE.Color(OUTSIDE_SEOUL_LAND)};
  shader.vertexShader='varying vec3 bankPoint; attribute vec2 hazeMeters; attribute float terrainMeters; varying float meters; attribute float outsideSeoul; varying float borderHaze; attribute float geographicDistance; varying float terrainDistance;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbankPoint=vec3(hazeMeters.x,terrainMeters,hazeMeters.y); meters=terrainMeters; terrainDistance=geographicDistance; borderHaze=outsideSeoul;');
  shader.fragmentShader='uniform highp sampler3D bankNoise; uniform float bankDay; varying vec3 bankPoint; uniform float orbit; uniform vec3 outsideLand; uniform float snowCover; varying float meters; varying float borderHaze; varying float terrainDistance;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float outsideWeight=smoothstep(0.,1.,borderHaze);
    float cover=snowCover*(.43+.54*smoothstep(35.,480.,meters))*(1.-borderHaze);
    ${near?'cover*=1.-max(surfaceMask.b,surfaceMask.r*.72)*surfaceMask.a;':''}
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.92,.98),clamp(cover,0.,1.));
    diffuseColor.rgb=mix(diffuseColor.rgb,outsideLand,outsideWeight);`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`#ifdef USE_FOG
    // At orbital distances, use the limb for depth instead of washing out the city.
    float distanceHaze=clamp(1.-exp(-pow(terrainDistance/1400.,1.28)),0.,.89)*(1.-.83*orbit);
    float edge=1.-max(0.,dot(normalize(vViewPosition),normal));
    float terminator=smoothstep(-.25,.74,dot(normal,normalize(vec3(-.42,.82,.21))));
    vec3 shaded=gl_FragColor.rgb*mix(vec3(.27,.47,.61),vec3(1.02,1.04,1.),terminator);
    shaded+=pow(clamp(edge,0.,1.),3.)*vec3(.21,.39,.48);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,shaded,orbit);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,distanceHaze*mix(1.,.14,outsideWeight));
    // Fill gaps between volumetric clouds over the entire out-of-bounds surface.
    if(outsideWeight>0.&&orbit>0.){
     vec3 uvw=bankPoint/5100.;
     float field=texture(bankNoise,uvw).r*.62+texture(bankNoise,uvw*2.7).r*.27+texture(bankNoise,uvw*6.4).r*.11;
     float curl=smoothstep(.33,.65,field+.06*edge);
     vec3 shade=mix(vec3(.10,.16,.30),vec3(.47,.62,.81),bankDay);
     vec3 sunlit=mix(vec3(.37,.49,.66),vec3(.99,.99,1.),bankDay);
     vec3 cloud=mix(shade,sunlit,curl)*mix(.78,1.,terminator);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,cloud,smoothstep(.0,.78,outsideWeight)*smoothstep(.0,.72,orbit));
    }
    #endif`);
 };
 material.customProgramCacheKey=()=>near?'green-border-near-v2':'green-border-distant-v2';
}
