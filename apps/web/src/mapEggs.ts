import {animateReviewedAnimal, reviewedAnimalFactory} from './reviewedAnimals.ts';
import * as THREE from 'three';
import {Figure,type Animal} from './animalFigures.ts';
import {habitatFigure} from './habitatFigures.ts';
import {fromMeters,localMeters,placeOnSurface,type Coordinate} from './planetGeometry.ts';

type Motif='sun'|'mountain'|'water'|'rock'|'cloud'|'pine'|'herb'|'snowman';
type Site={kind:Animal|Motif;name:string;place:string;longitude:number;latitude:number;longevity?:boolean};
const sites:Site[]=[
 {kind:'whale',name:'고래',place:'한강',longitude:126.934,latitude:37.531},
 {kind:'rabbit',name:'선유도 토끼',place:'선유도공원',longitude:126.9025,latitude:37.5425},
 {kind:'dolphin',name:'한강 돌고래',place:'반포한강공원 앞 한강',longitude:126.9994,latitude:37.5182},
 {kind:'duck',name:'청둥오리',place:'밤섬 물가',longitude:126.9207,latitude:37.5381},
 {kind:'crane',name:'두루미',place:'강서습지생태공원',longitude:126.8187,latitude:37.5865},
 {kind:'pigeon',name:'비둘기',place:'보라매공원',longitude:126.9193,latitude:37.4913},
 {kind:'cat',name:'한강 꽁냥이',place:'동작대교 동쪽 한강 · 얼음 조각',longitude:126.9871,latitude:37.5128},
 {kind:'dog',name:'시고르자브종',place:'월드컵공원 평화의공원',longitude:126.8929,latitude:37.5634},
 {kind:'chicken',name:'닭',place:'서울어린이대공원',longitude:127.0797,latitude:37.5491},
 {kind:'snowman',name:'눈사람',place:'올림픽공원 나홀로나무 언덕',longitude:127.1237,latitude:37.5211},
 {kind:'monster',name:'한강괴물',place:'원효대교 남단 · 여의도한강공원',longitude:126.9356,latitude:37.5273},
 {kind:'tiger',name:'호랑이',place:'북한산',longitude:126.987,latitude:37.650},
 {kind:'deer',name:'사슴',place:'서울숲',longitude:127.037,latitude:37.544,longevity:true},
 {kind:'elephant',name:'코끼리',place:'어린이대공원',longitude:127.0837,latitude:37.5505},
 {kind:'zebra',name:'얼룩말',place:'어린이대공원',longitude:127.085,latitude:37.551},
 {kind:'painting',name:'까치호랑이',place:'북촌',longitude:126.984,latitude:37.577},
 {kind:'rabbit',name:'토끼',place:'서울식물원',longitude:126.835,latitude:37.570},
 {kind:'heron',name:'왜가리',place:'강서습지생태공원',longitude:126.818,latitude:37.587},
 {kind:'fox',name:'여우',place:'불암산',longitude:127.080,latitude:37.666},
 {kind:'duck',name:'청둥오리',place:'고덕수변생태공원',longitude:127.15347,latitude:37.57082},
 {kind:'squirrel',name:'다람쥐',place:'관악산',longitude:126.946,latitude:37.449},
 {kind:'sun',name:'해',place:'하늘공원',longitude:126.8852,latitude:37.5687,longevity:true},
 {kind:'mountain',name:'산',place:'아차산',longitude:127.100,latitude:37.565,longevity:true},
 {kind:'water',name:'물',place:'선유도공원',longitude:126.9001,latitude:37.5434,longevity:true},
 {kind:'rock',name:'바위',place:'인왕산',longitude:126.9592,latitude:37.5848,longevity:true},
 {kind:'cloud',name:'구름',place:'남산',longitude:126.987,latitude:37.5521,longevity:true},
 {kind:'pine',name:'소나무',place:'솔밭근린공원',longitude:127.013,latitude:37.652,longevity:true},
 {kind:'herb',name:'불로초',place:'양재시민의숲',longitude:127.036,latitude:37.4706,longevity:true},
 {kind:'turtle',name:'거북',place:'올림픽공원 몽촌해자',longitude:127.1198,latitude:37.519,longevity:true},
 {kind:'crane',name:'학',place:'중랑천 철새보호구역',longitude:127.0466,latitude:37.5534,longevity:true}
];
const motifs=new Set<string>(['sun','mountain','water','rock','cloud','pine','herb','snowman']);
function natureFigure(kind:Motif){
 const f=new Figure(),b=f.part.bind(f);
 const rock=new THREE.IcosahedronGeometry(.53,0),round=new THREE.SphereGeometry(.5,20,12).toNonIndexed(),peak=new THREE.ConeGeometry(.5,1,6).toNonIndexed();
 for(const g of [rock,round,peak])g.deleteAttribute('uv');
 if(kind==='snowman'){
  b(-.15,-.05,0,7.4,.42,6.18,'#e3edeb');b(-2.15,-.06,1.37,4.01,.32,4.36,'#e3edeb');
  b(0,2.35,0,5.1,4.7,4.62,'#deebed');b(.05,5.5,0,3.66,3.29,3.44,'#f0f5ef');
  b(0,7.37,0,4,.45,3.85,'#344756');b(-.13,8.02,0,2.75,1.51,2.8,'#354857',.08);
  b(0,4.32,0,3.94,.67,3.74,'#b94b38');b(-.95,3.48,1.98,.74,1.79,.39,'#c9583c',-.17);
  for(const side of [-1,1]){b(side*.79,5.87,1.75,.44,.48,.29,'#34434a');b(side*3.02,3.57,0,2.38,.33,.38,'#826345',side*.46);}
  b(0,5.38,2.19,.56,.54,1.18,'#e89441');for(const y of [1.76,2.8])b(0,y,2.33,.5,.5,.25,'#46535a');
 }else if(kind==='sun'){
  const disc=new THREE.CylinderGeometry(.5,.5,1,32).toNonIndexed();
  disc.scale(1,.14,1).rotateX(Math.PI*.40);disc.deleteAttribute('uv');
  b(0,6.2,0,7.2,7.2,7.2,'#df6844',0,disc);disc.dispose();
 }else if(kind==='mountain'){
  for(const [x,z,h,w,col] of [[-2.8,.6,5.3,6,'#57918d'],[.1,-.7,9.8,7.8,'#34726c'],[3,.7,5.9,5.8,'#79a286']] as const){
   b(x,h/2,z,w,h,w*.8,col,0,peak);b(x,h*.84,z,w*.32,h*.32,w*.256,'#b8c5a8',0,peak);
  }
 }else if(kind==='water'){
  for(const [i,z] of [-1.5,.45,2].entries()){
   const curve=new THREE.CatmullRomCurve3([[-4,1],[-2.6,1.2],[-.8,2.6],[.9,4.15],[2.6,4.65],[3.35,3.9],[2.97,3.25]].map(([x,y])=>new THREE.Vector3(x,y-i*.35,z)));
   const wave=new THREE.TubeGeometry(curve,18,.56,7,false).toNonIndexed();wave.deleteAttribute('uv');b(0,0,0,1,1,1,['#338a9b','#73c5c4','#c9ede0'][i],0,wave);wave.dispose();
  }
 }else if(kind==='rock'){
  b(-1.45,2.35,.2,6.2,5.9,5.2,'#89978a',-.25,rock);b(1.5,3.5,-.5,5.3,8.4,5.6,'#647d78',.19,rock);
  b(2.7,1,.9,3.3,2.7,3.8,'#afb297',.1,rock);
 }else if(kind==='cloud'){
  for(const [x,y,z,w,h] of [[-3,4.1,0,5,2.7],[-.7,5.25,-.1,5.7,4.7],[1.7,4.75,.2,4.2,4],[3.5,3.85,0,4.4,2.45],[0,3.85,.9,7.2,2.1]])b(x,y,z,w,h,3.45,'#e5eee3',0,round);
 }else if(kind==='pine'){
  b(0,2,0,1.45,4.7,1.45,'#815e44',-.22);b(-.1,5.1,0,1.18,3.4,1.25,'#72503c',.4);
  for(const [x,y,angle,w] of [[-2.1,4.3,.35,5.3],[2,5.3,-.3,5],[-.5,7.45,.1,6.1]]){
   b(x*.63,y,0,3.35,.7,.74,'#775841',angle);b(x,y+1,0,w,2.05,4,'#306751',angle*.3,round);b(x-.28,y+1.54,-.12,w*.75,1.36,3.2,'#508368',0,round);
  }
 }else{
  for(const [x,y,z,s] of [[-.3,4.3,0,1],[2.05,2.65,.95,.68],[-2.25,2,-.6,.59]]){
   b(x,y*.5,z,.95*s,y,.95*s,'#b28653',-.19);
   b(x+.52*s,y,z,5*s,1.4*s,4.1*s,'#e4b977',-.09,round);
   b(x+.49*s,y+.3*s,z,4.5*s,1.3*s,3.65*s,'#a64e39',-.09,round);
   b(x+.34*s,y+.7*s,z,2.5*s,.65*s,2.2*s,'#c57c4c',-.09,round);
  }
 }
 rock.dispose();round.dispose();peak.dispose();f.joint('motif');return f.root;
}
export function makeEggs(){
 const root=new THREE.Group();
 const reviewedAnimal=reviewedAnimalFactory();
 for(const site of sites){
  const anchor=new THREE.Group(),{kind,name,place,longitude,latitude,longevity}=site;
  anchor.userData={kind,name:longevity?'십장생 · '+name:name,place,coordinate:{longitude,latitude},longevity:!!longevity};
  const reviewed=reviewedAnimal(kind);
  if(reviewed)anchor.userData.modelRevision='v03';
  const model=reviewed??(motifs.has(kind)?natureFigure(kind as Motif):habitatFigure(kind as Animal));
  if(kind==='cat'){
   const ice=new Figure();
   ice.part(-.42,.48,0,10.7,.95,6.5,'#89c9d2',-.012);ice.part(.51,.94,.1,9.5,.46,6.26,'#d2eff0');
   ice.part(1.1,.54,2.97,6.4,.68,1.7,'#b4e2e6');ice.joint('ice');
   model.position.y=1.17;anchor.add(model,ice.root);
  }else anchor.add(model);
  if(kind==='whale'||kind==='dolphin'){
   const ring=new THREE.RingGeometry(.88,1,24);
   const ripple=new THREE.Mesh(ring.rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xdaf2eb,transparent:true,depthWrite:false}));
   ripple.name='surfaceRipple';ripple.visible=false;ripple.raycast=()=>{};
   anchor.add(ripple);
  }
  anchor.scale.setScalar(kind==='whale'?3.15:3.6);root.add(anchor);
 }
 return root;
}
export function breachPose(whale:boolean,seconds:number){
 const period=whale?10.8:6.4,active=whale?.54:.62;
 const phase=((seconds/period)%1+1)%1;
 const u=Math.min(phase/active,1);
 const crest=Math.sin(Math.PI*u)**2;
 const depth=whale?-9.2:-7.2;
 const pitch=(whale?.40:.64)*Math.sin(2*Math.PI*u);
 const contact=phase>=.74*active?.74*active:.20*active;
 return {height:depth+crest*((whale?-1.15:1.75)-depth),pitch,crest,sinceContact:(phase-contact)*period};
}
export function positionEggs(root:THREE.Group,origin:Coordinate,radius:number,height:(p:Coordinate)=>number,seconds=performance.now()/1000){
 for(const anchor of root.children){
  const {kind,coordinate}=anchor.userData,model=anchor.children[0],delta=localMeters(coordinate,origin);
  anchor.visible=Math.hypot(delta.x,delta.z)<Math.min(3300,radius*1.4);
  if(!anchor.visible)continue;
  const fixed=motifs.has(kind)||kind==='painting';
  const slow=kind==='elephant'||kind==='turtle',bird=kind==='heron'||kind==='crane';
  const phase=seconds*(slow?.16:bird?.27:.38)+coordinate.latitude;
  const stride=seconds*(slow?2:kind==='rabbit'?5.8:bird?2.8:4.5)+coordinate.longitude;
  const swimming=kind==='whale'||kind==='dolphin';
  const reach=swimming?(kind==='whale'?41:34):slow?9:bird?27:16;
  const p=fixed?coordinate:fromMeters(reach*Math.cos(phase),reach*.55*Math.sin(phase),coordinate);
  const lift=kind==='cat'?-.30*anchor.scale.y+.16*Math.sin(stride*.5):kind==='duck'?-1.38*anchor.scale.y:kind==='heron'?16+2.1*Math.sin(stride):0;
  placeOnSurface(anchor,p,origin,height(p)+lift,radius);
  model.rotation.y=fixed?-.28:Math.atan2(-.55*Math.cos(phase),-Math.sin(phase));
  if(kind==='cat')anchor.children[1].rotation.y=model.rotation.y;
  if(swimming){
   const time=seconds+coordinate.longitude,pose=breachPose(kind==='whale',time);
   model.position.y=pose.height;model.rotation.z=pose.pitch;
   const ripple=anchor.children[1] as THREE.Mesh<THREE.RingGeometry,THREE.MeshBasicMaterial>;
   const age=pose.sinceContact/(kind==='whale'?1.3:.85);
   ripple.visible=age>=0&&age<1;
   if(ripple.visible){
    const crossing=phase-.38*pose.sinceContact;
    const contact=fromMeters(reach*Math.cos(crossing),reach*.55*Math.sin(crossing),coordinate);
    const offset=localMeters(contact,p),scale=anchor.scale.y;
    ripple.position.set(offset.x/scale,(height(contact)-height(p)+.32)/scale,offset.z/scale);
    ripple.scale.setScalar((kind==='whale'?2.5:1.8)+age*3.3);
    ripple.material.opacity=.65*(1-age);
   }
   if(kind==='whale'){
    const tail=model.getObjectByName('tail')!,spray=model.getObjectByName('spray')!;
    tail.rotation.z=.28*Math.sin(time*2.2)-pose.pitch*.3;
    const pulse=Math.max(0,(pose.crest-.79)/.21);
    spray.visible=pulse>.01;spray.scale.set(.75+pulse*.25,pulse,.75+pulse*.25);
   }else animateReviewedAnimal(model,time);
   continue;
  }
  if(animateReviewedAnimal(model,seconds+coordinate.longitude))continue;
  if(fixed&&kind!=='painting')continue;
  model.rotation.z=0;
  for(const joint of model.children){
   switch(joint.name){
    case 'leg': {
     const step=stride+joint.userData.phase;
     const angle=fixed||kind==='cat'?0:bird?-1.12:Math.sin(step)*(slow?.20:.40);
     joint.rotation.z=angle;
     if(!fixed&&kind!=='cat'&&!bird&&joint instanceof THREE.Mesh){
      if(!joint.geometry.boundingBox)joint.geometry.computeBoundingBox();
      const box=joint.geometry.boundingBox!;
      joint.position.y=-(box.min.y*Math.cos(angle)+(angle>=0?box.min.x:box.max.x)*Math.sin(angle))+.23*Math.max(0,Math.cos(step));
     }
     break;
    }
    case 'tail': joint.rotation.y=Math.sin(stride*.55)*.27;joint.rotation.z=Math.cos(stride*.65)*.12;break;
    case 'trunk': joint.rotation.z=Math.sin(stride*.62)*.18;break;
    case 'wing': joint.rotation.x=joint.userData.side*(bird?-.72+.64*Math.sin(stride):.08*Math.sin(stride));break;
    case 'magpie': joint.position.set(4*Math.cos(phase),9+Math.sin(stride),2.6*Math.sin(phase));joint.rotation.y=Math.atan2(-2.6*Math.cos(phase),-4*Math.sin(phase));break;
   }
  }
 }
}
