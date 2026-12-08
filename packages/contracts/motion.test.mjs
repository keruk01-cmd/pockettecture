import {test} from 'node:test';
import assert from 'node:assert/strict';
import {damp,smoothstep,shortestAngle} from './motion.ts';
import {EXPLORE_RADIUS} from './exploration.ts';
import {checkLocation} from './spatial.ts';
test('camera ease reaches exact endpoints without overshooting',()=>{assert.equal(smoothstep(-1),0);assert.equal(smoothstep(0),0);assert.equal(smoothstep(1),1);assert.equal(smoothstep(2),1);assert.equal(smoothstep(.5),.5);assert.ok(smoothstep(.01)<.001);});
test('rotation smoothing is frame-rate independent and takes shortest route around north',()=>{
 let a=0,b=0;for(let i=0;i<60;i++)a=damp(a,1,1/60);for(let i=0;i<120;i++)b=damp(b,1,1/120);assert.ok(Math.abs(a-b)<1e-8);assert.ok(a<1&&a>.99);assert.ok(Math.abs(shortestAngle(Math.PI-.01,-Math.PI+.01)-(Math.PI+.01))<1e-8);
});
test('exploration expands to 180m while collection still rejects 100m',()=>{
 assert.equal(EXPLORE_RADIUS,180);const p={longitude:126.991,latitude:37.566,accuracy:5,timestamp:Date.now()};assert.equal(checkLocation(p,{longitude:p.longitude,latitude:p.latitude+.0009}),'OUTSIDE_RADIUS');
});
