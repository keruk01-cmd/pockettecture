POCKETTECTURE — SEOUL FIVE / v01
서울 건축 수집품 복셀 스타일 시안 5종

005 서울도서관: 중앙 시계, 대칭 날개, 녹청색 지붕, 전면 계단.
006 서울시청 신청사: 앞으로 기운 유리 외피, 계단식 곡면, 하부 그늘.
007 DDP: 은빛 비정형 매스, 들린 하부, 관통하는 보행 틈.
024 남산서울타워: 남산 지형, 타워 축, 전망대, 안테나.
028 롯데월드타워: 좁아지는 몸체, 세로 입면, 열린 정상부.

파일
- *.glb: 색상과 재질이 내장된 glTF 2.0 메시. building/site/landscape 세 그룹.
- *.png: 위 GLB와 같은 복셀 형상에서 제작한 등각 시안 이미지.
- *.voxels.json: 정수 격자의 복셀 원본. cells의 x/y/z/color/part와 pitch를 포함.
- manifest.json: 자산 ID, 파일명, 복셀 수, 면 수, 팔레트, 설계상 크기.
- Seoul_Five_Overview.png: 5종 비교 이미지.
- Seoul_Five_ContactSheet.svg: 한국어 제목이 있는 비교 보드.
- source/: 재생성 스크립트. Node.js에서 build-seoul-studies.mjs 실행.

제작 기준
실측 복원이 아닌 실루엣·색상·픽셀 크기 검토용 1차 디자인 시안이다.
각 건물은 별도로 화면에 맞춰 확대되므로 이미지에서 건물 간 높이를 비교하면 안 된다.
GLB 좌표는 미터 단위이며 Y가 위, +Z가 주 정면이다. 받침 중심의 바닥 높이는 Y=0.
복셀 크기(pitch)는 건물별로 다르며 추후 실측/도면 확인으로 조정할 수 있다.
색상은 사진 텍스처 없이 정점 색상으로 저장했다. 건물·받침·조경을 독립 노드로 분리했다.
현재 앱의 소형 블록 편집기 제한과는 별개인 GLB 자산이다. 지도 수집 지점에는 아직 등록하지 않았다.
픽셀 곡면과 빈 공간 표현 검토 후 100종의 공통 축척·팔레트·디테일 기준을 확정한다.

참고
- 사용자 제공: POCKETTECTURE_Seoul_100.md, 2026-12-07 v0.1.
- 서울도서관/신청사 외관 참고:
  https://commons.wikimedia.org/wiki/File:Seoul_Metropolitan_Library_and_Seoul_City_Hall.JPG
사진 파일을 재배포하거나 모델의 텍스처로 사용하지 않았다.

검증
GLTFLoader로 5개 GLB 재로딩, 노드 분리, 경계 크기, 삼각형 방향, 복셀 중복 검사.
PNG 5장의 실제 형상을 개별 확인했다. 갤러리는 로컬 앱의 ?study=seoul-five 경로.
