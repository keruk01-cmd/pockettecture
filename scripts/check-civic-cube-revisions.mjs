import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Raycaster,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {checkCubeFaces} from './check-building-cubes.mjs';
const root=new URL('../apps/web/public/studies/model-rules/',import.meta.url);
async function read(id,revision){
  const file=fs.readFileSync(new URL('models/'+id+'_'+revision+'.glb',root));
  const {scene,parser}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
  scene.updateMatrixWorld(true);
  checkCubeFaces(scene,parser.json.extras.voxelPitch);
  return scene;
}
function ray(scene,origin,direction){
  return new Raycaster(new Vector3(...origin),new Vector3(...direction)).intersectObject(scene,true)[0];
}
const down=(scene,x,z,y=1500)=>ray(scene,[x,y,z],[0,-1,0])?.point.y;
const close=(a,b)=>assert.ok(Math.abs(a-b)<.001,'expected '+a+' ≈ '+b);
const gate=await read('PT-019','v05');
[11,10,9,8].forEach((z,i)=>close(down(gate,1,(z+.5)*2),6+i));
assert.ok(!ray(gate,[1,12,80],[0,0,-1]));
for(const x of [-17,19])assert.equal(ray(gate,[x,9.01,80],[0,0,-1]).object.name,'building');
const library=await read('PT-005','v04');
const front=(s,x,y)=>ray(s,[x,y,150],[0,0,-1])?.point.z;
for(const side of [-1,1])assert.ok(front(library,side*25*1.35,13)>front(library,side*31*1.35,13));
assert.ok(down(library,.4,1.2)>down(library,4.6*1.35,1.2));
const hall=await read('PT-006','v06');
assert.ok(front(hall,24*1.8,33*1.8)>front(hall,24*1.8,22*1.8)+6);
assert.ok(front(hall,20*1.8,13*1.8)>front(hall,1*1.8,13*1.8)+2);
const park=await read('PT-008','v04'),q=1.95;
const surface=(x,z)=>down(park,(x+.5)*q,(z+.5)*q)/q;
close(surface(-7,-5),10);close(surface(24,0),4);
for(let x=-6;x<=40;x++)close(surface(x,-12),10+Math.round((x+6)*5/46));
const museum=await read('PT-009','v04'),m=3.2;
assert.ok(!ray(museum,[-15*m,28,160],[0,0,-1]),'open court through the block');
for(const x of [-54,-16,40])close(down(museum,x*m,0),17*m);
const drum=museum.getObjectByName('glass');
const outer=ray(drum,[-15*m,10.2*m,-4.8*m],[1,0,0]);
const inner=ray(drum,[2.1*m,10.2*m,-4.8*m],[1,0,0]);
assert.ok(outer.point.x< -m && inner.point.x>5*m,'drum crosses the stone wing');
close(down(museum,2.1*m,-4.8*m,10*m),4*m);
const plaza=await read('PT-014','v04'),p=1.7;
for(let x=2;x<=5;x++){
  for(let z=-4;z<=32;z++){
    const expected=z<=23?10:4+Math.round(6*(32-z)/9);
    close(down(plaza,(x+.5)*p,(z+.5)*p,13.8*p)/p,expected);
  }
}
for(const [l,r] of [[-18,-4],[8,18]])for(let x=l;x<=r;x++)for(let z=6;z<=19;z++)close(down(plaza,(x+.5)*p,(z+.5)*p,10.9*p)/p,3);
assert.ok(!ray(plaza,[-40*p,6*p,15.5*p],[1,0,0]));
assert.ok(plaza.getObjectByName('glass').material.transparent);
console.log('Six civic GLBs passed cubic-grid and landmark section checks.');

const museum5=await read('PT-009','v05');
close(down(museum5,2.1*m,-4.8*m),20*m);
close(down(museum5,30*m,-5*m),17*m);
close(down(museum5,2.1*m,-4.8*m,13*m),4*m);
assert.ok(!ray(museum5,[-15*m,28,160],[0,0,-1]));
const hall7=await read('PT-006','v07'), hp=1.8;
assert.ok(down(hall7,.5*hp,-5*hp)>down(hall7,.5*hp,13.5*hp));
assert.ok(ray(hall7,[90,23.5*hp,-2.5*hp],[-1,0,0]).point.x>39*hp);
assert.ok(!ray(hall7,[0,15,100],[0,0,-1]) || front(hall7,0,15)<10*hp);
const park5=await read('PT-008','v05');
close(down(park5,-2.5*q,.5*q)/q,10);
close(down(park5,30.5*q,6.5*q)/q,4);
close(down(park5,22.5*q,-11.5*q)/q,15);
for(let x=-6;x<=20;x++)close(down(park5,(x+.5)*q,-11.5*q)/q,10+Math.round((x+6)*5/26));
const library5=await read('PT-005','v05'),lp=1.35;
const back=(s,x,y)=>ray(s,[x,y,-150],[0,0,1]).point.z;
close(back(library5,25.5*lp,9.5*lp),back(library5,32.5*lp,9.5*lp));
assert.ok(front(library5,25.5*lp,9.5*lp)>front(library5,32.5*lp,9.5*lp));
const plaza5=await read('PT-014','v05');
for(const x of [2,3,4,5])for(let z=2;z<=32;z++){
  close(down(plaza5,(x+.5)*p,(z+.5)*p,13.8*p)/p,z<=23?10:4+Math.round(6*(32-z)/9));
}
for(const x of [-10,12])close(down(plaza5,(x+.5)*p,12.5*p,13*p)/p,3);
close(down(plaza5,-18.5*p,12.5*p,13*p)/p,10);
const gate6=await read('PT-019','v06');
[11,10,9,8].forEach((z,i)=>close(down(gate6,1,(z+.5)*2),6+i));
assert.ok(!ray(gate6,[1,12,80],[0,0,-1]));
close(front(gate6,-17,10),front(gate6,19,10));
const station3=await read('PT-519','v03'), sp=1.45;
const central=down(station3,.5*sp,-3.5*sp);
for(const x of [-36,36])assert.ok(central>down(station3,(x+.5)*sp,-3.5*sp)+2*sp);
assert.ok(back(station3,.5*sp,6.5*sp)<back(station3,36.5*sp,6.5*sp));
console.log('Seven buildings@1.12 revisions passed cube, opening and section checks.');

