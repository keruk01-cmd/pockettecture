import {useRef,type PointerEvent} from 'react';
import type {PlanetScene} from './PlanetScene';

const degrees=180/Math.PI;
type Gesture={id:number;x:number;y:number;yaw:number;dragged:boolean};

export function MapCompass({planet}:{planet:PlanetScene|null}){
 const gesture=useRef<Gesture|null>(null);
 const ignoreClick=useRef(false);
 const bearing=useRef<HTMLOutputElement>(null);
 function showHeading(yaw:number){
  if(bearing.current)bearing.current.value=String((360-Math.round(yaw*degrees)%360)%360).padStart(3,'0')+'°';
 }
 function down(e:PointerEvent<HTMLButtonElement>){
  if(!planet||!e.isPrimary||e.button!==0)return;
  ignoreClick.current=false;
  gesture.current={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:planet.yaw,dragged:false};
  e.currentTarget.setPointerCapture(e.pointerId);
 }
 function move(e:PointerEvent<HTMLButtonElement>){
  const g=gesture.current;
  if(!planet||!g||g.id!==e.pointerId)return;
  const dx=e.clientX-g.x;
  if(!g.dragged&&Math.abs(dx)<4)return;
  if(!g.dragged)planet.onViewMove?.();
  g.dragged=true;
  e.currentTarget.dataset.dragging='true';
  planet.targetYaw=g.yaw+dx*1.5/degrees;
  showHeading(planet.targetYaw);
 }
 function finish(e:PointerEvent<HTMLButtonElement>){
  if(gesture.current?.id!==e.pointerId)return;
  // Touch synthesis can omit click after pointer capture. Complete the tap here.
  const tap=e.type==='pointerup'&&!gesture.current.dragged&&Math.hypot(e.clientX-gesture.current.x,e.clientY-gesture.current.y)<9;
  ignoreClick.current=!tap||e.pointerType==='touch';
  if(tap&&e.pointerType==='touch')planet?.resetNorth();
  gesture.current=null;
  delete e.currentTarget.dataset.dragging;
 }
 return <button className="north-button" aria-label="카메라 정북 방향으로"
  title="눌러서 정북으로 · 좌우로 밀어 회전" aria-describedby="compass-help"
  onPointerDown={down} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
  onClick={e=>{if(e.detail===0||!ignoreClick.current)planet?.resetNorth();ignoreClick.current=false;}}
  onKeyDown={e=>{
   if(!planet||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();planet.onViewMove?.();
   planet.targetYaw+=(e.key==='ArrowLeft'?1:-1)*15/degrees;
   showHeading(planet.targetYaw);e.currentTarget.dataset.turning='true';
  }}
  onBlur={e=>{delete e.currentTarget.dataset.turning;}}
  onKeyUp={e=>{delete e.currentTarget.dataset.turning;}}>
  <span hidden id="compass-help">한 번 누르면 북쪽을 봅니다. 좌우로 밀거나 화살표 키로 회전하세요.</span>
  <svg viewBox="0 0 60 60" aria-hidden="true">
   <g className="compass-dial">
    {[0,90,180,270].map(angle=><path key={angle} transform={`rotate(${angle} 30 30)`} d="M22 6.5a25 25 0 0 0-15.5 15.5" stroke="currentColor" strokeOpacity=".35" fill="none" strokeWidth="1.2"/>)}
    <path d="M4 30h5m42 0h5M30 51v5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    <g className="north-letter"><path d="M27 11V4l6 7V4" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></g>
    <path d="M30 14 37 30 30 47 23 30Z" fill="#fffbef"/>
    <path d="M30 14 37 30H23Z" fill="#ff6349"/>
    <path d="M30 14 37 30 30 47Z" fill="#102039" opacity=".2"/>
    <circle cx="30" cy="30" r="2.6" fill="#162539"/>
   </g>
  </svg>
  <output ref={bearing} aria-hidden="true"/>
 </button>;
}
