import {P} from './seoul-study-models.mjs';

function amsa(m){
 m.pitch=.48;
 const concrete='#c3c1b4', wood='#905942';
 // The two full-height street screens stand clear of the timber boxes at the corner.
 m.box(-12,0,-8,8,6,2,wood);m.box(-6,7,-8,6,12,1,wood);
 for(let x=-10;x<=9;x++){
   m.box(x,0,7,x,13,7,concrete);
   if((x+10)%4===0)m.box(x,0,7,x,13,7,'#bcbbae');
 }
 m.cut(-8,2,7,-6,5,7);m.cut(2,3,7,6,7,7);m.cut(-4,9,7,0,12,7);
 m.box(-14,0,-10,-14,13,3,concrete);
 m.cut(-14,7,-7,-14,11,-4);m.cut(-14,1,-1,-14,4,1);
 m.box(11,0,-8,11,5,7,concrete);
 m.box(-13,0,4,9,0,6,P.paving,'site');
 m.tree(-12,1,4,6);
}
function damyeon(m){
 m.pitch=.5;
 const brick='#bdb8a8',glass='#627578',wood='#8a6950';
 m.box(-6,0,-7,5,4,7,glass);
 for(let x=-6;x<=5;x+=3)m.box(x,0,7,x,4,7,wood);
 m.box(-7,5,-8,1,22,8,brick);
 for(const y of [6,12,18])m.box(-2,y,8,-2,y+2,8,glass);
 for(let level=1;level<=3;level++){
   const y=level*5;
   m.box(2,y,-7,6,y+4,4-level,brick);
   m.box(2,y+1,5-level,5,y+3,5-level,glass);
   m.box(2,y,5-level,7,y,8,wood);
   for(let x=2;x<=7;x+=2)m.box(x,y+1,8,x,y+2,8,P.dark);
   m.box(2,y+3,8,7,y+3,8,P.dark);
 }
 m.box(-7,22,-8,-3,23,8,brick);
}
export const housingStudies={
 'BLD-0492':['떨어져 선 두 노출콘크리트 벽, 어긋난 개구부와 안쪽 목재 박스',amsa,{sources:['https://myarchive.kr/stack-and-wrap/','https://magazine.brique.co/project/amsa-house-myarchiveoffice/'],photoUrl:'https://myarchive.kr/wp-content/uploads/2026/07/3611_Kyungsub-Shin.webp',reviewStatus:'설계사 코너·거리 정면 사진과 주택 설명 대조'}],
 'BLD-0241':['좁고 높은 밝은 벽돌벽, 세로로 놓인 작은 창과 측면의 층별 테라스',damyeon,{sources:['https://www.aurum.re.kr/Bits/BuildingDoc.aspx?mm=4&num=9307&ss=1','https://mediahub.seoul.go.kr/archives/1504113'],photoUrl:'http://building2.auric.or.kr/Upload/BuildingImg/Thumb/9307_072d4898-d453-4fb5-8554-1d5fde021480.jpg',reviewStatus:'건축도시정책정보센터 정면·야경·테라스 사진 대조'}],
};
