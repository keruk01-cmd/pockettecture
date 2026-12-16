# 서울 지도 배포 및 인수인계 · 2026-12-16

## 공개 지도

[서울 지도](https://corearc.kr/pockettecture/)의 마지막 검증 버전은 배포 저장소 `corearc_web`의 [6c946bc](https://github.com/keruk01-cmd/corearc_web/commit/6c946bc)다. 응답 헤더 `X-Pockettecture-Release` 값은 `20261216-seoul-night-focus`이고 진입 파일은 `assets/index-W08Lbgo7.js`다. JS·CSS 13개의 SHA-256을 배포 파일과 대조했다. 이 소스 저장소와 공개 사이트 배포 저장소의 커밋은 별도로 관리한다.

| 배포 커밋 | 반영 내용 | 검수 기록 |
| --- | --- | --- |
| `6c946bc` | 수집 건물, 건물 묶음, 동물과 이스터에그에 야간 보조광을 적용했다. | [야간 전후 비교](modeling/records/ENV-surface_v05.md) |
| `623a606` | 지구본 구름을 지형 좌표에 고정했다. 서울 안쪽 구름띠의 불투명도를 기존의 17%로 낮췄다. | [구름과 경계](modeling/records/ENV-surface_v04.md) |
| `4a1df72` | GPS 수신 전 캐릭터를 숨겼다. 지구본에서 강수를 멈추고 지도 건물 크기와 순차 등장을 조정했다. | [줌과 날씨](modeling/records/ENV-surface_v03.md) |
| `6922f37` | 위치 권한 재사용, 해와 달 찾기, 캐릭터 조명과 중거리 숲을 반영했다. | [조명과 GPS](modeling/records/ENV-surface_v02.md) · [숲](modeling/records/ENV-grove_v04.md) |
| `ca937e27` | 계절, 강물과 야간 조명을 반영했다. | [계절 숲](modeling/records/ENV-grove_v03.md) · [수면과 조명](modeling/records/ENV-surface_v01.md) |

## 화면 비교

왼쪽 위 날씨 메뉴에서 **밤**을 고른다. 배경 창과 도로 밝기를 유지하면서 한강괴물의 눈과 등, 꼬리가 구분되는지 본다.

| 수정 전 | 수정 후 |
| --- | --- |
| ![강변 배경에 묻히는 한강괴물](media/seoul-20261216/night-before-monster.png) | ![등과 꼬리가 보이는 한강괴물](media/seoul-20261216/night-after-monster.png) |

**비**를 선택한 뒤 지구본 버튼과 직접 줌아웃을 각각 사용한다. 화면 앞의 강수가 사라지고, 지구본을 움직일 때 구름과 지형이 같은 방향으로 움직여야 한다. 거리로 돌아오면 선택한 날씨가 다시 보인다.

| 서울 도심 | 동쪽 경계 |
| --- | --- |
| ![건물이 보이는 도심](media/seoul-20261216/anchored-seoul.png) | ![서울 밖을 가리는 경계 구름](media/seoul-20261216/anchored-east.png) |

## 검증과 남은 일 · 2026-12-17

[제작 지침 통합](modeling/revision-plan.md) 이후 다시 빌드한 JS·CSS 13개는 위 배포본과 일치했다. 제작 기록 242건은 지침 원문과 제작 메모의 해시를 확인했다.

- 웹·공통 모듈 139개와 제작 기록 5개 테스트, 지도 스타일 검사, TypeScript 검사 및 Vite 빌드를 확인했다. 아래 명령은 저장소 루트에서 실행한다.
- Chrome에서 모의 GPS로 서울 위치를 확인했다. GPS가 없거나 서울 밖이면 캐릭터가 없어야 한다. 브라우저가 권한을 유지하고 사용자가 GPS를 끄지 않았을 때만 자동 연결한다. 실기기 위치 정확도와 렌더링 성능은 미측정이다.
- 절차형 모델 기록은 제작 당시의 소스 전체를 해시한다. 이후 같은 소스가 바뀐 이전 개정은 당시 파일과 대조한다. 아래에는 현재 소스와 일치하는 검사 명령만 적었다.

```sh
node --test packages/contracts/*.test.mjs apps/web/src/*.test.mjs scripts/record-model.test.mjs
node scripts/check-map.mjs
node node_modules/typescript/bin/tsc -p apps/web --noEmit
npm run build --workspace apps/web -- --mode corearc
node scripts/record-model.mjs --check docs/modeling/records/ENV-grove_v04.md apps/web/src/grove.ts apps/web/src/Forest.ts
node scripts/record-model.mjs --check docs/modeling/records/ENV-surface_v05.md apps/web/src/cityLight.ts apps/web/src/PlanetScene.ts
```

## 세빛섬에서 보이는 반포대교 남단

1280×800 창에서 **지도 표시 → 건축물 바로가기**를 켜고 **세빛섬**을 선택한 뒤 카메라를 고정한다. 맑은 낮과 밤 모두 오른쪽 상판과 강둑 사이로 물이 보인다. 세로 화면에서는 끝부분이 화면 밖으로 나간다. 로컬 비교 자료 `outputs/Seoul-light.html`의 **한강 전경 · 낮**과 **한강 전경 · 밤**에 같은 구도를 담았다. 이 파일은 Git에서 제외된다.

1. [건축물 시점](../apps/web/src/SeoulMap.tsx)은 경도 126.99589, 위도 37.51233, 거리 240, 고도 112, 피치 16도다.
2. [지도 교량 경로](../apps/web/src/bridgeDecks.ts)는 [수면 구간](../apps/web/src/riverChannels.json) 사이에만 육상 구간을 연결한다. PT-229에는 약 744m의 수면 구간 하나가 들어 있다. 양 끝에서 강둑 쪽으로 이어지는 구간이 없다.
3. [배경 교량 생성 코드](../apps/web/src/scenicParts.ts)는 이 구간의 양쪽 끝을 0.4m씩 넘겨 상판을 그린다. 평탄한 높이 10m를 입력하면 상판 밑면은 16.75m이고 남단에서 첫 교각까지는 약 31m다. 이 수치는 지도 모델의 계산값이다.
4. [기존 연속성 테스트](../apps/web/src/riverExploration.test.mjs)는 섬을 지나는 세 교량의 경로 내부를 검사한다. 양안의 실제 도로와 만나는 위치와 높이는 검사하지 않는다. 24개 경로 모두 수면 구간으로 시작하고 끝나지만 다른 교량의 화면에서도 틈이 보이는지는 개별 확인이 필요하다.

교량 형상과 차량 경로는 이번 점검에서 유지했다. 개정할 때는 [교량 제작 지침](modeling/buildings.md)에 따라 상·하부 교면이 양안 도로와 각각 만나는 지점을 실물 자료와 대조한다. 이후 같은 구도에서 차량의 진행 경로와 교량 조명의 끝, 강변 통로가 함께 이어지는지 확인한다.
