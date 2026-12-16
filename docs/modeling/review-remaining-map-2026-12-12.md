# 지도 추가 점검 190곳 · 2026-12-12

[이번에 실물 도판과 대조한 50곳](review-2026-12-12.md) 외에, 지도 위치 목록에 연결된 건물 182곳과 교량 8곳을 확인했다. 건물은 수집 화면용 최종 파일에서 면 연결을 검사했다. 아래 표는 가장 큰 분리 덩어리의 격자 수 순서다. 격자 크기는 모델마다 다르므로 열의 값은 실측 부피로 비교할 수 없다.

지도 240곳의 실제 파일 경로와 결과는 저장소 루트에서 `node scripts/inspect-seoul-supports.mjs --map`으로 다시 확인할 수 있다.

경복궁 경회루, DDP, 이화여대 ECC, 롯데월드타워는 비교 화면에 보관된 개정판과 지도가 서로 다른 파일을 읽고 있었다. 지도와 수집 화면을 기존 개정판에 연결하고 네 파일의 제작 기록 해시와 면 연결을 확인했다. DDP와 롯데월드타워는 이 교체로 분리 성분이 사라졌다.

아래 표는 1차 검사 당시 파일의 결과다. 국립극장 해오름극장은 이후 v02에서 단일 연결 성분으로 재설계해 지도·도감에 반영했다. [개정 도판 및 결과](records/PT-166_v02.md)

## 렌더에서 구별이 약한 사례

- 세종문화회관과 유니버설아트센터의 전면이 같은 기둥 간격과 낮은 직육면체 지붕으로 읽힌다. 각각의 입구 폭과 전면 깊이를 원본에서 다시 잡아야 한다. 두 모델 모두 큰 분리 덩어리가 있다.
- 배재학당역사박물관과 이화박물관은 정면 박공과 뒤쪽의 긴 지붕 형상이 거의 같다. 대학 건물이라는 분류만으로 이 실루엣을 유지할 근거가 부족하다.
- 국회도서관과 명동예술극장은 네 면의 창과 단일 지붕이 비슷하게 반복된다. 전면 열주 뒤의 벽과 거리에서 보이는 출입면을 개별 대조할 대상이다.
- 길상사 극락전과 국립4·19민주묘지 유영봉안소는 지붕골과 전면 계단의 표현이 거의 같고 둘 다 분리 덩어리가 있다. 한옥별 지붕 단면과 월대·툇간 접속을 다시 봐야 한다.

| 대상 | 분리 덩어리 수 | 최대 덩어리 격자 수 | 검사한 수집 파일 |
| --- | ---: | ---: | --- |
| PT-166 국립극장 해오름극장 | 8 | 83613 | [GLB](../../apps/web/public/studies/seoul-100/PT-166_SeoulAsset166_v01.glb) |
| PT-129 국립현대미술관 덕수궁관·석조전 서관 | 3 | 52089 | [GLB](../../apps/web/public/studies/seoul-100/PT-129_SeoulAsset129_v01.glb) |
| PT-163 서울시립 미술아카이브 모음동 | 6 | 40510 | [GLB](../../apps/web/public/studies/seoul-100/PT-163_SeoulAsset163_v01.glb) |
| PT-199 서울에너지드림센터 | 3 | 35568 | [GLB](../../apps/web/public/studies/seoul-100/PT-199_SeoulAsset199_v01.glb) |
| PT-086 국립국악원 예악당 | 1 | 34074 | [GLB](../../apps/web/public/studies/seoul-100/PT-086_SeoulAsset086_v01.glb) |
| PT-004 세종문화회관 | 1 | 27934 | [GLB](../../apps/web/public/studies/seoul-100/PT-004_SeoulAsset004_v01.glb) |
| PT-026 유니버설아트센터 | 2 | 22344 | [GLB](../../apps/web/public/studies/seoul-100/PT-026_SeoulAsset026_v01.glb) |
| PT-088 매헌윤봉길의사기념관 | 1 | 22204 | [GLB](../../apps/web/public/studies/seoul-100/PT-088_SeoulAsset088_v01.glb) |
| PT-012 백범김구기념관 | 1 | 19355 | [GLB](../../apps/web/public/studies/seoul-100/PT-012_Civic_v02.glb) |
| PT-040 길상사 극락전 | 1 | 12462 | [GLB](../../apps/web/public/studies/seoul-100/PT-040_SeoulAsset040_v01.glb) |
| PT-042 국립4·19민주묘지 유영봉안소 | 1 | 11850 | [GLB](../../apps/web/public/studies/seoul-100/PT-042_SeoulAsset042_v01.glb) |
| PT-077 국립서울현충원 현충문 | 1 | 11309 | [GLB](../../apps/web/public/studies/seoul-100/PT-077_SeoulAsset077_v01.glb) |
| PT-209 북촌 백인제가옥 | 1 | 7489 | [GLB](../../apps/web/public/studies/seoul-100/PT-209_SeoulAsset209_v01.glb) |
| PT-059 목동아이스링크 | 10 | 3484 | [GLB](../../apps/web/public/studies/seoul-100/PT-059_SeoulAsset059_v01.glb) |
| PT-126 서울중앙우체국 포스트타워 | 2 | 1728 | [GLB](../../apps/web/public/studies/seoul-100/PT-126_SeoulAsset126_v01.glb) |
| PT-092 서울무역전시장(SETEC) | 12 | 1386 | [GLB](../../apps/web/public/studies/seoul-100/PT-092_SeoulAsset092_v01.glb) |
| PT-190 코엑스 별마당도서관 | 1 | 1250 | [GLB](../../apps/web/public/studies/seoul-100/PT-190_SeoulAsset190_v01.glb) |
| PT-220 이화여자대학교 본관·파이퍼홀 | 1 | 770 | [GLB](../../apps/web/public/studies/seoul-100/PT-220_SeoulAsset220_v01.glb) |
| PT-183 통인시장 | 1 | 581 | [GLB](../../apps/web/public/studies/seoul-100/PT-183_SeoulAsset183_v01.glb) |
| PT-218 연세대학교 언더우드관 | 2 | 521 | [GLB](../../apps/web/public/studies/seoul-100/PT-218_SeoulAsset218_v01.glb) |
| PT-148 양재동성당 | 2 | 398 | [GLB](../../apps/web/public/studies/seoul-100/PT-148_SeoulAsset148_v01.glb) |
| PT-036 파크원·더현대 서울 | 13 | 238 | [GLB](../../apps/web/public/studies/seoul-100/PT-036_SeoulAsset036_v01.glb) |
| PT-191 롯데월드 어드벤처 실내 공간 | 109 | 217 | [GLB](../../apps/web/public/studies/seoul-100/PT-191_SeoulAsset191_v01.glb) |
| PT-235 선유교 | 2 | 206 | [GLB](../../apps/web/public/studies/seoul-100/PT-235_SeoulAsset235_v01.glb) |
| PT-158 성수연방 | 1 | 167 | [GLB](../../apps/web/public/studies/seoul-100/PT-158_SeoulAsset158_v01.glb) |
| PT-044 북서울꿈의숲 전망대 | 1 | 150 | [GLB](../../apps/web/public/studies/seoul-100/PT-044_SeoulAsset044_v01.glb) |
| PT-111 여의도 IFC 서울 | 6 | 125 | [GLB](../../apps/web/public/studies/seoul-100/PT-111_SeoulAsset111_v01.glb) |
| PT-165 예술의전당 음악당 | 3 | 110 | [GLB](../../apps/web/public/studies/seoul-100/PT-165_SeoulAsset165_v01.glb) |
| PT-164 국회도서관 본관 | 9 | 102 | [GLB](../../apps/web/public/studies/seoul-100/PT-164_SeoulAsset164_v01.glb) |
| PT-168 국립정동극장 세실 | 19 | 102 | [GLB](../../apps/web/public/studies/seoul-100/PT-168_SeoulAsset168_v01.glb) |
| PT-100 63빌딩·퐁피두센터 한화 | 8 | 100 | [GLB](../../apps/web/public/studies/seoul-100/PT-100_SeoulAsset100_v01.glb) |
| PT-127 서울특별시의회 본관·옛 부민관 | 3 | 94 | [GLB](../../apps/web/public/studies/seoul-100/PT-127_SeoulAsset127_v01.glb) |
| PT-128 서울시립미술관 서소문본관·옛 대법원 청사 전면 | 4 | 94 | [GLB](../../apps/web/public/studies/seoul-100/PT-128_SeoulAsset128_v01.glb) |
| PT-162 서울역사박물관 | 2 | 86 | [GLB](../../apps/web/public/studies/seoul-100/PT-162_SeoulAsset162_v01.glb) |
| PT-097 서울 암사동 유적 복원 움집 | 10 | 85 | [GLB](../../apps/web/public/studies/seoul-100/PT-097_SeoulAsset097_v01.glb) |
| PT-208 문화비축기지 T4 복합문화공간 | 3 | 85 | [GLB](../../apps/web/public/studies/seoul-100/PT-208_SeoulAsset208_v01.glb) |
| PT-206 서울책보고 옛 창고동 | 2 | 81 | [GLB](../../apps/web/public/studies/seoul-100/PT-206_SeoulAsset206_v01.glb) |
| PT-160 국립민속박물관 경복궁 본관 | 5 | 74 | [GLB](../../apps/web/public/studies/seoul-100/PT-160_SeoulAsset160_v01.glb) |
| PT-193 서울신라호텔 영빈관 | 1 | 74 | [GLB](../../apps/web/public/studies/seoul-100/PT-193_SeoulAsset193_v01.glb) |
| PT-136 구세군 중앙회관 | 2 | 70 | [GLB](../../apps/web/public/studies/seoul-100/PT-136_SeoulAsset136_v01.glb) |
| PT-170 노들섬 라이브하우스 일대 | 7 | 66 | [GLB](../../apps/web/public/studies/seoul-100/PT-170_SeoulAsset170_v01.glb) |
| PT-076 여의도 샛강다리 | 59 | 62 | [GLB](../../apps/web/public/studies/seoul-100/PT-076_SeoulAsset076_v01.glb) |
| PT-144 아르코예술극장 | 1 | 61 | [GLB](../../apps/web/public/studies/seoul-100/PT-144_SeoulAsset144_v01.glb) |
| PT-201 서울화력발전소·당인리발전소 | 5 | 60 | [GLB](../../apps/web/public/studies/seoul-100/PT-201_SeoulAsset201_v01.glb) |
| PT-027 광진정보도서관 | 5 | 52 | [GLB](../../apps/web/public/studies/seoul-100/PT-027_SeoulAsset027_v01.glb) |
| PT-096 송파책박물관 | 4 | 52 | [GLB](../../apps/web/public/studies/seoul-100/PT-096_SeoulAsset096_v01.glb) |
| PT-219 고려대학교 본관 | 2 | 50 | [GLB](../../apps/web/public/studies/seoul-100/PT-219_SeoulAsset219_v01.glb) |
| PT-221 경희대학교 평화의전당 | 2 | 49 | [GLB](../../apps/web/public/studies/seoul-100/PT-221_SeoulAsset221_v01.glb) |
| PT-029 서울한방진흥센터 | 2 | 48 | [GLB](../../apps/web/public/studies/seoul-100/PT-029_SeoulAsset029_v01.glb) |
| PT-033 중랑망우공간 | 1 | 46 | [GLB](../../apps/web/public/studies/seoul-100/PT-033_SeoulAsset033_v01.glb) |
| PT-063 허준박물관 | 3 | 46 | [GLB](../../apps/web/public/studies/seoul-100/PT-063_SeoulAsset063_v01.glb) |
| PT-041 근현대사기념관 | 1 | 44 | [GLB](../../apps/web/public/studies/seoul-100/PT-041_SeoulAsset041_v01.glb) |
| PT-023 마포중앙도서관 | 1 | 42 | [GLB](../../apps/web/public/studies/seoul-100/PT-023_SeoulAsset023_v01.glb) |
| PT-207 삼청각 일화당 | 4 | 42 | [GLB](../../apps/web/public/studies/seoul-100/PT-207_SeoulAsset207_v01.glb) |
| PT-058 양천중앙도서관 | 3 | 39 | [GLB](../../apps/web/public/studies/seoul-100/PT-058_SeoulAsset058_v01.glb) |
| PT-069 서울시립 서서울미술관 | 1 | 38 | [GLB](../../apps/web/public/studies/seoul-100/PT-069_SeoulAsset069_v01.glb) |
| PT-125 한국은행 화폐박물관 본관 | 6 | 38 | [GLB](../../apps/web/public/studies/seoul-100/PT-125_SeoulAsset125_v01.glb) |
| PT-140 서울교육박물관·옛 경기고 교사 | 1 | 38 | [GLB](../../apps/web/public/studies/seoul-100/PT-140_SeoulAsset140_v01.glb) |
| PT-020 국립대한민국임시정부기념관 | 3 | 37 | [GLB](../../apps/web/public/studies/seoul-100/PT-020_SeoulAsset020_v01.glb) |
| PT-062 겸재정선미술관 | 4 | 36 | [GLB](../../apps/web/public/studies/seoul-100/PT-062_SeoulAsset062_v01.glb) |
| PT-185 노량진수산시장 현대화시장 | 2 | 35 | [GLB](../../apps/web/public/studies/seoul-100/PT-185_SeoulAsset185_v01.glb) |
| PT-091 도산안창호기념관 | 2 | 34 | [GLB](../../apps/web/public/studies/seoul-100/PT-091_SeoulAsset091_v01.glb) |
| PT-123 보신각 | 1 | 34 | [GLB](../../apps/web/public/studies/seoul-100/PT-123_SeoulAsset123_v01.glb) |
| PT-214 딜쿠샤 | 2 | 34 | [GLB](../../apps/web/public/studies/seoul-100/PT-214_SeoulAsset214_v01.glb) |
| PT-237 서울어린이대공원 팔각당 | 2 | 34 | [GLB](../../apps/web/public/studies/seoul-100/PT-237_SeoulAsset237_v01.glb) |
| PT-079 까망돌도서관 | 4 | 33 | [GLB](../../apps/web/public/studies/seoul-100/PT-079_SeoulAsset079_v01.glb) |
| PT-238 서울숲 보행가교 | 42 | 32 | [GLB](../../apps/web/public/studies/seoul-100/PT-238_SeoulAsset238_v01.glb) |
| PT-080 사육신역사관 | 2 | 31 | [GLB](../../apps/web/public/studies/seoul-100/PT-080_SeoulAsset080_v01.glb) |
| PT-025 서울상상나라 | 2 | 29 | [GLB](../../apps/web/public/studies/seoul-100/PT-025_SeoulAsset025_v01.glb) |
| PT-054 은평역사한옥박물관 | 1 | 29 | [GLB](../../apps/web/public/studies/seoul-100/PT-054_SeoulAsset054_v01.glb) |
| PT-146 불광동성당 | 32 | 27 | [GLB](../../apps/web/public/studies/seoul-100/PT-146_SeoulAsset146_v01.glb) |
| PT-074 선유도공원 이야기관과 옛 정수장 | 2 | 26 | [GLB](../../apps/web/public/studies/seoul-100/PT-074_SeoulAsset074_v01.glb) |
| PT-119 덕수궁 중화전 | 2 | 26 | [GLB](../../apps/web/public/studies/seoul-100/PT-119_SeoulAsset119_v01.glb) |
| PT-120 덕수궁 정관헌 | 1 | 26 | [GLB](../../apps/web/public/studies/seoul-100/PT-120_SeoulAsset120_v01.glb) |
| PT-141 경교장 | 1 | 26 | [GLB](../../apps/web/public/studies/seoul-100/PT-141_SeoulAsset141_v01.glb) |
| PT-015 서울하수도과학관 | 2 | 25 | [GLB](../../apps/web/public/studies/seoul-100/PT-015_SeoulAsset015_v01.glb) |
| PT-018 서대문형무소역사관 | 8 | 25 | [GLB](../../apps/web/public/studies/seoul-100/PT-018_SeoulAsset018_v01.glb) |
| PT-067 구로아트밸리 예술극장 | 3 | 24 | [GLB](../../apps/web/public/studies/seoul-100/PT-067_SeoulAsset067_v01.glb) |
| PT-078 김영삼도서관 | 2 | 24 | [GLB](../../apps/web/public/studies/seoul-100/PT-078_SeoulAsset078_v01.glb) |
| PT-098 강동아트센터 | 1 | 24 | [GLB](../../apps/web/public/studies/seoul-100/PT-098_SeoulAsset098_v01.glb) |
| PT-147 절두산순교성지 성당·박물관 | 2 | 24 | [GLB](../../apps/web/public/studies/seoul-100/PT-147_SeoulAsset147_v01.glb) |
| PT-016 성수문화복지회관(성수아트홀) | 1 | 22 | [GLB](../../apps/web/public/studies/seoul-100/PT-016_SeoulAsset016_v01.glb) |
| PT-117 창경궁 명정전 | 1 | 22 | [GLB](../../apps/web/public/studies/seoul-100/PT-117_SeoulAsset117_v01.glb) |
| PT-121 경희궁 숭정전 | 2 | 22 | [GLB](../../apps/web/public/studies/seoul-100/PT-121_SeoulAsset121_v01.glb) |
| PT-084 관악아트홀 | 1 | 20 | [GLB](../../apps/web/public/studies/seoul-100/PT-084_SeoulAsset084_v01.glb) |
| PT-215 홍난파 가옥 | 2 | 20 | [GLB](../../apps/web/public/studies/seoul-100/PT-215_SeoulAsset215_v01.glb) |
| PT-236 어린이대공원 꿈마루 | 14 | 20 | [GLB](../../apps/web/public/studies/seoul-100/PT-236_SeoulAsset236_v03.glb) |
| PT-072 금천뮤지컬센터 | 2 | 19 | [GLB](../../apps/web/public/studies/seoul-100/PT-072_SeoulAsset072_v01.glb) |
| PT-159 현대카드 디자인 라이브러리 | 16 | 17 | [GLB](../../apps/web/public/studies/seoul-100/PT-159_SeoulAsset159_v01.glb) |
| PT-034 양원숲속도서관 | 1 | 16 | [GLB](../../apps/web/public/studies/seoul-100/PT-034_SeoulAsset034_v01.glb) |
| PT-070 금천예술공장 | 3 | 16 | [GLB](../../apps/web/public/studies/seoul-100/PT-070_SeoulAsset070_v01.glb) |
| PT-143 아르코미술관 | 1 | 16 | [GLB](../../apps/web/public/studies/seoul-100/PT-143_SeoulAsset143_v01.glb) |
| PT-149 웰콤시티 | 2 | 16 | [GLB](../../apps/web/public/studies/seoul-100/PT-149_SeoulAsset149_v01.glb) |
| PT-038 성북구립 최만린미술관 | 1 | 15 | [GLB](../../apps/web/public/studies/seoul-100/PT-038_SeoulAsset038_v01.glb) |
| PT-037 성북선잠박물관 | 19 | 14 | [GLB](../../apps/web/public/studies/seoul-100/PT-037_SeoulAsset037_v01.glb) |
| PT-205 서울로7017 | 37 | 14 | [GLB](../../apps/web/public/studies/seoul-100/PT-205_SeoulAsset205_v01.glb) |
| PT-180 대림상가와 공중 보행층 | 4 | 12 | [GLB](../../apps/web/public/studies/seoul-100/PT-180_SeoulAsset180_v01.glb) |
| PT-213 윤동주문학관·옛 수도가압장 | 2 | 8 | [GLB](../../apps/web/public/studies/seoul-100/PT-213_SeoulAsset213_v01.glb) |
| PT-198 서울함공원 서울함 | 2 | 3 | [GLB](../../apps/web/public/studies/seoul-100/PT-198_SeoulAsset198_v01.glb) |
| PT-109 GT타워 | 1 | 1 | [GLB](../../apps/web/public/studies/seoul-100/PT-109_SeoulAsset109_v01.glb) |
| PT-155 부띠크모나코 | 2 | 1 | [GLB](../../apps/web/public/studies/seoul-100/PT-155_SeoulAsset155_v01.glb) |
| PT-156 어반하이브 | 8 | 1 | [GLB](../../apps/web/public/studies/seoul-100/PT-156_SeoulAsset156_v01.glb) |
| PT-028 롯데월드타워 | 0 | 0 | [GLB](../../apps/web/public/studies/model-rules/models/PT-028_v02.glb) |
| PT-007 동대문디자인플라자(DDP) | 0 | 0 | [GLB](../../apps/web/public/studies/model-rules/models/PT-007_v08.glb) |
| PT-001 경복궁 경회루 | 0 | 0 | [GLB](../../apps/web/public/studies/model-rules/models/PT-001_v02.glb) |
| PT-003 창덕궁 인정전 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-003_SeoulAsset003_v01.glb) |
| PT-011 전쟁기념관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-011_Civic_v02.glb) |
| PT-017 이화여자대학교 ECC | 0 | 0 | [GLB](../../apps/web/public/studies/model-rules/models/PT-017_v04.glb) |
| PT-030 선농단역사문화관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-030_SeoulAsset030_v01.glb) |
| PT-032 광화문 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-032_SeoulAsset032_v01.glb) |
| PT-039 심우장 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-039_SeoulAsset039_v01.glb) |
| PT-043 윤극영 가옥 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-043_SeoulAsset043_v01.glb) |
| PT-046 서울시립 사진미술관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-046_SeoulAsset046_v03.glb) |
| PT-048 함석헌기념관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-048_SeoulAsset048_v01.glb) |
| PT-052 흥인지문 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-052_SeoulAsset052_v01.glb) |
| PT-066 구로기적의도서관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-066_SeoulAsset066_v01.glb) |
| PT-071 금천구청·금나래아트홀 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-071_SeoulAsset071_v01.glb) |
| PT-075 문래예술공장 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-075_SeoulAsset075_v01.glb) |
| PT-081 서울시립 남서울미술관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-081_SeoulAsset081_v01.glb) |
| PT-083 서울대학교 정문 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-083_SeoulAsset083_v01.glb) |
| PT-087 국립중앙도서관 본관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-087_SeoulAsset087_v01.glb) |
| PT-089 선릉 정자각 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-089_SeoulAsset089_v01.glb) |
| PT-090 못골한옥어린이도서관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-090_SeoulAsset090_v01.glb) |
| PT-093 올림픽공원 평화의문 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-093_SeoulAsset093_v01.glb) |
| PT-094 서울올림픽주경기장 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-094_SeoulAsset094_v01.glb) |
| PT-095 한성백제박물관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-095_SeoulAsset095_v01.glb) |
| PT-099 서울도시건축전시관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-099_SeoulAsset099_v01.glb) |
| PT-101 삼일빌딩 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-101_SeoulAsset101_v01.glb) |
| PT-103 교보생명 광화문사옥 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-103_SeoulAsset103_v01.glb) |
| PT-104 SK서린빌딩 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-104_SeoulAsset104_v01.glb) |
| PT-105 서울파이낸스센터 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-105_SeoulAsset105_v01.glb) |
| PT-106 포스코센터 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-106_SeoulAsset106_v01.glb) |
| PT-113 경복궁 향원정과 취향교 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-113_SeoulAsset113_v01.glb) |
| PT-114 창덕궁 돈화문 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-114_SeoulAsset114_v01.glb) |
| PT-115 창덕궁 부용정과 부용지 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-115_SeoulAsset115_v01.glb) |
| PT-116 창덕궁 낙선재 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-116_SeoulAsset116_v01.glb) |
| PT-122 숙정문과 한양도성 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-122_SeoulAsset122_v01.glb) |
| PT-124 성균관 명륜당 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-124_SeoulAsset124_v01.glb) |
| PT-130 덕수궁 중명전 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-130_SeoulAsset130_v01.glb) |
| PT-131 옛 러시아공사관 탑 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-131_SeoulAsset131_v01.glb) |
| PT-133 정동제일교회 벧엘예배당 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-133_SeoulAsset133_v01.glb) |
| PT-137 배재학당역사박물관·옛 동관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-137_SeoulAsset137_v01.glb) |
| PT-138 이화박물관·이화학당 심슨기념관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-138_SeoulAsset138_v01.glb) |
| PT-139 서울공예박물관·옛 풍문여고 교사군 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-139_SeoulAsset139_v01.glb) |
| PT-151 서울대학교 관정도서관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-151_SeoulAsset151_v01.glb) |
| PT-152 리움미술관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-152_SeoulAsset152_v01.glb) |
| PT-153 송은 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-153_SeoulAsset153_v01.glb) |
| PT-154 국제갤러리 K3 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-154_SeoulAsset154_v01.glb) |
| PT-157 청담 하우스 오브 디올 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-157_SeoulAsset157_v01.glb) |
| PT-161 대한민국역사박물관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-161_SeoulAsset161_v01.glb) |
| PT-167 명동예술극장 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-167_SeoulAsset167_v01.glb) |
| PT-171 KBS 본관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-171_SeoulAsset171_v01.glb) |
| PT-172 상암 MBC 신사옥 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-172_SeoulAsset172_v01.glb) |
| PT-174 잠실야구장 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-174_SeoulAsset174_v01.glb) |
| PT-175 올림픽공원 체조경기장(KSPO DOME) | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-175_SeoulAsset175_v01.glb) |
| PT-176 올림픽공원 수영경기장 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-176_SeoulAsset176_v01.glb) |
| PT-177 올림픽공원 벨로드롬 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-177_SeoulAsset177_v01.glb) |
| PT-181 동대문 평화시장 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-181_SeoulAsset181_v01.glb) |
| PT-182 광장시장 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-182_SeoulAsset182_v01.glb) |
| PT-184 가락시장 가락몰 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-184_SeoulAsset184_v01.glb) |
| PT-186 마포농수산물시장 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-186_SeoulAsset186_v01.glb) |
| PT-187 신세계백화점 본점 본관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-187_SeoulAsset187_v01.glb) |
| PT-188 롯데백화점 본점 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-188_SeoulAsset188_v01.glb) |
| PT-189 갤러리아백화점 명품관 WEST | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-189_SeoulAsset189_v01.glb) |
| PT-192 웨스틴 조선 서울 본관 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-192_SeoulAsset192_v01.glb) |
| PT-194 그랜드 하얏트 서울 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-194_SeoulAsset194_v01.glb) |
| PT-195 워커힐 더글라스 하우스 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-195_SeoulAsset195_v01.glb) |
| PT-197 문화비축기지 T2 야외무대 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-197_SeoulAsset197_v01.glb) |
| PT-200 마포자원회수시설 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-200_SeoulAsset200_v01.glb) |
| PT-203 문화비축기지 T1 파빌리온 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-203_SeoulAsset203_v01.glb) |
| PT-204 신촌역 옛 역사 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-204_SeoulAsset204_v01.glb) |
| PT-210 북촌문화센터 한옥 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-210_SeoulAsset210_v01.glb) |
| PT-211 성북동 수연산방 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-211_SeoulAsset211_v01.glb) |
| PT-212 성북동 최순우 옛집 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-212_SeoulAsset212_v01.glb) |
| PT-216 이화장 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-216_SeoulAsset216_v01.glb) |
| PT-217 운현궁 노락당·이로당 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-217_SeoulAsset217_v01.glb) |
| PT-222 정릉 교수단지 대표 주택군 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-222_SeoulAsset222_v01.glb) |
| PT-223 압구정 현대아파트 대표 주동 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-223_SeoulAsset223_v01.glb) |
| PT-224 대치동 은마아파트 대표 주동 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-224_SeoulAsset224_v01.glb) |
| PT-225 여의도 시범아파트 대표 주동 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-225_SeoulAsset225_v01.glb) |
| PT-226 타워팰리스 대표 주거동 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-226_SeoulAsset226_v01.glb) |
| PT-239 봉은사 미륵대불과 대웅전 일대 | 0 | 0 | [GLB](../../apps/web/public/studies/seoul-100/PT-239_SeoulAsset239_v01.glb) |
| PT-227 한강대교와 노들섬 접속부 | 교량 별도 구조 | — | [GLB](../../apps/web/public/studies/bridges/PT-227.glb) |
| PT-228 한강철교 | 교량 별도 구조 | — | [GLB](../../apps/web/public/studies/bridges/PT-228.glb) |
| PT-229 반포대교·잠수교 | 교량 별도 구조 | — | [GLB](../../apps/web/public/studies/bridges/PT-229.glb) |
| PT-230 성수대교 | 교량 별도 구조 | — | [GLB](../../apps/web/public/studies/bridges/PT-230.glb) |
| PT-231 동작대교 | 교량 별도 구조 | — | [GLB](../../apps/web/public/studies/bridges/PT-231.glb) |
| PT-232 월드컵대교 | 교량 별도 구조 | — | [GLB](../../apps/web/public/studies/bridges/PT-232.glb) |
| PT-233 방화대교 | 교량 별도 구조 | — | [GLB](../../apps/web/public/studies/bridges/PT-233.glb) |
| PT-234 양화대교와 선유도 접속부 | 교량 별도 구조 | — | [GLB](../../apps/web/public/studies/bridges/PT-234.glb) |
