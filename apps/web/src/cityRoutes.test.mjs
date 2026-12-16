import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeRoute,sampleRoute,roadRoutes,roadGuard,overlapsRoad,waterLookup,inWater,riverRoutes,pointSegmentDistance} from './cityRoutes.ts';
import {fromMeters,localMeters} from './planetGeometry.ts';
import {readFileSync} from 'node:fs';
const origin={longitude:126.978,latitude:37.5665};
const p=(x,z)=>fromMeters(x,z,origin);
const line=(points,properties={class:'minor'})=>({type:'Feature',properties,geometry:{type:'LineString',coordinates:points.map(c=>[c.longitude,c.latitude])}});
test('vehicles interpolate along each bend, without cutting across corners',()=>{
 const points=[p(0,0),p(100,0),p(100,100)],r=makeRoute(points);
 for(let d=0;d<=r.length;d+=.75){const s=sampleRoute(r,d);assert.ok(Math.min(...points.slice(1).map((b,i)=>pointSegmentDistance(s.coordinate,points[i],b)))<.00001);}
 const middle=localMeters(sampleRoute(r,150).coordinate,origin);assert.ok(Math.abs(middle.x-100)<.01&&Math.abs(middle.z-50)<.01);
 assert.equal(makeRoute([p(0,0),p(0,0)]),null);
});
test('routes deduplicate reversed tile copies and exclude tunnels or unsuitable paths',()=>{
 const points=[p(0,0),p(120,0)],features=[line(points),line(points.slice().reverse()),line(points,{class:'primary',brunnel:'tunnel'}),line(points,{class:'path',subclass:'footway'})];
 assert.equal(roadRoutes(features,'car').length,1);assert.equal(roadRoutes(features,'bus').length,0);assert.equal(roadRoutes(features,'bike').length,1);
 assert.equal(roadRoutes([line(points,{class:'path',subclass:'cycleway'})],'bike').length,1);
});
test('background building footprint and road width remain clear, including bends and tile boundaries',()=>{
 const roads=[line([p(-300,0),p(100,0),p(100,300)],{class:'primary'})],blocked=roadGuard(roads,origin);
 for(let x=-400;x<400;x+=13)for(let z=-100;z<400;z+=17)assert.equal(blocked(p(x,z)),overlapsRoad(p(x,z),roads));
 assert.equal(blocked(p(0,23)),true);assert.equal(blocked(p(0,40)),false);assert.equal(blocked(p(118,18)),true);
 assert.equal(roadGuard([line([p(-100,0),p(100,0)],{class:'primary',brunnel:'tunnel'})],origin)(p(0,0)),false);
});
test('ships stay in water and split around islands instead of crossing land',()=>{
 const ring=[[126.90,37.50],[126.97,37.50],[126.97,37.56],[126.90,37.56],[126.90,37.50]],island=[[126.932,37.50],[126.938,37.50],[126.938,37.56],[126.932,37.56],[126.932,37.50]],water=[{geometry:{type:'Polygon',coordinates:[ring,island]}}],center={longitude:126.935,latitude:37.535};
 assert.equal(inWater(center,water),false);const routes=riverRoutes(water,center);assert.ok(routes.length>=2);
 for(const r of routes)for(let d=0;d<=r.length;d+=2)assert.equal(inWater(sampleRoute(r,d).coordinate,water),true);
 assert.equal(riverRoutes([],center).length,0);
});
test('baked Seoul contours contain actual positive elevation levels and valid coordinates',()=>{
 const data=JSON.parse(readFileSync(new URL('../public/terrain/seoul-contours.json',import.meta.url),'utf8'));assert.ok(data.features.length>15);
 for(const f of data.features){assert.equal(f.properties.elevation%40,0);for(const line of f.geometry.coordinates)for(const [x,y] of line){assert.ok(x>=126.75&&x<=127.2&&y>=37.42&&y<=37.72);}}
});

test('cached water boundaries preserve island holes and multipolygon shores',()=>{
 const ring=(x,y,n)=>[[x,y],[x+n,y],[x+n,y+n],[x,y+n],[x,y]];
 const water=[{geometry:{type:'MultiPolygon',coordinates:[[ring(126,37,.6),ring(126.1,37.1,.2)],[ring(127,37.3,.25)]]}}];
 const wet=waterLookup(water);
 for(let x=125.95;x<127.4;x+=.051)for(let y=36.95;y<37.8;y+=.039){
  const p={longitude:x,latitude:y};assert.equal(wet(p),inWater(p,water));
 }
});
