// Hand-authored voxel studies. Coordinates are a design grid, not survey data.
export const P={stone:'#d4c7ad',trim:'#eee4cd',dark:'#36545b',roof:'#587c78',glass:'#83bfc8',blue:'#427985',silver:'#b9c9cf',light:'#e1e9e7',grass:'#64866a',leaf:'#345e51',earth:'#9a8c73',paving:'#bec4b5',gold:'#d3aa60'};
export class VoxelModel{
 constructor(id,name,english,pitch=1,description=''){Object.assign(this,{id,name,english,pitch,description});this.cells=new Map();}
 put(x,y,z,color,part='building'){this.cells.set(`${x},${y},${z}`,{x,y,z,color,part});}
 box(x0,y0,z0,x1,y1,z1,color,part='building'){for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)this.put(x,y,z,color,part);}
 cut(x0,y0,z0,x1,y1,z1){for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)this.cells.delete(`${x},${y},${z}`);}
 base(w,d){this.box(-w,0,-d,w,1,d,P.earth,'site');this.box(-w,2,-d,w,2,d,P.paving,'site');}
 tree(x,y,z,h=5){this.box(x,y,z,x,y+h,z,'#786953','landscape');this.box(x-2,y+h-1,z-2,x+2,y+h+2,z+2,P.leaf,'landscape');this.box(x-1,y+h+3,z-1,x+1,y+h+3,z+1,P.grass,'landscape');}
 finish(){return {...this,cells:[...this.cells.values()]};}
}
function library(){
 const m=new VoxelModel('PT-005','서울도서관','Seoul Metropolitan Library',1.6,'중앙 시계 · 대칭 날개 · 녹청색 지붕');m.base(35,22);
 // A shallow U, with a recessed garden behind the principal facade.
 m.box(-29,3,-5,29,17,6,P.stone);m.box(-29,3,-15,-20,17,6,P.stone);m.box(20,3,-15,29,17,6,P.stone);
 for(const y of [4,9,15,18]){m.box(-30,y,-6,30,y,7,P.trim);m.box(-30,y,-16,-19,y,7,P.trim);m.box(19,y,-16,30,y,7,P.trim);}
 for(let x=-27;x<=27;x+=5){if(Math.abs(x)<6)continue;for(const y of [5,11]){m.box(x,y,7,x+1,y+3,7,P.dark);m.box(x-1,y+4,7,x+2,y+4,7,P.trim);}}
 for(const x of [-30,30])for(let z=-13;z<=3;z+=5)for(const y of [5,11])m.box(x,y,z,x,y+3,z+1,P.dark);
 m.box(-6,3,3,6,22,9,P.trim);m.box(-4,4,10,4,10,10,P.dark);
 for(const x of [-5,-2,2,5])m.box(x,4,10,x,13,10,P.stone);
 m.box(-7,14,3,7,15,10,P.trim);m.box(-4,16,10,4,19,10,P.stone);
 // Pixel clock, deliberately legible at collection-icon size.
 m.box(-2,18,11,2,22,11,P.dark);m.box(-1,19,11,1,21,11,P.light);m.put(0,20,12,P.dark);m.put(0,21,12,P.dark);m.put(1,20,12,P.dark);
 for(let y=19;y<=22;y++){const inset=y-19;m.box(-29+inset,y,-5+inset,-7,y,5-inset,P.roof);m.box(7,y,-5+inset,29-inset,y,5-inset,P.roof);}
 for(let y=23;y<=26;y++){const r=6-(y-23);m.box(-r,y,-2,r,y,7,P.roof);}m.box(-1,27,1,1,27,5,P.trim);
 for(let y=3;y<=5;y++)m.box(-9,y,11,9,y,19-(y-3)*2,P.trim,'site');
 m.box(-15,3,-14,15,3,-8,P.grass,'site');for(const x of [-30,30])for(const z of [12,-19])m.tree(x,3,z,4);
 return m.finish();
}
function cityHall(){
 const m=new VoxelModel('PT-006','서울시청 신청사','Seoul City Hall',2,'앞으로 흐르는 유리 외피 · 깊은 하부 그늘');m.base(34,22);
 // The facade bows out with height; stepped voxels retain the underside overhang.
 for(let x=-29;x<=29;x++){
  const u=x/30,top=Math.round(27+7*Math.sin((u+1)*Math.PI*.7)-5*u*u);
  for(let y=5;y<=top;y++){
   const front=Math.round(1+12*(y/top)**2+3*Math.cos(u*Math.PI));
   for(let z=-13;z<=front;z++){
    const surface=z===front||x===-29||x===29||y===top;
    const frame=y%5===0||(x+y)%9===0;
    const color=surface?(frame?P.light:((x+z+y)%4===0?P.glass:P.blue)):P.dark;
    m.put(x,y,z,color);
   }
  }
 }
 m.box(-23,3,-11,23,4,-1,P.dark);for(const x of [-25,-13,0,13,25])m.box(x,3,1,x+1,9,3,P.silver);
 m.box(-22,3,10,22,3,17,P.trim,'site');m.box(-22,4,8,22,4,10,P.paving,'site');
 for(const x of [-30,30])for(const z of [-16,16])m.tree(x,3,z,4);
 return m.finish();
}
function ddp(){
 const m=new VoxelModel('PT-007','동대문디자인플라자','Dongdaemun Design Plaza',3.2,'계단식 은빛 곡면 · 들린 매스 · 열린 보행 틈');m.base(37,25);
 // Two unequal fluid bodies and a connected saddle, with a real cut-through passage.
 for(let x=-33;x<=33;x++)for(let z=-20;z<=20;z++){
  const a=((x+12)/24)**2+((z+3)/15)**2,b=((x-19)/14)**2+((z-2)/18)**2;
  const q=Math.min(a,b);if(q>1)continue;
  const top=7+Math.round(15*Math.sqrt(1-q)),bottom=5+Math.round(3*(1-q));
  for(let y=bottom;y<=top;y++){
   // Narrow raised seam and staggered aluminum panel rhythm.
   const color=y===top?((x+2*z)%9===0?P.light:P.silver):((x+z+y)%11===0?'#8fa6b1':'#a5b8c1');m.put(x,y,z,color);
  }
 }
 m.cut(2,3,-25,8,10,25);m.box(2,11,-5,8,13,1,P.silver);
 for(let x=-28;x<=-10;x++)for(let z=-15;z<=-6;z++)if(((x+19)/9)**2+((z+10)/5)**2<1)m.box(x,3,z,x,5,z,P.grass,'site');
 for(const x of [-24,-15,17,24])m.box(x,3,-3,x+2,7,0,P.dark);
 for(let z=13;z<=22;z+=3)m.box(-30,3,z,-8,3,z,P.trim,'site');for(const p of [[-31,18],[29,-20],[33,17]])m.tree(p[0],3,p[1],4);
 return m.finish();
}
function namsan(){
 const m=new VoxelModel('PT-024','남산서울타워','N Seoul Tower',3,'단으로 깎은 남산 · 가는 타워 축 · 전망대와 안테나');m.base(25,23);
 for(let x=-23;x<=23;x++)for(let z=-21;z<=21;z++){
  const r=Math.sqrt((x/24)**2+(z/22)**2);if(r>1)continue;const h=3+Math.round((1-r)*13);
  for(let y=3;y<=h;y++)m.put(x,y,z,y===h?(r>.55?P.leaf:P.grass):P.earth,'site');
 }
 m.box(-7,15,-6,7,16,6,P.trim,'site');m.box(-5,17,-4,5,20,4,P.stone);m.box(-3,21,-2,3,59,2,P.light);
 m.box(-2,23,3,2,57,3,P.silver);m.box(-1,25,4,0,56,4,P.blue);
 for(let y=57;y<=67;y++){const r=y<60?6:y>65?6:8;for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)if(Math.abs(x)+Math.abs(z)<=r*1.55)m.put(x,y,z,[60,61,64,65].includes(y)?P.blue:P.light);}
 m.box(-3,68,-3,3,72,3,P.light);m.box(-1,73,-1,1,85,1,P.silver);m.box(0,86,0,0,96,0,P.light);
 for(const y of [77,81,85])m.box(-2,y,-2,2,y,2,'#b9614c');
 for(const [x,z] of [[-16,8],[14,11],[-10,-15],[17,-6],[-19,-6]])m.tree(x,6,z,5);
 // Stair-stepped trail climbs the mountain, without flattening its profile.
 for(let i=0;i<17;i++)m.box(9-i,3+Math.floor(i*.7),17-i,11-i,3+Math.floor(i*.7),18-i,P.trim,'site');
 return m.finish();
}
function lotte(){
 const m=new VoxelModel('PT-028','롯데월드타워','Lotte World Tower',5.5,'가늘어지는 유리 몸체 · 세로 리듬 · 갈라진 정상부');m.base(21,19);
 m.box(-14,3,-12,14,5,12,P.trim);m.box(-12,6,-10,12,7,10,P.silver);
 for(let y=8;y<=104;y++){
  const t=(y-8)/96,r=Math.max(2,Math.round(10-7.5*t**1.3));
  for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){
   if(Math.abs(x)+Math.abs(z)>r*1.65)continue;
   // Open crown: two blades rather than a solid pyramidal tip.
   if(y>94&&Math.abs(x)<1+(y-94)/5)continue;
   if(y>100&&x<0)continue;
   const edge=Math.abs(x)===r||Math.abs(z)===r||Math.abs(x)+Math.abs(z)>=Math.floor(r*1.65)-1;
   m.put(x,y,z,edge?((x+z)%3===0?P.light:y%4===0?P.blue:P.glass):P.silver);
  }
 }
 m.box(2,105,-1,2,108,1,P.light);
 m.box(-17,3,13,-3,3,16,P.glass,'site');for(const [x,z] of [[17,12],[17,-12],[-17,-12]])m.tree(x,3,z,4);
 return m.finish();
}
export const studies=[library(),cityHall(),ddp(),namsan(),lotte()];
