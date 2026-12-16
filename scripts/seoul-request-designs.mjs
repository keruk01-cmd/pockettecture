const ivory='#e0ded4',stone='#bcb9af',pane='#819da5',deep='#526c77',rim='#d2d6d1',bronze='#a58b74',green='#839078';

function ellipse(m,cx,cz,rx,rz,y0,y1,color,inner=0){
 for(let x=-rx;x<=rx;x++)for(let z=-rz;z<=rz;z++){
  const d=(x/rx)**2+(z/rz)**2;
  if(d<=1 && d>=inner**2)m.box(cx+x,y0,cz+z,cx+x,y1,cz+z,color);
 }
}

export function haus(m){
 m.base(25,22);
 for(let y=3;y<=24;y++){
  const radius=y<9?Math.min(1,(y+8)/17):1;
  const glass=y>=9&&(y-9)%4===0;
  for(let x=-20;x<=20;x++)for(let z=-16;z<=16;z++){
   const d=(Math.max(0,Math.abs(x)-9)/11)**2+(Math.max(0,Math.abs(z)-5)/11)**2;
   if(d<=(radius-(glass?.08:0))**2 && (y>=7||Math.abs(x)>4||z<3))m.put(x,y,z,glass?deep:ivory);
  }
 }
 m.box(-17,25,-11,-12,52,10,stone);
 for(let y=25;y<=49;y++) {
  m.box(-12,y,-10,14,y,10,(y-25)%4===0?rim:pane);
  for(let x=-11;x<=14;x+=4)for(const z of [-10,10])m.put(x,y,z,deep);
 }
 for(let y=27;y<=48;y+=4){
  for(let x=-11;x<=13;x+=4)for(const sign of [-1,1]){
   m.box(x,y,sign>0?8:-15,x+1,y,sign>0?15:-8,stone);
   m.box(x,y+1,sign*15,x+1,y+1,sign*15,ivory);
  }
  for(let z=-9;z<=9;z+=4){m.box(12,y,z,19,y,z+1,stone);m.box(19,y+1,z,19,y+1,z+1,ivory);}
 }
 // Overlapping perpendicular wings leave four cut-back corners at the crown.
 for(let y=50;y<=58;y++){
  const color=y>=54&&y<=56?deep:ivory;
  m.box(-22,y,-6,21,y,5,stone);m.box(-7,y,-17,6,y,17,ivory);
  for(const z of [-17,17])m.box(-5,y,z,4,y,z,color);
  for(const x of [-22,21])m.box(x,y,-4,x,y,3,color);
 }
 m.box(-5,59,-8,5,60,7,stone);
}

export function kraft(m){
 m.base(33,33);
 const levels=[18,27,36,45,54];
 for(const [x,z] of [[-23,-13],[-23,12],[23,-13],[23,12],[-12,-23],[12,-23],[-12,23],[12,23]])ellipse(m,x,z,3,3,3,53,stone);
 ellipse(m,0,3,18,18,3,6,pane,.86);
 for(let y=7;y<=15;y++){
  ellipse(m,0,3,29,29,y,y,y===7||y===15?ivory:pane,y===7||y===15?.38:.91);
  ellipse(m,0,3,12,12,y,y,y===7||y===15?ivory:deep,.84);
  if(y>7&&y<15)for(let a=0;a<36;a++){
   const t=a*Math.PI/18;m.put(Math.round(28*Math.cos(t)),y,3+Math.round(28*Math.sin(t)),rim);
  }
 }
 for(const [index,y] of levels.entries()){
  m.box(-29,y,-29,29,y,29,ivory);
  for(let x=-11;x<=11;x++)for(let z=-11;z<=11;z++)if((index===0?x*x+(z-1)**2<100:Math.abs(x)<=10&&Math.abs(z)<=10))m.cut(x,y,z,x,y,z);
  if(index===4)break;
  for(const dy of [3,6]){m.box(-22,y+dy,-22,22,y+dy,22,rim);m.cut(-11,y+dy,-11,11,y+dy,11);}
  for(const s of [-1,1])for(let bay=-21;bay<=8;bay+=14){
   const near=((bay+21)/14+index+(s===1?0:1))%3===1?15:22;
   for(let x=bay;x<bay+13;x++){
    const col=(x-bay)%4===0?rim:pane;
    m.box(x,y+1,s*near,x,y+8,s*near,col);m.box(s*near,y+1,x,s*near,y+8,x,col);
   }
   if(near===15){m.box(bay+2,y+1,s*20,bay+9,y+1,s*20,green);m.tree(bay+5,y+2,s*20,3);}
  }
 }
}

export function jknd(m){
 m.base(24,12);
 for(const x of [-20,18])m.box(x,3,-1,x+2,47,1,stone);
 for(const x of [-5,3])for(const z of [-7,5])m.box(x,3,z,x+2,44,z+2,stone);
 const levels=[3,8,12,15,19,23,26,30,33,37,42];
 for(const [i,y] of levels.entries()){
  m.box(-20,y,-4,20,y,4,ivory);m.box(-5,y,-7,5,y,6,stone);
  if(i>=4)m.cut(-3,y,-1,3,y,1);
  if(i===10)break;
  const top=levels[i+1];
  for(const side of [-1,1]){
   for(const [lo,hi] of [[-18,-6],[6,18]])for(let x=lo;x<=hi;x++){
    m.box(x,y+1,4*side,x,top-1,4*side,x%4===0?rim:pane);
   }
   m.box(-18,y,2*side,18,y,2*side,stone);
   for(const x of [-18,18])m.box(x,y,-2,x,y,2,stone);
   m.box(-2,y+1,6*side,2,top-1,6*side,pane);
  }
  if(i>=4)for(let x=-4;x<=4;x++){
   const rise=Math.round((x+4)*(top-y)/8);
   m.box(x,y+Math.max(0,rise-1),-1,x,y+rise,-1,ivory);
   m.box(x,top-Math.min(top-y,rise+1),1,x,top-rise,1,stone);
  }
 }
 for(const s of [-1,1]){
  m.box(s>0?6:-17,43,-3,s>0?17:-6,43,3,green);
  for(let x=-18;x<=18;x+=6)m.box(x,43,s*4,x,47,s*4,rim);
  m.box(-18,47,s*4,18,47,s*4,rim);
 }
 for(let x=-18;x<=18;x+=6)m.box(x,47,-4,x,47,4,rim);
}

export function clio(m){
 m.base(13,14);
 const wall='#eee9df',glass='#829f9e',frame='#c3ceca',deck='#af8a6e';
 m.box(-8,3,-8,8,9,7,deep);
 for(const x of [-8,-3,3,8])m.box(x,3,8,x,9,8,frame);
 // Each window line is behind the edge of its own terrace. The end wall alternates sides.
 for(const [left,right,bottom,top,side] of [[-9,7,10,24,-1],[-7,9,25,39,1],[-8,8,40,55,-1]]){
  const pier=side<0?left:right-1;
  m.box(pier,bottom,-10,pier+1,top,11,wall);
  m.box(left,bottom,-10,right,top,-9,wall);
  m.box(left,top,-10,right,top+1,11,wall);
  for(let floor=0;floor<3;floor++){
   const y=bottom+floor*4,edge=11-floor*4,front=edge-4;
   m.box(left,y,-9,right,y,edge,wall);
   m.box(left+2,y+1,front+1,right-2,y+1,edge,deck);
   m.box(left+2,y+1,-8,right-2,y+3,front,glass);
   for(let x=left+2;x<=right-2;x+=5)m.box(x,y+1,front,x,y+3,front,frame);
  }
  m.box(left+2,bottom+12,-9,right-2,top-1,-2,glass);
 }
}

export function acro(m){
 m.base(39,35);
 const towers=[[-19,10],[7,19]];
 for(const [cx,cz] of towers){
  for(let x=-7;x<=7;x++)for(let z=-7;z<=7;z++){
   if(Math.abs(x)>2&&Math.abs(z)>2)continue;
   const h=68+(x < -2?4:z > 2?2:Math.abs(x)<=2&&Math.abs(z)<=2?5:0);
   for(let y=3;y<=h;y++){
    const angleSide=(Math.abs(x)===7||Math.abs(z)===7);
    const color=y===h||(angleSide&&(Math.abs(x)===2||Math.abs(z)===2))||x===0||z===0?ivory:y===40||y===41?stone:y%3===0?rim:deep;
    m.put(cx+x,y,cz+z,color);
   }
  }
 }
 // The office has a much broader checked facade, adjoining the lower performance venue.
 for(let y=3;y<=43;y++)for(let x=-8;x<=17;x++)for(let z=-24;z<=-13;z++)
  m.put(x,y,z,y===43||y===24?stone:((Math.floor((x+8)/2)+Math.floor((z+24)/2)+Math.floor(y/3))%2?pane:deep));
 m.box(15,3,-12,30,12,1,pane);
 for(let x=15;x<=30;x+=4)m.box(x,3,2,x,12,2,rim);
 m.box(15,13,-12,30,13,2,stone);
 m.box(-26,3,-8,13,3,0,'#b7aea2','site');
 for(const x of [-28,-15,-2,11])m.tree(x,3,-4,3);
}

export function library(m){
 m.base(22,19);
 m.box(-15,3,-12,15,24,9,stone);
 // Recesses behind the walkways reveal separate rooms and the open corner landings.
 for(const [bottom,top] of [[4,8],[13,16],[20,22]]){
  m.box(-14,bottom,-13,9,top,-13,deep);m.box(-16,bottom,-10,-16,top,4,pane);
  m.box(16,bottom,-7,16,top,8,deep);
 }
 for(const x of [-15,2,15])m.box(x,3,-14,x,24,-14,rim);
 m.box(-16,3,10,15,22,11,deep);m.box(-13,3,12,-4,7,12,pane);
 for(let y=24;y<=37;y++){
  m.box(-18,y,-14,18,y,13,y%5===0?rim:pane);
  for(let x=-18;x<=18;x+=2)m.put(x,y,13,deep);
  for(let z=-14;z<=13;z+=2)m.put(18,y,z,deep);
 }
 m.box(-18,38,-14,18,38,13,rim);m.box(-13,39,-10,4,40,5,stone);
 // Facades are unrolled in clockwise order. Shared endpoints form real corner landings.
 const corners=[[-19,15],[19,15],[19,-16],[-19,-16],[-19,15]];
 const bands=[
  [[4,4,9,11,11],[11,11,8,7,7],[7,7,4,4,6],[6,6,9,4,4]],
  [[11,11,16,12,12],[12,12,16,16,17],[17,17,14,11,11],[11,11,15,11,11]],
  [[21,21,16,20,20],[20,20,20,17,17],[17,17,21,22,22],[22,22,19,21,21]]
 ];
 const rails=[];
 for(let face=0;face<4;face++){
  const [x0,z0]=corners[face],[x1,z1]=corners[face+1],length=Math.abs(x1-x0)+Math.abs(z1-z0);
  for(let i=0;i<=length;i++){
   const t=i/length,x=Math.round(x0+(x1-x0)*t),z=Math.round(z0+(z1-z0)*t);
   for(const band of bands){
    const points=band[face],u=t*4,seg=Math.min(3,Math.floor(u));
    const y=Math.round(points[seg]+(points[seg+1]-points[seg])*(u-seg));
    const innerX=face===1?15:face===3?-15:x,innerZ=face===0?9:face===2?-12:z;
    m.box(Math.min(innerX,x),y-1,Math.min(innerZ,z),Math.max(innerX,x),y-1,Math.max(innerZ,z),stone);
    rails.push([x,y,z]);
   }
  }
 }
 for(const [x,y,z] of rails){m.put(x,y,z,ivory);m.put(x,y+1,z,ivory);}
 for(let z=-14;z<=13;z+=3)for(let y=24;y<=37;y++)m.put(-18,y,z,deep);
 for(let x=-18;x<=18;x+=3)for(let y=24;y<=37;y++)m.put(x,y,-14,deep);
}

