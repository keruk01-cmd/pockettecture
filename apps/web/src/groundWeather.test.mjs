import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GroundWeather,auroraNight,snowAmount} from './groundWeather.ts';
import {makeEggs,positionEggs} from './mapEggs.ts';

const center={longitude:126.9871,latitude:37.5128},radius=40000;
test('rain strikes the local ground, sprays above it, and clears on snow or dry weather',()=>{
 const field=new GroundWeather(),h=167;
 for(let i=0;i<60;i++)field.update(1/60,'rain',center,()=>h,radius,false);
 const g=field.splashes.geometry,positions=g.attributes.position;
 assert.ok(g.drawRange.count>=5&&g.drawRange.count%5===0);
 for(let i=0;i<g.drawRange.count;i++){
  const height=Math.hypot(positions.getX(i),positions.getY(i)+radius,positions.getZ(i))-radius;
  assert.ok(height>=h+.24&&height<h+3.1);
 }
 field.update(1/60,'snow',center,()=>h,radius,false);assert.equal(g.drawRange.count,0);
 field.update(1/60,'none',center,()=>h,radius,false);assert.equal(field.visible,false);field.dispose();
});
test('snow builds and melts continuously with frame-independent coverage',()=>{
 let fine=0;for(let i=0;i<600;i++)fine=snowAmount(fine,.1,true);
 assert.ok(Math.abs(fine-snowAmount(0,60,true))<1e-8&&fine>.8);
 const melt=snowAmount(fine,15,false);assert.ok(melt>0&&melt<fine);
});
test('special Seoul nights persist across midnight for the same evening',()=>{
 for(const local of ['2026-12-07T21:00:00','2026-12-08T02:30:00','2026-12-21T22:00:00'])assert.ok(auroraNight(Date.parse(local+'+09:00')));
 for(const local of ['2026-12-08T21:00:00','2026-12-20T23:59:00'])assert.equal(auroraNight(Date.parse(local+'+09:00')),false);
});
test('new discoveries keep the ten longevity sites and the orange cat travels with its ice',()=>{
 const group=makeEggs(),sites=group.children.map(a=>a.userData);
 for(const name of ['선유도 토끼','한강 돌고래','두루미','비둘기','한강 꽁냥이','시고르자브종','닭','눈사람','한강괴물'])assert.ok(sites.some(s=>s.name===name),name);
 assert.ok(sites.filter(s=>s.name==='청둥오리').length>=2);assert.equal(sites.filter(s=>s.longevity).length,10);
 const cat=group.children.find(a=>a.userData.kind==='cat');assert.ok(cat.getObjectByName('ice'));
 positionEggs(group,center,radius,()=>2,1);const first=cat.position.clone();
 positionEggs(group,center,radius,()=>2,2);assert.ok(cat.visible&&cat.position.distanceTo(first)>0);
});
