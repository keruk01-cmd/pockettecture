export const seasons={spring:'봄',summer:'여름',autumn:'가을',winter:'겨울'};
export type Season=keyof typeof seasons;
export function seoulSeason(ms=Date.now()):Season{
 const month=new Date(ms+9*3600_000).getUTCMonth()+1;
 return month<3||month===12?'winter':month<6?'spring':month<9?'summer':'autumn';
}

// Ground tint in linear RGB, plus the colour of the pixel-sized flecks in the meadow.
export const meadow:Record<Season,[number,number,number,number]>={
 spring:[1.11,1.08,.83,0xffdddc],summer:[.46,.95,.68,0xbbdc67],
 autumn:[1.68,.92,.53,0xff912d],winter:[1.16,.94,1.08,0xe0d2b7]
};

// Metres in the tangent plane, measured from the root. Tone 0 is bark,
// 1–3 follow the canopy from the shaded skirt to the sunlit tips.
type Part=readonly [x:number,y:number,z:number,width:number,height:number,depth:number,tone:number];
type Crown={base:Part[];tips:Part[];distant:Part[]};
export const crowns:Crown[]=[
 { // Broad spreading crown
  base:[[0,3,0,1.6,8,1.6,0],[0,7,0,11,5,10,1],[-2,10,0,9,5,9,2],[3,9,1,7,5,8,2],[-1,13,0,6,2,6,3]],
  tips:[[-5,8,-2,5,4,7,1],[-4,11,-2,5,3,6,3],[4,11,2,5,3,5,3],[1,10,-4,6,4,4,2],[-2,9,5,5,4,3,2],[5,8,-2,4,3,5,1],[-3,14,1,3,1,3,3]],
  distant:[[0,2.5,0,2,7,2,0],[0,8,0,13,7,12,1],[-1,12,0,9,4,8,2]]
 },
 { // Evergreen with overlapping stepped whorls
  base:[[0,3,0,1.8,8,1.8,0],[0,6,0,11,4,11,1],[0,9,0,9,4,9,2],[0,12,0,7,4,7,2],[0,15,0,4,4,4,3]],
  tips:[[-2,8.2,1,7,2,8,2],[2,10.3,-1,6,2,7,2],[0,13,-1,5,3,6,3],[0,17,0,2,3,2,3],[-2,6,-3,7.3,2,6,1]],
  distant:[[0,3,0,2,8,2,0],[0,8,0,10,8,10,1],[0,14,0,6,5,6,2]]
 },
 { // Fan-shaped ginkgo
  base:[[0,4,0,1.4,10,1.4,0],[0,7,0,6,4,6,1],[0,10,0,9,5,8,2],[1,13,0,7,4,7,2],[1,15,1,4,3,4,3]],
  tips:[[-3,12,-1,5,4,5,3],[4,10,-1,4,4,5,2],[0,11,4,5,4,4,2],[2,14,-2,4,3,4,3],[-2,9,2,5,2,6,1]],
  distant:[[0,3,0,1.8,8,1.8,0],[0,9,0,8,8,8,2],[.5,14,0,5,4,5,3]]
 },
 { // A shorter tree with two offset lobes
  base:[[0,2.5,0,1.4,7,1.4,0],[0,6,0,10,4,9,1],[2,9,0,7,4,7,2],[-3,8,1,6,4,7,2],[1,11,-1,5,2,5,3]],
  tips:[[-4,10,1,4,2,5,3],[5,7,-1,4,4,6,2],[1,8,4,6,3,4,2],[-2,8,-4,5,3,4,2],[4,10,1,4,2,4,3],[-5,7,-1,4,3,5,1]],
  distant:[[0,2,0,1.6,6,1.6,0],[0,6,0,11,5,10,1],[1,9,0,8,4,7,2]]
 }
];
// Short, tapered forks leave air between trunks. Broad ledges catch snow.
export const bare:Crown={
 base:[[0,2.6,0,1.5,7,1.6,0],[.45,6.6,0,1.15,3.7,1.25,1],
  [-1.4,4.35,0,3.4,1.15,1.4,1],[-2.65,5.6,0,1.1,2.8,1.18,2],
  [1.8,6,0,3.4,1.05,1.32,1],[3.1,7,0,.95,2.5,1.08,2]],
 tips:[[-3.35,6.8,0,2.55,.84,1.22,2],[-4.35,7.6,0,.8,2,1,3],
  [.45,8.25,-.75,1.2,.96,2.45,2],[.45,9.3,-1.7,.86,2.8,.9,3],
  [3.1,8,1,.97,.85,2.9,2]],
 distant:[[0,3,0,1.45,8,1.5,0],[1.25,5.6,0,3.4,1.18,1.4,1],[2.5,6.8,0,1.22,3,1.3,2]]
};
export function winterTree(rank:number,shape:number,distance:number){
 if(shape===1)return true;
 // Retain the established trunks. Small saplings disappear into the forest floor.
 return rank<2&&distance<(rank===0?380:210);
}
export const understory:Part[]=[
 [-1,.9,0,4.7,2.6,3.3,1],[.4,1.85,.3,3.6,1.65,3,2],[2,.9,-.8,2.9,2.5,2.5,2],
 [-2.5,2.3,.7,1.25,.75,1.2,4],[.8,2.8,-.4,1.35,.9,1.3,4],[2.6,2.3,-.5,.95,.75,1,4]
];
// Bark, shadow, midtone, light, buds. Each row is a persistent species/colour variant.
const bark=0x79523d;
const pine=[0x644939,0x204f49,0x327961,0x66a477,0x9ac078];
export const palettes=[
 [bark,0x145636,0x178346,0x50b640,0x84d856],
 [0x644939,0x123f38,0x176044,0x339662,0x6cab63],
 [bark,0x296126,0x439c24,0x7ed134,0x9ddc49],
 [bark,0x105736,0x138b40,0x4cc44c,0x9bd86a],
 [bark,0x12523c,0x187949,0x32ad56,0x6edc67],
 [bark,0x245729,0x379327,0x6fcf36,0x9ad74c],
 [bark,0x115845,0x188b59,0x4ab86b,0x89cc6b]
];
const bloom=[bark,0xcc6880,0xffa8b6,0xffe1df,0xfff2eb];
const twig=[0x584442,0x796059,0x9c8376,0xbea48d,0xcbb194];
const maple=[bark,0xa5392d,0xe95831,0xff9853,0xffcb62];
export const swatches:Record<Season,number[][]>={
 spring:[[bark,0x5a963f,0x91c24b,0xc8e76e,0xfff1b6],pine,
  [bark,0x63863d,0xa3c948,0xdaec77,0xffefa7],bloom,
  [bark,0x448455,0x67b565,0xafe083,0xfddba1],
  [bark,0x508847,0x79ba56,0xb4de74,0xfff6c3],bloom],
 summer:palettes,
 autumn:[[bark,0xa85b27,0xe4822e,0xffb249,0xffec8a],pine,
  [bark,0xcb8220,0xf9be22,0xffe468,0xffefae],maple,
  [bark,0x982f2a,0xcc4436,0xff7950,0xffbc5b],
  [bark,0x85642d,0xc38b34,0xf4bd45,0xffdc65],maple],
 winter:[twig,[0x59423b,0x204849,0x376663,0x659583,0xc1cfc6],twig,twig,twig,twig,twig]
};
export function canopy(shape:number,season:Season){
 return season==='winter'&&shape!==1?bare:crowns[shape];
}

export function planting(x:number,z:number,elevation:number){
 const grove=hash(Math.floor(x/4),Math.floor(z/4),765);
 const roll=hash(x,z,4591);
 const high=Math.max(0,Math.min(1,(elevation-60)/280));
 if(roll<.18+.27*high)return {shape:1,palette:1};
 if(roll>.77+.04*high)return {shape:3,palette:grove>.36?3:4};
 if(roll>.57)return {shape:2,palette:2};
 return {shape:0,palette:grove<.32?6:roll>.4?0:5};
}

// Golden-angle offsets let adjoining crowns touch without lining up the trunks.
export function stand(x:number,z:number){
 const phase=hash(x,z,191)*Math.PI*2;
 const cx=(x+.15+.7*hash(x,z,171))*26,cz=(z+.15+.7*hash(x,z,4951))*26;
 const size=5+Math.floor(hash(x,z,942)*4);
 const members=[];
 for(let i=0;i<size;i++){
  const angle=phase+i*2.4,r=i===0?0:5.3*Math.sqrt(i+1)+hash(x,z,520+i)*2;
  const scale=(i===0?1.06:i<4?.82:.6)+hash(x,z,838+i)*.38;
  members.push({px:cx+r*Math.cos(angle),pz:cz+r*Math.sin(angle),scale,angle});
 }
 return members;
}

export function hash(x:number,z:number,salt:number){
 let n=Math.imul(x,374761393)+Math.imul(z,668265263)+salt;
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
}

// Begin in the light tier. Require sustained spare frame time to promote,
// downgrade sooner and use separate thresholds to avoid oscillation.
export class FoliageBudget {
 detailed=false;
 private seconds=0;
 private frames=0;
 sample(dt:number){
  if(dt<=0||dt>.25)return;
  this.seconds+=dt;
  this.frames++;
  if(this.seconds<(this.detailed?1.5:3))return;
  const fps=this.frames/this.seconds;
  this.detailed=this.detailed?fps>=33:fps>=48;
  this.seconds=0;this.frames=0;
 }
}
