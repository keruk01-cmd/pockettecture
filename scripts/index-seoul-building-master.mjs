import fs from 'node:fs';
import path from 'node:path';
import {unzipSync} from 'fflate';
const folder=process.argv[2],out='.local/building-master';
const decoder=new TextDecoder('euc-kr');
for(const file of fs.readdirSync(folder).filter(s=>s.includes('_서울_')&&s.endsWith('.zip'))){
 const district=file.split('_').at(-1).replace('.zip','');
 const archive=unzipSync(fs.readFileSync(path.join(folder,file)));
 const get=ext=>Buffer.from(Object.entries(archive).find(([k])=>k.endsWith(ext))[1]);
 const db=get('.dbf'),shp=get('.shp'),shx=get('.shx');
 let off=1;const cols={};
 for(let i=32;i<db.readUInt16LE(8)-1;i+=32){const n=db.toString('ascii',i,i+11).replace(/\0.*/,''),len=db[i+16];cols[n]=[off,len];off+=len;}
 const rows=[];
 for(let i=0;i<db.readUInt32LE(4);i++){
   const start=db.readUInt16LE(8)+i*db.readUInt16LE(10);
   const read=k=>{const [o,l]=cols[k];return decoder.decode(db.subarray(start+o,start+o+l)).trim();};
   const name=read('BLD_NM'),wing=read('DONG_NM');if(!name&&!wing)continue;
   const pos=shx.readUInt32BE(100+i*8)*2+8;
   if(![5,15,25].includes(shp.readInt32LE(pos)))continue;
   const n=shp.readInt32LE(pos+36),p=shp.readInt32LE(pos+40),startXY=pos+44+n*4;
   const rings=[];
   for(let j=0;j<n;j++){
     const a=shp.readInt32LE(pos+44+j*4),b=j+1===n?p:shp.readInt32LE(pos+48+j*4);
     const ring=[];
     for(let k=a;k<b;k++)ring.push([shp.readDoubleLE(startXY+k*16),shp.readDoubleLE(startXY+k*16+8)]);
     rings.push(ring);
   }
   rows.push([i,name,wing,+read('GRND_FLR'),+read('HEIGHT'),read('UFID'),rings,read('USABILITY')]);
 }
 fs.writeFileSync(path.join(out,district+'.json'),JSON.stringify(rows));
}
