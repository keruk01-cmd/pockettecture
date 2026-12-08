// Bake real DEM contours once; the browser needs no elevation API or key.
import {inflateSync} from 'node:zlib';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
const zoom=11,size=256,cache=new URL('../.local/terrain/',import.meta.url);
await mkdir(cache,{recursive:true});
function png(bytes){
 let offset=8,width,height,channels,parts=[];
 while(offset<bytes.length){const n=bytes.readUInt32BE(offset),type=bytes.toString('ascii',offset+4,offset+8),data=bytes.subarray(offset+8,offset+8+n);if(type==='IHDR'){width=data.readUInt32BE(0);height=data.readUInt32BE(4);channels=data[9]===2?3:data[9]===6?4:0;if(data[8]!==8||!channels||data[12])throw Error('Unsupported DEM PNG');}if(type==='IDAT')parts.push(data);offset+=12+n;}
 const raw=inflateSync(Buffer.concat(parts)),stride=width*channels,out=Buffer.alloc(height*stride);
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
 for(let y=0;y<height;y++){const filter=raw[y*(stride+1)];for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=channels?out[i-channels]:0,b=y?out[i-stride]:0,c=y&&x>=channels?out[i-stride-channels]:0;out[i]=(raw[y*(stride+1)+1+x]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter])&255;}}
 return {out,channels,width};
}
const xy=(lon,lat)=>[(lon+180)/360*2**zoom,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2**zoom];
const nw=xy(126.75,37.72),se=xy(127.2,37.42),tiles=new Map();
for(let x=Math.floor(nw[0]);x<=Math.floor(se[0]);x++)for(let y=Math.floor(nw[1]);y<=Math.floor(se[1]);y++){
 const file=new URL(`${zoom}-${x}-${y}.png`,cache);let b;try{b=await readFile(file);}catch{const r=await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${x}/${y}.png`);if(!r.ok)throw Error(`DEM ${r.status}`);b=Buffer.from(await r.arrayBuffer());await writeFile(file,b);}tiles.set(`${x}/${y}`,png(b));
}
const width=301,height=251,bounds=[126.75,37.42,127.2,37.72],values=[];
const coordinate=(x,y)=>[bounds[0]+x/(width-1)*(bounds[2]-bounds[0]),bounds[1]+y/(height-1)*(bounds[3]-bounds[1])];
for(let y=0;y<height;y++)for(let x=0;x<width;x++){const [lon,lat]=coordinate(x,y),[tx,ty]=xy(lon,lat),tile=tiles.get(`${Math.floor(tx)}/${Math.floor(ty)}`),i=(Math.floor((ty%1)*size)*size+Math.floor((tx%1)*size))*tile.channels;values.push(Math.max(0,Math.round(tile.out[i]*256+tile.out[i+1]+tile.out[i+2]/256-32768)));}
const features=[];
for(let elevation=40;elevation<=880;elevation+=40){const lines=[];for(let y=0;y<height-1;y++)for(let x=0;x<width-1;x++){
 const corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],hits=[];
 for(let e=0;e<4;e++){const a=corners[e],b=corners[(e+1)%4],va=values[a[1]*width+a[0]],vb=values[b[1]*width+b[0]];if((va<elevation)===(vb<elevation))continue;const t=(elevation-va)/(vb-va);hits.push(coordinate(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t).map(v=>+v.toFixed(6)));}
 for(let i=0;i+1<hits.length;i+=2)lines.push([hits[i],hits[i+1]]);
 }if(lines.length)features.push({type:'Feature',properties:{elevation,major:elevation%200===0},geometry:{type:'MultiLineString',coordinates:lines}});}
const dir=new URL('../apps/web/public/terrain/',import.meta.url);await mkdir(dir,{recursive:true});await writeFile(new URL('seoul-contours.json',dir),JSON.stringify({type:'FeatureCollection',features}));
await writeFile(new URL('seoul-elevation.json',dir),JSON.stringify({width,height,bounds,values,units:'meters',source:'https://registry.opendata.aws/terrain-tiles/',encoding:'Decoded Mapzen Terrarium DEM; approximately 130m sampling'}));
console.log(`Baked ${features.length} elevation levels, ${features.reduce((s,f)=>s+f.geometry.coordinates.length,0)} contour segments from AWS Terrarium DEM.`);
