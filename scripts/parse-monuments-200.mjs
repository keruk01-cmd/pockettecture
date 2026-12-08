import fs from 'node:fs';
const source=fs.readFileSync('C:/Users/Lenovo/Downloads/POCKETTECTURE_Seoul_Monuments_200.md','utf8'),old=JSON.parse(fs.readFileSync('scripts/seoul-100-catalog.json','utf8'));
const aliases={7:5,21:32,37:52,38:null,41:10,60:18,92:81,127:29,143:74,164:39,196:97,197:89,198:77,199:56};
const norm=s=>s.replace(/\([^)]*\)/g,'').replace(/서울시립|·옛.*|·.*|\s/g,'');
let next=101;
const catalog=[...source.matchAll(/^\| (\d{3}) \| ([^|]+) \|$/gm)].map(m=>{const reviewNumber=+m[1],name=m[2].trim(),exact=old.find(r=>norm(r.name)===norm(name)),prefix=old.find(r=>norm(name).startsWith(norm(r.name))||norm(r.name).startsWith(norm(name))),existing=Object.hasOwn(aliases,reviewNumber)?old.find(r=>r.number===aliases[reviewNumber]):exact||prefix;return {reviewNumber,name,id:existing?.id||`PT-${String(next++).padStart(3,'0')}`,existing:!!existing,existingName:existing?.name||null,status:'reference-review-pending'};});
if(catalog.length!==200||new Set(catalog.map(r=>r.id)).size!==200)throw Error('Mapping requires review');
fs.writeFileSync('scripts/seoul-200-catalog.json',JSON.stringify(catalog,null,2));
console.log(JSON.stringify({total:catalog.length,reused:catalog.filter(r=>r.existing).length,new:catalog.filter(r=>!r.existing).length,combined:next-1},null,2));console.log('New first-production candidates:',catalog.filter(r=>[1,2,3,4,5,6,7,8,19,23,32,35,41,61,70,90,122,143,183,192].includes(r.reviewNumber)&&!r.existing));
