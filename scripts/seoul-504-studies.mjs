import {photographedStudies} from './seoul-504-photo-studies.mjs';
import {P} from './seoul-study-models.mjs';
import fs from 'node:fs';
const footprints=JSON.parse(fs.readFileSync(new URL('./seoul-504-footprints.json',import.meta.url),'utf8').replace(/^\uFEFF/,''));
const register=JSON.parse(fs.readFileSync(new URL("./seoul-504-register.json",import.meta.url)));
function gable(m,x,z,w,d,y,color){
 for(let dx=-w;dx<=w;dx++){
   const rise=Math.floor((w-Math.abs(dx))/2);
   m.box(x+dx,y,z,x+dx,y+rise,z+d,color);
   m.box(x+dx,y+rise+1,z-1,x+dx,y+rise+1,z+d+1,P.dark);
 }
}
function ribbon(m,w,d,h,wall,step=3){
 m.box(-w,0,-d,w,h,d,wall);
 for(let y=2;y<h;y+=step){
   for(let x=-w+1;x<w;x+=3)m.box(x,y,d,x+1,y,d,P.glass);
   for(let z=-d+1;z<d;z+=3)m.box(w,y,z,w,y,z+1,P.glass);
 }
 m.box(-w,h+1,-d,w,h+1,d,P.trim);
}
function actual(m,fp,row){
 const rings=fp.rings??[fp.outline],points=rings.flat();
 const width=Math.max(...points.map(p=>p[0])),depth=Math.max(...points.map(p=>p[1]));
 const pitch=Math.max(1,width/32,depth/32);
 m.pitch=pitch;
 const fallback=row.category==='주거'?30:/타워/.test(row.name)?42:/체육|시장/.test(row.name)?12:16;
 const top=Math.max(2,Math.round((fp.height||fp.floors*3.3||fallback)/pitch));
 const floor=Math.max(2,Math.round(fp.floors?top/fp.floors:3.4/pitch));
 for(let x=0;x<width/pitch;x++)for(let z=0;z<depth/pitch;z++){
   const px=(x+.5)*pitch,pz=(z+.5)*pitch;
   let inside=false;
   for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
     const [a,b]=ring[i],[c,d]=ring[j];
     if((b>pz)!==(d>pz)&&px<(c-a)*(pz-b)/(d-b)+a)inside=!inside;
   }
   if(inside){
     m.box(x,0,z,x,top,z,P.stone);
     if((x+z)%4!==0)for(let y=2;y<top;y+=floor)m.put(x,y,z,P.glass);
     m.put(x,top,z,P.silver);
   }
 }
}
export function candidateStudy(row){
 if(photographedStudies[row.id])return photographedStudies[row.id];
 const n=row.name,cat=row.category, fp=footprints[row.id];
 const record=register[row.id];
 if(record){
   const source=record.survey?'국토지리정보원 1:1,000 수치지도':'국토교통부 건물통합정보';
   const basis=[source,record.name,record.floors?record.floors+'층':'',record.height?record.height+' m':'높이 추정'].filter(Boolean).join(' · ');
   return [basis,m=>actual(m,record,row),{sources:[record.survey?'https://map.ngii.go.kr/':'https://data.edmgr.kr/dataView.do?id=vworld_open_30524'],referenceId:record.ufid,reviewStatus:basis+' · 사진·로드뷰 입면 검증 전'}];
 }
 if(row.id==='BLD-0325')return ['연구동 사이의 틈, 연결 아트리움과 직조형 차양',m=>{
   m.pitch=2;
   for(const x of [-24,-6,12])m.box(x,0,-12,x+12,18,4,P.silver);
   for(let x=-24;x<=24;x++){
     m.box(x,0,2,x,18,5,"#496575");
     const gap=Math.abs(x-8)<3;
     for(let y=3;y<=19;y++){
       if(gap&&y<=14)continue;
       const z=6+Math.round((y-3)*.17)+Math.round(1.5*Math.cos(x/9));
       if((x+y)%4===0||(x-y+80)%4===0)m.box(x,y,z-1,x,y,z,P.light);
       if((x+y+1)%4===0)m.put(x,y,z+1,P.silver);
     }
   }
   for(let x=-30;x<1;x++){
     const z=10+Math.round(2*Math.cos(x/6));
     const soffit=2+Math.round(2*(1+Math.cos((x+12)/7))/2);
     m.box(x,0,4,x,soffit-1,z-1,"#485b60");m.box(x,soffit,4,x,6,z+1,P.light);
   }
 },{sources:['https://www.haeahn.com/en/project/detail.do?prjctSeq=1431','https://www.architectmagazine.com/project-gallery/kolon-one-only-tower_o/'],photoUrl:'https://www.haeahn.com/upload/prjctmain/20180823165800866813.jpg',streetUrl:'https://map.kakao.com/?panoid=1212869146&pan=95&tilt=5&zoom=0&map_attribute=ROADVIEW',reviewStatus:'설계사 전경·마곡동로 로드뷰(2026.07) 대조 · 차양의 개구부와 저층부 처마 반영'}];
 if(row.id==='BLD-0437')return ['수면 위 부체와 부풀어 오르는 꽃잎형 외피',m=>{
   m.pitch=1.8;
   for(let x=-25;x<=25;x++)for(let z=-16;z<=16;z++){
     if((x/25)**2+(z/16)**2<1)m.box(x,0,z,x,1,z,P.stone);
     for(const [cx,cz,rx,rz,h] of [[-13,3,9,7,5],[-6,-1,13,10,10],[2,-4,10,9,16],[11,1,10,9,11]]){
       const radius=Math.hypot((x-cx)/rx,(z-cz)/rz);
       for(let y=2;y<=h;y++){
         const edge=.8+.2*(y-2)/(h-2);
         if(radius>edge)continue;
         const band=y===h||y%5===0||((x+z)%5===0&&radius>edge-.13);
         m.put(x,y,z,band?'#829fa3':(cx===2?'#6697a1':'#386875'));
       }
     }
   }
   for(let z=-9;z<=0;z++)m.box(-4,16,z,-4,17+Math.round((z+9)/3),z,P.silver);
 },{sources:['https://www.somesevit.co.kr/kr/business/gavit/introduce.do','https://www.sfac.or.kr/down/daisy/munhwa_202605.pdf'],photoUrl:'https://www.somesevit.co.kr/images/business/sub_visual_gavit2.jpg',streetUrl:'https://map.kakao.com/?panoid=1039022408&pan=278&tilt=5&zoom=0&map_attribute=ROADVIEW',reviewStatus:'운영사 수변 전경·반포공원 원경(2015.03) 대조 · 층별 곡면 유리와 옥상 윤곽 반영'}];
 if(fp)return ['공개 지도에서 식별한 개별 건물 외곽선의 복셀 매스',m=>actual(m,fp,row),{sources:[fp.source,fp.site].filter(Boolean),attribution:'© OpenStreetMap contributors',reviewStatus:'지도 외곽선 기반 시안 · 대표 동과 높이 검토 필요'}];
 const tall=/타워|트리마제|더샵스타시티|SKY-L65|테크노마트/.test(n);
 const wide=/종합|중앙|대학교|광역|국제/.test(n);
 const w=wide?11:8,d=wide?6:5;
 if(/대웅전|한옥|봉황각|옛집/.test(n))return ['기단과 처마를 둔 목구조 매스',m=>{
   m.box(-9,0,-6,9,1,6,P.stone);m.box(-7,2,-4,7,5,4,P.trim);
   for(let x=-7;x<=7;x+=3)m.box(x,2,5,x,5,5,'#854d3c');
   for(let i=0;i<4;i++)m.box(-9+i,6+i,-6+i,9-i,6+i,6-i,P.dark);
 }];
 if(/성당|스팀슨관|경희대학교 본관|이화여자대학교 대강당/.test(n))return ['박공 본체와 수직 탑',m=>{
   ribbon(m,5,9,5,'#9e7869');gable(m,0,-9,5,18,6,P.stone);
   m.box(-6,0,4,-3,12,8,P.stone);gable(m,-5,4,2,4,13,P.stone);
   for(let z=-7;z<=6;z+=3)m.box(5,2,z,5,4,z,P.dark);
 }];
 if(/주경기장/.test(n))return ['트랙을 감싸는 개방형 관람석',m=>{
   for(let x=-16;x<=16;x++)for(let z=-10;z<=10;z++){
     const r=(x/16)**2+(z/10)**2;
     if(r<=1)m.box(x,0,z,x,r>.65?Math.ceil((r-.65)*12):0,z,r>.65?P.stone:r>.42?'#a06350':P.grass);
   }
 }];
 if(/체육|스포츠|스케이트장|에스팩토리|제분|우편집중/.test(n))return ['넓은 무주 홀과 낮은 부속동',m=>{
   ribbon(m,11,7,5,P.stone);gable(m,0,-7,11,14,6,P.silver);m.box(-8,0,8,7,3,10,P.glass);
   if(/제분/.test(n))for(let x=-9;x<=5;x+=4)m.box(x,0,-10,x+2,12,-8,P.trim);
 }];
 if(/역 역사|역 민자역사|터미널|용산역/.test(n))return ['긴 대합실과 승하차 캐노피',m=>{
   ribbon(m,14,5,5,P.silver);m.box(-15,5,5,15,5,9,P.trim);
   for(let x=-14;x<=14;x+=4)m.box(x,0,8,x,4,8,P.dark);
 }];
 if(/시장/.test(cat)&&/시장/.test(n))return ['상점 열과 중앙 아케이드',m=>{
   for(const x of [-6,3])m.box(x,0,-10,x+3,4,10,P.stone);
   for(let z=-9;z<10;z+=3)for(const x of [-2,2])m.box(x,0,z,x,4,z,P.dark);
   gable(m,0,-10,7,20,5,P.glass);
 }];
 if(/주택|담연재|경리계단/.test(n))return ['엇갈린 저층 매스와 테라스',m=>{
   ribbon(m,5,4,3,P.stone);m.box(-4,4,-4,3,7,2,P.trim);m.box(-3,5,3,1,6,3,P.glass);
   for(let i=0;i<4;i++)m.box(4-i,0,5+i,5,i,5+i,P.paving);
 }];
 if(cat==='주거')return ['공동주택 주동과 반복 발코니',m=>{
   const h=tall?30:/한강맨션|주공3단지|시영/.test(n)?9:/주공|신시가지/.test(n)?15:21;
   ribbon(m,tall?5:9,4,h,P.stone);
   for(let y=3;y<h;y+=3)for(const x of (tall?[-4,1]:[-8,-2,4]))m.box(x,y,5,x+3,y,5,P.trim);
 }];
 if(/미술관|박물관|기념관|문화회관|예술|아트|뮤지엄|영화|전시관|시네/.test(n))return ['전시·공연 홀과 낮은 진입 로비',m=>{
   ribbon(m,8,6,7,P.stone);m.box(-10,0,7,6,3,10,P.glass);m.box(-11,4,6,7,4,11,P.trim);
 }];
 if(/도서관|문학관|책방/.test(n))return ['채광면과 단차를 둔 열람동',m=>{
   ribbon(m,8,5,5,P.stone);m.box(-7,6,-4,3,8,3,P.trim);m.box(-7,6,4,3,7,4,P.glass);
 }];
 if(cat==='교육·연구'||/학교|대학/.test(n))return ['교실 날개와 중앙 출입부',m=>{
   ribbon(m,12,d,8,P.stone);
   m.box(-3,0,d+1,3,9,d+2,P.trim);m.box(-2,1,d+3,2,6,d+3,P.glass);
 }];
 if(cat==='상업·시장')return ['넓은 판매층과 전면 출입구',m=>{
   const h=tall?20:/마트|코스트코|이케아/.test(n)?5:11;
   ribbon(m,11,7,h,P.trim);m.box(-6,0,8,6,3,8,P.glass);m.box(-8,4,7,8,4,9,P.dark);
 }];
 if(cat==='업무·산업'||tall)return ['저층 기단과 수직 업무동',m=>{
   const h=tall?25:/우체국|연구소/.test(n)?7:15;
   ribbon(m,9,6,3,P.stone);m.box(-6,4,-5,6,h,4,P.glass);
   for(let x=-6;x<=6;x+=3)m.box(x,4,5,x,h,5,P.silver);
 }];
 return ['공공시설 본체와 전면 현관',m=>{
   ribbon(m,w,d,/구청|병원|의료원/.test(n)?12:6,P.stone);
   m.box(-3,0,d+1,3,5,d+1,P.glass);m.box(-4,4,d+2,4,4,d+4,P.trim);
 }];
}
