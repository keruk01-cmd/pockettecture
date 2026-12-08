import {test} from 'node:test';
import assert from 'node:assert/strict';
import {modelFeatures} from './mapModels.ts';
const anchor={longitude:126.991,latitude:37.566};
test('map models preserve floating blocks, gaps, colours and selection identity',()=>{
 const features=modelFeatures({id:'local-test',blocks:[{x:0,y:0,z:0,color:'#ff0000'},{x:0,y:1,z:0,color:'#ff0000'},{x:0,y:3,z:0,color:'#00ff00'},{x:1,y:3,z:0,color:'#00ff00'}]},anchor);
 assert.equal(features.length,3);
 assert.equal(features[0].properties.base,0);
 assert.equal(features[1].properties.base,13.5);
 assert.ok(features[0].properties.height<features[1].properties.base);
 assert.equal(features[1].properties.color,'#00ff00');
 assert.ok(features.every(f=>f.properties.pieceId==='local-test'));
 assert.ok(features[2].geometry.coordinates[0][0][0]>features[1].geometry.coordinates[0][0][0]);
});
test('sample buildings have model geometry; unloaded community models do not show fake buildings',()=>{
 assert.ok(modelFeatures({id:'awning',kind:'shop',color:'#448866'},anchor).length>10);
 assert.equal(modelFeatures({id:'public-test',kind:'shop',color:'#448866'},anchor).length,0);
});
