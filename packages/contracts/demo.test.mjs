import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyState,collect,restoreState} from './demo.ts';
test('collection is unique and preserves visit order',()=>{let s=collect(emptyState(),'brick');s=collect(s,'awning');s=collect(s,'brick');assert.deepEqual(s.collected,['brick','awning']);assert.equal(collect(s,'unknown'),s);});
test('corrupt and unsupported storage recover safely',()=>{for(const raw of ['{','null','{"version":2}'])assert.deepEqual(restoreState(raw),emptyState());});
test('restoration drops unowned placements and invalid ids',()=>{const s={...emptyState(),collected:['awning','awning','fake'],placements:[{id:'a',pieceId:'brick',rotation:0,length:2},{id:'b',pieceId:'awning',rotation:0,length:2},{id:'c',pieceId:'awning',rotation:Infinity,length:2}]};assert.deepEqual(restoreState(JSON.stringify(s)).placements,[s.placements[1]]);assert.deepEqual(restoreState(JSON.stringify(s)).collected,['awning']);});
