import {canResumeGPS,rememberGPS} from './gpsPreference';
import {BuildingMapLinks} from './BuildingMapLinks';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Box,Plus,X,Check,LocateFixed,MapPin,Scan,Minimize,ChevronRight,Pencil,ScanSearch,PackageOpen,BookOpen,Orbit} from 'lucide-react';
import {SeoulMap,SEOUL,coordinates} from './SeoulMap';
import {World} from './World';
import {DEVELOPMENT_SHOW_LANDMARK_COLORS} from './landmarkVisibility';
import {BlockStudio} from './BlockStudio';
import {collect,emptyState,restoreState,seeds,type Piece,type Placement} from '../../../packages/contracts/demo';
import {checkLocation,distanceMeters,type Position} from '../../../packages/contracts/spatial';
import './mobile.css';
import './interaction.css';
import './explore.css';
import {api,apiMessage} from './community';
const KEY='pockettecture.demo.v1',NONE:Placement[]=[];
function read(){try{return restoreState(localStorage.getItem(KEY));}catch{return emptyState();}}
function Sheet({children,close,title,full=false}:{children:React.ReactNode;close:()=>void;title:string;full?:boolean}){
 const ref=useRef<HTMLDivElement>(null);useEffect(()=>{const old=document.activeElement as HTMLElement;ref.current?.focus();const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')close();if(e.key==='Tab'){const nodes=ref.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not([hidden]),select,[tabindex="0"]');if(!nodes?.length)return;const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===ref.current)){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};document.addEventListener('keydown',onKey);return()=>{document.removeEventListener('keydown',onKey);old?.focus();};},[]);
 return <div className="sheet-backdrop" onClick={e=>{if(e.target===e.currentTarget)close();}}><div className={`sheet ${full?'full':''}`} ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}><div className="sheet-grip"/><header className="sheet-head"><h2>{title}</h2><button className="icon" aria-label="닫기" onClick={close}><X size={22}/></button></header><div className="sheet-body">{children}</div></div></div>;
}
function App(){
 const [following,setFollowing]=useState(false);
 const [state,setState]=useState(read),[panel,setPanel]=useState<'list'|'pocket'|'studio'|'mobile'|'info'|null>(null),[selected,setSelected]=useState<Piece|null>(null),[editing,setEditing]=useState<Piece|undefined>(),[position,setPosition]=useState<Position|null>(null),[tracking,setTracking]=useState(false),[focus,setFocus]=useState(0),[home,setHome]=useState(0),[center,setCenter]=useState(SEOUL),[toast,setToast]=useState(''),[pending,setPending]=useState(false),[storageError,setStorageError]=useState(false);
 const [scenery,setScenery]=useState(false);
 useEffect(()=>{
  if(!scenery||panel||selected)return;
  const exit=(e:KeyboardEvent)=>{if(e.key==='Escape')setScenery(false);};
  document.addEventListener('keydown',exit);
  return ()=>document.removeEventListener('keydown',exit);
 },[scenery,panel,selected]);
 const [remote,setRemote]=useState<Piece[]>([]),[range,setRange]=useState(500),[onlyOthers,setOnlyOthers]=useState(false),[creator,setCreator]=useState('익명 건축가'),[apiStatus,setApiStatus]=useState('공개 모형 연결 중…'),[refresh,setRefresh]=useState(0);
 const pieces=useMemo(()=>[...new Map([...seeds,...(state.community||[]),...remote,...state.custom].map(p=>[p.id,p])).values()],[state.custom,state.community,remote]);
 const mapPieces=useMemo(()=>[...seeds,...remote,...state.custom.filter(p=>!remote.some(r=>r.id===p.publishedId))],[remote,state.custom]);
 const owned=useMemo(()=>state.collected.map(id=>pieces.find(p=>p.id===id)).filter((p):p is Piece=>!!p),[pieces,state.collected]);const detail=useMemo(()=>selected?[selected]:[],[selected]);
 const nearbyOrigin=position||center;const nearby=mapPieces.filter(p=>coordinates(p)&&distanceMeters(nearbyOrigin,coordinates(p)!)<=range&&(!onlyOthers||(!!p.creator&&!p.mine))).sort((a,b)=>distanceMeters(nearbyOrigin,coordinates(a)!)-distanceMeters(nearbyOrigin,coordinates(b)!));
 useEffect(()=>{const controller=new AbortController();const id=setTimeout(()=>{api<{pieces:Piece[]}>(`/pieces?lon=${nearbyOrigin.longitude}&lat=${nearbyOrigin.latitude}&radius=${range}`,'GET',undefined,controller.signal).then(r=>{setRemote(r.pieces);setApiStatus(r.pieces.length?`${r.pieces.length}개의 공개 모형`:'이 주변에는 아직 공개 모형이 없어요.');}).catch(e=>{if(e.name!=='AbortError')setApiStatus('공유 서버 연결 안 됨 · 로컬 모형은 계속 편집할 수 있어요.');});},450);return()=>{clearTimeout(id);controller.abort();};},[nearbyOrigin.longitude,nearbyOrigin.latitude,range,refresh]);
 async function choose(p:Piece){setPanel(null);if(p.id.startsWith('public-')){try{const r=await api<{piece:Piece}>(`/pieces/${p.id}`);setSelected(r.piece);}catch(e){setToast(apiMessage((e as Error).message));}}else setSelected(p);}
 async function publish(p:Piece){if(!coordinates(p)){setToast('모형 편집에서 지도 배치를 선택하고 저장해주세요.');return;}setPending(true);try{const r=await api<{piece:Piece}>('/pieces','POST',{name:p.name,creator,blocks:p.blocks,...coordinates(p)});setState(s=>({...s,custom:s.custom.map(v=>v.id===p.id?{...v,publishedId:r.piece.id}:v)}));setSelected({...p,publishedId:r.piece.id});setRemote(v=>[...v.filter(m=>m.id!==r.piece.id),r.piece]);setRefresh(v=>v+1);setToast('모형을 공개했어요. 같은 사이트의 다른 방문자가 볼 수 있습니다.');}catch(e){setToast(apiMessage((e as Error).message));}finally{setPending(false);}}
 async function unpublish(p:Piece){if(!p.publishedId)return;setPending(true);try{await api(`/pieces/${p.publishedId}`,'DELETE');setRemote(v=>v.filter(m=>m.id!==p.publishedId));setState(s=>({...s,custom:s.custom.map(v=>v.publishedId===p.publishedId?{...v,publishedId:undefined}:v)}));setSelected(null);setRefresh(v=>v+1);setToast('지도에서 게시를 취소했어요.');}catch(e){setToast(apiMessage((e as Error).message));}finally{setPending(false);}}
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(state));setStorageError(false);}catch{setStorageError(true);}},[state]);
 useEffect(()=>{if(!toast)return;const id=setTimeout(()=>setToast(''),4500);return()=>clearTimeout(id);},[toast]);
 function geoError(e:GeolocationPositionError){setToast(e.code===1?'위치 권한이 꺼져 있어요. 브라우저 설정에서 허용해주세요.':e.code===3?'위치 확인 시간이 초과됐어요. 야외에서 다시 시도해주세요.':'GPS 위치를 확인하지 못했어요. 잠시 후 다시 시도해주세요.');}
 function readPosition(p:GeolocationPosition):Position{return {longitude:p.coords.longitude,latitude:p.coords.latitude,accuracy:p.coords.accuracy,timestamp:p.timestamp};}
 const touchedGPS=useRef(false);
 useEffect(()=>{
  let active=true;
  const params=new URLSearchParams(location.search);
  if(!params.has('animal')&&!params.has('piece'))void canResumeGPS().then(allowed=>{
   if(active&&allowed&&!touchedGPS.current){setFollowing(true);setTracking(true);}
  });
  return ()=>{active=false;};
 },[]);
 useEffect(()=>{
  if(!tracking||!navigator.geolocation)return;
  let watch:number|undefined,first=true,generation=0;
  const stop=()=>{
   generation++;
   if(watch!==undefined)navigator.geolocation.clearWatch(watch);
   watch=undefined;
  };
  const start=async(resume:boolean)=>{
   stop();
   if(document.hidden)return;
   const token=generation;
   if(resume){
    const allowed=await canResumeGPS();
    if(token!==generation)return;
    if(!allowed){setTracking(false);setFollowing(false);return;}
   }
   watch=navigator.geolocation.watchPosition(p=>{
    if(token!==generation)return;
    setPosition(readPosition(p));
    if(first){first=false;rememberGPS(true);setFocus(n=>n+1);}
   },e=>{
    if(token!==generation)return;
    geoError(e);
    if(e.code===1){stop();setTracking(false);setFollowing(false);setPosition(null);}
   },{enableHighAccuracy:true,maximumAge:3000,timeout:15000});
  };
  const visibility=()=>void start(true);
  void start(false);
  document.addEventListener('visibilitychange',visibility);
  return ()=>{stop();document.removeEventListener('visibilitychange',visibility);};
 },[tracking]);
 useEffect(()=>{const slug=new URLSearchParams(window.location.search).get('piece');if(slug)setSelected(pieces.find(p=>p.id===slug)||null);},[]);
 function locate(){touchedGPS.current=true;if(!window.isSecureContext){setToast('GPS는 HTTPS 주소에서 사용할 수 있습니다.');return;}if(!navigator.geolocation){setToast('이 브라우저는 위치 확인을 지원하지 않습니다.');return;}if(tracking&&following){rememberGPS(false);setFollowing(false);setTracking(false);setToast('실시간 위치 갱신을 멈췄어요.');}else{setFollowing(true);setTracking(true);setFocus(n=>n+1);if(!position)setToast('위치 권한을 허용하면 실제 위치로 이동합니다.');}}
 async function claim(p:Piece){const target=coordinates(p);if(!target)return;if(!navigator.geolocation||!window.isSecureContext){setToast('HTTPS에서 위치 권한을 허용해야 수집할 수 있어요.');return;}setPending(true);
 try{const challenge=p.id.startsWith('public-')?await api<{challenge_id:string}>(`/pieces/${p.id}/challenge`,'POST',{}):null;
 const sample=await new Promise<GeolocationPosition>((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,maximumAge:0,timeout:12000}));const pos=readPosition(sample);setPosition(pos);const result=checkLocation(pos,target);if(result!=='OK')throw new Error(result);
 if(challenge){const r=await api<{piece:Piece}>('/claim','POST',{challenge_id:challenge.challenge_id,request_id:crypto.randomUUID(),position:pos});setState(s=>collect({...s,community:[...(s.community||[]).filter(v=>v.id!==r.piece.id),r.piece]},r.piece.id));setToast('서버가 40m 이내를 확인하고 수집을 저장했어요.');}else{setState(s=>collect(s,p.id));setToast('수집한 조각을 이 기기에 저장했어요.');}
 }catch(e){if(typeof (e as GeolocationPositionError).code==='number')geoError(e as GeolocationPositionError);else setToast(apiMessage((e as Error).message));}finally{setPending(false);}}
 function save(p:Piece){setState(s=>({...s,custom:s.custom.some(v=>v.id===p.id)?s.custom.map(v=>v.id===p.id?p:v):[...s.custom,p],collected:s.collected.includes(p.id)?s.collected:[...s.collected,p.id]}));setPanel('pocket');setEditing(undefined);setToast('모형을 저장했어요.');}
 function add(p:Piece){if(state.placements.length>=12){setToast('최대 12개를 걸 수 있어요.');return;}setState(s=>({...s,placements:[...s.placements,{id:crypto.randomUUID(),pieceId:p.id,rotation:0,length:1.5+(s.placements.length%3)*.5}]}));}
 function openStudio(p?:Piece){if(!p&&state.custom.length>=30){setToast('저장 가능한 모형은 최대 30개입니다. 기존 모형을 편집해주세요.');return;}setEditing(p);setSelected(null);setPanel('studio');}
 return <div className="map-app">
 <div className="map-ui" data-scenery={scenery} inert={!!panel||!!selected}>
 <SeoulMap onHelp={()=>setPanel('info')} collected={state.collected} pieces={mapPieces} position={position} tracking={tracking} following={following} onFollowChange={value=>{touchedGPS.current=true;setFollowing(value);}} focus={focus} home={home} onSelect={choose} onCenter={setCenter}/>
 <div className="top-controls minimal">
  <button className="icon glass" aria-label={scenery?'지도 도구 보기':'풍경만 보기'} title={scenery?'지도 도구 보기':'풍경만 보기'} aria-pressed={scenery} onClick={()=>setScenery(v=>!v)}>
   {scenery?<Minimize size={19}/>:<Scan size={21}/>}
  </button>
 </div>
 <button className={`gps-button ${tracking&&following?'on':''}`} onClick={locate} aria-label={tracking&&following?'실시간 GPS 끄기':'내 위치로 이동'} aria-pressed={tracking&&following}><LocateFixed size={23}/>{tracking&&following&&<i/>}</button>
 {position&&<button className={`gps-status ${position.accuracy>25?'weak':''}`} onClick={()=>{setFollowing(true);setTracking(true);setFocus(v=>v+1);}}>{tracking?'GPS ON':'마지막 위치'} · 오차 {Math.round(position.accuracy)}m · 내 위치로</button>}
 <nav className="floating-nav" aria-label="지도 도구">
  <button onClick={()=>setPanel('list')}><ScanSearch/><span>주변 조각</span></button>
  <button onClick={()=>setPanel('pocket')}><PackageOpen/><span>보관함</span>{owned.length>0&&<i>{owned.length}</i>}</button>
  <button className="make-button" onClick={()=>openStudio()} aria-label="모형 만들기" title="모형 만들기"><Plus size={26} strokeWidth={2.3}/></button>
  <button onClick={()=>setPanel('mobile')}><Orbit/><span>모빌</span></button>
  <a href="/dev/buildings" title="전체 건물"><BookOpen/><span>건축 도감</span></a>
 </nav>
 </div>
 {storageError&&<div className="storage-error" role="alert">저장 공간이 부족해 변경사항을 보관하지 못했습니다.</div>}{toast&&<div className="toast" role="status">{toast}</div>}
 {selected&&<Sheet title={state.collected.includes(selected.id)||selected.custom?selected.name:'???'} close={()=>setSelected(null)}><div className="model-preview"><World locked={!state.collected.includes(selected.id)&&!selected.custom} pieces={detail} mode="model" placements={NONE}/></div><div className="detail-copy"><span className="small-badge">{!state.collected.includes(selected.id)&&!selected.custom?'미수집 건축물':selected.modelUrl?'서울 건축 수집품':selected.creator?`${selected.creator} 님의 모형`:selected.custom?'나의 모형':'샘플 조각'}</span><p>{!state.collected.includes(selected.id)&&!selected.custom?'가까이 다가가 수집하면 이름과 색이 공개됩니다.':selected.modelUrl||selected.creator||selected.custom?selected.description:'서울의 테스트 지점에 배치한 샘플 조각입니다.'}</p>{coordinates(selected)&&<BuildingMapLinks id={selected.id} coordinate={coordinates(selected)} name={state.collected.includes(selected.id)||selected.custom?selected.name:undefined} district={selected.area}/>}
 {coordinates(selected)&&<div className="coordinate-row"><MapPin size={16}/>{position?`내 위치에서 ${Math.round(distanceMeters(position,coordinates(selected)!))}m`:'GPS를 켜면 거리를 확인할 수 있어요.'}</div>}
 {selected.custom?<><button className="primary" onClick={()=>openStudio(selected)}><Pencil size={17}/> 3D에서 편집</button>{selected.publishedId?<button className="secondary" disabled={pending} onClick={()=>unpublish(selected)}>게시 취소</button>:<div className="publish-box"><label>표시할 닉네임<input value={creator} maxLength={24} onChange={e=>setCreator(e.target.value)}/></label><p>게시하면 모형·닉네임·선택한 지도 위치가 다른 방문자에게 공개됩니다. 위치는 모형 편집에서 지정할 수 있어요.</p><button className="secondary" disabled={pending||!creator.trim()||!selected.blocks?.length||!coordinates(selected)} onClick={()=>publish(selected)}>{pending?'게시 중…':'지도에 공개하기'}</button></div>}</>:<><button className="primary" disabled={pending||state.collected.includes(selected.id)} onClick={()=>claim(selected)}>{state.collected.includes(selected.id)?<><Check size={18}/> 수집 완료</>:pending?'GPS 확인 중…':'40m 안에서 수집'}</button>{selected.mine&&<button className="secondary" disabled={pending} onClick={()=>unpublish(selected)}>내 게시 취소</button>}</>}
 <p className="fine-print">수집 반경 40m · GPS 오차 25m 이하 · 새 위치 측정. 공개 모형은 서버에서 거리와 중복 수집을 확인합니다. 샘플 조각은 기기에만 저장됩니다.</p></div></Sheet>}
 {panel&&<Sheet title={{list:'주변 조각',pocket:'보관함',studio:editing?'모형 편집':'모형 만들기',mobile:'모빌',info:'지도 안내'}[panel]} full={panel==='studio'||panel==='mobile'} close={()=>{setPanel(null);setEditing(undefined);}}>
 {panel==='list'&&<div className="sheet-content"><p className="muted">{position?'내 GPS 위치':'지도 중심'} 기준 · 가까운 순</p><div className="range-filters">{[100,500,1000,5000].map(r=><button key={r} className={range===r?'active':''} onClick={()=>setRange(r)}>{r>=1000?`${r/1000}km`:`${r}m`}</button>)}</div><label className="others-filter"><input type="checkbox" checked={onlyOthers} onChange={e=>setOnlyOthers(e.target.checked)}/> 다른 사람이 만든 모형만</label><p className="fine-print">{apiStatus} <button className="inline-refresh" onClick={()=>setRefresh(v=>v+1)}>새로고침</button></p>{nearby.map(p=><button className="piece-list-row" key={p.id} onClick={()=>choose(p)}><span className="block-thumb" style={{background:DEVELOPMENT_SHOW_LANDMARK_COLORS||state.collected.includes(p.id)||p.custom?p.color:'#000'}}><Box size={25}/></span><span><strong>{state.collected.includes(p.id)||p.custom?p.name:'???'}</strong><small>{p.creator?`${p.creator} 님`:p.custom?'내 모형':p.modelUrl?'서울 건축':'샘플 지점'} · {Math.round(distanceMeters(nearbyOrigin,coordinates(p)!))}m</small></span><ChevronRight size={19}/></button>)}{!nearby.length&&<div className="empty"><p>이 범위에서 볼 수 있는 모형이 없어요.</p></div>}</div>}
 {panel==='pocket'&&<div className="sheet-content">{owned.length===0?<div className="empty"><Box size={38}/><p>아직 저장한 모형이 없어요.</p><button className="primary" onClick={()=>openStudio()}>첫 모형 만들기</button></div>:<div className="saved-grid">{owned.map(p=><button key={p.id} className="saved-card" onClick={()=>choose(p)}><span style={{background:p.color}}><Box size={42}/></span><strong>{p.name}</strong><small>{p.blocks?`${p.blocks.length}개 블록`:'샘플 조각'}{p.custom?' · 편집 가능':''}</small></button>)}</div>}<p className="fine-print">내 모형·모빌 초안은 이 기기에 저장되고, 공개 모형과 수집은 공유 서버에도 저장됩니다. 쿠키를 삭제하면 익명 소유자 정보를 복구할 수 없습니다.</p></div>}
 {panel==='studio'&&<BlockStudio onSave={save} anchor={center} initialPiece={editing}/>}
 {panel==='mobile'&&<><div className="mobile-preview"><World pieces={pieces} mode="mobile" placements={state.placements}/></div><div className="sheet-content">{owned.length===0?<div className="empty"><p>모형을 만들면 모빌에 걸 수 있어요.</p><button className="primary" onClick={()=>openStudio()}>모형 만들기</button></div>:<><div className="mobile-add">{owned.map(p=><button key={p.id} onClick={()=>add(p)}><Plus size={16}/>{p.name}</button>)}</div><p className="fine-print">위의 조각을 눌러 추가 · 최대 12개 · 자동 저장</p>{state.placements.map((v,i)=><div className="placement" key={v.id}><div><strong>{i+1}. {pieces.find(p=>p.id===v.pieceId)?.name}</strong><button className="icon" aria-label={`${i+1}번 배치 삭제`} onClick={()=>setState(s=>({...s,placements:s.placements.filter(p=>p.id!==v.id)}))}><X size={17}/></button></div><label>줄 길이<input type="range" min="1" max="4" step=".1" value={v.length} onChange={e=>setState(s=>({...s,placements:s.placements.map(p=>p.id===v.id?{...p,length:+e.target.value}:p)}))}/></label><label>회전<input type="range" min="-180" max="180" step="5" value={v.rotation} onChange={e=>setState(s=>({...s,placements:s.placements.map(p=>p.id===v.id?{...p,rotation:+e.target.value}:p)}))}/></label></div>)}</>}</div></>}
 {panel==='info'&&<div className="sheet-content info-copy"><h3>실제 서울, 작은 블록 도시.</h3><p><a href="/dev/pixelate">PIXELATE 스타일 비교실 ↗</a></p><p>도로·물길은 실제 좌표를 참고하되 단순하게 표시합니다. 주변 건물은 지도 평면의 크기와 방향을 반영한 단순 매스로 표현합니다. 높이 정보가 없으면 추정값을 사용합니다. 서울 밖은 가리고 도로명·주소는 표시하지 않습니다. GPS로 방문한 주변 약 180m가 밝아집니다. 화면만 이동해서는 탐험 영역이 열리지 않습니다. 하늘은 서울 대표 지점의 Open-Meteo 현재 날씨를 15분마다 갱신하며, 해와 달은 실제 시간에 맞춰 하늘에서 찾기 쉽게 높이와 크기를 조정합니다. 왼쪽 위 날씨를 누르면 연결 상태를 확인하고 다른 하늘을 미리 볼 수 있어요.</p><p>두 손가락으로 확대하거나 회전하고, 위아래로 함께 움직여 시선을 조절하세요. 컴퓨터에서는 휠로 확대하고 오른쪽 버튼을 누른 채 움직여 시선을 바꿀 수 있어요. 오른쪽 위의 네 모서리 아이콘으로 지도 도구를 숨기거나 다시 표시할 수 있어요. 나침반을 좌우로 밀면 시야가 회전하고, 한 번 누르면 정북으로 돌아와요. 지구본 버튼으로 서울 전경과 거리를 오갈 수 있습니다.</p><p>브라우저에 위치 허용이 남아 있으면 다시 열 때 내 위치에서 시작합니다. 직접 GPS를 끄면 다음에도 꺼진 상태로 시작합니다. 내 위치 버튼으로 다시 켤 수 있어요. 서울 안에서 위치가 확인되면 캐릭터가 나타납니다. 지도를 움직이면 위치 따라가기가 해제되고, 내 위치 버튼을 누르면 복귀합니다. 따라가기 중 버튼을 다시 누르거나 페이지를 벗어나면 GPS 갱신을 멈춥니다. 탐험한 영역은 25m 격자로 이 기기에만 저장합니다. 방문 시각과 이동 순서는 저장하지 않습니다. 공개 모형 수집 시 한 번의 위치를 서버에 보내 거리만 검증하고 원시 좌표는 저장하지 않습니다. 화면 영역은 지도 제공자에게 요청됩니다.</p><p>모형 만들기에서는 블록을 쌓거나 사진을 색상 부조로 바꿀 수 있습니다.</p><p>모형을 지도에 공개하면 같은 사이트의 다른 방문자가 볼 수 있습니다. 공개 모형은 40m 안에서만 수집하며 서버가 중복과 위치 품질을 확인합니다. 브라우저 GPS 조작을 완전히 판별하는 기능은 아닙니다.</p><a href="https://openfreemap.org/quick_start/" target="_blank" rel="noreferrer">지도 데이터: OpenFreeMap / OpenStreetMap</a></div>}
 </Sheet>}
 </div>;
}
const PixelateLab=React.lazy(()=>import('./PixelateLab'));
const BuildingCatalog=React.lazy(()=>import('./BuildingCatalog'));
const StudyMap=React.lazy(()=>import('./StudyMap'));
const SeoulStudies=React.lazy(()=>import('./SeoulStudies'));
createRoot(document.getElementById('root')!).render(<React.StrictMode>{location.pathname.replace(/\/$/,'')==='/dev/pixelate'?<React.Suspense fallback={<p>스타일 비교실을 불러오는 중…</p>}><PixelateLab/></React.Suspense>:location.pathname==='/dev/buildings'||location.pathname==='/dev/buildings/'?<React.Suspense fallback={<p>건물 목록을 불러오는 중…</p>}><BuildingCatalog/></React.Suspense>:new URLSearchParams(location.search).get('study')==='map'?<React.Suspense fallback={null}><StudyMap/></React.Suspense>:['seoul-five','seoul-100','ddp-review'].includes(new URLSearchParams(location.search).get('study')||'')?<React.Suspense fallback={<p>서울 건축 시안을 불러오는 중…</p>}><SeoulStudies/></React.Suspense>:<App/>}</React.StrictMode>);
