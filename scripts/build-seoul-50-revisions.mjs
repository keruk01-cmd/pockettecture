import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {VoxelModel} from './seoul-study-models.mjs';
import {faces,glb} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';

function jongmyo(m){
  m.cut(-39,6,-17,39,11,-15);
  for(let bay=0;bay<19;bay++){
    const x=-38+bay*4;
    m.box(x,6,-18,x+2,11,-18,'#64473d');
    m.box(x-1,6,-15,x-1,12,-15,'#975144');
  }
  m.box(-2,5,-11,2,5,28,'#afa996','site');
  assert.ok(!m.cells.has('0,8,-16'));
}

function throneHall(m){
  const stone='#d8d1c1';
  for(const [rx,rz,centerZ,y] of [[26,15,-6,7],[23,14,-4,10]]){
    for(const x of [-rx,rx])m.box(x,y,centerZ-rz,x,y,centerZ+rz,stone);
    for(const z of [centerZ-rz,centerZ+rz]){
      for(const [l,r] of [[-rx,-5],[5,rx]])m.box(l,y,z,r,y,z,stone);
      for(let x=-rx;x<=rx;x+=4)if(Math.abs(x)>4)m.put(x,y+1,z,stone);
    }
  }
  // Raise the last courses of each overhanging corner while keeping the middle level.
  const roof=[...m.cells.values()].filter(c=>c.color==='#48565b');
  for(const c of roof){
    const dz=Math.abs(c.z+3);
    if(Math.abs(c.x)>=17&&dz>=10)m.put(c.x,c.y+1,c.z,c.color);
    if(Math.abs(c.x)>=20&&dz>=13)m.put(c.x,c.y+2,c.z,c.color);
  }
  assert.ok(m.cells.has('26,7,9'));
}

function cathedral(m){
  const brick='#965b49',roof='#48565b';
  for(let z=-40;z<=-30;z++){
    const width=6+Math.min(4,Math.floor((z+40)/2));
    m.box(-width,3,z,width,18,z,brick);
    m.box(-width,19,z,width,20,z,roof);
    for(const x of [-width,width])m.box(x,9,z,x,15,z,z%3===0?brick:'#7f9393');
  }
  for(const x of [-18,18])for(const z of [-22,-12,-2,8,18]){
    m.box(x,3,z,x,12,z+1,'#935b4c');
    m.box(x+Math.sign(x),3,z,x+Math.sign(x),7,z+1,'#a06a55');
  }
  assert.ok(m.cells.has('0,20,-39'));
}

function robotMuseum(m){
  m.cut(-12,3,14,12,12,23);
  for(let x=-13;x<=13;x++){
    const opening=3+Math.round(5*(1-Math.abs(x)/13));
    m.cut(x,3,10,x,opening,20);
    const edge=17-Math.floor(Math.abs(x)/4);
    m.box(x,opening+1,edge-1,x,opening+2,edge,'#d4d5ce');
    if(Math.abs(x)>6)m.box(x,3,10,x,opening,10,'#62858c','glass');
  }
  assert.ok(!m.cells.has('0,5,15'));
}

const recipes={
'PT-064':['v02',m=>{
    for(const c of [...m.cells.values()])if(c.part==='building'&&Math.hypot(c.x,c.z)>20&&c.y<21)m.cells.delete([c.x,c.y,c.z].join(','));
    for(let y=3;y<=21;y++){
      const r=18+(y-3)*.3;
      for(let x=-25;x<=25;x++)for(let z=-25;z<=25;z++){const d=Math.hypot(x,z);if(d<=r&&d>=r-2)m.put(x,y,z,y<7?'#b08060':'#7997a0','building');}
      for(let i=0;i<32;i++){const a=i*Math.PI/16+(y-3)*.014;m.put(Math.round(r*Math.cos(a)),y,Math.round(r*Math.sin(a)),'#deded2');}
    }
    for(let x=-8;x<=8;x++)for(let z=-8;z<=8;z++)if(x*x+z*z<63)m.cut(x,4,z,x,24,z);
    m.cut(-5,3,15,5,8,24);m.box(-15,3,-27,9,12,-20,'#af997f');
  },'벌어진 사선 리브와 지붕의 원형 보이드, 낮은 날개를 비교하세요.'],
  'PT-085':['v02',m=>{
    m.cut(-16,35,-16,16,40,16);
    for(let x=-15;x<=15;x++)for(let z=-15;z<=15;z++){
      const d=Math.hypot(x,z);if(d<=15)m.put(x,35,z,'#6e756a');if(d<=5)m.box(x,36,z,x,39,z,'#69766b');
    }
    for(let i=0;i<28;i++){const a=i*Math.PI/14,x=Math.round(23*Math.cos(a)),z=Math.round(23*Math.sin(a));m.box(x,13,z,x,20,z,'#dbd4bf');}
    m.box(-10,12,-25,10,25,-18,'#bcb5a6');
  },'넓은 지붕 아래의 밝은 열주와 작은 중앙 솟음을 보세요.'],
  'PT-169':['v02',m=>{
    for(const c of m.cells.values())if(c.color==='#e3e1d5'&&c.x>=-36&&c.x<=36&&Math.abs(c.z-Math.round(c.x*.68))<10)c.color='#b99367';
    for(let x=-33;x<=8;x++){const dx=(x+12)/21;const offset=Math.round(4*(1-Math.sqrt(Math.max(0,1-dx*dx))));m.cut(x,31,14-offset,x,42,17);m.box(x,37,-20,x,41,13-offset,'#b6b6ad');}
    m.cut(27,8,12,34,18,21);
  },'유리 로비를 가로지르는 따뜻한 색 통로와 높은 공연장 외곽을 보세요.'],
  'PT-173':['v02',m=>{
    for(let x=-12;x<=12;x++){const h=11+Math.round((x+12)*.27);m.box(x,9,31,x,h,32,'#c7ccca');m.put(x,h+1,32,'#adc2c3');}
    for(let i=0;i<8;i++)m.box(13,3+i,33-i*2,18,3+i,34-i*2,'#c5c0ae','site');
    for(const c of m.cells.values())if(c.color==='#cec7b5'&&c.y>=10&&c.y<=12&&Math.hypot(c.x/32,c.z/27)>.95)c.color='#789195';
  },'경사진 현관 벽과 옆 계단이 낮은 돔 앞에서 어떻게 만나는지 보세요.'],
  'PT-065':['v04',m=>{
    for(let i=0;i<24;i++){const a=i*Math.PI/12,x=Math.round(53*Math.cos(a)),z=Math.round(43*Math.sin(a));
      if(Math.abs(x)<26&&z>0)continue;
      m.cut(x-2,5,z-2,x+2,10,z+2);
      const u=Math.round(49*Math.cos(a)),v=Math.round(39*Math.sin(a));m.box(u,5,v,u+1,12,v+1,'#b9beb8');
    }
  },'은빛 돔의 하부를 돌아보며 외피 뒤로 물러난 지지부를 확인하세요.'],
  'PT-022':['v02',m=>{
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const x=sx*30,z=sz*19;
      for(const [dx,dz] of [[13,0],[0,10],[7,5]])for(let k=0;k<=24;k++){const t=k/24;m.put(Math.round(x-sx*dx*t),Math.round(28-13*t),Math.round(z-sz*dz*t),'#d8dbd0');}
    }
    m.box(-18,4,-10,18,4,10,'#729667','site');for(const z of [-10,10])m.box(-18,4,z,18,4,z,'#c4d3b8','site');
  },'외곽 마스트에서 지붕까지 이어진 선과 중앙 경기면을 보세요.'],
  'PT-073':['v02',m=>{
    m.cut(-26,7,11,25,20,13);
    m.box(-26,7,10,25,20,10,'#849698','glass');for(let x=-24;x<=24;x+=4)m.box(x,7,11,x,20,11,'#c1baa5');
    for(const c of m.cells.values())if(c.color==='#587c78'&&c.y>=26)c.color='#8baea0';
    for(const x of [-27,26])m.box(x,5,-17,x,6,12,'#d7d0bb');
  },'독립된 전면 기둥 뒤로 물러난 벽과 녹청색 돔을 보세요.'],
  'PT-024':['v02',m=>{
    for(const [rx,y] of [[13,16],[11,19],[8,22]]){m.box(-rx,y,-6,rx,y,6,'#cfcdc1');if(y<22)m.box(-rx+2,y+1,-5,rx-2,y+2,5,'#718d91','glass');}
    for(const y of [33,36,39])for(let i=0;i<32;i++){const a=i*Math.PI/16;m.put(Math.round(5*Math.cos(a)),y,Math.round(5*Math.sin(a)),'#b5b6ad');}
    for(const x of [-4,4])m.box(x,32,0,x,40,0,'#b2b5ad');
  },'정상 저층 테라스에서 통신 링과 전망대까지의 높이를 비교하세요.'],
  'PT-107':['v02',m=>{
    for(let x=-21;x<=21;x++){const top=104-Math.floor((x+21)/8)*7;
      const recessed=Math.abs(x)<=4;
      for(const s of [-1,1]){
        const z=s*17;if(recessed){m.cut(x,6,Math.min(z,14*s),x,top-1,Math.max(z,14*s));m.box(x,6,13*s,x,top-1,13*s,'#608390','glass');}
        else for(let y=6;y<top;y++)m.put(x,y,z,x%5===0||y%5===0?'#b3bfba':'#96abb0');
      }
    }
    m.box(-10,11,17,10,12,21,'#bdc4bd');m.box(-8,5,16,8,10,16,'#6c8d94','glass');
  },'유리 틈을 따라 기단 캐노피에서 계단형 상단까지 올려 보세요.'],
  'PT-108':['v02',m=>{
    m.cut(-6,60,-11,6,77,11);
    for(const z of [-9,9])m.box(-6,79,z,6,83,z,'#8ca6a7','glass');
    for(const x of [-6,0,6])m.box(x,79,10,x,83,10,'#45595d');
    for(const x of [-22,14])m.cut(x,75,-22,x+5,81,-17);
  },'두 벽돌 탑 사이에서 상부 연결다리 아래로 보이는 틈과 뒤쪽 개구를 보세요.'],
  'PT-132':['v02',m=>{
    for(let i=0;i<8;i++){const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
      for(let s=0;s<=12;s++){const t=s/12,x=Math.round(20*((1-t)*Math.cos(a)+t*Math.cos(b))),z=Math.round(18*((1-t)*Math.sin(a)+t*Math.sin(b)));if(z>14&&Math.abs(x)<6)continue;m.put(x,6,z,'#d6d1c1');if(s%4===0)m.box(x,5,z,x,7,z,'#dbd5c4');}
      const x=Math.round(10*Math.cos(a)),z=Math.round(10*Math.sin(a));m.box(x,5,z,x,12,z,'#974f40');
    }
  },'팔각 기단의 돌난간이 계단 앞에서 열리고 그 안에 목조 열주가 서는지 보세요.'],
'PT-179':['v04',m=>{
    for(const z of [-24,-12,0,12,24]){m.box(-38,11,z,39,12,z+1,'#959991');for(const x of [-15,15])m.box(x-1,10,z,x+3,11,z+2,'#acb1a7');}
    for(const y of [36,41,46,51,56,61,66])m.box(-30,y,-3,30,y,-2,'#b4b9af');
    m.box(-23,3,-31,-16,3,31,'#bdb7a6','site');
  },'차도 위 바닥보와 뒷쪽 주거동의 복도 띠를 보세요.'],
  'PT-178':['v02',m=>{
    for(let z=-36;z<=36;z+=8)for(const x of [-21,21])m.box(x,14,z,x,18,z,'#a6a79b');
    m.box(-3,21,39,3,48,41,'#b6a58a');
    for(const x of [-13,5])for(let y=24;y<44;y+=4)m.box(x,y,39,x+8,y,40,'#759298');
    m.box(-27,12,-6,-23,13,4,'#c3c5b9');m.cut(-25,14,-6,-24,15,4);
  },'데크 연결부와 끝면의 수직 띠, 열린 하층을 함께 보세요.'],
  'PT-150':['v02',m=>{
    m.cut(-10,3,20,10,7,28);
    for(let floor=0;floor<3;floor++){
      for(let x=-18;x<=17;x++){const y=12+floor*6+Math.round((18-x)/36*2);m.box(x,y,-13,x,y,-9,'#c4b9a3');}
      for(let z=-10;z<=16;z++){const y=14+floor*6+Math.round((z+10)/26*2);m.box(-17,y,z,-13,y,z,'#c4b9a3');}
    }
  },'길에서 안마당으로 들어가며 네 변의 회랑 높이가 이어지는지 살펴보세요.'],
  'PT-055':['v02',m=>{
    for(const x of [-11,4]){m.box(x,20,-12,x+6,29,-4,'#c1c0b4');for(const dx of [1,4])m.box(x+dx,26,-4,x+dx,27,-4,'#657577');}
    for(let x=-7;x<=7;x++){const top=11-Math.floor(Math.abs(x)/4);m.box(x,4,10,x,top,12,'#77959b','glass');}
    for(const x of [-20,-14,13,19])m.box(x,4,11,x+1,12,14,'#c2bfb2');
  },'산쪽 두 탑과 낮은 테라스를 앞마당의 유리 현관과 비교하세요.'],
  'PT-049':['v04',m=>{
    for(let z=6;z<=15;z++){const y=13+Math.round((15-z)/3);m.box(-3,y,z,2,y,z,'#c8c0ab','site');}
    m.cut(-3,8,4,3,13,7);m.box(-3,8,3,3,13,3,'#809c9c','glass');
    for(const x of [-5,5])m.box(x,8,5,x,15,8,'#bfbdaf');
  },'공원 계단이 전시동 사이 그늘진 유리 입구로 닿는 부분을 확인하세요.'],
  'PT-031':['v02',m=>{
    m.cut(-23,3,-14,22,23,13);
    for(const [x1,x2,z1,z2] of [[-22,-3,-13,8],[-2,21,-4,12]]){
      m.box(x1,3,z1,x2,11,z2,'#807d70');
      m.cut(x1+2,4,z2-1,x2-2,9,z2);m.box(x1+2,4,z2-2,x2-2,9,z2-2,'#82a2a1','glass');
      for(let x=x1+2;x<x2;x+=5)m.box(x,3,z2-1,x,10,z2,'#a78764');
      for(let z=z1-1;z<=z2+2;z++){const y=11+Math.round((z2-z)/7);m.box(x1-1,y,z,x2+1,y+1,z,'#646969');}
    }
    m.cut(-4,3,0,1,8,13);m.box(-4,3,0,1,3,13,'#c5bdac','site');
  },'꺾이는 두 열람동의 공원쪽 창과 지붕 아래 통로를 보세요.'],
  'PT-057':['v02',m=>{
    m.cut(-26,3,-16,26,22,16);
    for(let x=-24;x<=24;x++){
      const front=3+Math.round(9*(Math.abs(x)/24)**1.7),back=front-12;
      const joint=x>=3&&x<=6,h=joint?9:11;
      m.box(x,3,back,x,h,front,joint?'#799b9d':'#e5e2d2');
      if(x>-22&&x<23&&!joint)m.box(x,4,front,x,8,front,x%6===0?'#bbc2b2':'#82a2a0','glass');
      m.box(x,h+1,back-1,x,h+1,front+1,joint?'#a9bbb7':'#e9e5d8');
    }
  },'공원 쪽 오목한 흰 지붕과 낮게 물린 유리 연결부를 보세요.'],
  'PT-050':['v02',m=>{
    for(let i=0;i<3;i++){const x0=-24+i*9,z=24-i*13,y=3+i*6;
      m.box(x0,y+3,z,x0+32,y+9,z+1,'#7f8380');for(const dx of [4,16])m.box(x0+dx,y+5,z+1,x0+dx+7,y+5,z+1,'#849fa3','glass');
      if(i===2){m.cut(x0+24,y,z-7,x0+32,y+3,z+1);m.box(x0+26,y,z-4,x0+27,y+3,z-3,'#8d8f86');}
    }
  },'경사에 걸친 전시동의 긴 틈창과 단부의 후퇴한 지지부를 보세요.'],
'PT-021':['v02',m=>{
    for(const c of m.cells.values())if(c.part==='building'&&Math.hypot(c.x,c.z)>14)c.color=['#835946','#a07354','#846658','#a77e61'][(Math.floor((Math.atan2(c.z,c.x)+Math.PI)*3)+Math.floor(c.y/5)*3)%4];
    for(let x=-7;x<=7;x++)for(let z=-7;z<=7;z++)if(x*x+z*z<=48)m.cut(x,19,z,x,24,z);
    m.box(-5,12,15,5,18,20,'#d1cbbc');m.box(-4,13,20,4,17,20,'#64848c','glass');
  },'원통의 재사용 철판과 광장 쪽 돌출창, 지붕의 빈 부분을 보세요.'],
  'PT-047':['v02',m=>{
    for(const x of [-24,-12,0]){
      m.cut(x+1,3,-13,x+8,14,1);
      m.box(x,12,-13,x+9,12,-13,'#a5a59c');m.box(x,12,-1,x+9,12,-1,'#a5a59c');
      for(const dx of [0,5,9])m.box(x+dx,12,-13,x+dx,12,-1,'#bab7a8');
      m.box(x+1,3,-14,x+8,3,3,'#bcb8aa','site');
    }
  },'열린 지붕보 사이로 마당과 후면 보행로가 통하는지 보세요.'],
  'PT-051':['v02',m=>{
    m.cut(-23,11,-14,18,23,7);
    for(let x=-21;x<=15;x++){const y=x<=-8?15+Math.round((x+21)*5/13):20-Math.round((x+8)*9/23);m.box(x,11,-12,x,y,3,'#e3d8aa');m.box(x,y+1,-13,x,y+1,5,'#71988a');}
    m.box(-15,10,3,7,10,8,'#7e9f91');for(const x of [-14,6])m.box(x,5,7,x,9,7,'#7b7769');
    m.box(-5,10,-15,9,10,-12,'#7e9f91');
    m.box(-14,4,3,7,4,8,'#b7ac96','site');
  },'낮은 승강장에서 박공의 현관까지 이어지는 처마를 확인하세요.'],
  'PT-196':['v02',m=>{
    m.cut(-10,3,14,10,23,19);m.cut(-32,13,-16,32,23,16);
    for(let z=-14;z<=14;z++){const h=13+Math.round(6*(1-Math.abs(z)/14));m.box(-30,13,z,30,h,z,'#975e4a');m.box(-31,h+1,z,31,h+1,z,'#635f55');}
    for(let x=16;x<=24;x++){const h=7+Math.round(3*Math.sqrt(1-((x-20)/4)**2));m.cut(x,3,12,x,h,17);m.box(x,h+1,14,x,h+2,17,'#c8c2ae');}
    for(const x of [15,25])m.box(x,3,14,x,9,17,'#cbc5b0');
    m.cut(-30,3,-6,-29,9,-1);m.box(-28,3,-6,-28,9,-1,'#67594c');
    m.box(-31,10,-7,-30,10,0,'#cec8b5');
  },'긴 벽 한쪽의 석조 현관과 짧은 박공 끝벽을 구분해 보세요.'],
  'PT-202':['v02',m=>{
    m.cut(-32,17,-25,32,34,25);
    for(let x=-29;x<=29;x++){const mid=x<0?-15:14,h=(x<0?23:18)+Math.round(5*(1-Math.abs(x-mid)/15));m.box(x,17,-22,x,h,21,'#965b49');m.box(x,h+1,-23,x,h+1,22,'#6f6559');}
    m.cut(8,3,5,20,16,24);m.box(9,3,6,19,15,6,'#7e634d');for(const x of [7,21])m.box(x,3,22,x,16,22,'#555651');
    for(const x of [-25,-17,-9])m.box(x,17,22,x+4,20,22,'#585950');
  },'높이가 다른 창고와 낮은 박공에 깊게 들어간 목재 문을 보세요.'],
  'PT-013':['v02',m=>{
    for(let x=-21;x<22;x++){const dx=((x+21)%7)-3;const soffit=11+Math.round(2*Math.sqrt(Math.max(0,1-(dx/3)**2)));for(const z of [-14,-7,0,7,14])m.box(x,soffit,z,x,14,z+1,'#a49e8c');}
    m.box(-25,14,-18,24,15,1,'#829669','site');m.cut(-4,5,-18,4,15,-8);
    for(let z=-18;z<=-8;z++){const y=14-(z+18);m.box(-4,y,z,4,y,z,'#b9b2a0','site');for(const x of [-5,5])m.box(x,y,z,x,15,z,'#b9b2a0');}
  },'지상 잔디에서 내려가는 입구와 절개해 보여 주는 여과지 아치를 보세요.'],
'PT-056':['v02',m=>{
    m.cut(-15,7,7,16,13,8);
    for(const x of [-15,-5,5,16])m.box(x,7,8,x,14,8,'#8f5142');
    for(let x=-14;x<=15;x++)m.box(x,8,6,x,13,6,x%3===0?'#826043':'#beaa83');
    for(let z=10;z<=16;z++)m.box(-5,3,z,5,Math.max(3,6-Math.floor((z-10)/2)),z,'#c4bdaf','site');
    for(const x of [-19,20])for(const z of [-16,11])m.box(x,17,z,x,18,z,'#435759');
  },'기단 위 기둥과 한 칸 뒤 창호를 계단 방향에서 확인하세요.'],
  'PT-035':['v02',m=>{
    for(let x=-6;x<=6;x++){const h=7+Math.round(5*Math.sqrt(1-(x/6)**2));m.cut(x,3,-18,x,h,22);m.box(x,h+1,-10,x,h+1,9,'#bab5a7');}
    for(let x=-31;x<=30;x++){const r=Math.abs(x);if(r>18)m.cut(x,17-Math.floor((r-17)/3),-10,x,17,9);}
  },'석축 중앙의 홍예를 양쪽에서 관통해 보고 성벽과 문루의 단차를 확인하세요.'],
  'PT-118':['v02',m=>{
    m.cut(-9,3,14,9,25,21);
    for(let x=-8;x<=8;x++){const h=15-Math.floor(Math.abs(x)*0.75);m.box(x,3,16,x,h,16,'#8bacab','glass');m.box(x,h,15,x,h,20,'#e1e3d8');m.put(x,9,16,'#e1e3d8');}
    for(const x of [-8,-4,0,4,8])m.box(x,3,17,x,14-Math.floor(Math.abs(x)*0.75),17,'#dddcd2');
    for(const c of m.cells.values())if(c.color==='#46616c'&&Math.abs(c.z)>=13)c.color='#c9d0c9';
  },'정면 소현관의 흰 박공과 본체의 긴 유리면을 비교하세요.'],
  'PT-060':['v02',m=>{
    m.cut(-14,7,9,14,18,10);
    for(const x of [-13,-8,-3,3,8,13])m.box(x,7,14,x+1,19,15,'#e6dfce');
    m.cut(-16,21,12,16,28,18);
    for(let x=-16;x<=16;x++){const h=Math.round(5*(1-Math.abs(x)/16));m.box(x,20,12,x,20+h,17,'#d2cbb9');m.box(x,21+h,12,x,21+h,18,'#ece5d2');}
  },'전면 열주 뒤 그늘과 삼각 박공이 두 날개에 닿는 높이를 보세요.'],
  'PT-061':['v02',m=>{
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      for(let step=15;step<=48;step++){const r=step/48,x=Math.round(25*r*Math.cos(a)),z=Math.round(22*r*Math.sin(a));const c=[...Array(22).keys()].reverse().find(y=>m.cells.has([x,y,z].join(',')));if(c>=7)m.put(x,c,z,'#d4ded6');}
      const x=Math.round(25*Math.cos(a)),z=Math.round(22*Math.sin(a));m.box(x,3,z,x,14,z,'#d9ded3');
    }
  },'높은 외곽에서 낮은 중앙으로 모이는 지붕 골과 외벽 지지부를 보세요.'],
  'PT-102':['v02',m=>{
    for(const [x,z] of [[-24,15],[24,15],[0,-21]]){
      for(let y=73;y<=89;y+=4)m.box(x-2,y,z+3,x+2,y,z+3,'#a2b1b1');
      m.box(x-2,97,z-2,x+2,102,z+2,'#bbc3bf');
    }
    for(const c of m.cells.values())if(c.y>91&&c.y<99&&c.color==='#729ca6')c.color='#557f89';
  },'공중층을 지지하는 세 코어와 뒤로 보이는 하늘을 돌려 보세요.'],
  'PT-110':['v03',m=>{
    for(const [x1,x2,y,z1,z2] of [[-13,13,50,14,36],[-36,-14,24,-12,12],[-12,12,33,-36,-14]]){
      for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)if(x<=x1+2||z<=z1+2)m.put(x,y,z,'#c4c1af');
    }
    for(let y=15;y<68;y+=4)for(const x of [-15,15])m.box(x,y,-13,x,y,13,'#b8c1bf');
    m.box(-9,50,33,9,50,36,'#b3baaa');m.box(-36,24,-8,-33,24,8,'#b3baaa');
  },'세 개구의 높이와 정원의 바닥이 중정까지 이어지는 깊이를 보세요.'],
  'PT-010':['v02',m=>{
    m.cut(-7,3,8,7,15,13);
    for(let x=-7;x<=7;x++){
      const arch=10+Math.round(4*Math.sqrt(Math.max(0,1-(x/7)**2)));
      m.box(x,arch,10,x,16,12,'#cfc9b8');
      m.box(x,8,9,x,arch-1,9,x%3===0?'#596567':'#80a0a4');
    }
    for(const x of [-7,-3,3,7])m.box(x,3,10,x,8,12,'#d6d2c7');
    for(const x of [-9,9]){m.box(x-1,15,7,x+1,20,10,'#cfbfa9');m.box(x-1,21,7,x+1,21,10,'#61837a');}
  },'중앙 돔 앞의 아치형 창과 현관 아래 세 입구를 확인하세요.'],
  'PT-134':['v02',m=>{
    for(let z=-35;z<=-28;z++){const w=5+Math.min(4,Math.floor((z+35)/2));m.box(-w,3,z,w,15,z,'#c5ad99');m.box(-w,16,z,w,17,z,'#a66047');}
    for(const x of [-7,-3,1,5])m.box(x,9,-33,x+1,13,-33,'#7e8e92');
    for(const x of [-15,14]){m.box(x,3,-24,x+3,12,-18,'#c7b09e');m.box(x,13,-24,x+3,14,-18,'#aa644b');}
  },'후진의 낮은 곡면과 작은 부속부를 높은 교차부와 비교하세요.'],
  'PT-053':['v02',m=>{
    // The street houses remain legible beside the taller reading room and yellow screen.
    for(const c of m.cells.values())if(c.part==='building'&&c.x>8&&c.z>2&&c.color==='#aa624c')c.color='#dcd9ce';
    m.box(-24,3,-17,-14,21,1,'#a4a5a1');m.box(-24,22,-17,-14,22,1,'#bab9b2');
    for(let x=-13;x<=12;x++)for(let y=5;y<=16;y++)
      m.put(x,y,0,x%4!==0&&y%4>1?'#63767b':'#c5a269');
    m.cut(-7,3,0,-4,6,1);
  },'회색 동과 황토색 연결벽, 흰 주택 코너 사이의 골목을 보세요.'],
  'PT-082':['v04',m=>{
    // Keep the tilted soffit. Show the path below it instead of an unbroken green mound.
    for(const c of m.cells.values()){
      if(c.part==='site'&&c.x>=8&&c.x<=13&&c.z>=-23&&c.z<=38&&c.color==='#64866a')c.color='#c4beb1';
      if(c.part==='building'&&c.color==='#9cafad'&&Math.abs(c.x)===29)c.color='#91a8aa';
    }
    for(let z=-23;z<=38;z++){const y=3+Math.round((40-z)/9);m.box(8,y,z,13,y,z,'#c4beb1','site');}
  },'전시동 아래 보행로와 중앙 지지부, 외피 안쪽 트러스의 깊이를 확인하세요.'],
  'PT-068':['v02',m=>{
    m.cut(12,3,3,17,9,15);
    m.box(18,3,3,18,8,15,'#81999b','glass');
    for(const z of [3,7,11,15])m.box(17,3,z,17,9,z,'#88928f');
    m.box(10,3,4,16,3,14,'#b8b7ab','site');
  },'중정에 면한 출입층을 뒤로 물리고 상층 아래 갤러리의 그늘을 비교하세요.'],
  'PT-145':['v02',m=>{
    for(const c of m.cells.values())if(c.color==='#756452'||c.color==='#8b7462')c.color=c.color==='#756452'?'#83584a':'#936858';
    for(let bay=0;bay<5;bay++){
      const x=-25+bay*11,h=24+4*(4-bay);
      for(let i=0;i<6;i++){const front=20+i;m.box(x+i,3,16,x+i,h-Math.floor(i/3),front,'#83584a');}
      m.box(x+6,8,17,x+6,h-3,17,'#4e4140');
    }
  },'가로 쪽 벽돌 벽의 높이와 꺾임, 벽 사이 어두운 틈을 확인하세요.'],
  'PT-142':['v04',m=>{
    m.cut(20,4,-25,38,38,-5);
    for(const c of m.cells.values())if(c.color==='#a0b6b1'){c.part='glass';c.color='#86a5a2';}
    for(const y of [10,17,24,31])m.box(20,y,-25,38,y,-5,'#b6b7a9');
    m.cut(8,3,-14,16,16,-8);
  },'중간 마당에서 유리 신관 너머 층 바닥과 떠 있는 연결부를 확인하세요.'],
  'PT-002':['v03',jongmyo,'월대 앞 신로와 긴 기둥열 뒤로 물러난 신실 문을 비교하세요.'],
  'PT-112':['v02',throneHall,'두 월대 난간이 끊기는 계단과 들린 처마 귀를 비교하세요.'],
  'PT-135':['v02',cathedral,'첨탑 반대편의 다각 후진과 양 측랑의 버팀벽을 확인하세요.'],
  'PT-045':['v02',robotMuseum,'둥근 외피 아래 열린 중앙 출입구와 경사진 양옆 벽을 확인하세요.']
};

function measure(bytes){
  const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  const triangles=json.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+json.accessors[p.indices].count/3,0);
  return {bytes:bytes.length,gzip:gzipSync(bytes,{level:9}).length,triangles,meshes:json.meshes.length};
}
const root=fileURLToPath(new URL('../',import.meta.url));
const base=path.join(root,'apps/web/public/studies/seoul-100'),study=path.resolve(base,'../model-rules');
const manifest=JSON.parse(fs.readFileSync(path.join(base,'manifest.json')));
const catalogFile=path.join(study,'catalog.json');
const catalog=JSON.parse(fs.readFileSync(catalogFile));
const run=(script,...args)=>execFileSync(process.execPath,[path.join(root,'scripts',script),...args],{stdio:'inherit'});
for(const id of process.argv.slice(2)){
  assert.ok(recipes[id],'Unknown revision '+id);
  const [revision,revise,note]=recipes[id],row=manifest.find(x=>x.id===id);
  const memo=path.join(root,'docs/modeling/records',id+'_'+revision+'.md');
  // This generator reproduces the December 11 revisions from their original voxel studies.
  assert.match(fs.readFileSync(memo,'utf8'),/^guide: buildings@1\.12\r?$/m,'Use the reconstruction generator for newly designed massing');
  run('record-model.mjs','--check-sources',memo);
  const original=fs.readFileSync(path.join(base,row.filename+'.glb'));
  const src=JSON.parse(fs.readFileSync(path.join(base,row.filename+'.voxels.json')));
  const m=new VoxelModel(id,row.name,row.english,src.pitch,note);
  for(const c of src.cells)m.put(c.x,c.y,c.z,c.color,c.part);
  revise(m);
  const visible=faces(m.finish()), options={shareVertices:true,compactFlat:true,shareFlatCorners:true};
  const raw=measure(glb(m,visible,options)), packed=glb(m,greedyFaces(visible),options);
  const url='models/'+id+'_'+revision+'.glb',file=path.join(study,url);
  const old={key:row.filename.split('_').at(-1),url:'../seoul-100/'+row.filename+'.glb',...measure(original)};
  const current={key:revision,url,...measure(packed)};
  fs.writeFileSync(file,packed);
  run('check-building-cubes.mjs',file);
  const section='\n## 완성 GLB 검수\n';
  const text=fs.readFileSync(memo,'utf8').split(section)[0].trimEnd();
  const stats=(label,s)=>'| '+[label,s.bytes,s.gzip,s.triangles,s.meshes].join(' | ')+' |';
  const pct=(s,prev)=>((s/prev-1)*100).toFixed(1)+'%';
  fs.writeFileSync(memo,text+'\n'+section+'\n'+note+'\n\n| 버전 | GLB 바이트 | gzip 9 | 삼각형 | 메시 |\n| --- | ---: | ---: | ---: | ---: |\n'+
    [stats(old.key,old),stats(revision+' 병합 전',raw),stats(revision,current)].join('\n')+'\n\n기준본 대비 GLB '+pct(current.bytes,old.bytes)+', 전송량 '+pct(current.gzip,old.gzip)+'. 기준본 SHA-256은 `'+createHash('sha256').update(original).digest('hex')+'`이다.\n');
  run('record-model.mjs',memo,file);
  run('record-model.mjs','--check',memo,file);
  const existing=catalog.find(x=>x.id===id);
  if(existing){existing.versions=existing.versions.filter(v=>v.key!==revision).concat(current).sort((a,b)=>Number(a.key.slice(1))-Number(b.key.slice(1)));if(existing.versions.at(-1).key===revision)existing.note=note;}
  else catalog.push({id,name:row.name,type:row.district,category:'building',note,versions:[old,current]});
  fs.writeFileSync(catalogFile,JSON.stringify(catalog,null,2)+'\n');
}
