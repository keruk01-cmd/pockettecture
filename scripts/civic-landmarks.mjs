// Exterior massing studies. Grid coordinates express relative proportions in the source views.
const stone='#cbc6b8', pale='#e7e2d4', shadow='#545957', glass='#71959b', lawn='#899870', path='#c7c4b4';
function steps(m,x0,x1,z,levels,y=1,run=1,color=pale){
 for(let i=0;i<levels;i++)m.box(x0,y,z-i*run,x1,y+i,z-i*run+run-1,color,'site');
}
function terrace(m,w,d){
 m.box(-w,0,-d,w,0,d,'#aaa392','site');m.box(-w,1,-d,w,1,d,path,'site');
}
function library(m){
 terrace(m,43,20);
 // Flat publicly accessible roof and recessed rear court, flanked by short side returns.
 m.box(-37,2,-6,37,18,7,'#b9b5aa');
 for(const x of [-37,24])m.box(x,2,-14,x+13,18,5,'#bbb8ae');
 for(const y of [4,16,18])m.box(-38,y,-6,38,y,8,y===16?'#aaa79e':pale);
 for(let x=-34;x<37;x+=4){
  for(const y of [5,10,14])m.box(x,y,8,x+1,y+(y===14?1:3),8,'#566d72');
  if(Math.abs(x)>6)m.box(x-1,5,8,x-1,16,8,'#d4d0c4');
 }
 for(const sign of [-1,1]){
  const x=sign*37;for(let z=-12;z<=3;z+=4)for(const y of [5,10,14])m.box(x,y,z,x,y+(y===14?1:3),z+1,shadow);
  m.box(sign*30-5,19,-11,sign*30+5,19,4,lawn,'landscape');
 }
 m.box(-9,2,7,9,20,9,stone);m.box(-6,3,10,6,8,10,'#775d43');
 for(const x of [-6,-2,2,6])m.box(x,4,10,x,8,10,'#b2986c');
 for(const x of [-6,-2,2,6])m.box(x,10,10,x+1,17,10,'#526973');
 m.box(-9,18,10,9,19,10,pale);m.box(-5,20,5,5,22,10,stone);
 for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)if(x*x+y*y<=5)m.put(x,21+y,11,x*x+y*y>2?'#a48d62':'#324451');
 m.put(0,22,12,pale);m.put(1,21,12,pale);
 for(let x=-6;x<=6;x++)for(let z=-4;z<=5;z++){const r=(x/6.5)**2+((z-.5)/5.3)**2;if(r<1)m.box(x,19,z,x,20+Math.round(4*Math.sqrt(1-r)),z,'#637e76');}
 for(const x of [-25,15])m.box(x,19,-3,x+10,19,3,lawn,'landscape');
 steps(m,-8,8,16,4);
}
function cityHall(m){
 terrace(m,43,23);
 // A shadowed foyer, a convex glass belly, and the broad, thin overhanging eave.
 for(let x=-39;x<=39;x++){
  const u=x/39,end=Math.abs(u)**3,crest=30+Math.round(5*Math.cos(1.9*u-.65)-3*end);
  const rear=-16+Math.round(5*end);
  for(let y=2;y<=crest;y++){
   const t=(y-2)/(crest-2),belly=6.2*Math.exp(-((t-.38)**2)/.047);
   const front=Math.round(1.5+belly+15*t**4-2.6*u+2*Math.cos(3*u)-4*end);
   const facade=t<.12?'#36525a':(x+y)%11===0||(x-y+99)%11===0?'#607a7e':(x+Math.floor(y/4))%5===0?'#8aa9a8':'#73989e';
   m.box(x,y,rear,x,y,front-1,y===crest?'#c0c6c2':'#a8ada8');m.put(x,y,front,facade);
   if(Math.abs(x)===39)for(let z=rear;z<front;z++)m.put(x,y,z,((z-1)/6)**2+((y-crest*.57)/5)**2<1?'#455c61':(z+y)%13===0?'#c9ccc5':'#a5aaa5');
  }
  // The glazing rolls over the brow into a short skylight before the opaque rear roof.
  for(let z=rear;z<=17-3*u-4*end;z++){
   const y=crest+Math.round(2.8*Math.sin(Math.PI*(z-rear)/37));
   m.box(x,crest-1,z,x,y,z,z<3?'#bcc1bc':(x+z)%8===0?'#d0d3c9':'#86a5a6');
  }
 }
 for(const start of [-23,-8,7,21])for(let x=start;x<=start+7;x++)for(let z=-10;z<=-7;z++){let y=44;while(y>2&&!m.cells.has([x,y,z].join(',')))y--;m.put(x,y+1,z,'#586e76');}
}
function seosomun(m){
 const brick='#955844',deep='#70443b';
 terrace(m,36,26);
 // A park at street level; the square void and descending approach expose the brick rooms.
 for(let x=-34;x<=34;x++)for(let z=-24;z<=24;z++){
  const court=x>=-19&&x<=-4&&z>=-10&&z<=5,patio=x>=6&&x<=18&&z>=-9&&z<=-1;
  const ramp=x>=-3&&x<=27&&z>=5&&z<=9;
  const level=ramp?2+Math.floor((x+3)/3.4):court||patio?2:11;
  m.box(x,2,z,x,level,z,brick);
  const walk=Math.abs(z-14)<=1||Math.abs(x+25)<=1||Math.abs(z+16)<=1||Math.abs(x-22)<=1;
  m.put(x,level,z,court||patio||ramp?'#ad7962':walk?path:lawn,'site');
  if(court&&(x===-19||z===-10||x===-4&&z<3))m.box(x,3,z,x,13,z,deep);
 }
 for(const x of [-28,-21,-13,-5,4,13,21,28]){m.tree(x,12,-20,3);if(x>0)m.tree(x,12,18,3);}
 for(const z of [-10,-2,7,16])m.tree(-30,12,z,3);
 m.box(2,12,-10,4,14,-1,brick);m.box(17,12,-11,19,14,-1,brick);
}
function museum(m){
 terrace(m,65,27);
 // The east exhibition wing carries a lintel over the civic opening. Its glazed
 // lower promenade peels away from the long stone wall toward the reflecting pool.
 m.box(-60,2,-15,-26,13,6,stone);m.box(-26,2,-18,-21,12,1,'#bdbaae');
 m.box(-4,2,-18,60,15,6,'#c2bdae');
 for(let x=-4;x<=60;x++){
  const front=7+Math.round(2*Math.sin((x+4)*Math.PI/64));
  m.box(x,3,7,x,7,front+1,x%4===0?'#727f7b':'#91a5a1');
  m.put(x,8,front+1,pale);m.put(x,13,7,'#a7a79b');
 }
 for(let x=-60;x<=61;x++){
  const y=x< -26?14:16+Math.round(1.5*(x+26)/87);
  const tip=x>=-25&&x<1?12:8;
  m.box(x,y-1,-18,x,y,tip,'#d8d4c6');
  m.box(x,y,-17,x,y,tip-1,'#babcb0');
 }
 for(let x=-57;x<-27;x+=4)m.box(x,7,7,x+2,10,7,shadow);
 m.box(-25,14,-17,-4,15,-14,stone);m.box(55,16,-13,59,17,-6,'#b8b8ac');
 // Low stairs form the floor of the frame; sky and scenery remain visible through it.
 for(let z=-17;z<=10;z++)m.box(-24,2,z,-5,4,z,path,'site');
 steps(m,-24,-5,16,4);
 for(let x=-8;x<=50;x++)for(let z=13;z<=26;z++)if(((x-22)/29)**2+((z-23)/10)**2<1)m.put(x,1,z,'#87a7a2','site');
}
function warMemorial(m){
 terrace(m,48,34);m.box(-36,2,-20,36,16,-4,'#c6c3b7');
 for(const sign of [-1,1]){
  const a=sign<0?-36:10,b=sign<0?-10:36;
  m.box(a,17,-20,b,17,-4,pale);m.box(a+2,18,-19,b-2,18,-8,'#a7a89e');
  for(let x=a+1;x<b;x+=3){m.box(x,7,-3,x+1,12,-3,shadow);m.box(x,15,-3,x+1,15,-3,'#798582');}
  const cx=sign*39;m.box(cx-3,2,-12,cx+3,8,24,stone);m.cut(cx-3,3,-6,cx+3,7,22);
  for(let z=-6;z<=24;z+=4)for(const x of [cx-3,cx+3])m.box(x,2,z,x,8,z,pale);
  m.box(cx-4,9,-12,cx+4,9,25,pale);m.box(cx-2,10,-10,cx+2,10,23,'#a6aaa1');
 }
 m.box(-10,3,-21,10,20,-1,pale);m.box(-5,6,0,5,13,0,'#46626a');m.box(-7,14,-1,7,14,2,'#72928d');
 for(let x=-7;x<=7;x++)for(let z=-6;z<=6;z++){const r=(x/7.5)**2+(z/6.5)**2;if(r<=1)m.box(x,21,z-10,x,21+Math.round(3*Math.sqrt(1-r)),z-10,'#b5afa3');}
 steps(m,-13,13,12,8);m.box(-30,2,17,30,2,26,'#b4b09f','site');
}
function baekbeom(m){
 terrace(m,35,21);
 m.box(-29,3,-15,28,8,4,'#a4a59a');m.box(-26,8,-14,27,17,3,'#d2cec3');
 m.box(-26,6,4,26,14,4,'#566b6c');
 for(let x=-24;x<=24;x+=4)m.box(x,6,5,x,14,5,'#aab1a8');
 // The granite gallery floats above a deep column porch along the approach.
 m.box(-29,15,4,28,17,9,pale);m.box(-28,18,-13,27,18,8,'#c4c5bb');
 for(let x=-24;x<=16;x+=5)m.box(x,3,8,x+1,14,9,'#e0ded3');
 m.box(19,3,4,28,15,8,'#c9c8be');
 for(let z=-12;z<4;z+=3)m.box(28,6,z,28,13,z,'#aaa9a1');
 m.box(-32,2,12,30,2,18,path,'site');steps(m,-17,17,17,5);m.box(8,3,17,30,5,18,stone,'site');
}
function upcycling(m){
 terrace(m,38,25);
 m.box(-32,3,-15,32,8,6,'#8b9089');m.box(-31,5,7,29,8,7,'#59767e');
 // Short dark workshop block, vertical circulation core and offset pale overhead link.
 m.box(-32,8,-14,-14,21,5,'#535f61');m.box(-13,3,-13,-6,24,4,'#465357');
 m.box(-6,13,-9,11,19,6,'#d7d5c9');m.box(12,9,-15,33,22,9,'#556165');
 for(let x=-30;x<=-16;x+=2)m.box(x,16,6,x,19,6,'#84908d');
 for(let x=-4;x<=10;x+=3)m.box(x,14,7,x,18,7,'#5d7275');
 for(let x=14;x<=31;x+=3){const y=12+Math.abs(x%4);m.box(x,y,10,x+1,y+2,10,'#81999c');}
 m.box(-4,3,4,-3,12,5,'#adb1a6');m.box(8,3,4,9,12,5,'#adb1a6');
 steps(m,-29,20,20,8);m.box(22,2,12,32,4,19,'#9b9f92','site');
}
function ecc(m){
 terrace(m,24,49);
 for(let z=-44;z<=44;z++){
  const t=(z+44)/88,top=10+Math.round(3*Math.sin(t*Math.PI)),floor=z< -22?2+Math.floor((-22-z)/2.4):z>7?2+Math.floor((z-7)/4.6):2;
  for(const sign of [-1,1])for(let j=6;j<=22;j++){
   const x=sign*j,y=top-Math.round(3*((j-6)/16)**1.4);
   m.box(x,2,z,x,y,z,stone);m.put(x,y,z,(j===12||j===18)&&z%25<12?path:'#809573','landscape');
   if(j===6)for(let l=floor+1;l<y;l++)m.put(x,l,z,z%3===0?'#b9c3bd':l===6||l===10?'#597079':'#7f9d9f');
  }
  m.box(-5,2,z,5,floor,z,z< -22?'#c2bdb1':'#d3cfc3','site');
 }
}
export const civicStudies=[
 [5,library,1.35,'화강석 대칭 입면의 세로 창, 중앙 시계와 낮은 녹청색 돔, 뒤쪽 옥상정원','https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=4411100520000&ctptUid=13898859679969301209','https://triple.guide/attractions/b8f5e190-62e8-4219-883d-52b8c75ea308'],
 [6,cityHall,1.8,'중앙에서 불룩해지는 유리 외피와 깊은 처마, 양끝의 절곡면 및 후면 지붕','https://www.archdaily.com/457570/seoul-new-city-hall-iarc-architects'],
 [8,seosomun,1.95,'공원 지면 아래 붉은 벽돌 하늘광장과 선큰 마당, 지상에서 내려가는 진입로','https://vmspace.com/eng/project/project_view.html?base_seq=NzY5&page=29','https://english.seoul.go.kr/seosomun-shrine-history-museum/'],
 [9,museum,3.2,'긴 동측 전시동과 서측 시설 사이 열린마당, 연속 지붕과 거울못','https://www.museum.go.kr/ENG/contents/E0605010000.do','https://data.si.re.kr/photo/06U00502Dc12000'],
 [11,warMemorial,2.55,'중앙 기념홀과 대칭 전시동, 양측 기둥 회랑과 넓은 기념광장','https://www.mdpi.com/2075-5309/14/3/590','https://v.daum.net/v/20231230142429647'],
 [12,baekbeom,1.5,'밝은 석재 전시동과 전면 독립 기둥, 뒤로 물린 유리 입구와 진입마당','https://mediahub.seoul.go.kr/archives/1223703','https://masilwide.smilecast.co.kr/Image/backissues/V35-375.compressed.pdf#page=72'],
 [14,upcycling,1.7,'어두운 작업동과 수직 코어, 비워진 하부를 잇는 밝은 연결동과 계단광장','https://chinese.seoul.go.kr/wp-content/uploads/2024/04/Seoul-Design-Unlimited-Challenge.pdf#page=17'],
 [17,ecc,2.4,'두 녹화 지붕 사이의 긴 계곡, 마주 보는 유리 입면과 한쪽 끝의 대계단','https://arquitecturaviva.com/works/universidad-femenina-ewha-7','https://www.gooood.cn/ewha-university-building-by-dominique-perrault-architect.htm']
];
