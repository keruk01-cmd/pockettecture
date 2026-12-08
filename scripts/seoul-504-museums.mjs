const roof='#42484d',ridge='#686c6b',cedar='#936440',stone='#c9c1ae';
function tiledRoof(m,cx,cz,w,d,eave){
 for(let x=-w;x<=w;x++)for(let z=-d;z<=d;z++){
   const edge=Math.min(d-Math.abs(z),w-Math.abs(x)+2);
   const up=Math.max(0,Math.abs(x)-w+3)*Math.max(0,Math.abs(z)-d+3)/5;
   const y=eave+Math.round(.55*edge+up);
   m.box(cx+x,y-1,cz+z,cx+x,y,cz+z,Math.abs(z)===d||edge===d?ridge:roof);
 }
}
function hwagye(m){
 m.pitch=.48;
 m.box(-13,0,-8,13,2,8,stone);
 m.box(-11,3,-6,11,10,6,'#aa5443');
 for(const x of [-10,-3,4]){
   m.box(x,3,6,x+5,9,6,'#397877');
   for(let k=1;k<6;k+=2)m.box(x+k,4,6,x+k,8,6,'#518e92');
 }
 // Polychrome bracket arms project under both eaves, with the plaque set back between them.
 for(let z of [-7,7])for(let x=-12;x<=12;x+=3){
   m.box(x,10,z,x,11,z,'#465e4f');m.box(x-1,12,z,x+1,12,z,'#894d3e');
 }
 m.box(-4,10,7,4,11,7,'#342f26');
 tiledRoof(m,0,0,15,10,14);
 for(let k=0;k<3;k++)m.box(-4,0,9+k,4,2-k,9+k,stone);
}
function bonghwang(m){
 m.pitch=.48;
 m.box(-14,0,-5,10,1,6,stone);
 m.box(-12,2,-4,10,8,4,cedar);
 for(let x=-11;x<8;x+=4){m.box(x,3,4,x+2,7,4,'#b28a58');m.box(x+1,4,4,x+1,6,4,'#80613e');}
 for(let x of [9,14])for(let z of [-4,4])m.box(x,0,z,x+1,3,z+1,stone);
 m.box(9,4,-4,15,8,5,cedar);
 for(let z=-3;z<=3;z+=2)m.box(15,5,z,15,8,z,'#bb956a');
 tiledRoof(m,1,0,17,8,10);
 // A secondary roof returns behind the main ridge.
 m.box(-10,1,-10,-3,7,-4,cedar);tiledRoof(m,-7,-9,6,6,9);
}
function soma(m){
 m.pitch=.8;
 const zinc='#706e5d', concrete='#bfb6a3',glass='#709695';
 m.box(-16,0,-15,11,4,-9,concrete);
 m.box(-16,0,-8,-11,6,5,'#9a866b');
 m.box(-13,1,3,0,6,6,glass);
 for(let x=-13;x<=0;x+=2)m.box(x,1,6,x,6,6,'#455550');
 m.box(2,0,-2,11,2,7,concrete);
 m.box(-1,3,-5,15,4,10,concrete);
 m.box(-1,5,-5,15,16,10,zinc);
 for(let x=0;x<=15;x+=2)m.box(x,5,10,x,16,10,'#858372');
 for(let z=-5;z<=10;z+=2)m.box(15,5,z,15,16,z,'#625f50');
}
function mangwoo(m){
 m.pitch=1.5;
 const concrete='#b6aa96',timber='#86694e',glass='#719393';
 // The east–west axis here is the model's long axis. The lower colonnade stays open.
 m.box(-40,0,-5,39,0,5,concrete);
 m.box(-39,1,-4,-16,4,1,timber);
 m.box(-39,1,2,-16,4,2,glass);
 for(let x=-39;x<=38;x+=4)m.box(x,1,5,x,4,5,concrete);
 m.box(-40,5,-5,39,5,6,concrete);
 m.box(-35,6,-4,-21,8,3,glass);
 for(let x=-35;x<=-21;x+=3)m.box(x,6,3,x,8,3,'#a8aaa0');
 m.box(6,1,-3,6,9,2,concrete);m.box(10,1,-3,10,9,2,concrete);
 m.box(6,9,-3,10,9,2,concrete);
 m.cut(7,5,-3,9,5,2);
 for(let z=-3;z<=2;z++)m.box(7,1,z,9,z+4,z,concrete);
 m.box(29,1,-4,38,3,-1,'#96806c');
}
export const museumStudies={
 'BLD-0156':['능선을 따라 이어지는 120m 저층 매스와 회랑, 상부 유리 전시동과 외부 계단',mangwoo,{sources:['https://gonggam.korea.kr/newsContentView.es?mid=a10212000000&news_id=a7d23e67-4adc-402e-ac86-39dd5aa21311&section_id=NCCD_PUBLISH'],photoUrl:'https://www.korea.kr/goNewsRes/attaches/innods/images/000260/KakaoTalk_20250831_174455475_03.jpg',reviewStatus:'입구·항공·외부 계단 사진 대조'}],
 'BLD-0195':['정면 목제 분합문, 측면 돌기둥 위 마루와 뒤로 꺾이는 지붕선',bonghwang,{sources:['https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2111100020000','https://encykorea.aks.ac.kr/Article/E0024065'],photoUrl:'https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/2021102208062904.JPG',reviewStatus:'문화유산 조사 사진·목조건물 설명 대조'}],
 'BLD-0208':['석단에 놓인 세 칸의 청록 창호, 단청 공포와 검은 현판, 팔작지붕',hwagye,{sources:['https://www.gbculture.or.kr/main/main.php?categoryid=04&groupid=00&menuid=05','https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748261807900015&ctptNo=2111100650000&ctptUid=13898859705323503378'],photoUrl:'https://www.gbculture.or.kr/images/sub/040500_01.jpg',reviewStatus:'강북문화원 전경과 국가유산청 현판·공포 사진 대조'}],
 'BLD-0475':['수면 위로 내민 금속 전시동과 콘크리트 받침, 낮은 유리 연결통로와 중정',soma,{sources:['https://soma.kspo.or.kr/ucms/contents/600016','https://soma.kspo.or.kr/ucms/contents/600009'],photoUrl:'https://soma.kspo.or.kr/resources/images/06/jil01.jpg',reviewStatus:'미술관 1관 수변 외관·조감 사진과 전시실 배치 대조'}],
};
