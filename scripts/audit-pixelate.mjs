import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {inSeoul} from '../packages/contracts/seoul.ts';
const base='apps/web/public/studies/seoul-100/',read=file=>JSON.parse(readFileSync(file,'utf8'));
const rows=read(base+'manifest.json'),locations=read(base+'locations.json');
const names=['강남구','강동구','강북구','강서구','관악구','광진구','구로구','금천구','노원구','도봉구','동대문구','동작구','마포구','서대문구','서초구','성동구','성북구','송파구','양천구','영등포구','용산구','은평구','종로구','중구','중랑구'];
const duplicates=list=>[...new Set(list.filter((x,i)=>list.indexOf(x)!==i))];
const report={version:1,guide:'PIXELATE v0.4',total:rows.length,catalogCount:rows.filter(r=>r.catalogNumber).length,locations:locations.length,
 missingFiles:rows.flatMap(r=>[r.filename+'.glb',r.filename+'.png',r.filename+'.voxels.json',...(r.views||[])].filter(f=>!existsSync(base+f))),
 missingLocations:rows.filter(r=>!locations.some(l=>l.id===r.id)).map(r=>r.id),
 invalidCoordinates:locations.filter(l=>!Number.isFinite(l.longitude)||!Number.isFinite(l.latitude)||!inSeoul(l)).map(l=>l.id),
 duplicateIds:duplicates(rows.map(r=>r.id)),duplicateLocationIds:duplicates(locations.map(l=>l.id)),duplicateCatalogNumbers:duplicates(rows.filter(r=>r.catalogNumber).map(r=>r.catalogNumber)),
 orphanLocations:locations.filter(l=>!rows.some(r=>r.id===l.id)).map(l=>l.id),
 districts:names.map(name=>({name,count:locations.filter(l=>l.district===name).length})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'ko')),
 unknownDistricts:locations.filter(l=>!names.includes(l.district)).map(l=>l.id),
 publicAccessVerified:0,publicAccessStatus:'전용 공개 접근점 필드와 현장 검증 기록이 없어 검증 완료로 계산하지 않음',
 coordinateNotes:locations.filter(l=>l.coordinateNote).map(l=>({id:l.id,note:l.coordinateNote})),
 note:'자치구는 위치 파일의 등록값이며 공간 조인 검증 전입니다. 수량이 적은 구는 추가 조사 후보일 뿐 생활권 음영지로 확정하지 않습니다. 좌표 범위 검사 통과는 정밀 위치·보행 접근성 검증을 뜻하지 않습니다.',
 limits:['현재 지도 랜드마크는 최대 변 65m로 정규화하여 실제 건물 간 상대 축척과 다름','200개 요청 목록과 239개 전체 컬렉션을 구분','공원·교량·성곽 전수 목록과 권리 검증 미완료','8개 팔레트는 수동 색상 실험이며 날씨 조합 및 연속 전환 미완료']};
writeFileSync('apps/web/public/studies/pixelate-audit.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({total:report.total,catalog:report.catalogCount,locations:report.locations,missingFiles:report.missingFiles.length,missingLocations:report.missingLocations,invalidCoordinates:report.invalidCoordinates,duplicateIds:report.duplicateIds,underTen:report.districts.filter(d=>d.count<10)},null,2));
