// Photo / plan-led revisions. Coordinates remain interpretive, not measured survey data.
const C={concrete:'#bcbdb5',white:'#e8e7df',glass:'#819b9e',dark:'#364449',silver:'#bac2c4',frame:'#455f64',grass:'#718668',stone:'#d0cbbd'};
const box=(m,x,y,z,w,h,d,c=C.concrete,part='building')=>m.box(Math.round(x),Math.round(y),Math.round(z),Math.round(x+w-1),Math.round(y+h-1),Math.round(z+d-1),c,part);
function beam(m,a,b,width=1,color=C.white){const steps=Math.ceil(Math.hypot(...a.map((v,i)=>v-b[i]))*2);for(let i=0;i<=steps;i++){const p=a.map((v,k)=>Math.round(v+(b[k]-v)*i/steps));box(m,...p,width,width,width,color);}}
function inside(x,z,poly){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
function edgeDistance(x,z,poly){let d=Infinity;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));d=Math.min(d,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));}return d;}
function rotatedBox(m,cx,y,cz,w,h,d,angle,color,part='building'){
 const a=angle*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),r=Math.ceil(Math.hypot(w,d)/2);
 for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){const u=x*cs+z*sn,v=-x*sn+z*cs;if(Math.abs(u)<=w/2&&Math.abs(v)<=d/2)box(m,cx+x,y,cz+z,1,h,1,typeof color==='function'?color(u,v):color,part);}
}
export function cityhallV3(m,legacy){
 legacy(m);
 // Keep the accepted wave front; close the sides with gray faceted cladding.
 for(const side of [-55,55])for(let y=3;y<=51;y++)for(let z=-25;z<=27;z++){
  const key=`${side},${y},${z}`,cell=m.cells.get(key);if(!cell)continue;
  const t=(y-3)/42,front=Math.round(6-9*Math.sin(Math.PI*Math.min(1,t))+22*Math.min(1,t)**5);
  if(z>front-5)continue;
  const oval=((z-6)/9)**2+((y-33)/8)**2;
  m.put(side,y,z,oval<1?(oval>.72?'#dadbd3':C.dark):((z+y*1.7)%19<2?'#e0e0d8':(Math.floor((z+25)/10)+Math.floor(y/11))%2?'#a5aaa9':'#c8cbc6'));
 }
 // Opaque rear roof, mechanical zones and a limited glazed crown strip.
 for(let x=-54;x<=54;x++)for(let z=-25;z<=15;z++){
  const top=43+Math.round(2*Math.cos(x/55*Math.PI)),tip=28,roof=top+Math.round(8*Math.sin(Math.PI*(tip-z)/(tip+25))-4*(tip-z)/(tip+25));
  for(let y=roof-2;y<=roof+2;y++){const cell=m.cells.get(`${x},${y},${z}`);if(cell)m.put(x,y,z,z%9===0?'#a1aaa8':'#c3c6bd');}
 }
 for(const x of [-35,4,28])box(m,x,49,-17,14,3,9,'#a8afab');
}
export function ddpV3(m){
 m.base(69,87);
 // Outline traced proportionally from the published site plan: a long north body
 // bends into a broad southwest body, with a smaller projecting southeast tongue.
 const outline=[[222,117],[235,120],[246,147],[252,185],[253,221],[247,247],[236,266],[249,280],[277,296],[285,308],[276,320],[248,331],[211,345],[181,353],[158,348],[139,335],[128,318],[130,297],[140,280],[158,266],[178,249],[187,230],[190,198],[199,162],[209,134]].map(([x,z])=>[(x-207)*.7,(z-235)*.7]);
 const garden1=[[218,137],[226,133],[235,153],[241,188],[239,220],[230,243],[214,253],[198,255],[198,231],[202,205],[205,177],[210,151]].map(([x,z])=>[(x-207)*.7,(z-235)*.7]);
 const garden2=[[173,307],[194,296],[220,294],[245,298],[266,303],[271,310],[252,318],[223,322],[197,319],[178,315]].map(([x,z])=>[(x-207)*.7,(z-235)*.7]);
 for(let x=-59;x<=56;x++)for(let z=-84;z<=84;z++){
  if(!inside(x,z,outline))continue;const edge=edgeDistance(x,z,outline),north=z<5,roof=13+Math.round((north?18:14)*Math.min(1,Math.sqrt(edge/14))+(north?Math.max(0,1-Math.abs(z+32)/60)*5:0)),bottom=7+Math.round(4*Math.exp(-edge/4));
  const garden=inside(x,z,garden1)||inside(x,z,garden2),top=garden?roof-2:roof;
  for(let y=bottom;y<=top;y++){
   if(edge>2&&y>bottom+1&&y<top-1)continue;
   const panel=((Math.floor((x+y*.4)/4)+Math.floor(z/5))%7+7)%7;
   m.put(x,y,z,y===top&&garden?(Math.floor(x/4)%3===0?'#647160':'#7d846c'):panel===0?'#d1d5d3':panel===1?'#abb7bc':'#bcc6c9');
  }
 }
 // Deep, glazed recess below the swollen shell and a walk-through plaza at the neck.
 for(let z=-65;z<=47;z++)for(let x=-38;x<=40;x++)if(inside(x,z,outline)&&edgeDistance(x,z,outline)>4&&edgeDistance(x,z,outline)<6)box(m,x,3,z,1,7,1,'#53666b');
 m.cut(-6,3,6,26,12,20);
 for(let z=8;z<=20;z++)for(let x=-10;x<=31;x++)m.put(x,3,z,'#b4b5ab','site');
 // Park occupies the east, with independent low exhibition / historic traces.
 for(let x=23;x<64;x++)for(let z=-72;z<27;z++)if(!inside(x,z,outline)){const strip=((x+z)%17+17)%17;m.put(x,3,z,strip<3?C.stone:C.grass,'site');}
 rotatedBox(m,48,4,-35,12,3,35,-15,'#9ca8a0','site');
 for(let i=0;i<6;i++)box(m,-60+i,3+i,25,2,1,49,C.stone,'site');
}
export function photoV3(m){
 m.base(43,36);
 // Each horizontal contour changes rotation and offset; the four skins share it.
 for(let y=3;y<=48;y++){
  const t=(y-3)/45,a=(-9+18*t)*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),shift=3*Math.sin(t*Math.PI),fin=y%2===0?2:0;
  for(let x=-39;x<=39;x++)for(let z=-31;z<=31;z++){
   const u=(x-shift)*cs+z*sn,v=-(x-shift)*sn+z*cs,edge=Math.max(Math.abs(u)/32,Math.abs(v)/23);
   if(Math.abs(u)>32+fin||Math.abs(v)>23+fin)continue;
   const opening=7+27*((u+34)/68)**1.7;
   if(v>13&&u<27&&y<opening)continue;
   if(y<47&&edge<.91)continue;
   m.put(x,y,z,y%2===0?'#303d45':'#65747b');
  }
 }
 // Recessed glazed lobby and diagonal canopy join the twisting front skin.
 box(m,-27,3,10,54,28,1,C.glass);
 for(let x=-27;x<=27;x+=6)box(m,x,3,11,1,28,1,C.frame);
 for(const y of [11,20,29])box(m,-27,y,11,54,1,1,C.frame);
 for(let x=-32;x<=30;x++){const y=Math.round(7+27*((x+34)/68)**1.7);for(let z=13;z<=30;z++)m.put(x,y,z,z===30?'#a3a9a4':'#7e8989');}
 box(m,-35,3,31,70,1,3,C.stone,'site');
}
export function bukV3(m){
 m.base(50,44);
 for(let x=-46;x<=46;x++)for(let z=-39;z<=39;z++){const h=3+Math.round(13*Math.max(0,1-Math.hypot(x/47,z/42)));box(m,x,3,z,1,h-2,1,'#a0a58b','site');m.put(x,h,z,C.grass,'site');}
 const wings=[{x:-23,z:-17,w:32,d:20,a:-12,y:20},{x:19,z:4,w:40,d:28,a:12,y:18}];
 for(const g of wings){
  rotatedBox(m,g.x,5,g.z,g.w+4,g.y-5,g.d+8,g.a,'#c9cdc2');
  rotatedBox(m,g.x,g.y,g.z,g.w,11,g.d,g.a,(u,v)=>Math.abs(u)>g.w/2-1||Math.abs(v)>g.d/2-1?(Math.round(u+v)%2===0?'#b8c2be':C.white):C.white);
  rotatedBox(m,g.x,g.y+11,g.z,g.w-3,1,g.d-3,g.a,C.grass,'site');
  rotatedBox(m,g.x,g.y+11,g.z,g.w-7,1,2,g.a,C.glass);
 }
 rotatedBox(m,-1,7,-4,13,12,20,-5,C.glass);
 for(let i=0;i<30;i++){const x=-15+i*.58,z=37-i*.8,y=3+Math.floor(i*.53);box(m,x,y,z,5,1,2,C.stone,'site');}
 for(let i=0;i<18;i++)box(m,42-i*.4,3+i*.78,23-i,4,1,2,C.stone,'site');
 for(const [x,z] of [[-43,29],[-42,-31],[42,-31]])m.tree(x,3,z,4);
}
export function gocheokV3(m){
 m.base(61,55);const rx=54,rz=44;
 // Tall drum with continuous silver bands; a shallow complete white cap sits above it.
 for(let x=-rx;x<=rx;x++)for(let z=-rz;z<=rz;z++){
  const q=(x/rx)**2+(z/rz)**2;if(q>1)continue;
  const top=30+Math.round(12*Math.sqrt(1-q));
  for(let y=5;y<=top;y++){
   if(y<29&&q<.86)continue;if(y>=29&&y<top-1)continue;
   let color=y>=30?(x%5===0?'#cdd2ce':'#e6e7de'):y>=21?'#a9b5b8':y>=13?'#c7cecc':'#536c73';
   if(q>.93&&y>=13&&y<30&&Math.abs(x+z)%3===0)color='#b5bfc0';
   m.put(x,y,z,color);
  }
 }
 for(let a=0;a<Math.PI*2;a+=Math.PI/20){const x=Math.round(49*Math.cos(a)),z=Math.round(39*Math.sin(a));box(m,x,5,z,2,10,2,C.white);}
 // Broad split entrance stair, retaining side walls and tall glazed entry portals.
 for(let i=0;i<8;i++)box(m,-32,3+i,52-i,65,1,2,C.stone,'site');
 for(const x of [-32,-11,10,31])box(m,x,4,41,2,9,11,C.white);
 for(const x of [-19,0,19]){box(m,x-4,9,41,8,10,1,C.dark);for(let k=-3;k<=3;k+=2)box(m,x+k,9,42,1,10,1,C.silver);}
 box(m,-19,24,43,39,1,1,C.white);box(m,-13,22,44,27,1,1,C.white);
}
export function moaV3(m){
 m.base(43,46);
 for(let x=-39;x<=39;x++)for(let z=-41;z<=39;z++){const y=3+Math.round((40-z)/9);box(m,x,3,z,1,y-2,1,'#a5a68d','site');m.put(x,y,z,C.grass,'site');}
 box(m,-6,8,-8,12,20,15,C.concrete);
 // Long, low cantilever; the underside rises toward the public approach.
 for(let z=-33;z<=33;z++){
  const bottom=12+Math.round((z+33)*.23);
  for(let x=-29;x<=29;x++)for(let y=bottom;y<=43;y++){
   if(Math.abs(x)<28&&Math.abs(z)<32&&y>bottom&&y<43)continue;
   const glass=Math.abs(x)===29||Math.abs(z)===33;
   m.put(x,y,z,y===bottom?'#444f51':y===43?'#c4ceca':glass?(x%2===0?'#829c9f':'#9cafad'):C.concrete);
  }
 }
 // Two truss registers on the front: tall W above, shallow zigzag below.
 for(const z of [-34,34]){
  const bottom=z>0?28:13,split=z>0?33:24;
  for(const y of [bottom,split,43])beam(m,[-29,y,z],[29,y,z],1,'#ccd5cd');
  for(let x=-29;x<29;x+=14){beam(m,[x,43,z],[Math.min(29,x+7),split,z],1,'#d4dcd3');beam(m,[Math.min(29,x+7),split,z],[Math.min(29,x+14),43,z],1,'#d4dcd3');beam(m,[x,bottom,z],[Math.min(29,x+14),split,z],1,'#c8d4cc');}
  for(let x=-29;x<=29;x+=14)beam(m,[x,bottom,z],[x,43,z],1,C.silver);
 }
 for(const x of [-30,30]){beam(m,[x,13,-33],[x,28,33],1,C.silver);beam(m,[x,24,-33],[x,34,33],1,C.silver);for(let z=-33;z<33;z+=22){const b=13+Math.round((z+33)*.23);beam(m,[x,b,z],[x,42,z+22],1,'#c8d4cc');beam(m,[x,42,z],[x,b+5,z+22],1,'#c8d4cc');}}
 for(let i=0;i<22;i++)box(m,-37,3+i*.35,40-i,5,1,1,C.stone,'site');
}
export function spaceV3(m){
 m.base(48,37);const brick='#574f46';
 // Long brick compound with successive narrow volumes and recessed roof courts.
 box(m,-40,3,-19,22,26,38,brick);box(m,-22,3,-27,20,34,43,brick);box(m,-7,3,-18,14,29,31,brick);
 m.cut(-33,23,-12,-24,31,5);m.cut(-18,29,-20,-9,39,-6);
 for(const [x,w,front,height] of [[-39,18,19,28],[-21,18,16,36],[-6,12,13,31]])for(let y=9;y<height;y+=7){box(m,x,y,front,w,3,1,C.dark);for(let k=x+3;k<x+w;k+=5)box(m,k,y,front+1,1,3,1,brick);}
 for(let z=-24;z<10;z+=7)box(m,-23,12,z,1,13,2,C.dark);
 for(let i=0;i<12;i++)box(m,-36,3+i*.55,31-i,7,1,1,C.stone,'site');
 for(let x=-4;x<=4;x++)box(m,x-32,9,20,1,5+Math.round(4*Math.sqrt(1-(x/4)**2)),1,C.dark);
 // Jang Se-yang's separate glass addition, a narrow gap / bridge and the low hanok.
 box(m,19,3,-26,21,37,23,'#a0b6b1');
 for(const y of [3,10,17,24,31,40])box(m,18,y,-27,23,1,25,'#becbc6');
 for(const x of [19,25,32,39])for(const z of [-27,-3])box(m,x,3,z,1,37,1,'#627d80');
 for(const z of [-26,-19,-11,-4])for(const x of [18,40])box(m,x,3,z,1,37,1,'#627d80');
 box(m,5,17,-14,14,2,7,'#98aaa3');
 box(m,12,3,13,28,7,12,'#8a7254');box(m,12,4,25,28,5,1,C.glass);
 for(let y=0;y<5;y++)box(m,9+y*.4,10+y,10+y,34-y*.8,1,18-y*2,'#485552');
 for(const [x,z] of [[10,4],[-44,-25]])m.tree(x,3,z,5);
}
export function nakwonV3(m){
 m.base(49,56);box(m,-10,3,-54,21,1,109,'#596465','site');for(let z=-50;z<53;z+=8)box(m,0,4,z,1,1,4,'#e9cb69','site');
 // Long podium spans the street. The apartment is a U around an open roof court.
 for(const x of [-38,-14,14,36])for(let z=-44;z<=44;z+=14)box(m,x,4,z,3,9,3,C.concrete);
 box(m,-40,13,-46,81,20,93,'#e1dfd3');
 for(const y of [17,23,29]){for(const x of [-41,41])box(m,x,y,-45,1,2,91,C.glass);for(const z of [-47,47])box(m,-39,y,z,79,2,1,C.glass);}
 const blocks=[[-35,-40,70,15],[-35,-25,15,45],[20,-25,15,45]];
 for(const [x,z,w,d] of blocks){box(m,x,33,z,w,43,d,'#d9dbd0');for(let y=36;y<75;y+=4){for(let xx=x+2;xx<x+w-2;xx+=5)for(const zz of [z-1,z+d])box(m,xx,y,zz,3,2,1,C.glass);for(let zz=z+2;zz<z+d-2;zz+=5)for(const xx of [x-1,x+w])box(m,xx,y,zz,1,2,3,C.glass);}}
 // Separate stepped theatre volumes at the south end, with roof terrace behind.
 box(m,-30,33,24,60,10,20,C.white);box(m,-23,43,25,46,3,17,C.white);box(m,-13,46,27,26,2,14,C.white);
 box(m,-25,15,48,51,4,1,'#4a83a1');for(let x=-22;x<=22;x+=6)box(m,x,16,49,3,2,1,C.white);
 for(const x of [-22,-7,8])box(m,x,23,48,12,8,1,x===-7?'#b6a28a':'#a3b9b5');
 for(let i=0;i<12;i++)box(m,42,3+i,-8-i*2,5,1,2,C.stone,'site');
}
export function banpoV3(m){
 m.base(112,31);box(m,-110,3,-29,221,1,59,'#7cabb0','site');
 for(let x=-106;x<=106;x++){
  const hump=Math.max(0,1-Math.abs(x-38)/39),lower=7+Math.round(10*(hump*hump*(3-2*hump)));
  box(m,x,lower,-5,1,1,11,'#929e9e');box(m,x,lower+1,-4,1,1,9,'#667575');
  for(const z of [-6,6]){m.put(x,lower+3,z,'#d6dcd4');if(x%3===0)box(m,x,lower+1,z,1,2,1,C.silver);}
  box(m,x,27,-12,1,2,25,C.concrete);box(m,x,29,-11,1,1,23,'#657276');
  for(const z of [-12,12]){m.put(x,31,z,C.white);if(x%3===0)box(m,x,30,z,1,1,1,C.silver);}
  for(const z of [-8,-4,4,8])if(((x%9)+9)%9<4)m.put(x,30,z,'#e2e4d8');m.put(x,30,0,'#e5ca7b');
 }
 for(let x=-98;x<=98;x+=14){
  for(const z of [-8,7]){box(m,x-2,4,z-1,5,2,5,'#929b92');box(m,x-1,6,z,3,19,3,C.concrete);for(let j=0;j<3;j++)box(m,x-1-j,24+j,z-1,3+2*j,1,5,C.concrete);}
  box(m,x-4,26,-11,9,1,23,'#a8b0aa');
  for(const z of [-8,0,8])box(m,x-6,25,z,13,2,2,'#798b8e');
 }
 for(let x=-98;x<=98;x+=28)for(const z of [-12,12]){box(m,x,32,z,1,6,1,C.frame);beam(m,[x,38,z],[x+3,39,z],1,C.frame);box(m,x+2,39,z,3,1,1,C.white);}
 // The river is visible through the separated decks and narrow pier pairs.
}
export function dreamV3(m){
 m.base(49,42);
 // Four external piers project above the roof; recessed infill leaves them legible.
 for(const x of [-32,27])for(const z of [-22,17]){
  box(m,x,3,z,6,40,6,'#b8b9ad');for(let k=0;k<6;k+=2){box(m,x+k,3,z+6,1,40,1,'#989e93');box(m,x+6,3,z+k,1,40,1,'#a0a69b');}
 }
 box(m,-23,3,-16,45,14,24,'#806456');box(m,-22,18,-15,43,13,1,C.glass);
 for(const y of [19,36]){
  box(m,-38,y,-29,77,1,59,C.concrete);
  // Individual joists and beam ends extend beyond the floor edge on all sides.
  for(let x=-34;x<=34;x+=8)box(m,x,y-4,-35,2,4,71,'#a8aea3');
  for(const z of [-23,20])box(m,-45,y-5,z,91,5,3,'#b4b8ac');
  for(const z of [-31,30])box(m,-39,y,z,79,4,2,'#b9bcaf');
  for(const x of [-40,39])box(m,x,y,-30,2,4,61,'#b9bcaf');
  // Dark ends describe the recessed slots in the exposed deep perimeter beams.
  for(const x of [-40,40])for(const z of [-28,27])box(m,x,y+1,z,1,2,2,'#717d73');
 }
 m.cut(-11,36,-10,11,42,10);for(const z of [-11,11])box(m,-12,37,z,25,2,1,C.concrete);
 for(let i=0;i<23;i++)box(m,-47,3+i*.65,31-i*2,5,1,2,C.stone,'site');
 for(const [x,z] of [[-44,-35],[44,34]])m.tree(x,3,z,5);
}
export const revisions={6:cityhallV3,7:ddpV3,46:photoV3,49:bukV3,65:gocheokV3,82:moaV3,142:spaceV3,179:nakwonV3,229:banpoV3,236:dreamV3};
