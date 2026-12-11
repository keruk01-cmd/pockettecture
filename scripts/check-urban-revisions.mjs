import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Vector3,Raycaster} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
const catalog=JSON.parse(fs.readFileSync(new URL('catalog.json',root)));
async function model(id,key){
 const version=catalog.find(e=>e.id===id).versions.find(v=>v.key===key);
 const b=fs.readFileSync(new URL(version.url,root));
 const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 scene.updateMatrixWorld(true);return scene;
}
function cast(scene,origin,direction){return new Raycaster(new Vector3(...origin),new Vector3(...direction).normalize()).intersectObject(scene,true)[0];}
const down=(scene,x,z,start=1000)=>cast(scene,[x,start,z],[0,-1,0])?.point.y;
function close(a,b){assert.ok(Math.abs(a-b)<.0001,'expected '+a+' to equal '+b);}
const p=1.7,sup=await model('PT-014','v03');
for(let x=2;x<=5;x++){
 const y=z=>down(sup,(x+.5)*p,(z+.5)*p,13.8*p)/p;
 for(let z=-4;z<=23;z++)close(y(z),10);
 for(let z=23;z<=32;z++)close(y(z),4+Math.round(6*(32-z)/9));
 assert.ok(!cast(sup,[(x+.5)*p,11.5*p,5*p],[0,0,-1])||cast(sup,[(x+.5)*p,11.5*p,5*p],[0,0,-1]).point.z<0);
}
let holes=0;
for(const [left,right] of [[-18,-4],[8,18]])for(let x=left;x<=right;x++)for(let z=6;z<=19;z++){
 close(down(sup,(x+.5)*p,(z+.5)*p,10.9*p)/p,3);holes++;
}
assert.ok(!cast(sup,[-40*p,6*p,15.5*p],[1,0,0]));
assert.equal(sup.getObjectByName('glass').material.transparent,true);
console.log('SUP: four full-width path samples, two open wells ('+holes+' cells), lateral clearance and glass');
const ddp=await model('PT-007','v06'),oldDdp=await model('PT-007','v05');
for(const delta of [-4,0,4]){
 const at=x=>(2+.28*(x+10)+delta)*1.25;
 const hit=cast(ddp.getObjectByName('building'),[-140,7.25,at(-112)],[1,0,.28]);
 assert.equal(hit,undefined,'DDP through route');
 const mid=[-8*1.25,7.25,at(-8)];assert.ok(cast(ddp,mid,[0,1,0]),'covered midpoint');
 assert.ok(cast(oldDdp.getObjectByName('building'),[-140,7.25,at(-112)],[1,0,.28]),'old obstruction');
}
for(const x of [-103,147])for(const z of [-135,134])close(down(ddp,x*1.25+.2,z*1.25+.2),3.75);
const oldTip=down(oldDdp,14*1.25,-98*1.25),newTip=down(ddp,14*1.25,-98*1.25);assert.ok(newTip>oldTip+4);
console.log('DDP: covered route through three lines; four plinth corners; tip '+oldTip+' -> '+newTip);
const gate=await model('PT-019','v04');
[11,10,9,8].forEach((z,i)=>close(down(gate,1,(z+.5)*2),6+1.2*i));
for(const x of [-17,19]){assert.equal(cast(gate,[x,9.59,80],[0,0,-1]).object.name,'site');assert.equal(cast(gate,[x,9.61,80],[0,0,-1]).object.name,'building');}
const park=await model('PT-008','v03'),q=1.95;
const surface=(x,z)=>down(park,(x+.5)*q,(z+.5)*q)/q;
close(surface(-7,-5),10);close(surface(24,0),4);close(surface(39,0),15);
for(let x=-6;x<=40;x++)close(surface(x,-12),10+(x+.5+6)*5/47);
close(surface(-7,-12),10);close(surface(41,-12),15);
const museum=await model('PT-009','v03');
assert.ok(!cast(museum,[-15*3.2,28,160],[0,0,-1]));
assert.equal(cast(museum.getObjectByName('glass'),[-60,30,-16],[1,0,0]).object.name,'glass');
for(const x of [-54,-16,40])close(down(museum,x*3.2,0),17*3.2);
const library=await model('PT-005','v03'),west=cast(library,[-31*1.35,13,80],[0,0,-1]),east=cast(library,[32*1.35,13,80],[0,0,-1]);
assert.ok(west.face.normal.x<-.3&&east.face.normal.x>.3);
const low=down(library,4.6*1.35,1.2),high=down(library,.4*1.35,1.2);assert.ok(high>low);
const hall=await model('PT-006','v05');
const front=(x,y)=>cast(hall,[x*1.8,y*1.8,110],[0,0,-1]).point.z;
assert.ok(front(24,33)>front(24,22)+6);
assert.ok(front(20,13)>front(1,13)+2);
console.log('Gate risers, B1 ramp and B3 court, museum passage and level roof, splayed library and asymmetric city hall verified.');
