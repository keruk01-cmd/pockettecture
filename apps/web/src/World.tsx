import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {building,box,tree} from './models';
import type {Piece,Placement} from '../../../packages/contracts/demo';
type Props={pieces:Piece[];mode?:'map'|'model'|'mobile';onSelect?:(id:string)=>void;placements?:Placement[];zoom?:number;reset?:number;active?:string};
export function World({pieces,mode='map',onSelect,placements=[],zoom=1,reset=0,active}:Props){
 const host=useRef<HTMLDivElement>(null),select=useRef(onSelect);select.current=onSelect;const [failed,setFailed]=useState(false);
 const cameraRef=useRef<THREE.OrthographicCamera|null>(null);
 useEffect(()=>{if(cameraRef.current){cameraRef.current.zoom=zoom;cameraRef.current.updateProjectionMatrix();}},[zoom]);
 useEffect(()=>{
 const el=host.current;if(!el)return;let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch{setFailed(true);return;}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setClearColor(mode==='map'?'#e8f0e5':'#edf1e7',1);el.appendChild(renderer.domElement);
 const scene=new THREE.Scene();const camera=new THREE.OrthographicCamera(-16,16,16,-16,.1,160);cameraRef.current=camera;
 camera.position.set(mode==='map'?27:9,mode==='map'?31:8,mode==='map'?31:11);camera.zoom=zoom;
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=mode==='map';controls.minPolarAngle=.3;controls.maxPolarAngle=1.28;controls.enableZoom=true;controls.minZoom=.65;controls.maxZoom=3;controls.target.set(0,mode==='map'?0:1.3,0);controls.update();
 const ambient=new THREE.HemisphereLight('#ffffff','#a1ae8d',2.5);scene.add(ambient);const sun=new THREE.DirectionalLight('#fff6de',3);sun.position.set(-15,30,15);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30});sun.shadow.normalBias=.05;scene.add(sun);
 const root=new THREE.Group();scene.add(root);const targets:THREE.Object3D[]=[];const pins:THREE.Group[]=[];
 if(mode==='map'){
 box(root,50,.22,46,0,-.4,0,'#dfe9d7');
 for(const x of [-12,-2,10]){box(root,2.9,.03,42,x,-.15,0,'#fbfaf0');for(let z=-19;z<20;z+=2.4)box(root,.1,.02,1,x,-.1,z,'#d9d9c5');}
 for(const z of [-12,0,12])box(root,48,.035,2.8,0,-.13,z,'#fbfaf0');
 box(root,48,.04,4.1,0,-.09,-18,'#93c9c8');box(root,48,.05,.4,0,-.06,-15.8,'#c9d7b7');
 for(let i=-20;i<22;i+=4)box(root,1.2,.02,.04,i,-.04,-18,'#d1e9de');
 for(const x of [-12,-2,10]){box(root,3.4,.3,5,x,-.12,-18,'#e6dfc9');for(let j=0;j<5;j++)box(root,.33,.025,1.9,x-1+j*.5,-.06,1.7,'#d7dbc9');}
 // Deterministic surrounding blocks; original geometry, no game assets.
 for(let i=0;i<38;i++){const x=((i*17)%39)-20,z=((i*13)%29)-14;if([-12,-2,10].some(v=>Math.abs(x-v)<2.8)||Math.abs(z)<2.8||Math.abs(z-12)<2.8||pieces.some(p=>Math.hypot(p.x-x,p.z-z)<4.5))continue;const h=1.3+(i%4)*.7;box(root,2+(i%2)*.5,h,2.4,x,0,z,['#c7d3c0','#d7dccb','#d7d1bd','#bdcfbf'][i%4]);box(root,2.2+(i%2)*.5,.15,2.6,x,h,z,'#e5e5d4');box(root,.6,.3,.65,x+.4,h+.15,z-.4,'#b6c5af');}
 for(let i=0;i<29;i++){const x=((i*11)%43)-21,z=((i*7)%31)-14;if(pieces.some(p=>Math.hypot(p.x-x,p.z-z)<3))continue;tree(root,x,z,.65+(i%3)*.13);}
 for(const p of pieces){const g=building(p.kind,p.color);g.position.set(p.x,0,p.z);g.userData.pieceId=p.id;root.add(g);targets.push(g);
 const pin=new THREE.Group();box(pin,.8,.8,.8,0,0,0,p.id===active?'#e4a23d':'#f27a4f');pin.rotation.z=Math.PI/4;pin.position.set(p.x,5.6,p.z);root.add(pin);pins.push(pin);
 const ring=new THREE.Mesh(new THREE.RingGeometry(2.2,2.28,48),new THREE.MeshBasicMaterial({color:p.id===active?'#f08050':'#9cb59a',side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(p.x,.02,p.z);root.add(ring);}
 const avatar=new THREE.Group();box(avatar,.5,.7,.4,0,.3,0,'#f28a5f');box(avatar,.42,.42,.42,0,1,0,'#e7bd95');box(avatar,.5,.17,.49,0,1.4,0,'#f5d175');box(avatar,.18,.3,.22,-.15,0,0,'#465b57');box(avatar,.18,.3,.22,.15,0,0,'#465b57');avatar.position.set(-2,0,3);root.add(avatar);
 const ring=new THREE.Mesh(new THREE.RingGeometry(1.35,1.42,48),new THREE.MeshBasicMaterial({color:'#5e9c83',side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(-2,.03,3);root.add(ring);
 }else if(mode==='model'){
 const p=pieces[0];if(p)root.add(building(p.kind,p.color));box(root,5.6,.35,4.8,0,-.35,0,'#dce5d2');tree(root,2,-1,.65);
 }else{
 box(root,11,.11,.12,0,6,0,'#536b5e');box(root,.05,1,.05,0,6,0,'#536b5e');
 placements.forEach((p,i)=>{const piece=pieces.find(v=>v.id===p.pieceId);if(!piece)return;const x=placements.length===1?0:-4.7+i*9.4/(placements.length-1);const g=building(piece.kind,piece.color);g.scale.setScalar(.48);g.position.set(x,4.3-p.length,0);g.rotation.y=p.rotation*Math.PI/180;root.add(g);box(root,.025,p.length+.2,.025,x,5.9-p.length-.2,0,'#68786d');});controls.target.set(0,3,0);
 }
 const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);const size=mode==='map'?(w<600?15:17):mode==='mobile'?8:4.5;camera.left=-size*w/h;camera.right=size*w/h;camera.top=size;camera.bottom=-size;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(el);resize();
 let down={x:0,y:0};const pointerdown=(e:PointerEvent)=>{down={x:e.clientX,y:e.clientY};};const click=(e:PointerEvent)=>{if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)return;const rect=el.getBoundingClientRect();const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=ray.intersectObjects(targets,true)[0];if(hit){let o:THREE.Object3D|null=hit.object;while(o&&!o.userData.pieceId)o=o.parent;if(o)select.current?.(o.userData.pieceId);}};
 renderer.domElement.addEventListener('pointerdown',pointerdown);renderer.domElement.addEventListener('pointerup',click);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let frame=0;const animate=(t:number)=>{frame=requestAnimationFrame(animate);if(!reduced)pins.forEach((p,i)=>p.position.y=5.6+Math.sin(t*.0018+i)*.22);controls.update();renderer.render(scene,camera);};frame=requestAnimationFrame(animate);
 return()=>{cancelAnimationFrame(frame);observer.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',pointerdown);renderer.domElement.removeEventListener('pointerup',click);scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());}});renderer.dispose();renderer.domElement.remove();cameraRef.current=null;};
 // Scene rebuilds only for scene inputs; callback is kept in a ref.
 },[pieces,mode,placements,reset,active]);
 return <div className="world" ref={host} aria-label={mode==='map'?'드래그로 회전하고 건물을 눌러 살펴보는 예시 동네':'블록 건축 3D 미리보기'}>{failed&&<div className="canvas-fallback">3D 화면을 열 수 없어요.<br/>아래 목록에서 조각을 살펴보세요.</div>}</div>;
}
