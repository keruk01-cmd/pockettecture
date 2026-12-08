// Individually authored massing studies. Proportions are stylized; voids are geometry.
import {VoxelModel,P} from './seoul-study-models.mjs';
const C={glass:'#729ca6',frame:'#445f68',white:'#dedfd5',red:'#995f4d',rust:'#88503a',black:'#343d41',concrete:'#b7b9b2'};
const B=(m,x,y,z,w,h,d,c=C.concrete,p='building')=>m.box(...[x,y,z,x+w-1,y+h-1,z+d-1].map(Math.round),c,p);
function cylinder(m,cx,cz,r,y0,y1,color){for(let x=Math.floor(cx-r);x<=cx+r;x++)for(let z=Math.floor(cz-r);z<=cz+r;z++)if((x-cx)**2+(z-cz)**2<=r*r)B(m,x,y0,z,1,y1-y0+1,1,color);}
function beam(m,a,b,color=C.white){const n=Math.ceil(Math.hypot(...b.map((v,i)=>v-a[i]))*2);for(let t=0;t<=n;t++)m.put(...a.map((v,i)=>Math.round(v+(b[i]-v)*t/n)),color);}
function inside(x,z,p){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
function prism(m,polygon,y0,y1,color){for(let x=-60;x<=60;x++)for(let z=-60;z<=60;z++)if(inside(x,z,polygon))B(m,x,y0,z,1,y1-y0+1,1,color);}
function glazing(m,x,y,z,w,h,d){B(m,x,y,z,w,h,d,C.glass);for(let yy=y;yy<y+h;yy+=3){B(m,x,yy,z,w,1,1,C.frame);B(m,x,yy,z+d-1,w,1,1,C.frame);B(m,x,yy,z,1,1,d,C.frame);B(m,x+w-1,yy,z,1,1,d,C.frame);}}
function jongno(m){
 m.base(34,27);const lower=[[-24,15],[-23,-10],[0,-21],[25,13],[22,18],[-12,22]];
 for(let y=4;y<=41;y++)prism(m,lower,y,y,y%3===0?C.frame:C.glass);
 prism(m,[[-27,17],[-26,-12],[0,-24],[28,15],[24,21],[-13,25]],42,43,C.white);
 glazing(m,-20,48,-10,41,24,21);B(m,-19,44,-9,39,4,19,C.black);
 const cores=[[-24,15],[24,15],[0,-21]];
 for(const [x,z]of cores){cylinder(m,x,z,4,3,100,C.frame);for(let y=5;y<99;y+=8){beam(m,[x-3,y,z+3],[x+3,y+8,z+3]);beam(m,[x+3,y,z+3],[x-3,y+8,z+3]);beam(m,[x+3,y,z-3],[x+3,y+8,z+3]);}}
 // Elevated ring surrounds an actual central opening; air gap remains below it.
 const outer=[[-28,17],[-26,4],[-10,-20],[0,-26],[12,-18],[27,6],[28,18],[18,24],[-17,24]],hole=[[-11,10],[0,-9],[12,10],[9,15],[-8,15]];
 for(let x=-29;x<=29;x++)for(let z=-27;z<=25;z++)if(inside(x,z,outer)&&!inside(x,z,hole))for(let y=90;y<=100;y++)m.put(x,y,z,y===90||y===100?C.white:y%4===0?C.frame:C.glass);
 for(let x=-24;x<24;x+=8){beam(m,[x,91,24],[x+8,99,24]);beam(m,[x+8,91,24],[x,99,24]);}
}
function kyobo(m){
 m.base(34,27);B(m,-29,3,-22,59,10,45,C.red);
 for(const x of [-29,7]){B(m,x,13,-22,23,73,45,C.red);for(let y=15;y<71;y+=3)for(const z of [-23,23])B(m,x+2,y,z,19,1,1,C.black);
  for(const z of [-23,23]){B(m,x+3,72,z,17,12,1,C.glass);for(let xx=x+3;xx<x+20;xx+=3)B(m,xx,72,z+Math.sign(z),1,12,1,C.frame);beam(m,[x+2,85,z],[x+20,85,z]);}
  B(m,x+3,86,-19,17,1,39,C.black);
 }
 glazing(m,-6,13,-9,13,60,19);glazing(m,-6,78,-9,13,7,19); // bridge and recessed connector, open slot above
 B(m,-10,3,18,21,8,7,C.black);for(const x of [-8,0,8])cylinder(m,x,22,1,3,10,C.white);
 for(let z=-18;z<20;z+=3)for(const x of [-30,30])B(m,x,15,z,1,54,1,z%2?C.red:'#8b594b');
}
function gt(m){
 m.base(27,25);B(m,-20,3,-18,41,5,37,C.concrete);
 for(let y=8;y<=91;y++){const t=(y-8)/83,shift=3.3*Math.sin(t*Math.PI*3.1),s=2.3*Math.sin(t*Math.PI*3.1+.9);for(let x=-22;x<=22;x++)for(let z=-21;z<=21;z++){
  const xx=x-shift,zz=z-s,edgeX=18+1.5*Math.sin(zz/13+t*5),edgeZ=16+1.7*Math.sin(xx/15+t*5);if(Math.abs(xx)>edgeX||Math.abs(zz)>edgeZ)continue;
  const outer=Math.abs(xx)>edgeX-1.5||Math.abs(zz)>edgeZ-1.5;m.put(x,y,z,outer?(y%4===0?C.frame:Math.round(xx+zz)%4===0?'#537d8c':C.glass):C.frame);
 }}
}
function kyungdong(m){
 m.base(35,30);B(m,-27,3,-23,55,10,44,'#76675d');
 // Folded brick walls rise together toward the sanctuary, separated by deep seams.
 for(let x=-27;x<=27;x++)for(let z=-23;z<=20;z++){const fold=Math.abs(((x+28)%11)-5),edge=20-fold*.8;if(z>edge)continue;const h=Math.round(26+16*(1-(z+23)/43)+fold*.65);for(let y=13;y<=h;y++)m.put(x,y,z,(x+28)%11===0?'#423f3c':(y+Math.floor(x/2)+z)%7===0?'#8b7462':'#756452');}
 for(let x=-22;x<=22;x+=11)B(m,x,23,17,1,12,1,C.black);
 // Side ascent keeps the primary street wall closed rather than a frontal church door.
 for(let i=0;i<27;i++)B(m,29,3+Math.floor(i*.48),24-i,5,1,1,C.concrete,'site');
 B(m,27,16,-7,4,6,7,C.black);for(let i=0;i<12;i++)B(m,-30+i,3,23,1,1,3,P.paving,'site');
}
function welcomm(m){
 m.base(43,26);B(m,-38,3,-19,77,10,39,C.concrete);
 for(const [x,w,h,z]of [[-38,17,23,-18],[-16,15,26,-20],[10,15,25,-18],[30,9,23,-16]]){
  B(m,x,13,z,w,h,35,C.rust);for(let xx=x;xx<x+w;xx+=4)B(m,xx,13,z+35,1,h,1,'#935941');
  B(m,x+Math.max(2,w-7),24,z+35,4,6,1,C.black);B(m,x+2,16,z+35,Math.max(3,w-6),2,1,C.black);
  B(m,x,20,z+6,1,5,5,C.black);
 }
 B(m,-34,6,20,26,3,1,C.black);B(m,13,7,20,21,2,1,C.black);
 for(let i=0;i<10;i++)B(m,-4,3+i,25-i*2,8,1,2,C.white,'site');
}
function leeum(m){
 m.base(48,40);B(m,-43,3,-34,87,4,58,P.paving,'site');
 // M1: terracotta rectangular body and outward-flaring rotunda.
 B(m,9,7,-28,31,24,25,'#ad775c');for(let y=7;y<=33;y++){const r=11+(y-7)*.17;cylinder(m,24,6,r,y,y,y%3===0?'#a46c53':'#bc8567');}
 cylinder(m,24,6,9,34,34,C.white);cylinder(m,24,6,6,34,34,C.glass);
 for(let y=10;y<31;y+=3)B(m,9,y,-29,31,1,1,'#8f604b');
 // M2: opaque dark galleries offset inside a larger glazed structural enclosure.
 glazing(m,-40,7,-30,39,27,35);B(m,-41,17,-26,20,17,21,C.black);B(m,-24,12,-9,25,18,20,'#434449');B(m,-36,27,-12,23,9,20,'#353b40');
 // M3: long low glass hall, with black box inside; foreground plaza remains open.
 glazing(m,-40,7,19,49,11,13);B(m,-29,10,21,25,10,8,C.black);B(m,-41,21,18,51,1,15,C.white);
 for(let x=-38;x<=6;x+=5)B(m,x,7,32,1,14,1,C.frame);
}
function songeun(m){
 m.base(28,30);for(let z=-22;z<=23;z++){const h=Math.round(9+(z+22)*1.25);for(let x=-19;x<=19;x++)for(let y=3;y<=h;y++)m.put(x,y,z,y%3===0?'#babbb3':'#c2c1b9');}
 // Tall street wall, one sloping plane descending toward the neighborhood.
 B(m,-7,37,24,2,16,1,C.black);B(m,5,8,24,2,9,1,C.black);
 for(let z=-17;z<=4;z++){const h=Math.max(0,Math.round((z+17)*.85));if(h)B(m,19,7,z,1,h,1,C.glass);}
 B(m,-20,3,-18,7,6,17,C.black);B(m,-23,3,-27,8,1,44,P.grass,'site');
}
function kukje(m){
 m.base(30,29);B(m,-19,3,-18,38,23,31,C.concrete);cylinder(m,-8,14,6,3,16,C.concrete);B(m,14,3,13,8,9,8,C.concrete);B(m,-15,19,13,10,6,5,C.concrete);
 // A voxel envelope follows the box and rounded stair appendage, not a separate tower.
 const body=[...m.cells.values()].filter(c=>c.part==='building');for(const c of body){const exposed=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!m.cells.has(`${c.x+dx},${c.y},${c.z+dz}`));if(exposed)m.put(c.x,c.y,c.z,(c.x+c.y+c.z)%3===0?'#cdd0c9':'#bec5c2');}
 B(m,16,3,21,4,7,1,C.black);for(let x=-18;x<19;x++)for(let z=-18;z<13;z++)m.put(x,26,z,C.white);
}
function monaco(m){
 m.base(32,29);glazing(m,-26,3,-23,53,12,47);
 // Extruded C-plan: two wings and rear bar; the central court stays open vertically.
 glazing(m,-25,15,-22,51,65,17);glazing(m,-25,15,-5,17,65,27);glazing(m,9,15,-5,17,65,27);
 const voids=[[-26,23,13,12,13,10],[15,42,13,12,14,10],[-26,60,13,12,12,10],[15,69,13,12,12,10],[-13,36,-23,12,13,10],[8,56,-23,12,12,10]];
 for(const [x,y,z,w,h,d]of voids){m.cut(x,y,z,x+w-1,y+h-1,z+d-1);B(m,x,y-1,z,w,1,d,C.black);B(m,x+1,y,z+1,w-2,1,2,P.grass,'landscape');}
 for(const z of [-24,24])for(let x=-26;x<26;x+=9){beam(m,[x,3,z],[x+9,14,z]);beam(m,[x+9,3,z],[x,14,z]);}
}
function hive(m){
 m.base(25,25);glazing(m,-17,3,-17,35,73,35);
 // Perforated shell separated from recessed glass by a two-voxel cavity.
 for(let y=3;y<=79;y++)for(let u=-21;u<=21;u++){
  const cx=((u+23)%6)-3,cy=((y+1)%6)-3,hole=cx*cx+cy*cy<5;
  const entry=y<16&&Math.abs(u+11)<(16-y)*.48;
  if(hole||entry)continue;for(const v of [-21,21]){m.put(u,y,v,C.white);m.put(v,y,u,C.white);}
 }
 B(m,-21,80,-21,43,1,43,C.white);B(m,-17,81,-17,35,1,35,C.black);
}
export const expansionDefinitions=[
 [102,'종로타워','Jongno Tower','종로구',jongno,'세 코어 · 하부 곡면과 상부 직육면체 · 공중에 뜬 고리와 관통 보이드','https://www.rvapc.com/works/jongno-tower/'],
 [108,'강남 교보타워','Kyobo Tower','서초구',kyobo,'벽돌 쌍탑 · 뒤로 물러난 연결부 · 상부 유리 브리지','https://www.cja.co.kr/en-gb/projects/kyobo-tower'],
 [109,'GT타워','GT Tower East','서초구',gt,'대각선 방향 층 이동 · 연속 물결 입면 · 회전하지 않는 층판','https://www.arch2o.com/gt-tower-east-architectenconsort/'],
 [145,'경동교회','Kyungdong Church','중구',kyungdong,'접힌 벽돌 덩어리 · 상승하는 지붕 · 측면 진입 계단','https://www.koreatimes.co.kr/lifestyle/travel-food/20260802/church-without-a-cross-step-into-koreas-most-unusual-place-of-worship'],
 [149,'웰콤시티','Welcomm City','중구',welcomm,'하나의 콘크리트 기단 · 네 코르텐 매스 · 세 개의 열린 틈','https://iroje.com/project/welcomm-city/'],
 [152,'리움미술관','Leeum Museum','용산구',leeum,'테라코타 원통 · 분절된 검은 전시실 · 낮은 유리 교육동과 공용 마당','https://www.jeannouvel.com/en/projects/musee-leeum/'],
 [153,'송은','SONGEUN','강남구',songeun,'높은 도로변 벽 · 주거지로 낮아지는 하나의 경사 매스 · 측면 개구부','https://vmspace.com/eng/project/project_view.html?base_seq=MTg3Nw%3D%3D'],
 [154,'국제갤러리 K3','Kukje Gallery K3','종로구',kukje,'낮은 전시 상자 · 외부 원통 계단과 출입 돌출부 · 연속 은색 외피','https://divisare.com/projects/303895-so-il-iwan-baan-kukje-gallery-k3'],
 [155,'부띠크모나코','Boutique Monaco','서초구',monaco,'C형 평면 · 수직으로 열린 중정 · 불규칙하게 파인 정원 보이드','https://bldgblog.com/2007/11/study-in-mass/'],
 [156,'어반하이브','Urban Hive','강남구',hive,'후퇴한 유리 코어 · 관통 원형 구멍의 독립 외피 · 하부 사선 진입','https://www.archdaily.com/498056/urban-hive-archium']
];
export function makeExpansion(d){const [n,name,english,district,build,concept,source]=d,id=`PT-${n}`;const m=new VoxelModel(id,name,english,1.5,concept);build(m);return {...m.finish(),district,brief:concept,massConcept:concept,sources:[source],revision:1,batch:'2026-12-b02',reviewStatus:'사진·건축 자료 기반 매스 시안 · 비례 단순화 · 실측 아님'};}
