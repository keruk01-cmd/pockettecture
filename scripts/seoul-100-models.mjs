import {VoxelModel,P} from './seoul-study-models.mjs';

// Each ID has an explicit composition. These are brief-led studies, not surveyed replicas.
const C={...P,brick:'#aa624c',red:'#b7483c',wood:'#9e7853',concrete:'#b4b6ac',white:'#e5e6dc',black:'#4d5554',tile:'#435759',water:'#74a9b3',soil:'#927b61',sand:'#d3c8a9'};
const box=(m,x,y,z,w,h,d,c=C.concrete,part='building')=>m.box(x,y,z,x+w-1,y+h-1,z+d-1,c,part);
function stairs(m,x,y,z,w,count,depth=2,c=C.stone){for(let i=0;i<count;i++)box(m,x,y,z-i*depth,w,i+1,depth,c,'site');}
function hill(m,x,z,rx,rz,height){for(let i=-rx;i<=rx;i++)for(let k=-rz;k<=rz;k++){const q=(i/rx)**2+(k/rz)**2;if(q>1)continue;const top=3+Math.round((1-Math.sqrt(q))*height);box(m,x+i,3,z+k,1,top-2,1,C.soil,'site');m.put(x+i,top,z+k,C.grass,'site');}}
function ellipsoid(m,x,y,z,rx,ry,rz,c=C.silver,shell=false){for(let i=-rx;i<=rx;i++)for(let j=-ry;j<=ry;j++)for(let k=-rz;k<=rz;k++){const q=(i/rx)**2+(j/ry)**2+(k/rz)**2;if(q<=1&&(!shell||q>.72))m.put(x+i,y+j,z+k,c);}}
function cylinder(m,x,y,z,r,h,c=C.stone,inner=0){for(let i=-r;i<=r;i++)for(let k=-r;k<=r;k++){const q=Math.hypot(i,k);if(q<=r&&q>=inner)box(m,x+i,y,z+k,1,h,1,c);}}
function dome(m,x,y,z,r,h,c=C.roof){for(let j=0;j<h;j++){const ring=Math.max(1,Math.round(r*Math.sqrt(1-(j/h)**2)));cylinder(m,x,y+j,z,ring,1,c);}box(m,x,y+h,z,1,2,1,C.trim);}
function roof(m,x,y,z,w,d,rise=5,c=C.tile){for(let j=0;j<rise;j++){const inset=Math.min(j,Math.floor(d/2)-1);box(m,x+inset,y+j,z+inset,Math.max(1,w-inset*2),1,Math.max(1,d-inset*2),c);}box(m,x+rise,y+rise,z+Math.floor(d/2),Math.max(1,w-rise*2),1,1,C.trim);}
function hall(m,x,y,z,w,d,h=7,double=false){box(m,x-1,y,z-1,w+2,2,d+2,C.stone);box(m,x,y+2,z,w,1,d,C.wood);for(let i=1;i<w;i+=4){box(m,x+i,y+3,z,1,h,1,C.red);box(m,x+i,y+3,z+d-1,1,h,1,C.red);}box(m,x+2,y+3,z+2,w-4,h-1,d-4,C.wood);for(let i=3;i<w-3;i+=4)box(m,x+i,y+3,z+d-2,2,h-2,1,C.dark);box(m,x-1,y+h+2,z-1,w+2,1,d+2,C.grass);roof(m,x-3,y+h+3,z-3,w+6,d+6,5);if(double){box(m,x+2,y+h+8,z+2,w-4,4,d-4,C.wood);roof(m,x-1,y+h+12,z-1,w+2,d+2,4);}}
function windows(m,x,y,z,w,h,step=4,c=C.glass){for(let xx=1;xx<w-1;xx+=step)for(let yy=1;yy<h-1;yy+=4)box(m,x+xx,y+yy,z,Math.min(2,w-xx),2,1,c);}
function modern(m,x,y,z,w,h,d,c=C.concrete,glass=C.blue){box(m,x,y,z,w,h,d,c);windows(m,x,y,z+d,w,h,4,glass);for(let yy=3;yy<h;yy+=5)box(m,x,y+yy,z+d+1,w,1,1,C.trim);}
function columns(m,x,y,z,w,h,count,c=C.trim){const gap=(w-2)/(count-1);for(let i=0;i<count;i++)box(m,Math.round(x+i*gap),y,z,2,h,2,c);box(m,x-2,y+h,z-1,w+4,2,4,c);}
function arch(m,x,y,z,w,h,d,c=C.stone){box(m,x,y,z,w,h,d,c);const r=Math.floor(w*.23),cx=x+Math.floor(w/2),spring=y+Math.floor(h*.4);for(let xx=cx-r;xx<=cx+r;xx++){const top=spring+Math.floor(Math.sqrt(Math.max(0,r*r-(xx-cx)**2)));m.cut(xx,y,z,xx,top,z+d-1);}}
function slab(m,x,y,z,w,d,c=C.trim){box(m,x,y,z,w,2,d,c);}
function courtyard(m,x=-12,z=4,w=24,d=16){box(m,x,3,z,w,1,d,C.sand,'site');}
function trees(m,coords){for(const [x,z]of coords)m.tree(x,3,z,4);}
function ribs(m,x,y,z,w,h,d,step=4,c=C.white){for(let i=0;i<w;i+=step)box(m,x+i,y,z,1,h,d,c);}
function stadium(m,rx,rz,roofColor=C.white){
 box(m,-rx+4,3,-rz+4,(rx-4)*2,1,(rz-4)*2,C.grass,'site');
 for(let y=4;y<=13;y++){const shrink=(13-y)*.6;for(let x=-rx;x<=rx;x++)for(let z=-rz;z<=rz;z++){const q=(x/(rx-shrink))**2+(z/(rz-shrink))**2;if(q<1&&q>.68)m.put(x,y,z,y%2?C.concrete:C.trim);}}
 for(let x=-rx-2;x<=rx+2;x++)for(let z=-rz-2;z<=rz+2;z++){const q=(x/(rx+2))**2+(z/(rz+2))**2;if(q<1&&q>.62)box(m,x,14,z,1,2,1,roofColor);}
 for(let x=-rx+2;x<rx;x+=7){box(m,x,3,rz-2,1,11,1,C.white);box(m,x,3,-rz+2,1,11,1,C.white);}
}
function curvedRoof(m,x,y,z,w,d,height,c=C.silver,cut=false){for(let xx=0;xx<w;xx++){const t=(xx-w/2)/(w/2),yy=Math.round(height*Math.sqrt(Math.max(0,1-t*t)));for(let zz=0;zz<d;zz++){if(cut&&xx>w*.55&&zz>d*.45)continue;box(m,x+xx,y+yy,z+zz,1,2,1,zz%5===0?C.trim:c);}}}
function courtCut(m,color=C.brick){m.base(30,23);box(m,-26,3,-19,52,11,38,C.soil,'site');m.cut(-20,3,-13,20,14,22);box(m,-20,3,-13,41,1,34,C.paving,'site');box(m,-23,3,-16,46,11,3,color);box(m,-23,3,-13,3,11,31,color);box(m,21,3,-13,3,11,31,color);stairs(m,-5,4,18,10,9,2,C.trim);}
function house(m,x,y,z,w,d,h=6,c=C.stone){box(m,x,y,z,w,h,d,c);windows(m,x,y,z+d,w,h,4,C.dark);roof(m,x-2,y+h,z-2,w+4,d+4,4,C.roof);}
function sculpture(m,x,y,z){box(m,x,y,z,3,2,3,C.trim,'site');box(m,x+1,y+2,z,2,5,2,C.black,'landscape');box(m,x-1,y+6,z,4,2,2,C.black,'landscape');}

// Compositions are kept separate so a reference mesh can replace any asset without changing its ID.
const recipes={
 1:m=>{m.base(30,23);box(m,-27,3,-20,55,1,41,C.water,'site');box(m,-20,4,-12,40,2,25,C.stone,'site');for(let x=-17;x<=17;x+=6)for(let z=-9;z<=9;z+=6)box(m,x,6,z,2,8,2,C.trim);hall(m,-20,14,-12,40,24,6,true);box(m,20,4,7,10,2,5,C.stone,'site');},
 2:m=>{m.base(48,22);courtyard(m,-43,4,87,17);hall(m,-42,4,-12,84,15,7);for(let x=-40;x<=40;x+=4)box(m,x,6,4,1,7,1,C.red);stairs(m,-5,3,18,10,5);},
 3:m=>{m.base(31,27);courtyard(m,-26,1,53,25);box(m,-19,3,-18,38,3,25,C.stone);hall(m,-15,6,-14,30,19,8,true);stairs(m,-5,3,13,10,6);for(let z=15;z<=24;z+=4)for(const x of [-9,9])box(m,x,4,z,1,2,1,C.trim,'site');},
 4:m=>{m.base(34,24);modern(m,-28,7,-17,56,18,24,C.stone,C.dark);columns(m,-24,7,8,48,15,9,C.trim);slab(m,-30,24,-19,60,31);stairs(m,-25,3,20,50,5);for(const x of [-27,25])box(m,x,9,9,3,12,1,C.gold);},
 8:m=>{courtCut(m);box(m,-15,4,-11,12,9,11,C.brick);box(m,4,4,-11,13,9,10,C.brick);box(m,-1,4,-5,2,14,2,C.white);box(m,-4,13,-5,8,2,2,C.white);},
 9:m=>{m.base(43,25);modern(m,-38,4,-17,31,20,27,C.stone);modern(m,9,4,-17,29,20,27,C.stone);slab(m,-40,24,-19,80,32,C.trim);slab(m,-7,20,-12,16,15,C.stone);courtyard(m,-30,12,60,10);box(m,-10,3,14,20,1,7,C.water,'site');},
 10:m=>{m.base(35,22);modern(m,-29,3,-8,58,10,16,C.brick,C.dark);box(m,-8,3,-11,16,16,22,C.stone);arch(m,-5,3,11,10,10,2,C.trim);dome(m,0,19,0,9,9,C.roof);for(const x of [-25,23]){box(m,x,3,-9,4,14,18,C.stone);roof(m,x-1,17,-10,6,20,3,C.roof);}stairs(m,-9,3,16,18,3);},
 11:m=>{m.base(37,28);modern(m,-25,4,-20,50,17,16,C.stone,C.dark);for(const x of [-29,23]){box(m,x,4,-4,6,12,25,C.stone);columns(m,x,4,23,6,10,2);}columns(m,-23,4,-3,46,13,10);courtyard(m,-22,0,44,23);box(m,-2,4,12,4,5,4,C.gold,'landscape');},
 12:m=>{m.base(29,23);hill(m,-7,-4,22,18,5);modern(m,-22,7,-15,25,14,20,C.trim);modern(m,3,6,-10,19,10,22,C.stone);slab(m,-23,21,-16,28,22,C.white);stairs(m,-6,3,20,13,7);},
 13:m=>{m.base(30,23);box(m,-25,3,-18,50,2,35,C.stone,'site');for(let x=-21;x<23;x+=7)for(let z=-14;z<17;z+=7)box(m,x,5,z,2,9,2,C.trim);box(m,-25,14,-18,50,2,14,C.grass,'site');box(m,-25,5,-18,50,9,2,C.brick);box(m,-25,5,-16,2,9,32,C.brick);},
 14:m=>{m.base(32,22);modern(m,-26,3,-16,52,19,27,C.concrete);ribs(m,-27,6,12,54,16,2,4,C.trim);slab(m,-28,22,-18,56,32,C.white);box(m,-8,3,12,16,3,4,C.gold);},
 15:m=>{m.base(30,23);modern(m,-24,3,-15,25,12,23,C.white);cylinder(m,13,3,-5,11,15,C.blue);cylinder(m,13,18,-5,12,2,C.trim);for(const x of [-16,0,16])cylinder(m,x,3,15,5,2,C.water);},
 16:m=>{m.base(28,21);modern(m,-22,3,-15,22,23,24,C.brick);modern(m,0,3,-9,22,15,21,C.blue,C.light);box(m,-20,26,-12,17,5,18,C.black);slab(m,-4,9,12,28,6);},
 17:m=>{m.base(36,28);for(let x=-31;x<=31;x++){if(Math.abs(x)<5)continue;const h=5+Math.floor((Math.abs(x)-5)*.45);box(m,x,3,-22,1,h,42,C.concrete);box(m,x,h+3,-22,1,1,42,C.grass,'site');}for(const x of [-5,5])box(m,x,3,-21,1,9,42,C.glass);stairs(m,-4,3,-7,9,12,1);box(m,-4,3,5,9,1,17,C.paving,'site');},
 18:m=>{m.base(35,27);modern(m,-5,3,-7,10,15,15,C.brick,C.dark);for(const x of [-27,9]){modern(m,x,3,-19,18,9,11,C.brick,C.dark);roof(m,x-1,12,-20,20,13,3);}modern(m,-30,3,5,25,9,10,C.brick,C.dark);modern(m,5,3,5,25,9,10,C.brick,C.dark);box(m,-32,3,22,64,5,2,C.brick);box(m,-32,3,19,5,17,5,C.brick);},
 19:m=>{m.base(20,17);arch(m,-9,4,-4,18,20,8,C.stone);slab(m,-11,24,-6,22,12,C.trim);box(m,-8,26,-3,16,4,6,C.stone);for(const x of [-11,9])box(m,x,4,-5,2,20,10,C.trim);stairs(m,-12,3,11,24,3);},
 20:m=>{m.base(30,22);modern(m,-22,3,-14,34,9,25,C.black);modern(m,-15,12,-17,37,9,24,C.concrete);modern(m,-24,21,-11,36,8,20,C.white);box(m,-8,3,12,16,4,3,C.dark);stairs(m,-11,3,19,22,3);},
 21:m=>{m.base(25,24);cylinder(m,0,3,0,18,17,C.concrete,15);cylinder(m,0,20,0,18,2,C.trim);for(let a=0;a<24;a++){const t=a*Math.PI/12;box(m,Math.round(Math.cos(t)*18),3,Math.round(Math.sin(t)*18),1,18,1,C.stone);}m.cut(-4,3,13,4,10,21);slab(m,-6,10,13,12,9,C.black);},
 22:m=>{m.base(38,29);stadium(m,31,22);for(const x of [-30,30])for(const z of [-19,19])box(m,x,3,z,1,25,1,C.white);},
 23:m=>{m.base(27,22);modern(m,-21,3,-15,42,24,26,C.white);box(m,-15,3,10,30,5,5,C.dark);for(let y=10;y<=23;y+=6)slab(m,-23,y,8,46,6,C.trim);stairs(m,-12,3,19,24,3);},
 25:m=>{m.base(30,23);modern(m,-23,3,-14,29,13,24,C.white);modern(m,5,3,-10,18,19,18,C.red);slab(m,-25,16,-16,34,28,C.gold);cylinder(m,-15,17,-3,6,3,C.blue);courtyard(m,-20,13,40,7);},
 26:m=>{m.base(31,23);modern(m,-25,4,-15,50,17,25,C.stone,C.dark);columns(m,-20,5,11,40,14,8,C.trim);roof(m,-25,22,-15,50,28,5,C.stone);stairs(m,-22,3,20,44,4);},
 27:m=>{m.base(29,23);hill(m,-12,-10,16,11,4);modern(m,-21,5,-15,38,15,26,C.white);for(let i=0;i<4;i++)box(m,17+i,5,4-i*4,1,15-i*2,4,C.glass);slab(m,-22,20,-16,42,29,C.concrete);box(m,-25,3,18,50,1,4,C.water,'site');},
 29:m=>{m.base(30,24);modern(m,-24,3,-17,48,13,29,C.brick);hall(m,-20,16,-13,40,20,5);courtyard(m,-19,14,38,7);},
 30:m=>{courtCut(m,C.concrete);box(m,-17,14,-15,34,2,10,C.grass,'site');box(m,-9,16,-12,18,2,7,C.stone,'site');hall(m,-6,18,-11,12,6,3);},
 31:m=>{m.base(28,22);for(let i=0;i<3;i++){house(m,-22+i*14,3,-11,13,21,7,C.wood);}trees(m,[[-25,15],[22,15],[-23,-17],[20,-17]]);},
 32:m=>{m.base(37,23);box(m,-29,3,-9,58,12,18,C.stone);for(const x of [-18,0,18]){const r=4;for(let dx=-r;dx<=r;dx++)m.cut(x+dx,3,-10,x+dx,8+Math.floor(Math.sqrt(r*r-dx*dx)),10);}hall(m,-28,15,-9,56,18,5,true);stairs(m,-29,3,17,58,4);},
 33:m=>{m.base(29,23);modern(m,-23,3,-14,46,8,25,C.black);for(let x=-25;x<25;x++)slab(m,x,11+Math.floor((x+25)/12),-16,1,29,C.concrete);courtyard(m,-18,13,36,8);trees(m,[[-25,17],[25,17]]);},
 34:m=>{m.base(27,22);house(m,-20,3,-12,24,23,8,C.trim);modern(m,4,3,-8,16,9,19,C.wood);roof(m,2,12,-10,20,23,4,C.grass);trees(m,[[-24,15],[23,-15],[23,14]]);},
 35:m=>{m.base(34,22);arch(m,-15,3,-9,30,12,18,C.stone);hall(m,-16,15,-9,32,18,6,true);for(const x of [-31,15])box(m,x,3,-6,16,8,12,C.stone);stairs(m,-10,3,17,20,3);},
 36:m=>{m.base(35,27);for(const [x,h]of [[-23,61],[2,48]]){modern(m,x,3,-17,16,h,18,C.blue);for(const xx of [x,x+15])for(const z of [-17,0])box(m,xx,3,z,2,h,2,C.red);for(let y=5;y<h;y+=11)box(m,x,y,1,17,2,2,C.red);for(let y=4;y<h;y++)m.put(x+Math.round((y%22)/22*15),y,2,C.red);}modern(m,20,3,-15,9,27,18,C.silver);box(m,-25,3,5,54,12,17,C.white);for(let x=-25;x<29;x+=8)curvedRoof(m,x,15,5,8,17,3,C.trim);},
 37:m=>{m.base(17,17);modern(m,-7,3,-8,14,29,16,C.black,C.dark);for(let y=5;y<30;y+=3)for(let x=-6;x<=6;x+=3)box(m,x,y,9,1,1,1,C.gold);box(m,-5,3,9,10,4,3,C.white);},
 38:m=>{m.base(25,22);house(m,-18,3,-12,22,17,8,C.stone);modern(m,4,3,-9,15,7,14,C.white);courtyard(m,-17,8,34,12);for(const [x,z]of [[-10,13],[2,16],[13,10]])sculpture(m,x,4,z);trees(m,[[-21,17],[20,-15]]);},
 39:m=>{m.base(24,22);hall(m,-17,3,-13,31,12,5);hall(m,-17,3,-1,11,14,5);courtyard(m,-4,1,21,15);box(m,-21,3,18,42,4,1,C.stone);trees(m,[[19,-15]]);},
 40:m=>{m.base(28,24);hall(m,-19,5,-13,38,22,7);stairs(m,-6,3,17,12,4);courtyard(m,-24,12,48,9);trees(m,[[-24,-16],[24,-16]]);},
 41:m=>{m.base(28,22);modern(m,-22,3,-14,44,10,22,C.stone);box(m,-18,13,-10,36,2,15,C.black);box(m,-10,3,9,20,6,3,C.dark);courtyard(m,-20,12,40,8);trees(m,[[-24,16],[24,16]]);},
 42:m=>{m.base(29,28);hall(m,-18,6,-16,36,21,8);stairs(m,-8,3,16,16,5);box(m,-3,3,15,6,1,12,C.trim,'site');for(const x of [-19,19])for(const z of [12,20])box(m,x,3,z,2,4,2,C.stone,'landscape');},
 43:m=>{m.base(22,20);house(m,-14,3,-10,24,17,6,C.trim);box(m,-18,3,14,36,3,1,C.brick);box(m,-18,3,-14,1,3,28,C.brick);courtyard(m,-10,9,22,5);trees(m,[[17,-12],[15,11]]);},
 44:m=>{m.base(28,23);hill(m,-9,-4,18,17,12);for(let y=10;y<45;y++){const x=-9+Math.round((y-10)*.28);box(m,x,y,-4,7,1,8,y%5===0?C.white:C.glass);}box(m,-1,45,-8,17,9,16,C.blue);slab(m,-3,54,-10,21,20,C.white);for(let i=0;i<15;i++)box(m,6+i,8+i,9,1,2,5,C.trim);},
 45:m=>{m.base(28,25);ellipsoid(m,0,18,0,20,16,18,C.silver);m.cut(-6,3,9,6,11,21);for(let y=8;y<31;y+=6)for(let x=-14;x<=14;x++)m.put(x,y,Math.round(18*Math.sqrt(Math.max(0,1-(x/20)**2-((y-18)/16)**2))),C.light);slab(m,-9,10,14,18,9,C.dark);},
 46:m=>{m.base(27,23);for(let x=-21;x<=21;x++){const top=22+Math.round((x+21)*.14);box(m,x,3,-15,1,top,28,C.white);}m.cut(-14,3,7,10,8,15);box(m,-12,10,14,25,2,1,C.dark);box(m,12,7,-9,10,11,17,C.concrete);},
 47:m=>{m.base(42,22);for(let x=-36;x<36;x+=12){box(m,x,3,-13,10,9,13,C.concrete);m.cut(x+2,3,-1,x+7,9,0);slab(m,x-1,12,-14,12,15,C.grass);}box(m,29,3,9,4,23,4,C.black);slab(m,27,26,7,8,8,C.concrete);courtyard(m,-34,3,60,16);},
 48:m=>{m.base(22,21);house(m,-14,3,-12,28,20,7,C.brick);box(m,-16,3,13,32,3,1,C.stone);box(m,-8,3,9,16,1,4,C.grass,'site');trees(m,[[-17,15],[17,15]]);},
 49:m=>{m.base(33,26);hill(m,-10,-2,21,20,9);modern(m,-19,8,-16,34,9,24,C.white);modern(m,9,3,-6,18,11,21,C.glass);slab(m,-21,17,-18,39,28,C.white);stairs(m,15,3,19,10,7);},
 50:m=>{m.base(31,26);hill(m,-6,-8,24,17,12);for(let i=0;i<3;i++)modern(m,-24+i*9,3+i*6,12-i*13,33,8,13,C.concrete);for(let i=0;i<11;i++)box(m,17,3+i,17-i*2,5,1,2,C.trim,'site');},
 51:m=>{m.base(32,22);house(m,-20,4,-11,33,14,7,C.trim);roof(m,-22,11,-13,37,18,4,C.red);box(m,-29,3,8,58,2,4,C.stone,'site');for(const z of [15,18])box(m,-30,3,z,60,1,1,C.black,'site');for(let x=-29;x<=29;x+=3)box(m,x,3,14,1,1,6,C.wood,'site');},
 52:m=>{m.base(33,28);arch(m,-14,3,-10,28,12,18,C.stone);hall(m,-16,15,-11,32,20,6,true);for(let a=0;a<Math.PI;a+=.035){const x=Math.round(27*Math.cos(a)),z=9+Math.round(16*Math.sin(a));box(m,x,3,z,2,7,2,C.stone);if(x%4<2)box(m,x,10,z,2,2,2,C.trim);}},
 53:m=>{m.base(30,25);for(const [x,z,w,d,h]of [[-23,-16,13,14,9],[-7,-18,15,16,12],[12,-14,11,14,8],[-24,4,15,15,7],[10,4,14,15,11]])house(m,x,3,z,w,d,h,C.brick);box(m,-8,3,1,17,1,22,C.paving,'site');modern(m,-8,3,-1,17,7,6,C.glass);},
 54:m=>{m.base(30,24);modern(m,-23,3,-16,46,12,27,C.stone);modern(m,-15,15,-10,29,8,17,C.concrete);hall(m,12,3,9,12,9,4);courtyard(m,-18,13,26,8);},
 55:m=>{m.base(31,25);hill(m,-11,-6,21,17,7);for(let i=0;i<3;i++)modern(m,-24+i*6,3+i*7,-17+i*2,46-i*10,7,29-i*4,C.concrete,C.dark);stairs(m,-5,3,20,10,10);},
 56:m=>{m.base(30,25);hill(m,-17,-13,12,9,9);hall(m,-16,5,-13,34,22,8);stairs(m,-5,3,16,12,4);courtyard(m,-24,11,48,10);trees(m,[[25,-15],[-24,17],[24,17]]);},
 57:m=>{m.base(29,23);box(m,-22,3,-12,44,6,24,C.wood);m.cut(-17,3,8,17,7,12);for(let x=-25;x<=25;x++)slab(m,x,10+Math.floor(Math.abs(x)/8),-15,1,30,C.wood);for(let x=-20;x<=20;x+=8)box(m,x,3,10,1,7,1,C.dark);trees(m,[[-25,17],[25,17]]);},
 58:m=>{m.base(28,24);modern(m,-22,3,-16,44,8,28,C.brick);modern(m,-18,11,-12,39,9,23,C.white);modern(m,-22,20,-9,32,7,19,C.concrete);box(m,-8,3,12,16,5,4,C.dark);},
 59:m=>{m.base(34,25);box(m,-27,3,-18,54,5,36,C.concrete);box(m,-23,8,-14,46,1,28,C.glass);curvedRoof(m,-29,9,-20,58,40,14,C.silver,true);for(let x=-27;x<=27;x+=6)box(m,x,8,-19,1,10,1,C.white);},
 60:m=>{m.base(33,24);modern(m,-27,5,-16,54,15,27,C.stone,C.dark);columns(m,-14,6,12,28,13,6,C.trim);roof(m,-16,21,8,32,10,4,C.trim);slab(m,-29,20,-18,58,32,C.trim);stairs(m,-15,3,21,30,5);},
 61:m=>{m.base(32,29);for(let x=-26;x<=26;x++)for(let z=-23;z<=23;z++){const r=Math.hypot(x/26,z/23);if(r>1)continue;const top=9+Math.round(9*r*r);const rib=Math.abs(Math.sin(Math.atan2(z,x)*8))<.12;box(m,x,top,z,1,1,1,rib?C.white:C.glass);if(r>.94)box(m,x,3,z,1,top-3,1,rib?C.white:C.blue);}m.cut(-7,3,16,7,10,25);cylinder(m,0,3,0,7,2,C.grass);},
 62:m=>{m.base(29,24);hill(m,-16,-12,11,10,10);modern(m,-19,3,-13,36,12,25,C.concrete);modern(m,-14,15,-10,32,9,19,C.white);stairs(m,17,3,15,6,8);},
 63:m=>{m.base(30,24);modern(m,-23,3,-16,46,15,27,C.stone);modern(m,-16,18,-10,32,5,17,C.concrete);courtyard(m,-20,13,40,8);for(const x of [-17,-7,4,15])box(m,x,3,15,5,1,4,C.grass,'landscape');},
 64:m=>{m.base(31,28);cylinder(m,0,3,0,23,17,C.silver);for(let a=0;a<32;a++){const angle=a*Math.PI/16,x=Math.round(23*Math.cos(angle)),z=Math.round(23*Math.sin(angle));box(m,x,3,z,1,18,1,C.white);}cylinder(m,0,20,0,23,2,C.trim);cylinder(m,0,22,0,12,1,C.blue);m.cut(-6,3,17,6,10,25);},
 65:m=>{m.base(37,29);stadium(m,29,22,C.silver);ellipsoid(m,0,16,0,31,12,24,C.silver,true);m.cut(2,17,2,34,32,26);},
 66:m=>{m.base(27,23);for(const [x,z,h]of [[-21,-12,8],[-6,-15,12],[8,-11,9]])house(m,x,3,z,14,23,h,C.white);box(m,-20,3,15,40,1,4,C.gold,'site');trees(m,[[-24,17],[24,-17]]);},
 67:m=>{m.base(29,23);modern(m,-23,3,-17,24,27,23,C.brick);modern(m,1,3,-9,23,15,25,C.stone);slab(m,-24,18,5,49,13,C.concrete);stairs(m,4,3,19,17,4);},
 68:m=>{m.base(36,29);modern(m,-29,3,-22,58,12,13,C.stone);modern(m,-29,3,-9,15,12,32,C.stone);modern(m,12,3,-9,17,10,32,C.white);house(m,-9,3,-4,17,13,7,C.brick);courtyard(m,-11,11,21,12);},
 69:m=>{courtCut(m,C.white);modern(m,-19,14,-16,38,5,9,C.white);box(m,-25,14,-5,5,1,27,C.grass,'site');box(m,21,14,-5,5,1,27,C.grass,'site');},
 70:m=>{m.base(34,25);for(let i=0;i<3;i++){modern(m,-27+i*18,3,-17,16,8,25,C.brick,C.dark);roof(m,-28+i*18,11,-18,18,27,4,C.concrete);}courtyard(m,-26,12,52,10);box(m,-28,3,12,3,22,3,C.brick);},
 71:m=>{courtCut(m,C.concrete);modern(m,-21,14,-16,42,22,15,C.blue);for(let y=16;y<36;y+=5)slab(m,-22,y,-17,44,17,C.white);for(let i=0;i<6;i++)box(m,4,4+i,17-i*2,14,1,2,C.red);},
 72:m=>{m.base(28,23);modern(m,-22,3,-15,26,18,26,C.brick,C.dark);modern(m,4,3,-11,19,13,23,C.black);for(let x=-20;x<4;x+=3)box(m,x,4,12,1,16,1,C.trim);slab(m,-24,21,-17,30,30,C.white);},
 73:m=>{m.base(35,27);box(m,-27,5,-18,54,19,32,C.stone);for(const z of [-19,14])columns(m,-27,5,z,54,18,12,C.trim);for(const x of [-28,27])for(let z=-16;z<15;z+=5)box(m,x,5,z,2,18,2,C.trim);slab(m,-30,24,-21,60,38,C.trim);dome(m,0,26,-3,15,10,C.roof);stairs(m,-18,3,23,36,5);},
 74:m=>{m.base(34,26);modern(m,-27,3,-18,26,10,14,C.brick,C.dark);for(let x=2;x<29;x+=9)for(let z=-17;z<18;z+=10){box(m,x,3,z,8,4,9,C.concrete);m.cut(x+1,4,z+1,x+6,7,z+7);box(m,x+1,3,z+1,6,1,7,C.water,'site');}box(m,-28,3,5,25,1,15,C.grass,'site');},
 75:m=>{m.base(29,23);modern(m,-23,3,-16,46,16,27,C.brick,C.dark);for(let x=-21;x<23;x+=6){box(m,x,5,12,3,5,1,C.blue);box(m,x,12,12,3,4,1,C.dark);}slab(m,-25,19,-18,50,31,C.black);box(m,-8,3,12,16,4,4,C.gold);},
 76:m=>{m.base(40,23);box(m,-38,3,-16,76,1,32,C.water,'site');for(let x=-36;x<=36;x++){const z=Math.round(7*Math.sin(x/20));box(m,x,9,z,1,2,6,C.trim);for(const zz of [z,z+5])box(m,x,11,zz,1,2,1,C.black);}for(const x of [-18,18]){box(m,x,4,-3,2,34,2,C.white);for(let k=-15;k<=15;k++)if(k)for(let j=0;j<=Math.abs(k);j++){const xx=x+Math.sign(k)*j,yy=37-Math.round(25*j/Math.abs(k));m.put(xx,yy,0,C.silver);}}},
 77:m=>{m.base(31,26);hall(m,-25,5,-11,50,19,7);m.cut(-18,7,-12,-11,13,9);m.cut(-4,7,-12,4,13,9);m.cut(11,7,-12,18,13,9);stairs(m,-26,3,18,52,4);box(m,-4,3,17,8,1,9,C.trim,'site');},
 78:m=>{m.base(22,21);modern(m,-12,3,-13,24,30,23,C.white,C.dark);box(m,-9,3,10,18,5,4,C.dark);for(let y=9;y<30;y+=7)box(m,-10,y,11,20,2,1,C.blue);slab(m,-15,33,-15,30,27,C.concrete);},
 79:m=>{m.base(26,23);modern(m,-19,3,-15,38,8,27,C.brick);modern(m,-17,11,-12,33,13,22,C.white);m.cut(-10,3,7,10,7,14);box(m,12,24,-9,5,3,16,C.blue);},
 80:m=>{m.base(28,24);hill(m,-10,-7,21,17,12);modern(m,-17,9,-12,31,11,23,C.stone);slab(m,-19,20,-14,35,27,C.black);stairs(m,14,3,19,7,11);},
 81:m=>{m.base(29,23);modern(m,-22,3,-14,44,13,24,C.brick,C.dark);box(m,-7,3,10,14,13,5,C.stone);columns(m,-7,4,14,14,10,4);roof(m,-24,16,-16,48,28,5,C.roof);roof(m,-9,16,9,18,10,4,C.roof);stairs(m,-9,3,20,18,3);},
 82:m=>{m.base(31,25);hill(m,-17,-9,12,16,8);box(m,-3,3,-5,7,12,9,C.concrete);for(let x=-24;x<24;x++){const y=13+Math.floor((x+24)/12);box(m,x,y,-14,1,11,27,C.silver);box(m,x,y+3,13,1,4,1,C.glass);}stairs(m,-20,3,17,12,7);},
 83:m=>{m.base(25,20);box(m,-14,3,-3,5,26,6,C.white);box(m,9,3,-3,5,26,6,C.white);box(m,-14,25,-3,28,5,6,C.white);for(let y=3;y<28;y++){const x=-9+Math.round((y-3)*.58);box(m,x,y,-3,4,1,6,C.white);}box(m,-19,3,8,38,2,6,C.stone,'site');},
 84:m=>{m.base(30,24);hill(m,-19,-13,10,9,8);modern(m,-22,3,-16,26,23,25,C.brick);modern(m,4,3,-10,20,12,24,C.white);slab(m,2,15,-12,24,28,C.concrete);stairs(m,5,3,19,17,4);},
 85:m=>{m.base(34,29);cylinder(m,0,3,0,23,18,C.stone);for(let y=21;y<=25;y++)cylinder(m,0,y,0,30-(y-21)*2,1,C.tile);for(let y=26;y<=34;y++)cylinder(m,0,y,0,19-Math.floor((y-26)*.55),1,C.tile);cylinder(m,0,35,0,15,2,C.trim);for(let x=-18;x<=18;x+=5)box(m,x,4,21,2,12,1,C.dark);stairs(m,-16,3,26,32,3);},
 86:m=>{m.base(32,25);modern(m,-25,4,-18,50,15,30,C.stone,C.dark);roof(m,-29,19,-22,58,38,6,C.tile);columns(m,-23,4,12,46,13,10,C.red);stairs(m,-22,3,22,44,4);},
 87:m=>{m.base(35,26);modern(m,-28,6,-18,56,21,30,C.stone,C.dark);columns(m,-18,6,13,36,18,8,C.trim);slab(m,-30,27,-20,60,35,C.concrete);stairs(m,-27,3,23,54,6);},
 88:m=>{m.base(29,24);modern(m,-23,5,-15,46,13,26,C.trim,C.dark);columns(m,-12,5,11,24,11,6);roof(m,-25,18,-17,50,30,5,C.tile);stairs(m,-13,3,20,26,4);courtyard(m,-24,17,48,5);},
 89:m=>{m.base(30,29);hill(m,0,-17,14,10,10);hall(m,-15,4,-5,30,13,5);hall(m,-5,4,8,10,11,5);box(m,-2,3,19,4,1,9,C.stone,'site');for(const x of [-18,18])box(m,x,3,7,2,5,2,C.stone,'landscape');},
 90:m=>{m.base(27,24);hall(m,-20,3,-14,39,12,5);hall(m,-20,3,-2,11,16,5);hall(m,9,3,-2,10,16,5);courtyard(m,-7,1,14,16);box(m,-3,4,8,5,1,5,C.gold,'landscape');},
 91:m=>{m.base(27,24);modern(m,-17,3,-13,34,11,22,C.stone,C.dark);roof(m,-19,14,-15,38,26,3,C.black);courtyard(m,-15,12,30,8);sculpture(m,0,4,15);trees(m,[[-23,-16],[23,-16],[-23,17],[23,17]]);},
 92:m=>{m.base(39,25);for(let i=0;i<3;i++){modern(m,-32+i*22,3,-17,20,10,31,C.white);curvedRoof(m,-33+i*22,13,-18,22,33,4,C.silver);}box(m,-30,3,16,60,1,5,C.paving,'site');},
 93:m=>{m.base(34,24);for(const x of [-13,10])box(m,x,3,-4,4,26,8,C.trim);for(let x=-29;x<=29;x++){const y=29+Math.round((Math.abs(x)/29)**2*10);box(m,x,y,-11,1,3,23,C.trim);box(m,x,y-1,-9,1,1,19,C.red);}courtyard(m,-27,13,54,8);},
 94:m=>{m.base(38,29);stadium(m,32,23,C.concrete);for(let a=0;a<40;a++){const t=a*Math.PI/20;box(m,Math.round(Math.cos(t)*32),3,Math.round(Math.sin(t)*23),1,11,1,C.white);}for(const x of [-30,30])for(const z of [-23,23])box(m,x,3,z,1,23,1,C.black);},
 95:m=>{m.base(33,26);for(let x=-27;x<=27;x++){const h=5+Math.floor((x+27)*.25);box(m,x,3,-19,1,h,33,C.concrete);box(m,x,3+h,-19,1,1,33,C.grass,'site');}m.cut(-15,3,8,15,9,14);box(m,-15,9,14,31,2,1,C.dark);stairs(m,-24,3,21,12,8);},
 96:m=>{m.base(31,24);modern(m,-24,3,-16,48,14,27,C.brick,C.dark);m.cut(-15,3,0,14,16,12);for(let i=0;i<8;i++)box(m,-13,3+i,10-i*2,26,1,2,C.wood);slab(m,-26,17,-18,52,13,C.white);box(m,-24,3,12,8,15,2,C.white);box(m,16,3,12,8,15,2,C.white);},
 97:m=>{m.base(25,23);box(m,-17,3,-15,34,4,30,C.soil,'site');m.cut(-12,3,-10,12,6,15);box(m,-12,3,-10,25,1,23,C.sand,'site');for(let y=6;y<22;y++){const r=Math.max(1,16-(y-6));for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){if(x>0&&z>0)continue;if(Math.abs(x)===r||Math.abs(z)===r||y>19)m.put(x,y,z,C.wood);}}for(const x of [-7,7])box(m,x,4,-6,1,13,1,C.black);},
 98:m=>{m.base(34,25);modern(m,-27,3,-18,29,23,29,C.black,C.dark);modern(m,2,3,-12,24,13,25,C.white);slab(m,-29,26,-20,33,33,C.concrete);box(m,0,3,14,29,1,7,C.grass,'site');stairs(m,6,3,20,16,4);},
 99:m=>{courtCut(m,C.white);box(m,-25,14,-18,50,2,21,C.paving,'site');box(m,-25,16,-18,50,1,21,C.white);for(const x of [-19,17])box(m,x,4,-14,2,10,2,C.concrete);box(m,-15,4,-13,30,7,2,C.glass);},
 100:m=>{m.base(31,24);modern(m,-13,3,-15,20,65,20,C.gold,C.gold);for(let x=-12;x<7;x+=3)box(m,x,4,5,1,63,1,C.trim);for(let y=8;y<67;y+=4)box(m,-13,y,6,20,1,1,C.stone);box(m,-12,68,-14,18,3,18,C.gold);modern(m,8,3,-8,18,12,25,C.white,C.glass);for(let x=8;x<26;x+=3)curvedRoof(m,x,15,-8,3,25,3,C.trim);courtyard(m,-25,9,29,12);},
};
export function makeStudy(row){const recipe=recipes[row.number];if(!recipe)throw Error(`No authored composition for ${row.id}`);const m=new VoxelModel(row.id,row.name,`SeoulAsset${String(row.number).padStart(3,'0')}`,2,row.brief);recipe(m);return {...m.finish(),district:row.district,reviewStatus:'목록 기반 형태 시안 · 외관 대조 필요',basis:'user-modeling-brief',brief:row.brief};}
export const authoredIds=Object.keys(recipes).map(Number);
