import fs from 'node:fs';
import {createHash} from 'node:crypto';
const root='apps/web/public/studies/seoul-100/';
const models=JSON.parse(fs.readFileSync(root+'manifest.json'));
const groups=new Map();
for(const row of models){
 const {cells}=JSON.parse(fs.readFileSync(root+row.filename+'.voxels.json'));
 const building=cells.filter(v=>!v.part||v.part==='building');
 const shape=building.length?building:cells;
 const mins=['x','y','z'].map(k=>shape.reduce((v,c)=>Math.min(v,c[k]),Infinity));
 const coordinates=shape.map(c=>[c.x-mins[0],c.y-mins[1],c.z-mins[2]].join(',')).sort();
 const key=createHash('sha256').update(coordinates.join(';')).digest('hex');
 if(!groups.has(key))groups.set(key,[]);
 groups.get(key).push(row);
}
const rows=[];
for(const group of groups.values())for(const row of group){
 const duplicate=group.length>1;
 const status=row.reviewStatus||'';
 const category=duplicate?'동일 형상':status.includes('유형 기반')?'유형 모델':/외곽선|입면 검증 전/.test(status)?'외곽선 모델':row.streetUrl||row.photoUrl?'사진 대조 기록 있음':'개별 검토 대상';
 const priority=['동일 형상','유형 모델'].includes(category)?1:category==='외곽선 모델'?2:category==='사진 대조 기록 있음'?4:3;
 rows.push({priority,id:row.id,name:row.name,category,matches:duplicate?group.filter(r=>r!==row).map(r=>r.id):[]});
}
rows.sort((a,b)=>a.priority-b.priority||b.matches.length-a.matches.length||a.id.localeCompare(b.id));
fs.writeFileSync('scripts/seoul-model-review.json',JSON.stringify(rows,null,2)+'\n');
for(const kind of new Set(rows.map(r=>r.category)))console.log(kind,rows.filter(r=>r.category===kind).length);
console.log(rows.slice(0,10).map(r=>r.name));
