---
modelId: EG-dolphin
revision: v02
guide: discoveries@1.1
---

# 돌고래 · v02

지도 등록 개체는 반포한강공원 앞 한강의 ‘한강 돌고래’이며 위치는 위도 37.5182, 경도 126.9994다. 장소는 기존 지도 등록부를 따른다. 이번 비교 범위는 몸체와 관절의 2초 동작이다. [장소·지면·발견 개체 등록부](../../../apps/web/src/mapEggs.ts)

기존 몸체는 animalFigure('dolphin', 'map')으로 내보낸 v01 스냅샷이다. v02에서는 animalFigure('dolphin', 'study')를 사용했다. 가늘어진 꼬리 뒤로 수평 꼬리지느러미가 벌어집니다. 두 눈에는 밝은 사각 바탕과 코 방향으로 옮긴 어두운 동공을 썼다. 기존 몸통의 색면과 종별 관절 위치를 유지했다. 식별점은 지침의 축소 화면과 확대 얼굴 관찰을 기준으로 골랐다. [제작 지침의 참고 화면](../animals-and-easter-eggs.md) · [부품 정의](../../../apps/web/src/animalFigures.ts)

생성기의 cycle()이 두 버전에 동일한 관절 트랙을 기록한다. 완성된 두 GLB를 읽어 트랙 이름을 대조하고 0, 0.5, 1.0, 1.5, 1.999초에서 메시의 관절 회전과 유효한 형상 범위를 확인했다. 평면 상자의 중복 정점은 위치·법선·색이 같은 경우만 공유했다. 인덱스로 복원한 모든 꼭짓점의 세 속성 차이가 0.000001 미만인지 검사한 뒤, GLB에서 면으로부터 계산할 수 있는 평면 법선 스트림을 생략했다. 판정은 관절 보존과 모델 파일 경량화에 대해 충족이다.

## 용량 검수

| 단계 | GLB 바이트 | gzip 바이트 (레벨 9) | 삼각형 | 메시 |
| --- | ---: | ---: | ---: | ---: |
| v01 비교 기준 | 21100 | 2545 | 168 | 2 |
| v02 최적화 전 | 23696 | 2687 | 192 | 2 |
| v02 최종 | 13280 | 2854 | 192 | 2 |

기준 버전 대비 gzip은 309바이트 늘었다. 정점과 인덱스를 따로 저장하면 GLB 원본은 작아져도 gzip이 찾는 반복 패턴이 달라진다. 표는 최종 파일을 같은 설정으로 압축한 결과다. 기준 GLB의 SHA-256은 `4bad481480f58ab150c97a56a58c2f74b53357ab45a7166941e89e110c2f046a`다.

[버전 선택·회전 비교](https://corearc.kr/pockettecture/studies/model-rules/compare#EG-dolphin) · [완성 GLB](../../../apps/web/public/studies/model-rules/models/EG-dolphin_v02.glb) · [생성기](../../../scripts/build-model-comparison.mjs) · [GLB 형상 재검수](../../../scripts/check-model-comparison.mjs)
