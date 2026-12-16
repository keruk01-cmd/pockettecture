const trim='#d3d6c9',metal='#b6c2c1',glass='#617f87',stone='#bfb5a2';
function botanical(m){
  m.base(35,32);
  for(let x=-27;x<=27;x++)for(let z=-25;z<=25;z++){
    const r=Math.hypot(x/27,z/25);if(r>1)continue;
    const a=Math.atan2(z/25,x/27),petal=(1+Math.cos(a*12))/2;
    const top=14+Math.round(r*r*(5+4*petal)),rib=Math.abs(Math.sin(a*6))*r<.045;
    if(r>.9)m.box(x,3,z,x,top-1,z,Math.abs(Math.sin(a*16+top*.04))<.2?trim:'#8fabab','glass');
    m.box(x,top-1,z,x,top,z,rib||r<.12?trim:'#a1b9b6');
  }
  m.box(-11,3,-27,10,11,-20,'#899d91');m.box(-13,12,-28,12,12,-20,trim);
}
function robot(m){
  m.base(29,27);
  for(let y=3;y<=36;y++){
    const width=24*Math.sqrt(Math.max(.02,1-((y-19)/18)**2));
    for(let x=-25;x<=25;x++)for(let z=-23;z<=23;z++){
      if(Math.hypot(x/width,z/(width*.88))>1)continue;
      const arch=3+Math.round(9*Math.max(0,1-(x/15)**2));
      if(z>4&&y<=arch&&Math.abs(x)<16)continue;
      m.put(x,y,z,y<=10&&z>=3&&Math.abs(x)<17?glass:'#c7cdca');
    }
  }
  for(let x=-12;x<=12;x++)for(let y=3;y<11;y++)
    if(y<=3+Math.round(9*(1-(x/15)**2)))m.put(x,y,4,x%5===0?'#6e7774':glass);
}
function sewoon(m){
  m.base(23,49);
  m.box(-11,3,-43,11,10,43,stone);
  m.box(-18,11,-44,18,12,44,'#c2bdaf');
  for(const x of [-17,17])for(let z=-41;z<=42;z+=9)m.box(x,3,z,x+1,10,z+1,stone);
  m.box(-11,13,-39,11,28,38,'#b6b7a5');m.box(-7,29,-32,7,32,34,stone);
  for(const x of [-11,11])for(let y=15;y<=26;y+=3)for(let z=-37;z<=35;z+=4)m.box(x,y,z,x,y+1,z+2,glass);
  m.box(-4,3,38,3,34,40,'#a69267');
  for(const x of [-18,18])m.box(x,13,-44,x,13,44,'#899992');
}
function ssamzie(m){
  m.base(31,26);
  // The four edges form one helix; sample it by walked distance, including the corners.
  const corners=[[-19,14],[-19,-15],[20,-15],[20,14],[-19,14]];
  const perimeter=136;
  for(let level=0;level<3;level++){
    let travelled=0;
    for(let k=0;k<4;k++){
      const [x0,z0]=corners[k],[x1,z1]=corners[k+1],length=Math.abs(x1-x0)+Math.abs(z1-z0);
      for(let t=0;t<=length;t++){
        const x=x0+Math.sign(x1-x0)*t,z=z0+Math.sign(z1-z0)*t;
        const y=3+level*6+Math.floor((travelled+t)*6/perimeter);
        m.box(x-3,y-1,z-3,x+3,y,z+3,'#afa99b');
        if(k<3){
          const wx=x+(k===0?-3:k===2?3:0),wz=z+(k===1?-3:0);
          m.box(wx,3,wz,wx,y+4,wz,t%7<3?glass:'#9d7261');
        }
      }
      travelled+=length;
    }
  }
  for(const x of [-19,20])for(const z of [-15,14])m.box(x,3,z,x+1,24,z+1,stone);
}
function hillside(m){
  m.base(31,30);
  for(let level=0;level<4;level++){
    const front=18-level*9,w=24-level*3,h=7+level*5;
    m.box(-w,3,-21,w,h,front,'#adad9e');
    m.box(-w,h+1,-21,w,h+1,front,'#91a184');
    for(let x=-w+2;x<w;x+=6)m.box(x,h-3,front,x+3,h-1,front,glass);
  }
  for(const x of [-12,3]){
    m.box(x,21,-17,x+8,28,-9,stone);m.cut(x+2,24,-18,x+6,27,-8);
  }
  m.cut(-5,3,15,5,6,19);m.box(-5,3,14,5,6,14,glass,'glass');
  for(let i=0;i<6;i++)m.box(12,3+i,18,20,3+i,29-i*2,stone,'site');
}
function forestLibrary(m){
  m.base(31,23);
  m.box(-22,3,-13,0,12,7,'#74766b');m.box(-1,3,-7,22,9,9,'#8f7d64');
  for(let x=-21;x<23;x++){
    const top=x<0?13:10;
    m.box(x,top,-14,x,top,12,'#646b60');
    if(x%5!==0)m.box(x,top-5,x<0?7:9,x,top-2,x<0?7:9,glass,'glass');
    else m.box(x,3,11,x,top-1,11,'#92795d');
  }
  m.box(-26,3,-14,-23,7,8,'#899573','site');
  for(let i=0;i<5;i++)m.box(-26,3+i,6,-23,3+i,20-i*2,stone,'site');
}
function artsCentre(m){
  m.base(37,28);
  m.box(-29,3,-17,26,11,16,glass,'glass');
  m.box(-30,12,-18,28,13,17,trim);
  m.box(-21,14,-18,19,20,8,'#c5bfb0');
  for(let x=-20;x<=20;x++)for(let z=-15;z<=9;z++)
    if(Math.hypot(Math.max(0,Math.abs(x)-9)/11,(z+3)/13)<=1)m.box(x,21,z,x,24,z,'#d3cdbd');
  // The timber tube is hollow through both ends and crosses the glass lobby obliquely.
  for(let z=-8;z<=18;z++){
    const cx=Math.round((z+8)*.46)-3;
    m.cut(cx-4,4,z,cx+4,11,z);
    for(let x=-5;x<=5;x++)for(let y=-5;y<=5;y++){
      const r=Math.hypot(x,y);if(r<=5.3&&r>=3.5)m.put(cx+x,y+8,z,'#bc9364');
    }
  }
  for(let x=-26;x<=24;x+=7)if(Math.abs(x-9)>5)m.box(x,3,16,x,11,16,'#424f4e');
}
function baseball(m){
  m.base(43,36);
  for(let x=-35;x<=35;x++)for(let z=-29;z<=29;z++){
    const r=Math.hypot(x/35,z/29);if(r>1)continue;
    const roof=18+Math.round(11*Math.sqrt(1-r*r));
    if(r>.87){
      m.box(x,3,z,x,8,z,Math.floor(Math.atan2(z,x)*17)%4===0?trim:glass,'glass');
      m.box(x,9,z,x,roof-1,z,'#b4bfbc');
    }
    m.box(x,roof-1,z,x,roof,z,'#d2d7cf');
  }
  for(let x=-30;x<=30;x++){
    const crest=21+Math.round(10*(1-(x/30)**2));
    for(const z of [-6,6]){
      const deck=18+Math.round(11*Math.sqrt(1-(x/35)**2-(z/29)**2));
      m.box(x,Math.min(deck,crest),z,x,Math.max(deck,crest),z,'#8b9693');
    }
  }
  m.box(-12,3,24,12,6,30,'#969f98');m.box(-13,7,24,13,7,31,trim);
}
function broadcast(m){
  m.base(21,20);
  for(let x=-14;x<=14;x++)for(let z=-13;z<=13;z++)
    if(Math.hypot(x/14,z/13)<=1)m.box(x,3,z,x,6,z,'#738568','site');
  for(let y=7;y<=94;y++){
    let r=y<13?7:y<38?3:y<41?5:y<61?3:y<64?7:y<70?9:y<74?7:y<78?3:1;
    let color=y<61?'#d5d1bd':y<74?(y%4===0?trim:glass):(Math.floor(y/4)%2?'#aa594c':trim);
    for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)if(Math.hypot(x,z)<=r+.1)m.put(x,y,z,color);
  }
  m.box(-1,95,-1,1,98,1,trim);m.box(0,99,0,0,102,0,'#a96758');
}
function station(m){
  m.base(42,23);
  for(let x=-35;x<=35;x++){
    const t=Math.abs(x)/35,top=16+Math.round(4*(1-t*t));
    const d=12+Math.round(4*(1-t*t));
    m.box(x,3,-d,x,top,d-3,glass,'glass');m.box(x,top,-d-1,x,top+1,d,'#deded2');
    const edge=top-Math.round(11*Math.max(0,(t-.36)/.64));
    m.box(x,edge,d-2,x,top,d,'#d4d5cd');
    if(x%5===0)m.box(x,3,d-3,x,edge-1,d-3,'#84989a');
    if(t>.97)m.box(x,3,-d,x,top-1,-d+4,trim);
  }
  m.box(-12,3,12,13,8,15,glass,'glass');m.box(-14,9,12,15,10,17,'#c0b697');
  for(const x of [-14,14])m.box(x,3,15,x+1,8,16,stone);
}
export const publicDesigns={'PT-061':botanical,'PT-045':robot,'PT-178':sewoon,'PT-150':ssamzie,'PT-055':hillside,'PT-031':forestLibrary,'PT-169':artsCentre,'PT-065':baseball,'PT-024':broadcast,'PT-519':station};

