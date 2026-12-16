import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {buildingVisualReview} from './building-visual-review.mjs';
const root='apps/web/public/studies/seoul-100/';
const models=JSON.parse(fs.readFileSync(root+'manifest.json'));
const evidence=new Map(JSON.parse(fs.readFileSync('scripts/seoul-guide-evidence.json','utf8')).map(r=>[r.id,r]));
function guideAssessment(row,category,matches){
 const status=row.reviewStatus||'',record=evidence.get(row.id);
 const stage=row.filename.includes('_Civic_')?'v0.4 재모델링':row.photoUrl||row.streetUrl?'사진·로드뷰 대조':category==='외곽선 모델'?'공간자료 외곽선':row.batch?'확장 매스 시안':row.revision>1?'자료 기반 개별 수정':row.buildingId&&Number(row.id.slice(3))>=244?'504 도감 제작':'초기 복셀 시안';
 if(matches.length)return {stage,verdict:'improve',reason:'다른 건물과 같은 형상 · '+matches.join(', ')};
 if(category==='유형 모델')return {stage,verdict:'improve',reason:'공통 건물 유형을 사용해 고유 매스와 입면을 다시 구성해야 합니다.'};
 if(category==='외곽선 모델')return {stage,verdict:'improve',reason:'평면 외곽선 중심 모델로 입면과 지붕을 보완해야 합니다.'};
 if(record?.filename===row.filename){
  const review=buildingVisualReview(record,row.filename,createHash('sha256').update(fs.readFileSync(root+row.filename+'.glb')).digest('hex'));
  if(review)return {stage,...review};
 }
 return {stage,verdict:'check',reason:status.includes('1차 매스')?'1차 매스의 배치와 입면을 참고 자료와 대조해야 합니다.':row.sources?.length?'참고 자료는 있으나 이 버전의 실루엣·배치·입면 대조가 남아 있습니다.':'현재 버전의 실루엣·배치·입면에 대한 대조 기록이 필요합니다.'};
}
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
 const matches=duplicate?group.filter(r=>r!==row).map(r=>r.id):[];
 rows.push({priority,id:row.id,name:row.name,filename:row.filename,category,matches,...guideAssessment(row,category,matches)});
}
rows.sort((a,b)=>a.priority-b.priority||b.matches.length-a.matches.length||a.id.localeCompare(b.id));
fs.writeFileSync('scripts/seoul-model-review.json',JSON.stringify(rows,null,2)+'\n');
for(const kind of new Set(rows.map(r=>r.category)))console.log(kind,rows.filter(r=>r.category===kind).length);
console.log(rows.slice(0,10).map(r=>r.name));
