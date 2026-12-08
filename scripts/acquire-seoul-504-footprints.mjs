import fs from 'node:fs';
import {VectorTile} from '@mapbox/vector-tile';
import {PbfReader} from 'pbf';
const rows=JSON.parse(fs.readFileSync('apps/web/public/studies/seoul-100/candidates-504.json')).filter(r=>!r.modelId || Number(r.modelId.slice(3))>=244);
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g,'');
const aliases=new Map();
for(const row of rows){
  const name=row.name.replace(/\([^)]*\)/g,'').trim();
  for(const s of [name,name.replace(/\s+(건물|역사|본관|대표 주동)$/,''),name.replace(/^\S+동\s+/,'').replace(/\s+건물$/,'')]){
    aliases.set(norm(s),row.id);
  }
}
const {tiles}=await (await fetch('https://tiles.openfreemap.org/planet')).json();
const tileX=lon=>Math.floor((lon+180)/360*16384);
const tileY=lat=>Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*8192);
const jobs=[];
for(let x=tileX(126.76);x<=tileX(127.19);x++)for(let y=tileY(37.71);y<=tileY(37.42);y++)jobs.push([x,y]);
const hits={};let failures=0;
function inside(p,ring){
  let yes=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if((a.y>p.y)!==(b.y>p.y) && p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes;
  }
  return yes;
}
async function scan(x,y){
 const url=tiles[0].replace('{x}',x).replace('{y}',y).replace('{z}',14);
 const response=await fetch(url,{signal:AbortSignal.timeout(18000)});
 if(!response.ok)throw Error(response.status);
 const {layers}=new VectorTile(new PbfReader(new Uint8Array(await response.arrayBuffer())));
 const pois=layers.poi, buildings=layers.building;
 if(!pois||!buildings)return;
 for(let i=0;i<pois.length;i++){
   const poi=pois.feature(i),tag=poi.properties;
   const id=[tag['name:ko'],tag.name].filter(Boolean).map(s=>aliases.get(norm(s))).find(Boolean);
   if(!id)continue;
   const pt=poi.loadGeometry()[0][0];
   for(let k=0;k<buildings.length;k++){
     const b=buildings.feature(k),rings=b.loadGeometry();
     if(rings.length!==1 || !inside(pt,rings[0]))continue;
     const ring=rings[0];
     if(ring.some(v=>v.x<=0||v.y<=0||v.x>=b.extent||v.y>=b.extent))continue;
     const scale=40075016.7*Math.cos(37.56*Math.PI/180)/(16384*b.extent);
     const minX=Math.min(...ring.map(v=>v.x)),minY=Math.min(...ring.map(v=>v.y));
     (hits[id]??=[]).push({name:tag.name,source:url,outline:ring.map(v=>[Math.round((v.x-minX)*scale*10)/10,Math.round((v.y-minY)*scale*10)/10]),height:Number(b.properties.render_height)||null});
   }
 }
}
await Promise.all(Array.from({length:8},async()=>{while(jobs.length){const job=jobs.pop();try{await scan(...job);}catch{try{await scan(...job);}catch{failures++;}}}}));
const result=Object.fromEntries(Object.entries(hits).filter(([,v])=>v.length===1).map(([k,v])=>[k,v[0]]));
fs.writeFileSync('scripts/seoul-504-footprints.json',JSON.stringify(result,null,2));
console.log({matched:Object.keys(result).length,failedTiles:failures});
