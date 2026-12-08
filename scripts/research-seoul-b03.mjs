import fs from 'node:fs';
import {targets} from './seoul-b03-targets.mjs';
const dir='.local/model-references/b03/';fs.mkdirSync(dir,{recursive:true});
const outfile=dir+'research.json',out=fs.existsSync(outfile)?JSON.parse(fs.readFileSync(outfile)):[];
for(const row of targets){if(out.some(r=>r.id===row.id))continue;const record={...row};
 try{const u='https://ko.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(row.query),r=await fetch(u,{signal:AbortSignal.timeout(15000)});if(r.ok){const j=await r.json();Object.assign(record,{title:j.title,summary:j.extract,source:j.content_urls?.desktop?.page,coordinates:j.coordinates,imageUrl:j.thumbnail?.source||j.originalimage?.source});if(record.imageUrl){const im=await fetch(record.imageUrl,{signal:AbortSignal.timeout(15000)});if(im.ok){fs.writeFileSync(dir+row.id+'.jpg',Buffer.from(await im.arrayBuffer()));record.imageFile=row.id+'.jpg';}}}else record.referenceStatus='needs-source';}catch(e){record.error=e.message;}
 out.push(record);fs.writeFileSync(outfile,JSON.stringify(out,null,2));console.log(row.id,record.title||'no article',record.coordinates?'geo':'',record.imageFile?'photo':'');
}
