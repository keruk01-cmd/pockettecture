import * as THREE from 'three';
import {fromMeters,localMeters,surfacePoint,type Coordinate} from './planetGeometry.ts';
import type {Terrain} from './terrain.ts';
// The same DEM and spherical projection as the foreground, at a lower mesh resolution.
// Depth separation comes only from scene fog; no backdrop silhouettes or invented peaks.
export class DistantTerrain extends THREE.Mesh<THREE.PlaneGeometry,THREE.MeshLambertMaterial>{
 private samples:{x:number;z:number;height:number}[]=[];private outside:boolean[]=[];
 constructor(){super(new THREE.PlaneGeometry(48000,48000,128,128),new THREE.MeshLambertMaterial({color:'#ffffff',vertexColors:true,side:THREE.DoubleSide}));this.visible=false;geographicFog(this.material);}
 refresh(terrain:Terrain,origin:Coordinate,patch:{x:number;z:number}[],radius:number){
  if(!terrain.grid){this.visible=false;return;}this.visible=true;
  const minX=Math.min(...patch.map(p=>p.x)),maxX=Math.max(...patch.map(p=>p.x)),minZ=Math.min(...patch.map(p=>p.z)),maxZ=Math.max(...patch.map(p=>p.z));
  const uv=this.geometry.getAttribute('uv'),colors=new Float32Array(uv.count*3);
  this.samples=Array.from({length:uv.count},(_,i)=>{const x=(uv.getX(i)-.5)*48000,z=(.5-uv.getY(i))*48000;this.outside[i]=x<minX||x>maxX||z<minZ||z>maxZ;const height=terrain.height(fromMeters(x,z,origin));new THREE.Color('#D9DFC2').lerp(new THREE.Color('#549B77'),THREE.MathUtils.smoothstep(height/terrain.multiplier,25,325)).lerp(new THREE.Color('#B9C8B4'),.35).toArray(colors,i*3);return {x,z,height:height-3};});
  this.geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));this.project(radius);
 }
 rebase(old:Coordinate,next:Coordinate){for(const p of this.samples){const m=localMeters(fromMeters(p.x,p.z,old),next);p.x=m.x;p.z=m.z;}}
 project(radius:number){const pos=this.geometry.getAttribute('position'),valid:boolean[]=[],distances=new Float32Array(pos.count);this.samples.forEach((p,i)=>{distances[i]=Math.hypot(p.x,p.z);const point=surfacePoint(p.x,p.z,p.height,radius);pos.setXYZ(i,point.x,point.y,point.z);valid[i]=Math.hypot(p.x,p.z)<radius*Math.PI*.85;});
  const indices:number[]=[];for(let y=0;y<128;y++)for(let x=0;x<128;x++){const a=y*129+x,b=a+1,c=a+129,d=c+1;if([a,b,c,d].every(i=>valid[i])&&[a,b,c,d].some(i=>this.outside[i]))indices.push(a,c,b,b,c,d);}
  this.geometry.setAttribute('geographicDistance',new THREE.BufferAttribute(distances,1));this.geometry.setIndex(indices);pos.needsUpdate=true;this.geometry.computeVertexNormals();this.geometry.computeBoundingSphere();
 }
}

export function geographicFog(material:THREE.MeshLambertMaterial){material.onBeforeCompile=shader=>{shader.vertexShader='attribute float geographicDistance; varying float terrainDistance;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nterrainDistance=geographicDistance;');shader.fragmentShader='varying float terrainDistance;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>','#ifdef USE_FOG\n float distanceHaze=1.-exp(-pow(terrainDistance/2800.,1.5));\n gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp(distanceHaze,0.,.98));\n#endif');};material.customProgramCacheKey=()=> 'geographic-distance-fog-v1';}
