import {retailStudies} from './seoul-504-retail.mjs';
import {museumStudies} from './seoul-504-museums.mjs';
import {civicStudies} from './seoul-504-civic.mjs';
import {housingStudies} from './seoul-504-housing.mjs';
import {P} from './seoul-study-models.mjs';

const red='#96503d', timber='#94683f', tile='#4b555a', granite='#cecac2', window='#47616a';

function stairStreet(m){
 m.pitch=.32;
 // Four rows of narrow windows follow the setbacks. The stair runs outside the street wall.
 for(let x=-11;x<=12;x++){
   const height=x<-2?34:x<3?26:x<7?18:10;
   m.box(x,0,-6,x,height,2,red);
   const step=x+11;
   m.box(x,0,3,x,step,6,'#bcbaaf');
   m.box(x,step+1,3,x,step+1,6,red);
   if(x%3===0)m.box(x,step+2,6,x,step+4,6,'#724f41');
   m.put(x,step+5,6,'#875644');
 }
 for(let level=0;level<4;level++){
   const count=level===3?2:level===2?3:4;
   for(let k=0;k<count;k++)m.box(-9+k*3,5+level*7,2,-9+k*3,9+level*7,2,window);
 }
 // Circular perforation in the freestanding parapet.
 m.cut(-4,31,-6,-3,32,2);
 m.box(7,1,6,9,5,6,window);
}
function kyunghee(m){
 m.pitch=.92;
 m.box(-32,2,-7,32,16,3,granite);
 for(let x=-31;x<=31;x+=3)for(const y of [4,8,12])m.box(x,y,3,x+1,y+2,3,window);
 for(const y of [2,7,11,16])m.box(-32,y,3,32,y,4,'#b4ada1');
 for(const [cx,w,front] of [[-26,6,8],[0,10,10],[26,6,8]]){
   m.box(cx-w,1,3,cx+w,2,front,granite);
   for(let x=cx-w+1;x<=cx+w-1;x+=3){
     m.box(x,3,front-1,x,15,front,granite);
     m.box(x-1,3,front-1,x+1,3,front,'#b0a999');
     m.box(x-1,15,front-1,x+1,15,front,granite);
   }
   for(let x=-w-1;x<=w+1;x++){
     const crest=Math.floor(4*(1-Math.abs(x)/(w+1)));
     m.box(cx+x,16,2,cx+x,17+crest,front+1,granite);
     m.box(cx+x,18+crest,2,cx+x,18+crest,front+1,'#a9a69d');
   }
 }
 for(let i=0;i<6;i++)m.box(-11,0,10+i,11,Math.floor((5-i)/2),10+i,granite);
}
function kansong(m){
 m.pitch=.42;
 function room(cx,cz,w,d,base){
   m.box(cx-w,base,cz-d,cx+w,base+7,cz+d,timber);
   for(let x=cx-w+1;x<cx+w;x+=4){
     m.box(x,base+2,cz+d,x+2,base+6,cz+d,'#b8aa89');
     m.box(x+1,base+2,cz+d,x+1,base+6,cz+d,timber);
     m.box(x,base+4,cz+d,x+2,base+4,cz+d,timber);
   }
   const rw=w+3,rd=d+3;
   for(let x=-rw;x<=rw;x++)for(let z=-rd;z<=rd;z++){
     const ridge=Math.min(rd-Math.abs(z),rw-Math.abs(x)+1);
     const tip=Math.abs(x)>rw-3&&Math.abs(z)>rd-3?1:0;
     const y=base+8+Math.floor(ridge*.65)+tip;
     m.box(cx+x,y-1,cz+z,cx+x,y,cz+z,tile);
   }
 }
 m.box(-14,0,-5,9,2,5,granite);room(-3,0,11,4,3);
 for(const x of [6,13])for(const z of [3,10])m.box(x,0,z,x+1,4,z+1,granite);
 room(10,7,4,5,5);
 for(let i=0;i<3;i++)m.box(-8,0,5+i,1,2-i,5+i,granite);
}
function ewha(m){
 m.pitch=1.15;
 const stone='#a4a49e';
 m.box(-20,0,-10,20,12,5,stone);
 for(let x=-19;x<20;x+=4)for(const y of [2,6,10])m.box(x,y,5,x+1,y+1,5,window);
 for(let z=-10;z<=6;z++)for(let x=-8;x<=8;x++)
   m.box(x,12,z,x,18+Math.floor((8-Math.abs(x))*.55),z,stone);
 m.box(-7,0,5,7,19,8,granite);
 for(let x=-4;x<=4;x+=2){
   const top=17+Math.floor((4-Math.abs(x))*.5);
   m.box(x,6,8,x,top,8,window);
 }
 for(let x of [-7,6])m.box(x,0,8,x+1,17,10,granite);
 for(let x of [-4,0,4])m.box(x,0,8,x+1,3,8,'#554e44');
 for(let y=0;y<3;y++)m.box(-9,y,9,9,y,13-y,granite);
}
const cultural='https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaAsno=0007410000000&ccbaCpno=4411107410000';
const masil='https://masilwide.com/seoul-award-gyeongni-stair-street-250327/';
export const photographedStudies={
 ...housingStudies,...civicStudies,...museumStudies,...retailStudies,
 'BLD-0094':['적갈색 계단형 외벽과 골목으로 열린 외부 계단, 백색 하부 벽',stairStreet,{sources:[masil],photoUrl:'https://i0.wp.com/masilwide.com/wp-content/uploads/17.png',reviewStatus:'설계자 인터뷰와 정면·골목·계단 사진 대조'}],
 'BLD-0141':['세 박공 열주부와 중앙의 넓은 석조 계단',kyunghee,{sources:[cultural,'https://media.khu.ac.kr/bbs/board.php?bo_table=mediaCenter&wr_id=3269'],photoUrl:'https://www.heritage.go.kr/unisearch/images/register/2024012616162800.JPG',streetUrl:'https://map.kakao.com/?panoid=1212482510&pan=318&tilt=5&zoom=0&map_attribute=ROADVIEW',reviewStatus:'국가유산청 정면 사진·2026년 7월 교내 로드뷰 대조'}],
 'BLD-0214':['ㄱ자 본채, 돌기둥 위에 돌출된 누마루와 들린 기와 처마',kansong,{sources:['https://tour.dobong.go.kr/Contents.asp?code=10005900','https://tour.dobong.go.kr/Contents.asp?code=10003527'],photoUrl:'https://tour.dobong.go.kr/Open_Content/images/new_SRIFRI_A1_00139_02.jpg',reviewStatus:'도봉구 정면·사선 외관 사진과 국가등록유산 설명 대조'}],
 'BLD-0273':['중앙 석조 박공과 긴 세로창, 낮은 양쪽 날개',ewha,{sources:['https://futureheritage.seoul.go.kr/futureHeritageMeet/futureHeritage/view.do?htNo=384'],photoUrl:'https://futureheritage.seoul.go.kr/common/cmmThumbFileDown.do?fileNm=2013218_001_%EC%99%B8%EA%B4%801_resize.jpg&type=t',reviewStatus:'서울미래유산 외관 사진·층수 대조'}],
};
