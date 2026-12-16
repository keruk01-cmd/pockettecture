import {buildingPreviewUrl} from './buildingRevisionUrl';
﻿import {useEffect,useState} from 'react';
import {runtimeModelUrl} from './mobileModels';
import {BuildingMapLinks} from './BuildingMapLinks';
import {guideLabels,modelReview,type Verdict} from './modelReview';
import './buildingCatalog.css';

type Building={id:string;buildingId?:string;attribution?:string;sources?:string[];photoUrl?:string;streetUrl?:string;name:string;district?:string;filename:string;views?:string[]};
const base='/studies/seoul-100/',views=['앞쪽','뒤쪽','위쪽'];
const criteria=Object.entries(guideLabels) as [Verdict,string][];
export default function BuildingCatalog(){
 const [rows,setRows]=useState<Building[]>([]),[query,setQuery]=useState(''),[district,setDistrict]=useState(''),[view,setView]=useState(0);
 const [verdict,setVerdict]=useState(new URLSearchParams(location.search).get('review')||''),[stage,setStage]=useState(''),[status,setStatus]=useState('건물 목록을 불러오는 중…');
 useEffect(()=>{
  document.title='전체 건물 · POCKETTECTURE 개발';const abort=new AbortController();
  fetch(base+'manifest.json',{signal:abort.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{setRows(data);setStatus('');}).catch(e=>{if(e.name!=='AbortError')setStatus('목록을 불러오지 못했습니다. 새로고침해 주세요.');});
  return()=>abort.abort();
 },[]);
 const models=rows.map(row=>({row,review:modelReview(row.id,row.filename)}));
 const shown=models.filter(({row,review})=>(!district||row.district===district)&&(!verdict||review.verdict===verdict)&&(!stage||review.stage===stage)&&[row.name,row.id,row.buildingId,row.district].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 return <main className="building-catalog">
  <header><a href="/">← 지구본</a><a href="/dev/pixelate">PIXELATE 비교실 ↗</a><a href="/?study=seoul-100">3D 뷰어 ↗</a></header>
  <section className="catalog-intro"><h1>서울 건축 모형</h1><p>PIXELATE v0.4의 실루엣·비례, 주요 매스와 빈 공간, 입면 리듬을 기준으로 검토합니다.</p>
   <div className="review-filters" aria-label="모델 검토 결과">{[['','전체',rows.length],...criteria.map(([key,label])=>[key,label,models.filter(m=>m.review.verdict===key).length])].map(([key,label,count])=><button key={key} aria-pressed={verdict===key} onClick={()=>setVerdict(String(key))}>{label} <b>{count}</b></button>)}</div>
   <small>개선 필요에는 확인된 형상 문제가, 대조 필요에는 현재 버전의 외관 확인이 남은 모형이 모입니다.</small>
  </section>
  <section className="catalog-tools" aria-label="건물 필터">
   <label>검색<input type="search" placeholder="건물 이름 / PT·BLD 번호" value={query} onChange={e=>setQuery(e.target.value)}/></label>
   <label>지역<select value={district} onChange={e=>setDistrict(e.target.value)}><option value="">전체 지역</option>{[...new Set(rows.map(r=>r.district).filter(Boolean))].sort().map(d=><option key={d}>{d}</option>)}</select></label>
   <label>제작 단계<select value={stage} onChange={e=>setStage(e.target.value)}><option value="">전체 단계</option>{[...new Set(models.map(m=>m.review.stage))].sort().map(s=><option key={s}>{s}</option>)}</select></label>
   <div className="catalog-views" aria-label="보는 방향">{views.map((label,i)=><button key={label} aria-pressed={view===i} onClick={()=>setView(i)}>{label}</button>)}</div><output aria-live="polite">{shown.length} / {rows.length}개</output>
  </section>
  {status?<p role="status">{status}</p>:!shown.length?<p>검색 결과가 없습니다. 검색어나 필터를 바꿔 주세요.</p>:null}
  <section className="catalog-grid" aria-label="전체 건물 목록">{shown.map(({row:r,review})=>{
   const image=view===0?r.filename+'.png':r.views?.[view-1],url='/?study=seoul-100&model='+encodeURIComponent(r.id);
   return <article key={r.id}><a className="catalog-image" href={url}>{image?<img loading="lazy" src={buildingPreviewUrl(base+image)} alt={r.name+' '+views[view]}/>:<span>이 방향의 이미지가 없습니다</span>}</a>
    <div className="catalog-card-body"><small>{[r.id,r.buildingId,r.district].filter(Boolean).join(' · ')}</small><h2>{r.name}</h2>
     <strong className={'model-verdict '+review.verdict}>{guideLabels[review.verdict]}</strong> <small>{review.stage}</small><p>{review.reason}</p>
     {r.attribution&&<small><a href="https://www.openstreetmap.org/copyright">{r.attribution}</a></small>}
     {(r.sources?.length||r.photoUrl||r.streetUrl)?<div className="catalog-sources">{r.sources?.[0]&&<a href={r.sources[0]} target="_blank" rel="noreferrer">참고 자료 ↗</a>}{r.photoUrl&&<a href={r.photoUrl} target="_blank" rel="noreferrer">외관 사진 ↗</a>}{r.streetUrl&&<a href={r.streetUrl} target="_blank" rel="noreferrer">로드뷰 ↗</a>}</div>:null}
     <BuildingMapLinks id={r.id} name={r.name} district={r.district}/>
     <nav aria-label={r.name+' 파일'}><a href={url}>3D 보기 ↗</a><a href={runtimeModelUrl(base+r.filename+'.glb')} download>GLB ↓</a><a href={base+r.filename+'.voxels.json'} download>복셀 원본 ↓</a></nav>
    </div></article>;
  })}</section>
  <details className="catalog-help"><summary>GLB와 라이노 파일의 차이</summary><p>GLB에는 웹에서 표시하는 메시와 재질이 들어 있습니다. 라이노의 3DM은 설계에 사용하는 NURBS 곡면과 작업 정보를 보존합니다. 블록을 편집할 때는 복셀 원본을 이용하세요.</p></details>
 </main>;
}
