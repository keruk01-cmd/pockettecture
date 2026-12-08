import {bridges} from './scenicParts.ts';
import {runtimeModelUrl} from './mobileModels';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {PlanetScene} from './PlanetScene';
import {localMeters,type Coordinate} from './planetGeometry';
import {seeds} from '../../../packages/contracts/demo';
import {disposeLandmark} from './landmarkVisibility';
export type Landmark=Coordinate&{id:string;name:string;filename:string;district:string;source:string};
export function loadGlobeLandmarks(scene:PlanetScene,onList:(items:Landmark[])=>void,onError:(message:string)=>void){
 const controller=new AbortController(),loaded=new Set<string>(),pending=new Set<string>(),failed=new Map<string,number>();let active=true,list:Landmark[]=[];
 const base='/studies/seoul-100/';
 const distance=(p:Coordinate)=>{const d=localMeters(p,scene.viewCenter);return Math.hypot(d.x,d.z);};
 async function load(item:Landmark){pending.add(item.id);try{
  const response=await fetch(runtimeModelUrl(base+item.filename+'.glb'),{signal:controller.signal});if(!response.ok)throw Error('GLB');
  const gltf=await new GLTFLoader().parseAsync(await response.arrayBuffer(),base),root=gltf.scene;
  if(!active||distance(item)>4200){disposeLandmark(root);return;}
  const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),scale=65/Math.max(size.x,size.y,size.z);
  root.scale.setScalar(scale);root.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
  const materials=new Map<THREE.Material,THREE.MeshToonMaterial>();root.traverse(o=>{if(o instanceof THREE.Mesh){const convert=(m:THREE.MeshStandardMaterial)=>{let toon=materials.get(m);if(!toon){toon=new THREE.MeshToonMaterial({color:m.color,vertexColors:m.vertexColors,map:m.map,side:m.side,transparent:m.transparent,opacity:m.opacity});materials.set(m,toon);}return toon;};o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);}});for(const m of materials.keys())m.dispose();
  scene.addStudyModel(item.id,root,item);const wrapper=scene.studyModels.children.find(m=>m.userData.id===item.id);if(wrapper)wrapper.userData.piece=seeds.find(p=>p.id===item.id);loaded.add(item.id);failed.delete(item.id);
 }catch(e){if(active&&(e as Error).name!=='AbortError'){failed.set(item.id,Date.now());onError('일부 건축 모형을 불러오지 못해 다시 시도합니다.');}}finally{pending.delete(item.id);}}
 function update(){if(!active)return;
  const nearby=list.filter(item=>!(item.id in bridges)).map(item=>({item,d:distance(item)})).filter(x=>x.d<3800).sort((a,b)=>a.d-b.d).slice(0,32),keep=new Set(nearby.map(x=>x.item.id));
  for(const id of loaded)if(!keep.has(id)){scene.removeStudyModel(id);loaded.delete(id);}
  for(const {item}of nearby){if(pending.size>=2)break;if(!loaded.has(item.id)&&!pending.has(item.id)&&Date.now()-(failed.get(item.id)||0)>30000)void load(item);}
 }
 void fetch(base+'locations.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('locations');return r.json();}).then((items:Landmark[])=>{if(active){list=items;onList(items);update();}}).catch(e=>{if(active&&e.name!=='AbortError')onError('건축 모형 위치 목록을 불러오지 못했습니다. 지도를 다시 불러오세요.');});
 const timer=setInterval(update,700);
 return()=>{active=false;controller.abort();clearInterval(timer);for(const id of loaded)scene.removeStudyModel(id);loaded.clear();};
}
