import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2));
const base='apps/web/public/studies/seoul-100/',dir='apps/web/public/studies/seoul-b02/',updates=read(dir+'manifest.json'),manifest=read(base+'manifest.json'),locations=read(base+'locations.json');
const coordinates=read('scripts/seoul-expansion-b02-locations.json');
for(const m of updates){
 const coord=coordinates.find(l=>l.id===m.id);if(!coord)throw Error('Missing location '+m.id);
 const i=manifest.findIndex(s=>s.id===m.id);if(i<0)manifest.push(m);else manifest[i]=m;
 for(const file of [m.filename+'.glb',m.filename+'.png',m.filename+'.voxels.json',...m.views])fs.copyFileSync(dir+file,base+file);
 const l={...coord,name:m.name,district:m.district,filename:m.filename},j=locations.findIndex(s=>s.id===m.id);if(j<0)locations.push(l);else locations[j]=l;
}
manifest.sort((a,b)=>a.id.localeCompare(b.id));locations.sort((a,b)=>a.id.localeCompare(b.id));write(base+'manifest.json',manifest);write(base+'locations.json',locations);
const oldSeed=fs.readFileSync('packages/contracts/seoul-landmarks.ts','utf8'),start=oldSeed.indexOf('= ')+2,end=oldSeed.lastIndexOf(' as const;'),pieces=JSON.parse(oldSeed.slice(start,end));
for(const m of updates){const l=locations.find(s=>s.id===m.id),seed={id:m.id,name:m.name,en:m.english,area:m.district,kind:'house',color:m.palette[3]||'#87a995',description:m.brief,hint:'서울 건축 수집품',x:0,z:0,longitude:l.longitude,latitude:l.latitude,modelUrl:'/studies/seoul-100/'+m.filename+'.glb'},i=pieces.findIndex(s=>s.id===m.id);if(i<0)pieces.push(seed);else pieces[i]=seed;}
pieces.sort((a,b)=>a.id.localeCompare(b.id));fs.writeFileSync('packages/contracts/seoul-landmarks.ts','// Generated collection seeds; coordinates and sources: public/studies/seoul-100/locations.json\nexport const seoulLandmarks = '+JSON.stringify(pieces,null,2)+' as const;\n');
const catalog=read('scripts/seoul-200-catalog.json');for(const row of catalog)if(updates.some(m=>m.id===row.id))row.status='reference-study-ready';write('scripts/seoul-200-catalog.json',catalog);write(base+'expansion-catalog.json',catalog);
const covered=catalog.filter(r=>manifest.some(m=>m.id===r.id));write(base+'coverage.json',{target:catalog.length,withModel:covered.length,missing:catalog.length-covered.length,totalCollection:manifest.length,note:'파일 보유 수입니다. 외관 승인 또는 실측 복원 완료 수가 아닙니다.',missingIds:catalog.filter(r=>!manifest.some(m=>m.id===r.id)).map(r=>r.id)});
console.log(`${updates.length} new models integrated; ${manifest.length} collection, ${covered.length}/${catalog.length} catalog coverage.`);
