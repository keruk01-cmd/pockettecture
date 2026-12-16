import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {crossings,bridgeDeckHeights} from './bridgeDecks.ts';
import {dryRoad,makeRoute,sampleRoute,riverRoutes} from './cityRoutes.ts';
import {scenicParts} from './scenicParts.ts';
import {EdgeMotion} from './edgeMotion.ts';
import {galaxyTexture} from './skyArt.ts';
import {ExplorerAvatar,readOutfit} from './ExplorerAvatar.ts';
import {localMeters} from './planetGeometry.ts';

test('island crossings have continuous deck sections at one height with a road route on each section',()=>{
 for(const id of ['PT-227','PT-232','PT-234']){
  const bridge=crossings.find(b=>b.id===id),origin=sampleRoute(bridge.route,bridge.route.length/2).coordinate;
  const ground=p=>30+Math.sin(p.latitude*2400)*18;
  const heights=bridgeDeckHeights(origin,ground),pieces=scenicParts(origin,ground,heights);
  const deck=pieces.filter(p=>p.pieceId===id&&p.color==='#8e9897');
  assert.ok(bridge.spans.some(s=>!s.water));
  for(let distance=0;distance<=bridge.route.length;distance+=3){
   const c=sampleRoute(bridge.route,distance).coordinate,{x,z}=localMeters(c,origin);
   assert.ok(deck.some(p=>Math.abs((x-p.x)*Math.sin(p.angle)+(z-p.z)*Math.cos(p.angle))<=p.depth/2+.02&&Math.abs((x-p.x)*Math.cos(p.angle)-(z-p.z)*Math.sin(p.angle))<.3));
   assert.ok(heights.get(id)>ground(c));
  }
  assert.ok(deck.every(part=>part.elevation===heights.get(id)));
 }
 assert.equal(crossings.find(b=>b.id==='PT-228').road,false);
});
test('marked ferry paths carry ships across patterned water and exclude ordinary roads',()=>{
 const water=[{geometry:{type:'Polygon',coordinates:[[[126.99,37.51],[127.01,37.51],[127.01,37.53],[126.99,37.53],[126.99,37.51]]]}}];
 const a={longitude:126.995,latitude:37.523},b={longitude:127.005,latitude:37.523};
 const ferry={properties:{route:'ferry'},geometry:{type:'LineString',coordinates:[[a.longitude,a.latitude],[b.longitude,b.latitude]]}};
 const [route]=riverRoutes(water,a,[ferry]);assert.ok(route.length>850);assert.ok(route.points.every(p=>p.latitude===a.latitude));
 assert.equal(dryRoad(makeRoute([a,b]),water),false);
});
test('a flick released within one frame still moves outward then settles back',()=>{
 const spring=new EdgeMotion();spring.drag(5000,0,80);spring.release();spring.update(1/60,80);
 assert.ok(spring.x>0);let max=spring.x;
 for(let i=0;i<240;i++){spring.update(1/60,80);max=Math.max(max,spring.x);}
 assert.ok(max>4&&max<80);assert.ok(Math.abs(spring.x)<.01);
 for(let i=0;i<240;i++){spring.drag(100,0,80);spring.update(1/60,80);assert.ok(spring.x<81);}
});
test('every bridge detail loads only a representative portion of the collectible voxel asset',()=>{
 const base=new URL('../public/studies/seoul-100/',import.meta.url),rows=JSON.parse(readFileSync(new URL('manifest.json',base)));
 for(const row of rows.filter(r=>/^PT-(22[7-9]|23[0-4])$/.test(r.id))){
  const json=path=>{const b=readFileSync(path);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));};
  const full=json(new URL(row.filename+'.glb',base)),detail=json(new URL('../bridges/'+row.id+'-detail.glb',base));
  const size=j=>{const a=j.accessors[j.meshes[0].primitives[0].attributes.POSITION];return a.max.map((v,i)=>v-a.min[i]);};
  const [w,h]=size(detail),[fw,fh]=size(full);assert.ok(w<fw*.65&&h>=fh*.60);assert.equal(detail.nodes[0].name,'building');
 }
});
test('galactic light is concentrated on the great circle and has no hollow central lane',()=>{
 const t=galaxyTexture(),{data,width,height}=t.image;
 for(let start=0;start<width;start+=64){
  const mean=offset=>{let sum=0;for(let i=start;i<start+64;i++)for(let j=-2;j<=2;j++)sum+=data[((height/2+offset+j)*width+i)*4];return sum;};
  assert.ok(mean(0)>mean(35)&&mean(0)>mean(-35));
 }
 t.dispose();
});
test('wardrobe parts retain their joints through changes, walk in opposition and settle at rest',()=>{
 const figure=new ExplorerAvatar(),arm=figure.getObjectByName('left-arm'),leg=figure.getObjectByName('left-leg');
 figure.walk(.2,0,.05);assert.ok(arm.rotation.x*leg.rotation.x<0);
 figure.dress(readOutfit('{"head":2,"top":1,"pants":2,"shoes":1}'));assert.equal(figure.getObjectByName('left-leg'),leg);
 assert.notEqual(arm.rotation.x,0);
 for(let i=0;i<100;i++)figure.walk(0,0,.05);
 assert.ok(Math.abs(leg.rotation.x)<.001);
 assert.deepEqual(readOutfit('{"head":12,"pants":-2}'),{head:0,top:0,pants:0,shoes:0});figure.release();
});
