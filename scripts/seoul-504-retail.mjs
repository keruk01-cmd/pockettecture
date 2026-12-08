const ivory='#d8d2ca', stone='#aeaaa6', glass='#3a6475';
function mokdong(m){
 m.pitch=1.4;
 m.box(-20,0,-12,17,21,11,ivory);
 // The projecting corner portal is seen obliquely in the operator's photograph.
 for(let x=-20;x<=17;x++)for(let z=-12;z<=11;z++){
   if(x+z>17)m.cut(x,0,z,x,23,z);
 }
 for(let x=-17;x<=3;x+=4){
   m.box(x,3,12,x,14,12,stone);m.put(x+1,15,12,stone);
   m.put(x+2,15,12,stone);m.put(x+3,14,12,stone);
   m.box(x+1,13,11,x+2,14,11,glass);
 }
 m.box(-18,17,11,4,18,11,glass);m.box(-20,19,12,5,19,12,stone);
 for(let x=6;x<=17;x++){
   const z=17-x;
   m.box(x,0,z,x,23,z+1,ivory);
   if(x>8&&x<15)m.box(x,11,z+1,x,17,z+1,'#a88957');
   m.box(x,0,z+1,x,4,z+2,glass);
   m.box(x,5,z+1,x,5+Math.max(0,3-Math.floor(Math.abs(x-11.5)/1.8)),z+3,ivory);
   if(x===7||x===16)m.box(x,0,z+3,x,5,z+3,stone);
 }
 m.box(-20,22,-12,4,22,11,stone);
}
function cheonho(m){
 m.pitch=1.45;
 m.box(-23,0,-13,17,25,7,'#b7b5bc');
 m.box(-23,0,-13,17,4,7,'#958779');
 m.box(-9,0,-8,10,32,10,'#cac8c7');
 for(const cx of [-9,10])for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++){
   if(dx*dx+dz*dz>17)continue;
   m.box(cx+dx,0,9+dz,cx+dx,30,9+dz,(dx+dz)%3===0?'#305669':'#184559');
   for(let y=4;y<=29;y+=4)m.put(cx+dx,y,9+dz,'#416478');
   m.box(cx+dx,31,9+dz,cx+dx,32,9+dz,stone);
 }
 for(const [x,w,h,z] of [[-22,9,21,8],[-4,9,30,11],[15,2,24,8]]){
   m.box(x,h-3,z,x+w,h,z,'#574f49');
   for(let y=h-3;y<=h;y+=2)m.box(x,y,z+1,x+w,y,z+1,'#caaa72');
 }
 m.box(-4,3,11,4,20,11,'#678d96');m.box(-20,4,8,-14,13,8,'#64828d');
}
function gasan(m){
 m.pitch=1.25;
 m.box(-18,0,-12,17,15,11,'#c8c8c1');
 m.box(-18,0,-12,-13,20,12,'#94644d');
 for(let x=-18;x<-12;x+=2)m.box(x,1,12,x,19,12,'#735040');
 m.box(-12,17,-12,0,18,8,'#d6d4c9');m.box(-12,15,9,0,16,10,'#83a1a8');
 for(let x=-11;x<=16;x++)for(let y=1;y<=14;y++)if((x+y+20)%4===0)m.put(x,y,12,'#dfdfd6');
 for(let x of [-10,0,10])m.box(x,2,12,x+5,10,12,'#60727a');
 // Upper glazed volume rises behind the low retail podium.
 for(let x=0;x<=16;x++){
   const z=2-Math.round(2*Math.sin(Math.PI*x/16));
   m.box(x,16,-11,x,35,z,glass);
   m.box(x,16,z,x,35,z,(x%3===0)?'#80999f':'#9fb0b2');
   for(let y=18;y<=35;y+=3)m.put(x,y,z,'#809597');
 }
}
const branches=[
 ['BLD-0316','B00142000','8b29c131d8cc4e8787576fcc65c00ae2','절각 모서리의 박공 현관, 아치형 벽감과 수평 띠창',mokdong],
 ['BLD-0497','B00126000','57d213753937486eaf1e4fb9a601a8be','양쪽 청색 원통형 유리 입면과 중앙 광고면, 상부 루버',cheonho],
 ['BLD-0369','B00171000','35b9d132eed3468fb03526bdcecf385c','저층 판매동의 적갈색 세로 패널·밝은 요철 외피, 뒤로 물러난 유리 매스',gasan]
];
export const retailStudies=Object.fromEntries(branches.map(([id,code,picture,description,build])=>{
 const url='https://www.ehyundai.com/newPortal/'+(id==='BLD-0369'?'outlet/':'')+'DP/DP000000_V.do?branchCd='+code;
 const streetUrl=({'BLD-0316':'https://map.kakao.com/?panoid=1212966219&pan=0&tilt=8&zoom=0&map_attribute=ROADVIEW','BLD-0497':'https://map.kakao.com/?panoid=1211637394&pan=0&tilt=8&zoom=0&map_attribute=ROADVIEW'})[id];
 return [id,[description,build,{streetUrl,sources:[url],photoUrl:'https://www.ehyundai.com/attachfiles/branch/'+picture+'.png',reviewStatus:'운영사 지점 전경 대조 · '+description}]];
}));
function nowon(m){
 m.pitch=1.45;
 const wall='#cdc6be',blue='#7b9ea5';
 m.box(-20,0,-12,20,24,4,wall);
 for(let x=-20;x<=20;x++){
   const span=Math.abs(x),z=span<11?7+Math.round(4*Math.sqrt(1-(x/11)**2)):4;
   m.box(x,0,4,x,24,z,span<11?blue:wall);
   if(span<11)for(let y=2;y<=24;y+=2)m.put(x,y,z,'#4d626c');
   if(span>=11&&span<=12)m.box(x,0,5,x,25,5,'#557987');
   if(span>12&&span%5===0)m.box(x,1,5,x,22,5,'#aa998b');
   if(span<=10)m.put(x,25,z,'#77756f');
   if(span<5)m.box(x,5,z,x,13,z+1,'#96849a');
 }
 m.box(-10,3,10,10,3,13,stone);
}
function konkuk(m){
 m.pitch=1.5;
 const tan='#b5ac94',panel='#c4bda7',frame='#545957';
 m.box(-21,0,-11,18,25,11,tan);
 // The north atrium projects from the retail block. A diagonal edge frames its lower glazing.
 for(let x=-18;x<=2;x++){
   const h=Math.max(6,22-Math.floor((x+18)*.55));
   m.box(x,1,12,x,h,15,'#659198');
   m.box(x,h+1,12,x,h+1,15,panel);
   if((x+18)%4===0)m.box(x,1,15,x,h,15,frame);
   for(let y=4;y<h;y+=4)m.put(x,y,15,frame);
 }
 for(let x of [7,13]){m.box(x,1,11,x+2,6,11,frame);m.box(x,7,11,x+2,7,11,'#794841');}
 for(let y=3;y<=23;y+=2)m.box(14,y,-12,18,y,-12,frame);
 m.box(-19,26,-9,15,26,9,panel);
}
retailStudies['BLD-0243']=['밝은 양 날개를 연결하는 볼록한 중앙 커튼월과 촘촘한 수평 프레임',nowon,{sources:['https://www.srtimes.kr/news/articleView.html?idxno=209057'],photoUrl:'https://cdn.srtimes.kr/news/photo/202608/209057_213994_4239.jpg',streetUrl:'https://map.kakao.com/?panoid=1211775210&pan=0&tilt=8&zoom=0&map_attribute=ROADVIEW',reviewStatus:'2026년 재개장 전경 및 상계동 측면 로드뷰 대조'}];
retailStudies['BLD-0133']=['북측 유리 아트리움, 저층의 경사진 개구부와 측면 루버',konkuk,{sources:['https://gd.kidp.or.kr/product/product_view.asp?idx=10661&page=9&pg=02&schYear=2009','https://map.kakao.com/?panoid=1212042849&pan=0&tilt=8&zoom=0&map_attribute=ROADVIEW'],streetUrl:'https://map.kakao.com/?panoid=1212046434&pan=270&tilt=8&zoom=0&map_attribute=ROADVIEW',reviewStatus:'백화점동 설계 설명과 자양동 두 방향 로드뷰 대조'}];

function gocheok(m) {
  m.pitch = 1.35;
  m.box(-32, 0, -11, 31, 8, 8, '#c8bba6');
  m.box(-32, 0, 9, 31, 2, 9, '#645e51');
  m.box(-32, 3, 9, 31, 9, 10, '#555458');
  for (let x = -32; x <= 31; x += 2) {
    const entry = x >= 8 && x <= 23;
    m.box(x, 3, 11, x, entry ? 8 : 10, 11, entry ? '#927d62' : '#dededa');
  }
  for (const [x, y] of [[-27,4],[-19,7],[-9,5]]) {
    m.box(x, y, 11, x+4, y+2, 12, '#575657');
    m.box(x+1, y+1, 12, x+3, y+1, 12, '#968f7b');
  }
  for (let x = -32; x <= 31; x+=8) m.box(x,0,10,x,2,10,'#c8bba6');
}

function gangnam(m) {
  m.pitch = 1.7;
  const stone = '#bc9390', glass = '#728a94';
  m.box(-16,0,-23,14,22,15,glass);
  m.box(-15,0,-22,13,24,-12,'#d2c6bc');
  for(let y=6;y<24;y+=3) m.box(14,y,-22,14,y,-12,glass);
  for(const [left,right,back,front,top] of [[-18,-10,5,17,30],[0,16,4,18,34],[8,17,-13,-6,27]]) {
    m.box(left,0,back,right,top,front,stone);
    for(let x=left+1;x<right;x+=3) m.box(x,top-3,front,x,top-2,front,'#60595a');
    for(let z=back+1;z<front;z+=3) m.box(right,top-3,z,right,top-2,z,'#60595a');
  }
  for(let x=-9;x<0;x++) {
    const z = 16 + Math.round(2*Math.sin(Math.PI*(x+9)/8));
    m.box(x,14,15,x,21,z,'#93a9ae');
  }
  m.box(17,0,-12,20,8,4,stone);
  for(let z=-6;z<=0;z++) {
    const h=7+Math.round(2*Math.sin(Math.PI*(z+6)/6));
    m.box(18,h,z,23,h,z,'#94a6ac');
  }
}

retailStudies['BLD-0352']=['2층 판매동의 긴 수직 핀과 후퇴한 출입구, 높이가 엇갈린 개구부',gocheok,{
  sources:['https://www.mk.co.kr/news/business/10575218','https://www.asiatoday.co.kr/kn/view.php?key=20230630010016354'],
  photoUrl:'https://pimg.mk.co.kr/news/cms/202212/20/news-p.v1.20221220.0e68f8c9d370499aa4c4bada63144950.jpg',
  reviewStatus:'고척점 도로측 전경 대조 · 지상 판매동 범위'
}];
retailStudies['BLD-0445']=['높이가 다른 분홍 석재 매스, 그 사이 돌출 유리면과 측면 아치 캐노피',gangnam,{
  sources:['https://www.hankyung.com/amp/202312200565i','https://news.bizwatch.co.kr/article/consumer/2020/01/15/0021'],
  photoUrl:'https://img.hankyung.com/photo/202312/01.35383953.1.jpg',
  reviewStatus:'센트럴시티 교차로측 전경 대조 · 백화점동 범위'
}];
