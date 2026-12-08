import {test} from 'node:test';
import assert from 'node:assert/strict';
import {backgroundOverlaps} from './buildingClearance.ts';
import {fromMeters} from './planetGeometry.ts';
import {cloudLayout} from './skyArt.ts';
test('filler footprints clear the whole collectible base including their own half-width and margin',()=>{
 const c={longitude:126.978,latitude:37.5665},reserved=[{...c,halfX:32.5,halfZ:18}];
 assert.ok(backgroundOverlaps(c,reserved));assert.ok(backgroundOverlaps(fromMeters(42,0,c),reserved));assert.ok(backgroundOverlaps(fromMeters(0,28,c),reserved));
 assert.equal(backgroundOverlaps(fromMeters(45,0,c),reserved),false);assert.equal(backgroundOverlaps(fromMeters(0,31,c),reserved),false);
});
test('clouds have substantial scale and spacing variation rather than evenly spaced samples',()=>{
 const layout=cloudLayout();assert.deepEqual(layout,cloudLayout());const sizes=layout.map(c=>c.size);assert.ok(Math.max(...sizes)/Math.min(...sizes)>6);
 const nearest=layout.map((c,i)=>Math.min(...layout.filter((_,j)=>i!==j).map(b=>Math.hypot(c.x-b.x,c.z-b.z))));assert.ok(Math.max(...nearest)>Math.min(...nearest)*8);
});
