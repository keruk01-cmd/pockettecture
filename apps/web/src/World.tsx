import {runtimeModelUrl} from './mobileModels';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {disposeLandmark,setLandmarkRevealed} from './landmarkVisibility';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {pieceModel,box} from './models';
import type {Piece,Placement} from '../../../packages/contracts/demo';
const EMPTY:Placement[]=[];
type Props={pieces:Piece[];locked?:boolean;mode?:'model'|'mobile';placements?:Placement[]};
const clear=disposeLandmark;
export function World({pieces,mode='model',placements=EMPTY,locked=false}:Props){
 const bridgeCard=mode==="model"&&/^PT-(22[7-9]|23[0-4])$/.test(pieces[0]?.id??"");
 const frameBridge=useRef<((model:THREE.Object3D)=>void)|null>(null);
 const host=useRef<HTMLDivElement>(null),rootRef=useRef<THREE.Group|null>(null);const [failed,setFailed]=useState(false);
 // Keep one renderer and orbit controller alive while editing. Only meshes change.
 useEffect(()=>{
 const el=host.current;if(!el)return;let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch{setFailed(true);return;}
 setFailed(false);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setClearColor('#edf1e7',1);el.appendChild(renderer.domElement);
 const scene=new THREE.Scene(),root=new THREE.Group();rootRef.current=root;scene.add(root);
 const camera=new THREE.OrthographicCamera(-5,5,5,-5,.1,100);if(bridgeCard)camera.position.set(5,4.6,11);else camera.position.set(9,8,11);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minPolarAngle=.2;controls.maxPolarAngle=1.45;controls.minZoom=.65;controls.maxZoom=3;controls.target.set(0,mode==='mobile'?3:1.3,0);controls.update();
 scene.add(new THREE.HemisphereLight('#ffffff','#a1ae8d',2.5));const sun=new THREE.DirectionalLight('#fff6de',3);sun.position.set(-15,30,15);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12});sun.shadow.normalBias=.05;scene.add(sun);
 let bridgeBounds:THREE.Box3|null=null;
 const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);let size=mode==='mobile'?7:3.5;
 if(bridgeBounds){
  const b=bridgeBounds,center=b.getCenter(new THREE.Vector3());let extent=.5;
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
   const v=new THREE.Vector3(x,y,z).sub(center).applyQuaternion(camera.quaternion.clone().invert());
   extent=Math.max(extent,Math.abs(v.x)*h/w,Math.abs(v.y));
  }
  size=extent*1.16;
 }camera.left=-size*w/h;camera.right=size*w/h;camera.top=size;camera.bottom=-size;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(el);resize();
 if(bridgeCard)frameBridge.current=model=>{
  bridgeBounds=new THREE.Box3().setFromObject(model);const focus=bridgeBounds.getCenter(new THREE.Vector3());
  camera.position.add(focus).sub(controls.target);controls.target.copy(focus);controls.update();resize();
 };
 let frame=0;const animate=()=>{frame=requestAnimationFrame(animate);if(document.hidden)return;controls.update();renderer.render(scene,camera);};frame=requestAnimationFrame(animate);
 return()=>{frameBridge.current=null;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();clear(root);sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();rootRef.current=null;};
 },[mode,bridgeCard]);
 useEffect(()=>{const root=rootRef.current;if(!root)return;clear(root);let active=true;const abort=new AbortController();setFailed(false);
 const add=(piece:Piece,holder:THREE.Group)=>{if(!piece.modelUrl){const model=pieceModel(piece);if(locked)setLandmarkRevealed(model,false);holder.add(model);return;}
  const full=runtimeModelUrl(piece.modelUrl),url=mode==="model"&&full.startsWith("/studies/bridges/")?full.replace(/\.glb$/,"-detail.glb"):full;
  void fetch(url,{signal:abort.signal}).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer();}).then(b=>new GLTFLoader().parseAsync(b,'')).then(gltf=>{const model=gltf.scene;if(!active){clear(model);return;}const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),scale=(url!==full?5.1:3.8)/Math.max(size.x,size.y,size.z);model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);if(locked)setLandmarkRevealed(model,false);holder.add(model);if(bridgeCard)frameBridge.current?.(model);}).catch(e=>{if(active&&e.name!=='AbortError')setFailed(true);});
 };
 if(mode==='model'){if(pieces[0])add(pieces[0],root);if(!bridgeCard)box(root,5.6,.25,4.8,0,-.25,0,'#dce5d2');}
 else {box(root,11,.11,.12,0,6,0,'#536b5e');box(root,.05,1,.05,0,6,0,'#536b5e');placements.forEach((p,i)=>{const piece=pieces.find(v=>v.id===p.pieceId);if(!piece)return;const x=placements.length===1?0:-4.7+i*9.4/(placements.length-1),g=new THREE.Group();g.scale.setScalar(.48);g.position.set(x,4.3-p.length,0);g.rotation.y=p.rotation*Math.PI/180;root.add(g);add(piece,g);box(root,.025,p.length+.2,.025,x,5.9-p.length-.2,0,'#68786d');});}
 return()=>{active=false;abort.abort();};
 },[pieces,placements,mode,locked,bridgeCard]);
 return <div className="world" ref={host} aria-label="드래그로 회전하는 블록 모형 미리보기">{failed&&<div className="canvas-fallback">3D 미리보기를 열지 못했어요.<br/>다른 브라우저에서 다시 시도해주세요.</div>}</div>;
}
