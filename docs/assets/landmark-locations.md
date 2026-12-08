# 서울 100종 지구본 배치

100종은 `apps/web/public/studies/seoul-100/locations.json`의 경위도로 배치한다. 각 행에 출처 URL과 매칭된 장소명을 보관한다. OSM Photon 검색의 정류장·대여소·다른 동명 시설은 제외하고 시설 대표점 또는 공공시설 주소 좌표를 선택했다. 일부 복합시설·공원은 대표점 기반 초안이며 개별 동·출입구와 40m 수집 지점은 현장 검증 전이다. 모형은 최대 변 65m의 수집품 크기로 표시하므로 실측 크기나 건물 방향을 재현하지 않는다.

생성: `node scripts/build-landmark-locations.mjs`. 원본 검색 결과는 `scripts/seoul-location-candidates.json`, 보정 검색은 `scripts/seoul-location-refined.json`, 수동 출처는 생성 스크립트에 기록했다. 지도 데이터 © OpenStreetMap contributors (ODbL), 검색 서비스 Photon. 공공시설 보완 좌표는 각 행의 원문 출처 참조.

기존 Natural Earth의 매우 단순한 서울 경계는 문화비축기지 등 실제 서울 시설을 서울 밖으로 판정했다. KOSTAT 2018 서울 경계로 교체했다. 출처: https://github.com/southkorea/southkorea-maps/blob/master/kostat/2018/json/skorea-provinces-2018-geo.json . 저장소 README는 KOSTAT 데이터를 “Free to share or remix”로 명시한다. Lucy Park / Team POPONG, Justin Meyers 제공. 원문 출처·이용조건은 `southkorea-maps-LICENSE.txt`에 보관한다.

주변 1.9km 내 최대 16종, 동시 2종 로딩; 멀어지면 GPU 자원을 해제한다. 카메라 이동은 탐험/수집 상태를 변경하지 않는다. 미탐험 지역 모델은 검은 재질이며, 상세 뷰와 목록의 미수집 모형은 `???` 및 검은 모형으로 표시한다. 수집은 기존 GPS 40m/오차 25m 검증을 사용하며 기본 서울 수집품은 기기에 저장한다.

축소 한도: 카메라 거리 140–1800, 높이 90–1100. 곡률 반경은 1000, 지도 타일 줌은 거리별 15–13. 축소 시 실제 지리 범위가 넓어지며 구를 한 바퀴 이상 도는 지형 면은 제외한다. 세로 화면은 종횡비에 맞춰 전체 보기 거리를 보정하며, 안개 및 하늘 반경도 함께 조정한다. 정북 버튼은 위치·기울기·탐험 상태를 변경하지 않고 방위각만 0으로 복귀한다.
