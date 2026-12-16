import {test} from 'node:test';
import assert from 'node:assert/strict';
import {streetFov,zoomTargets,tileZoom,overviewAmount} from './globeZoom.ts';
test('wide zoom preserves close range, expands overview and bounds repeated pinch/wheel input',()=>{
 assert.deepEqual(zoomTargets(320,170,.0001),{distance:140,altitude:90});
 assert.deepEqual(zoomTargets(320,170,100),{distance:4800,altitude:2900});
 assert.equal(tileZoom(640),14);assert.equal(tileZoom(3600),12);assert.equal(overviewAmount(320),0);assert.equal(overviewAmount(3600),1);
 let previous=15;for(let distance=320;distance<=1800;distance+=20){assert.ok(tileZoom(distance)<=previous);previous=tileZoom(distance);}
});
test('pinch and wheel zoom keep the hillside centred and stop cleanly at the near limit',()=>{
 const near=zoomTargets(280,580,.5,500);
 assert.deepEqual(near,{distance:140,altitude:540});
 assert.deepEqual(zoomTargets(140,540,.35,500),near);
 assert.deepEqual(zoomTargets(140,540,2,500),{distance:280,altitude:580});
 for(const aspect of [320/690,390/844,1280/800]){
  const span=280*Math.tan(streetFov(140,aspect)*Math.PI/360)*aspect;
  assert.ok(span>65);
  assert.equal(streetFov(320,aspect),48);
 }
});
