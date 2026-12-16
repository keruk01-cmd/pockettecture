// Integer design grids. The front elevation faces +Z unless a building wraps a courtyard.
const cream='#e3dfd0', limestone='#c7c3b7', metal='#a6b2b3', glass='#7f9fa7', darkGlass='#526e77',brick='#a46d57', timber='#a48a69', lawn='#849473', ash='#b6b2ab';

function footprint(m,rx,rz,y0,y1,material,contains,cx=0,cz=0){
 for(let x=-rx;x<=rx;x++)for(let z=-rz;z<=rz;z++)if(contains(x,z))m.box(cx+x,y0,cz+z,cx+x,y1,cz+z,material);
}
function oval(m,x,z,rx,rz,y0,y1,color,inside=0){
 footprint(m,rx,rz,y0,y1,color,(a,b)=>{const q=(a/rx)**2+(b/rz)**2;return q<=1&&q>=inside**2;},x,z);
}
function windows(m,x0,z0,x1,z1,y0,top,dx,dy,wall,pane){
 m.box(x0,y0,z0,x1,top,z1,wall);
 for(let y=y0+1;y<top;y+=dy){
  for(let x=x0+1;x<x1;x+=dx)for(const z of [z0,z1])m.box(x,y,z,Math.min(x1-1,x+dx-2),Math.min(top-1,y+dy-2),z,pane);
  for(let z=z0+1;z<z1;z+=dx)for(const x of [x0,x1])m.box(x,y,z,x,Math.min(top-1,y+dy-2),Math.min(z1-1,z+dx-2),pane);
 }
}
function entry(m,x,y,z,width,height,depth=2){
 m.cut(x,y,z-depth+1,x+width-1,y+height-1,z);
 m.box(x,y,z-depth,x+width-1,y+height-1,z-depth,darkGlass);
}
export function place1(m){
 m.base(19,15);windows(m,-14,-10,14,10,3,43,5,5,metal,darkGlass);
 for(let y=9;y<44;y+=5)m.box(-14,y,10,14,y,12,cream);
 // Porous white shell returns around both corners. Recessed discs tilt left/right in alternating rows.
 for(let row=0;row<7;row++)for(let col=0;col<6;col++){
  const cy=11+row*5,cx=-13+col*5;
  for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
   const radius=dx*dx+dy*dy,depth=13+Math.sign(dx)*(row%2?1:-1);
   if(radius>=3&&radius<=8){m.box(cx+dx,cy+dy,-depth,cx+dx,cy+dy,-10,cream);if(col<1||col>4)m.box(cx+dx,cy+dy,10,cx+dx,cy+dy,depth,cream);}
   if(Math.abs(col-2)<3&&radius>=3&&radius<=8)for(const side of [-1,1])m.box(side>0?14:-17,cy+dy,-10+col*4+dx,side>0?17:-14,cy+dy,-10+col*4+dx,cream);
  }
 }
 for(const x of [-15,-10,10,15])m.box(x,3,10,x+1,9,12,cream);
 entry(m,-4,3,10,7,5);
}
export function handsome(m){
 m.base(15,14);m.box(-11,3,-9,11,38,8,glass);m.box(-12,3,-10,-11,40,8,cream);
 for(let floor=0;floor<4;floor++){
  const y=8+floor*8,reach=13-Math.floor(floor/2);
  for(let x=-11;x<=11;x++){
   const z=reach-Math.round(Math.max(x,0)**2/45);
   const base=y+Math.round((x+11)*(floor%2?2:-2)/22);
   m.box(x,base,-10,x,base+5,z,cream);
  }
 }
 entry(m,-4,3,8,8,4);m.box(10,3,6,11,7,11,limestone);
}
export function film(m){
 m.base(16,13);m.box(-12,3,-9,12,47,8,glass);m.box(-12,3,-9,12,7,7,'#a9534b');
 for(let i=0;i<4;i++)for(let x=-13;x<=13;x++){
  const z=11-Math.round(Math.max(0,Math.abs(x)-8)**2/9);
  const wave=Math.round((x+13)*(i%2===0?6:-3)/26);
  const y=6+i*10+wave;
  m.box(x,y,-10,x,Math.min(48,y+7),z,cream);
 }
 m.box(-12,48,-9,12,48,7,limestone);m.cut(-9,48,-6,8,48,5);
 entry(m,-8,3,7,11,4);m.box(-13,3,7,-12,11,9,'#9c514b');
}
export function wonnam(m){
 m.base(24,21);m.box(-20,3,-17,18,4,17,limestone);
 m.box(-17,5,-16,12,16,4,cream);
 for(let x=-14;x<=13;x++){
  const z=7-Math.round(4*Math.cos((x+4)/10));
  m.box(x,5,-3,x,17,z,glass);m.box(x,17,-3,x,18,z+1,cream);
  if(x%4===0)m.box(x,5,z,x,16,z,metal);
 }
 m.box(11,5,-17,18,26,4,cream);entry(m,13,5,4,3,13);
 // Traditional pavilion and the glazed hall share a stone court.
 m.box(-18,5,8,-4,5,17,timber);
 for(let x=-18;x<=-4;x+=4)for(const z of [8,16])m.box(x,6,z,x,10,z,timber);
 for(let z=6;z<=19;z++){const h=11+Math.round((6-Math.abs(12-z))*.55);m.box(-20,h-1,z,-2,h,z,'#657078');}
 for(let x=-20;x<=-2;x++)m.box(x,13,11,x,14,13,'#657078');
 for(let k=0;k<3;k++)m.box(-1,3,17-k,8,3+k,17-k,limestone);
}
export function jabeolle(m){
 m.base(42,18);const center=x=>Math.round(5*Math.sin(x/24));
 for(let x=-36;x<=36;x++){
  const taper=Math.sqrt(Math.max(0,1-(x/37)**6)),cz=center(x);
  for(let z=-9;z<=9;z++)for(let y=6;y<=22;y++){
   const section=(z/9)**2+((y-14)/8)**2;
   if(section>taper**2)continue;
   const hole=[-24,-4,18,31].some(c=>((x-c)/6)**2+((y-15)/3)**2<1);
   m.put(x,y,cz+z,hole&&Math.abs(z)>4?(x%5===0?metal:glass):x%10===0?ash:'#d7d5c5');
  }
 }
 for(const x of [-28,-12,5,23])for(const side of [-1,1])for(let y=3;y<=10;y++){
  const z=center(x)+side*Math.round((y-3)/2);
  m.box(x-1,y,z-1,x+1,y,z+1,cream);
 }
 m.box(31,7,1,40,8,7,ash);m.box(37,3,2,39,6,6,limestone);
}
export function communication(m){
 m.base(31,29);
 for(let i=0;i<4;i++){
  const size=21+i,y=3+i*5;
  windows(m,-size,-size,size,size,y,y+4,3,5,i===0?metal:timber,darkGlass);
  m.cut(-9,y,-9,9,y+4,9);m.box(-size-1,y+4,-size-1,size+1,y+4,size+1,cream);m.cut(-9,y+4,-9,9,y+4,9);
 }
 m.box(-23,23,-23,23,23,23,lawn);m.cut(-10,23,-10,10,23,10);
 m.box(-13,24,-13,13,24,13,metal);m.cut(-9,24,-9,9,24,9);
 entry(m,-6,3,21,12,3);m.box(-5,3,22,5,3,28,limestone,'site');
}
export function ahn(m){
 m.base(26,23);m.box(-23,3,-20,23,5,16,ash);
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){
  const x=-22+i*11,z=-17+j*11,h=15+(i===3&&j===2?4:0)+(i+j)%2;
  const c=i===3&&j===2?glass:(i+j)%2?'#bccdc2':'#d0dace';
  m.box(x,5,z,x+9,h,z+9,c);m.box(x,h+1,z,x+9,h+1,z+9,metal);
  for(let v=x+1;v<x+9;v+=3)m.box(v,6,z+9,v,h,z+9,i===3&&j===2?deepColor:'#c6d6cd');
 }
 for(let k=0;k<5;k++)m.box(-25,3,-16+k*6,-23,Math.max(3,7-k),-11+k*6,limestone);
 m.box(19,3,-16,23,3,17,'#859e9b','site');entry(m,12,5,14,6,4);
}
const deepColor='#657f88';
export function hilton(m){
 m.base(31,20);
 for(let x=-25;x<=25;x++){
  const z=Math.round(Math.abs(x)*.21);
  for(let y=7;y<=40;y++)m.box(x,y,z-9,x,y,z+1,y===40||x%3===0?'#695f5b':y%2===0?metal:darkGlass);
 }
 m.box(-24,3,-9,24,7,8,'#81766b');entry(m,-8,3,8,15,4);
 m.box(-16,7,7,14,8,16,'#b7b1a7');for(const x of [-14,12])m.box(x,3,14,x+1,6,15,ash);
 m.box(-8,8,1,8,9,9,glass);
}
export function graphic(m){
 m.base(15,15);
 for(let i=0;i<4;i++){
  const x0=-12+i,rx=23-i*2,rz=11-i,lo=3+i*6;
  for(let x=0;x<=rx;x++)for(let z=-rz;z<=rz;z++){
   if(x>rx-5&&Math.abs(z)>rz-5&&(x-rx+5)**2+(Math.abs(z)-rz+5)**2>25)continue;
   m.box(x+x0,lo,z,x+x0,lo+5,z,x%4===0?'#d7d6ca':'#e5e2d7');
  }
 }
 m.cut(1,3,4,12,8,12);m.box(1,3,3,10,8,3,timber);m.box(1,3,4,1,8,10,timber);
}
export function hands(m){
 m.base(20,14);m.box(-15,3,-9,15,25,6,glass);
 for(let y=3;y<=27;y++)for(let x=-17;x<=17;x++){
  const row=Math.floor((y-6)/5),cy=8+5*row,u=((x+16+(row%2)*2)%7+7)%7-3;
  const z=10+Math.round(1.5*Math.sin(x/6+(y-3)/5));
  const hole=x>-11&&row>=0&&(u/3.3)**2+((y-cy)/2)**2<1;
  if(!hole && !(y<7&&(x<-6||x>6)))m.box(x,y,7,x,y,z,cream);
  if(y%5===0)m.box(x,y,5,x,y,9,limestone);
  if(Math.abs(x)>=16)m.box(x,y,-9,x,y,7,cream);
 }
 m.box(-17,27,-9,17,27,8,cream);
}
export function mirae(m){
 m.base(22,16);windows(m,-18,-8,18,9,3,19,5,5,brick,darkGlass);
 for(const [x,r,h] of [[-14,2,18],[-7,2,19],[1,3,23],[8,2,18],[16,2,19]]){
  oval(m,x,10,r,r,5,h,brick);
  if(h===23)entry(m,x-1,5,13,2,6,1);
 }
 m.box(-3,3,9,5,7,12,limestone);entry(m,-2,3,12,6,4);
 m.box(-16,3,-14,9,3,-9,lawn,'site');m.tree(-10,4,-12,4);
}
export function oil(m){
 m.base(38,33);oval(m,-1,13,17,11,3,3,'#d4c9b5');
 for(let x=-38;x<=38;x++)for(let z=-33;z<=4;z++){
  const edge=Math.max((-z-14)/3,(Math.abs(x)-26)/3);
  const h=Math.round(Math.max(0,edge+Math.sin(x/9)*1.4));
  if(h)m.box(x,3,z,x,2+h,z,lawn,'site');
 }
 // Site model retains six different tank conditions around the open forum.
 const tanks=[[-25,8,7,'#acc4c1'],[-21,-9,8,ash],[-8,-18,7,'#9d765d'],[8,-19,8,'#926f58'],[23,-6,8,'#a77d61'],[24,15,7,'#a68164']];
 for(const [i,[x,z,r,c]] of tanks.entries()){
  oval(m,x,z,r+1,r+1,3,4,ash);
  if(i===1){oval(m,x,z,r,r,5,8,c,.78);m.cut(x-4,5,z+2,x+4,8,z+r);continue;}
  oval(m,x,z,r,r,5,i===5?12:10,c,i===2?0:.77);
  if(i===5)oval(m,x,z,r,r,13,13,timber,.42);
  else if(i!==2){oval(m,x,z,r,r,11,11,i===0?glass:c);if(i===0)for(let dx=-r;dx<=r;dx++)m.put(x+dx,11,z,metal);}
  if(i===2){for(let dz=-r;dz<=r;dz++)m.box(x-r-1,4,z+dz,x-r,8,z+dz,lawn);}
 }
 for(const x of [-33,-20,-2,18,33])m.tree(x,3+Math.round(Math.max(0,5+Math.sin(x/9)*1.4)),-29,3);
}

export function coex(m){
 m.base(37,30);windows(m,-33,-22,32,15,3,14,7,5,metal,glass);
 for(let wing=0;wing<3;wing++){
  const x=-32+wing*22;m.box(x,15,-21,x+19,16,12,limestone);
  for(let z=-18;z<=8;z+=5)m.box(x+1,17,z,x+18,17,z,metal);
 }
 for(let x=-16;x<=16;x++){
  const z=14+Math.round(9*Math.sqrt(1-(x/17)**2));
  m.box(x,3,12,x,16,z,x%4===0?metal:glass);
  if(Math.abs(x)>4)m.box(x,17,12,x,17,z+1,cream);
  if(Math.abs(x)<5)m.box(x,5,z,x,14,z,deepColor);
 }
 m.box(-13,6,20,13,6,25,metal);for(const x of [-12,-3,3,12])m.box(x,3,24,x,5,24,metal);
}
export function banyan(m){
 m.base(36,29);m.box(-32,3,-22,1,6,2,ash);
 windows(m,-24,-17,-14,-6,7,47,3,3,metal,darkGlass);
 for(const x of [-24,-14])for(const z of [-17,-6])m.box(x,7,z,x,49,z,cream);
 m.box(-23,48,-16,-16,49,-8,metal);m.box(-22,50,-15,-18,52,-11,ash);
 windows(m,1,-19,28,-11,3,13,5,4,limestone,glass);
 oval(m,7,12,21,11,3,4,cream);oval(m,7,12,19,9,5,5,'#80babc');
 for(const x of [-14,-5,4,13,22]){for(const z of [0,3])m.box(x,3,z,x,6,z,limestone);m.box(x-1,7,0,x+2,7,3,cream);}
 for(const x of [-29,-17,28])m.tree(x,3,17,5);
}
export function nowon(m){
 m.base(23,19);
 for(const [cx,cz,rx,rz,top] of [[-11,-3,10,10,21],[10,-3,10,10,21],[0,0,14,13,38]]){
  for(let x=-rx;x<=rx;x++){
   const front=cz+Math.round(rz*Math.sqrt(1-(x/(rx+.5))**2));
   for(let y=3;y<=top;y++){
    const c=y%4===1&&x%3!==0?darkGlass:brick;
    m.box(cx+x,y,cz-rz,cx+x,y,front,c);
    if(cx===0&&Math.abs(x)<=1)m.put(x,y,front,deepColor);
   }
   m.box(cx+x,top+1,cz-rz,cx+x,top+1,front,limestone);
  }
 }
 m.cut(-8,3,6,8,7,14);m.box(-8,3,5,8,7,5,darkGlass);
 for(const x of [-6,0,6])oval(m,x,11,1,1,3,7,brick);
 m.cut(-2,31,8,2,35,14);m.box(-2,31,7,2,35,7,darkGlass);
}
export function storage(m){
 m.base(24,23);
 for(let z=-21;z<=19;z++){const y=3+Math.round((19-z)/11);m.box(-23,3,z,23,y,z,lawn,'site');}
 m.box(-15,4,-12,15,9,12,glass);m.box(-10,5,12,1,9,14,timber);
 for(const [cx,cz,rx,rz,top] of [[-7,0,9,13,35],[7,-1,8,14,36]]){
  for(let y=10;y<=top;y++)for(let x=-rx;x<=rx;x++){
   const shift=Math.round((top-y)*.065),z=cz+rz-(Math.abs(x)===rx?1:0);
   m.box(cx+x+shift,y,cz-rz,cx+x+shift,y,z,(x+rx)%4===0?'#d0d5cd':'#e0e2d7');
  }
 }
 m.box(-13,36,-12,13,37,11,glass);m.box(-16,38,-13,16,40,13,cream);
 // The daylit drum links the storage floors. Its galleries face a common circular void.
 for(let x=-6;x<=6;x++)for(let z=-6;z<=6;z++)if(x*x+z*z<=35)m.cut(x,8,z,x,40,z);
 for(const y of [11,17,23,29,35])oval(m,0,0,7,7,y,y,timber,.72);
 for(const x of [-10,9])for(const z of [-8,7])m.box(x,5,z,x+3,10,z+3,limestone);
 for(const x of [-20,21])m.tree(x,5,9,5);
}
export function supreme(m){
 m.base(38,29);
 windows(m,-16,-19,16,-7,3,41,3,3,cream,deepColor);
 for(const x of [-15,2])windows(m,x,-18,x+13,-8,42,46,3,4,limestone,darkGlass);
 windows(m,-30,-11,30,0,3,14,4,4,cream,darkGlass);
 for(const x of [-31,22])windows(m,x,-9,x+9,17,3,13,4,4,limestone,deepColor);
 entry(m,-5,4,0,10,7,3);m.box(-7,10,-1,7,11,4,cream);
 for(const x of [-6,5])m.box(x,4,3,x+1,9,4,limestone);
 m.box(-9,3,0,9,3,7,ash);oval(m,0,15,13,6,3,3,lawn);
}
export function kbs(m){
 m.base(29,21);windows(m,-24,-14,23,8,4,19,6,5,limestone,glass);
 m.box(-22,4,8,21,19,9,darkGlass);
 for(let x=-23;x<=23;x+=5)m.box(x,4,11,x+1,20,12,cream);
 m.box(-26,21,-16,25,22,14,limestone);
 m.box(-23,3,-13,23,5,13,ash);entry(m,-5,6,9,10,5);
 for(let z=13;z<=19;z++)m.box(-13,3,z,13,3+Math.floor((19-z)/2),z,limestone);
 m.box(-21,4,-19,16,11,-14,ash);m.box(-5,23,-8,5,23,-3,metal);
}
export function assemblyLibrary(m){
 m.base(27,25);
 windows(m,-21,-16,21,12,4,21,4,4,limestone,glass);
 m.cut(-6,4,-7,7,21,2);m.box(-23,22,-18,23,23,14,cream);m.cut(-6,22,-7,7,23,2);
 m.box(-17,6,12,17,21,12,darkGlass);
 for(let x=-16;x<=16;x+=3)m.box(x,6,13,x,22,14,cream);
 m.box(-21,3,-16,21,5,14,limestone);
 for(let z=15;z<=22;z++)m.box(-15,3,z,15,Math.max(3,6-Math.floor((z-15)/2)),z,ash);
 entry(m,-3,6,12,6,5);
}
export function sevit(m){
 m.base(39,29);m.box(-39,2,-29,39,2,29,'#87a7a8','site');
 for(const [cx,cz,rx,rz,h,style] of [[-16,5,13,10,17,0],[15,-11,12,9,14,1],[18,15,8,6,10,2]]){
  oval(m,cx,cz,rx+2,rz+2,3,4,ash);
  for(let y=5;y<=h;y++){
   const factor=style===0?.83+.19*Math.sin((y-5)*Math.PI/(h-4)):1-.15*((y-9)/(h-4))**2;
   const a=Math.max(2,Math.round(rx*factor)),b=Math.max(2,Math.round(rz*factor));
   for(let x=-a;x<=a;x++){const extent=Math.floor(b*Math.sqrt(1-(x/a)**2));m.box(cx+x,y,cz-extent,cx+x,y,cz+extent,y===h||y%4===0?metal:glass);
    if((x+(style===0?Math.floor(y/3):0))%5===0)for(const s of [-1,1])m.put(cx+x,y,cz+s*extent,cream);}
  }
 }
 for(const [x1,z1,x2,z2] of [[-16,5,15,-11],[15,-11,18,15],[-16,5,-21,28],[18,15,34,28]]){
  const len=Math.max(Math.abs(x2-x1),Math.abs(z2-z1));for(let i=0;i<=len;i++){
   const x=Math.round(x1+(x2-x1)*i/len),z=Math.round(z1+(z2-z1)*i/len);m.box(x-1,4,z-1,x+1,4,z+1,timber);
  }
 }
}
export function piknic(m){
 m.base(26,22);windows(m,-17,-10,12,7,3,17,6,5,brick,glass);
 m.box(-18,18,-10,13,18,8,timber);m.box(-14,19,-8,-8,22,-3,cream);
 entry(m,-3,3,7,6,4);m.box(-4,3,8,4,3,12,ash);
 windows(m,11,3,18,13,3,6,3,3,metal,glass);
 for(let z=2;z<=14;z++){const h=7+Math.round((6-Math.abs(z-8))/3);m.box(10,h-1,z,19,h,z,metal);}
 m.tree(-16,3,12,6);
 windows(m,14,-18,23,-5,3,21,5,5,'#aa776a',deepColor);
 m.box(13,22,-19,24,22,-4,'#b58072');
 for(const y of [7,12,17])m.box(13,y,-5,23,y,-2,'#b78a78');
 for(let k=0;k<12;k++)m.box(23,3+k,-5-k,25,4+k,-4-k,'#b69180');
}
export function station(m){
 m.base(40,26);windows(m,-34,-19,33,8,4,14,5,4,metal,glass);
 for(let x=-33;x<=4;x++)for(let y=5;y<=24;y++)m.box(x,y,-3,x,y,13,x%5===0||y%5===0?metal:glass);
 for(let z=-5;z<=17;z++){const h=26-Math.round((17-z)/9);m.box(-36,h,z,7,h+1,z,ash);}
 m.box(-28,12,13,2,12,17,cream);for(let x=-27;x<=2;x+=7)m.box(x,6,16,x,11,16,metal);
 m.box(-35,3,-18,34,5,16,ash);for(let z=16;z<=23;z++)m.box(-30,3,z,9,Math.max(3,6-Math.floor((z-16)/2)),z,limestone);
 for(let x=9;x<=31;x++){const z=9+Math.round(3*Math.sin((x-9)/21*Math.PI));m.box(x,6,7,x,17,z,glass);}
}
export function wooyoungmi(m){
 m.base(19,15);
 for(let x=-15;x<=15;x++)for(let z=-11;z<=11;z++){
  const d=(Math.max(0,Math.abs(x)-10)/5)**2+(Math.max(0,Math.abs(z)-6)/5)**2;
  if(d>1)continue;
  for(let y=3;y<=28;y++){const lower=y<7||x>5&&y<16;const grid=(x+z)%3===0||y%3===0;m.put(x,y,z,lower?ash:grid?'#bec9c6':'#9daead');}
 }
 entry(m,7,3,10,6,5,3);m.box(-10,29,-7,10,29,7,lawn);
 for(let x=-17;x<=6;x++)m.box(x,3,12,x,3+Math.floor((6-x)/7),14,limestone,'site');
}
export function mosque(m){
 m.base(25,22);m.box(-18,3,-15,18,6,10,cream);
 windows(m,-17,-14,17,9,7,18,4,5,cream,darkGlass);m.box(-17,19,-14,17,19,9,cream);
 for(let y=20;y<=24;y++){const r=Math.max(2,Math.round(Math.sqrt(36-(y-19)**2)));oval(m,0,-3,r,r,y,y,'#a1aba3');}
 for(const x of [-17,17]){
  oval(m,x,8,2,2,6,31,cream);oval(m,x,8,3,3,26,27,limestone);
  oval(m,x,8,2,2,32,33,metal);m.box(x,34,8,x,35,8,cream);
 }
 m.box(-9,7,9,9,19,12,limestone);
 for(const x of [-6,0,6]){m.cut(x-1,7,9,x+1,13,12);m.cut(x,14,9,x,15,12);m.box(x-1,7,8,x+1,13,8,darkGlass);}
 for(let z=12;z<=21;z++)m.box(-11,3,z,11,Math.max(3,7-Math.floor((z-12)/2)),z,limestone);
}
export function square(m){
 m.base(28,14);
 windows(m,-24,-8,24,8,3,9,4,4,brick,darkGlass);
 for(let x=-24;x<=24;x++)for(let y=10;y<=41;y++){
  m.box(x,y,-7,x,y,7,x%2===0?brick:y%3===0?'#ac785d':darkGlass);
 }
 for(const side of [-1,1])for(let z=-7;z<=7;z++)for(let y=10;y<=41;y++)m.put(24*side,y,z,z%2===0?brick:y%3===0?'#ac785d':darkGlass);
 m.box(-24,42,-7,24,42,7,brick);m.box(-18,43,-4,4,44,3,ash);entry(m,-8,3,8,12,5);
}
export function bank(m){
 m.base(24,17);windows(m,-19,-9,19,9,4,16,5,5,cream,deepColor);
 for(const x of [-16,16]){
  m.box(x-4,4,5,x+4,16,12,cream);
  for(const a of [-2,1])m.box(x+a,7,12,x+a+1,12,12,darkGlass);
  for(let y=17;y<=22;y++){const r=Math.max(1,5-(y-17));oval(m,x,8,r,r,y,y,'#78847a');}
  m.put(x,23,8,metal);
 }
 m.box(-20,17,-10,20,17,9,limestone);m.box(-15,18,-8,15,18,5,'#85908a');
 for(const x of [-15,15])for(let i=0;i<4;i++)m.box(x-4+i,18+i,9,x+4-i,18+i,10,cream);
 m.box(-3,18,5,3,21,9,cream);m.box(-2,19,9,2,20,9,darkGlass);m.put(0,22,8,limestone);
 m.box(-6,4,8,6,13,10,cream);entry(m,-2,4,10,5,7);for(const x of [-5,4])m.box(x,4,12,x+1,12,13,cream);
 m.box(-7,13,8,7,14,14,limestone);for(let k=0;k<3;k++)m.box(-6+k,15+k,10,6-k,15+k,13,cream);
 for(let z=12;z<=16;z++)m.box(-7,3,z,7,Math.max(3,5-Math.floor((z-12)/2)),z,ash);
}
export function myeongdong(m){
 m.base(19,15);
 for(let x=-15;x<=15;x++){
  const f=9+Math.round(3*Math.sqrt(1-(x/16)**2));
  m.box(x,3,-9,x,18,f,'#cdc1aa');
  if((x+15)%4!==0){m.box(x,4,f,x,7,f,glass);m.box(x,10,f,x,15-((x+15)%4===2?0:1),f,darkGlass);}
  m.box(x,8,f,x,8,f+2,metal);m.box(x,18,f,x,19,f+1,cream);
 }
 windows(m,-13,-12,13,-2,19,25,6,6,ash,limestone);entry(m,-3,3,12,7,5);
}

