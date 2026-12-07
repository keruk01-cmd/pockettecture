import {useEffect,useRef,useState} from 'react';
import {Map,Marker,NavigationControl,AttributionControl,setWorkerUrl,type GeoJSONSource} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import {pixelStyle} from './mapStyle';
import type {Piece} from '../../../packages/contracts/demo';
import type {Position} from '../../../packages/contracts/spatial';
setWorkerUrl(workerUrl);
export const SEOUL={longitude:126.991,latitude:37.566};
const sites:Record<string,{longitude:number;latitude:number}>={awning:{longitude:126.9911,latitude:37.5661},brick:{longitude:126.9933,latitude:37.5663},tower:{longitude:126.9951,latitude:37.5681}};
export function coordinates(p:Piece){return p.longitude!==undefined&&p.latitude!==undefined?{longitude:p.longitude,latitude:p.latitude}:sites[p.id]||null;}
type Props={pieces:Piece[];position:Position|null;focus:number;home:number;onSelect:(p:Piece)=>void;onCenter:(p:typeof SEOUL)=>void};
export function SeoulMap({pieces,position,focus,home,onSelect,onCenter}:Props){
 const host=useRef<HTMLDivElement>(null),mapRef=useRef<Map|null>(null),select=useRef(onSelect),center=useRef(onCenter),[ready,setReady]=useState(false),[status,setStatus]=useState('서울 지도를 불러오는 중…');select.current=onSelect;center.current=onCenter;
 useEffect(()=>{if(!host.current)return;let map:Map;try{map=new Map({container:host.current,style:pixelStyle,center:[SEOUL.longitude,SEOUL.latitude],zoom:16.4,pitch:53,bearing:-25,attributionControl:false,maxPitch:65,minZoom:10,maxZoom:19});}catch{setStatus('3D 지도를 열 수 없습니다. WebGL을 지원하는 브라우저를 이용해주세요.');return;}mapRef.current=map;
 map.addControl(new AttributionControl({compact:true}),'bottom-left');map.addControl(new NavigationControl({visualizePitch:true}),'top-right');
 map.on('load',()=>{setReady(true);setStatus('');map.addSource('gps-accuracy',{type:'geojson',data:{type:'FeatureCollection',features:[]}});map.addLayer({id:'gps-area',type:'fill',source:'gps-accuracy',paint:{'fill-color':'#528ce2','fill-opacity':.12}});map.addLayer({id:'gps-edge',type:'line',source:'gps-accuracy',paint:{'line-color':'#528ce2','line-width':1.5,'line-opacity':.5}});});
 map.on('error',()=>setStatus('일부 지도 데이터를 불러오지 못했어요. 인터넷 연결을 확인해주세요.'));
 map.on('idle',()=>{if(map.areTilesLoaded())setStatus('');});map.on('moveend',()=>{const c=map.getCenter();center.current({longitude:c.lng,latitude:c.lat});});
 const observer=new ResizeObserver(()=>map.resize());observer.observe(host.current);return()=>{observer.disconnect();map.remove();mapRef.current=null;};},[]);
 useEffect(()=>{const map=mapRef.current;if(!map||!ready)return;const markers=pieces.flatMap(p=>{const c=coordinates(p);if(!c)return [];const el=document.createElement('button');el.className='city-piece';el.setAttribute('aria-label',`${p.name} ${p.custom?'':'샘플 조각'}`);el.style.setProperty('--block-color',p.color);const cube=document.createElement('span');cube.className='pin-cube';el.append(cube);const dot=document.createElement('span');dot.className='pin-stem';el.append(dot);el.addEventListener('click',()=>select.current(p));return [new Marker({element:el,anchor:'bottom'}).setLngLat([c.longitude,c.latitude]).addTo(map)];});return()=>markers.forEach(m=>m.remove());},[pieces,ready]);
 useEffect(()=>{const map=mapRef.current;if(!map||!ready||!position)return;const el=document.createElement('div');el.className='gps-person';el.setAttribute('aria-label','내 GPS 위치');el.innerHTML='<span class="person-head"></span><span class="person-body"></span>';const marker=new Marker({element:el}).setLngLat([position.longitude,position.latitude]).addTo(map);const ring:number[][]=[];const radius=Math.min(position.accuracy,5000);for(let i=0;i<=64;i++){const a=i/64*Math.PI*2;ring.push([position.longitude+Math.cos(a)*radius/(111320*Math.cos(position.latitude*Math.PI/180)),position.latitude+Math.sin(a)*radius/110574]);}(map.getSource('gps-accuracy') as GeoJSONSource)?.setData({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[ring]}});return()=>{marker.remove();(map.getSource('gps-accuracy') as GeoJSONSource|undefined)?.setData({type:'FeatureCollection',features:[]});};},[position,ready]);
 useEffect(()=>{if(position&&focus>0)mapRef.current?.flyTo({center:[position.longitude,position.latitude],zoom:17,pitch:53,duration:800,essential:false});},[focus,ready]);
 useEffect(()=>{if(home>0)mapRef.current?.flyTo({center:[SEOUL.longitude,SEOUL.latitude],zoom:16.4,pitch:53,bearing:-25,duration:800});},[home]);
 return <div className="seoul-map"><div className="map-canvas" ref={host}/>{status&&<div className="map-status" role="status">{status}<button onClick={()=>{setStatus('다시 불러오는 중…');const m=mapRef.current;if(m){m.setStyle(pixelStyle);setReady(false);m.once('style.load',()=>{setReady(true);setStatus('');if(!m.getSource('gps-accuracy')){m.addSource('gps-accuracy',{type:'geojson',data:{type:'FeatureCollection',features:[]}});m.addLayer({id:'gps-area',type:'fill',source:'gps-accuracy',paint:{'fill-color':'#528ce2','fill-opacity':.12}});}});}}}>재시도</button></div>}</div>;
}
