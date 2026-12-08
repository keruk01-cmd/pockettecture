import fs from 'node:fs';
const dir='.local/model-references/';
const bukURL='https://www.archdaily.com/406753/buk-seoul-museum-of-art-samoo-architects-and-engineers';
const buk=await(await fetch(bukURL)).text();fs.writeFileSync(dir+'buk.html',buk);fs.writeFileSync(dir+'buk-images.json',JSON.stringify([...new Set([...buk.matchAll(/(?:src|data-src|content)=["']([^"']+\.(?:png|jpe?g)(?:\?[^"']*)?)["']/gi)].map(m=>m[1]).filter(u=>u.includes('adsttc')))],null,2));
const tasks=[];
for(const key of ['ddp','cityhall','buk','moa','photo','gocheok']){const urls=JSON.parse(fs.readFileSync(dir+key+'-images.json','utf8'));const candidates=key==='photo'?[urls[0],...urls.filter(u=>u.includes('/upload/')).slice(0,3)]:key==='gocheok'?urls.filter(u=>u.includes('cts2973')):urls.filter(u=>/large_jpg|medium_jpg|sanity/.test(u));
 const unique=[...new Map(candidates.map(u=>[u.split('/').at(-1),u])).values()];const selected=[...unique.slice(0,3),...unique.filter(u=>/plan|site|roof|section/i.test(u)).slice(0,2)];
 for(const [i,url] of selected.entries())tasks.push({key,i,url});}
await Promise.all(tasks.map(async t=>{const r=await fetch(t.url.replace('thumb_jpg','medium_jpg'));if(!r.ok)throw Error(t.url);fs.writeFileSync(`${dir}${t.key}-${t.i}.jpg`,Buffer.from(await r.arrayBuffer()));}));fs.writeFileSync(dir+'downloaded.json',JSON.stringify(tasks,null,2));console.log(tasks.map(t=>`${t.key}-${t.i}.jpg ${t.url.split('/').at(-1)}`).join('\n'));
