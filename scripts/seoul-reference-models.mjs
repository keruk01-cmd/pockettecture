// Reference-led voxel interpretations. Preserve silhouettes, voids and site relationships.
// Sources and observed features accompany each model; these are not survey meshes.
import {VoxelModel,P} from './seoul-study-models.mjs';
import {revisions} from './seoul-reference-v03.mjs';
const C={...P,white:'#e8e7df',concrete:'#bcbdb5',tile:'#414b4d',wood:'#725545',red:'#895043',glass:'#88a6a7',frame:'#455f64',silver:'#b7bfc1',dark:'#364449'};
const B=(m,x,y,z,w,h,d,c=C.concrete,part='building')=>m.box(Math.round(x),Math.round(y),Math.round(z),Math.round(x+w-1),Math.round(y+h-1),Math.round(z+d-1),c,part);
function path(m,x,z,w,d){B(m,x,3,z,w,1,d,C.trim,'site');}
function ridge(m,x,y,z,w,d,rise=4){for(let j=0;j<rise;j++)B(m,x+j*.3,y+j,z+j,w-j*.6,1,d-2*j,j%2?C.tile:'#505c5c');}
function hall(m,x,y,z,w,d,h=6){B(m,x-1,y,z-1,w+2,1,d+2,C.stone);B(m,x,y+1,z,w,h,d,C.wood);for(let xx=x;xx<x+w;xx+=4){B(m,xx,y+1,z+d,1,h,1,C.red);B(m,xx+1,y+2,z+d-1,2,h-2,1,C.dark);}ridge(m,x-2,y+h+1,z-2,w+4,d+4,4);}
function terrain(m,w,d,height){for(let x=-w;x<=w;x++)for(let z=-d;z<=d;z++){const y=3+Math.round(Math.max(0,1-Math.hypot(x/w,z/d))*height);B(m,x,3,z,1,y-2,1,C.earth,'site');m.put(x,y,z,C.grass,'site');}}
function cityhall(m){
 m.base(62,36);B(m,-53,3,-25,107,37,17,C.concrete);for(let y=6;y<39;y+=5)B(m,-54,y,-26,109,2,1,C.dark);
 for(let x=-55;x<=55;x++){
  const u=x/55,top=43+Math.round(2*Math.cos(u*Math.PI)),frontAt=y=>Math.round(6-9*Math.sin(Math.PI*(y-3)/(top-3))+22*((y-3)/(top-3))**5);
  for(let y=3;y<=top;y++){const front=frontAt(y),prev=frontAt(Math.max(3,y-1));for(let z=Math.min(front,prev);z<=Math.max(front,prev);z++)m.put(x,y,z,y%5===0||x%5===0?C.frame:((x+y)%11===0?'#aec6c2':C.glass));
   if(Math.abs(x)===55)for(let z=-25;z<front;z++){const oval=((z-6)/9)**2+((y-33)/8)**2;m.put(x,y,z,oval<1?(oval>.76?C.trim:C.dark):(z%5===0||y%5===0?C.frame:C.glass));}
  }
  // Continue the facade into a rolled crown rather than a flat overhanging plate.
  const tip=frontAt(top);for(let z=-25;z<=tip;z++){const t=(tip-z)/(tip+25),roof=top+Math.round(8*Math.sin(Math.PI*t)-4*t);m.put(x,roof,z,z%5===0||x%5===0?C.frame:C.glass);if(Math.abs(x)===55)for(let y=top;y<roof;y++)m.put(x,y,z,z%5===0||y%5===0?C.frame:C.glass);}
 }
 // The entrance recedes below the wave; the rear office block remains rectilinear.
 B(m,-12,3,7,24,7,3,C.dark);B(m,-14,10,7,28,1,7,C.silver);path(m,-49,15,98,17);for(const x of [-58,58])m.tree(x,3,24,5);
}
function ddp(m){
 m.base(69,43);path(m,-65,-39,130,78);
 // Three connected fluid lobes trace the bent, elongated site plan rather than two domes.
 for(let x=-61;x<=61;x++)for(let z=-36;z<=36;z++){
  const a=((x+18)/45)**2+((z+13)/19)**2,b=((x+40)/21)**2+((z-12)/22)**2,c=((x-10)/38)**2+((z-22)/13)**2,q=Math.min(a,b,c);if(q>1)continue;
  const void1=((x+13)/26)**2+((z+12)/9)**2,void2=((x-14)/24)**2+((z-19)/5)**2;
  const inner=Math.min(1,Math.sqrt(Math.max(0,Math.min(void1,void2)-.95)/.7));
  const roof=10+Math.round(13*Math.sqrt(1-q)*inner+5*(x+61)/122),bottom=5+Math.round(4*Math.sqrt(1-q));
  if(void1<.95||void2<.95){const floor=void1<.95?7:5;B(m,x,3,z,1,floor-2,1,void1<.95?'#747d69':C.paving,'site');continue;}
  for(let y=bottom;y<=roof;y++){const outer=y===roof||y===bottom;const shade=(Math.floor(x/4)+Math.floor(z/3)+Math.floor(y/3))%8;m.put(x,y,z,outer?(shade===0?'#d0d5d3':C.silver):'#9ca8ae');}
 }
 // Open undercroft at the lifted eastern nose; plaza passes under the metal shell.
 m.cut(27,3,12,61,12,35);for(let x=31;x<48;x++)B(m,x,8+Math.round((x-31)*.3),22,1,2,3,C.silver);
 // Historic park and stepped sunken pedestrian approach are part of the composition.
 for(let x=10;x<=61;x++)for(let z=-35;z<5;z++)if(((x-36)/28)**2+((z+14)/20)**2<1)m.put(x,4,z,C.grass,'site');
 for(let i=0;i<5;i++)B(m,-59,3+i,32-i*2,40,1,2,C.trim,'site');B(m,39,4,-26,2,4,24,C.stone,'site');
}
function jongmyo(m){
 m.base(58,44);B(m,-51,3,-35,103,1,73,C.stone,'site');B(m,-48,4,-24,97,1,53,'#c7c1af','site');
 hall(m,-46,5,-29,92,12,7);
 // 19 door bays, deep stone court, perpendicular wing corridors and enclosure.
 for(let i=0;i<19;i++){const x=-38+i*4;B(m,x,6,-16,3,6,1,C.dark);B(m,x-1,6,-15,1,7,1,C.red);}
 hall(m,-48,5,-15,7,20,5);hall(m,41,5,-15,7,20,5);
 B(m,-52,4,-35,1,5,74,C.stone);B(m,52,4,-35,1,5,74,C.stone);B(m,-52,4,38,105,5,1,C.stone);
 ridge(m,-53,9,-36,3,76,2);ridge(m,51,9,-36,3,76,2);ridge(m,-53,9,37,107,3,2);
 m.cut(-6,4,37,6,10,39);hall(m,-8,4,34,16,6,5);m.cut(-5,5,33,5,9,41);
 for(let i=0;i<3;i++)B(m,-10,3+i,29-i*2,20,1,2,C.trim,'site');path(m,-2,29,5,14);
 // Keep the center empty: the rectangular enclosure is not a solid rectangular building.
 for(const x of [-56,56])for(const z of [-32,0,28])m.tree(x,3,z,5);
}
function gocheok(m){
 m.base(55,47);const rx=49,rz=39;
 for(let x=-rx;x<=rx;x++)for(let z=-rz;z<=rz;z++){const q=(x/rx)**2+(z/rz)**2;if(q>1)continue;const top=17+Math.round(19*Math.sqrt(1-q));
  for(let y=3;y<=top;y++){if(y<14&&q<.83)continue;const roof=y>=top-1,band=y>=15&&y<=20;m.put(x,y,z,roof?(x%6===0?'#c7cecc':'#e4e6df'):band?'#b8c2c1':y<13?C.glass:C.silver);}
 }
 // Continuous closed roof, two facade bands, recessed glass perimeter and entrance stairs.
 for(let a=0;a<Math.PI*2;a+=Math.PI/18){const x=Math.round(47*Math.cos(a)),z=Math.round(37*Math.sin(a));B(m,x,3,z,2,12,2,C.white);}
 B(m,-16,3,33,32,10,4,C.dark);for(let x=-15;x<16;x+=4)B(m,x,3,37,1,10,1,C.trim);
 for(let i=0;i<5;i++)B(m,-21,3+i,44-i*2,42,1,2,C.trim,'site');B(m,-20,21,37,40,2,1,C.white);
}
function photo(m){
 m.base(37,30);B(m,-29,3,-23,58,38,42,'#303a40');B(m,-27,3,15,54,26,1,C.glass);
 // Horizontal black fins peel upwards into a large asymmetric concave opening.
 for(let y=3;y<=40;y++)for(let x=-30;x<=30;x++){
  const edge=5+24*((x+30)/60)**1.8,open=y<edge&&y<30;
  if(open){m.cut(x,y,16,x,y,22);if(x%6===0||y%6===0)m.put(x,y,15,C.frame);}
  else B(m,x,y,16,1,1,y%2===0?4:2,y%2===0?'#29343c':'#536168');
 }
 // Rising underside is a continuous sweep, not a flat notch cut from a white box.
 for(let x=-30;x<=30;x++){const y=Math.round(5+24*((x+30)/60)**1.8);for(let z=16;z<=24;z++)m.put(x,y,z,z===24?C.trim:'#727e82');}
 path(m,-31,22,62,7);for(let x=-24;x<27;x+=8)B(m,x,3,16,1,6,1,C.white);
}
function buk(m){
 m.base(46,39);terrain(m,42,35,13);
 // Two unequal, offset white galleries straddle the green hill and central passage.
 B(m,-33,5,-24,24,16,34,C.concrete);B(m,3,5,-17,34,13,33,C.concrete);B(m,-10,5,-12,14,10,17,C.glass);
 for(const [x,y,z,w,d] of [[-35,21,-25,27,24],[0,18,-18,38,28]]){B(m,x,y,z,w,10,d,C.white);for(let xx=x;xx<x+w;xx+=2){B(m,xx,y,z+d,1,10,1,'#b8c2be');B(m,xx,y,z-1,1,10,1,'#b8c2be');}B(m,x+2,y+10,z+2,w-4,1,d-4,C.grass,'site');B(m,x+3,y+10,z+Math.round(d/2),w-6,1,2,C.glass);}
 // Walkable planted ramp and diagonal exterior stair meet the upper galleries.
 for(let i=0;i<26;i++){const z=31-i,x=-12+Math.round(i*.35),y=3+Math.floor(i*.58);B(m,x,y,z,5,1,1,C.trim,'site');B(m,x+6,y,z,5,1,1,C.grass,'site');}
 B(m,-12,3,11,15,10,1,C.glass);for(let x=-12;x<=2;x+=4)B(m,x,3,12,1,10,1,C.white);for(const x of [-40,41])for(const z of [-29,29])m.tree(x,3,z,4);
}
function moa(m){
 m.base(39,32);for(let x=-35;x<=35;x++)for(let z=-27;z<=26;z++){const y=3+Math.round((27-z)/7);B(m,x,3,z,1,y-2,1,C.earth,'site');m.put(x,y,z,C.grass,'site');}
 B(m,-5,6,-7,10,16,13,C.concrete);
 // One central core supports the hovering parallelepiped. Its underside follows the slope.
 for(let z=-23;z<=22;z++){const bottom=11+Math.round((z+23)*.3);for(let x=-29;x<=29;x++)for(let y=bottom;y<=36;y++){const face=Math.abs(x)===29||z===22||z===-23;const frame=face&&(x%12===0||y===bottom||y===29);m.put(x,y,z,y===bottom?C.dark:frame?C.trim:face?C.glass:C.concrete);}}
 // Visible diagonal trusses behind U-glass, rather than arbitrary horizontal window strips.
 for(let x=-29;x<=29;x+=2)B(m,x,25,23,1,11,1,'#a7bdbb');
 for(let x=-28;x<=28;x++){const t=((x+28)%28)/28,yy=25+Math.round((t<.5?t:1-t)*20);B(m,x,yy,24,1,2,1,C.trim);}
 for(let z=-23;z<=22;z++){const t=(z+23)/45;B(m,30,14+Math.round(t*21),z,1,2,1,C.trim);B(m,30,35-Math.round(t*11),z,1,2,1,C.trim);}
 B(m,-30,37,-24,61,1,48,C.trim);
 for(let i=0;i<18;i++)B(m,-34,3+Math.floor(i*.35),27-i,8,1,1,C.trim,'site');for(const x of [-35,35])m.tree(x,3,24,5);
}
function amore(m){
 m.base(46,46);B(m,-36,3,-36,73,66,73,C.glass);m.cut(-14,12,-14,14,70,14);
 // Fine vertical aluminium fins and restrained horizontal floor lines.
 for(let x=-36;x<=36;x+=2)for(const z of [-37,37])B(m,x,7,z,1,62,1,C.white);
 for(let z=-36;z<=36;z+=2)for(const x of [-37,37])B(m,x,7,z,1,62,1,C.white);
 for(let y=12;y<69;y+=4){for(const z of [-37,37])B(m,-36,y,z,73,1,1,C.silver);for(const x of [-37,37])B(m,x,y,-36,1,1,73,C.silver);}
 // Three openings at different heights connect the deep central courtyard to the city.
 m.cut(-13,51,14,13,63,38);m.cut(-38,25,-12,-14,39,12);m.cut(-12,34,-38,12,47,-14);
 B(m,-13,50,14,27,1,23,C.grass);B(m,-36,24,-12,23,1,25,C.grass);B(m,-12,33,-36,25,1,23,C.grass);
 for(const [x,y,z] of [[-9,51,21],[8,51,19],[-28,25,6],[4,34,-27]])m.tree(x,y,z,3);
 B(m,-13,12,-13,27,1,27,'#7fabae','site');B(m,-36,3,36,73,3,1,C.dark);for(let x=-30;x<36;x+=12)B(m,x,3,37,2,4,2,C.white);path(m,-42,39,84,4);
}
function space(m){
 m.base(35,32);const brick='#554c43';B(m,-27,3,-19,30,28,32,brick);B(m,1,3,-8,23,36,25,brick);B(m,-8,3,7,16,21,14,brick);
 m.cut(-18,22,-11,-7,35,0);B(m,-18,22,-11,12,1,12,C.paving);
 for(const [x,w,y,z] of [[-25,22,10,13],[-25,22,20,13],[3,18,12,17],[3,18,23,17],[3,18,32,17]]){B(m,x,y,z,w,3,1,C.dark);for(let xx=x;xx<x+w;xx+=4)B(m,xx,y,z+1,1,3,1,brick);}
 for(let y=5;y<29;y+=2)for(let x=-26;x<1;x+=4)if((x+y)%3===0)m.put(x,y,13,'#6b5e50');
 // Recessed arched entry and exterior stair seen in the historic photographs.
 for(let x=-4;x<=4;x++){const h=5+Math.round(4*Math.sqrt(1-(x/4)**2));B(m,x-18,4,14,1,h,1,C.dark);}
 for(let i=0;i<10;i++)B(m,-23,3+Math.floor(i*.6),26-i,10,1,1,C.stone,'site');
 B(m,12,39,-7,4,5,4,brick);B(m,19,39,2,4,4,4,brick);for(const [x,z] of [[-30,20],[27,23],[-29,-25]])m.tree(x,3,z,4);
}
function nakwon(m){
 m.base(49,35);B(m,-13,3,-33,26,1,67,'#596465','site');for(let z=-30;z<34;z+=7)B(m,-1,4,z,1,1,4,'#e9cb69','site');
 for(const x of [-39,-15,15,37])for(let z=-25;z<=25;z+=12)B(m,x,4,z,3,9,3,C.concrete);
 B(m,-40,13,-27,81,21,55,C.white);for(let y=17;y<=29;y+=6){B(m,-40,y,28,81,2,1,C.glass);for(const x of [-41,41])B(m,x,y,-27,1,2,55,C.glass);}
 B(m,-25,14,29,51,4,1,'#508cb1');for(let x=-22;x<=22;x+=6)B(m,x,15,30,3,2,1,C.white);
 // Low commercial/theatre block sits across a functioning through-road, apartments behind.
 B(m,-31,34,-23,64,35,20,C.white);for(let y=37;y<68;y+=5)for(let x=-28;x<32;x+=6){B(m,x,y,-24,4,3,1,C.glass);B(m,x,y,-3,4,3,1,C.glass);}
 B(m,-19,34,4,40,7,20,C.white);for(const x of [-15,0,15])B(m,x-5,22,29,10,9,1,x===0?'#c7aa8b':'#a4b8b3');
 for(let i=0;i<10;i++)B(m,42,3+i,-1-i*2,5,1,2,C.concrete,'site');
}
function banpo(m){
 m.base(77,28);B(m,-75,3,-26,151,1,53,'#7cabb0','site');
 for(let x=-70;x<=70;x++){const lower=7+Math.round(9*Math.max(0,1-Math.abs(x-20)/28));B(m,x,lower,-3,1,2,9,C.concrete);B(m,x,lower+2,-4,1,1,1,C.white);B(m,x,lower+2,6,1,1,1,C.white);B(m,x,29,-9,1,3,19,C.concrete);B(m,x,32,-8,1,1,17,'#647275');for(const z of [-10,10])B(m,x,33,z,1,1,1,C.white);}
 for(let x=-65;x<=65;x+=13){for(const z of [-6,6])B(m,x,4,z,3,25,3,C.concrete);B(m,x-2,26,-9,7,3,19,C.concrete);}
 for(let x=-65;x<=65;x+=13){B(m,x,34,10,1,6,1,C.frame);B(m,x-2,40,10,3,1,1,C.white);}
 for(let x=-70;x<70;x+=6)B(m,x,33,0,3,1,1,'#e9d891');
}
function dream(m){
 m.base(44,34);for(const x of [-26,23])for(const z of [-15,12]){B(m,x,3,z,5,30,5,C.concrete);for(let xx=x;xx<x+5;xx+=2)B(m,xx,3,z+5,1,30,1,'#a4aaa1');}
 // Exposed deep beams, cantilever terraces and open-air upper level are the main silhouette.
 for(const y of [14,30]){B(m,-35,y,-25,71,2,51,C.concrete);for(let x=-32;x<=32;x+=8)B(m,x,y-3,-24,2,3,49,'#9ba39e');for(const z of [-26,26])B(m,-35,y,z,71,4,2,C.concrete);}
 B(m,-21,3,-18,43,11,18,'#796253');B(m,-20,16,-18,40,10,1,C.glass);
 m.cut(-9,30,-10,9,35,8);for(const z of [-10,9])B(m,-10,31,z,21,3,1,C.concrete);
 for(let i=0;i<20;i++)B(m,-42,3+Math.floor(i*.6),22-i*2,6,1,2,C.concrete,'site');
 for(const [x,z] of [[-37,-28],[38,27],[-36,27],[37,-25]])m.tree(x,3,z,5);
}
const definitions={
 110:{fn:amore,brief:'정방형 타워·중앙 중정·서로 다른 높이의 세 개 개구부·촘촘한 수직 핀',sources:['https://davidchipperfield.com/projects/amorepacific-headquarters','https://www.archdaily.com/915298/amorepacific-headquarters-david-chipperfield-architects']},
 142:{fn:space,brief:'공간사옥 구관: 어두운 벽돌의 엇갈린 매스·작은 중정·아치 입구·외부 계단',sources:['https://vmspace.com/eng/report/report_view.html?base_seq=MTMxOQ%3D%3D']},
 179:{fn:nakwon,brief:'도로를 가로지르는 필로티 상가·후면의 긴 아파트 동·극장 매스·수평 창띠',sources:['https://futureheritage.seoul.go.kr/futureHeritageMeet/futureHeritage/view.do?htNo=464','https://encykorea.aks.ac.kr/Article/E0068874']},
 229:{fn:banpo,brief:'평탄한 상층 반포대교·낮게 지나며 일부 솟는 잠수교·반복 교각의 이층 구조',sources:['https://mediahub.seoul.go.kr/archives/2002177','https://futureheritage.seoul.go.kr/futureHeritageMeet/futureHeritage/view.do?htNo=308']},
 236:{fn:dream,brief:'노출 콘크리트 보와 기둥·깊게 돌출된 수평 지붕·열린 테라스·공원 수목',sources:['https://spaceexperience.kr/project/dreammaru-seoul-children-s-grand-park/']},
 2:{fn:jongmyo,brief:'직사각 담장·넓은 빈 중정·19칸 정전·직각 월랑',sources:['https://encykorea.aks.ac.kr/Article/E0052932','https://m.korea.kr/expertWeb/resources/files/data/document_file/2012/%EC%A2%85%EB%AC%98%20%EA%B0%80%EC%9D%B4%EB%93%9C%EB%B6%81.pdf']},
 6:{fn:cityhall,brief:'중간이 들어가고 상부가 크게 말려 나오는 유리 외피·직선형 후면 업무동·측면 타원',sources:['https://www.archdaily.com/457570/seoul-new-city-hall-iarc-architects']},
 7:{fn:ddp,brief:'길게 굽은 비대칭 은빛 매스·두 내부 빈 공간·들린 끝과 하부 보행 통로·역사공원',sources:['https://www.archdaily.com/489604/dongdaemun-design-plaza-zaha-hadid-architects']},
 46:{fn:photo,brief:'검은 수평 루버·아래에서 위로 열리는 비대칭 입구·후퇴한 유리 로비',sources:['https://bauleben.co.kr/home/?bmode=view&idx=164689303']},
 49:{fn:buk,brief:'엇갈린 두 흰색 전시동·녹지 경사면·옥상정원·외부 계단·중앙 유리 연결부',sources:['https://www.archdaily.com/406753/buk-seoul-museum-of-art-samoo-architects-and-engineers','https://samoo.com/home/works/view.do?cntntsSn=48']},
 65:{fn:gocheok,brief:'잘리지 않은 타원형 완전돔·연속 외피 띠·유리 하부와 입구 계단',sources:['https://www.guro.go.kr/www/contents.do?key=2973','https://sisul.or.kr/open_content/skydome/introduce/intro.jsp']},
 82:{fn:moa,brief:'중앙 코어 하나·대각선 하부 절단·양쪽 캔틸레버·U글라스 뒤 사선 트러스',sources:['https://www.oma.com/projects/seoul-national-university-museum-of-art']}
};
export const revisedIds=Object.keys(definitions).map(Number);
const briefs={6:'파도형 유리 전면·회색 측면 패널·불투명 후면 지붕과 제한된 유리 크라운',7:'배치도 기반 긴 비대칭 연결 매스·조경 지붕 두 곳·목 부분 하부 통로·동쪽 역사공원',46:'층별 회전·이동하는 외피·네 면을 감싸는 수평 루버·사선으로 열리는 캐노피',49:'서로 다른 축의 두 전시 매스·녹지 경사면·옥상정원·사선 계단',65:'높은 타원형 외벽 띠·낮고 넓은 완전돔·기둥과 유리 로비·분절된 진입 계단',82:'길고 낮은 캔틸레버·경사 하부·전면 상하 두 단의 W형 트러스·중앙 코어',142:'엇갈린 긴 벽돌 구관·별도 유리 신관·연결부·낮은 한옥과 사이 마당',179:'긴 도로 위 필로티 상가·중정형 ㄷ자 아파트·분리된 전면 극장·옥상 테라스',229:'길이 비례 보정·상하 분리된 교면·잠수교의 완만한 융기·쌍기둥과 교좌보·차선과 난간',236:'외부로 드러난 네 기둥·슬래브 밖까지 돌출된 보·노출 장선·깊게 후퇴한 실내'};
export function makeReferenceStudy(row){const def=definitions[row.number];if(!def)throw Error(`No reference recipe ${row.id}`);const brief=briefs[row.number]||def.brief,m=new VoxelModel(row.id,row.name,`SeoulAsset${String(row.number).padStart(3,'0')}`,1.5,brief);if(revisions[row.number])revisions[row.number](m,def.fn);else def.fn(m);const sources=[...def.sources];if(row.number===179)sources.push('https://www.hankyung.com/article/2017041414341','https://enakwon.com/new/introduce_store.html');if(row.number===142)sources.push('https://www.artinsight.co.kr/news/view.php?no=18184');return {...m.finish(),brief,sources,reviewStatus:'사진·도면 대조 형태 수정 시안 · 실측 아님',revision:revisions[row.number]?3:2};}
