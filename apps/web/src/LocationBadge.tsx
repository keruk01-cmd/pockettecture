import {useEffect,useState} from 'react';
import type {Position} from '../../../packages/contracts/spatial';
import {inSeoul} from '../../../packages/contracts/seoul';
import {neighborhoodAt,type Neighborhood} from './neighborhoods';
export function LocationBadge({position,tracking}:{position:Position|null;tracking:boolean}){
 const [rows,setRows]=useState<Neighborhood[]>([]),[failed,setFailed]=useState(false),[now,setNow]=useState(Date.now());
 useEffect(()=>{const controller=new AbortController();fetch('/geography/seoul-neighborhoods.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>setRows(data.features)).catch(e=>{if(e.name!=='AbortError')setFailed(true);});const timer=setInterval(()=>setNow(Date.now()),15000);return()=>{controller.abort();clearInterval(timer);};},[]);
 const stale=!!position&&now-position.timestamp>120000,name=position?(inSeoul(position)?neighborhoodAt(position,rows):null):null;
 const title=!position?'위치 확인 대기':!inSeoul(position)?'서울 밖':name||'서울 · 지역 확인 중';
 const detail=!position?'내 위치 버튼으로 위치를 확인하세요':stale?'최근 위치 · GPS 갱신 대기':!tracking?'최근 확인한 위치':`GPS 오차 약 ${Math.round(position.accuracy)}m${position.accuracy>100?' · 대략적인 지역':''}`;
 return <div className="location-badge" role="status" aria-live="polite"><span className="location-dot"/><div><small>{stale||!tracking?'최근 내 위치':'현재 내 위치'}</small><strong>{failed&&position&&inSeoul(position)?'서울 · 지역명 연결 지연':title}</strong><span>{detail}</span></div></div>;
}
