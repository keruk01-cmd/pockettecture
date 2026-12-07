# POCKETTECTURE

도시의 작은 건축을 발견하고 모으는 모바일 우선 웹 프로토타입.

## 실행

Node.js 24.14.0 기준, 저장소 루트에서 실행합니다.

```sh
npm ci
npm run dev
```

브라우저에서 http://127.0.0.1:5173 을 엽니다.

```sh
npm test
npm run build
node scripts/prepare-static.mjs
```

`apps/web/dist`는 Vite 빌드, 루트 `dist`는 Sites 정적 배포 파일입니다. 모바일 위치 확인에는 HTTPS가 필요합니다. 로컬 호스트에서 개발할 때는 브라우저의 보안 컨텍스트 예외를 사용합니다.

## 현재 기능

- React + TypeScript + Three.js 기반 반응형 화면
- 오리지널 박스형 3D 동네, 회전·확대·축소, 건물 선택과 목록 대체 접근
- 세 가지 예제 건축: 초록 차양 가게, 붉은 벽돌집, 계단 건물
- 조각 상세, 중복 없는 체험 수집, 수집 순서대로 주머니 표시
- 브라우저 로컬 저장 및 손상된 기록 복구
- 건물 형태·이름·색을 고르는 블록 조각 작업실
- 같은 조각을 여러 번 거는 모빌, 회전·줄 길이·삭제와 자동 저장
- 수집 순서의 18초 전시 체험 및 자동 종료
- 버튼 요청 시 일회성 위치 확인, 권한 거부·시간 초과 안내

## 범위와 제한

이 버전은 **UI/UX와 3D 스타일을 확인하는 체험 프로토타입**입니다. 실제 지도나 현장 수집 서비스가 아닙니다. 사용자 위치는 동네 모델에 적용하지 않으며 서버로 보내거나 저장하지 않습니다. 체험 수집은 현장 방문이나 소유권을 인증하지 않습니다.

익명 서버 계정, Supabase, GPS 지급 트랜잭션, 운영자 검수, 사진 윤곽 돌출, 외부 장치 전시 대기열, GLB 업로드/배포는 아직 연결하지 않았습니다. 현재 브라우저 데이터를 삭제하면 주머니·작업실·모빌 기록을 복구할 수 없습니다. Sites의 비공개 접근 인증과 향후 서비스 사용자 인증은 별개입니다.

3D는 WebGL을 사용합니다. 지원하지 않는 환경에서는 안내와 CSS 조각 이미지·목록을 제공합니다. Google Fonts 로드에 실패하면 시스템 글꼴로 표시합니다. 게임 상표·캐릭터·지도·모델 에셋을 사용하지 않습니다.

## 구조

- `apps/web/src`: 탐색·주머니·작업실·모빌·전시 UI 및 Three.js 모델
- `packages/contracts`: 체험 데이터 타입·검증·수집 규칙과 테스트
- `docs`: 웹 방향의 개발 범위와 단계
- `.openai/hosting.json`: 비공개 Sites 배포 설정

## 검증

자동 테스트: 중복 지급 방지, 수집 순서 유지, 잘못된 저장 데이터 복구, 미수집 조각 배치 제외.
TypeScript 및 Vite production build를 수행합니다. 현 환경에서 브라우저 제어 호스트를 사용할 수 없어 시각·터치 검증은 별도 수행이 필요합니다.

참조: [Three.js OrbitControls](https://threejs.org/docs/pages/OrbitControls), [MDN Geolocation](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation).
