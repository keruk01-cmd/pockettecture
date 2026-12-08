import fs from 'node:fs';
import zlib from 'node:zlib';
const table=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
const crc=bytes=>{let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0;};
for(const edition of ['seoul-100','seoul-five']){
 const base=`apps/web/public/studies/${edition}/`,manifest=JSON.parse(fs.readFileSync(base+'manifest.json')),files=['manifest.json',...manifest.flatMap(m=>[...['glb','png','voxels.json'].map(e=>m.filename+'.'+e),...(m.views||[])])];
 if(edition==='seoul-100')files.push('locations.json','expansion-catalog.json');
 const bodies=[],central=[];let offset=0;
 for(const filename of files){const name=Buffer.from(filename),raw=fs.readFileSync(base+filename),compressed=zlib.deflateRawSync(raw),checksum=crc(raw),header=Buffer.alloc(30),record=Buffer.alloc(46);
  header.writeUInt32LE(0x04034b50);header.writeUInt16LE(20,4);header.writeUInt16LE(0x800,6);header.writeUInt16LE(8,8);header.writeUInt16LE(0x5d87,12);header.writeUInt32LE(checksum,14);header.writeUInt32LE(compressed.length,18);header.writeUInt32LE(raw.length,22);header.writeUInt16LE(name.length,26);
  record.writeUInt32LE(0x02014b50);record.writeUInt16LE(20,4);header.copy(record,6,4,28);record.writeUInt32LE(offset,42);central.push(record,name);bodies.push(header,name,compressed);offset+=header.length+name.length+compressed.length;
 }
 const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
 const name=edition==='seoul-100'?`POCKETTECTURE_Seoul_${manifest.length}_v05.zip`:'POCKETTECTURE_Seoul_Five_v03.zip';fs.writeFileSync(base+name,Buffer.concat([...bodies,directory,end]));console.log(name,files.length+' files');
}
