import {PIXELATE_PRESETS} from './pixelateStyle.ts';
import * as THREE from 'three';
export function cloudLayout(seed=75619){
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const clouds:Array<{x:number;z:number;y:number;size:number;stretch:number;angle:number}>=[];
 // Clustered sampling deliberately leaves large clear patches; no minimum-distance equalisation.
 const clusters=Array.from({length:7},()=>({x:(random()-.5)*2300,z:(random()-.5)*2300,r:100+random()*370}));
 for(let i=0;i<64;i++){const c=clusters[Math.floor(random()*clusters.length)],a=random()*Math.PI*2,r=Math.sqrt(random())*c.r,loose=random()<.25;
  const wrap=(v:number)=>((v+1300)%2600+2600)%2600-1300;
  clouds.push({x:loose?(random()-.5)*2600:wrap(c.x+Math.cos(a)*r),z:loose?(random()-.5)*2600:wrap(c.z+Math.sin(a)*r),y:110+random()*140,size:28+Math.pow(random(),2)*240,stretch:.4+random()*1.4,angle:random()*Math.PI*2});}return clouds;
}
// A continuous stepped silhouette: broad flat underside with three unequal billowing lobes.
export function cloudGeometry(){
 const filled=new Set<string>();for(let x=-7;x<=7;x++)for(let y=0;y<=6;y++)for(let z=-5;z<=5;z++)if(((x+2)/5)**2+(y/3)**2+(z/3.5)**2<1||((x-2)/3.8)**2+((y-1)/4.6)**2+((z+.4)/3)**2<1||((x+.5)/3)**2+((y-1)/3.6)**2+((z-2)/2.8)**2<1)filled.add(`${x},${y},${z}`);
 const positions:number[]=[],normals:number[]=[],colors:number[]=[];
 const cube=new THREE.BoxGeometry(1,1,1).toNonIndexed(),p=cube.getAttribute('position'),n=cube.getAttribute('normal');
 for(const key of filled){const [x,y,z]=key.split(',').map(Number);for(let face=0;face<6;face++){const i=face*6,dx=n.getX(i),dy=n.getY(i),dz=n.getZ(i);if(filled.has(`${x+dx},${y+dy},${z+dz}`))continue;const color=new THREE.Color(dy<0?'#9caecb':dy>0?'#fff9e9':'#d9e4e6');for(let j=i;j<i+6;j++){positions.push((x+p.getX(j))/13,(y+p.getY(j))/13,(z+p.getZ(j))/13);normals.push(dx,dy,dz);colors.push(color.r,color.g,color.b);}}}
 cube.dispose();const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeBoundingSphere();return geometry;
}
export function skyPalette(altitude:number,cloud:number){
 const day=THREE.MathUtils.smoothstep(altitude,-.14,.22),dusk=(1-THREE.MathUtils.smoothstep(Math.abs(altitude),.02,.24))*(1-cloud*.75);
 const top=new THREE.Color(PIXELATE_PRESETS.night.sky).lerp(new THREE.Color(PIXELATE_PRESETS.daylight.sky),day),horizon=new THREE.Color(PIXELATE_PRESETS.night.far).lerp(new THREE.Color(PIXELATE_PRESETS.daylight.far),day);
 top.lerp(new THREE.Color('#696887'),dusk*.35);horizon.lerp(new THREE.Color('#f6ba8c'),dusk*.75);
 top.lerp(new THREE.Color('#293650').lerp(new THREE.Color('#A0B3BC'),day),cloud*.38);horizon.lerp(new THREE.Color('#505a75').lerp(new THREE.Color('#CDD8D0'),day),cloud*.3);
 return {day,dusk,top,horizon,light:new THREE.Color('#c5dcff').lerp(new THREE.Color('#fff1c5'),day).lerp(new THREE.Color('#ffc88e'),dusk*.55),ambient:new THREE.Color('#b2c8e9').lerp(new THREE.Color('#e1efd9'),day),ground:new THREE.Color('#7887a6').lerp(new THREE.Color('#84996e'),day),cloud:new THREE.Color('#b5c6e2').lerp(new THREE.Color('#fff9ed'),day).lerp(new THREE.Color('#f4c2a7'),dusk*.3)};
}

// Screen-space right -> upper center -> left, counterclockwise.
export function celestialArc(progress:number){const angle=THREE.MathUtils.clamp(progress,0,1)*Math.PI;return {x:.8*Math.cos(angle),y:-.55+1.25*Math.sin(angle)};}
