import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {animalFigure} from '../apps/web/src/animalFigures.ts';

// Positions in the v02 head's coordinates. The first pair identifies the old eye
// blocks in the source recipe. Each replacement is one shallow black rectangle.
export const eyes={
 elephant:{old:[4.5,6.1],front:true,at:[5.57,6.30,1.27],height:.95},
 tiger:{old:[3.9,5.28],front:true,at:[4.82,5.42,1.20],height:.84},
 squirrel:{old:[2.86,4.35],front:true,at:[3.81,4.39,.93],height:.75},
 fox:{old:[2.86,4.35],front:true,at:[3.81,4.41,1.01],height:.78},
 rabbit:{old:[2.86,4.35],front:true,at:[3.81,4.40,.95],height:.77},
 deer:{old:[3.94,7.65],at:[3.94,7.65,1.35],height:.68},
 zebra:{old:[3.94,7.65],at:[3.94,7.65,1.35],height:.68},
 duck:{old:[2.55,3.72],at:[2.55,3.78,.92],height:.54},
 crane:{old:[2.55,9.18],at:[2.55,9.21,.92],height:.53},
 dolphin:{old:[4.34,2.19],at:[4.34,2.24,1.45],height:.65}
};
const near=(a,b)=>Math.abs(a-b)<.001;
const cube=new T.BoxGeometry().toNonIndexed();cube.deleteAttribute('uv');
function block(center,size,tint){
 const g=cube.clone().scale(...size).translate(...center);
 const colors=Array.from({length:g.attributes.position.count},()=>tint.toArray()).flat();
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g;
}
function stripes(kind,c){
 const s=Math.sign(c.z),z=Math.abs(c.z);
 if(kind==='tiger'){
  if(near(z,1.85)&&near(c.y,4.18)){
   const h=near(c.x,-1.55)?2.12:near(c.x,-3.1)?1.75:1.58;
   return [[c.x,5.4-h/2,s*1.85],[.67,h,.30]];
  }
  if(near(z,.97)&&near(c.y,5.32))return [[c.x+.12,c.y,c.z],[.67,.24,1.92]];
  if(near(c.x,3.2)&&near(c.y,5.95))return [[c.x,c.y,c.z],[.53,.97,.35]];
  if(near(c.x,2.65)&&near(c.y,4.72))return [[c.x,c.y,c.z],[.48,1.38,.32]];
 }
 if(kind==='zebra'){
  if(near(z,1.65)&&near(c.y,4.33))return [[c.x,4.47,c.z],[.66,2.56,.28]];
  if(near(z,.85)&&near(c.y,5.68))return [[c.x+.28,c.y,c.z],[.66,.25,1.75]];
  if(near(z,1.29)&&near(c.y,5.95))return [[c.x,c.y,c.z],[.68,1.5,.28]];
 }
}
export function makeAnimal(kind){
 const figure=animalFigure(kind,'study'),body=figure.getObjectByName('body');
 const g=body.geometry,spec=eyes[kind],pieces=[],oldEyes=[];
 // Figure.part emits one non-indexed box at a time; only the body is revised.
 const stride=cube.attributes.position.count;
 if(g.attributes.position.count%stride)throw Error('Unexpected body topology: '+kind);
 for(let i=0;i<g.attributes.position.count;i+=stride){
  const part=new T.BufferGeometry();
  for(const [name,a] of Object.entries(g.attributes)){
   part.setAttribute(name,new T.BufferAttribute(a.array.slice(i*a.itemSize,(i+stride)*a.itemSize),a.itemSize));
  }
  part.computeBoundingBox();const c=part.boundingBox.getCenter(new T.Vector3());
  if(near(c.y,spec.old[1])&&Math.abs(c.x-spec.old[0])<.11){oldEyes.push(c);part.dispose();continue;}
  const replacement=stripes(kind,c);
  if(replacement){
   const tint=new T.Color().fromBufferAttribute(part.attributes.color,0);
   pieces.push(block(...replacement,tint));part.dispose();
  }else pieces.push(part);
 }
 if(oldEyes.length!==4)throw Error('Expected two old eye pairs in '+kind);
 const [x,y,z]=spec.at,h=spec.height,w=h*.46;
 for(const side of [-1,1])pieces.push(block([x,y,side*z],spec.front?[.09,h,w]:[w,h,.09],new T.Color(0)));
 body.geometry=mergeGeometries(pieces);pieces.forEach(p=>p.dispose());g.dispose();
 return figure;
}
export function compactAnimal(figure){
 for(const joint of figure.children){
  const g=joint.geometry;
  // With no NORMAL stream glTF shades each triangle flat. Corners shared across
  // adjacent faces can therefore use a single position and colour.
  g.deleteAttribute('normal');
  const packed=mergeVertices(g,1e-6);
  const original=packed.attributes.color,values=new Uint8Array(original.count*4);
  for(let i=0;i<original.count;i++){
   for(let j=0;j<3;j++)values[i*4+j]=Math.round(original.getComponent(i,j)*255);
   values[i*4+3]=255;
  }
  packed.setAttribute('color',new T.Uint8BufferAttribute(values,4,true));
  joint.geometry=packed;g.dispose();
 }
}
