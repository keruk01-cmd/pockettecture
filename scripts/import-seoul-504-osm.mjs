import fs from 'node:fs';
import {inflateSync} from 'node:zlib';
import {PbfReader} from 'pbf';
const file=fs.readFileSync(process.argv[2]);
const root='apps/web/public/studies/seoul-100/';
const rows=JSON.parse(fs.readFileSync(root+'candidates-504.json')).filter(r=>!r.modelId||Number(r.modelId.slice(3))>=244);
const normal=s=>s.replace(/\([^)]*\)/g,'').replace(/[^가-힣a-zA-Z0-9]/g,'').toLowerCase();
const aliases=new Map();
for(const row of rows){
  const name=row.name.replace(/\([^)]*\)/g,'').trim();
  for(const s of [name,name.replace(/ (건물|역사)$/,''),name.replace(/^(서울특별시 |[가-힣]+동 )/,'').replace(/ 건물$/,'')])aliases.set(normal(s),row.id);
}
const selectedWays={159603684:119,367582526:123,175320352:135,837300606:152,413692261:222,755371572:245,246156118:272,691116445:294,634043491:330,249674433:341,168384916:365,1381653408:395,1381653406:402,238937965:415,624706467:491,1362714454:496};
const selectedSites={305066916:96,793763832:151,381296732:224,380623545:240,465564702:315,580474854:390,468580439:406,370736556:444,689125593:461,397407580:480};
const siteAliases=new Map();
for(const row of rows){
  const s=row.name.replace(/\([^)]*\)/g,'').trim();
  const school=s.match(/^(.+?(?:대학교|고등학교|초등학교)) (.+)$/);
  if(school)siteAliases.set(normal(school[1]),{row,part:school[2]});
  if(s.includes('대표 주동'))siteAliases.set(normal(s.replace(/ 대표 주동.*/,'')),{row,part:'대표 주동'});
}
function* blocks(){
 for(let pos=0;pos<file.length;){
   const size=file.readUInt32BE(pos);pos+=4;
   const header=new PbfReader(file.subarray(pos,pos+size)).readFields((k,o,r)=>{if(k===1)o.type=r.readString();if(k===3)o.size=r.readVarint();},{});
   pos+=size;
   const blob=file.subarray(pos,pos+header.size);pos+=header.size;
   if(header.type!=='OSMData')continue;
   const block=new PbfReader(blob).readFields((k,o,r)=>{if(k===1)o.raw=r.readBytes();if(k===3)o.raw=inflateSync(r.readBytes());},{});
   yield new PbfReader(block.raw).readFields((k,o,r)=>{
     if(k===1)o.table=r.readBytes();if(k===2)o.groups.push(r.readBytes());
     if(k===17)o.gran=r.readVarint();
     if(k===19)o.lat=r.readVarint(true);if(k===20)o.lon=r.readVarint(true);
   },{groups:[],gran:100,lat:0,lon:0});
 }
}
const sites=[],members=[],ways=[],needed=new Set(),coords=new Map();
for(const block of blocks()){
 const strings=new PbfReader(block.table).readFields((k,o,r)=>{if(k===1)o.push(r.readString());},[]);

 for(const group of block.groups)new PbfReader(group).readFields((k,o,r)=>{
   if(k!==3)return;
   const way=r.readMessage((f,w,p)=>{if(f===1)w.id=p.readVarint();if(f===2)w.keys=p.readPackedVarint();if(f===3)w.vals=p.readPackedVarint();if(f===8)w.refs=p.readPackedSVarint();},{});
   const tags=Object.fromEntries((way.keys||[]).map((v,i)=>[strings[v],strings[way.vals[i]]]));
   const id=(selectedWays[way.id] && rows.find(r=>Number(r.id.slice(4))===selectedWays[way.id])?.id)??aliases.get(normal(tags['name:ko']||tags.name||''));
   const pickedSite=selectedSites[way.id]&&rows.find(r=>Number(r.id.slice(4))===selectedSites[way.id]);
   const site=pickedSite?{row:pickedSite,part:'대표 주동'}:siteAliases.get(normal(tags['name:ko']||tags.name||''));
   const apartment=tags.building==='apartments';
   if(!site && !id && !apartment && !(tags.building&&tags.name))return;
   let last=0;const refs=way.refs.map(delta=>last+=delta);
   if(refs[0]!==refs.at(-1))return;
   const entry={id,osm:way.id,refs,tags};
   if(id && tags.building && tags.building!=='no')ways.push(entry);
   if(site && !tags.building)sites.push({...entry,...site});
   if(tags.building && (apartment||tags.name))members.push(entry);for(const ref of refs)needed.add(ref);
 },null);
}
for(const block of blocks())for(const group of block.groups)new PbfReader(group).readFields((k,o,r)=>{
 if(k!==2)return;
 const dense=r.readMessage((f,d,p)=>{if(f===1)d.ids=p.readPackedSVarint();if(f===8)d.lats=p.readPackedSVarint();if(f===9)d.lons=p.readPackedSVarint();},{});
 let id=0,lat=0,lon=0;
 for(let i=0;i<dense.ids.length;i++){
   id+=dense.ids[i];lat+=dense.lats[i];lon+=dense.lons[i];
   if(needed.has(id))coords.set(id,[(block.lon+lon*block.gran)*1e-9,(block.lat+lat*block.gran)*1e-9]);
 }
},null);
const outPath='scripts/seoul-504-footprints.json';
const result=JSON.parse(fs.readFileSync(outPath));
function contains(point,ring){
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [x,y]=ring[i],[a,b]=ring[j];
   if((y>point[1])!==(b>point[1])&&point[0]<(a-x)*(point[1]-y)/(b-y)+x)hit=!hit;
 }
 return hit;
}
for(const site of sites){
 if(ways.some(w=>w.id===site.row.id))continue;
 const ring=site.refs.map(id=>coords.get(id));
 if(ring.some(p=>!p))continue;
 const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),bounds=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];
 const found=members.filter(m=>{
   if(site.part==='대표 주동'?m.tags.building!=='apartments':!normal(m.tags.name||'').includes(normal(site.part)))return false;
   return m.refs.every(ref=>{const p=coords.get(ref);return p&&p[0]>=bounds[0]&&p[0]<=bounds[1]&&p[1]>=bounds[2]&&p[1]<=bounds[3]&&contains(p,ring)});
 }).sort((a,b)=>a.osm-b.osm);
 if(found.length===1 || (found.length&&site.part==='대표 주동'))ways.push({...found[0],id:site.row.id,site:site.osm});
}
for(const way of ways){
 const points=way.refs.map(id=>coords.get(id));
 if(points.some(p=>!p||p[0]<126.76||p[0]>127.19||p[1]<37.42||p[1]>37.71)||ways.filter(w=>w.id===way.id).length!==1)continue;
 const minX=Math.min(...points.map(p=>p[0])),maxY=Math.max(...points.map(p=>p[1]));
 const scale=111320*Math.cos(maxY*Math.PI/180);
 result[way.id]={name:way.tags.name,site:way.site?'https://www.openstreetmap.org/way/'+way.site:undefined,source:'https://www.openstreetmap.org/way/'+way.osm,outline:points.map(([x,y])=>[Math.round((x-minX)*scale*10)/10,Math.round((maxY-y)*110990*10)/10]),height:Number.parseFloat(way.tags.height)||Number(way.tags['building:levels'])*3||null};
}
fs.writeFileSync(outPath,JSON.stringify(result,null,2));
console.log('Identified outlines',Object.keys(result).length);
