import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';

const root = 'apps/web/public/studies/model-rules/';
const plan = fs.readFileSync('docs/modeling/revision-plan.md', 'utf8');
const audit = fs.readFileSync('docs/modeling/review-2026-12-12.md','utf8');
const verdicts = new Map([...audit.matchAll(/^\| (PT-\d+) \| ([^|]+) \| ([^|]+) \| [^|]+ \| ([^|]+) \| ([^|]+) \|/gm)].map(([,id,,status,counts,detail])=>[id,{status,counts,detail}]));
assert.equal(verdicts.size,50);
const catalog = JSON.parse(fs.readFileSync(root+'catalog.json'));
const selected = [...plan.matchAll(/^\| (\d+) \| (PT-\d+) [^|]+\| (v\d+) \|/gm)];
assert.equal(new Set(selected.map(row=>row[2])).size, 50);
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const hash = data => createHash('sha256').update(data).digest('hex');
const format = number => number.toLocaleString('ko-KR');
const cards = [], registry = {}, groups = [[],[],[]];
for (const [, ordinal, id] of selected) {
  const row = catalog.find(item=>item.id===id);
  row.versions.sort((a,b)=>Number(a.key.slice(1))-Number(b.key.slice(1)));
  const verdict = verdicts.get(id);
  const [previous,current] = row.versions.slice(-2);
  const revision = current.key;
  assert.ok(previous && current, id);
  const memo = fs.readFileSync('docs/modeling/records/'+id+'_'+revision+'.md','utf8').replace(/\r\n/g,'\n');
  const record = JSON.parse(fs.readFileSync('docs/modeling/records/'+id+'_'+revision+'.model.json'));
  assert.equal(hash(memo), record.memoSha256, id+' memo');
  const guides = [record.guideDocument,'docs/modeling/archive/'+record.guide+'.md'];
  assert.ok(guides.some(file=>fs.existsSync(file) && hash(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'))===record.guideSha256), id+' guide');
  const asset = record.artifacts.find(item=>item.file===root+current.url);
  assert.ok(asset,id+' GLB record');
  assert.equal(hash(fs.readFileSync(asset.file)), asset.sha256, id+' GLB');
  const evidence = memo.split('## 실물 자료')[1].split('\n## ')[0].split('\n').filter(line=>line.startsWith('|')&&line.includes('https://'));
  assert.ok(evidence.length>=10, id);
  const phase = ordinal<=7 ? 1 : ordinal<=25 ? 2 : 3;
  row.phase = phase;
  row.reference='./seoul-50.html#'+id;
  registry[id]=revision;
  const name = escape(row.name);
  groups[phase-1].push('<li><a href="#'+id+'">'+name+'</a></li>');
  const sources = evidence.map(line=>{
    const [kind,url,plate,view,seen]=line.split('|').slice(1,-1).map(s=>s.trim());
    assert.equal(new URL(url).protocol,'https:');
    return '<li><a href="'+escape(url)+'">'+escape(view)+'</a> · '+escape(kind)+'<br>'+escape(seen)+' <small>'+escape(plate)+'</small></li>';
  });
  const diff = current.gzip-previous.gzip;
  cards.push('<article id="'+id+'"><h2>'+name+'</h2><p>'+phase+'차 · '+id+' · '+previous.key+' → '+revision+'</p><p>'+escape(verdict.status)+' · '+escape(verdict.detail)+'</p><p>분리 덩어리 '+escape(verdict.counts)+'</p><p>gzip '+format(previous.gzip)+' → '+format(current.gzip)+' B ('+(diff>0?'+':'')+format(diff)+' B)</p><p><a href="./compare.html#'+id+'">두 모델 회전 비교</a></p><details><summary>실물 자료 '+sources.length+'건과 관찰 기록</summary><ol>'+sources.join('')+'</ol></details></article>');
}
fs.writeFileSync(root+'catalog.json',JSON.stringify(catalog,null,2)+'\n');
fs.writeFileSync(root+'seoul-50.html',`<!doctype html>
<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>서울 건축물 50곳 · 모델과 실물 자료</title>
<style>body{max-width:68rem;margin:auto;padding:1.2rem;background:#fafaf6;color:#172c25;font:1rem/1.6 system-ui,sans-serif;word-break:keep-all}h1,h2{line-height:1.25}h2{margin:0 0 .5rem}a{color:#185c45}nav ul{columns:3;padding-left:1.2rem}nav li{break-inside:avoid}article{border-top:1px solid #bdcbc1;padding:1rem 0;scroll-margin-top:.75rem}article p{margin:.3rem 0}summary{cursor:pointer}small{color:#53665b;overflow-wrap:anywhere}li{margin:.2rem 0}article:target{background:#ecf2eb}@media(max-width:650px){nav ul{columns:2}}</style>
<main><h1>서울 건축물 50곳</h1><p>12월 12일 실물 대조에서 36곳을 새로 제작했고 14곳은 기존판을 유지했습니다. 건물을 선택해 직전 버전과 개정본을 돌려 보고, 실물 자료의 관찰 지점과 전송량을 확인하세요.</p>
<nav>${groups.map((group,i)=>'<h2>'+(i+1)+'차 · '+group.length+'곳</h2><ul>'+group.join('')+'</ul>').join('')}</nav>
${cards.join('\n')}</main></html>\n`);
fs.writeFileSync('apps/web/src/buildingRevisions.json',JSON.stringify(registry,null,2)+'\n');
const versions=Object.fromEntries(catalog.map(row=>{
  const latest=[...row.versions].sort((a,b)=>Number(a.key.slice(1))-Number(b.key.slice(1))).at(-1);
  assert.equal(latest.url,'models/'+row.id+'_'+latest.key+'.glb');
  return [row.id,latest.key];
}));
fs.writeFileSync('apps/web/src/catalogModelVersions.json',JSON.stringify(versions,null,2)+'\n');
