// All quantities below are integer design-grid coordinates. +Z is the principal entrance.
const pearl='#dedacd', concrete='#bdb9af', light='#e9e7da', shade='#85837d';
const window='#64838c', sky='#93adb1', reveal='#3e555a', steel='#a8b7b9';

function roundedPlate(m,rx,rz,r,y0,y1,color,cx=0,cz=0){
  for(let x=-rx;x<=rx;x++){
    const dx=Math.max(0,Math.abs(x)-(rx-r));
    const dz=Math.floor(Math.sqrt(r*r-dx*dx));
    m.box(cx+x,y0,cz-rz+r-dz,cx+x,y1,cz+rz-r+dz,color);
  }
}
function planter(m,x,y,z,w,d){
  m.box(x,y,z,x+w,y,z+d,'#847b69','landscape');
  m.box(x,y+1,z,x+w,y+1,z+d,'#75856c','landscape');
}
function haus(m){
  m.base(25,21);
  // Set the entry behind the projecting belly; split the structural walls at the door.
  m.box(-15,3,-12,15,8,9,reveal);
  for(const x of [-11,6])m.box(x,3,9,x+4,9,13,concrete);
  for(let i=0;i<4;i++){
    const y=8+i*4;
    roundedPlate(m,19,15,9,y,y+1,pearl);
    roundedPlate(m,18,14,8,y+2,y+3,window);
    if(i===0)roundedPlate(m,17,13,8,6,7,concrete);
  }
  roundedPlate(m,18,14,8,24,24,pearl);
  m.box(-15,25,-10,14,48,10,window);
  // The solid side spine stays legible beside the alternating glass and folded shades.
  m.box(-18,21,-10,-14,50,9,concrete);
  for(let z=-9;z<=9;z+=3)m.box(-19,25,z,-19,49,z,shade);
  for(let y=26;y<49;y+=4){
    m.box(-14,y,-11,15,y,-11,steel);
    for(let x=-13;x<=13;x+=4){
      m.box(x,y-1,11,x,y+2,11,reveal);
      m.box(x,y+1,11,x+3,y+1,12,steel);m.box(x+2,y+1,13,x+3,y+1,13,pearl);
    }
    for(let z=-10;z<=8;z+=4){m.box(15,y-1,z,15,y+2,z,reveal);m.box(15,y+1,z,17,y+1,z+2,pearl);}
  }
  m.box(-10,49,-9,10,51,7,reveal);
  m.box(-22,51,-8,18,55,4,concrete);
  m.box(-18,53,5,11,57,13,pearl);m.box(-15,54,13,8,56,13,reveal);
  m.box(-9,56,-10,10,59,0,shade);m.box(-7,57,1,8,58,1,window);
}
function dior(m){
  m.base(29,23);
  m.box(-27,3,-20,27,3,21,'#9aa189','site');
  m.box(-4,3,4,4,3,23,'#d7d5c4','site');
  // The two street elevations meet at a cut corner carrying the main gate.
  const front=x=>21-Math.ceil(Math.max(0,Math.abs(x)-3)/2);
  for(let x=-24;x<=24;x++){
    const z=front(x);
    m.box(x,3,-15,x,3,z-1,'#c9c6b8','site');
    for(const y of [10,14,18,22,23])m.put(x,y,z,light);
    if((x+24)%4===0||Math.abs(x)===24)m.box(x,4,z,x,23,z,light);
    // Stepped arch heads in the finer upper gallery.
    if((x+24)%4===1||(x+24)%4===3)m.put(x,22,z,steel);
    for(const y of [12,16,20]){
      m.put(x,y-1,z-1,steel);
      if((x+24)%4!==2)m.put(x,y+1,z-1,'#b2bcbc');
    }
    if(Math.abs(x)>3)m.put(x,4,z,pearl);
  }
  for(const x of [-24,24])for(let z=-15;z<=10;z++){
    for(const y of [10,14,18,22,23])m.put(x,y,z,light);
    for(const y of [12,16,20])m.put(x-Math.sign(x),y-1,z,steel);
    if((z+15)%4===0)m.box(x,4,z,x,23,z,light);
  }
  m.box(-22,4,-15,22,15,-13,'#c8cbbe');
  // Low glass boutique behind the mesh screen, with a glazed atrium and garden passage.
  m.box(-18,4,-12,16,11,3,window);m.box(-18,12,-12,16,12,3,sky);
  for(let x=-18;x<=16;x+=5){m.box(x,4,4,x,12,4,light);m.box(x,13,-12,x,13,4,light);}
  m.box(-18,12,4,16,12,4,light);m.box(-5,4,3,3,9,4,reveal);
  for(const x of [-19,-10,9,18]){planter(m,x,4,7,4,3);if(Math.abs(x)>15)m.tree(x+2,6,8,5);}
  for(const x of [-24,-17,-10,7,14,21]){
    const z=front(x)+2;planter(m,x,4,z,4,1);
    for(let j=0;j<5;j+=2)m.put(x+j,6,z,j%4?'#a38189':'#6c845e','landscape');
  }
  // Connect the short diagonal runs of cornice edge-to-edge on the voxel grid.
  for(const s of [-1,1])for(let x=4;x<=24;x++)if(front(x)!==front(x-1)){
    for(const y of [10,14,18,22,23])m.put(s*x,y,front(x)+1,light);
  }
  m.box(0,24,21,0,26,21,steel);m.box(-1,25,21,1,25,21,steel);
}
function kraft(m){
  m.base(36,29);
  const levels=[8,17,26,35,44];
  // Eight exposed circulation cylinders frame the central void.
  for(const [cx,cz] of [[-24,-12],[-24,12],[24,-12],[24,12],[-12,-18],[12,-18],[-12,18],[12,18]]){
    for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++)if(x*x+z*z<=11)m.box(cx+x,3,cz+z,cx+x,45,cz+z,concrete);
  }
  for(const [i,y] of levels.entries()){
    const rx=i===0?31:30,rz=i===0?24:22;
    roundedPlate(m,rx,rz,i===0?7:2,y,y+1,pearl);
    m.cut(-8,y,-6,8,y+1,6);
    if(i===levels.length-1)break;
    for(const side of [-1,1]){
      for(const [bay,lo,hi] of [[0,-22,-9],[1,-8,5],[2,6,20]]){
        const depth=(i+bay+(side<0?1:0))%3, z=side*[20,15,17][depth];
        m.box(lo,y+2,z,hi,y+8,z,window);
        m.box(lo,y+4,z,hi,y+4,z,steel);
        for(let x=lo;x<=hi;x+=depth===0?2:4)m.box(x,y+2,z+side,x,y+8,z+side,steel);
        if(depth===1){
          planter(m,lo+2,y+2,side*19,6,1);
          for(const x of [lo+2,lo+7]){m.box(x,y+4,side*19,x,y+5,side*19,'#807658','landscape');m.box(x-1,y+6,side*19-1,x+1,y+7,side*19+1,'#728572','landscape');}
        }
      }
      const x=side*(i%2?25:23);
      m.box(x,y+2,-17,x,y+8,17,sky);
      for(let iz=-16;iz<17;iz+=4)m.box(x+side,y+2,iz,x+side,y+7,iz,steel);
      for(const mid of [y+4,y+7]){
        m.box(-22,mid,-16,22,mid,16,concrete);m.cut(-9,mid,-7,9,mid,7);
      }
    }
  }
  m.box(-16,3,-17,16,7,-10,window);
  for(const x of [-20,19])m.box(x,3,-8,x+1,7,4,concrete);
  for(const x of [-23,15])planter(m,x,3,23,7,2);
}
function jknd(m){
  m.base(18,13);
  m.box(-14,3,-8,13,5,6,window);m.box(-3,3,5,2,5,6,reveal);
  // The end shafts carry a central circulation spine and leave the office corners glazed.
  for(const x of [-5,4])m.box(x,3,-10,x+2,47,-7,concrete);
  m.box(-2,3,-8,0,48,8,concrete);
  for(let i=0;i<10;i++){
    const y=6+i*4;
    m.box(-14,y,-9,14,y,9,light);
    if(i===9)break;
    m.box(-13,y+1,-8,13,y+3,8,window);
    for(let x=-12;x<=13;x+=4)m.box(x,y+1,8,x,y+3,8,steel);
    for(const x of [-13,13])for(let z=-7;z<9;z+=4)m.box(x,y+1,z,x,y+3,z,steel);
    m.box(-2,y+1,9,1,y+4,9,concrete);
    m.box(-2,y+2,10,1,y+3,10,shade);
  }
  planter(m,-12,43,-6,8,11);planter(m,3,43,-6,9,10);
  for(const x of [-14,-7,0,7,14])for(const z of [-9,9])m.box(x,43,z,x,48,z,light);
  for(const z of [-9,9])m.box(-14,48,z,14,48,z,light);
  for(const x of [-14,-7,0,7,14])m.box(x,48,-9,x,48,9,light);
  m.box(-3,45,-3,2,49,3,concrete);
}
function theater(m){
  m.base(43,36);
  // The plaza and glazed lower entrance share a continuous surface.
  m.box(-33,3,-25,33,7,15,'#bbbab1');m.box(-27,3,14,27,6,15,reveal);
  for(let x=-26;x<=26;x+=4)m.box(x,3,16,x,6,16,steel);
  m.box(-34,7,-23,34,8,19,pearl);
  m.box(-31,9,-22,31,24,12,'#a5a397');
  m.box(-31,9,12,31,24,13,window);
  for(const y of [12,16,20,23])m.box(-31,y,14,31,y,14,steel);
  for(let x=-30;x<=30;x+=3)m.box(x,9,14,x,24,14,reveal);
  for(let x=-33;x<=33;x+=6){
    m.box(x,8,16,x+1,24,18,pearl);m.box(x-1,24,15,x+2,25,19,concrete);
  }
  for(const x of [-32,32]){
    m.box(x,9,-22,x,23,11,window);
    for(let z=-21;z<12;z+=5)m.box(x-1,8,z,x+1,25,z+1,pearl);
  }
  m.box(-35,25,-25,36,26,20,concrete);
  for(let x=-35;x<36;x+=3)m.box(x,26,20,x+1,27,21,pearl);
  // A higher fly tower stands behind the auditorium, offset from the glazed foyer.
  m.box(-21,27,-24,21,37,-6,'#b7b5aa');
  m.box(-22,38,-25,22,38,-5,pearl);
  m.box(-27,27,-4,27,28,10,'#c9c6ba');
  for(const x of [-37,34])for(let i=0;i<5;i++)m.box(x,3,15-i*2,x+3,3+i,16-i*2,concrete);
  for(let x=-13;x<=13;x++)for(let z=21;z<=35;z++){const r=Math.hypot(x,(z-33)*1.30);if(Math.abs(r-11)<.66||Math.abs(r-6)<.56)m.put(x,2,z,'#9c9e94','site');}
}
function wMission(m){
  const brick='#ae704e', pane='#718a90', frame='#9b9f9d', paving='#bfb8a9';
  m.base(42,23);
  m.box(-40,3,-20,40,3,20,paving,'site');
  // Long west elevation (+Z). The wall folds horizontally in plan, with
  // amplitude growing from the third floor to about 1.7 metres at the roof.
  for(let y=4;y<=78;y++)for(let x=-36;x<=36;x++){
    const phase=(x+36)*2*Math.PI/14;
    const depth=Math.round(3*Math.max(0,(y-17)/61)*Math.cos(phase));
    const z=15+depth;
    const entry=y<17&&x<-8, exit=y<9&&x>25;
    if(entry||exit){
      m.put(x,y,12,(x+36)%6===0||y===10?frame:pane);
      if(y<11&&x>=-28&&x<=-24)m.put(x,y,12,reveal);
    }else{
      // Sparse slit windows follow the plane of the masonry between folds.
      const slit=y>24&&y%11===0&&(x+Math.floor(y/11)*7+74)%21<2;
      m.box(x,y,11,x,y,z,slit?reveal:brick);
    }
  }
  for(const side of [-1,1])for(let y=4;y<=78;y++)for(let z=-16;z<=14;z++){
    const x=side*36;
    if(side<0&&z>4&&y<17)continue;
    const band=Math.floor((y-4)/7),col=Math.floor((z+16)/6),u=(z+16)%6,v=(y-4)%7;
    const aperture=side<0
      ? v>=2&&v<=3+(band+col)%2&&u>=1&&u<=2+(band+col)%3&&(col+band)%3!==0
      : (z===1||z===2)&&v<6&&y>20 || y>43&&y<49&&z>-11&&z<-7;
    m.put(x,y,z,aperture?pane:brick);
    if(aperture&&v===2)m.put(x,y,z,frame);
  }
  // Open east elevation, with recessed glazing behind the two-storey gardens.
  for(let y=4;y<78;y++)for(let x=-35;x<=35;x++){
    const terrace=(y>=51&&y<=63&&x>=-8&&x<=6)||(y>=65&&x>=3&&x<=20)||(y<=16&&x<2&&x>-16);
    const z=terrace?-10:-16;
    m.put(x,y,z,(x+35)%5===0?frame:pane);
    if(!terrace&&(y-6)%7===0)m.box(x,y,-17,x,y,z,shade);
    if(terrace&&(y===51||y===65||y===4))m.box(x,y,-16,x,y,z,concrete);
  }
  for(const [x,y] of [[-6,51],[6,65],[-13,4]]){
    planter(m,x,y+1,-15,6,2);m.tree(x+3,y+3,-14,4);
  }
  m.box(-35,78,-16,35,78,12,'#aaa69a');
  m.box(-30,79,-12,-18,81,-3,'#96958e');
  m.box(-15,79,2,13,81,7,'#918c82');
  m.box(-36,4,-16,-36,16,5,brick);
  m.box(-36,4,5,-31,16,5,pane);
  for(const x of [-34,-17])m.box(x,4,13,x,16,13,frame);
}
export const seongsuDesigns = {
 'PT-547':wMission,
 'PT-543':haus,'PT-544':dior,'PT-545':kraft,'PT-546':jknd,'PT-166':theater
};
