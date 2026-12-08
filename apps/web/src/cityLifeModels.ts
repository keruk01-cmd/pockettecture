import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export type VehicleKind='car'|'bus'|'bike'|'cruise'|'riverbus';
export function vehicleGeometry(kind:VehicleKind){
 const parts:THREE.BufferGeometry[]=[];
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,color:string)=>{
  const nx=Math.ceil(w/2),ny=Math.ceil(h/2),nz=Math.ceil(d/2),c=new THREE.Color(color==='body'?'#ffffff':color);
  for(let ix=0;ix<nx;ix++)for(let iy=0;iy<ny;iy++)for(let iz=0;iz<nz;iz++){
   const g=new THREE.BoxGeometry(w/nx,h/ny,d/nz);g.translate(x-w/2+(ix+.5)*w/nx,y+(iy+.5)*h/ny,z-d/2+(iz+.5)*d/nz);
   const count=g.getAttribute('position').count,colors=new Float32Array(count*3),mask=new Float32Array(count).fill(color==='body'?1:0),drift=new Float32Array(count*3),n=parts.length+1,random=(v:number)=>{const f=Math.sin(n*127.1+v*311.7)*43758.5453;return f-Math.floor(f);},order=new Float32Array(count).fill(.04+random(1)*.9);
   for(let i=0;i<count*3;i+=3){colors[i]=c.r;colors[i+1]=c.g;colors[i+2]=c.b;drift[i]=(random(2)-.5)*2;drift[i+1]=.5+random(3);drift[i+2]=(random(4)-.5)*2;}
   g.setAttribute('color',new THREE.BufferAttribute(colors,3));g.setAttribute('bodyMask',new THREE.BufferAttribute(mask,1));g.setAttribute('chunkDrift',new THREE.BufferAttribute(drift,3));g.setAttribute('chunkOrder',new THREE.BufferAttribute(order,1));parts.push(g);
  }
 };
 const dark='#273b46',glass='#8dd4df',white='#f5eed6';
 if(kind==='bus'){
  // A short, tall character bus: stepped rounded roof, expressive windshield and smiling bumper.
  box(8,4,17,0,2,0,'body');box(8,3.8,15.5,0,6,-.3,'body');
  box(7,1,14.5,0,9.8,-.3,'body');box(5.8,.6,13,0,10.8,-.3,'body');
  box(6.8,3.1,.4,0,6.2,7.65,dark);
  for(const x of [-1.65,1.65]){box(2.5,2.1,.3,x,6.5,7.95,'#ffffff');box(.9,1.4,.3,x+.18,6.65,8.15,'#213847');box(.3,.4,.2,x+.35,7.5,8.35,'#ffffff');}
  for(const x of [-4.12,4.12])for(const z of [-5.6,-2.3,1,4.3])box(.3,2.6,2.5,x,6.5,z,glass);
  box(.35,4.5,2.4,4.15,2.8,4.4,dark);box(.4,2.5,1.8,4.35,6.5,4.4,glass);
  for(const x of [-4,4])for(const z of [-5.4,5.4]){box(1.6,2.3,3.4,x,.4,z,dark);box(1.6,3.3,2.2,x,0,z,dark);box(1.8,1.4,1.4,x,1,z,'#cbd7d5');}
  for(const x of [-2.9,2.9]){box(1.5,1.1,.45,x,3.6,8.65,white);box(.8,.6,.45,x,5,8.65,'#ffb56a');box(.5,1,1.3,x*1.65,7,7,'body');}
  box(7.2,.8,.6,0,2.4,8.7,'#e6e9e2');box(2.7,.4,.5,0,4.2,8.75,dark);for(const x of [-1.6,1.6])box(.5,.7,.5,x,4.45,8.75,dark);
  box(3,.6,.4,0,9.4,7.65,'#fff4c5');for(const x of [-2.7,2.7])box(1,1,.4,x,3.5,-8.65,'#e95443');
 }else if(kind==='car'){
  const length=12,color='body';box(7,3,length,0,2,0,color);box(6,3,6,0,5,-1,color);
  for(const x of [-3.1,3.1])for(const z of [-2,1])box(.3,2.2,2.4,x,5.7,z,glass);
  box(5,2,.4,0,5.8,2.1,glass);for(const x of [-3.5,3.5])for(const z of [-length*.32,length*.32])box(1.5,3,3,x,.5,z,dark);
  for(const x of [-2.2,2.2])box(1.3,1,.4,x,3,length/2+.1,white);
 }else if(kind==='bike'){
  for(const z of [-3,3]){box(1,2,3,0,.5,z,dark);box(1,3,1,0,0,z,dark);box(1.3,.7,2.6,0,3.4,z,'#f8faf4');}box(1,1,6,0,2,0,'#f8faf4');box(1,3,1,0,2,-1,'#60d04c');box(1,3,1,0,1.5,2.8,'#f8faf4');box(3,.7,1,0,4,3,dark);box(2,.6,2,0,4,-1,'#60d04c');box(2.8,1.6,2,0,3.8,3.3,'#60d04c');box(2,.6,1.4,0,4.9,3.3,'#f8faf4');
  box(2,3,2,0,4.2,0,'#f8faf4');box(1.8,1.8,1.8,0,7.2,.4,'#ffe0ad');box(2,1,2,0,8.7,.4,'#60d04c');for(const x of [-1,1])box(.7,2,1,x,2.6,-.5,dark);
 }else{
  const cruise=kind==='cruise',length=cruise?36:28;box(10,2,length-4,0,0,0,cruise?'#355984':'#138a9b');box(8,2,length,0,1,0,white);box(6,2,4,0,1,length/2,white);box(9,4,length-10,0,3,-2,white);box(8,2.5,length-13,0,7,-3,cruise?white:'#74d6d5');
  for(const x of [-4.6,4.6])for(let z=-length/2+6;z<length/2-5;z+=4)box(.3,2.2,2.7,x,4,z,glass);
  box(6,1,length-8,0,9.5,-3,cruise?'#d78e55':'#2fb8ad');box(1,4,1,0,10,-5,dark);
 }
 const result=mergeGeometries(parts,false)!;parts.forEach(g=>g.dispose());return result;
}
export function balloonModel(){
 const root=new THREE.Group(),material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),parts:THREE.BufferGeometry[]=[];
 const add=(w:number,h:number,d:number,x:number,y:number,z:number,color:string)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);const c=new THREE.Color(color),a=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<a.length;i+=3){a[i]=c.r;a[i+1]=c.g;a[i+2]=c.b;}g.setAttribute('color',new THREE.BufferAttribute(a,3));parts.push(g);};
 const colors=['#ed4b66','#f7c54b','#72c3b5','#6b9bd8'];
 for(let y=0;y<9;y++){const radius=[8,14,20,25,28,29,27,23,16][y];for(let x=-28;x<=28;x+=7)for(let z=-28;z<=28;z+=7)if(Math.hypot(x,z)<=radius&&Math.hypot(x,z)>radius-10)add(7,7,7,x,35+y*7,z,colors[Math.floor((Math.atan2(z,x)+Math.PI)/(Math.PI/2))%4]);}
 add(25,7,25,0,98,0,'#f7c54b');add(12,9,12,0,8,0,'#a97b48');for(const x of [-5,5])for(const z of [-5,5])add(1,19,1,x,22,z,'#eadab7');
 const merged=mergeGeometries(parts,false)!;parts.forEach(g=>g.dispose());root.add(new THREE.Mesh(merged,material));
 // Original Seoul brand artwork: preserve the heart/exclamation/smile and official lettering.
 const texture=new THREE.TextureLoader().load('/branding/seoulmysoul.png');texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;texture.colorSpace=THREE.SRGBColorSpace;root.userData.labelTexture=texture;
 const sign=new THREE.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.1,side:THREE.DoubleSide}),backing=new THREE.MeshBasicMaterial({color:'#fffdf5'});
 for(const z of [-34,34]){const board=new THREE.Mesh(new THREE.BoxGeometry(50,38,1),backing);board.position.set(0,67,z);root.add(board);const panel=new THREE.Mesh(new THREE.PlaneGeometry(44,44*90/130),sign);panel.position.set(0,67,z+Math.sign(z)*.6);if(z<0)panel.rotation.y=Math.PI;root.add(panel);}return root;
}
