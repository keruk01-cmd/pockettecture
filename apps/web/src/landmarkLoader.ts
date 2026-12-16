import {normalizeLandmark} from './landmarkGroups.ts';
import {bridges} from './scenicParts.ts';
import {runtimeModelUrl} from './mobileModels';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {PlanetScene} from './PlanetScene';
import {localMeters,type Coordinate} from './planetGeometry';
import {seeds} from '../../../packages/contracts/demo';
import {disposeLandmark} from './landmarkVisibility';
export type Landmark=Coordinate&{id:string;name:string;filename:string;district:string;source:string;siteModelId?:string};
export function loadGlobeLandmarks(scene:PlanetScene,onList:(items:Landmark[])=>void,onError:(message:string)=>void){
 const controller=new AbortController(),loaded=new Set<string>(),pending=new Set<string>(),failed=new Map<string,number>();let active=true,list:Landmark[]=[];
 const base='/studies/seoul-100/';
 const distance=(p:Coordinate)=>{const d=localMeters(p,scene.viewCenter);return Math.hypot(d.x,d.z);};
 async function load(item:Landmark){pending.add(item.id);try{
  const response=await fetch(runtimeModelUrl(base+item.filename+'.glb'),{signal:controller.signal});if(!response.ok)throw Error('GLB');
  const gltf=await new GLTFLoader().parseAsync(await response.arrayBuffer(),base),root=gltf.scene;
  if(!active||distance(item)>4200){disposeLandmark(root);return;}
  normalizeLandmark(root);
  // Preserve GLTFLoader flat shading for compact meshes without authored normals.
  scene.addStudyModel(item.id,root,item);const wrapper=scene.studyModels.children.find(m=>m.userData.id===item.id);if(wrapper)wrapper.userData.piece=seeds.find(p=>p.id===item.id);loaded.add(item.id);failed.delete(item.id);
 }catch(e){if(active&&(e as Error).name!=='AbortError'){failed.set(item.id,Date.now());onError('일부 건축 모형을 불러오지 못해 다시 시도합니다.');}}finally{pending.delete(item.id);}}
 function update(){if(!active)return;
  const opening=new Set([...scene.openingCities.values()].flatMap(city=>(city.marker.userData.members as Landmark[]).map(m=>m.id)));
  const ranked=list.filter(item=>!(item.id in bridges)).map(item=>({item,d:distance(item)})).filter(x=>x.d<3800)
   .sort((a,b)=>Number(opening.has(b.item.id))-Number(opening.has(a.item.id))||a.d-b.d);
  const singles=ranked.filter(x=>!scene.groupedLandmarks.has(x.item.id)).slice(0,Math.max(32,opening.size));
  const grouped=ranked.filter(x=>scene.groupedLandmarks.has(x.item.id)).slice(0,16);
  const nearby=[...singles,...grouped],keep=new Set(nearby.map(x=>x.item.id));
  for(const id of loaded)if(!scene.keepStudyModel(id,keep.has(id))){scene.removeStudyModel(id);loaded.delete(id);}
  for(const {item}of nearby){if(pending.size>=2)break;if(!loaded.has(item.id)&&!pending.has(item.id)&&Date.now()-(failed.get(item.id)||0)>30000)void load(item);}
 }
 void fetch(base+'locations.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('locations');return r.json();}).then((items:Landmark[])=>{if(active){list=items.filter(item=>!item.siteModelId);scene.landmarkSites=list.filter(item=>!(item.id in bridges));onList(items);update();}}).catch(e=>{if(active&&e.name!=='AbortError')onError('건축 모형 위치 목록을 불러오지 못했습니다. 지도를 다시 불러오세요.');});
 scene.refreshLandmarkQueue=update;const timer=setInterval(update,400);
 return()=>{active=false;scene.refreshLandmarkQueue=undefined;controller.abort();clearInterval(timer);for(const id of loaded)scene.removeStudyModel(id);loaded.clear();};
}
