import type {Season} from './grove.ts';
import * as THREE from 'three';
export function cloudLayout(seed=75619){
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const clouds:Array<{x:number;z:number;y:number;size:number;stretch:number;angle:number}>=[];
 // Clustered sampling deliberately leaves large clear patches; no minimum-distance equalisation.
 const clusters=Array.from({length:7},()=>({x:(random()-.5)*2300,z:(random()-.5)*2300,r:100+random()*370}));
 for(let i=0;i<64;i++){const c=clusters[Math.floor(random()*clusters.length)],a=random()*Math.PI*2,r=Math.sqrt(random())*c.r,loose=random()<.25;
  const wrap=(v:number)=>((v+1300)%2600+2600)%2600-1300;
  clouds.push({x:loose?(random()-.5)*2600:wrap(c.x+Math.cos(a)*r),z:loose?(random()-.5)*2600:wrap(c.z+Math.sin(a)*r),y:110+random()*140,size:82+Math.pow(random(),1.5)*500,stretch:.4+random()*1.4,angle:random()*Math.PI*2});}return clouds;
}
// Zenith, low sky, haze, direct sun, skylight, night haze.
const daylightColors:Record<Season,string[]>={
 spring:['#62b7ec','#bee4fa','#ffdfdf','#fff0dd','#ffeef2','#584775'],
 summer:['#1062d6','#47baf8','#c8f1fa','#fffce0','#d4f5ff','#184577'],
 autumn:['#356ed5','#88bfee','#ffdda6','#ffe5bd','#ffeede','#54426f'],
 winter:['#628fc8','#b6d4ed','#f3f5ff','#fff5ee','#d1e1ff','#304775']
};
export function skyPalette(altitude:number,cloud:number,season:Season='summer'){
 const day=THREE.MathUtils.smoothstep(altitude,-.14,.22),dusk=(1-THREE.MathUtils.smoothstep(Math.abs(altitude),.02,.24))*(1-cloud*.75);
 const tint=(night:string,noon:string)=>new THREE.Color(night).lerp(new THREE.Color(noon),day);
 const [blue,low,haze,sun,sky,night]=daylightColors[season];
 const top=tint('#090e28',blue).lerp(new THREE.Color('#66569d'),dusk);
 const horizon=tint(night,haze).lerp(new THREE.Color('#ff965b'),dusk);
 const middle=tint('#18275c',low).lerp(new THREE.Color('#ff9397'),dusk);
 const overcast=THREE.MathUtils.smoothstep(cloud,.35,.98);
 top.lerp(tint('#182440','#546f8c'),overcast);
 middle.lerp(tint('#263656','#96b6ca'),overcast);
 horizon.lerp(tint('#35455f','#dae6f2'),overcast);
 return {day,dusk,top,horizon,middle,light:tint('#8ea6f3',sun).lerp(new THREE.Color('#ff9959'),dusk),
  ambient:tint('#546fb8',sky).lerp(new THREE.Color('#dda9d4'),dusk*.68),
  ground:tint('#353055','#dbc298'),cloud:tint('#6e8ad2','#fffdf4').lerp(new THREE.Color('#ffb184'),dusk)};
}

// Screen-space right -> upper center -> left, counterclockwise.
export function celestialArc(progress:number){const angle=THREE.MathUtils.clamp(progress,0,1)*Math.PI;return {x:.8*Math.cos(angle),y:-.55+1.25*Math.sin(angle)};}
// Seamless luminous star clouds on a great circle.
// Bake the noise so the mobile sky shader only needs one texture lookup.
export function galaxyTexture(){
 const w=1024,h=256,data=new Uint8Array(w*h*4);
 function noise(x:number,y:number,period:number){
  const ix=Math.floor(x),iy=Math.floor(y),ux=x-ix,uy=y-iy,s=ux*ux*(3-2*ux),t=uy*uy*(3-2*uy);
  const value=(a:number,b:number)=>{let n=Math.imul(((a%period)+period)%period,73856093)^Math.imul(b,19349663);n=Math.imul(n^(n>>>16),2246822507);return (n>>>0)/4294967295;};
  const lo=value(ix,iy)*(1-s)+value(ix+1,iy)*s,hi=value(ix,iy+1)*(1-s)+value(ix+1,iy+1)*s;return lo*(1-t)+hi*t;
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=i/w,v=(j+.5)/h-.5,phase=u*Math.PI*2;
  let dust=0;for(let k=0;k<6;k++){const n=24*2**k;dust+=noise(u*n,(v+.5)*n*.22,n)*(.47*.56**k);}
  const envelope=Math.exp(-v*v*31),spine=Math.exp(-v*v*185);
  const bulge=(.5+.5*Math.cos(phase+.5))**4;
  const light=Math.min(1,envelope*(.11+.46*dust**1.7)+spine*(.14+.22*dust)+bulge*Math.exp(-v*v*70)*.32);
  // Reuse the green channel for a seamless, stepped high cloud deck.
  const y=j/h;
  const veil=noise(u*20,y*6,20)*.56+noise(u*60,y*13,60)*.29+noise(u*120,y*27,120)*.15;
  const k=(j*w+i)*4;data[k]=Math.round(242*light);data[k+1]=Math.round(255*veil);data[k+2]=Math.round(250*light);data[k+3]=255;
 }
 const map=new THREE.DataTexture(data,w,h);map.wrapS=THREE.RepeatWrapping;map.magFilter=map.minFilter=THREE.LinearFilter;map.needsUpdate=true;return map;
}
