const ivory='#dfd9c8', stone='#bdb4a0', timber='#8e4737', jade='#456c5a', tile='#465458', glass='#67848a';
function stair(m,left,right,topZ,steps,bottom=3,run=2){
  for(let i=0;i<steps;i++)m.box(left,bottom+i,topZ,right,bottom+i,topZ+(steps-i)*run-1,stone,'site');
}
// The end hips recede towards a long ridge. The last two eave courses turn upwards at the corners.
function hip(m,x,z,w,d,y,h){
  for(let dx=-w;dx<=w;dx++)for(let dz=-d;dz<=d;dz++){
    const edge=Math.max(Math.abs(dz)/d,(Math.abs(dx)-(w-d*.85))/(d*.85),0);
    const rise=Math.round(h*(1-Math.min(1,edge))**1.45);
    const corner=Math.abs(dx)>w-4&&Math.abs(dz)>d-4?1:0;
    m.box(x+dx,y,z+dz,x+dx,y+rise+corner,z+dz,tile);
  }
  m.box(x-w+d,y+h+1,z,x+w-d,y+h+1,z,'#596364');
}
function templeWalls(m,x,z,w,d,bottom,top){
  m.box(x-w+2,bottom,z-d+1,x+w-2,top,z+d-2,'#775440');
  for(let i=-w;i<=w;i+=4){
    for(const side of [-1,1])m.box(x+i,bottom,z+side*d,x+i,top,z+side*d,timber);
    m.box(x+i,top,z-d,x+i,top,z+d,jade);
  }
  m.box(x-w,top,z-d,x+w,top,z+d,jade);
}
function jongmyo(m){
  m.base(54,30);
  m.box(-49,3,-24,49,4,-3,stone,'site');m.box(-47,5,-22,47,5,-4,stone,'site');
  for(let i=0;i<19;i++){
    const x=-38+i*4;
    m.box(x,6,-21,x+3,13,-13,timber);m.box(x,6,-13,x+2,12,-13,'#604235');
  }
  for(let x=-39;x<=37;x+=4)m.box(x,6,-8,x,14,-8,timber);
  m.box(-39,14,-21,38,14,-8,jade);hip(m,0,-15,42,10,15,6);
  for(const x of [-43,43]){
    m.box(x-3,5,-17,x+3,10,0,timber);hip(m,x,-9,5,12,11,3);
  }
  m.box(-2,3,-3,2,3,27,'#aca698','site');stair(m,-5,5,-4,2);
}
function throne(m){
  m.base(38,32);
  m.box(-30,3,-23,30,5,19,stone,'site');m.box(-25,6,-19,25,8,14,ivory,'site');
  for(const [w,d,y,front] of [[30,23,6,19],[25,19,9,14]]){
    for(const x of [-w,w])m.box(x,y,-d,x,y,front,ivory);
    for(const z of [-d,front])for(let x=-w;x<=w;x++)
      if([0,-16,16].every(center=>Math.abs(x-center)>2)){m.put(x,y,z,ivory);if(x%4===0)m.put(x,y+1,z,stone);}
  }
  for(const x of [-16,0,16]){stair(m,x-2,x+2,20,3);stair(m,x-2,x+2,15,3,6,1);}
  templeWalls(m,0,-3,18,10,9,18);hip(m,0,-3,22,15,19,6);
  templeWalls(m,0,-3,14,7,21,26);hip(m,0,-3,19,12,27,8);
}
function gate(m){
  m.base(41,22);
  for(let x=-36;x<=36;x++){
    const h=10+Math.min(5,Math.floor((36-Math.abs(x))/4));
    m.box(x,3,-8,x,h,8,stone);
    if(Math.abs(x)<6){
      const arch=7+Math.round(5*Math.sqrt(1-(x/6)**2));
      m.cut(x,3,-8,x,arch,8);m.put(x,arch+1,8,ivory);
    }
  }
  templeWalls(m,0,0,15,6,16,21);hip(m,0,0,20,10,22,4);
  templeWalls(m,0,0,12,4,24,28);hip(m,0,0,17,8,29,6);
}
function greenhouse(m){
  m.base(30,20);
  for(let x=-25;x<=25;x++)for(let z=-12;z<=12;z++){
    const top=15+Math.round(6*(1-Math.abs(z)/12));
    const frame=x%5===0||z===0||Math.abs(z)===12;
    m.box(x,top-1,z,x,top,z,frame?ivory:'#a0c2c4');
    if(Math.abs(x)===25||Math.abs(z)===12){
      m.box(x,3,z,x,top-1,z,frame&&x%5===0||Math.abs(x)===25&&z%4===0?ivory:'#89aeb4','glass');
      for(const y of [5,11,15])if(y<=top)m.put(x,y,z,ivory);
    }
  }
  for(let x=-7;x<=7;x++){
    const peak=14+Math.round(5*(1-Math.abs(x)/7));
    m.box(x,3,12,x,peak,16,Math.abs(x)===7?ivory:'#859d9f');
    m.box(x,peak,12,x,peak+1,17,ivory);
  }
  m.cut(-3,3,14,3,10,16);m.box(-3,3,13,3,10,13,glass);
}
function church(m){
  m.base(31,35);
  function nave(x,z,w,d,y){
    m.box(x-w,3,z-d,x+w,y,z+d,'#aa7059');
    for(let i=-w-1;i<=w+1;i++)m.box(x+i,y+1,z-d-1,x+i,y+2+Math.round((w+1-Math.abs(i))*.55),z+d+1,'#ab6b50');
  }
  nave(0,-1,9,23,15);
  for(const x of [-12,12])nave(x,2,4,15,9);
  for(let x=-9;x<=9;x++)for(let z=-29;z<=-21;z++)
    if(Math.hypot(x,z+20)<=10)m.box(x,3,z,x,12,z,stone);
  nave(0,-10,16,6,14);
  m.box(-7,16,-17,7,24,-3,stone);
  for(let i=-8;i<=8;i++)m.box(i,25,-18,i,26+Math.round((8-Math.abs(i))*.65),-2,'#aa694e');
  for(const x of [-6,0,6]){
    m.box(x-1,3,22,x+1,8,22,glass);m.put(x,9,22,glass);
  }
  for(const side of [-1,1])for(let z=-9;z<=15;z+=5)m.box(side*16,5,z,side*16,8,z+2,glass);
}
function cathedral(m){
  m.base(26,38);
  m.box(-9,3,-24,9,23,23,'#a06450');
  for(let x=-11;x<=11;x++)m.box(x,24,-24,x,25+Math.round((11-Math.abs(x))*.8),23,tile);
  for(const side of [-1,1]){
    m.box(Math.min(side*9,side*15),3,-22,Math.max(side*9,side*15),13,21,'#99634f');
    for(let d=9;d<=16;d++)m.box(side*d,14,-23,side*d,14+Math.floor((16-d)*.6),22,tile);
    for(let z=-17;z<20;z+=6){
      m.box(side*15,5,z,side*15,11,z+2,glass);m.put(side*15,12,z+1,glass);
      m.box(side*16,3,z-1,side*16,13,z-1,'#855746');
    }
  }
  for(let z=-31;z<=-23;z++){
    const w=9-Math.floor((-23-z)*.65);m.box(-w,3,z,w,20,z,'#aa735d');
    m.box(-w,21,z,w,24,z,tile);
  }
  m.box(-6,3,19,6,39,27,'#a16750');
  for(const x of [-5,5])m.box(x,3,27,x,40,28,'#805744');
  m.box(-2,4,27,2,13,27,glass);m.put(0,14,27,glass);
  m.box(-2,32,27,2,35,27,ivory);m.put(0,34,27,'#414c50');
  for(let y=40;y<=54;y++){
    const r=Math.max(0,Math.ceil((54-y)*.37));m.box(-r,y,23-r,r,y,23+r,'#697a71');
  }
}
function space(m){
  m.base(30,23);
  m.box(-24,3,-15,-8,21,9,'#594f44');m.box(-20,3,-11,-4,27,0,'#544d43');
  for(let x=-22;x<=-9;x+=4)for(let y=6;y<=18;y+=4)m.box(x,y,9,x+1,y+1,9,'#3e4c49');
  m.box(5,3,-13,20,23,4,'#7fa6a4','glass');
  for(let y=6;y<=23;y+=4)m.box(5,y,-13,20,y,4,'#b5c5bb');
  for(const x of [5,12,20])m.box(x,3,4,x,23,4,'#557273');
  m.box(-8,3,-9,5,9,-4,stone);m.box(0,3,11,17,6,16,'#776354');hip(m,8,13,10,5,7,3);
  for(const [x,z] of [[-23,6],[-17,8],[-11,-8]])m.box(x,3,z,x+1,15,z+1,'#62745a','landscape');
}
function folded(m){
  m.base(27,30);
  for(let z=-21;z<=20;z++){
    const w=Math.round(10+(z+21)*.24);
    for(let x=-w;x<=w;x++){
      const bay=Math.floor((x+w)/(2*w+1)*7);
      const segment=(x+w)/(2*w+1)*7-bay;
      const top=22+Math.round((20-z)*.39)+Math.round(4*segment);
      m.box(x,3,z,x,top,z,segment<.13?'#68504a':'#935f4c');
    }
  }
  m.cut(-5,3,15,5,10,20);stair(m,-6,6,14,3);
}
function mmca(m){
  m.base(41,29);
  m.box(-33,3,-20,28,13,-8,'#b7aa91');m.box(-32,3,-8,-18,12,19,'#a27960');
  m.box(12,3,-8,29,17,13,'#a69e91');
  m.cut(12,3,-2,16,8,9);m.box(17,3,-2,17,8,9,glass,'glass');
  m.box(-16,3,-8,6,8,-1,glass,'glass');m.box(-17,9,-8,7,10,0,stone);
  for(let z=1;z<18;z+=4)m.box(-18,5,z,-18,9,z+1,'#755e4e');
  m.box(-16,3,2,9,3,18,'#a6a88e','site');
}
function art(m){
  m.base(35,27);
  for(let x=-30;x<=30;x++){
    const terrain=3+Math.floor((x+30)*.23);
    m.box(x,3,-23,x,terrain,22,'#8c9c76','site');
    const soffit=16+Math.floor((30-x)*.13);
    m.box(x,soffit,-15,x,33,14,glass,'glass');
    m.box(x,34,-16,x,34,15,'#bcc7bf');
    for(let y=soffit;y<=33;y++)if((x+y+80)%14===0||(x-y+80)%14===0)m.put(x,y,14,'#cdd6c9');
  }
  m.box(-4,3,-8,10,24,5,'#858880');m.box(-6,3,-4,-4,20,7,stone);
}
function village(m){
  m.base(32,24);
  m.box(-24,3,-15,-11,17,8,'#b7b0a3');
  for(let x=-25;x<=-10;x++)m.box(x,18,-16,x,19+Math.round(6-Math.abs(x+17)*.65),9,'#b0b3a9');
  m.box(-9,3,-15,12,21,-3,'#bd9659');m.box(5,3,-5,21,23,8,'#bbbcb3');
  m.box(14,3,10,24,15,17,'#a69b8a');
  for(let y=6;y<=19;y+=4){
    for(let x=-7;x<=3;x+=3)m.box(x,y,-3,x+1,y+2,-3,glass);
    for(let x=7;x<=20;x+=4)m.box(x,y,8,x+2,y+2,8,glass);
  }
  m.box(-12,9,-10,-8,11,-7,'#a49d8b');
}
function jinkwan(m){
  m.base(26,22);m.box(-20,3,-11,20,5,11,stone,'site');
  m.box(-15,6,-9,15,15,5,timber);
  for(let x=-13;x<=13;x+=5)m.box(x,8,5,x+2,14,5,'#587a68');
  for(const x of [-16,-10,-3,3,10,16])for(const z of [-9,8])m.box(x,6,z,x,16,z,timber);
  m.box(-18,16,-10,18,17,9,jade);hip(m,0,-1,21,13,18,7);
  stair(m,-5,5,12,3);
}
function oldStation(m){
  m.base(45,23);
  m.box(-37,3,-12,37,16,8,'#a36752');
  for(let x=-35;x<=34;x+=4)for(const y of [5,11])m.box(x,y,8,x+1,y+3,8,glass);
  for(const y of [9,16])m.box(-38,y,-13,38,y,9,ivory);
  for(const x of [-31,31]){
    m.box(x-6,3,-11,x+6,18,11,'#a56c55');
    hip(m,x,0,7,12,19,3);
    for(let dx=-4;dx<=4;dx+=4)m.box(x+dx,6,11,x+dx+1,14,11,glass);
  }
  m.box(-12,3,-11,12,18,12,stone);
  for(let x=-11;x<=11;x++){
    const outer=16+Math.round(8*Math.sqrt(1-(x/11)**2));
    m.box(x,16,12,x,outer,14,ivory);
    if(Math.abs(x)<=8){
      const inside=16+Math.round(5*Math.sqrt(1-(x/8)**2));
      m.cut(x,7,11,x,inside,14);m.box(x,7,10,x,inside,10,glass);
    }
  }
  for(let x=-7;x<=7;x+=7)m.box(x,5,13,x,14,13,stone);
  m.box(-9,15,11,9,16,14,stone);m.box(-12,3,11,12,5,15,stone,'site');
  stair(m,-9,9,16,3);
  for(let x=-11;x<=11;x++)for(let z=-13;z<=8;z++){
    const r=Math.hypot(x/11,(z+2)/11);if(r>1)continue;
    m.box(x,17,z,x,20,z,stone);m.box(x,21,z,x,21+Math.round(9*Math.sqrt(1-r*r)),z,'#7b9586');
  }
  m.box(-1,30,-3,1,32,-1,'#708877');
}
function bunker(m){
  m.base(49,15);
  m.box(-45,3,-8,45,3,5,stone,'site');
  for(let x=-44;x<=44;x+=8){
    for(const z of [-8,4])m.box(x,4,z,x+1,10,z+1,'#aaa697');
    m.box(x,10,-8,x+1,11,5,stone);
  }
  for(const z of [-8,4])m.box(-44,11,z,45,11,z+1,stone);
  for(const [l,r] of [[-44,-22],[-9,4],[22,43]]){
    m.box(l,4,-7,r,10,-6,'#9b8870');
    m.box(l,11,-8,r,12,5,'#949a82');
    for(let x=l+1;x<r;x+=6)m.box(x,4,3,x+3,8,3,glass);
  }
  m.box(35,3,-5,40,16,0,'#9a9d92');m.cut(35,13,-6,40,15,-1);
}
function filterBeds(m){
  m.base(37,24);
  m.box(-31,3,-17,30,4,17,stone,'site');
  m.box(-32,4,-17,32,12,-15,'#8e8f77','site');
  m.box(-32,4,-15,-30,12,16,'#8e8f77','site');
  for(let z=-12;z<=13;z+=8)for(let x=-28;x<=28;x++){
    const offset=(x+28)%9;
    const clear=offset<=1?4:7+Math.round(3*Math.sin((offset-1)/8*Math.PI));
    m.box(x,clear+1,z,x,12,z+1,'#a39883');
  }
  m.box(-32,12,-17,31,13,15,'#909982','site');m.box(-32,14,-17,31,14,15,'#879974','site');
  m.cut(18,9,5,32,14,10);
  for(let x=18;x<=32;x++){
    const h=5+Math.floor((x-18)*.55);
    m.box(x,4,5,x,h,10,stone,'site');
  }
}

export const courtyardDesigns={'PT-010':oldStation,'PT-056':jinkwan,'PT-047':bunker,'PT-013':filterBeds,'PT-002':jongmyo,'PT-112':throne,'PT-035':gate,'PT-118':greenhouse,'PT-134':church,'PT-135':cathedral,'PT-142':space,'PT-145':folded,'PT-068':mmca,'PT-082':art,'PT-053':village};

