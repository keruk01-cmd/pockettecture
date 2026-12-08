import {test} from 'node:test';
import assert from 'node:assert/strict';
import {zoomTargets,tileZoom,overviewAmount} from './globeZoom.ts';
test('wide zoom preserves close range, expands overview and bounds repeated pinch/wheel input',()=>{
 assert.deepEqual(zoomTargets(320,170,.0001),{distance:140,altitude:90});
 assert.deepEqual(zoomTargets(320,170,100),{distance:2400,altitude:1450});
 assert.equal(tileZoom(320),15);assert.equal(tileZoom(1800),13);assert.equal(overviewAmount(320),0);assert.equal(overviewAmount(1800),1);
 let previous=15;for(let distance=320;distance<=1800;distance+=20){assert.ok(tileZoom(distance)<=previous);previous=tileZoom(distance);}
});
