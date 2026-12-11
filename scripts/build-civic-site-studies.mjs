import fs from 'node:fs';
import {VoxelModel} from './seoul-study-models.mjs';
import {publish,saveCatalog,pottery,station} from './civic-study-models.mjs';
import {architecturalStudies} from './civic-landmark-studies.mjs';

const sites=JSON.parse(fs.readFileSync(new URL('civic-site-sections.json',import.meta.url)));
const briefs={
  293:['mixed','청량리역 42층 랜드마크타워의 저층 기단과 섹션오피스가 들어간 본체'],
  254:['stone','순헌관의 긴 강의동과 낮은 접근부'],255:['brick','성수시작점의 적갈색 상층과 들어간 저층'],265:['curtain','주거 타워 옆 33층 업무동의 수직 외피'],267:['curtain','성수 SK V1센터 I의 17층 업무동과 하부 기단'],
  317:['hanok','가구박물관 나동의 꺾인 마당과 겹처마'],327:['brick','돈암동성당의 벽돌 예배당과 분절된 지붕'],336:['stone','운정그린캠퍼스에서 높이가 다른 강의동과 그 사이 공간'],
  350:['industrial','창동 유통센터 A동의 낮고 넓은 매장과 서비스동'],354:['housing','창동주공 301동의 꺾이는 주동과 계단실'],366:['stone','보건지소가 들어선 상계2동 공공복합청사의 입면'],
  395:['grid','본관 겸 제1강의관의 금속 창틀과 유리 모서리'],398:['housing','신촌 101동의 여러 방향을 보는 주거 날개'],399:['brick','홍제동 성당에서 길게 이어지는 예배 공간'],400:['stone','명지대 행정동의 대지 단차와 낮은 연결부'],
  402:['curtain','마포구청 행정동과 낮은 공공시설의 높이 차'],415:['mixed','목동점이 입점한 트라팰리스 웨스턴에비뉴의 저층부와 타워'],423:['stone','운동장과 마주보는 목동고 교실동의 평면'],433:['housing','방화2단지 201동의 긴 판상 주동'],
  435:['grid','E13 연구동의 긴 외피와 층별 유리 띠'],436:['temple','약사사 대웅전의 월대와 넓은 기와지붕'],437:['airport','국내선 청사의 긴 출발층 차양과 항공기 쪽으로 뻗는 평면'],
  446:['housing','신도림대림 101동의 단차와 계단실'],461:['housing','관악산벽산타운1단지 101동의 날개와 반복 발코니'],475:['grid','수출입은행 본점의 업무층과 낮은 기단'],477:['civic','장승배기 신청사의 10층 업무동과 낮은 민원 공간'],
  482:['mixed','이수자이 저층 상가와 올라가는 주거동'],487:['grid','310관의 긴 교육동과 아래로 물러난 외부 통로'],495:['brick','관악청소년센터의 벽돌색 외벽과 현관'],
  510:['housing','방배 삼호1차 2동의 굴절된 판상 주동'],515:['stone','강남구청 본관의 낮은 행정동과 접근부'],531:['warm','강동청소년센터의 황토색 면과 유리 단부'],540:['warm','한영외고 교사동의 밝은 수직 코어와 교실 날개'],542:['mixed','저층 상업시설 위에 업무동이 올라간 고덕 복합건물']
};
const palettes={stone:['#c9c8ba','#808e8f'],brick:['#a27864','#66797a'],curtain:['#aaaead','#668b95'],grid:['#adac9f','#728a92'],industrial:['#a6b8aa','#6a8482'],housing:['#d9d6c9','#8b9da4'],mixed:['#bcc1ba','#738e99'],civic:['#b8b4a5','#73979c'],warm:['#c09670','#72999d'],temple:['#a48067','#576769'],hanok:['#a08162','#585c5c'],airport:['#c5cdca','#70979a']};

function contains(rings,x,z){
  let inside=false;
  for(const r of rings)for(let i=0,j=r.length-1;i<r.length;j=i++){
    const [a,b]=r[i],[c,d]=r[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
  }
  return inside;
}
function surveyModel(site,style){
  const ring=site.rings[0];
  // Snap the local axes to the dominant wall direction. Preserve inner rings as voids.
  let sx=0,sz=0;
  for(let i=1;i<ring.length;i++){
    const dx=ring[i][0]-ring[i-1][0],dz=ring[i][1]-ring[i-1][1],length=Math.hypot(dx,dz);
    const a=4*Math.atan2(dz,dx);sx+=length*Math.cos(a);sz+=length*Math.sin(a);
  }
  const angle=Math.atan2(sz,sx)/4,co=Math.cos(angle),si=Math.sin(angle);
  const rotate=([x,z])=>[x*co+z*si,z*co-x*si];
  const rings=site.rings.map(r=>r.map(rotate)),points=rings.flat();
  const axisBounds=k=>[Math.min(...points.map(p=>p[k])),Math.max(...points.map(p=>p[k]))];
  const [x0,x1]=axisBounds(0),[z0,z1]=axisBounds(1);
  const floorHeight=style==='housing'?2.9:3.6;
  const measured=site.samples.map(p=>p[2]-site.ground).filter(h=>h>0).sort((a,b)=>a-b);
  const designHeight=site.height||measured[Math.floor(measured.length*.9)]||site.floors*floorHeight;
  const pitch=Math.max(.65,Math.round(Math.max(Math.max(x1-x0,z1-z0)/43,designHeight/43)*10)/10);
  const W=Math.ceil((x1-x0)/pitch),D=Math.ceil((z1-z0)/pitch);
  const m=new VoxelModel(site.id,site.registeredName,site.id+' site study',pitch,'');
  const layers=new Map(),[wall,window]=palettes[style];
  // The DSM and the public building register can describe different construction dates.
  const heights=site.samples.map(([x,z,h])=>[...rotate([x,z]),h-site.ground]).filter(s=>s[2]>1);
  const override={'PT-293':42*3.45,'PT-265':33*3.8,'PT-267':17*3.8,'PT-477':10*3.8,'PT-542':21*3.7};
  const nominal=override[site.id]||site.height||Math.max(4,site.floors*(style==='housing'?2.9:3.6));
  const historicMismatch=Boolean(override[site.id]);
  const sorted=heights.map(p=>p[2]).sort((a,b)=>a-b);
  const high=sorted[Math.floor(sorted.length*.94)]||nominal;
  const extent=Math.max(x1-x0,z1-z0);
  function height(x,z,u,v){
    if(style==='temple'||style==='hanok'){
      const spine=W>=D?v:u;
      return nominal*(.63+.37*(1-Math.abs(2*spine-1)));
    }
    if(historicMismatch){
      if(site.id==='PT-293')return u>.17&&u<.86&&v>.12&&v<.87?nominal:nominal*.17;
      if(site.id==='PT-542')return v<.32&&u>.12&&u<.9?nominal:nominal*.19;
      if(site.id==='PT-477')return u>.42&&v<.8?nominal:nominal*.39;
      if(site.id==='PT-267')return u>.16&&u<.88&&v<.79?nominal:nominal*.25;
      return nominal;
    }
    if(heights.length<3)return nominal;
    const nearest=heights.map(([a,b,h])=>({d:Math.hypot(a-x,b-z),h})).sort((a,b)=>a.d-b.d).slice(0,3);
    const [first]=nearest;
    const group=nearest.filter(p=>Math.abs(p.h-first.h)<Math.max(3.2,high*.13));
    let sum=0,weight=0;
    for(const p of group){const w=1/Math.max(1,p.d)**2;sum+=p.h*w;weight+=w;}
    const meter=sum/weight;
    const step=style==='housing'||style==='curtain'?3:Math.max(1.6,extent/34);
    return Math.max(3,Math.round(Math.min(meter,Math.max(high,nominal)*1.06)/step)*step);
  }
  m.box(-3,0,-3,W+2,1,D+2,'#b6b5a5','site');
  m.box(-3,2,-3,W+2,2,D+2,'#c9c5b6','site');
  for(let x=0;x<W;x++)for(let z=0;z<D;z++){
    const mx=x0+(x+.5)*pitch,mz=z0+(z+.5)*pitch;
    if(!contains(rings,mx,mz))continue;
    layers.set(x+','+z,Math.max(3,Math.round(height(mx,mz,(x+.5)/W,(z+.5)/D)/pitch)));
  }
  const floor=Math.max(2,Math.round((style==='housing'?3:4)/pitch));
  for(const [key,top] of layers){
    const [x,z]=key.split(',').map(Number);
    const neighbors=[[x+1,z],[x-1,z],[x,z+1],[x,z-1]].map(pair=>layers.get(pair.join(','))||0);
    const exposedFrom=Math.min(...neighbors);
    for(let y=1;y<=top;y++){
      let color=wall,part='building';
      if(y===top)color=style==='temple'||style==='hanok'?'#526263':'#a1aaa2';
      else if(y>exposedFrom){
        const grid=style==='curtain'||style==='grid'||style==='mixed'||style==='airport';
        const glass=y%floor!==0&&(grid?(x+z)%6!==0:(x+z)%4<=1);
        if(glass){color=window;part=grid?'glass':'building';}
        if((style==='temple'||style==='hanok')&&y>top*.65){color='#566466';part='building';}
      }
      m.put(x,2+y,z,color,part);
    }
    if((style==='temple'||style==='hanok')&&neighbors.includes(0)){
      for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]])if(!layers.has([x+dx,z+dz].join(',')))m.put(x+dx,top+1,z+dz,'#586463');
    }
    if(style==='airport'&&neighbors.includes(0)&&z>D*.6&&top*pitch>8){
      const y=2+Math.round(6/pitch);m.box(x,y,z,x,y,z+2,'#afbab7');
    }
  }
  return m;
}
publish(station(),{type:'교통 · 1차',note:'광장 쪽 금속 외피가 유리 출입면을 감싸고 지붕의 양 끝이 올라갑니다.',reference:'https://eticket.srail.kr/cms/archive.do?pageId=KR0406010000'});
publish(pottery(),{type:'문화 · 1차',note:'옹기문화마당의 단층 ㄱ자 배치, 안마당을 향해 열린 데크와 목재 처마를 확인하세요.',reference:'https://ecatalog.jungnang.go.kr/src/viewer/download.php?host=main&no=1&site=20250114_133432#page=9'});
for(const site of sites){
  const [style,feature]=briefs[+site.id.slice(3)];
  publish(surveyModel(site,style),{type:'3차 · 매스 검토본',note:feature+'을 중심으로 원본과 비교하세요. 공개 공간자료를 큐브로 옮긴 1차 시안이며 개구부·입면 검수가 남았습니다.',reference:site.place});
}
for(const {model,note,reference} of architecturalStudies())publish(model,{type:'3차 · 건축 연구 시안',note,reference});
saveCatalog();

