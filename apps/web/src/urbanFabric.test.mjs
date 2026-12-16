import {test} from 'node:test';
import assert from 'node:assert/strict';
import {urbanBuildings,urbanParts,UrbanFootprints} from './urbanFabric.ts';
import {fromMeters,localMeters} from './planetGeometry.ts';
import {roadGuard} from './cityRoutes.ts';
const origin={longitude:126.98,latitude:37.56};
const ring=(width,depth,angle=0)=>[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>{const p=fromMeters(u*width/2*Math.cos(angle)+v*depth/2*Math.sin(angle),-u*width/2*Math.sin(angle)+v*depth/2*Math.cos(angle),origin);return [p.longitude,p.latitude];});
const feature=(properties={},coords=ring(30,12,.65))=>({id:123,properties,geometry:{type:'Polygon',coordinates:[coords]}});
test('urban masses preserve orientation and footprint scale instead of 10m boxes',()=>{const [b]=urbanBuildings(feature({render_height:63}));assert.ok(Math.abs(b.width-28.2)<.03);assert.ok(Math.abs(b.depth-11.28)<.03);assert.ok(Math.abs(Math.sin(b.angle-.65))<.001);const d=localMeters(b,origin);assert.ok(Math.hypot(d.x,d.z)<.01);assert.equal(b.height,63);assert.equal(b.heightSource,'height');assert.equal(b.type,'tower');});
test('source height wins over floors, while absent metadata uses stable explicitly estimated heights',()=>{assert.equal(urbanBuildings(feature({height:40,'building:levels':3}))[0].height,40);const floors=urbanBuildings(feature({'building:levels':4}))[0];assert.equal(floors.height,12.8);assert.equal(floors.heightSource,'levels');const first=urbanBuildings(feature())[0];assert.equal(first.heightSource,'estimated');assert.deepEqual(urbanBuildings(feature())[0],first);assert.ok(first.height>=7&&first.height<=19);});
test('courtyards and invalid footprints are not filled by oversized decorative masses',()=>{const f=feature();f.geometry.coordinates.push(ring(15,6,.65));assert.equal(urbanBuildings(f).length,0);assert.equal(urbanBuildings(feature({},[[NaN,0],[0,0],[1,1]])).length,0);assert.equal(urbanBuildings({geometry:{type:'LineString',coordinates:[]}}).length,0);});
test('roof variants remain within the base and respect elevated building parts',()=>{const [b]=urbanBuildings(feature({height:60,render_min_height:12}));const parts=urbanParts(b);assert.equal(parts[0].bottom,12);assert.equal(parts[0].height,46);assert.ok(parts.every(p=>p.width<=b.width&&p.depth<=b.depth));assert.equal(parts[1].bottom+parts[1].height,60);});
test('road guard includes large rotated footprint clearance across spatial buckets',()=>{const point=(x,z)=>{const p=fromMeters(x,z,origin);return [p.longitude,p.latitude];};const roads=[{properties:{class:'minor'},geometry:{type:'LineString',coordinates:[point(0,-200),point(0,200)]}}],blocked=roadGuard(roads,origin),center=fromMeters(95,0,origin);assert.equal(blocked(center),false);assert.equal(blocked(center,100),true);assert.equal(blocked(fromMeters(125,0,origin),100),false);});

test('cached footprints preserve changed geometry and current height tags',()=>{
 const cache=new UrbanFootprints(),source=feature({height:25});
 const first=cache.read([source])[0];
 assert.equal(cache.read([structuredClone(source),source])[0],first);
 assert.equal(cache.read([feature({height:55})])[0].height,55);
 const clipped=cache.read([feature({height:55},ring(15,12,.65))])[0];
 assert.ok(clipped.width<first.width);
 assert.deepEqual(cache.read([]),[]);
});
