import fs from 'node:fs';
const base='apps/web/public/studies/seoul-100/',source='apps/web/public/studies/ddp-review/';
const rows=JSON.parse(fs.readFileSync(base+'manifest.json')),review=JSON.parse(fs.readFileSync(source+'manifest.json'))[0],index=rows.findIndex(r=>r.id==='PT-007'),old=rows[index];
for(const suffix of ['.glb','.voxels.json','.png',...review.views.map(v=>v.slice(review.filename.length))])fs.copyFileSync(source+review.filename+suffix,base+review.filename+suffix);
rows[index]={...old,...review,name:old.name,district:old.district,catalogNumber:old.catalogNumber};fs.writeFileSync(base+'manifest.json',JSON.stringify(rows,null,2)+'\n');
const locations=JSON.parse(fs.readFileSync(base+'locations.json'));locations.find(r=>r.id==='PT-007').filename=review.filename;fs.writeFileSync(base+'locations.json',JSON.stringify(locations,null,2)+'\n');
const contract='packages/contracts/seoul-landmarks.ts';fs.writeFileSync(contract,fs.readFileSync(contract,'utf8').replace('/studies/seoul-100/PT-007_SeoulAsset007_v03.glb','/studies/seoul-100/'+review.filename+'.glb'));
console.log('DDP v04 restored as current collection revision; v03 files retained.');
