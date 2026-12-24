# 에셋 확보와 검수

아래 표는 준비 목록이다. 실제 모델·음원 또는 이용 권한을 확보했다는 의미는 없다. 임시 모델도 최종 파일과 구분해 기록한다.

| ID 또는 그룹 | 용도 | 확보안 | 원본·제작자 | 사용 조건·표기 | 상태 |
|---|---|---|---|---|---|
| M0 테스트 매듭·구 | 조명·렌더 검증 | 실행 시 생성 | [M0 캡처](captures/m0.png) · Three.js 기본 지오메트리 | 외부 모델·텍스처 없음 | 임시, P-003에서 교체 |
| tank, surface | 수조와 수면 | 절차 생성 | [Tank](../src/scene/Tank.tsx) · Three.js 기본 지오메트리와 Drei 그라데이션 | 외부 모델·텍스처 없음 | P-003 형상과 P-007 정면 합성 순서 확인, 유리 6mm와 재질은 시각 검증용 |
| transparency-probe | 반투명 시험체 | 실행 시 생성 | [TransparencyProbe](../src/scene/TransparencyProbe.tsx) · Three.js 구 | 외부 모델·텍스처 없음 | P-007 개발 전용, 반지름 16mm, 불투명도 72% |
| terrain | 소일 언덕·모래길 | 절차 생성 | [지형 격자](../src/presets/quietForest.ts) · [메시](../src/scene/terrainGeometry.ts) · [입자 텍스처](../src/scene/TerrainMesh.tsx) | 외부 모델·텍스처 없음 | P-005 정면 검증, 삼각형 17,152개와 256×256 텍스처 1장 |
| rock-a, wood-a | 돌·유목 | 절차 제작 GLB | AQUA · Codex | 외부 모델·텍스처 없음 | P-006 시제품, 최종 검수 대기 |
| carpet-a, stem-a, anubias-a | 수초 3종 | 절차 제작 GLB | AQUA · Codex | 외부 모델·텍스처 없음 | P-006 시제품에 [E03-04 성장 표현](captures/e0304-growth.webm)과 [단계별 수류](../src/scene/plants/sway.ts) 적용, 최종 검수 대기 |
| 로딩 실패 시 대체 형상 | 누락된 모델 표시 | 실행 시 생성 | [모델 로더](../src/scene/models.ts) · Three.js 기본 지오메트리 | 외부 모델·텍스처 없음 | 임시, 콘솔에 해당 ID와 원인 기록 |
| neon-tetra | 유영 | 절차 제작 GLB | AQUA · Codex [네온테트라](../public/assets/models/neon-tetra.glb) | 외부 모델·텍스처 없음 | P-010 시제품, 몸통·지느러미 공통 정점 변형, 최종 검수 대기 |
| guppy, corydoras | 상층 유영·바닥 탐색 | 절차 제작 GLB | AQUA · Codex [구피와 코리도라스](captures/e0303-models.png) | 외부 모델·텍스처 없음 | E03-03 시제품, 최종 검수 대기 |
| studio | 무한 배경·받침대·접촉 그림자 | 절차 생성 | [Studio](../src/scene/Studio.tsx) · Three.js와 Drei | 외부 모델·텍스처 없음 | P-004 정면 구도 확인, 그림자는 정적 표현 |
| ripples, caustics | 수면 반사·바닥 빛무늬 | 절차 생성 | AQUA · Codex [파형과 투영](../src/scene/water/shaders.ts) · [빛무늬](../src/scene/water/caustics.ts) | 외부 입력 파일·후처리 없음 | P-008 수면 노멀과 256×256 단일 채널 텍스처 1장, 수심에 따라 대비 감소 |
| bubbles | 양쪽에서 올라오는 공기방울 | 실행 시 생성 | AQUA · Codex [기포 표면](../src/scene/water/Bubbles.tsx) · [상승 경로](../src/scene/water/bubbleMotion.ts) | 외부 입력 파일·후처리 없음 | P-009 정면용 평면 20개가 64×64 텍스처 1장과 재질을 공유 |
| water, filter | 환경음 | 실행 시 합성 | AQUA · Codex [수면·여과기 루프](../src/scene/audio/loops.ts) | 외부 음원·표기 대상 없음 | P-014 재생·정지 확인, 장시간 청취 검수 대기 |

한 개의 파일마다 원본 주소·취득일·라이선스 근거·필요한 표기·변경 내역·배포 경로를 적는다. AI 보조 제작은 도구, 입력 자료의 출처와 후처리도 기록한다. 외부 공개 전 게임 포함 배포와 웹에서의 파일 제공 조건을 확인한다.

각 모델의 단위·축·원점, 충돌체, 수중 부피 추정, 부착 가능 표면, 삼각형 수와 텍스처 크기, 애니메이션 방향을 기록한다. 미확인 에셋은 교체하거나 배포에서 제외한다. [표현 기준](../docs/03-art-direction.md)을 함께 확인한다.

## P-006 시제품 · 2026-12-17

[Quiet Forest](../docs/04-prototype.md)와 [아트 디렉션](../docs/03-art-direction.md)을 바탕으로 Codex가 Python 표준 라이브러리로 형상·법선·정점 색을 생성해 GLB로 저장했다. 외부 입력 파일이나 제3자 표기 대상은 없다. 아래 원본을 별도 변환 없이 [카탈로그](../src/presets/quietForestModels.ts)의 `/assets/models/` 경로로 제공한다. 프로젝트 내부 검증용이며 외부 배포 검수는 보류한다.

| 현재 파일 | P-006 당시 삼각형 수 | 배치 수 | 제작 내용과 부착 위치 |
|---|---:|---:|---|
| [rock-a.glb](../public/assets/models/rock-a.glb) | 2,604 | 8 | 암석의 층리와 불규칙한 면을 생성했다. 큰 돌 앞면에 활착 수초 2포기를 붙였다. |
| [wood-a.glb](../public/assets/models/wood-a.glb) | 4,916 | 1 | 굽은 줄기와 가지에 수피 명암을 입혔다. 줄기 앞쪽 3곳에 수초를 붙였다. 일부 분기점에 경계가 보인다. |
| [carpet-a.glb](../public/assets/models/carpet-a.glb) | 508 | 40 | 짧은 잎을 모아 소일 전경과 길 가장자리에 심었다. |
| [stem-a.glb](../public/assets/models/stem-a.glb) | 1,122 | 39 | 한 다발에 여러 줄기와 잎을 두고 후경과 측면에 심었다. |
| [anubias-a.glb](../public/assets/models/anubias-a.glb) | 1,456 | 5 | 넓은 잎과 잎자루를 생성했다. 뿌리 원점을 돌·유목의 로컬 좌표에 맞췄다. |

모두 m 단위, Y 위, +Z 정면이다. 원점은 돌·유목의 지면 접점 부근 또는 수초의 뿌리다. P-006 원본은 모델마다 정적 메시와 재질이 하나씩 있으며 별도 텍스처와 애니메이션은 없다. 실제 정점의 수조 경계를 검사했다. 돌·유목의 수중 부피는 E02-04에서 추정했다. 수초 3종의 현재 파일은 E03-04에서 성장 형태를 추가했다.

## P-010 네온테트라 시제품 · 2026-12-18

Codex가 [아트 디렉션](../docs/03-art-direction.md)을 바탕으로 Python 표준 라이브러리로 형상·노멀·정점 색을 생성했다. 외부 입력 파일이나 제3자 표기 대상은 없다. 생성한 [GLB 원본](../public/assets/models/neon-tetra.glb)을 별도 변환 없이 `/assets/models/neon-tetra.glb`에서 로드한다. 외부 배포와 최종 실사 품질은 검수 대기다.

길이 37mm, 몸 중심 원점, +X가 입, Y가 위, +Z가 관찰자 방향이다. 불투명 몸통 2,770개와 반투명 양면 지느러미 1,112개로 총 3,882개 삼각형을 사용한다. 꼬리 기부는 몸통과 X축으로 약 1mm 겹친다. 별도 텍스처와 내장 애니메이션 없이 [정점 셰이더](../src/scene/fish/schoolMesh.ts)에서 두 메시를 함께 변형한다. 10마리가 지오메트리와 재질 두 쌍을 공유한다.

## P-012 충돌체 · 2026-12-18

[돌·유목의 로컬 충돌체](../src/presets/quietForestModels.ts)는 기존 GLB에서 산출했다. 돌은 반지름 56mm의 구 1개, 유목은 가지와 뿌리를 따라 반지름 16~37mm의 구 26개를 썼다. 배치의 회전·위치·배율을 반영한 구 34개가 돌 8개와 유목 1개의 삼각형 25,748개를 모두 감싸는지 [검사](../src/app/scenery.test.ts)했다. 구가 표면보다 튀어나온 부분에서는 통로가 좁아진다. 수초에는 충돌체가 없다.

네온테트라는 꼬리의 최대 진폭 4.45mm와 회전 지연에 따른 변위 3.5mm를 합쳐도 반지름 22mm 안에 몸통과 지느러미가 들어오는지 [검사](../src/app/swim.test.ts)했다. GLB 또는 꼬리 변형을 변경하면 다시 확인한다.

## P-013 수초 변형 · 2026-12-18

기존 GLB 원본을 유지했다. 세 모델의 로컬 Y축에서 뿌리 기준은 0이고 잎 끝의 최고 높이는 전경 24mm, 활착 46mm, 후경 159mm다. [변형 가중치와 기울기](../src/scene/plants/sway.ts)를 로딩 시 모델별로 한 번 계산한다. 지면 아래와 부착점은 고정하고 잎 끝은 수류를 따라 휜다. 모델 교체 시 뿌리 원점과 축, [실제 정점 가중치](../src/app/scenery.test.ts)를 다시 확인한다.

## P-014 환경음 · 2026-12-18

Codex가 [사운드 기준](../docs/03-art-direction.md)에 맞춰 TypeScript로 작성한 합성 원본이다. seed 42로 생성한 잡음의 주파수 대역을 좁힌 뒤 수면에는 짧은 기포 공명을, 여과기에는 60·120Hz 모터음을 더했다. 반복 경계에서도 잡음 필터와 기포의 파형이 이어진다. 녹음·외부 샘플·별도 후처리는 없으며 앱 코드에 포함된다.

처음 소리를 켤 때 24kHz 모노 PCM 두 개를 생성한다. 수면 11초와 여과기 7초를 [Web Audio](../src/scene/audio/ambience.ts)로 함께 반복한다. [경계와 진폭 검사](../src/scene/audio/loops.test.ts)를 통과했다. 이어폰·스피커에서 반복 피로와 음색은 검수 대기다.

## E02-04 돌·유목 부피 · 2026-12-22

P-006 원본의 각 삼각형과 원점으로 이루어진 사면체의 부호 있는 부피를 합산했다. 기본 배율에서 돌은 0.303252L, 유목은 0.426277L다. [메타데이터](../src/presets/quietForestModels.ts)에 이 값을 두고 배율의 세제곱을 곱한 뒤 P-012 충돌 구체의 부피에 비례해 나눈다. [실제 배치의 GLB 검사](../src/app/scenery.test.ts)에서 구체에 나눈 값의 합과 월드 좌표에서 계산한 모델 부피를 대조한다.

[배치 검사](../src/domain/tank/layout.ts)는 각 구체가 수면 아래 잠긴 비율만큼 물 용량에서 뺀다. 자연물끼리 또는 바닥재와 겹친 부분을 중복 차감할 수 있고 재료의 기공은 반영하지 않는다. GLB를 교체하면 충돌 구체와 추정 부피를 함께 다시 산정한다.

## E03-01 카탈로그 출처 검토 · 2026-12-22

[카탈로그](../src/presets/quietForestModels.ts)에 등록한 8개 ID 중 당시 빌드에 포함된 GLB 6종의 출처를 확인했다. 위 P-006과 P-010의 제작 기록, 최초 등록본, GLB 내부 제작 정보와 빌드 결과를 대조했다.

| 모델 ID | 최초 등록 | GLB 제작 정보 | 확인 결과 |
|---|---|---|---|
| rock-a, wood-a | `fdae14f` | AQUA Quiet Forest · original procedural prototype | 원본과 동일 |
| carpet-a, stem-a, anubias-a | `fdae14f` | AQUA procedural botanicals | 원본과 동일 |
| neon-tetra | `74a0a55` | AQUA Quiet Forest · original neon tetra prototype | 원본과 동일 |

6종 모두 자체 절차 제작한 시제품이다. 각 파일에 버퍼가 하나씩 내장되어 있고 외부 버퍼·이미지 참조가 없다. 제작 기록상 제3자 표기 대상이 없다. [등록 경로 검사](../src/app/catalog.test.ts)에서 제공 파일과 모델 목록을 대조한다.

이때 구피와 코리도라스는 SaveV1의 어종 ID만 등록했다. 추가·교체 모델의 출처와 사용 조건은 도입 시 다시 검토한다.

## E03-03 구피와 코리도라스 시제품 · 2026-12-23

Codex가 [아트 디렉션](../docs/03-art-direction.md)과 [초기 어종 목록](../docs/05-mvp-scope.md)을 바탕으로 Python 표준 라이브러리로 형상·법선·정점 색을 생성했다. [측면과 사선](captures/e0303-models.png), [수조 정면](captures/e0303-mixed.png)에서 지느러미 연결과 무늬를 확인하고 색 대비를 조정했다. 외부 입력 파일이나 제3자 표기 대상은 없다. 아래 원본을 별도 변환 없이 `/assets/models/`에서 제공한다. 프로젝트 내부 검증용이며 외부 배포와 최종 실사 품질 판정은 보류한다.

| 원본 | 길이 | 몸통·지느러미 삼각형 수 | 최대 변형을 포함한 반경 상한 | 특징 |
|---|---:|---:|---:|---|
| [guppy.glb](../public/assets/models/guppy.glb) | 35.11mm | 2,916 + 1,288 | 20.25mm | 주황색 부채꼴 꼬리와 푸른 옆면 |
| [corydoras.glb](../public/assets/models/corydoras.glb) | 37.41mm | 3,136 + 1,192 | 21.79mm | 눈과 꼬리 기부의 검은 띠, 입 아래 수염 세 쌍 |

두 모델 모두 m 단위, 몸 중심 원점, +X가 입, Y가 위, +Z가 관찰자 방향이다. 텍스처와 내장 애니메이션 없이 네온테트라와 같은 방식으로 몸통과 지느러미를 함께 변형한다. [공통 반경 22mm 검사](../src/app/swim.test.ts)에서 꼬리 진폭과 선회 변위를 합산하고 표의 반경 상한은 0.01mm 단위로 올림했다. 물고기는 부착면과 수중 부피 차감 대상에서 제외한다.

## E03-04 수초 성장 형태 · 2026-12-24

AQUA · Codex가 직접 만든 P-006 수초 3종(`fdae14f`)을 바탕으로 Python 표준 라이브러리로 정점·법선의 상대 변위를 생성했다. 같은 GLB에 어린 잎과 성숙한 잎을 모프 타깃 `young`과 `mature`로 넣었다. 각 파일은 메시와 재질 각 하나, 내장 버퍼 하나를 사용한다. 외부 입력 파일·텍스처·시간 애니메이션과 제3자 표기 대상은 없다. 프로젝트 내부 검증용 시제품이며 최종 실사 품질과 외부 배포 검수는 남아 있다.

| 모델 | 삼각형 수 | 잎 수(0 → 0.5 → 1) | 배율 1에서 뿌리 기준 높이(mm) |
|---|---:|---:|---:|
| [전경](../public/assets/models/carpet-a.glb) | 620 | 45 → 66 → 80 | 14.73 → 24.00 → 25.74 |
| [줄기](../public/assets/models/stem-a.glb) | 1,330 | 71 → 102 → 128 | 89.04 → 159.00 → 184.44 |
| [활착](../public/assets/models/anubias-a.glb) | 1,496 | 8 → 14 → 16 | 28.06 → 46.00 → 47.79 |

잎 수는 각 단계에서 펼쳐진 잎을 센 값이다. [기본 형태](captures/e0304-middle.png)에서 추가 잎은 면적이 0이 되도록 접어 두고, 성장도에 따라 [어린 형태](captures/e0304-young.png) 또는 [성숙한 형태](captures/e0304-mature.png)로 [보간](../src/scene/modelPlacement.ts)한다. m 단위와 축, 뿌리 원점, 기존 정점·법선·색상·UV와 기존 삼각형 순서를 유지했다. 지면형은 지형, 활착형은 돌·유목의 로컬 좌표를 따르며 별도 충돌체나 부피 차감은 없다. 교체할 때 [성장 형태·수류·경계 검사](../src/app/scenery.test.ts)를 다시 실행한다.
