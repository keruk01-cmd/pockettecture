import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {buildingVisualReview} from './building-visual-review.mjs';
import {gzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {VoxelModel} from './seoul-study-models.mjs';
import {faces, glb, render} from './voxel-artifacts.mjs';
import {greedyFaces} from './greedy-voxel-mesh.mjs';
import {seongsuDesigns} from './seongsu-landmark-designs.mjs';

import {publicSites} from './seoul-public-sites.mjs';
import {requestedSites} from './seoul-request-sites.mjs';

const study='apps/web/public/studies/', main=study+'seoul-100/', compare=study+'model-rules/';
const rows=[
 ['PT-547','v01','더블유미션 사옥','WMission',127.04663176,37.54243052,.55,'tower','지붕으로 갈수록 깊어지는 서측 벽돌 주름, 단변의 불규칙한 창과 동측의 열린 정원','https://www.archdaily.com/1017709/w-mission-headquarters-behet-bondzio-lin-architekten','성동구 뚝섬로1길 14'],
 ['PT-543','v01','젠틀몬스터 사옥 · 하우스 노웨어 서울','HausNowhere',127.05904357,37.53809927,1.25,'tower','둥글게 내민 콘크리트 저층, 차양이 낱개로 돌출된 유리 업무층과 엇물린 옥상','https://www.thesystemlab.com/work/haus-nowhere-seoul','성동구 뚝섬로 433'],
 ['PT-544','v01','디올 성수','DiorSeongsu',127.05218182,37.54386439,.65,'shop','정원을 따라 꺾이는 금속 메시 창열과 그 뒤의 낮은 유리 부티크','https://www.dior.com/ko_kr/fashion/news-savoir-faire/folder-news-and-events/korea-seongsu','성동구 연무장5길 7'],
 ['PT-545','v01','크래프톤 성수 신사옥 · 설계안','KraftonSeongsu',127.05290895,37.54001860,2,'tower','K-Project 공개 설계안. 원통 코어 여덟 개와 넓은 구조층 다섯 겹 사이로 테라스와 중앙 아트리움이 열린다.','https://davidchipperfield.com/projects/k-project','성동구 뚝섬로 377 옛 이마트 부지'],
 ['PT-546','v01','JKND 성수 사옥','JKND',127.0617054,37.5432593,1,'tower','중앙 계단 코어와 두꺼운 수평 띠, 지붕 프레임 아래 정원','https://jknd.com/about','성동구 아차산로 159'],
 ['PT-166','v02','국립극장 해오름극장','Haeoreum',126.9999139,37.5528577,1.25,'house','광장에서 바로 들어가는 출입층과 열주 뒤 유리 회랑, 뒤쪽에 솟은 무대 상자','https://www.ntok.go.kr/ntok/cm/cntnts/cntntsView.do?cntntsId=2541&mi=21226','중구 장충단로 59']
];
const load=p=>JSON.parse(fs.readFileSync(p));
const save=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const manifest=load(main+'manifest.json'),locations=load(main+'locations.json'),catalog=load(compare+'catalog.json');
const reviews=load('scripts/seoul-model-review.json'),versions=load('apps/web/src/catalogModelVersions.json');
const evidence=load('scripts/seoul-guide-evidence.json');
const seedFile='packages/contracts/seoul-landmarks.ts',seedText=fs.readFileSync(seedFile,'utf8');
function upsert(list,row){const at=list.findIndex(x=>x.id===row.id);if(at===-1)list.push(row);else list[at]={...list[at],...row};}
function metrics(b){const d=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));return {bytes:b.length,gzip:gzipSync(b,{level:9}).length,triangles:d.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+d.accessors[p.indices].count/3,0),meshes:d.meshes.length};}
function run(...args){execFileSync(process.execPath,args,{stdio:'inherit'});}
let seeds=seedText;
const current = new Map([...rows, ...requestedSites, ...publicSites].map(row => [row[0], row]));
const selected = process.argv.slice(2);
for(const [id,revision,name,en,longitude,latitude,pitch,kind,hint,source,address,design,category] of current.values()){
 if(selected.length && !selected.includes(id))continue;
 const memo='docs/modeling/records/'+id+'_'+revision+'.md',filename=id+'_'+en+'_'+revision;
 run('scripts/record-model.mjs','--check-sources',memo);
 const m=new VoxelModel(id,name,en,pitch,hint);(design??seongsuDesigns[id])(m);
 const model=m.finish(),panels=faces(model),merged=greedyFaces(panels),opts={shareVertices:true,compactFlat:true,shareFlatCorners:true};
 const raw=metrics(glb(m,panels,opts)),binary=glb(m,merged,opts),stats=metrics(binary);
 const visual=buildingVisualReview(evidence.find(r=>r.id===id),filename,createHash('sha256').update(binary).digest('hex'));
 const verdict=visual?.verdict??'check';
 const reviewStatus={meets:'실물·설계 도판 대조 완료',improve:'개선 필요 · 대표 형상 재설계',check:'확인 필요 · 완성 형상 대조 대기'}[verdict];
 const url='models/'+id+'_'+revision+'.glb',recordFile=compare+url;
 fs.writeFileSync(recordFile,binary);
 run('scripts/check-building-cubes.mjs',recordFile);
 const baseline = manifest.find(x => x.id === id);
 const historical = catalog.find(x=>x.id===id)?.versions.filter(v=>v.key!==revision)??[];
 if(!historical.length && baseline?.filename && baseline.filename!==filename){
   const path=baseline.filename+'.glb';
   if(fs.existsSync(main+path))historical.push({key:baseline.filename.split('_').at(-1),url:'../seoul-100/'+path,...metrics(fs.readFileSync(main+path))});
 }
 const prior=historical.at(-1);
 const line=(label,m)=>'| '+[label,m.bytes,m.gzip,m.triangles,m.meshes].join(' | ')+' |';
 const report='\n## 형상·재질·경량화 검수\n\n'+hint+' 표현 단위는 '+pitch+' m 정육면체다. 받침과 외피의 공유 면을 제거하고 같은 평면·색·부품의 면을 병합했다. 창은 불투명 색면과 실제 개구를 조합했고 지도 축척보다 작은 장식과 실내 집기는 생략했다.\n\n| 모형 | 원본 B | gzip B | 삼각형 | 메시 |\n| --- | ---: | ---: | ---: | ---: |\n'+[...(prior?[line('직전판 '+prior.key,prior)]:[]),line('개정 형상 · 병합 전',raw),line('완성',stats)].join('\n')+'\n\n같은 개정 형상의 면 병합으로 gzip '+(100*(1-stats.gzip/raw.gzip)).toFixed(1)+'%를 줄였다.'+(prior?' 이전 시안 대비 전송량은 '+((stats.gzip/prior.gzip-1)*100).toFixed(1)+'% 변했다.':'')+'\n';
 fs.writeFileSync(memo,fs.readFileSync(memo,'utf8').split('\n## 형상·재질·경량화 검수')[0].trimEnd()+'\n'+report);
 run('scripts/record-model.mjs',memo,recordFile);run('scripts/record-model.mjs','--check',memo,recordFile);
 fs.writeFileSync(main+filename+'.glb',binary);
 fs.writeFileSync(main+filename+'.voxels.json',JSON.stringify({id,pitch,units:'meters',cells:model.cells}));
 const frontAngle=id==='PT-547'?-35:35;
 for(const [suffix,azimuth,elevation] of [['',frontAngle,23],['-rear',frontAngle+179,23],['-top',13,76]]){
   const picture=render(merged,{azimuth,elevation});
   fs.writeFileSync(main+filename+suffix+'.png',picture);fs.writeFileSync(compare+'previews/'+id+'_'+revision+suffix+'.png',picture);
 }
 const district=address.split(' ')[0],old=baseline;
 const bounds=['x','y','z'].map(axis=>{let lo=Infinity,hi=-Infinity;for(const c of model.cells){lo=Math.min(lo,c[axis]);hi=Math.max(hi,c[axis]);}return (hi-lo+1)*pitch;});
 upsert(manifest,{id,name,district,english:en,description:hint,filename,revision:Number(revision.slice(1)),brief:hint,massConcept:hint,concept:hint,
   batch:publicSites.some(row=>row[0]===id)?'2026-12-requested':'2026-12-seongsu',buildingId:old?.buildingId===id?undefined:(old?.buildingId??(old?undefined:'BLD-'+String(Number(id.slice(3))-38).padStart(4,'0'))),reviewStatus,referenceStatus:'제작 메모에 시점별 관찰 기록',sources:[source],voxels:model.cells.length,triangles:stats.triangles,voxelMeters:pitch,dimensions:bounds,palette:[...new Set(model.cells.map(c=>c.color))],views:[filename+'-rear.png',filename+'-top.png'],viewLabels:['반대편 보기','배치 보기']});
 upsert(locations,{id,name,filename,district,latitude,longitude,matchedName:name,source,coordinateNote:address});
 const previous=historical;
 upsert(catalog,{id,name,category:'building',type:category??(kind==='shop'?'상업':kind==='tower'?'업무':'공연'),note:hint,reference:source,versions:previous.concat({key:revision,url,...stats})});
 versions[id]=revision;
 upsert(reviews,{id,name,filename,priority:1,category:'개별 검토 대상',matches:[],stage:'실물 대조 개별 제작',verdict,reason:visual?.reason??reviewStatus});
 const seed={id,name,en,area:district,kind,color:kind==='shop'?'#b9c9ca':'#acb4b0',description:hint,hint:'서울 건축 수집품',x:0,z:0,longitude,latitude,modelUrl:'/studies/seoul-100/'+filename+'.glb'};
 const formatted=JSON.stringify(seed,null,2).split('\n').map(x=>'  '+x).join('\n');
 const re=new RegExp('  \\{\\r?\\n    "id": "'+id+'",[\\s\\S]*?\\r?\\n  \\}');
 if(re.test(seeds))seeds=seeds.replace(re,formatted);else seeds=seeds.replace(/\r?\n\] as const;/,',\n'+formatted+'\n] as const;');
}
for(const site of locations){if(['PT-197','PT-203','PT-208'].includes(site.id))site.siteModelId='PT-021';}
save(main+'manifest.json',manifest);save(main+'locations.json',locations);save(compare+'catalog.json',catalog);
save('scripts/seoul-model-review.json',reviews);save('apps/web/src/catalogModelVersions.json',versions);fs.writeFileSync(seedFile,seeds);
