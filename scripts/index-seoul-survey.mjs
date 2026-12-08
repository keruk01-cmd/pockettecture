import fs from 'node:fs';
import path from 'node:path';
import {unzipSync} from 'fflate';
const root=process.argv[2],targets=new Set(),decoder=new TextDecoder('euc-kr');
for(const district of fs.readdirSync(root).filter(n=>n.includes('_서울_'))){
 const rows=[];
 for(const file of fs.readdirSync(path.join(root,district)).filter(n=>n.endsWith('.zip'))){
 const z=unzipSync(fs.readFileSync(path.join(root,district,file)),{filter:e=>/N1A_B0010000\.(shp|dbf|shx)$/i.test(e.name)});
 if(!Object.keys(z).length)continue;
 const buf=ext=>Buffer.from(Object.entries(z).find(([k])=>k.endsWith(ext))[1]);
 const b=buf('.dbf'),shp=buf('.shp'),shx=buf('.shx'),cols=[];let off=1;
 for(let j=32;j<b.readUInt16LE(8)-1;j+=32){const size=b[j+16];cols.push([off,size]);off+=size;}
 for(let i=0;i<b.readUInt32LE(4);i++){
 const pos=b.readUInt16LE(8)+i*b.readUInt16LE(10);
 const get=j=>decoder.decode(b.subarray(pos+cols[j][0],pos+cols[j][0]+cols[j][1])).trim();
 const name=get(0),note=get(4);if(!name&&!note)continue;
 const p=shx.readUInt32BE(100+i*8)*2+8;
 if(![5,15,25].includes(shp.readInt32LE(p)))continue;
 const n=shp.readInt32LE(p+36),len=shp.readInt32LE(p+40),xy=p+44+4*n,rings=[];
 for(let j=0;j<n;j++){const ring=[],a=shp.readInt32LE(p+44+4*j),end=j+1===n?len:shp.readInt32LE(p+48+4*j);for(let k=a;k<end;k++)ring.push([shp.readDoubleLE(xy+16*k),shp.readDoubleLE(xy+16*k+8)]);rings.push(ring);}
 rows.push([name,note,+get(5),get(7),file,rings,get(8),get(9)]);
 }
 }
 fs.writeFileSync('.local/building-master/map-'+district.split('_').at(-1)+'.json',JSON.stringify(rows));
}
