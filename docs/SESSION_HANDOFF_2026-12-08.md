# POCKETTECTURE 작업 정리 — 2026-12-08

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
