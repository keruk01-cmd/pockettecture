import {test} from 'node:test';
import assert from 'node:assert/strict';
import {explorationCell,restoreExploration,cellCenter} from './exploration.ts';
const now=Date.now(),position={longitude:126.991,latitude:37.566,accuracy:10,timestamp:now};
test('only fresh accurate Seoul GPS reveals exploration; revisits use the same cell',()=>{
 assert.equal(explorationCell(position,now),'0:0');
 assert.equal(explorationCell({...position,longitude:position.longitude+.00001},now),'0:0');
 for(const invalid of [{accuracy:151},{timestamp:now-61000},{timestamp:now+6000},{longitude:129.07,latitude:35.18}])assert.equal(explorationCell({...position,...invalid},now),null);
});
test('exploration restores valid unique cells without retaining time or route order',()=>{
 const cells=restoreExploration(JSON.stringify({version:1,cells:['0:0','0:0','1:1','garbage','99999:99999']}));
 assert.deepEqual([...cells],['0:0','1:1']);assert.deepEqual(cellCenter('0:0'),{longitude:126.991,latitude:37.566});
 assert.equal(restoreExploration('broken').size,0);assert.equal(restoreExploration('{"version":2,"cells":["0:0"]}').size,0);
});
test('exploration accepts a GPS fix too imprecise for collection',()=>{assert.equal(explorationCell({...position,accuracy:80},now),'0:0');});
