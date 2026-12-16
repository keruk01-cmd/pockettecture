import * as THREE from 'three';

export const wardrobe={
 head:['짧은 머리','챙 모자','단발'],
 top:['탐험 재킷','줄무늬 셔츠','후드'],
 pants:['청바지','카고 바지','반바지'],
 shoes:['운동화','등산화','하이톱']
} as const;
export type Outfit={ -readonly [K in keyof typeof wardrobe]: number };
export function readOutfit(raw:string|null):Outfit{
 const outfit:Outfit={head:0,top:0,pants:0,shoes:0};
 try{const saved=JSON.parse(raw??'{}');for(const slot of Object.keys(outfit) as (keyof Outfit)[]){
  const i=saved?.[slot];if(Number.isInteger(i)&&i>=0&&i<wardrobe[slot].length)outfit[slot]=i;
 }}catch{/* Use the default outfit for an unreadable preference. */}
 return outfit;
}
export class ExplorerAvatar extends THREE.Group{
 private cube=new THREE.BoxGeometry();
 private materials=new Map<string,THREE.MeshLambertMaterial>();
 private arm:THREE.Group[]=[];private leg:THREE.Group[]=[];
 private head=new THREE.Group();private shirt=new THREE.Group();
 private step=0;private swing=0;
 constructor(){
  super();this.head.name='head';this.shirt.name='torso';this.add(this.head,this.shirt);
  for(const side of [-1,1]){
   const arm=new THREE.Group(),leg=new THREE.Group();
   arm.name=side<0?'left-arm':'right-arm';leg.name=side<0?'left-leg':'right-leg';
   arm.position.set(side*2.03,7.55,0);leg.position.set(side*.9,4.35,0);
   this.arm.push(arm);this.leg.push(leg);this.add(arm,leg);
  }
  this.dress(readOutfit(null));
 }
 private block(holder:THREE.Group,color:string,x:number,y:number,z:number,w:number,h:number,d:number){
  let m=this.materials.get(color);if(!m){m=new THREE.MeshLambertMaterial({color});this.materials.set(color,m);}
  const mesh=new THREE.Mesh(this.cube,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;holder.add(mesh);
 }
 dress({head,top,pants,shoes}:Outfit){
  for(const holder of [this.head,this.shirt,...this.arm,...this.leg])holder.clear();
  const skin='#eab38c',hair=head===2?'#593731':'#392e31',coat=['#d76a36','#e9d79d','#347a79'][top],denim=['#384f70','#687151','#294e64'][pants],leather=['#f2e9d2','#874d34','#a44139'][shoes];
  const b=this.block.bind(this);
  b(this.head,skin,0,9.48,0,3.55,3.38,3.25);
  b(this.head,hair,0,11.02,-.04,3.75,.64,3.45);b(this.head,hair,0,9.92,-1.5,3.62,head===2?2.9:1.7,.52);
  for(const s of [-1,1]){
   b(this.head,hair,s*1.65,head===2?9.73:10.43,.04,.48,head===2?2.63:1.04,3.2);
   b(this.head,'#322c32',s*.85,9.62,1.65,.35,.48,.16);
  }
  b(this.head,hair,-.65,10.58,1.53,1.83,.64,.45);b(this.head,'#cc8a6d',0,9.05,1.68,.52,.38,.3);
  if(head===1){b(this.head,'#344f58',0,11.38,0,3.95,.78,3.62);b(this.head,'#55776d',0,11.08,1.82,3.98,.23,1.25);}
  b(this.shirt,coat,0,6.23,0,3.25,3.83,2.44);
  b(this.shirt,top===1?'#3c5a68':'#f4cc87',0,7.89,.06,1.62,.34,2.48);
  if(top===1)for(const y of [5.3,6.08,6.86])b(this.shirt,'#537078',0,y,0,3.28,.27,2.48);
  else if(top===0){b(this.shirt,'#744e3f',0,6.02,1.24,.13,3.35,.16);b(this.shirt,'#efaa61',.91,6.7,1.28,.83,.63,.18);}
  else b(this.shirt,'#305d64',0,7.67,-1.18,2.91,1.2,1.12);
  for(let i=0;i<2;i++){
   const arm=this.arm[i],leg=this.leg[i],side=i?1:-1;
   b(arm,coat,0,-.95,0,1.16,2.17,1.65);b(arm,skin,0,-2.32,.04,1.04,1.05,1.34);
   b(leg,denim,0,-1.22,0,1.54,2.64,2.06);b(leg,pants===2?skin:denim,0,-2.97,0,1.37,1.19,1.75);
   if(pants===1)b(leg,'#87906a',side*.78,-1.62,0,.32,.74,1.15);
   b(leg,leather,0,-3.63,.24,1.62,shoes===0?.77:1.07,2.39);
   b(leg,'#423b3b',0,-4.17,.27,1.71,.28,2.5);b(leg,shoes===1?'#d3ab79':'#ece4cf',0,-3.44,1.28,1.22,.22,.52);
  }
 }
 walk(dx:number,dz:number,dt:number){
  const distance=Math.hypot(dx,dz),pace=Math.min(1,distance/Math.max(dt,.001)/.8);
  this.swing+=(pace-this.swing)*(1-Math.exp(-dt*12));
  if(distance>.002){
   const heading=Math.atan2(dx,dz),turn=heading-this.rotation.y;
   this.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*14));
   this.step+=Math.min(distance*1.6,dt*10);
  }
  const stride=Math.sin(this.step)*this.swing;
  for(let i=0;i<2;i++){const s=i?1:-1;this.leg[i].rotation.x=s*stride*.48;this.arm[i].rotation.x=-s*stride*.56;}
  this.position.y=Math.abs(stride)*.17;
 }
 release(){this.cube.dispose();for(const m of this.materials.values())m.dispose();}
}
