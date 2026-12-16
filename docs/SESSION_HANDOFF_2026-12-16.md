# 서울 지도 계절·야경 작업 기록

## 배포본 대조

배포 저장소의 `main`과 마지막 푸시 기록은 모두 `ca937e27`이다. 릴리스 표시는 `20261216-seoul-seasons-light`이며 첫 화면은 `assets/index-dnD5kdc1.js`를 불러온다. 현재 소스를 Vite의 `corearc` 모드로 다시 빌드해 JS·CSS 13개의 SHA-256을 대조했다. 모두 저장된 배포본과 일치했다. 루트와 두 개발 화면의 HTML도 같은 빌드의 진입 파일과 일치한다. 이 결과는 로컬에 보관한 배포본 기준이다.

웹과 공통 모듈 테스트 125개, TypeScript 검사, [계절 숲 v03](modeling/records/ENV-grove_v03.md)과 [수면·조명 v01](modeling/records/ENV-surface_v01.md)의 제작 기록 검사를 통과했다. 휴대폰 실기기의 렌더링 성능은 미측정이다.

```sh
node --test packages/contracts/*.test.mjs apps/web/src/*.test.mjs
node node_modules/typescript/bin/tsc -p apps/web --noEmit
node scripts/record-model.mjs --check docs/modeling/records/ENV-grove_v03.md apps/web/src/grove.ts apps/web/src/Forest.ts
node scripts/record-model.mjs --check docs/modeling/records/ENV-surface_v01.md apps/web/src/wavePattern.ts apps/web/src/naturalSurface.ts apps/web/src/cityLight.ts apps/web/src/trafficAppearance.ts apps/web/src/CityLife.ts apps/web/src/skyArt.ts apps/web/src/WeatherSky.ts apps/web/src/PlanetScene.ts
```

## 세빛섬에서 보이는 반포대교 남단

1280×800 창에서 명소 메뉴의 **세빛섬**을 선택하고 카메라를 고정한다. 맑은 낮과 밤 모두 오른쪽 상판과 강둑 사이로 물이 보인다. 세로 화면에서는 끝부분이 화면 밖으로 나간다. 로컬 비교 자료 `outputs/Seoul-light.html`의 **한강 전경 · 낮**과 **한강 전경 · 밤**에 같은 구도를 담았다. 이 파일은 Git에서 제외된다.

1. [명소 시점](../apps/web/src/MapExploration.tsx)은 경도 126.99589, 위도 37.51233, 거리 240, 고도 112, 피치 16도다.
2. [지도 교량 경로](../apps/web/src/bridgeDecks.ts)는 [수면 구간](../apps/web/src/riverChannels.json) 사이에만 육상 구간을 연결한다. PT-229에는 약 744m의 수면 구간 하나가 들어 있다. 양 끝에서 강둑 쪽으로 이어지는 구간이 없다.
3. [배경 교량 생성 코드](../apps/web/src/scenicParts.ts)는 이 구간의 양쪽 끝을 0.4m씩 넘겨 상판을 그린다. 평탄한 높이 10m를 입력하면 상판 밑면은 16.75m이고 남단에서 첫 교각까지는 약 31m다. 이 수치는 지도 모델의 계산값이다.
4. [기존 연속성 테스트](../apps/web/src/riverExploration.test.mjs)는 섬을 지나는 세 교량의 경로 내부를 검사한다. 양안의 실제 도로와 만나는 위치와 높이는 검사하지 않는다. 24개 경로 모두 수면 구간으로 시작하고 끝나지만 다른 교량의 화면에서도 틈이 보이는지는 개별 확인이 필요하다.

교량 형상과 차량 경로는 이번 점검에서 유지했다. 개정할 때는 [교량 제작 지침](modeling/buildings.md)에 따라 상·하부 교면이 양안 도로와 각각 만나는 지점을 실물 자료와 대조한다. 이후 같은 구도에서 차량의 진행 경로와 교량 조명의 끝, 강변 통로가 함께 이어지는지 확인한다.
