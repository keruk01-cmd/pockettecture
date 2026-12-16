import {MapCompass} from './MapCompass';
import {MapExploration} from './MapExploration';
import type {SkyMode} from './weather';
import {SlidersHorizontal,Info} from 'lucide-react';
import type {LandmarkAnchor} from './landmarkGroups';
import {readOutfit,wardrobe,type Outfit} from './ExplorerAvatar';
import {useEffect,useRef,useState} from 'react';
import {Map,setWorkerUrl} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import {LocationBadge} from './LocationBadge';
import {pixelStyle} from './mapStyle';
import {PlanetScene} from './PlanetScene';
import {DEVELOPMENT_SHOW_LANDMARK_COLORS} from './landmarkVisibility';
import {loadGlobeLandmarks,type Landmark} from './landmarkLoader';
import {api} from './community';
import type {Piece} from '../../../packages/contracts/demo';
import type {Position} from '../../../packages/contracts/spatial';
import {inSeoul} from '../../../packages/contracts/seoul';
import {explorationCell,restoreExploration} from '../../../packages/contracts/exploration';
setWorkerUrl(workerUrl);
export const SEOUL={longitude:126.97689,latitude:37.57495};
const buildingViews:Record<string,number[]>={
 '광화문':[185,120,10,-.46],'남산서울타워':[275,583,14,-.45],
 '국립중앙박물관':[168,100,17,-.24],'서울숲':[175,104,18,-.24],'세빛섬':[240,112,16,-.8],
};
const sites:Record<string,typeof SEOUL>={awning:{longitude:126.9911,latitude:37.5661},brick:{longitude:126.9933,latitude:37.5663},tower:{longitude:126.9951,latitude:37.5681}};
export function coordinates(p:Piece){return p.longitude!==undefined&&p.latitude!==undefined?{longitude:p.longitude,latitude:p.latitude}:sites[p.id]||null;}
const EXPLORED_KEY='pockettecture.exploration.v1';
type Props={onHelp:()=>void;pieces:Piece[];collected:string[];position:Position|null;tracking:boolean;following:boolean;onFollowChange:(value:boolean)=>void;focus:number;home:number;onSelect:(p:Piece)=>void;onCenter:(p:typeof SEOUL)=>void};
export function SeoulMap({onHelp,pieces,collected,position,tracking,following,onFollowChange,focus,home,onSelect,onCenter}:Props){
 const [mode,setMode]=useState<SkyMode>('live');
 const [display,setDisplay]=useState({buildings:false,location:false,terrain:false,credits:false});const [fullscreen,setFullscreen]=useState(false);useEffect(()=>{const sync=()=>setFullscreen(!!document.fullscreenElement);document.addEventListener("fullscreenchange",sync);return()=>document.removeEventListener("fullscreenchange",sync);},[]);
 const [outfit,setOutfit]=useState<Outfit>(()=>{try{return readOutfit(localStorage.getItem('pockettecture.outfit'));}catch{return readOutfit(null);}});
 const [group,setGroup]=useState<LandmarkAnchor[]>([]);
 const [animal,setAnimal]=useState<{name:string;place:string}|null>(null);
 const tiles=useRef<HTMLDivElement>(null),view=useRef<HTMLDivElement>(null),mapRef=useRef<Map|null>(null),scene=useRef<PlanetScene|null>(null),followChange=useRef(onFollowChange),select=useRef(onSelect),center=useRef(onCenter),visited=useRef<Set<string>|null>(null);
 const modelCache=useRef(new globalThis.Map<string,Piece>());
 const [landmarks,setLandmarks]=useState<Landmark[]>([]),[landmarkError,setLandmarkError]=useState('');
 const [ready,setReady]=useState(false),[status,setStatus]=useState('서울 지도를 불러오는 중…'),[retry,setRetry]=useState(0),[weatherStatus,setWeatherStatus]=useState('날씨 연결 중'),[terrainScale,setTerrainScale]=useState(2),[terrainStatus,setTerrainStatus]=useState('고도 불러오는 중');
 select.current=onSelect;center.current=onCenter;followChange.current=onFollowChange;
 if(!visited.current){try{visited.current=restoreExploration(localStorage.getItem(EXPLORED_KEY));}catch{visited.current=new Set();}}
 useEffect(()=>{if(!tiles.current||!view.current)return;setReady(false);let map:Map,planet:PlanetScene;
  try{const style=structuredClone(pixelStyle);style.layers=style.layers.filter(l=>l.id!=='abstract-blocks');
   const start=position&&following&&inSeoul(position)?position:SEOUL;
   map=new Map({container:tiles.current,style,center:[start.longitude,start.latitude],zoom:14,pitch:0,bearing:0,interactive:false,attributionControl:false,canvasContextAttributes:{preserveDrawingBuffer:true},maxBounds:[[126.64,37.34],[127.3,37.82]]});
   mapRef.current=map;planet=new PlanetScene(view.current,map,visited.current!,coordinates,p=>select.current(p),()=>{planet.onViewMove?.();planet.setFollowing(false);followChange.current(false);},c=>center.current(c),setWeatherStatus,setTerrainStatus);scene.current=planet;planet.startCamera();planet.onLandmarkGroup=setGroup;planet.onAnimal=(name,place)=>{setAnimal({name,place});planet.onViewMove=()=>{setAnimal(null);planet.onViewMove=undefined;};};
  }catch{setStatus('3D 지도를 열지 못했습니다. 브라우저를 새로고침해주세요.');return;}
  const stopLandmarks=loadGlobeLandmarks(planet,setLandmarks,setLandmarkError);
  const animalId=new URLSearchParams(window.location.search).get('animal');
  const site=animalId&&planet.eggs.children.find(a=>animalId==='EG-'+a.userData.kind);
  if(site){
   planet.avatarFrame=false;
   planet.targetDistance=100;planet.targetAltitude=60;planet.targetPitch=26;
   planet.flyTo(site.userData.coordinate,600);
  }
  setReady(true);map.on('load',()=>setStatus(''));map.on('error',()=>setStatus('지도 연결이 원활하지 않아요. 다시 시도해주세요.'));

  return()=>{stopLandmarks();planet.destroy();map.remove();scene.current=null;mapRef.current=null;};
 },[retry]);
 useEffect(()=>{scene.current?.sky.setMode(mode);},[mode,ready,retry]);
 useEffect(()=>{scene.current?.avatar.dress(outfit);try{localStorage.setItem('pockettecture.outfit',JSON.stringify(outfit));}catch{/* Keep the session outfit. */}},[outfit,ready,retry]);
 useEffect(()=>{scene.current?.setTerrainMultiplier(terrainScale);},[terrainScale,ready]);
 useEffect(()=>{if(!ready||!scene.current)return;const target=scene.current,controller=new AbortController(),models=new globalThis.Map(pieces.map(p=>[p.id,p.blocks?p:modelCache.current.get(p.id)||p]));let active=true;target.setPieces([...models.values()]);
  const queue=pieces.filter(p=>p.id.startsWith('public-')&&!p.blocks&&!modelCache.current.has(p.id));const load=async()=>{while(active&&queue.length){const p=queue.shift()!;try{const r=await api<{piece:Piece}>(`/pieces/${p.id}`,'GET',undefined,controller.signal);if(!active)return;modelCache.current.set(p.id,r.piece);if(modelCache.current.size>200)modelCache.current.delete(modelCache.current.keys().next().value!);models.set(p.id,r.piece);target.setPieces([...models.values()]);}catch{if(active)setStatus('일부 모형을 불러오지 못했어요. 다시 시도해주세요.');}}};for(let i=0;i<4;i++)void load();return()=>{active=false;controller.abort();};
 },[pieces,ready]);
 useEffect(()=>{if(!position){scene.current?.updatePosition(null);return;}const cell=explorationCell(position);if(cell&&!visited.current!.has(cell)){visited.current!.add(cell);try{localStorage.setItem(EXPLORED_KEY,JSON.stringify({version:1,cells:[...visited.current!].sort()}));}catch{setStatus('탐험 기록을 저장하지 못했어요. 기기 저장 공간을 확인해주세요.');}}
  scene.current?.updatePosition(position);
 },[position,ready]);
 useEffect(()=>{scene.current?.setFollowing(tracking&&following);},[tracking,following,ready]);
 useEffect(()=>{if(position&&following&&focus>0&&ready&&inSeoul(position)){scene.current?.focusAvatar(position);}},[focus,ready,following]);
 useEffect(()=>{if(home>0)scene.current?.flyTo(SEOUL);},[home]);
 return <div className="seoul-map" data-sky={mode}><div ref={tiles} className="planet-tiles" aria-hidden="true"/><div ref={view} className="planet-view" tabIndex={0} aria-label="서울 3D 탐험 지도"/>{group.length>0&&<section className="landmark-group-card" aria-label="모여 있는 건축물"><header><strong>모여 있는 건축물</strong><button onClick={()=>setGroup([])}>닫기</button></header><ul>{group.map(site=><li key={site.id}><button onClick={()=>{const piece=pieces.find(p=>p.id===site.id);setGroup([]);if(piece){select.current(piece);return;}scene.current?.flyTo(site);}}>{site.name}</button></li>)}</ul></section>}{animal&&<section aria-label={animal.name.startsWith('십장생 ·')?'십장생 발견 카드':['눈사람','한강괴물'].includes(animal.name)?'이스터에그 발견 카드':'동물 발견 카드'} aria-live="polite" style={{position:"absolute",bottom:"18%",left:"50%",transform:"translateX(-50%)",zIndex:12,background:"#fff5dc",color:"#332f28",padding:"14px 20px",border:"3px solid #504c40",boxShadow:"4px 4px #504c40",minWidth:190}}><small>{animal.place}</small><h2 style={{margin:"4px 0 10px"}}>{animal.name}</h2><button onClick={()=>setAnimal(null)}>닫기</button></section>}
 <MapExploration planet={ready?scene.current:null} status={weatherStatus} mode={mode} setMode={setMode}/>
 <details className="map-display" name="map-overlay">
 <summary aria-label="지도 표시" title="지도 표시"><SlidersHorizontal size={20}/></summary>
 <div className="display-options"><header><strong>지도 표시</strong>
  <button aria-label="이용 안내" onClick={e=>{
   const menu=e.currentTarget.closest('details')!;
   menu.open=false;menu.querySelector('summary')?.focus();onHelp();
  }}><Info size={15}/>이용 안내</button>
 </header>{([["buildings","건축물 바로가기"],["location","내 위치 정보"],["terrain","산 높이"],["credits","지도 출처"]] as const).map(([key,label])=><label key={key}><input type="checkbox" checked={display[key]} onChange={e=>setDisplay({...display,[key]:e.target.checked})}/>{label}</label>)}<details className="wardrobe"><summary>캐릭터 꾸미기</summary>{(['head','top','pants','shoes'] as const).map((slot,i)=><label key={slot}>{['머리','상의','하의','신발'][i]}<select value={outfit[slot]} onChange={e=>setOutfit({...outfit,[slot]:Number(e.target.value)})}>{wardrobe[slot].map((name,v)=><option value={v} key={name}>{name}</option>)}</select></label>)}</details>{document.fullscreenEnabled&&<button onClick={()=>void (fullscreen?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}>{fullscreen?"전체화면 종료":"전체화면"}</button>}</div></details>
 {display.location&&<LocationBadge position={position} tracking={tracking}/>}<div hidden={!display.terrain} className="terrain-control"><label>산 높이 <select aria-label="입체 지형 높이 배수" value={terrainScale} onChange={e=>setTerrainScale(Number(e.target.value))}>{[1,2,3,4].map(n=><option key={n} value={n}>{n}배{n===1?" · 실제 높이":""}</option>)}</select></label><small>{terrainStatus}</small></div>
 <MapCompass planet={ready?scene.current:null}/>
 <div hidden={!display.buildings} className="globe-landmark-picker"><label>서울 건축 {landmarks.length} <select aria-label="지구본에서 건축물 찾기" defaultValue="" disabled={!ready} onChange={e=>{const destination=e.target.value==='city-river'?{longitude:126.934,latitude:37.531}:e.target.value==='city-terrain'?{longitude:126.991,latitude:37.553}:e.target.value==='city-bukhansan'?{longitude:126.987,latitude:37.650}:null;if(destination){scene.current?.setFollowing(false);followChange.current(false);scene.current?.flyTo(destination);return;}const item=landmarks.find(l=>l.id===e.target.value);if(item){scene.current?.setFollowing(false);followChange.current(false);const p=scene.current;
   if(p){
    const frame=buildingViews[item.name]??[194,100,18,-.3];
    [p.targetDistance,p.targetAltitude,p.targetPitch,p.targetYaw]=frame;
    p.destinationFrame=null;p.flyTo(item,p.sky.reduced?1:1350);
   }}}}><option value="" disabled>건축물 위치로 이동</option><option value="city-river">한강 · 유람선 · 서울 기구</option><option value="city-terrain">남산 · 입체 지형</option><option value="city-bukhansan">북한산 · 능선과 산수화 표면</option>{landmarks.map(l=><option key={l.id} value={l.id}>{l.id} {collected.includes(l.id)?l.name:'???'}</option>)}</select></label><small>{DEVELOPMENT_SHOW_LANDMARK_COLORS?'건물 색상 미리보기 · 수집 기록은 유지됩니다.':'미탐험 건물은 검은 실루엣으로 표시됩니다.'}</small>{landmarkError&&<small role="status">{landmarkError}</small>}</div><div hidden={!display.credits} className="map-attribution"><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a> · <a href="https://github.com/southkorea/southkorea-maps" target="_blank" rel="noreferrer">KOSTAT / Team POPONG</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noreferrer">고도: Mapzen / SRTM</a> · <a href="https://github.com/vuski/admdongkor" target="_blank" rel="noreferrer">행정동: 통계청 SGIS · vuski</a> · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" title={weatherStatus}>날씨: Open-Meteo</a></div>{position&&!inSeoul(position)&&<div className="outside-message">현재 위치는 서울 밖입니다. 서울 지도만 표시합니다.</div>}{status&&<div className="map-status" role="status">{status}<button onClick={()=>{setStatus('다시 불러오는 중…');setRetry(n=>n+1);}}>재시도</button></div>}</div>;
}
