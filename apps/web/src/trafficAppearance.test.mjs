import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trafficColor,trafficScale,trafficLife,TRAFFIC_TRANSITION_SECONDS,CAR_COLORS,BUS_COLORS,voxelTrafficMaterial} from './trafficAppearance.ts';
import {vehicleGeometry} from './cityLifeModels.ts';
test('cars retain their larger street scale, use eight colors, and bus fleet stays mostly green/blue',()=>{
 assert.equal(trafficScale('car'),.84);assert.equal(trafficScale('bus'),.7);
 assert.equal(new Set(Array.from({length:8},(_,i)=>trafficColor('car',i,0))).size,8);
 const all=new Set();for(let seed=0;seed<20;seed++){const colors=Array.from({length:4},(_,i)=>trafficColor('bus',i,seed));assert.equal(colors.filter(c=>BUS_COLORS.slice(0,2).includes(c)).length,3);colors.forEach(c=>all.add(c));}assert.equal(all.size,4);
});
test('voxel fade reaches zero at route and geographical boundaries without shrinking geometry',()=>{
 assert.equal(trafficLife(0,500,0,0),0);assert.equal(trafficLife(500,500,0,0),0);assert.equal(trafficLife(100,500,0,0),1);assert.equal(trafficLife(100,500,1650,0),0);
 let last=0;for(let d=0;d<=24;d++){const n=trafficLife(d,500,0,0);assert.ok(n>=last);last=n;}assert.equal(last,1);
});
test('every vehicle assembles within 180ms of route travel regardless of speed',()=>{
 assert.equal(TRAFFIC_TRANSITION_SECONDS,.18);
 for(const speed of [3,4,5,7,9]){assert.equal(trafficLife(speed*.18,500,0,0,speed),1);assert.ok(Math.abs(trafficLife(speed*.09,500,0,0,speed)-.5)<1e-9);assert.ok(Math.abs(trafficLife(500-speed*.09,500,0,0,speed)-.5)<1e-10);}
});
test('all vehicle meshes expose discrete voxel disappearance data and keep windows/wheels untinted',()=>{
 for(const kind of ['car','bus','bike','cruise','riverbus']){const g=vehicleGeometry(kind),n=g.getAttribute('position').count;for(const name of ['bodyMask','chunkDrift','chunkOrder'])assert.equal(g.getAttribute(name).count,n);const mask=[...g.getAttribute('bodyMask').array];assert.ok(mask.includes(0));if(kind==='car'||kind==='bus')assert.ok(mask.includes(1));
 const orders=[...g.getAttribute('chunkOrder').array];assert.ok(Math.min(...orders)>0&&Math.max(...orders)<1);assert.ok(new Set(orders).size>10);g.dispose();}
 const material=voxelTrafficMaterial(),shader={vertexShader:'#include <color_vertex>\n#include <begin_vertex>',fragmentShader:'#include <clipping_planes_fragment>'};material.onBeforeCompile(shader,{});assert.match(shader.vertexShader,/chunkDrift/);assert.match(shader.vertexShader,/mix\(vec3\(1.0\), instanceTint, bodyMask\)/);assert.match(shader.fragmentShader,/discard/);material.dispose();
});
