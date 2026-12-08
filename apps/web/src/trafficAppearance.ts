import * as THREE from 'three';
export const CAR_COLORS=['#f4f1e7','#e65b55','#e5b341','#66b8b0','#4388cd','#9381c5','#454e5c','#b9c7d2'];
export const BUS_COLORS=['#32934b','#297dcc','#df4948','#efbe32'];
export function trafficColor(kind:string,index:number,seed:number){
 if(kind==='car')return CAR_COLORS[index%CAR_COLORS.length];
 // Three of four slots are always green/blue. The remaining slot alternates red/yellow by route.
 if(kind==='bus')return index%4===3?BUS_COLORS[2+(seed%2)]:BUS_COLORS[index%2];
 return '#ffffff';
}
export function trafficScale(kind:string){return kind==='car'?.35:kind==='bus'?.7:kind==='bike'?.85:1;}
export const TRAFFIC_TRANSITION_SECONDS=.18;
export function trafficLife(distance:number,length:number,viewDistance:number,originDistance:number,speed=9){const edge=Math.max(.4,speed*TRAFFIC_TRANSITION_SECONDS);return Math.max(0,Math.min(1,distance/edge,(length-distance)/edge,(1650-viewDistance)/24,(1900-originDistance)/24));}
export function voxelTrafficMaterial(){
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float instanceLife; attribute vec3 instanceTint; attribute float bodyMask; attribute vec3 chunkDrift; attribute float chunkOrder; varying float vChunkOrder; varying float vLife;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvColor.rgb *= mix(vec3(1.0), instanceTint, bodyMask);');
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLife = instanceLife; vChunkOrder = chunkOrder; transformed += chunkDrift * (1.0-instanceLife) * 5.0;');
  shader.fragmentShader='varying float vChunkOrder; varying float vLife;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (vLife <= vChunkOrder) discard;');
 };
 material.customProgramCacheKey=()=> 'city-voxel-disperse-v1';return material;
}
