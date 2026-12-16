import * as THREE from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {Figure, ink, ivory, type Animal} from './animalFigures.ts';
import {makeAnimal} from '../../../scripts/animal-study-shapes.mjs';

const sides = [-1, 1];
function eyes(f: Figure, x: number, y: number, z: number, h: number, front = false) {
  for (const s of sides) f.part(x,y,s*z,front?.09:h*.47,h,front?h*.47:.09,'#000000');
}
function leg(f: Figure, x: number, y: number, z: number, w: number, paw: number,
             fur: string, foot: string, phase: number) {
  f.part(0,-y/2,0,w,y,w,fur);
  f.part(paw*.22,-y+.17,0,paw,.34,w*1.10,foot);
  const mesh=f.joint('leg',x,y,z);
  mesh.userData.phase=phase;
}
function fourLegs(f: Figure, front: number, back: number, y: number, span: number,
                  width: number, paw: number, fur: string, foot: string) {
  for(const x of [front,back]) for(const side of sides)
    leg(f,x,y,side*span,width,paw,fur,foot,(x===front)===(side===1)?0:Math.PI);
}
function pet(f: Figure, cat: boolean) {
  const b=f.part.bind(f),fur=cat?'#df893b':'#ddaf74',dark=cat?'#9d542d':'#996745';
  b(-.4,3.05,0,5.2,2.62,2.62,fur);
  b(2.02,4.67,0,2.9,2.8,2.82,fur);
  b(cat?3.59:3.96,4.16,0,cat?.88:1.84,1.02,cat?1.88:1.65,ivory);
  b(cat?4.01:4.85,4.52,0,.29,.35,.58,cat?'#ae6156':ink);
  eyes(f,3.48,5.14,.88,.73,true);
  for(const s of sides){
    if(cat){
      b(1.73,6.34,s*.91,1.16,1.29,.86,fur);b(1.6,7.06,s*.91,.72,.46,.65,dark);
      for(const x of [-2.23,-1.08,.06]) b(x,3.76,s*1.30,.43,1.20,.15,dark);
    }else{
      b(1.55,4.78,s*1.4,1.2,2.48,.67,dark,-.22);
    }
  }
  if(cat) for(const x of [-2.23,-1.08,.06]) b(x,4.36,0,.43,.16,2.66,dark);
  else b(-1.14,4.35,.28,2.02,.14,1.56,dark);
  f.joint('body');
  b(-.75,.35,0,1.82,.78,.78,fur,-.35);b(-1.50,1.3,0,.79,2.13,.79,fur,-.15);
  b(cat?-1.53:-1.03,2.4,0,cat?.83:1.64,.70,.77,cat?dark:ivory);
  f.joint('tail',-2.91,3.46,0);
  fourLegs(f,1.35,-2.06,2.33,.88,.82,1.14,fur,ivory);
}
function parkBird(f: Figure, hen: boolean) {
  const b=f.part.bind(f),feather=hen?'#aa6943':'#8494a2',foot=hen?'#d99744':'#b47c80';
  b(-.25,2.54,0,4.35,2.43,2.82,feather);b(1.35,3.86,0,1.64,2.02,1.78,hen?'#dfae6a':'#487b78');
  b(1.8,4.92,0,1.84,1.66,1.78,hen?'#dba25f':'#707e90');
  b(2.99,4.66,0,1.04,.45,.65,hen?'#e5aa46':'#635d66');eyes(f,2.16,5.06,.90,.46);
  if(hen){
    for(const [i,h] of [.60,.93,.68].entries())b(1.27+i*.48,5.68+h/2,0,.5,h,.5,'#bf4536');
    b(2.49,4.12,0,.62,1.04,.57,'#bb4438');
  }else b(1.33,3.49,0,1.72,.43,1.82,'#596477');
  b(-2.68,hen?3.55:2.41,0,2.45,.80,1.48,hen?'#466055':'#566477',hen?-.82:-.12);
  if(hen)b(-3.02,3.69,0,2.48,.53,1.10,'#354c49',-.98);
  f.joint('body');
  for(const s of sides){
    b(-.54,0,s*.41,3.31,1.53,.91,hen?'#c38855':'#adb4be');
    for(const x of [-1.53,-.76])b(x,-.13,s*.86,.34,1.12,.15,hen?'#9a6847':'#485568',-.21);
    const wing=f.joint('wing',-.37,2.99,s*1.04);wing.userData.side=s;
    leg(f,-.16,1.6,s*.66,.34,1.03,foot,foot,s>0?0:Math.PI);
  }
}
function heron(f: Figure) {
  const b=f.part.bind(f),grey='#93aab4',light='#cdd6d0',dark='#405460';
  b(-.7,4.65,0,5.8,2.65,2.8,grey);b(1.63,5.93,0,1.28,2.9,1.34,light,-.26);
  b(1.71,7.20,0,1.33,2.24,1.26,light,.39);b(2.42,8.23,0,2.51,1.59,1.58,light);
  b(1.85,8.9,0,1.94,.38,1.45,dark);b(.44,8.69,0,1.53,.26,.57,dark,.19);
  b(4.75,8.03,0,2.69,.49,.62,'#c79855');b(6.22,8.03,0,.75,.32,.41,'#8d7855');
  eyes(f,2.96,8.35,.80,.48);f.joint('body');
  for(const s of sides){
    b(-.33,0,s*1.44,3.71,.68,3.26,grey);b(-1.05,-.14,s*3.68,2.82,.52,2.23,'#768c99');
    b(-1.79,-.25,s*5.12,1.86,.37,1.49,dark);
    const wing=f.joint('wing',-.54,5.34,s*1.05);wing.userData.side=s;
    leg(f,-.57,4.07,s*.75,.38,1.19,'#6d7360','#75785d',s>0?0:Math.PI);
  }
}
function whale(f: Figure) {
  const b=f.part.bind(f),back='#517d91',belly='#b5cfd0';
  b(-.7,2.9,0,12.2,4.72,6.38,back);b(5.16,3.04,0,5.46,3.73,5.96,back);
  b(3.21,1.44,0,9.18,1.62,5.69,belly);b(-5.79,2.85,0,3.55,3.22,4.55,back);
  b(-3.01,5.46,0,1.41,1.24,.56,back,-.45);
  for(const s of sides){
    b(.44,2.11,s*3.26,3.72,.76,2.11,'#42687c',.22);
    for(const x of [4.85,5.57,6.28])b(x,1.55,s*2.85,.20,.96,.13,'#89abb6',-.20);
  }
  eyes(f,5.47,3.25,3.01,.77);f.joint('body');
  b(-1.43,.13,0,3.71,1.72,2.32,back,-.10);
  for(const s of sides){b(-3.14,.17,s*1.53,2.64,.76,3.42,back);b(-3.88,.20,s*3.07,1.62,.48,1.62,back);}
  f.joint('tail',-6.83,2.8,0);
  for(const s of sides){b(s*.43,1.38,0,.60,2.85,.67,'#c6eaed',-s*.23);b(s*1.07,2.72,0,1.20,.66,.68,'#e5f4ec',-s*.30);}
  f.joint('spray',3.75,4.94,0);
}
function turtle(f: Figure) {
  const b=f.part.bind(f),skin='#93a06b';
  b(0,1.41,0,5.76,1.59,4.34,'#a5a677');b(-.21,2.17,0,5.34,1.91,4.68,'#5a7358');
  b(-.26,3.12,0,4.13,1.18,3.55,'#79865e');
  for(const x of [-1.48,-.22,1.04])b(x,3.73,0,1.03,.21,1.68,'#a1ac72');
  b(2.97,1.80,0,1.92,1.35,1.79,skin);b(3.91,1.57,0,.76,.68,1.38,skin);
  eyes(f,3.45,2.03,.91,.44);f.joint('body');
  b(-.62,-.08,0,1.55,.48,.63,skin,.17);f.joint('tail',-2.56,1.53,0);
  fourLegs(f,1.78,-1.76,1.26,1.72,.78,1.08,skin,'#7d8c63');
}
function monster(f: Figure) {
  const b=f.part.bind(f),hide='#53665a',ridge='#768773',gum='#945e56';
  b(-1.30,3.85,0,8.59,3.59,4.09,hide,-.12);
  for(const [i,h] of [.58,.88,1.08,.87,.61].entries())b(-4.57+i*1.45,5.66-i*.13,0,1.1,h,1.10,ridge,-.1);
  b(3.40,3.43,0,3.63,2.63,3.51,hide,-.17);
  b(4.95,3.38,0,.75,1.75,2.45,'#493f40');eyes(f,3.92,3.96,1.78,.59);
  for(const s of sides){
    b(6.08,4.43,s*.95,2.89,.63,1.12,ridge,.31);
    b(6.12,2.51,s*1.05,2.96,.68,1.05,gum,-.35);
    for(const x of [5.54,6.23,6.85])b(x,3.97+(x-5.54)*.28,s*1.02,.23,.51,.27,ivory);
  }
  f.joint('body');
  for(const s of sides){
    leg(f,s===1?1.37:2.52,s===1?3.1:2.73,s*2.03,s===1?1.32:.88,s===1?2.06:1.39,hide,ridge,s===1?0:Math.PI);
    leg(f,-3.83,2.79,s*1.67,.91,1.26,hide,ridge,s===1?Math.PI:0);
  }
  b(-2.10,.05,0,4.74,1.74,1.64,hide,-.10);b(-5.54,.72,0,2.99,1.16,1.22,ridge,-.35);
  b(-7.62,1.87,0,2.28,.73,.78,hide,-.66);f.joint('tail',-5.16,3.91,0);
}
export function habitatFigure(kind: Animal) {
  const f=new Figure();
  switch(kind){
    case 'cat': case 'dog': pet(f,kind==='cat');break;
    case 'chicken': case 'pigeon': parkBird(f,kind==='chicken');break;
    case 'heron': heron(f);break;
    case 'whale': whale(f);break;
    case 'turtle': turtle(f);break;
    case 'monster': monster(f);break;
    case 'painting': {
      const tiger=makeAnimal('tiger');
      f.part(0,0,0,1.75,.96,.83,ink);f.part(.85,.55,0,.92,.88,.78,'#434554');
      f.part(1.48,.44,0,.55,.24,.32,ink);eyes(f,1.05,.65,.40,.24);
      for(const s of sides)f.part(-.19,.02,s*.40,1.11,.56,.20,ivory);
      f.part(-1.54,-.12,0,2.17,.35,.48,'#425367',.18);
      const magpie=f.joint('magpie',0,9,0);tiger.add(magpie);return packHabitat(tiger);
    }
    default: throw new Error('Missing habitat model: '+kind);
  }
  return packHabitat(f.root);
}
// These flat, opaque blocks can share corners and retain a crisp colour boundary.
function packHabitat(root: THREE.Group) {
  root.traverse(mesh=>{
    if(!(mesh instanceof THREE.Mesh))return;
    const source=mesh.geometry;source.deleteAttribute('normal');
    const packed=mergeVertices(source,1e-6),colors=packed.getAttribute('color');
    const bytes=new Uint8Array(colors.count*3);
    for(let i=0;i<colors.count;i++)for(let c=0;c<3;c++)bytes[i*3+c]=Math.round(colors.getComponent(i,c)*255);
    packed.setAttribute('color',new THREE.Uint8BufferAttribute(bytes,3,true));
    mesh.geometry=packed;source.dispose();
  });
  return root;
}
