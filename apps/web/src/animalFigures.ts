import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const block=new THREE.BoxGeometry(1,1,1).toNonIndexed();
block.deleteAttribute('uv');
export const ink='#332c32',ivory='#fff1d3';
export class Figure{
 root=new THREE.Group();
 private parts:THREE.BufferGeometry[]=[];
 private material=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true});
 part(x:number,y:number,z:number,w:number,h:number,d:number,color:string,tilt=0,geometry=block){
  const g=geometry.clone();g.scale(w,h,d);g.rotateZ(tilt);g.translate(x,y,z);
  const rgb=new THREE.Color(color),colors=new Float32Array(g.getAttribute('position').count*3);
  for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));this.parts.push(g);
 }
 joint(name:string,x=0,y=0,z=0){
  const mesh=new THREE.Mesh(mergeGeometries(this.parts),this.material);
  for(const p of this.parts)p.dispose();this.parts=[];mesh.name=name;mesh.position.set(x,y,z);this.root.add(mesh);return mesh;
 }
}

export type Animal='whale'|'tiger'|'deer'|'elephant'|'zebra'|'painting'|'rabbit'|'duck'|'squirrel'|'heron'|'fox'|'turtle'|'crane'|'dolphin'|'pigeon'|'cat'|'dog'|'chicken'|'monster';
const sides=[-1,1];
export function animalFigure(kind:Animal, revision:'map'|'study'='map'){
 const f=new Figure(),b=f.part.bind(f);
 const study=revision==='study';
 function eye(x:number,y:number,z:number){
  for(const s of sides){
   if(study){
    const size=kind==='elephant'||kind==='tiger'?.74:kind==='duck'||kind==='crane'?.43:.6;
    b(x,y,s*(z+.05),size,size,.16,ivory);
    b(x+size*.12,y,s*(z+.15),size*.60,size*.60,.06,ink);
   }else{b(x,y,s*z,.59,.66,.17,ink);b(x+.11,y+.14,s*(z+.09),.16,.17,.05,'#fffcdf');}
  }
 }
 function legs(front:number,rear:number,hip:number,span:number,width:number,fur:string,foot:string,hind=1){
  for(const x of [front,rear])for(const s of sides){
   const w=width*(x===rear?hind:1);
   b(0,-hip*.32,0,w,hip*.75,width,fur);
   b(.14,-hip*.78,0,w*.85,hip*.47,width*.88,fur);
   const longHind=study&&kind==='rabbit'&&x===rear;
   b(longHind?.72:.32,-hip+.3,0,w*(longHind?1.7:1.2),.65,width*1.02,foot);
   const leg=f.joint('leg',x,hip,s*span);leg.userData.phase=(x===front)===(s===1)?0:Math.PI;
  }
 }
 if(kind==='elephant'){
  const hide='#8197aa',light='#a3b5bc';
  b(-.9,5,0,8.4,5.6,5.7,hide);b(-4.8,3.6,0,.5,3.5,.52,hide,-.15);
  b(3.45,5.9,0,4.2,4.5,4.5,light);b(5.4,4.65,0,1.8,2.2,2,light);
  for(const s of sides){b(2.45,5.6,s*2.3,3.1,3.8,1.2,hide,-.12);b(2.4,5.7,s*2.88,1.9,2.5,.18,'#a7a0a9');b(5.5,4.2,s*1.3,2,.7,.65,ivory,.23);}
  eye(4.5,6.1,2.22);f.joint('body');
  b(.1,-1.25,0,1.5,2.9,1.65,light);b(.7,-2.5,0,1.95,1.05,1.38,light,.24);b(study?1.85:1.65,study?-1.9:-2.12,0,.9,study?1.75:1.1,1.18,hide);
  f.joint('trunk',5.45,4.55,0);legs(1.95,-3.15,3.65,1.72,1.85,hide,'#697d8a');
 }else if(kind==='tiger'||kind==='painting'){
  const fur='#e98e36';
  b(-.75,3.55,0,7.5,3.65,3.75,fur);b(-.2,2.63,0,5.6,1.5,3.35,ivory);
  b(2.75,4.65,0,4.1,3.85,4.05,fur);b(4.65,4.02,0,1.7,1.5,3,ivory);b(5.43,4.55,0,.55,.68,1.12,ink);
  for(const s of sides){
   b(1.75,6.54,s*1.37,1.05,1.25,1,ink);b(1.85,6.57,s*1.42,.76,.77,1.03,fur);
   b(3.2,5.95,s*1.91,.53,.97,.35,ink,-.5);b(3.35,3.88,s*1.92,1.7,1.3,.45,ivory,-.12);b(2.65,4.72,s*2,.48,1.38,.32,ink,-.4);
   for(const [x,h] of [[-3.1,1.55],[-1.55,2.05],[.1,1.45]]){b(x,4.18,s*1.85,.67,h,.3,ink,-.22);b(x-.12,5.32,s*.97,.67,.24,1.8,ink);}
  }
  if(study)for(const s of sides)b(2.65,6.58,s*.62,.55,.18,1.23,ink,-.08);
  eye(3.9,5.28,2);f.joint('body');
  b(-1.2,.18,0,2.8,.83,.85,fur,-.22);b(-2.72,1,0,1.4,.8,.8,ink,-.72);b(-3.27,1.68,0,.72,.98,.8,fur);
  f.joint('tail',-4,3.8,0);legs(1.75,-2.95,2.6,1.24,1.22,fur,ivory);
  if(kind==='painting'){b(0,0,0,2,1.15,1.05,ink);b(.9,.65,0,1,1,.95,ink);b(.05,0,.49,1.25,.48,.2,ivory);b(-1.65,-.15,0,1.9,.43,.6,ink,.24);f.joint('magpie');}
 }else if(kind==='deer'||kind==='zebra'){
  const deer=kind==='deer',fur=deer?'#b97643':'#fff3d7',dark=deer?'#704634':ink;
  b(-.7,4.1,0,6.8,3.3,3.35,fur);b(2.12,5.32,0,2.5,4.55,2.6,fur,.29);
  b(3.38,7.35,0,3.2,2.2,2.65,fur,-.13);b(4.85,6.95,0,1.6,1.48,2.15,deer?'#dbb087':'#514b50',-.16);
  for(const s of sides){
   b(2.42,8.5,s*.94,.9,1.75,.72,fur,.28);b(2.58,8.62,s*1.27,.46,.87,.15,dark,.28);
   if(deer){b(2.35,9.5,s*.74,.5,2.9,.52,dark,.45);b(2.35,10.51,s*.74,1.65,.45,.5,dark,.22);b(1.53,10.65,s*.74,.42,1.65,.45,dark,.24);b(2.95,10.99,s*.74,.4,1.15,.41,dark,-.22);
    for(const [x,y] of [[-2.8,4.52],[-1.85,4.85],[-.86,4.55]])b(x,y,s*1.66,.58,.46,.16,ivory);
   }else{for(const x of [-3,-1.5,.05,1.28]){b(x,4.33,s*1.65,.68,2.45,.28,ink,-.32);b(x-.28,5.68,s*.85,.66,.25,1.75,ink);}b(2.25,5.95,s*1.29,.68,1.5,.28,ink,.47);}
  }
  if(study&&deer)for(const s of sides)b(1.22,11.38,s*.74,1.14,.44,.48,dark,-.5);
  if(!deer)b(1.5,study?7.12:6.69,0,1.15,study?4.65:3.84,.78,ink,.3);
  eye(3.94,7.65,1.31);f.joint('body');
  b(-.5,-.65,0,.71,1.95,.72,fur,-.46);b(-.94,-1.5,0,.9,1.05,.91,deer?ivory:ink);f.joint('tail',-3.8,4.35,0);
  legs(1.48,-2.78,3.46,1.11,.94,fur,dark);
 }else if(kind==='fox'||kind==='squirrel'||kind==='rabbit'){
  const rabbit=kind==='rabbit',fox=kind==='fox',fur=rabbit?'#e8d6b7':fox?'#d66735':'#a5643e';
  b(-.68,2.48,0,fox?6.4:4.6,fox?2.75:3.6,3.15,fur);b(1.99,3.85,0,3.6,3.3,3.35,fur);
  b(3.67,3.27,0,fox?2.15:1.1,1.3,2.16,ivory);b(fox?4.59:4.13,3.62,0,.64,.58,.8,ink);
  for(const s of sides){b(1.52,5.45+(rabbit?1:0),s*.99,fox?1.82:1.09,rabbit?3.95:fox?2.55:1.85,fox?1.52:.96,fur,.12*s,block);if(fox)b(2.15,3.18,s*1.54,2.2,.94,.51,ivory,-.24);b(1.55,5.6+(rabbit?1:0),s*1.46,.53,rabbit?2.68:.85,.15,rabbit?'#cd938c':ink,.12*s);}
  if(!fox&&!rabbit)for(const s of sides){b(-.74,4.18,s*.69,3.62,.22,.38,'#694736');b(-.78,4.16,s*1.04,3.32,.23,.27,'#e3bd8a');}
  eye(2.86,4.35,1.65);f.joint('body');
  if(rabbit)b(-.4,.25,0,1.8,1.75,1.75,ivory);
  else if(fox){b(-1.87,.42,0,4.6,study?2.55:2.05,study?2.55:2.05,fur,-.28);b(-4.25,1.13,0,1.65,1.9,1.85,ivory,-.28);b(study?-5.5:-5.18,1.4,0,study?2.05:1.78,study?1.25:1.94,study?1.35:1.86,ivory,study?-.28:1.28);}
  else{b(-1.38,1,0,2.8,3.45,2.4,fur,-.55);b(-1.7,3.35,0,2.7,3.3,2.65,fur,.15);b(-.48,4.63,0,3.3,1.92,2.55,'#ba8255',-.22);if(study)b(.9,4.15,0,1.15,1.65,1.9,'#ba8255',.22);}
  f.joint('tail',fox?-3.6:-2.65,2.77,0);legs(1.53,fox?-2.65:-1.62,fox?2.13:1.65,1.06,fox?.94:1.1,fur,fox?ink:fur,rabbit?1.9:1.15);
 }else if(kind==='cat'||kind==='dog'){
  const cat=kind==='cat',fur=cat?'#df8035':'#e6bc83',patch=cat?'#a85527':'#995f41';
  b(-.4,3.1,0,5.15,2.58,2.52,fur);b(2.08,4.68,0,2.86,2.7,2.82,fur);
  b(3.52,4.12,0,cat?.85:1.7,1,1.75,ivory);b(cat?3.93:4.35,4.58,0,.48,.41,.63,cat?'#b66a61':ink);
  for(const s of sides){
   if(cat){b(1.69,6.16,s*.92,1.13,1.22,.86,fur);b(1.52,6.94,s*.94,.7,.5,.62,patch);
    for(const x of [-2,-.9,.2])b(x,3.57,s*1.24,.42,1.02,.12,patch,-.16);
   }else{b(1.65,4.91,s*1.4,1.2,2.34,.68,patch,-.22);b(-1.12,4.35,.38,2.05,.16,1.6,patch);}
  }
  eye(2.81,4.96,1.36);f.joint('body');
  b(-.74,.32,0,1.88,.78,.78,fur,-.32);b(-1.58,1.28,0,.77,2.31,.78,fur,-.2);b(-1.5,2.36,0,1.1,.78,.81,cat?patch:ivory);f.joint('tail',-2.74,3.72,0);
  legs(1.35,-2,2.24,.82,.84,fur,ivory);
 }else if(kind==='pigeon'||kind==='chicken'){
  const hen=kind==='chicken',feather=hen?'#b97948':'#8493a5';
  b(-.25,2.5,0,4.35,2.52,2.9,feather);b(1.23,3.85,0,1.67,2,1.94,hen?'#edbf7a':'#477a79');
  b(1.74,4.92,0,1.85,1.73,1.84,hen?'#e3ab62':'#697786');b(2.9,4.72,0,1.06,.54,.7,hen?'#e9aa44':'#676069');
  if(hen){for(let i=0;i<3;i++)b(1.05+i*.53,5.86+(i%2)*.28,0,.56,.8,.54,'#be4434');b(2.49,4.11,0,.59,1.02,.63,'#c14a38');}
  eye(2.11,5.04,.88);b(-2.63,hen?3.49:2.4,0,2.43,.86,1.56,hen?'#4d645a':'#536273',hen?-.81:-.12);f.joint('body');
  for(const s of sides){b(-.45,0,s*.54,3.24,1.49,1.1,hen?'#ce9460':'#a5aebb');
   for(const x of [-.8,-1.48])b(x,-.17,s*1.06,.32,1.13,.13,hen?'#8b6246':'#404d5c',-.24);
   const wing=f.joint('wing',-.33,2.91,s*.91);wing.userData.side=s;
   b(0,-.65,0,.41,1.32,.4,hen?'#d99c49':'#ab7776');b(.34,-1.28,0,1,.3,.65,hen?'#d99c49':'#ab7776');
   const leg=f.joint('leg',-.06,1.45,s*.65);leg.userData.phase=s>0?0:Math.PI;
  }
 }else if(kind==='dolphin'){
  const back='#588797',belly='#b9d5d2';
  b(-.5,1.62,0,8.6,2.95,3.22,back);b(.75,.69,0,6.4,1.33,2.97,belly);
  b(3.92,1.89,0,2.9,2.75,2.86,back);b(5.83,1.52,0,2.45,.86,1.34,back);
  b(-.88,3.63,0,1.75,2.02,.63,back,-.43);eye(4.34,2.19,1.42);
  for(const s of sides)b(.7,1.05,s*1.8,2.38,.59,1.7,back,.22);f.joint('body');
  b(-1.2,0,0,2.7,1.45,1.7,back,.1);for(const s of sides){b(-2.6,.05,s*1.05,1.66,.54,2.63,back);if(study)b(-3.08,.05,s*2.53,1.06,.42,1.65,back);}f.joint('tail',-4.46,1.54,0);
 }else if(kind==='monster'){
  const hide='#526353',ridge='#74806b',belly='#9d9980',gum='#8c5651';
  b(-1.35,4.2,0,8.9,4.15,4.4,hide,-.12);b(-.82,3.22,0,6.95,2.74,3.91,belly,-.13);
  for(let i=0;i<5;i++)b(-4.9+i*1.48,6.18-i*.14,0,1.05,.93,1.16,ridge,-.13);
  b(3.16,4.53,0,3.65,3.6,3.94,hide,-.23);b(4.79,4.28,0,1.04,2.59,2.81,'#483f38');
  for(const s of sides){b(5.76,5.37,s*.93,2.94,.78,1.32,ridge,.35);b(5.94,3.15,s*1.07,3.26,.86,1.3,gum,-.39);
   for(let i=0;i<3;i++)b(5.13+i*.56,4.66+i*.17,s*1.08,.26,.67,.32,ivory);}
  eye(3.46,5.36,1.94);b(3.33,5.39,-2.05,1.12,.86,.38,belly);
  b(1.63,2.96,-2.41,1.28,2.82,.91,ridge,-.51);f.joint('body');
  legs(1.69,-3.56,3.64,1.95,1.22,hide,belly,.7);
  b(-2.54,-.28,0,5.58,1.91,1.85,hide,.12);b(-6.64,.24,0,3.51,1.19,1.28,ridge,-.54);b(-8.45,1.45,0,1.84,.79,.88,hide,-.75);f.joint('tail',-5.12,4.14,0);
 }else if(kind==='whale'){
  const blue='#507f92';
  b(-.5,2.7,0,13.6,5.3,6.45,blue);b(5.12,2.54,0,5.2,4.5,5.94,blue);b(1.1,1.2,0,12.4,2.15,5.85,'#a3c7ca');
  for(const s of sides)b(1,1.64,s*3.1,3.8,.95,2.35,'#3e677e',.2);
  eye(5.45,3.1,2.98);f.joint('body');
  b(-1.5,.46,0,4.1,2.05,2.75,blue,-.24);for(const s of sides)b(-3.64,1.17,s*1.55,2.7,.95,3.8,blue,.18);f.joint('tail',-6.5,2.78,0);
  for(let i=-2;i<=2;i++)b(i*.49,1.45-Math.abs(i)*.24,0,.46,3.1-Math.abs(i)*.5,.6,'#d7f3fb',-i*.19);f.joint('spray',3.8,5.1,0);
 }else if(kind==='turtle'){
  b(0,1.72,0,5.55,2.6,4.6,'#597057');b(0,2.87,0,3.9,1.45,3.45,'#748a60');
  for(const x of [-1.1,.85])b(x,3.55,0,1.58,.28,1.8,'#aab177');b(3.08,1.75,0,2,1.45,1.75,'#a2aa70');eye(3.56,1.98,.86);f.joint('body');legs(1.63,-1.59,1.08,1.76,1,'#829563','#829563');
 }else{
  const duck=kind==='duck',crane=kind==='crane',fur=duck?'#ad8969':crane?'#f4efdc':'#a4bac2';
  const y=duck?1.72:4.45,head=duck?3.64:9.1;
  b(-.46,y,0,5.4,2.6,2.9,fur);b(1.67,(head+y)/2,0,1.43,head-y+.6,1.48,duck?'#36796c':fur,-.12);
  if(!duck)b(2.12,head-1.31,0,1.5,2.85,1.47,fur,.31);
  b(2.16,head,0,2.2,1.77,1.8,duck?'#256759':crane?ivory:fur);
  if(crane)b(2.16,head+.8,0,1.37,.47,1.22,'#c64c41');
  b(3.89,head-.28,0,duck?1.85:2.83,duck&&study?.36:.53,duck?(study?1.55:1.2):.7,duck?'#e6a73c':'#c6a064');
  if(study&&crane)b(5.4,head-.28,0,.92,.32,.4,'#766447');
  eye(2.55,head+.08,.9);f.joint('body');
  for(const s of sides){b(-.52,0,s*.67,4.7,1.65,1.62,fur,.13);b(-1.62,-.25,s*1.12,2.8,1.06,1.1,duck?'#41657c':ink,.17);if(!duck){b(-.69,0,s*2.45,2.84,.7,3.66,fur);b(-1.34,-.1,s*4.68,2.05,.45,2.1,ink,.12);b(-2.01,-.16,s*4.47,1.18,.34,2.45,ink,.12);}
   const wing=f.joint('wing',-.3,y+.44,s*.85);wing.userData.side=s;}
  for(const s of sides){b(0,-y*.43,0,.45,y*.92,.45,duck?'#cb8835':ink);b(.36,-y+.58,0,1.1,.38,.65,duck?'#db9b43':ink);const leg=f.joint('leg',-.22,y-.32,s*.76);leg.userData.phase=s>0?0:Math.PI;}
 }
 return f.root;
}
