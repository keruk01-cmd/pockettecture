import {runtimeModelUrl} from './mobileModels';
import {useEffect,useRef,useState} from 'react';
import {Map,setWorkerUrl} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PlanetScene} from './PlanetScene';
import {pixelStyle} from './mapStyle';
import './studyMap.css';
setWorkerUrl(workerUrl);
// Approximate visual anchors only, not approved collection points.
const anchors=[{longitude:126.9779,latitude:37.5663},{longitude:126.9784,latitude:37.5666},{longitude:127.0096,latitude:37.5665},{longitude:126.9882,latitude:37.5512},{longitude:127.1025,latitude:37.5126}];
type Study={id:string;name:string;filename:string};
const BASE='/studies/seoul-five/';
function release(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
export default function StudyMap(){
 const tiles=useRef<HTMLDivElement>(null),view=useRef<HTMLDivElement>(null),planet=useRef<PlanetScene|null>(null),models=useRef<THREE.Object3D[]>([]),selection=useRef(0);
 const scaleRef=useRef(1);
 const [studies,setStudies]=useState<Study[]>([]),[selected,setSelected]=useState(0),[size,setSize]=useState(1),[lit,setLit]=useState(true),[status,setStatus]=useState('지도와 5종 모형을 불러오는 중…'),[ready,setReady]=useState(false),[retry,setRetry]=useState(0);
 scaleRef.current=size;
 useEffect(()=>{
  if(!tiles.current||!view.current)return;let active=true,mapLoaded=false,modelsLoaded=false,scene:PlanetScene|undefined,map:Map|undefined;const controller=new AbortController();setReady(false);setStatus('지도와 5종 모형을 불러오는 중…');models.current=[];
  try{const style=structuredClone(pixelStyle);style.layers=style.layers.filter(l=>l.id!=='abstract-blocks');map=new Map({container:tiles.current,style,center:[anchors[selection.current].longitude,anchors[selection.current].latitude],zoom:15,interactive:false,attributionControl:false,canvasContextAttributes:{preserveDrawingBuffer:true},maxBounds:[[126.64,37.34],[127.3,37.82]]});
   scene=new PlanetScene(view.current,map,new Set(),()=>null,()=>{},()=>{},()=>{});planet.current=scene;scene.previewDaylight=lit;
   const target=scene;map.on('error',()=>{if(active)setStatus('지도 연결이 지연되고 있습니다. 모형이 표시되지 않으면 다시 불러오세요.');});
   map.on('load',()=>{if(!active)return;target.showStudy(anchors[selection.current]);mapLoaded=true;setReady(true);if(modelsLoaded)setStatus('');});
   void fetch(BASE+'manifest.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(async(list:Study[])=>{
    if(!active)return;setStudies(list);
    await Promise.all(list.map(async(study,i)=>{const response=await fetch(runtimeModelUrl(BASE+study.filename+'.glb'),{signal:controller.signal});if(!response.ok)throw Error();const gltf=await new GLTFLoader().parseAsync(await response.arrayBuffer(),BASE);if(!active){release(gltf.scene);return;}
     const root=gltf.scene,bounds=new THREE.Box3().setFromObject(root),extent=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),scale=70/Math.max(extent.x,extent.y,extent.z);root.scale.setScalar(scale);root.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
     const holder=new THREE.Group();holder.add(root);models.current[i]=holder;holder.scale.setScalar(scaleRef.current);target.addStudyModel(study.id,holder,anchors[i]);
    }));modelsLoaded=true;if(active&&mapLoaded)setStatus('');
   }).catch(e=>{if(active&&e.name!=='AbortError')setStatus('모형을 불러오지 못했습니다. 다시 불러오세요.');});
  }catch{setStatus('3D 지도를 열지 못했습니다. 다시 불러오세요.');}
  return()=>{active=false;controller.abort();scene?.destroy();map?.remove();planet.current=null;models.current=[];};
 },[retry]);
 useEffect(()=>{for(const model of models.current)model?.scale.setScalar(size);},[size]);
 useEffect(()=>{if(planet.current){planet.current.previewDaylight=lit;planet.current.sky.lastAstronomy=0;}},[lit]);
 function choose(i:number){selection.current=i;setSelected(i);if(ready)planet.current?.showStudy(anchors[i]);}
 return <main className="study-map-page"><div className="seoul-map"><div ref={tiles} className="planet-tiles" aria-hidden="true"/><div ref={view} className="planet-view" tabIndex={0} aria-label="5종 건축 시안 지도 미리보기"/></div>
  <header className="study-map-header"><a href="/?study=seoul-five">모형 뷰어로</a><div><strong>지도에서 보기</strong><small>배치 시안 · 실제 GPS 아님</small></div><a href="/">탐험 지도</a></header>
  {status&&<div className="study-map-status" role="status">{status}<button onClick={()=>setRetry(v=>v+1)}>다시 불러오기</button></div>}
  <section className="study-map-panel"><div className="study-map-title"><strong>{studies[selected]?.name||'서울 건축 5종'}</strong><button disabled={!ready} onClick={()=>choose(selected)}>모형으로 돌아가기</button></div>
   <nav aria-label="지도에 볼 건물">{studies.map((study,i)=><button key={study.id} aria-pressed={selected===i} onClick={()=>choose(i)}><img src={BASE+study.filename+'.png'} alt=""/><span>{study.name}</span></button>)}</nav>
   <div className="study-map-options"><label>모형 크기 <input aria-label="지도 모형 크기" type="range" min="0.6" max="1.6" step="0.1" value={size} onChange={e=>setSize(Number(e.target.value))}/><output>{size.toFixed(1)}배</output></label><label><input type="checkbox" checked={lit} onChange={e=>setLit(e.target.checked)}/> 모형 밝게 보기</label></div>
   <p>건물 주변에 임시 배치했습니다. 캐릭터는 크기 비교용이며 탐험·수집 기록에 저장되지 않습니다.</p>
  </section><div className="study-map-attribution"><a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://github.com/southkorea/southkorea-maps">KOSTAT / Team POPONG</a> · <a href="https://open-meteo.com/">Open-Meteo</a></div>
 </main>;
}
