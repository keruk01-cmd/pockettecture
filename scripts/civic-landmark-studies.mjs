import {VoxelModel} from './seoul-study-models.mjs';
const stone='#c6c4b9',light='#d6d6cb',brick='#996f62',glass='#78989e',timber='#977758',slate='#697675';
function study(n,pitch,w,d){
  const m=new VoxelModel('PT-'+n,'PT-'+n,'Seoul architecture study '+n,pitch,'');
  m.base(w,d);return m;
}
function panes(m,x0,x1,y0,y1,z,spacing,frame=stone){
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
    const opaque=(x-x0)%spacing===0||(y-y0)%4===3;
    m.put(x,y,z,opaque?frame:glass,opaque?'building':'glass');
  }
}
function gable(m,x0,x1,z0,z1,base,color,alongX=true){
  const lo=alongX?z0:x0,hi=alongX?z1:x1;
  for(let p=lo;p<=hi;p++){
    const h=Math.round(Math.min(p-lo,hi-p)*.4);
    if(alongX)m.box(x0,base,p,x1,base+h,p,color);
    else m.box(p,base,z0,p,base+h,z1,color);
  }
}
function catholicChurch(){
  const m=study(253,.68,26,19);
  m.box(-17,3,-11,9,18,6,brick);
  for(let z=-12;z<=7;z++)m.box(-18,19,z,10,19+Math.round((7-z)*.17),z,'#726762');
  m.box(-17,3,7,-5,11,11,stone);
  panes(m,-17,-5,9,11,12,5,'#7a8c82');
  // The masonry tower has a round end and narrow vertical slits.
  for(let x=4;x<=14;x++)for(let z=4;z<=14;z++)if(Math.hypot(x-9,z-9)<5.4)
    for(let y=3;y<=27;y++)if(!(x===9&&z>=13&&y>20&&y<26))m.put(x,y,z,'#86645e');
  for(let x=-1;x<=6;x+=3)m.box(x,11,7,x,15,7,'#565f5d');
  return m;
}
function publicTower(){
  const m=study(271,1.7,30,22);
  m.box(-18,3,-11,7,45,1,light);
  panes(m,-18,7,5,44,2,3,'#bdc1bb');
  for(const x of [-18,7])for(let z=-11;z<=1;z++)for(let y=5;y<45;y++)
    m.put(x,y,z,(z+11)%3===0?'#d3d6cc':'#668690');
  for(const [l,r,b,h,z] of [[-25,-7,3,17,12],[8,25,3,12,4]]){
    m.box(l,b,-7,r,h,z,light);
    for(let y=b+2;y<h;y+=4)m.box(l,y,z+1,r,y+1,z+1,'#627d81','glass');
  }
  m.box(-6,3,-3,7,9,4,'#afbbb6');panes(m,-6,7,3,8,5,5);
  return m;
}
function memorial(){
  const m=study(328,1,24,17);
  m.box(-17,3,-9,17,14,4,light);
  panes(m,-15,15,4,12,5,6,'#b8bab3');
  m.box(-20,15,-11,20,16,11,'#c6c8c0');
  for(const x of [-18,-10,-2,7,16])m.box(x,4,8,x+1,14,9,light);
  for(let z=10;z<=14;z++)m.box(-19,3,z,19,3+Math.floor((14-z)/2),z,'#b8b5a9','site');
  return m;
}
function cyberCampus(){
  const m=study(343,1.2,30,22);
  for(const [l,r,z,h] of [[-24,7,7,19],[4,23,1,28]]){
    m.box(l,3,-13,r,h,z,light);
    for(let x=l+2;x<r-1;x+=3)for(let y=5;y<h-1;y+=4)m.box(x,y,z+1,x,y+2,z+1,'#648288');
    for(let k=-10;k<z;k+=3)for(let y=5;y<h-1;y+=4)m.put(r,y,k,'#6c8585');
  }
  m.box(-12,3,8,3,5,13,'#bebdb0','site');return m;
}
function armyMuseum(){
  const m=study(359,1.2,32,21);
  // Public museum exterior only. Round gallery and rectilinear wing meet over a recessed base.
  m.box(-12,3,-5,20,8,5,'#98958a');
  for(const [x,z] of [[-23,-4],[-23,4],[-12,-7],[-12,7]])m.box(x,3,z,x+1,8,z+1,stone);
  for(let x=-28;x<=-4;x++)for(let z=-12;z<=12;z++)
    if(Math.hypot(x+16,z)<12)m.box(x,9,z,x,18,z,'#bab7ac');
  m.box(-9,8,-8,24,18,8,stone);
  for(let x=-6;x<=22;x++)m.put(x,19,8,'#b8b9ad');
  for(let x=1;x<=16;x++)for(let y=8;y<=12;y++)m.put(x,y,8,(x%5===0?'#929389':'#697b7a'));
  m.cut(8,3,4,16,7,8);return m;
}
function magokHall(){
  const m=study(425,1.7,31,21);
  m.box(-22,3,-11,21,24,7,'#b5bbb7');
  panes(m,-22,21,5,22,8,3,'#c5c7bc');
  m.box(-24,11,7,22,13,11,stone);
  m.cut(-17,3,5,-7,10,8);panes(m,-17,-7,4,9,4,4);
  m.box(-19,25,-10,15,30,0,'#b8bcb5');panes(m,-19,15,25,29,1,3);
  m.box(-25,31,-13,24,32,7,'#d3d3c7');
  return m;
}
function flourMill(){
  const m=study(471,1.3,36,26);
  m.box(-14,3,-16,11,22,-6,'#d4cdc0');
  for(let y=5;y<=21;y+=4)for(let x=-12;x<=10;x+=4)m.put(x,y,-5,'#626963');
  m.box(12,3,-16,20,24,-6,'#c6b99e');m.box(11,25,-17,21,25,-5,'#8899a1');
  for(const [cx,cz] of [[-29,-11],[-23,-11],[-17,-11]])for(let x=cx-3;x<=cx+3;x++)for(let z=cz-3;z<=cz+3;z++){
    if((x-cx)**2+(z-cz)**2<=9)m.box(x,3,z,x,17,z,'#a2b4ab');
  }
  for(const [l,r,b,t,along] of [[-29,-20,-3,16,false],[18,26,-1,19,false],[-13,12,15,20,true]]){
    m.box(l,3,b,r,7,t,'#986f60');gable(m,l-1,r+1,b-1,t+1,8,'#747c78',along);
  }
  return m;
}
const marketSpecs=[
  [313,16,7,13,'#64869e','portal','중랑동부시장 동측 진입부의 파란 아치 표지와 열린 상가 사이 통로','https://place.map.kakao.com/7838147'],
  [397,18,6,10,'#a0a194','open','모래내시장 먹자골목의 좁은 노면과 높이가 다른 양쪽 점포열','https://place.map.kakao.com/1214125139'],
  [406,23,6,12,'#b3b7a3','roof','망원시장의 연속 아케이드와 입구 양쪽 상가의 실내외 경계','https://www.mangwonmarket.com/'],
  [486,20,8,11,'#858e8c','open','남성사계시장 노천 통로와 양쪽에서 안으로 돌출된 차양','https://place.map.kakao.com/627492949'],
  [501,19,5,11,'#a7beb6','roof','신원시장 골목 상부의 채광 지붕과 끝까지 열리는 보행로','https://place.map.kakao.com/12656890']
];
function market([n,length,width,height,canopy,cover]){
  const m=study(n,.85,width+11,length+5);
  for(const side of [-1,1])for(let z=-length;z<=length;z++){
    const inside=side*(width+1),outside=side*(width+7);
    const y=height+((side>0&&z>0)||(side<0&&z< -length*.4)?3:0);
    m.box(Math.min(inside,outside),3,z,Math.max(inside,outside),y,z,side<0?'#b4aaa0':'#b5afa3');
    for(let k=4;k<=7;k++)m.put(inside,k,z,z%6===0?'#a8a498':'#778784');
    m.put(inside-side,8,z,canopy);
  }
  if(cover==='roof'){
    for(let x=-width;x<=width;x++){
      const top=height+2+Math.round(3*(1-(x/width)**2));
      for(let z=-length;z<=length;z++)m.put(x,top,z,z%7===0?'#818e8e':canopy,z%7===0?'building':'glass');
      for(const z of [-length,length])m.put(x,top-1,z,'#879b95');
    }
  }
  if(cover==='portal'){
    for(const x of [-width,width])m.box(x,3,length,x,height+1,length+1,'#a8b0ac');
    for(let x=-width;x<=width;x++)m.box(x,height+1,length,x,height+3+Math.round(1-x*x/(width*width)),length+1,canopy);
  }
  return m;
}
export function architecturalStudies(){
  const rows=[
    [catholicChurch(),'왜고개 국군중앙성당의 벽돌 몸체와 길게 선 둥근 탑을 비교하세요.','https://maria.catholic.or.kr/sa_ho/list/view.asp?Orggubun=71&ctxtOrgCode=71&ctxtOrgNum=2294&menugubun=holyplace'],
    [publicTower(),'자양동 통합청사의 18층 본관과 서로 다른 높이의 저층 공공시설을 비교하세요.','https://gwangjin.newstool.co.kr/pdf/gwangjin_202505.pdf#page=20'],
    [memorial(),'기념관 정면의 독립 기둥과 그 뒤로 물러난 유리 입구를 비교하세요.','https://www.mpva.go.kr/419/contents.do?key=312'],
    [cyberCampus(),'본관의 하얀 두 날개와 높이가 바뀌는 옥상선을 확인하세요.','https://www.iscu.ac.kr/05_campuslife/03_02_01_educampus.asp'],
    [armyMuseum(),'김중업의 박물관에서 원형 전시동과 긴 전시 날개가 낮은 받침 위에서 만나는 부분입니다.','https://www.aurum.re.kr/Bits/BuildingDoc.aspx?num=183'],
    [magokHall(),'2026년 마곡 통합신청사의 넓은 상부 지붕과 뒤로 물러난 최상층입니다.','https://m.go.seoul.co.kr/news/publicnews/seoul_local/place_seoul/2026/11/10/20261110019004'],
    [flourMill(),'서울시 2018년 사진 기준. 제분동 옆 저장 사일로, 박공지붕 창고와 작업마당을 비교하세요.','https://mediahub.seoul.go.kr/archives/1192242']
  ];
  for(const spec of marketSpecs)rows.push([market(spec),spec[6]+'를 담은 진입 구간 시안입니다. 전체 시장의 범위는 후속 대조 대상입니다.',spec[7]]);
  return rows.map(([model,note,reference])=>({model,note,reference}));
}

