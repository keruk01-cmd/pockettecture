import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fromMeters,placeOnSurface,type Coordinate} from './planetGeometry.ts';
type Kind='whale'|'tiger'|'deer'|'elephant'|'zebra'|'painting'|'longevity'|'rabbit'|'duck'|'squirrel'|'heron'|'fox';
const sites:[Kind,number,number][]=[['whale',126.934,37.531],['tiger',126.979,37.659],['deer',127.037,37.544],['elephant',127.0837,37.5505],['zebra',127.085,37.551],['painting',126.984,37.577],['longevity',126.99,37.58]];
const names:Record<Kind,string>={whale:'고래',tiger:'호랑이',deer:'사슴',elephant:'코끼리',zebra:'얼룩말',painting:'까치호랑이',longevity:'십장생',rabbit:'토끼',duck:'청둥오리',squirrel:'다람쥐',heron:'왜가리',fox:'여우'};
const locations=['한강','북한산','서울숲','어린이대공원','어린이대공원','북촌','종로'];
const more:[Kind,string,number,number][]=[
 ['rabbit','서울식물원',126.835,37.570],['heron','강서습지생태공원',126.818,37.587],
 ['fox','불암산',127.080,37.666],['duck','고덕수변생태공원',127.157,37.568],
 ['squirrel','관악산',126.946,37.449]];
for(const [kind,place,x,y] of more){sites.push([kind,x,y]);locations.push(place);}
function sculpture(kind:Kind){
 const pieces:THREE.BufferGeometry[]=[];
 function shape(x:number,y:number,z:number,w:number,h:number,d:number,color:string,rotation=0,round=false){
  void round;const g=new THREE.BoxGeometry(1,1,1).toNonIndexed();g.scale(w,h,d);g.rotateZ(rotation);g.translate(x,y,z);const rgb=new THREE.Color(color),colors=new Float32Array(g.attributes.position.count*3);for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);g.setAttribute('color',new THREE.BufferAttribute(colors,3));pieces.push(g);
 }
 let fixed:THREE.BufferGeometry[]|undefined;
 const black='#343637',white='#eee6cd';
 if(kind==='whale'){shape(0,2,0,23,6,8,'#658e9a',0,true);shape(-11,4,0,6,2,4,'#658e9a',-.3);for(const side of [-1,1])shape(-14,5,side*2,4,1.2,5,'#557784',0,true);fixed=pieces.splice(0);for(let n=-2;n<=2;n++)shape(n*.6,2-Math.abs(n)*.4,0,.45,4-Math.abs(n)*.7,.5,'#d9f6ff',-n*.14,true);}
 else if(kind==='longevity'){
  // Sun, mountains, water, rock, clouds, pine, herb, turtle, crane and deer.
  shape(0,1,0,19,2,8,'#70999b');shape(-5,4,0,9,8,5,'#738e76',0,true);shape(0,2,2,4,3,3,'#938c77',0,true);shape(5,11,0,4,4,1,'#c75640',0,true);shape(1,10,0,5,1,2,white,0,true);
  shape(-7,5,1,1,8,1,'#765d45');shape(-7,8,1,6,3,4,'#52765c',0,true);shape(2,2,1,.5,2,.5,'#957048');shape(2,3,1,2,.6,1,'#ce8c49');shape(4,2,2,3,1.5,2,'#738353',0,true);shape(5.5,2,2,1,1,1,'#738353');shape(-1,4,0,3,1.5,1,white);shape(0,5,0,.5,2,.5,white);shape(0,6,0,1,.5,.5,'#c6523b');shape(7,3,1,3,1.5,1.5,'#ab8051');shape(8,4,1,1,2,1,'#ab8051');for(const x of [6,8])shape(x,2,1,.4,2,.5,'#856549');
 } else if(kind==='heron'||kind==='duck'){
  const tall=kind==='heron', plumage=tall?'#a4b5bd':'#967d5e';
  shape(0,3,0,6,3,3,plumage);shape(2,4,0,2,tall?6:2,2,plumage);
  const y=tall?7:5;shape(3,y,0,2,2,2,tall?white:'#327261');shape(4.7,y-.3,0,2,.6,1,'#e7aa40');
  for(const side of [-1,1]){shape(.1,1,side,.6,2,.5,'#db9d49');shape(0,3.3,side*1.6,4,1.5,.6,tall?'#637c88':'#47586e');shape(3.5,y+.2,side,.4,.4,.25,black);}
 } else if(kind==='rabbit'||kind==='fox'||kind==='squirrel'){
  const rabbit=kind==='rabbit',fox=kind==='fox',fur=rabbit?'#eee3c7':fox?'#cb6839':'#97704b';
  shape(0,2.4,0,5,3,3,fur);shape(2.5,4,0,2.8,2.8,2.6,fur);shape(4,3.6,0,1.5,.9,1.5,white);
  for(const side of [-1,1]){shape(2,5.6+(rabbit?1:0),side*.85,.9,rabbit?3.8:1.4,.8,fur);shape(3.2,4.4,side*1.3,.6,.6,.3,black);shape(-1.5,1,side,2.6,2,1.3,fur);shape(2,.65,side,1.3,1.3,1,fur);}
  shape(-3,rabbit?2.5:3.2,0,rabbit?1.5:3,2,2,rabbit?white:fur);
  if(!rabbit){shape(-4.5,fox?3.6:4.6,0,2,fox?2:4,2,fox?white:fur);if(!fox)shape(-3.5,6.6,0,3,1.8,2,fur);}
 } else {
  const elephant=kind==='elephant',tiger=kind==='tiger'||kind==='painting',zebra=kind==='zebra',body=elephant?'#9da4a2':tiger?'#d99943':zebra?white:'#ab815d';
  shape(0,4,0,8,4,3.8,body,0,true);for(const x of [-2.5,2.5])for(const z of [-1,1])shape(x,1.7,z,.95,3.4,1,body);
  shape(3.5,5.5,0,3,3,2.8,body,0,true);shape(4.9,5,0,1.5,1.2,1.8,body);shape(-4.5,4,0,2.5,.65,.65,body,.4);
  for(const side of [-1,1]){shape(3.3,7,side,elephant?2:.8,elephant?3:1.6,.65,body,0,true);shape(4.25,5.85,side*1.1,.45,.45,.35,black);}
  if(elephant){shape(5,3.6,0,1.1,3.8,1.1,body,.13);shape(5.5,2,0,1.4,.8,1,body);}
  if(tiger||zebra)for(let i=-3;i<=2;i++)for(const side of [-1,1])shape(i,4.5,side*1.7,.38,2,.4,black,.22);
  if(kind==='painting'){fixed=pieces.splice(0);shape(-2,8,0,2,1.2,1,black);shape(-1,8.7,0,.8,.8,.8,black);shape(-2,8,.55,1,.5,.2,white);shape(-3.5,7.8,0,2,.35,.5,black,.25);}
 }
 const material=new THREE.MeshLambertMaterial({vertexColors:true});
 function merge(parts:THREE.BufferGeometry[]){const mesh=new THREE.Mesh(mergeGeometries(parts),material);parts.forEach(p=>p.dispose());return mesh;}
 const body=merge(fixed??pieces);
 if(fixed){const detail=merge(pieces);if(kind==='whale')detail.position.set(6,5,0);body.add(detail);}
 return body;
}
export function makeEggs(){
 const root=new THREE.Group();
 for(const [kind,longitude,latitude] of sites){
  const anchor=new THREE.Group();anchor.userData={kind,name:names[kind],place:locations[root.children.length],coordinate:{longitude,latitude}};
  anchor.add(sculpture(kind));anchor.scale.setScalar(kind==='whale'?2:3.6);root.add(anchor);
 }
 return root;
}
export function positionEggs(root:THREE.Group,origin:Coordinate,radius:number,height:(p:Coordinate)=>number){
 const seconds=performance.now()/1000;
 for(const anchor of root.children){
  const {kind,coordinate}=anchor.userData,body=anchor.children[0];
  anchor.visible=Math.abs(coordinate.longitude-origin.longitude)<.045&&Math.abs(coordinate.latitude-origin.latitude)<.035;
  if(!anchor.visible)continue;
  const phase=seconds*(kind==='elephant'?.18:.34)+coordinate.latitude;
  const moving=kind!=='painting'&&kind!=='longevity';
  const p=moving?fromMeters(10*Math.cos(phase),5*Math.sin(phase),coordinate):coordinate;
  const hop=moving&&kind!=='whale'?Math.abs(Math.sin(phase*12))*(kind==='elephant'?.35:1.5):0;
  const flight=kind==='heron'?12+2*Math.sin(phase*3):0;
  placeOnSurface(anchor,p,origin,height(p)+.5+hop+flight,radius);
  if(moving)body.rotation.y=Math.atan2(-5*Math.cos(phase),-10*Math.sin(phase));
  if(kind==='whale'){
   const spray=body.children[0],pulse=Math.max(0,Math.sin(seconds*1.5));
   spray.visible=pulse>.04;spray.scale.set(.6+pulse,pulse*2,.6+pulse);body.rotation.z=.08*Math.sin(seconds*1.6);
  }
  if(kind==='painting'){
   const bird=body.children[0];bird.position.set(5*Math.cos(phase),2+Math.sin(phase*2),3*Math.sin(phase));
   bird.rotation.y=Math.atan2(-3*Math.cos(phase),-5*Math.sin(phase));bird.rotation.z=.08*Math.sin(seconds*7);
  }
 }
}
