import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {neighborhoodAt} from './neighborhoods.ts';
const data=JSON.parse(readFileSync(new URL('../public/geography/seoul-neighborhoods.json',import.meta.url)));
test('local Seoul boundaries identify administrative neighborhoods and reject outside coordinates',()=>{
 assert.equal(data.features.length,427);
 for(const [longitude,latitude,name] of [[126.978,37.5665,'중구 명동'],[126.9686221,37.5287953,'용산구 한강로동'],[127.079369,37.5492488,'광진구 능동']])assert.equal(neighborhoodAt({longitude,latitude},data.features),name);
 assert.equal(neighborhoodAt({longitude:129.0756,latitude:35.1796},data.features),null);assert.equal(neighborhoodAt({longitude:NaN,latitude:37},data.features),null);
});
test('polygon holes do not inherit the surrounding neighborhood',()=>{const polygon={name:'test',geometry:{type:'Polygon',coordinates:[[[0,0],[4,0],[4,4],[0,4],[0,0]],[[1,1],[3,1],[3,3],[1,3],[1,1]]]}};assert.equal(neighborhoodAt({longitude:2,latitude:2},[polygon]),null);assert.equal(neighborhoodAt({longitude:.5,latitude:.5},[polygon]),'test');});
