# POCKETTECTURE 작업 정리 — 2026-12-08

## 현재 운영 상태 · 2026-12-08

운영 지도는 [POCKETTECTURE](https://corearc.kr/pockettecture/)에서 확인한다. 아래의 239개 모델 및 초기 배포 기록은 이전 단계에 해당한다.

| 항목 | 현재 상태 |
|---|---|
| 서울 건축 도감 | 542곳. 사진 대조 기록 22곳, 동일 형상 47곳, 공통 유형 5곳, 외곽선 모델 225곳, 개별 검토 대상 243곳. [모델별 검토 순서](../scripts/seoul-model-review.json) |
| 동물과 전통문양 | 총 12종을 각각 한 곳에 배치했다. 동물을 누르면 이름과 장소 카드가 열린다. 고래는 물을 뿜고 까치는 호랑이 위를 선회한다. |
| 한강 교량 | 24개 중 22개의 수면 위 배치선을 교량 상판 외곽선으로 재계산했다. 한강대교와 월드컵대교는 기존 배치선을 사용한다. |
| 운영 검증 | Chrome에서 12개 배치의 종류가 모두 고유함을 검사했다. 고래·여우·청둥오리의 발견 카드와 광진교 상판 30개 구간의 렌더링을 확인했다. |

최신 운영 배포는 [corearc_web 커밋 f26fff2](https://github.com/keruk01-cmd/corearc_web/commit/f26fff2)이다. 원본 프로젝트는 pockettecture 저장소에서 관리한다.


이 문서는 2026-12-07 인계 문서보다 최신 상태를 기록한다.

## 사용자 기준

- 건축물은 픽셀/복셀 스타일을 유지한다. 비례의 단순화는 허용하지만 실제 건축의 매스 개념·배치·중정·보이드·주요 구조가 맞아야 한다.
- 요청한 200개 전체를 먼저 시안으로 제공하고 사용자가 검토한다. 파일 생성 완료를 외관 승인 또는 실측 복원 완료로 간주하지 않는다.
- 개발 중에는 건물을 검게 가리는 효과를 끈다. 수집·탐험 기록을 임의로 채우지 않는다.

## 건축 시안

- 요청 목록 200/200개 모델 보유, 미제작 0개. 목록 외 기존 39개를 포함한 전체 컬렉션은 239개다.
- B02 10개에 이어 B03 124개의 개별 모델과 앞·뒤·상부 PNG, GLB, 편집용 복셀 JSON을 추가했다.
- B03는 모두 **1차 매스 시안 / 세부 배치·입면 추가 검토 필요**로 표시한다. 참고자료 링크가 있다는 것이 모든 입면을 사진으로 검증했다는 뜻은 아니다.
- DDP v04는 `studies/ddp-review`의 별도 검토안이다. 메인 컬렉션 DDP v03를 자동 교체하지 않았다.
- 양재동성당은 사진의 긴 벽돌 성전·마당·별동 구성으로 수정했다. 향원정의 육각 지붕, 동작대교의 반복 아치, 대림창고의 잘못된 상부 판도 수정했다.

### 검토 경로

| 목적 | 로컬 경로 |
| --- | --- |
| 200개 전체 비교 / 앞·뒤·상부 전환 | `/studies/seoul-200/` |
| 요청 목록 200개 3D 뷰어 | `/?study=seoul-100&catalog=200` |
| 신규 124개만 보기 | `/?study=seoul-100&batch=b03` |
| 전체 컬렉션 239개 | `/?study=seoul-100` |
| 지구본 | `/` |
| DDP 별도 검토 | `/?study=ddp-review` |

목록 원본은 `scripts/seoul-200-catalog.json`, 실제 보유 현황은 `apps/web/public/studies/seoul-100/coverage.json`이다. B03 모델 코드는 `scripts/seoul-b03-{heritage,culture,city,kit}.mjs`에 있다.

## 지구본과 개발용 색상 표시

- 모델 좌표와 수집 시드를 연결했다. 가까운 모델을 제한된 수로 로드하며 탐험/수집 판정은 GPS를 사용한다.
- `apps/web/src/landmarkVisibility.ts`의 `DEVELOPMENT_SHOW_LANDMARK_COLORS=true`로 지도·선택 미리보기의 원래 재질을 유지한다. 목록 썸네일에도 같은 설정을 적용했다.
- 출시 전 이 값을 `false`로 바꾸면 기존 검은 실루엣이 복구된다. 개발용 색상 표시 회귀 테스트도 함께 원래 정책에 맞춰 갱신해야 한다.
- 미수집 이름 `???`, 수집 조건, 저장된 탐험 기록은 유지한다. 지면의 미탐험 어둠을 해제한 것은 아니다.
- B03 중 아래 7곳은 정밀 건물 중심이 아닌 시설·단지 대표 좌표다. 정확한 위치를 추가 대조해야 한다. 출처와 한계는 `scripts/seoul-expansion-b03-locations.json`의 `coordinateNote`에 남겼다.

| ID | 대상 | 현재 기준 |
| --- | --- | --- |
| PT-184 | 가락몰 | 업무동 앞 지도 표지 |
| PT-192 | 웨스틴 조선 | 부지 내 정원 |
| PT-193 | 신라호텔 영빈관 | 호텔 단지 |
| PT-195 | 더글라스 하우스 | 워커힐 단지 |
| PT-203 | 문화비축기지 T1 | 시설 안내 등록 좌표 |
| PT-208 | 문화비축기지 T4 | 문화비축기지 단지 |
| PT-222 | 정릉 교수단지 | 마을 정류장 |

## 이번 누적 작업에 포함된 지도 기능

- 실제 구면 좌표 기반 지면·건물·캐릭터 배치, 원거리 캐릭터 재등장 방지, 정북 복귀, 넓은 줌 범위와 깊이 충돌 보완.
- GPS 표시 위치 보간, 지도 수동 이동 시 따라가기 해제, 좌표 원점 및 타일 갱신 처리 개선.
- 서울 DEM 입체 지형과 높이 배수, 기본 1배. 등고선 표시는 제거했다.
- 도로를 따르는 자동차·버스·따릉이, 수계 내 선박, 서울 슬로건 기구. 차량 크기·수·색상과 픽셀 등장/소멸 조정.
- 배경 건물의 도로 및 수집 모델 침범 방지, 구름 규모·간격 변화, 야간 밝기·달·별 표현, 현재 행정동 표시.
- 사용자 모델 API와 로컬 DB 개발 서버, DB 마이그레이션 파일 포함. 세부 자산 출처는 `docs/assets/`를 참고한다.

## 실행 및 재생성

Node.js 24 이상에서 저장소 루트 기준:

```sh
npm ci
npm run dev
node scripts/dev-api.mjs
```

웹은 5173, 로컬 API는 8788을 사용한다. 서로 다른 터미널에서 실행한다.

모델과 비교 보드는 저장소에 포함한다. 다운로드 ZIP은 중복 생성물이므로 Git에 넣지 않는다. 다운로드 버튼 사용 또는 빌드에 ZIP을 포함하려면 먼저 생성한다.

```sh
node scripts/package-reference-studies.mjs
npm run build
```

B03 모델을 수정한 경우:

```sh
node scripts/build-seoul-b03.mjs
node scripts/promote-expansion-b03.mjs
node scripts/build-seoul-200-review.mjs
node scripts/package-reference-studies.mjs
```

B03 출처 메타데이터는 `scripts/seoul-b03-references.json`에 보존한다. `.local`의 조사 캐시는 커밋하지 않는다.

## 검증과 남은 일

```sh
node --test packages/contracts/*.test.mjs apps/web/src/*.test.mjs backend/api.test.mjs
node scripts/check-seoul-100.mjs
node scripts/check-reference-models.mjs
node scripts/check-expansion-b02.mjs
node scripts/check-expansion-b03.mjs
node scripts/check-ddp-review.mjs
npm run build
```

- 239개 GLB 로딩·바운드·면 방향·재질·복셀 원본과 PNG 검사를 통과했다. B02/B03의 보이드·중정·지붕·아치 및 목록 완전성 검사를 통과했다.
- 색상 임시 해제 후 앱 빌드를 통과했다. Git 저장 전 프런트·계약·API 테스트 전체 57개를 다시 실행해 모두 통과했다.
- 렌더된 비교 이미지는 확인했지만, 이번 200개 확장에 대한 실제 모바일 WebGL·GPS·야간 시각 검증은 완료하지 않았다.
- 사용자의 건축별 피드백을 받아 매스와 입면을 수정한다. 대표 좌표 7곳을 정밀 배치로 보완한다.
- `scripts/build-worker.mjs`는 정적 파일을 Worker 코드에 내장하는 기존 구현이다. 커진 자산 전체를 그대로 내장하는 배포는 재검토해야 한다. Git push는 서비스 배포 완료를 의미하지 않는다.

## 2026-12-08 추가: 개발용 건물 목록과 지도 곡률

- `/dev/buildings`: 제작된 239개 건물 전체 목록, 이름·ID·지역 검색, 지역 필터, 앞·뒤·상부 전환, 개별 3D 뷰어·GLB·복셀 JSON 연결. 지도 우측 상단의 레이어 아이콘으로 접근한다. 뒤·상부 이미지가 없는 모델은 해당 방향 이미지 없음으로 표시한다.
- 기본 카메라 거리/고도를 430/225에서 860/450으로, 최대 거리를 2400에서 4800으로 확장했다. 지도 타일은 한 단계 넓은 범위를 사용한다. 거리 범위 약 2배(면적 약 4배)를 목표로 하며 실제 화면 범위는 화면비·피치·곡률에 따라 달라진다.
- 구면 반지름은 카메라의 지형 기준 고도에 따라 2,000~40,000m로 연속 변화한다. 지표면 가까이에서는 반지름이 커져 지면이 평평해진다. 지면, 배경 건물, GLB, GPS 캐릭터, 차량 및 구름에 같은 반지름을 사용한다.
- 곡률 변경은 이미 확정된 타일 원점과 캐시한 지면 고도를 재사용하며 타일 로딩 중 원점을 먼저 바꾸지 않는다. GPS 수집 거리와 탐험 기록 규칙은 그대로다.
- 자동 테스트 59개 통과. 239개 목록의 이미지·GLB·JSON 파일 존재와 개발 페이지 HTTP 200 확인. 브라우저 제어 호스트가 연결되지 않아 실제 WebGL 화면 및 모바일 조작감 검증은 미완료.

## PIXELATE 가이드 적용 1차

- 전달받은 v0.4 원문: `docs/PIXELATE_Design_Guide_v0.4.md`.
- 현재 구현/한계/후속 순서: `docs/PIXELATE_IMPLEMENTATION_01.md`.
- 검토 화면: http://127.0.0.1:5173/dev/pixelate (6개 대표 대상, 동기화 비교, 8개 수동 팔레트, 자산 감사).
- 지도 배경 건물의 크기·방향·높이 다양화와 붉은 해/흰 달 적용. 기존 GLB 원본은 유지.
- 전체 자동 테스트 65개 통과. Chrome에서 실제 비교실과 지도 표시 확인. 실제 모바일 성능 검증은 남음.

## 2026-12-08 stage 2: mobile assets and natural surface integration

- DDP canonical collection, location registry and runtime now use v04. Older notes above describing an isolated v04 review or a v03 collection are superseded.
- `scripts/build-mobile-models.mjs` builds lossless coplanar/color/semantic-part merged GLBs. Runtime routes PT-001, PT-007 and PT-024 through `mobileModels.ts`; original voxel sources remain available.
- Triangle counts: Gyeonghoeru 31,416 -> 1,034; DDP v04 273,776 -> 31,098; Namsan Tower 21,156 -> 3,530. These counts demonstrate geometry reduction, not measured device FPS.
- `/dev/pixelate` compares canonical source vs optimized GLBs and reports triangle/draw counts. Villa B merges its facade into one mesh. Mountain/water A retain the prior B; current B adds ridge/contour ink and layered hooked-crest water patterns. Rendering is on demand.
- `naturalSurface.ts` integrates a cached canvas overlay into the globe texture before exploration fog. Water polygons retain holes; surface transportation corridors are erased, including bridges. World-anchored mirrored wave tiles maintain phase while panning. Seoul boundary clipping preserves the administrative mask.
- Mountain overlay uses actual DEM elevations, slope, ridge contrast and 25 m contours above 100 m; roads, building footprints and water are excluded. It is a lightweight cartographic interpretation, not the same shader used in the close-up style lab and not a faithful reconstruction of traditional brushwork.
- Added a Bukhansan destination to the globe selector. Texture work is cached by committed map position/zoom and DEM identity; no extra scene draw calls or per-frame DEM sampling.
- Validation: 65 existing tests passed; production build passed (existing large bundle warnings); exact mobile face coverage/bounds/winding validators and DDP geometry checks passed. Subsequent boundary clipping and destination addition passed TypeScript.
- Visual QA: Chrome showed the updated villa comparison. Desktop interaction was paused when concurrent user input changed focus. New water/mountain lab views, map coastline/bridge rendering and real mobile FPS remain unverified; do not report these as visually approved.
- Review URLs: http://127.0.0.1:5173/dev/pixelate and http://127.0.0.1:5173/ . In the globe destination selector choose Han River or Bukhansan.

## 사용자 수정 반영: 반원 물결 / 2배 지형 / 암벽 / 등고선 제거
- 앞선 물결 해석을 정정: 흰 포말 삭제, 동심 반원의 엇갈린 반복 패턴으로 교체. 실제 지도와 비교실 B가 같은 패턴 원본을 사용한다.
- 지도 기본 높이 2배, 비교실 산도 2배. 지도 암벽 마스크는 표시 배수를 반영한 경사도 약 29~48도 사이에서 부드럽게 전환한다. 고도 80m 이하 도시 지면은 제외한다.
- naturalSurface의 25m 등고선 생성과 비교실의 고도 기반 선/띠 셰이더 모두 제거. 남아 있는 contours 테스트는 사용하지 않는 정적 고도 자료 검증이며 실제 지도 레이어가 아니다.
- 지도 녹지/수면/도로가 비교실 daylight 팔레트를 직접 참조하고, 배경 건물은 크림 계열로 통일. 탐험 안개는 중성 녹회색으로 조정; 탐험 판정은 유지한다. 실제 시간대 조명 때문에 화면 RGB는 비교실과 완전히 같지 않을 수 있다.
- 65개 테스트 및 코드 빌드 통과. 최종 화면/실기기 FPS 미검증.

## 2026-12-08 원경·하늘 / COREARC 배포
- 사용자 재정정: 가짜 배경 산이나 원경 곡률 변형을 사용하지 않는다. `DistantTerrain.ts`는 기존 DEM을 같은 구면 투영으로 48km 폭 저해상도 메시로 연장한다. 건물 범위와 분리되며 구면 래핑 방지를 적용한다. 능선의 거리 구분은 scene fog가 담당한다.
- 기본 카메라 피치 18도로 하늘과 실제 원경을 확보. 태양/달은 서울 일출·일몰 간격으로 화면 오른쪽 아래 → 위 → 왼쪽 아래의 반원 경로를 이동한다. 천문 방위각 재현이 아닌 요청에 따른 화면 연출이다. 낮 태양은 흐림 때문에 사라지지 않으며 디스크를 가독성 있게 그린다.
- 하늘/조명/안개는 태양 고도에 따른 연속 보간. 구름색의 day>.5 색상 분기와 glow 강도/색의 시간대 점프 제거. 날씨 API는 기존대로 사용한다.
- 총 68개 테스트, corearc 모드 빌드 통과. 헤드리스 Chrome에서 239개 목록, 비교실 반원 물결·암벽, 낮 지도·태양 화면 확인. 로컬 배포 경로의 페이지 오류/404 없음.
- 운영 빌드: `npm run build --workspace apps/web -- --mode corearc`. 별도 운영 체크아웃 `.local/corearc-deploy`의 기존 COREARC 경로를 보존하며 `/pockettecture`만 추가.
- 배포 준비 `scripts/prepare-corearc.mjs`: 현재 자산 1,762개 / 약 277MB. GLB/JSON gzip은 손실 없는 전송 압축이고 원본과 디코딩 바이트를 검사한다. 전체 ZIP은 공개 GitHub release `web-20261208`에서 제공.
- 운영 저장소 `keruk01-cmd/corearc_web`에 배포 커밋 `036e411` push 완료. Vercel 빌드/실제 URL 검증은 이 항목 작성 시 진행 중. API는 개발용 로컬 서버만 있으므로 운영 공유 기능은 명시적 503을 반환한다.

## 2026-12-08 수정판 depth-motion-05
- 앞선 terrain-sky-04의 태양/달 depthTest=false 설정은 잘못된 전경 표시였으므로 폐기. depthTest=true, 하늘 깊이로 복구하여 지형/건물이 가린다.
- 원경 색이 더 진한 문제: 가까운/먼 지형에 동일한 지리적 거리 안개 셰이더 적용. 구면 직선거리 대신 실제 평면 지리 거리로 거리 안개 계산, 원경 기본색과 탐험 화면의 명암 차이도 완화.
- 지도 지형의 낮은 곳은 대지색, 높은 곳은 녹색. 급경사 암벽은 유지. 도로 폭 약 절반. 한강 반원 반복의 지리적 크기, 선 굵기와 대비를 키움.
- origin은 타일 로딩 후 점프하지 않고 매 이동 프레임 viewCenter를 따른다. 캐시한 지면·원경·도시 인스턴스 좌표를 새 원점으로 변환하면서 원래 지리 좌표와 높이를 보존. 타일 정점은 실제 map.unproject 좌표 사용.
- 자동 테스트 69개 통과. 로컬 배포 경로의 목록 239개, 한강/북한산 선택 이동 후 WebGL 화면 확인. 물결은 실제 수면·교량 마스크 내에서 보임. 반복된 좌표 원점 이동의 지리 좌표 불변성 테스트 추가.
- 첫 운영 배포 후 확인한 `/dev/buildings`, `/dev/pixelate`의 404를 수정하기 위해 cleanUrls용 실파일을 생성하도록 변경. 최종 운영 재검증 예정.

### 최종 운영 검증 완료
- URL: https://corearc.kr/pockettecture
- 운영 커밋: `0c336816be287e8ebbbad61e66064542d43f0118` (`keruk01-cmd/corearc_web`). Vercel Production deployment `8367969208`, success.
- 응답 식별자: `X-Pockettecture-Release: 20261208-depth-motion-05`.
- 공개 페이지/JS/CSS/manifest/위치/고도/경량 GLB 등 30개 응답 검사 통과. 자산은 로컬 배포 대상과 디코딩 후 SHA-256 일치. 기록: `.local/corearc-public-verification.json`.
- 실제 https://corearc.kr 대상 헤드리스 Chrome에서 비교실, 전체 목록 239개, 메인 지도, 한강·북한산 이동 통과. pageerror 및 앱 자산 404 없음. 공개 화면 캡처 `.local/deploy-*.png`.
- 배포 스크립트에는 기존 Python 함수에 정적 자산을 포함하지 않도록 excludeFiles 보존/추가 로직이 있다. 첫 배포 실패 후 수정되었으며 최종 배포 성공으로 확인했다. Vercel CLI 토큰 만료와 GitHub 기반 배포 성공은 별개다.
- 작업 소스는 현재 pockettecture 워크스페이스에 있으며, 운영 저장소에는 생성 결과와 경로 설정을 커밋했다. 원본 프로젝트의 미커밋 작업은 보존했다.
