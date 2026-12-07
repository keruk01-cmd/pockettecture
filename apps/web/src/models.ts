import * as THREE from 'three';
import type {BuildingKind} from '../../../packages/contracts/demo';
import type {Piece} from '../../../packages/contracts/demo';
export function pieceModel(piece:Piece){
 if(!piece.blocks)return building(piece.kind,piece.color); if(!piece.blocks.length)return new THREE.Group();
 const g=new THREE.Group(),blocks=piece.blocks;const minX=Math.min(...blocks.map(b=>b.x)),maxX=Math.max(...blocks.map(b=>b.x)),minZ=Math.min(...blocks.map(b=>b.z)),maxZ=Math.max(...blocks.map(b=>b.z)),maxY=Math.max(...blocks.map(b=>b.y));
 const scale=3.8/Math.max(maxX-minX+1,maxZ-minZ+1,maxY+1);
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.98,.98,.98),new THREE.MeshStandardMaterial({roughness:1}),blocks.length);const matrix=new THREE.Matrix4();
 blocks.forEach((b,i)=>{matrix.makeTranslation(b.x-(minX+maxX)/2,b.y+.5,b.z-(minZ+maxZ)/2);mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new THREE.Color(b.color));});mesh.scale.setScalar(scale);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);return g;
}
export function box(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,color:string){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:1}));m.position.set(x,y+h/2,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
export function building(kind:BuildingKind,color:string){
 const g=new THREE.Group(); const dark='#344c49',light='#f1ebd9';
 box(g,3.8,.22,3.2,0,0,0,'#d6d2bd');
 if(kind==='shop'){
 box(g,3,2.1,2.4,0,.22,0,light);box(g,3.3,.22,2.7,0,2.32,0,'#e4d9bd');
 box(g,.65,1.55,.08,.78,.22,1.24,dark);box(g,1.2,.95,.09,-.6,.8,1.24,'#7bb4b1');
 for(let i=0;i<7;i++)box(g,.46,.23,1.03,-1.38+i*.46,1.85,1.47,i%2===0?color:'#e6edcc');
 box(g,2.4,.32,.12,0,2.04,1.27,color);box(g,.7,.5,.65,-1.27,.22,1.52,'#b97d58');box(g,.5,.32,.46,-1.27,.72,1.52,'#6f9f55');
 box(g,.65,.65,.65,.9,2.54,-.4,'#c7bda7');
 }else if(kind==='house'){
 box(g,2.9,3.2,2.3,0,.22,0,color);box(g,3.2,.28,2.6,0,3.42,0,'#654f47');
 for(let y=0;y<2;y++)for(let x=0;x<2;x++){box(g,.65,.8,.08,-.78+x*1.55,.8+y*1.4,1.2,'#d5e8d7');box(g,.85,.12,.22,-.78+x*1.55,.73+y*1.4,1.27,light);}
 box(g,.65,1.1,.1,0,.22,1.21,dark);box(g,.14,.8,.5,-1.15,3.7,-.7,'#bc8169');
 }else{
 for(let i=0;i<3;i++){box(g,3.2-i*.55,1.2,2.6-i*.4,-i*.22,.22+i*1.2,-i*.2,color);box(g,3.4-i*.55,.15,2.8-i*.4,-i*.22,1.42+i*1.2,-i*.2,light);for(let j=0;j<3-i;j++)box(g,.42,.6,.08,-1+j*.85-i*.12,.5+i*1.2,1.33-i*.4,'#dce9d6');}
 }
 return g;
}
export function tree(parent:THREE.Object3D,x:number,z:number,s=1){const g=new THREE.Group();box(g,.22,.8,.22,0,0,0,'#8d7953');box(g,1.05,1.05,1.05,0,.7,0,'#78a680');box(g,.78,.55,.78,.1,1.65,0,'#93b78b');g.position.set(x,.1,z);g.scale.setScalar(s);parent.add(g);}
