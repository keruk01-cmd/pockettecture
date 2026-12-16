# POCKETTECTURE

도시의 작은 건축을 발견하고 모으는 모바일 우선 웹 프로토타입.

[서울 지도 열기](https://corearc.kr/pockettecture/) · [배포 기록과 화면 비교](docs/SESSION_HANDOFF_2026-12-16.md) · [모델 개정 이력](docs/modeling/revision-plan.md)

## 서울 지도 이용하기 · 2026-12-16

- **내 위치** — 처음에는 지도만 보입니다. 서울 안의 GPS 위치가 확인되면 캐릭터가 나타나고 카메라가 그 위치로 이동합니다. 브라우저에 위치 권한이 유지되면 자동으로 다시 연결합니다. 직접 GPS를 끄면 다음 방문에도 꺼져 있습니다.
- **계절과 야경** — 왼쪽 위 날씨 메뉴에서 계절과 하늘을 따로 바꾸고 해와 달을 찾을 수 있습니다. 밤에는 수집 건물과 동물·이스터에그에 보조광이 들어옵니다.
- **지구본** — 지구본 버튼을 누르거나 멀리 줌아웃하면 비와 눈이 멈춥니다. 구름은 지형과 함께 움직이며, 건물이 보이도록 서울 안쪽만 옅게 표시합니다.
- **건축물 찾기** — 오른쪽 위 **지도 표시**에서 **건축물 바로가기**를 켜고 장소를 선택합니다. 주변 건물과 교통수단은 시차를 두고 나타나고 사라집니다.

## 모델 작업 이력

**2026-12-13** · [Rhino 편집본과 웹 반영](docs/modeling/revision-plan.md)에서 1m 격자 적용과 서울도시건축전시관 개정 내역을 확인할 수 있습니다.

### 2026-12-12

클리오 사옥 v02, 아크로 서울포레스트 v04, 성동구립성수도서관 v03을 공개 지도에 반영했습니다. 건축물·교량·초기 수집품 588개와 동물·이스터에그 27종의 Rhino 편집본은 드라이브에 정리했습니다. [Rhino 파일 위치와 편집 방법](docs/modeling/rhino-collection.md) · [요청 건물 30곳과 성수도서관 제작 기록](docs/modeling/requested-seoul-30.md)

지도 건축물 50곳의 실물 대조 결과와 새로 제작한 36곳의 비교 모델을 기록했습니다. 나머지 지도 대상 190곳의 점검 결과도 확인할 수 있습니다. [건물별 검수 결과](docs/modeling/review-2026-12-12.md)

### 2026-12-11

서울 건축물 50곳을 개정해 지도와 회전 비교실에 반영했습니다. 건물별로 직전판과 개정판, 실물 자료, GLB 원본·gzip 용량을 확인할 수 있습니다. [50곳 비교 목록](https://corearc.kr/pockettecture/studies/model-rules/seoul-50) · [차수별 결과와 제작 기록](docs/modeling/revision-plan.md)

### 2026-12-08

당시 요청 목록 200개 전체의 건축 시안을 제작했고, 목록 외 모델을 포함한 컬렉션은 239개였습니다. 신규 124개는 외관 검토 전인 1차 매스 시안이었습니다.

- [12월 8일 작업 정리·검증·당시 남은 일](docs/SESSION_HANDOFF_2026-12-08.md)
- 로컬 전체 비교: http://127.0.0.1:5173/studies/seoul-200/
- 로컬 신규 모델: http://127.0.0.1:5173/?study=seoul-100&batch=b03
- 다운로드 ZIP 생성: `node scripts/package-reference-studies.mjs` (ZIP은 Git 제외)


## 실행

Node.js 24.14.0 기준, 저장소 루트에서 실행합니다.

```sh
npm ci
npm run dev
```

브라우저에서 http://127.0.0.1:5173 을 엽니다.

```sh
node --test packages/contracts/*.test.mjs apps/web/src/*.test.mjs scripts/record-model.test.mjs
node scripts/check-map.mjs
npm run build
node scripts/prepare-static.mjs
```

`apps/web/dist`는 Vite 빌드, 루트 `dist`는 Sites 정적 배포 파일입니다. 모바일 위치 확인에는 HTTPS가 필요합니다. 로컬 호스트에서 개발할 때는 브라우저의 보안 컨텍스트 예외를 사용합니다.

## 모델 제작 지침

지도 모델을 만들거나 개정할 때는 [건축물](docs/modeling/buildings.md) 또는 [동물·이스터에그 통합 지침](docs/modeling/animals-and-easter-eggs.md)을 따릅니다. [제작 이력 작성 절차](AGENTS.md)에 따라 모델별로 사용한 지침 버전과 검수 근거를 기록합니다.

건물의 새 제작과 수정은 매번 다른 시점의 실물 자료를 10장 이상 직접 대조한 뒤 시작합니다. 사진·로드뷰와 항공·드론 시점을 함께 살피고, 공개된 도면이 있으면 활용합니다. 건물별 해석은 제작 메모에, 다른 모델에도 적용할 검수 기준은 공통 지침에 기록합니다. [피드백을 일반화한 사례](docs/modeling/building-feedback.md)

비교실에서는 양쪽 버전을 각각 고를 수 있습니다. 동물 10종은 정지와 이동 동작도 비교할 수 있습니다. [웹 모델 비교실](https://corearc.kr/pockettecture/studies/model-rules/compare)

## 현재 기능

- React + TypeScript + MapLibre + Three.js 기반 모바일 전체 화면 지도
- OpenFreeMap/OpenStreetMap 실제 서울 도로·수계·건물, 단계별 높이와 파스텔 입체 스타일
- 세 가지 예제 건축: 초록 차양 가게, 붉은 벽돌집, 계단 건물
- 조각 상세, GPS 거리 40m·오차 25m·위치 나이 15초 이내 로컬 판정, 중복 없는 보관
- 브라우저 로컬 저장 및 손상된 기록 복구
- 16×16×16 블록 쌓기·삭제·색칠·되돌리기·초안 저장·모형 재편집
- JPG/PNG/WebP 사진의 색·명암으로 편집 가능한 블록 부조 생성 (AI 입체 복원 아님)
- 사용자 선택 시 지도 중심에 모형을 로컬 배치
- 같은 조각을 여러 번 거는 모빌, 회전·줄 길이·삭제와 자동 저장
- 수집 순서의 18초 전시 체험 및 자동 종료
- 실시간 GPS와 위치 정확도 표시. 직접 끄거나 백그라운드로 전환하면 갱신 중단

## 범위와 제한

이 버전은 **실제 지도를 사용하는 로컬 프로토타입**입니다. 사용자가 허용한 GPS는 실제 지도 위에 표시하지만 별도 서버에 저장하지 않습니다. 지도 타일 요청으로 화면 영역이 OpenFreeMap에 전달됩니다. 클라이언트 거리 판정은 서버 방문 인증이나 소유권 지급을 보장하지 않습니다. 세 샘플 조각의 좌표는 실제 위경도이지만 모델이 해당 건물의 실측 외관이라는 뜻은 아닙니다. 건물 높이는 지도 데이터의 값 또는 대체값을 단계화한 스타일이며 실측 검증되지 않았습니다.

익명 서버 계정, Supabase, GPS 지급 트랜잭션, 운영자 검수, 사진 윤곽 돌출, 외부 장치 전시 대기열, GLB 업로드/배포는 아직 연결하지 않았습니다. 현재 브라우저 데이터를 삭제하면 주머니·작업실·모빌 기록을 복구할 수 없습니다. Sites의 비공개 접근 인증과 향후 서비스 사용자 인증은 별개입니다.

3D는 WebGL을 사용합니다. 지원하지 않는 환경에서는 안내와 조각 목록을 제공합니다. Google Fonts 로드에 실패하면 시스템 글꼴로 표시합니다. 서울 밖에서는 캐릭터를 숨기고 서울 지도와 안내 문구를 표시합니다. 현재 개발 설정에서는 미탐험 건물도 원래 색으로 보이며 수집 여부는 별도로 판정합니다.

## 구조

- `apps/web/src`: 탐색·주머니·작업실·모빌·전시 UI 및 Three.js 모델
- `packages/contracts`: 체험 데이터 타입·검증·수집 규칙과 테스트
- `docs`: 웹 방향의 개발 범위와 단계
- `.openai/hosting.json`: 비공개 Sites 배포 설정

## 검증

자동 테스트: 중복 수집 방지, 수집 순서 유지, 잘못된 저장 데이터 복구, 미수집 조각 배치 제외, 블록 상한·쌓기·칠하기·삭제, 사진 부조, GPS 판정. `node scripts/check-map.mjs`로 지도 스타일을 검증합니다.
TypeScript 및 Vite production build를 수행합니다. Chrome의 400px 모바일 에뮬레이션에서 실제 서울 지도와 전체 화면 배치를 확인했습니다. 실물 휴대폰 GPS·현장 방문 검수는 아직 필요합니다.

참조: [OpenFreeMap](https://openfreemap.org/quick_start/), [Three.js OrbitControls](https://threejs.org/docs/pages/OrbitControls), [MDN Geolocation](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation).
