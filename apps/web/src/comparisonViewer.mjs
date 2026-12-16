import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const byId=id=>document.getElementById(id);
const subject=byId('subject'), selectors=[byId('left'),byId('right')];
const canvases=[...document.querySelectorAll('canvas')], messages=[...document.querySelectorAll('.msg')];
const poseButtons=[...document.querySelectorAll('[data-pose]')],clipLabels=[...document.querySelectorAll('.clip-label')];
let animalPose='idle';
const loader=new GLTFLoader(), camera=new THREE.PerspectiveCamera(36,1,.01,10000);
const oblique=new THREE.Vector3(1,.74,1.25).normalize();
let catalog,entry,panes=[],activeLoad,playing=false,elapsed=0,lastTime=0,frame=0,fit=1;
const format=n=>n.toLocaleString('ko-KR');
const size=n=>n>=1000000?(n/1000000).toFixed(2)+' MB':n>=1000?(n/1000).toFixed(1)+' kB':format(n)+' B';
function draw(){
  for(const p of panes)p.renderer.render(p.scene,camera);
}
function animate(now){
  if(!playing)return;
  elapsed+=Math.min((now-lastTime)/1000,.1);lastTime=now;
  panes.forEach(p=>p.mixer?.setTime(elapsed));draw();frame=requestAnimationFrame(animate);
}
function playback(on){
  playing=on;cancelAnimationFrame(frame);
  byId('motion').textContent=on?'동작 일시정지':'동작 재생';
  byId('motion').setAttribute('aria-pressed',String(on));
  if(on){lastTime=performance.now();frame=requestAnimationFrame(animate);}
}
function initPane(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setClearColor(0xe7ece4);
  const scene=new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfffcf0,0xc0cbbd,2));
  const sun=new THREE.DirectionalLight(0xfff8ed,2.4);
  sun.position.set(5,9,6);scene.add(sun);
  const controls=new OrbitControls(camera,canvas);controls.enablePan=false;
  controls.addEventListener('change',draw);
  return {renderer,scene,controls};
}
function resize(){
  for(const [i,p] of panes.entries()){
    const {width,height}=canvases[i].getBoundingClientRect();
    p.renderer.setSize(Math.round(width),Math.round(height),false);
  }
  if(!panes.length)return;
  const {clientWidth:w,clientHeight:h}=canvases[0];
  camera.aspect=w/h;camera.updateProjectionMatrix();
  reframe();draw();
}
function dispose(scene){
  const materials=new Set();
  scene.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of [].concat(o.material))materials.add(m);});
  materials.forEach(m=>m.dispose());
}
function clear(p){
  if(!p.model)return;
  p.mixer?.stopAllAction();p.mixer?.uncacheRoot(p.model);
  p.scene.remove(p.model);dispose(p.model);p.model=null;p.mixer=null;p.bounds=null;p.clips=[];
}
function selectAnimalMotion(){
  const idle=animalPose==='idle',swimming=entry.id==='EG-dolphin';
  const clipName=idle?'Idle':swimming?'Swim':'Walk';
  const movement=panes.flatMap(p=>p.clips).find(c=>c.name===clipName);
  let canPlay=false;
  for(const [i,p] of panes.entries()){
    p.mixer.stopAllAction();
    p.model.position.copy(p.origin);
    let clip=p.clips.find(c=>c.name===clipName);
    let label=idle?(swimming?'수면 대기':'서 있기'):(swimming?'헤엄치기':'걷기');
    if(!clip&&!idle){
      clip=p.clips.find(c=>c.name==='Cycle');
      if(clip)label='기존 이동 동작';
    }
    if(clip){
      canPlay=true;p.mixer.clipAction(clip).reset().play();
      if(clip.name==='Cycle'&&movement){
        // Match the path of the selected revision while preserving the old gait.
        if(!p.pathClip)p.pathClip=new THREE.AnimationClip('ComparisonPath',movement.duration,
          movement.tracks.filter(t=>t.name.startsWith('Travel.')));
        p.mixer.clipAction(p.pathClip).reset().play();
        label+=' · 같은 이동 경로';
      }
    }else label='기본 자세 · 대기 클립 없음';
    clipLabels[i].textContent=label;
    const duration=idle?2:movement?.duration??clip?.duration??0;
    const bounds=new THREE.Box3();
    for(let t=0;t<=duration;t+=.25){
      p.mixer.setTime(t);bounds.expandByObject(p.model,true);
    }
    p.bounds=bounds;p.mixer.setTime(0);
  }
  byId('motion').disabled=!canPlay;
  return canPlay;
}
const origin=new THREE.Vector3();
function view(direction,distance=fit,target=origin){
  camera.position.copy(direction).normalize().multiplyScalar(distance).add(target);
  camera.lookAt(target);
  panes.forEach(p=>p.controls.target.copy(target));
  panes.forEach(p=>p.controls.update());draw();
}
function reframe(){
  if(!panes[0]?.bounds||!panes[1]?.bounds)return;
  const oldFit=fit,target=panes[0].controls.target.clone(),direction=camera.position.clone().sub(target),zoom=direction.length()/oldFit;
  const height=Math.max(...panes.map(p=>p.bounds.max.y-p.bounds.min.y));
  let radius=0;
  for(const p of panes){
    const b=p.bounds, center=b.getCenter(new THREE.Vector3()),dims=b.getSize(new THREE.Vector3());
    p.model.position.copy(p.origin).sub(new THREE.Vector3(center.x,b.min.y+height/2,center.z));
    radius=Math.max(radius,Math.hypot(dims.x,height,dims.z)/2);
  }
  const half=Math.min(THREE.MathUtils.degToRad(camera.fov/2),Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect));
  fit=Math.max(.01,radius/Math.sin(half)*1.035);
  camera.near=fit/2000;camera.far=fit*20;camera.updateProjectionMatrix();
  panes.forEach(p=>{p.controls.minDistance=fit*.12;p.controls.maxDistance=fit*5;});
  view(direction,fit*THREE.MathUtils.clamp(zoom,.12,5),target);
}
function updateCosts(versions){
  byId('lh').textContent='왼쪽 '+versions[0].key;byId('rh').textContent='오른쪽 '+versions[1].key;
  const rows=[['bytes','GLB 원본',size],['gzip','gzip 압축',size],['triangles','삼각형',format],['meshes','메시',format]];
  byId('costs').replaceChildren(...rows.map(([key,label,fmt])=>{
    const a=versions[0][key],b=versions[1][key],d=b-a,sign=d>0?'+':d<0?'−':'';
    const row=document.createElement('tr');
    for(const [i,value] of [label,fmt(a),fmt(b),d?sign+fmt(Math.abs(d))+' ('+sign+(Math.abs(d)*100/a).toFixed(1)+'%)':'0'].entries()){
      const cell=row.insertCell();cell.textContent=value;
      if(i>0&&i<3&&['bytes','gzip'].includes(key))cell.title=format(i===1?a:b)+' B';
      if(i===3)cell.className=d<0?'decrease':d>0?'increase':'';
    }return row;
  }));
}
const selected=()=>selectors.map(s=>entry.versions.find(v=>v.key===s.value));
async function getBlob(url,signal){
  const response=await fetch(url,{signal});
  if(!response.ok)throw Error('HTTP '+response.status);
  return response.blob();
}
async function loadPair(reset=false){
  activeLoad?.abort();
  const controller=new AbortController();activeLoad=controller;
  const versions=selected();updateCosts(versions);
  const animal=entry.category==='animal',resume=reset?!matchMedia('(prefers-reduced-motion: reduce)').matches:playing;
  byId('animal-actions').hidden=!animal;byId('motion').disabled=true;
  poseButtons.forEach(button=>button.disabled=true);byId('side').hidden=!animal;
  clipLabels.forEach(el=>el.textContent='');
  byId('retry').hidden=true;playback(false);elapsed=0;
  if(!panes.length){
    messages.forEach(m=>m.textContent='3D 표시는 WebGL 지원 브라우저에서 이용할 수 있습니다.');return;
  }
  const direction=camera.position.clone().sub(panes[0].controls.target),zoom=direction.length()/fit;
  panes.forEach(p=>p.controls.target.set(0,0,0));
  panes.forEach(clear);draw();
  messages.forEach(m=>m.textContent='모델 불러오는 중…');
  const results=await Promise.allSettled(versions.map(async v=>{
    const data=await getBlob(v.url,controller.signal);
    return loader.parseAsync(await data.arrayBuffer(),new URL('.',location.href).href);
  }));
  if(controller.signal.aborted){for(const r of results)if(r.status==='fulfilled')dispose(r.value.scene);return;}
  for(const [i,r] of results.entries()){
    if(r.status==='rejected'){
      messages[i].textContent='모델을 불러오지 못했습니다.';byId('retry').hidden=false;continue;
    }
    const p=panes[i],{scene,animations}=r.value;
    p.model=new THREE.Group();p.model.add(scene);p.scene.add(p.model);
    if(animations.some(c=>c.name==='Cycle'))scene.name='Travel';
    p.clips=animations;p.pathClip=null;p.mixer=new THREE.AnimationMixer(p.model);
    p.origin=p.model.position.clone();p.bounds=new THREE.Box3().setFromObject(p.model,true);
    messages[i].textContent='';
  }
  if(results.some(r=>r.status==='rejected')){draw();return;}
  let canPlay=false;
  if(animal){poseButtons.forEach(button=>button.disabled=false);canPlay=selectAnimalMotion();}
  else byId('motion').disabled=false;
  camera.position.copy(reset?oblique:direction.normalize()).multiplyScalar(fit*(reset?1:zoom));
  reframe();if(canPlay&&resume)playback(true);
}
function selectEntry(id){
  entry=catalog.find(item=>item.id===id)||catalog[0];
  if(entry.category==='animal'){
    const swimming=entry.id==='EG-dolphin';
    for(const button of poseButtons){
      const idle=button.dataset.pose==='idle';
      button.textContent=swimming?(idle?'수면 대기':'헤엄치기'):(idle?'서 있기':'걷기');
    }
  }
  const entries=catalog.filter(x=>x.category===entry.category);
  if(entry.category==='building'){
    const groups=[];
    for(const phase of [1,2,3,0]){
      const items=entries.filter(x=>(x.phase??0)===phase);
      if(!items.length)continue;
      const group=document.createElement('optgroup');
      group.label=phase?phase+'차 · '+items.length+'곳':'기존 대조군';
      group.append(...items.map(x=>new Option(x.name,x.id)));
      groups.push(group);
    }
    subject.replaceChildren(...groups);
  }else subject.replaceChildren(...entries.map(x=>new Option(x.name,x.id)));
  subject.value=entry.id;
  document.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===entry.category)));
  for(const [i,s] of selectors.entries()){
    s.replaceChildren(...entry.versions.map(v=>new Option(v.key,v.key)));
    s.selectedIndex=Math.max(0,entry.versions.length-2+i);
    s.disabled=entry.versions.length===1;
  }
  byId('type').textContent=entry.type;
  byId('feature').hidden=!entry.reviewView;
  if(entry.reviewView)byId('feature').textContent=entry.reviewView.label;
  const reference=byId('source');reference.hidden=!entry.reference;
  if(entry.reference)reference.href=entry.reference;
  const latest=entry.versions.at(-1).key;
  byId('note').textContent=entry.note.startsWith(latest)?entry.note:latest+' · '+entry.note;
  const detail=byId('detail');detail.hidden=!['PT-001','PT-007','PT-017','PT-019','PT-028'].includes(entry.id);
  detail.href='./details.html#'+entry.id;
  history.replaceState(null,'','#'+entry.id);loadPair(true);
}
try{
  for(const canvas of canvases)panes.push(initPane(canvas));
}catch(error){panes.forEach(p=>{p.controls.dispose();p.renderer.dispose();});panes=[];}
resize();new ResizeObserver(resize).observe(canvases[0]);
byId('reset').onclick=()=>view(oblique);
byId('feature').onclick=()=>{
  const v=entry.reviewView,p=panes[1];
  if(!v||!p?.model||!p.bounds)return;
  const focus=new THREE.Vector3(...v.point).add(p.model.position).sub(p.origin);
  view(new THREE.Vector3(...v.direction),fit*v.distance,focus);
};
byId('front').onclick=()=>view(entry?.category==='animal'?new THREE.Vector3(1,0,0):new THREE.Vector3(0,0,1));
byId('side').onclick=()=>view(entry?.category==='animal'?new THREE.Vector3(0,0,1):new THREE.Vector3(1,0,0));
for(const button of poseButtons){
  button.onclick=()=>{
    animalPose=button.dataset.pose;
    poseButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    playback(false);elapsed=0;
    const canPlay=selectAnimalMotion();
    reframe();if(canPlay)playback(true);
  };
}
byId('top').onclick=()=>view(new THREE.Vector3(0,1,.00001));
byId('motion').onclick=()=>playback(!playing);byId('retry').onclick=()=>loadPair(true);
selectors.forEach(s=>s.onchange=()=>loadPair());
document.querySelectorAll('.download').forEach((b,i)=>b.onclick=async()=>{
  const v=selected()[i],id=entry.id;
  try{
    const blob=await getBlob(v.url),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=id+'_'+v.key+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch{byId('status').textContent='파일 저장에 실패했습니다. 다시 시도해주세요.';}
});
try{
  const response=await fetch('./catalog.json');if(!response.ok)throw Error();
  catalog=await response.json();
  document.querySelectorAll('[data-group]').forEach(b=>{
    const items=catalog.filter(x=>x.category===b.dataset.group);
    b.textContent=(b.dataset.group==='building'?'건축물 ':'동물 ')+items.length;
    b.onclick=()=>selectEntry(items[0].id);
  });
  subject.onchange=()=>selectEntry(subject.value);window.onhashchange=()=>selectEntry(location.hash.slice(1));
  selectEntry(location.hash.slice(1));
}catch{byId('status').textContent='비교 목록을 불러오지 못했습니다. 페이지를 새로 고쳐주세요.';}
