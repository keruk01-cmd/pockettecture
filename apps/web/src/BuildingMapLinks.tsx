import {seoulLandmarks} from '../../../packages/contracts/seoul-landmarks';
import type {Coordinate} from './planetGeometry';
import './mapLinks.css';
const places=new Map<string,Coordinate>(seoulLandmarks.map(p=>[p.id,p]));
export function BuildingMapLinks({id,name,district='',coordinate}:{id:string;name?:string;district?:string;coordinate?:Coordinate|null}){
 const p=coordinate??places.get(id);
 const place=name?.replace(/\s*[（(][^()（）]*[)）]\s*$/,'').trim()||name;
 if(!place&&!p)return null;
 const query=encodeURIComponent(place?['서울',district,place].filter(Boolean).join(' '):p!.latitude+', '+p!.longitude);
 const kakao=p?'https://map.kakao.com/link/map/'+encodeURIComponent(place||'건물 위치')+','+p.latitude+','+p.longitude:'https://map.kakao.com/link/search/'+query;
 return <div className="building-map-links" aria-label="외부 지도"><a href={'https://map.naver.com/p/search/'+query} target="_blank" rel="noreferrer">네이버지도 ↗</a><a href={kakao} target="_blank" rel="noreferrer">카카오맵 ↗</a></div>;
}
