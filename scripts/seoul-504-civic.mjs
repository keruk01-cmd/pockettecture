const silver='#b9c1c3',dark='#4a545a',glass='#91aeb1';
function majang(m){
 m.pitch=.9;
 m.box(-15,0,-10,4,8,9,'#dadbd5');
 for(let x=-14;x<=3;x++)for(let y=2;y<=7;y++)m.put(x,y,9,x%4===0?silver:glass);
 m.box(-3,3,9,1,9,10,dark);
 // Lower barrel roof behind the metal-clad street wing.
 for(let x=-15;x<=2;x++){
   const rise=Math.round(4*Math.sqrt(Math.max(0,1-((x+6.5)/9)**2)));
   m.box(x,0,-18,x,5,-9,'#a98472');m.box(x,6,-18,x,6+rise,-9,silver);
 }
 m.box(5,0,-10,16,10,8,'#dbdbd5');
 for(let x=5;x<=16;x++)m.box(x,11,-11,x,11+Math.floor((x-5)/5),9,dark);
 for(let x=6;x<=15;x+=3)m.box(x,1,8,x+1,3,8,glass);
}
function gwangjin(m){
 m.pitch=1.35;
 m.box(-16,0,-9,16,5,9,'#ddddd7');
 for(let x=-16;x<=16;x+=4)m.box(x,1,9,x+2,4,9,glass);
 m.box(-15,6,-9,15,9,9,glass);
 for(let x=-18;x<=18;x++){
   const y=10+Math.round(2*x/18);
   m.box(x,y,-11,x,y+1,11,silver);
   m.box(x,y+2,-10,x,13,10,dark);
 }
 // Upper hall is substantially deeper than the ribbon of glass below it.
 m.box(-18,14,-11,18,22,11,silver);
 for(let x=-18;x<=18;x++)m.box(x,23,-11,x,23+Math.floor((x+18)/14),11,'#a1aaab');
 for(let y of [16,19,22])m.box(-18,y,11,18,y,11,'#929d9f');
}
function film(m){
 m.pitch=.72;
 const brick='#865f52',cream='#d4c7b0',blue='#6d8185';
 m.box(-15,0,-9,15,5,6,brick);
 m.box(-15,6,-9,15,20,6,cream);
 for(let x of [-15,12]){m.box(x,0,4,x+3,21,7,cream);m.box(x,0,7,x+3,5,7,brick);}
 m.box(-10,7,7,10,19,8,cream);
 m.box(-5,8,8,5,18,8,blue);
 for(let x=-5;x<=5;x+=3)m.box(x,8,8,x,18,8,'#b8bfc0');
 for(let y of [9,15,17])m.box(-5,y,8,5,y,8,'#bec3be');
 for(let x of [-10,7])for(let y of [8,15])m.box(x,y,8,x+3,y+4,8,blue);
 m.box(-12,5,7,12,7,9,cream);m.box(-4,0,7,4,4,7,dark);
 m.box(-13,20,-9,13,20,10,dark);
}
export const civicStudies={
 'BLD-0110':['세로 창띠의 낮은 가로동, 어두운 돌출판과 배면의 둥근 지붕',majang,{streetUrl:'https://map.kakao.com/?panoid=1212791652&pan=0&tilt=8&zoom=0&map_attribute=ROADVIEW',sources:['https://sd.go.kr/main/contents.do?key=1450','https://map.kakao.com/?panoid=1212791828&pan=270&tilt=8&zoom=0&map_attribute=ROADVIEW'],reviewStatus:'성동구 시설 자료 및 2026.07 가로변·측면 로드뷰 대조'}],
 'BLD-0131':['은색 상부 체육관과 하부 유리 띠 사이의 깊은 수평 틈, 비스듬한 돌출부',gwangjin,{streetUrl:'https://map.kakao.com/?panoid=1211591119&pan=270&tilt=8&zoom=0&map_attribute=ROADVIEW',sources:['https://www.gwangjin.or.kr/down/continue_2021.pdf#page=6','https://map.kakao.com/?panoid=1182844094&pan=0&tilt=8&zoom=0&map_attribute=ROADVIEW'],reviewStatus:'공단 사업자료와 광장동 양측 로드뷰 대조'}],
 'BLD-0142':['짙은 벽돌 기단 위 베이지색 날개, 중앙 격자창과 얇은 돌출 지붕',film,{photoUrl:'https://mediahub.seoul.go.kr/uploads/mediahub/2026/03/GqVnrSkYlsxxIrEHUpbWnXSYtilVQROA.jpg',sources:['https://mediahub.seoul.go.kr/archives/2017583','https://mediahub.seoul.go.kr/archives/2005463'],reviewStatus:'서울시 2026년 정면 사진·개관 자료 대조. 개관 전 로드뷰는 외관 근거에서 제외'}]
};
