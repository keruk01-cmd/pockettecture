import {useEffect,useState,useRef} from 'react';
import {ChevronDown,Earth,Radio,Map as StreetMap,Check} from 'lucide-react';
import SunCalc from 'suncalc';
import {MapArt,SkyIcon} from './MapArt';
import {precipitation,skyModes,type SkyMode,type Weather} from './weather';
import type {PlanetScene} from './PlanetScene';
import {seasons,seoulSeason,type Season} from './grove';
import {MAX_DISTANCE,MAX_ALTITUDE} from './globeZoom';

const seoulClock=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function currentIcon(weather:Weather|null,now:number){
 const kind=precipitation(weather);
 if(kind!=='none')return kind;
 if(weather&&weather.cloud>.5)return 'cloud';
 return SunCalc.getPosition(new Date(now),37.5665,126.978).altitude<0?'night':'clear';
}

const leafColors={
 spring:['#e36b87','#ffb3bd','#ffe0db'],summer:['#16634d','#45a55d','#a2d55e'],
 autumn:['#ba4022','#f78b28','#ffcf51'],winter:['#436772','#89b9c8','#e7fbff']
};
function SeasonTree({value}:{value:Season}){
 const [dark,mid,light]=leafColors[value];
 return <svg width="28" height="28" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
  <path fill="#84503a" d="M10 13h4v9h-4z"/>
  <path fill={dark} d="M3 9h17v8h-3v2H6v-2H3z"/>
  <path fill={mid} d="M4 7h3V4h11v3h3v7h-5v2H8v-3H4z"/>
  <path fill={light} d="M7 4h2V2h7v2h2v3h-7v2H7zm8 6h3v2h-3zM5 11h2v2H5z"/>
 </svg>;
}
type Props={planet:PlanetScene|null;status:string;mode:SkyMode;setMode:(value:SkyMode)=>void};
export function MapExploration({planet,status,mode,setMode}:Props){
 const [now,setNow]=useState(Date.now);
 const [season,setSeason]=useState<Season|'auto'>('auto');
 const current=seoulSeason(now),active=season==='auto'?current:season;
 useEffect(()=>{planet?.setSeason(active);},[planet,active]);
 const [overview,setOverview]=useState(false);
 const street=useRef<{distance:number;height:number;pitch:number}|null>(null);
 useEffect(()=>{
  const update=()=>{
   if(!planet)return;
   setOverview(planet.targetDistance>=3200);
  };
  update();const id=setInterval(update,400);return ()=>clearInterval(id);
 },[planet]);
 useEffect(()=>{
  const timer=setInterval(()=>{
   const time=Date.now();
   setNow(last=>Math.floor(last/60000)===Math.floor(time/60000)?last:time);

  },10000);
  return ()=>clearInterval(timer);
 },[planet]);
 useEffect(()=>{
  function dismiss(e:Event){
   for(const item of document.querySelectorAll<HTMLDetailsElement>('.seoul-map > details[open]')){
    if(e instanceof KeyboardEvent){
     if(e.key!=='Escape')continue;
     item.querySelector('summary')?.focus();
    }else if(item.contains(e.target as Node))continue;
    item.open=false;
   }
  }
  document.addEventListener('pointerdown',dismiss);
  document.addEventListener('keydown',dismiss);
  return ()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',dismiss);};
 },[]);
 const weather=planet?.sky.weather??null;
 const live=mode==='live',icon=live?currentIcon(weather,now):mode;
 const moon=mode==='night'||(live&&SunCalc.getPosition(new Date(now),37.5665,126.978).altitude<-.03);
 function toggleOverview(){
  if(!planet)return;
  const far=planet.targetDistance>=3200;
  planet.avatarFrame=false;
  planet.destinationFrame=null;
  const ground=planet.terrain.height(planet.targetCenter);
  if(!far)street.current={distance:planet.targetDistance,pitch:planet.targetPitch,height:planet.targetAltitude-ground};
  planet.targetDistance=far?street.current?.distance??350:MAX_DISTANCE;
  planet.targetPitch=far?street.current?.pitch??16:18;
  planet.targetAltitude=far?ground+(street.current?.height??135):MAX_ALTITUDE;
  setOverview(!far);
 }
 const globeLabel=overview?'거리로 돌아가기':'지구본 보기';
 return <>
  <details className="weather-menu" name="map-overlay">
   <summary aria-label={live?`서울 계절과 날씨 설정 · ${seoulClock.format(now)} · ${status}`:`서울 계절과 날씨 설정 · ${skyModes[mode]} 미리보기`}>
    <span className="wordmark"><MapArt/>POCKETTECTURE</span>
    <SkyIcon kind={icon}/>
    <span className="weather-readout"><b>서울{live&&weather?.temperature!==undefined?' '+Math.round(weather.temperature)+'°':''}</b>
     <span>{season!=='auto'&&seasons[active]+' · '}{live?seoulClock.format(now):skyModes[mode]+(season==='auto'?' 미리보기':'')}</span>
    </span><ChevronDown size={15}/>
   </summary>
   <div className="sky-options">
    <header><strong>서울의 계절</strong>
     <button data-season="auto" aria-pressed={season==='auto'} onClick={e=>{
      setSeason('auto');e.currentTarget.closest('details')!.open=false;
     }}>{season==='auto'&&<Check size={13}/>}자동 · {seasons[current]}</button>
    </header>
    <div className="season-options">{(Object.keys(seasons) as Season[]).map(value=>
     <button key={value} data-season={value} aria-pressed={season===value} onClick={e=>{
      setSeason(value);e.currentTarget.closest('details')!.open=false;
     }}><SeasonTree value={value}/>{seasons[value]}</button>)}</div>
    <strong>서울의 하늘</strong>
    <div>{(Object.keys(skyModes) as SkyMode[]).map(value=>
     <button key={value} data-mode={value} aria-pressed={mode===value} onClick={e=>{
      setMode(value);
      e.currentTarget.closest('details')!.open=false;
     }}>{value==='live'?<Radio size={23}/>:<SkyIcon kind={value}/>}{skyModes[value]}</button>)}</div>
    <button className="find-sky" disabled={!planet} onClick={e=>{
     planet?.faceSky();e.currentTarget.closest('details')!.open=false;
    }}>{moon?'달 보기':'해 보기'}</button>
    <small>{live?status:'미리보기 중 · 현재를 누르면 서울 시간과 날씨로 돌아가요.'}</small>
   </div>
  </details>
  <button className="globe-button icon" aria-label={globeLabel} title={globeLabel} onClick={toggleOverview}>
   {overview?<StreetMap size={21}/>:<Earth size={21}/>}
  </button>
 </>;
}
