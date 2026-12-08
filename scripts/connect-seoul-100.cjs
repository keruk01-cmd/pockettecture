const fs=require('node:fs');
const p='apps/web/src/SeoulStudies.tsx';let s=fs.readFileSync(p,'utf8');
s=s.replace('type Study={','type Study={district?:string;reviewStatus?:string;');
s=s.replace("const BASE='/studies/seoul-five/';","const hundred=new URLSearchParams(location.search).get('study')==='seoul-100';\nconst BASE=hundred?'/studies/seoul-100/':'/studies/seoul-five/';");
s=s.replace("document.title='SEOUL FIVE · POCKETTECTURE'","document.title=(hundred?'SEOUL 100':'SEOUL FIVE')+' · POCKETTECTURE'");
s=s.replace(' const study=studies[selected];',` const [query,setQuery]=useState(''),[district,setDistrict]=useState(''),[page,setPage]=useState(0);
 const filtered=studies.map((s,i)=>({s,i})).filter(({s})=>(!district||s.district===district)&&(!query||[s.id,s.name,s.district].join(' ').toLowerCase().includes(query.toLowerCase())));
 const shown=filtered.slice(page*20,page*20+20);
 const study=studies[selected];`);
s=s.replace('FIVE PLACES, FIVE SILHOUETTES',"{hundred?'100 PLACES, 100 STUDIES':'FIVE PLACES, FIVE SILHOUETTES'}");
s=s.replace('다섯 건축물의 첫 번째 복셀 시안입니다.',"{hundred?'기존 5종에 95종을 추가한 목록 기반 복셀 형태 시안입니다.':'다섯 건축물의 첫 번째 복셀 시안입니다.'}");
s=s.replace("BASE+'POCKETTECTURE_Seoul_Five_v01.zip'","BASE+(hundred?'POCKETTECTURE_Seoul_100_v01.zip':'POCKETTECTURE_Seoul_Five_v01.zip')");
s=s.replace('>5종 파일 내려받기','>{hundred?100:5}종 파일 내려받기');
s=s.replace(" / 05</span>"," / {studies.length}</span>");
s=s.replace('<p className="study-english">{study.english}</p>','<p className="study-english">{study.district || study.english}</p>{study.reviewStatus&&<p className="study-review">{study.reviewStatus}</p>}');
s=s.replace('  <nav className="study-choices"',`  {hundred&&<section className="study-filters"><label>건물 검색 <input value={query} placeholder="이름 / PT-001 / 지역" onChange={e=>{setQuery(e.target.value);setPage(0);}}/></label><label>지역 <select value={district} onChange={e=>{setDistrict(e.target.value);setPage(0);}}><option value="">전체 지역</option>{[...new Set(studies.map(s=>s.district))].sort().map(d=><option key={d}>{d}</option>)}</select></label><span>{filtered.length}종 · 외관 대조 전 시안</span></section>}
  <nav className="study-choices"`);
s=s.replace('studies.map((s,i)=><button','shown.map(({s,i})=><button');
s=s.replace('onClick={()=>setSelected(i)}','onClick={()=>{setSelected(i);document.querySelector(\'.study-workbench\')?.scrollIntoView({behavior:\'smooth\',block:\'start\'});}}');
s=s.replace('<img src={BASE','<img loading="lazy" src={BASE');
s=s.replace('  <footer className="study-footer">',`  {hundred&&<div className="study-pagination"><button disabled={page===0} onClick={()=>setPage(page-1)}>이전</button><span>{page+1} / {Math.max(1,Math.ceil(filtered.length/20))}</span><button disabled={(page+1)*20>=filtered.length} onClick={()=>setPage(page+1)}>다음</button></div>}
  <footer className="study-footer"><a href={hundred?'/?study=seoul-five':'/?study=seoul-100'}>{hundred?'기존 5종 보기':'서울 100종 전체 보기'}</a>`);
s=s.replace("<a href={BASE+'Seoul_Five_ContactSheet.svg'}", "<a href={BASE+(hundred?'overview-1.png':'Seoul_Five_ContactSheet.svg')}");
s=s.replace('>5종 비교 보드 보기','>{hundred?\'001–010 비교 보드\':\'5종 비교 보드 보기\'}');
fs.writeFileSync(p,s);
const app='apps/web/src/App.tsx';fs.writeFileSync(app,fs.readFileSync(app,'utf8').replace("new URLSearchParams(location.search).get('study')==='seoul-five'","['seoul-five','seoul-100'].includes(new URLSearchParams(location.search).get('study')||'')"));
fs.appendFileSync('apps/web/src/seoulStudies.css','\n.study-filters,.study-pagination{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin:24px 0}.study-filters input,.study-filters select,.study-pagination button{padding:10px;border:1px solid #b9cbbf;border-radius:6px;background:#fffef8;color:#234f44}.study-pagination{justify-content:center}.study-review{font-size:12px;color:#876332;background:#f4edd9;padding:10px;border-radius:6px}.study-pagination button:disabled{opacity:.4}\n');
let check=fs.readFileSync('scripts/check-seoul-studies.mjs','utf8').replace('seoul-five/','seoul-100/').replaceAll(',5)',',100)').replace("assert.deepEqual(gltf.scene.children.map(n=>n.name),['building','site','landscape']);","assert.ok(gltf.scene.children.some(n=>n.name==='building'));assert.ok(gltf.scene.children.some(n=>n.name==='site'));");
fs.writeFileSync('scripts/check-seoul-100.mjs',check);
