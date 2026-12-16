import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {courtyardDesigns} from './seoul-courtyard-reconstructions.mjs';
import {publicDesigns} from './seoul-public-reconstructions.mjs';
import {VoxelModel} from './seoul-study-models.mjs';
import {faces, glb} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';

const stone='#d4c9ae', trim='#e6dfcc', glass='#526f79', wood='#995342';
function octagon(m,r,y0,y1,color,part){
  for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)
    if(Math.abs(x)+Math.abs(z)<=Math.round(r*Math.SQRT2))m.box(x,y0,z,x,y1,z,color,part);
}
function palace(m){
  m.base(37,37);
  octagon(m,29,3,6,stone,'site');
  const roof='#545b5b', green='#376c5f';
  for(const [floor,r,wallHeight,outer,slope] of [[7,21,10,27,5],[22,16,7,23,5],[34,12,7,19,9]]){
    octagon(m,r-5,floor,floor+wallHeight-1,'#8f5441');
    octagon(m,r-5,floor+2,floor+wallHeight-2,'#44675c');
    octagon(m,r+1,floor+wallHeight-1,floor+wallHeight-1,'#79664d');
    for(let i=0;i<8;i++){
      const angle=(i+.5)*Math.PI/4, x=Math.round(r*Math.cos(angle)),z=Math.round(r*Math.sin(angle));
      m.box(x-1,floor,z-1,x+1,floor+wallHeight-2,z+1,wood);
      m.box(x-2,floor+wallHeight-2,z-2,x+2,floor+wallHeight-1,z+2,green);
    }
    for(let j=0;j<slope;j++){
      const radius=Math.round(outer-(outer-(floor===34?3:r-4))*Math.sqrt(j/Math.max(1,slope-1)));
      const y=floor+wallHeight+j;
      octagon(m,radius,y,y,roof);
      for(let x=-radius;x<=radius;x++)for(let z=-radius;z<=radius;z++){
        if(!m.cells.has([x,y,z].join(',')))continue;
        const u=Math.max(Math.abs(x),Math.abs(z)),v=Math.min(Math.abs(x),Math.abs(z));
        const hip=u>0&&Math.abs(v-u*(Math.SQRT2-1))<.6;
        if(hip)m.put(x,y,z,'#84857b');
        else if(j===0&&(u===radius||u+v===Math.round(radius*Math.SQRT2)))m.put(x,y,z,'#8a8676');
      }
    }
    // Raised hips share a vertical face with the roof course beneath them.
    for(let i=0;i<8;i++){
      const angle=(i+.5)*Math.PI/4;
      for(let t=0;t<=5;t++){
        const radius=(outer-t)/Math.cos(Math.PI/8);
        const x=Math.round(radius*Math.cos(angle)),z=Math.round(radius*Math.sin(angle));
        for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)
          if(m.cells.has([x+dx,floor+wallHeight,z+dz].join(',')))m.put(x+dx,floor+wallHeight+1,z+dz,roof);
      }
    }
  }
  for(let x=-28;x<=28;x++)for(let z=-28;z<=28;z++){
    const edge=Math.max(Math.abs(x),Math.abs(z))===28||Math.abs(x)+Math.abs(z)===40;
    if(!edge||Math.abs(x)+Math.abs(z)>40||Math.abs(x)<5||Math.abs(z)<5)continue;
    m.put(x,7,z,'#c1b69d','site');if((x+z)%4===0)m.put(x,8,z,stone,'site');
  }
  m.box(-1,50,-1,1,52,1,'#aa9064');m.put(0,53,0,'#826f50');
  for(const sign of [-1,1])for(let i=0;i<4;i++)
    for(let z=30;z<=33-i;z++)m.box(-4,3+i,sign*z,4,3+i,sign*z,stone,'site');
}
function kyobo(m){
  m.base(24,19);
  const brick='#a65d46', shadow='#58453f';
  for(const side of [-1,1]){
    const left=side<0?-20:6,right=side<0?-6:20;
    m.box(left,3,-14,right,66,14,brick);
    // The broad street ends stay largely solid; the long returns carry the slats.
    for(let y=7;y<=62;y+=3)for(const x of [left,right])
      m.box(x,y,-13,x,y,12,shadow);
    for(let y=6;y<63;y++)m.put(Math.round((left+right)/2),y,14,y%3===0?brick:shadow);
    m.cut(left+3,59,-12,right-3,64,-10);
    m.cut(left,59,-9,right,64,-5);
    m.cut(left,59,4,right,64,8);
  }
  m.box(-6,4,-7,6,48,2,glass,'glass');
  for(let y=8;y<48;y+=4)m.box(-6,y,3,6,y,3,'#82979a');
  m.box(-7,52,-3,7,59,3,glass,'glass');
  for(let x=-6;x<=6;x+=3)m.box(x,52,4,x,59,4,'#869795');
  m.box(-12,9,4,12,11,14,brick);
  m.box(-8,3,4,8,8,9,glass,'glass');m.box(-7,3,10,7,3,16,stone,'site');
  m.cut(-4,4,9,4,7,9);
}
function trade(m){
  m.base(21,24);
  const blue='#71838d',silver='#acb3b5', dark='#395263';
  for(let y=3;y<=101;y++){
    const stage=[21,43,64,84,96].filter(h=>y>h).length;
    const end=17-stage*4;
    for(const side of [-1,1]){
      const left=side<0?-14:4,right=side<0?-4:14;
      m.box(left,y,-15,right,y,end,y%3===0?'#667881':blue);
      m.box(left,y,end,right,y,end,silver);
      for(let x=left+2;x<right;x+=3)m.put(x,y,-15,'#82939b');
      for(let z=-14;z<end;z+=3)m.put(side<0?left:right,y,z,y%3===0?'#657783':'#8c999d');
    }
    m.box(-3,y,-15,3,y,end-3,y%3===0?'#68818b':dark,'glass');
  }
  for(let z=11;z<=17;z++)m.box(-3,3,z,3,3+Math.floor((17-z)*1.45),z,silver);
  m.box(-5,7,13,5,8,19,'#bec5bf');m.box(-3,3,12,3,6,13,dark,'glass');
}
function assembly(m){
  m.base(47,36);
  m.box(-39,3,-23,39,7,20,stone,'site');
  for(let i=0;i<5;i++)m.box(-13,3+i,21,13,3+i,30-i*2,trim,'site');
  m.box(-34,8,-18,34,24,14,'#d8cfc1');
  m.cut(-6,8,10,6,23,14);
  m.box(-6,8,9,6,22,9,'#4f6168','glass');
  for(let x=-5;x<=6;x+=3)m.box(x,8,9,x,22,9,'#868b88');
  for(const x of [-34,34])for(let z=-16;z<=12;z+=4)for(const y of [10,14,18,22])
    m.box(x,y,z,x,y+1,z+2,glass,'glass');
  for(let x=-31;x<=31;x+=3)for(const y of [10,14,18,22])
    m.box(x,y,-18,x+1,y+1,-18,glass,'glass');
  for(let x=-31;x<=31;x+=3)for(const y of [10,14,18,22])
    if(Math.abs(x)>6)m.box(x,y,14,x+1,y+1,14,glass,'glass');
  for(const x of [-37,-27,-17,-7,7,17,27,37])for(const z of [-21,18])
    m.box(x-1,8,z-1,x+1,25,z+1,trim);
  for(const x of [-37,37])for(const z of [-12,-2,8])m.box(x-1,8,z-1,x+1,25,z+1,trim);
  m.box(-40,25,-24,40,26,21,trim);m.box(-39,27,-23,39,27,20,'#88aaad');
  for(let x=-16;x<=16;x++)for(let z=-16;z<=16;z++){
    const radius=Math.hypot(x,z);if(radius>16)continue;
    m.box(x,28,z-2,x,31,z-2,Math.round(Math.atan2(z,x)*15)%3===0?glass:trim);
    m.box(x,32,z-2,x,32+Math.round(8*Math.sqrt(1-(radius/16)**2)),z-2,'#9cbdae');
  }
}
function opera(m){
  m.base(41,39);
  for(let x=-30;x<=30;x++)for(let z=-30;z<=30;z++){
    const d=Math.hypot(x,z);
    if(d<=24)m.box(x,3,z,x,8,z,glass,'glass');
    if(d<=27)m.box(x,9,z,x,14,z,stone);
    if(d<=27&&(z>7||z<-12))m.put(x,12,z,'#6e898f');
    if(d<=22)m.box(x,15,z,x,21,z,glass,'glass');
    if(d<=30){
      const crown=23+Math.round(3*(1-d/30)**1.5);
      const rib=Math.abs(Math.sin(24*Math.atan2(z,x)))<.13;
      m.box(x,22,z,x,crown,z,d>29?'#606d69':rib?'#7c9288':'#899b8c');
      if(d>26)m.put(x,22,z,'#ac936c');
    }
    if(d<=5)m.box(x,26,z,x,31,z,'#657d73');
  }
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,x=Math.round(26*Math.cos(a)),z=Math.round(26*Math.sin(a));
    m.box(x,15,z,x+1,21,z+1,trim);
    if(i%2===0)m.box(x,3,z,x+1,8,z+1,stone);
  }
  m.box(-17,3,-32,15,22,-14,'#c6c3b7');
  for(const y of [6,11,16])m.box(-15,y,-32,13,y,-32,'#728b90');
  // Radial frames separate glazed bays in the recessed upper lobby.
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,x=Math.round(22*Math.cos(a)),z=Math.round(22*Math.sin(a));
    m.box(x,15,z,x,21,z,'#9da8a1');
  }
  for(let x=-7;x<=7;x++)for(let z=22;z<=26;z++){
    const y=6+(z<24?1:0);m.box(x,y,z,x,y+1,z,'#b9b6a8');
  }
  m.box(-20,3,-18,-13,16,-5,stone);
  // Side stair rises along the circular lobby to a terrace at its upper door.
  for(let z=8;z<=30;z++){
    const tread=Math.max(2,Math.min(10,3+Math.floor((29-z)/2)));
    m.cut(23,tread+1,z,27,Math.max(tread+5,15),z);
    m.box(23,3,z,27,tread,z,stone,'site');
  }
  m.box(14,10,7,28,10,15,stone,'site');m.cut(17,11,9,28,15,15);
  m.box(16,11,9,16,14,14,glass,'glass');
}
function stadium(m){
  function roofTop(x,z,row){
    const ax=Math.abs(x),az=Math.abs(z);
    const longSide=az-16>=ax-26;
    const bay=longSide?ax%16:az%12,halfBay=longSide?8:6;
    const fold=Math.round(2*Math.abs(bay-halfBay)/halfBay);
    return 20+Math.round((16-row)*.17)+fold+Math.round(2*Math.max(ax/43,az/33)**3);
  }
  m.base(49,39);
  for(let x=-45;x<=45;x++)for(let z=-36;z<=36;z++){
    const ax=Math.abs(x),az=Math.abs(z);
    const row=Math.max(ax-26,az-16,Math.ceil((ax+az-39)*.7));
    if(row<=0){
      const white=ax<=22&&az<=13&&(ax===22||az===13||x===0||Math.abs(Math.hypot(x,z)-4)<.45);
      m.put(x,3,z,white?'#e2e2ba':ax<=23&&az<=14?(Math.floor((x+25)/5)%2?'#729b68':'#84a978'):'#979383','site');continue;
    }
    if(row>19)continue;
    if(row>16){
      const eave=roofTop(x,z,row);
      m.box(x,eave-2,z,x,eave,z,row===19?'#a3a8a6':'#d7dedb');
      continue;
    }
    const y=3+Math.floor(row*.65)+(row>8?2:0);
    m.box(x,3,z,x,y,z,row===8?'#b7afa1':'#aaa9a0');
    if(row>=14){
      for(let level=5;level<y;level++){
        const bay=(ax-26>az-16?az:ax)%8;
        const skin=level===8||level===12?'#c1c1b5':bay<2?'#aaa99e':'#70828a';
        m.put(x,level,z,skin);
      }
      if((ax+az)%8>2)m.cut(x,4,z,x,6,z);
    }
    const aisle=ax>26?az%9===0:ax%10===0;
    if(!aisle&&row!==8&&row<=13&&(Math.abs(31*x+67*z+13*x*z)%19===0))m.put(x,y+1,z,'#ad473e');
    if(row<4)continue;
    const roofY=roofTop(x,z,row)-1;
    const rib=(az-16>=ax-26?ax%16:az%12)===0;
    m.box(x,roofY-1,z,x,roofY+1,z,rib?'#aebbbd':'#dce1da');
    if(row>=15&&(ax%13===0||az%11===0))m.box(x,y+1,z,x,roofY,z,'#898e85');
  }
  for(const x of [-32,0,32])for(const sign of [-1,1]){
    const z=sign*31;m.box(x,3,z,x,29,z,'#8b938d');
    const anchorZ=sign*24;
    const outer=Math.max(Math.abs(x)-26,8,Math.ceil((Math.abs(x)+24-39)*.7));
    const anchorY=roofTop(x,24,outer);
    assert.ok(m.cells.has([x,anchorY,anchorZ].join(',')));
    let last=29;
    for(let step=1;step<=7;step++){
      const next=Math.round(29+(anchorY-29)*step/7);
      m.box(x,next,sign*(31-step),x,last,sign*(31-step),'#a5ada8');last=next;
    }
  }
}
function arcade(m){
  m.base(25,49);
  m.box(-8,2,-48,8,2,48,'#686b67','site');
  for(let z=-42;z<=42;z+=12){
    for(const x of [-15,14])m.box(x,3,z,x+1,9,z+2,stone);
    m.box(-16,9,z,16,10,z+2,trim);
  }
  m.box(-19,11,-44,19,19,44,'#c1bbad');
  for(const y of [13,16])for(const x of [-19,19])m.box(x,y,-43,x,y,43,glass,'glass');
  m.box(-16,20,10,16,25,38,'#c7b99f');
  // Residential wings wrap a court above the elongated commercial deck.
  for(const [l,b,r,f] of [[-16,-39,16,-31],[-16,-30,-9,3],[9,-30,16,-7]]){
    m.box(l,20,b,r,43,f,stone);
    for(let y=22;y<43;y+=3){
      for(let x=l+1;x<r;x+=3)for(const z of [b,f])m.box(x,y,z,x+1,y,z,glass);
      for(let z=b+1;z<f;z+=3)for(const x of [l,r])m.box(x,y,z,x,y,z+1,glass);
    }
  }
  for(let z=-44;z<=44;z++)assert.ok(!m.cells.has('0,6,'+z));
}
function gym(m){
  m.base(38,31);
  for(let x=-32;x<=32;x++)for(let z=-24;z<=24;z++){
    const d=Math.hypot(x/32,z/24);if(d>1)continue;
    m.box(x,3,z,x,7,z,'#afbdba');m.box(x,8,z,x,11,z,glass,'glass');
    m.box(x,12,z,x,14,z,'#a8b1ae');
    m.box(x,15,z,x,15+Math.round(9*Math.sqrt(1-d*d)),z,'#c5c9c6');
  }
  m.box(-12,3,15,10,9,25,glass,'glass');
  for(let x=-12;x<=10;x++)m.box(x,10,21,x,12+Math.round((x+12)*.23),25,'#d7d5c7');
  for(let i=0;i<6;i++)m.box(12,3+i,6,19,3+i,25-i*2,stone,'site');
  m.box(10,8,5,19,8,14,stone,'site');
}
function seokjo(m){
  m.base(42,28);
  m.box(-34,3,-14,34,6,14,stone);
  m.box(-32,7,-13,32,22,8,'#d3cbb7');
  for(let x=-30;x<=30;x+=4)for(const y of [8,15])m.box(x,y,8,x+1,y+4,8,glass,'glass');
  m.box(-34,23,-15,34,24,13,trim);
  for(const x of [-32,-26,-20,-14,-9,-5,4,9,14,20,26,32]){
    const z=Math.abs(x)<=14?16:12;
    m.box(x,7,z,x+1,22,z+1,trim);m.box(x-1,21,z-1,x+2,22,z+2,stone);
  }
  m.box(-16,3,10,16,6,18,stone);m.box(-16,23,10,16,24,19,trim);
  for(let y=0;y<6;y++)m.box(-16+y*3,25+y,11,16-y*3,25+y,19,y===0?trim:stone);
  for(let i=0;i<4;i++)m.box(-13,3+i,18,13,3+i,26-i*2,trim,'site');
  m.cut(-3,7,6,3,15,8);m.box(-3,7,5,3,15,5,glass,'glass');
}
function science(m){
  m.base(40,32);
  for(let x=-33;x<=33;x++){
    const bend=Math.round(Math.max(0,x+2)*.54),rear=-22+bend;
    const top=15+Math.floor((x+33)/19);
    m.box(x,3,rear+1,x,top,rear+12,'#777c79');
    m.box(x,top+1,rear,x,top+1,rear+13,'#7e926b');
    for(const y of [7,11,14])if((x+2*y+80)%18<8)m.put(x,y,rear+12,glass);
    if(x<=-20)m.box(x,3,rear+10,x,6,rear+13,glass,'glass');
    const front=17-Math.round((x+33)*.22);
    m.box(x,3,front-7,x,10,front,'#8e9086');
    m.box(x,11,front-7,x,11,front,'#9da78c');
  }
  m.box(23,3,-5,33,13,4,'#777c79');
  m.box(-33,3,-10,-24,8,11,glass,'glass');
}
function jongno(m){
  m.base(23,20);
  for(let x=-18;x<=18;x++)for(let z=-12;z<=14;z++){
    const radius=Math.hypot(x/19,(z+1)/15);
    if(radius<=1){
      m.box(x,3,z,x,54,z,'#678e95');
      if(radius>.85)for(let y=5;y<54;y+=3)m.put(x,y,z,'#9fb3b0');
    }
    if(Math.hypot(x/20,z/12)<=1){
      m.box(x,76,z,x,77,z,trim);m.box(x,78,z,x,81,z,glass);
      m.put(x,82,z,'#859da0');
    }
  }
  for(const [x,z] of [[-16,-4],[16,-4],[0,10]]){
    m.box(x-1,3,z-1,x+1,83,z+1,'#adbbba');
    for(let y=5;y<80;y+=5)m.box(x-2,y,z-2,x+2,y,z+2,'#73909a');
  }
}

const designs={...courtyardDesigns,...publicDesigns,'PT-179':arcade,'PT-173':gym,'PT-060':seokjo,'PT-050':science,'PT-102':jongno,'PT-132':palace,'PT-108':kyobo,'PT-107':trade,'PT-073':assembly,'PT-085':opera,'PT-022':stadium};
const additionalRevisions={"PT-112":["v02","겹월대 위 세 계단과 팔작지붕"],"PT-118":["v02","흰 박공과 낮은 온실 유리 지붕"],"PT-134":["v02","교차부 탑과 반원형 후진"],"PT-135":["v02","시계탑과 첨탑, 측랑 창과 후진"],"PT-142":["v04","벽돌 구관과 유리 신관 사이 마당"],"PT-145":["v02","부채처럼 돌아서며 높아지는 벽돌 벽"],"PT-150":["v02","마당을 한 바퀴 돌며 올라가는 회랑"],"PT-169":["v02","유리 로비 안쪽의 열린 튜브와 둥근 공연장 상부"],"PT-178":["v02","긴 양옆 데크와 상부동의 수직 코어"],"PT-519":["v03","금속 띠 안의 유리 여객홀과 현관"],"PT-002":["v03","긴 월대 위 19칸 툇간과 신실"],"PT-068":["v02","낮은 진입부와 전시동 사이 마당"],"PT-082":["v04","경사진 지면 위 캔틸레버와 트러스"],"PT-053":["v02","골목에 면한 박공지붕과 서로 다른 주택동"],"PT-061":["v02","낮은 중심에서 물결치는 테두리까지 이어지는 온실 지붕"],"PT-045":["v02","은빛 외피 아래의 아치형 입구"],"PT-055":["v02","경사지 계단과 테라스 위 열린 콘크리트 틀"],"PT-031":["v02","수목 사이의 낮은 처마와 높이가 다른 두 출입면"],"PT-065":["v04","높은 은색 띠와 한 장으로 덮인 야구장 지붕"],"PT-024":["v02","흰 탑신과 두 전망 높이, 방송 안테나"],"PT-035":["v02","성벽을 관통하는 홍예와 이층 문루"]};
const hints={'PT-010':'역 광장 쪽 반원 아치와 뒤의 녹청 돔','PT-056':'월대와 얇게 들린 처마 아래의 툇간','PT-047':'긴 콘크리트 골조의 열린 구간','PT-013':'잔디 지면 아래의 아치 열과 출입 단면','PT-179':'차로 양끝을 여는 기둥과 가로보 위 주거동','PT-173':'둘레벽에 앉은 돔과 비스듬한 진입동','PT-060':'정원 계단과 중앙 박공 열주의 접점','PT-050':'경사면에서 꺾여 연결되는 전시동과 녹지 지붕','PT-102':'곡면 유리 몸체 위 공중층과 세 지지축','PT-132':'팔각 기둥머리와 세 겹 처마의 접점','PT-108':'안으로 들어간 현관과 높은 유리 연결다리','PT-107':'옆면에서 도로 반대쪽으로 물러나는 다섯 단','PT-073':'대계단에서 열주 뒤 현관까지 이어지는 참','PT-085':'옆계단과 하부 유리문, 띠창과 처마 아래 회랑','PT-022':'관중석의 붉은 점과 지붕에 닿는 지지선'};
const folder='apps/web/public/studies/model-rules/', catalog=JSON.parse(fs.readFileSync(folder+'catalog.json'));
function measures(bytes){
  const j=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  return {bytes:bytes.length,gzip:gzipSync(bytes,{level:9}).length,triangles:j.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+j.accessors[p.indices].count/3,0),meshes:j.meshes.length};
}
function connected(model){
  const remaining=new Set(model.cells.keys()), stack=[[0,0,0]];remaining.delete('0,0,0');
  while(stack.length){
    const [x,y,z]=stack.pop();
    for(const p of [[x+1,y,z],[x-1,y,z],[x,y+1,z],[x,y-1,z],[x,y,z+1],[x,y,z-1]])if(remaining.delete(p.join(',')))stack.push(p);
  }
  assert.equal(remaining.size,0,model.id+' detached cubes: '+[...remaining].slice(0,3));
}
for(const id of process.argv.slice(2)){
  const baseline=additionalRevisions[id]?.[0]??(id==='PT-179'?'v04':'v02');
  const revision='v'+String(Number(baseline.slice(1))+1).padStart(2,'0');
  const hint=hints[id]??additionalRevisions[id]?.[1];
  assert.ok(designs[id]&&hint,'Unknown reconstruction '+id);
  const row=catalog.find(r=>r.id===id),memo='docs/modeling/records/'+id+'_'+revision+'.md';
  const run=(...args)=>execFileSync(process.execPath,args,{stdio:'inherit'});
  run('scripts/record-model.mjs','--check-sources',memo);
  const m=new VoxelModel(id,row.name,id,1,hint);
  designs[id](m);connected(m);
  // Keep the exhibition footprint comparable when the design grid changes.
  const oldModel=row.versions.find(v=>v.key===baseline);
  const oldBytes=fs.readFileSync(folder+oldModel.url);
  const oldJson=JSON.parse(oldBytes.subarray(20,20+oldBytes.readUInt32LE(12)));
  const extents=oldJson.meshes.flatMap(mesh=>mesh.primitives.map(p=>oldJson.accessors[p.attributes.POSITION]));
  const span=axis=>Math.max(...extents.map(a=>a.max[axis]))-Math.min(...extents.map(a=>a.min[axis]));
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(const c of m.cells.values()){
    minX=Math.min(minX,c.x);maxX=Math.max(maxX,c.x);minZ=Math.min(minZ,c.z);maxZ=Math.max(maxZ,c.z);
  }
  m.pitch=Math.max(.25,Math.round(4*Math.max(span(0),span(2))/Math.max(maxX-minX+1,maxZ-minZ+1))/4);
  const panels=faces(m.finish()),opts={shareVertices:true,compactFlat:true,shareFlatCorners:true};
  const before=measures(glb(m,panels,opts)),packed=glb(m,greedyFaces(panels),opts);
  const url='models/'+id+'_'+revision+'.glb',file=folder+url;
  fs.writeFileSync(file,packed);run('scripts/check-building-cubes.mjs',file);
  const v2=row.versions.find(v=>v.key===baseline),v3={key:revision,url,...measures(packed)};
  const stats=(key,v)=>'| '+[key,v.bytes,v.gzip,v.triangles,v.meshes].join(' | ')+' |';
  const section='\n## 완성 GLB 검수\n';
  fs.writeFileSync(memo,fs.readFileSync(memo,'utf8').split(section)[0].trimEnd()+'\n'+section+'\n관찰할 부위는 '+hint+'이다. 전체 큐브는 받침과 면을 공유하는 한 연결 성분이며 완성 GLB의 직교 격자면을 검사했다. 전시 격자 한 칸은 '+m.pitch+' m이며, 받침의 긴 변을 직전판과 비슷하게 맞췄다.\n\n| 버전 | 원본 B | gzip 9 B | 삼각형 | 메시 |\n| --- | ---: | ---: | ---: | ---: |\n'+[stats(baseline,v2),stats(revision+' 병합 전',before),stats(revision,v3)].join('\n')+'\n\n전송량 변화 '+((v3.gzip/v2.gzip-1)*100).toFixed(1)+'%. 재설계한 '+hint+'의 표면과 재료 구획이 면 수에 반영된다.\n');
  run('scripts/record-model.mjs',memo,file);run('scripts/record-model.mjs','--check',memo,file);
  row.versions=row.versions.filter(v=>v.key!==revision).concat(v3).sort((a,b)=>Number(a.key.slice(1))-Number(b.key.slice(1)));
  if(row.versions.at(-1).key===revision)row.note=hint;
  fs.writeFileSync(folder+'catalog.json',JSON.stringify(catalog,null,2)+'\n');
}
