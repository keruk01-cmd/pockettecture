import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Terrain,elevationAt} from './terrain.ts';

test('DEM interpolation preserves corners, slopes and coverage boundaries',()=>{
 const grid={width:2,height:2,bounds:[126,37,127,38],values:[0,100,200,300]};
 assert.equal(elevationAt(grid,{longitude:126,latitude:37}),0);
 assert.equal(elevationAt(grid,{longitude:127,latitude:38}),300);
 assert.equal(elevationAt(grid,{longitude:126.5,latitude:37.5}),150);
 assert.equal(elevationAt(grid,{longitude:126.25,latitude:37.75}),175);
 assert.equal(elevationAt(grid,{longitude:128,latitude:38}),0);
 assert.equal(elevationAt(null,{longitude:126,latitude:37}),0);
});

test('real Seoul DEM differentiates mountains from the river and scales elevation only',()=>{
 const terrain=new Terrain();terrain.grid=JSON.parse(readFileSync(new URL('../public/terrain/seoul-elevation.json',import.meta.url)));
 const grid=terrain.grid;assert.equal(grid.values.length,grid.width*grid.height);assert.ok(grid.values.every(v=>Number.isFinite(v)&&v>=0&&v<1200));
 const mountain={longitude:126.977,latitude:37.659},river={longitude:126.934,latitude:37.531},raw=elevationAt(grid,mountain);
 assert.ok(raw>650&&raw<850);assert.ok(elevationAt(grid,river)<20);
 assert.equal(terrain.height(mountain),raw);
 for(const n of [1,2,3,4]){terrain.setMultiplier(n);assert.equal(terrain.height(mountain),raw*n);}
 assert.equal(elevationAt(grid,mountain),raw);
});
