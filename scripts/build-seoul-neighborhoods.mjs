import fs from 'node:fs';
const source='https://raw.githubusercontent.com/vuski/admdongkor/master/ver20260701/HangJeongDong_ver20260701.geojson';
const response=await fetch(source);if(!response.ok)throw Error(String(response.status));const data=await response.json();
const features=data.features.filter(f=>f.properties.adm_nm.startsWith('서울특별시 ')).map(f=>({name:f.properties.adm_nm.replace('서울특별시 ',''),geometry:f.geometry}));
if(features.length<400)throw Error('Incomplete Seoul boundaries');
fs.mkdirSync('apps/web/public/geography',{recursive:true});fs.writeFileSync('apps/web/public/geography/seoul-neighborhoods.json',JSON.stringify({date:'2026-07-01',source,attribution:'통계청 SGIS · vuski/admdongkor (공공누리 제1유형)',features}));console.log(features.length+' Seoul neighborhoods');
