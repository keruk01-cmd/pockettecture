import {test} from 'node:test';
import assert from 'node:assert/strict';
import {winterTree,stand,swatches,canopy,bare,seoulSeason,crowns,understory,planting,palettes,FoliageBudget} from './grove.ts';

test('same ground cells keep their crowns and palettes at every detail tier',()=>{
 const forms=new Set(),colors=new Set();
 for(let x=-10;x<10;x++)for(let z=-10;z<10;z++){
  const site=planting(x,z,40);
  assert.deepEqual(planting(x,z,40),site);
  forms.add(site.shape);colors.add(site.palette);
  const tree=crowns[site.shape];
  assert.ok(tree.distant.length<tree.base.length);
  for(const part of [...tree.base,...tree.distant,...tree.tips,...understory]){
   assert.ok(part.slice(3,6).every(d=>d>0));
   assert.ok(palettes[site.palette][part[6]]);
  }
 }
 assert.equal(forms.size,4);
 assert.equal(colors.size,palettes.length);
});

test('foliage starts light, waits for sustained capacity and drops detail after a slowdown',()=>{
 const budget=new FoliageBudget();
 const run=(fps,frames)=>{for(let i=0;i<frames;i++)budget.sample(1/fps);};
 run(60,120);assert.equal(budget.detailed,false);
 run(60,65);assert.equal(budget.detailed,true);
 budget.sample(30);assert.equal(budget.detailed,true);
 run(40,130);assert.equal(budget.detailed,true);
 run(22,70);assert.equal(budget.detailed,false);
 run(40,200);assert.equal(budget.detailed,false);
 run(60,400);assert.equal(budget.detailed,true);
});

test('Seoul calendar boundaries use midnight in Korea, including the new year',()=>{
 for(const [month,before,after] of [['03','winter','spring'],['06','spring','summer'],['09','summer','autumn'],['12','autumn','winter'],['01','winter','winter']]){
  const at=Date.parse('2027-'+month+'-01T00:00:00+09:00');
  assert.equal(seoulSeason(at-1),before);
  assert.equal(seoulSeason(at),after);
 }
});

test('woody clumps share a taller centre, overlapping crowns and lower edges',()=>{
 for(let x=-28;x<28;x++){
  const group=stand(x,2);
  assert.deepEqual(stand(x,2),group);
  assert.ok(group.length>=5&&group.length<=8);
  const root=group[0];
  assert.ok(root.scale>group.at(-1).scale);
  const neighbors=group.slice(1).filter(t=>Math.hypot(root.px-t.px,root.pz-t.pz)<6*(t.scale+root.scale));
  assert.ok(neighbors.length>=2);
 }
});

test('same deciduous trees shed leaves, flowering and ginkgo palettes stay distinct',()=>{
 assert.equal(canopy(1,'winter'),crowns[1]);
 for(const i of [0,2,3]){
  assert.equal(canopy(i,'winter'),bare);
  assert.equal(canopy(i,'summer'),crowns[i]);
 }
 for(const row of swatches.summer){
  const rgb=row[2];
  assert.ok((rgb>>8&255)>(rgb>>16)&&(rgb>>8&255)>(rgb&255));
 }
 assert.equal(swatches.spring[3][2],0xffa8b6);
 assert.equal(swatches.autumn[2][2],0xf9be22);
 for(const part of [...bare.base,...bare.tips,...bare.distant]){
  assert.ok(part.slice(3,6).every(d=>d>0));
  assert.ok(swatches.winter[0][part[6]]);
 }
});

test('winter thins the small deciduous stems without thinning the evergreen canopy',()=>{
 for(const rank of [0,1,2,3,4,5,6]){
  assert.equal(winterTree(rank,1,460),true);
  assert.equal(winterTree(rank,0,120),rank<2);
  assert.equal(winterTree(rank,2,250),rank===0);
  assert.equal(winterTree(rank,3,400),false);
 }
 assert.ok(bare.base.length+bare.tips.length<=12);
});

test('summer greens differ from spring even when cherry trees are excluded',()=>{
 for(const i of [0,1,2,4,5]){
  const bright=swatches.spring[i][2],deep=swatches.summer[i][2];
  assert.ok((deep>>16)<(bright>>16));
  assert.ok((deep>>8&255)>(deep>>16)*1.7);
 }
});
