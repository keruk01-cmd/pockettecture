import test from 'node:test';
import assert from 'node:assert/strict';
import {cityLayer,invalidateCityTile} from './cityTile.ts';

test('each map shares layers until its center, zoom or source data changes',()=>{
 let center={lng:127,lat:37},zoom=14,calls=0;
 const map={getCenter:()=>center,getZoom:()=>zoom,querySourceFeatures:(_,{sourceLayer})=>[{layer:sourceLayer,revision:++calls}]};
 const first=cityLayer(map,'building');
 assert.equal(cityLayer(map,'building'),first);
 assert.equal(cityLayer(map,'water')[0].layer,'water');
 assert.equal(calls,2);
 center={...center,lng:127.01};
 assert.notEqual(cityLayer(map,'building'),first);
 zoom++;
 const zoomed=cityLayer(map,'building');
 invalidateCityTile(map);
 assert.notEqual(cityLayer(map,'building'),zoomed);
 assert.equal(calls,5);
});
