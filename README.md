# AQUA · 고요한 숲

실사형 담수 어항을 꾸미고, 물고기가 그 공간에서 살아가는 모습을 감상하는 데스크톱 웹 게임.

**현재 단계**  [M7 · P-020의 10분 관찰 결과](qa/acceptance.md)에 따라 MVP 진입 판정을 보류했다. 최종 에셋의 감상 검토와 [P-019 기준 장치 60분 실측](qa/performance.md)이 남았다. 이와 독립적으로 [E01 어항 도메인](tasks/mvp/E01.md), [E02 편집](tasks/mvp/E02.md), [E03-01 카탈로그](tasks/mvp/E03.md)를 구현했다. 진행표상 다음 작업은 [E03-02 개체 상태](tasks/mvp/E03.md)다.

[정면 장면](qa/captures/p018-1280x720.png)에서 네온테트라 10마리가 돌과 유목 사이를 헤엄치고 수초 84포기가 물결을 따라 흔들린다. [10초 영상](qa/captures/p013-sway.webm)에서 전경과 후경 수초의 움직임을 비교할 수 있다. 수조 내부 폭·깊이·높이는 60×30×36cm, 수위는 33cm다.

seed 42로 [배치](src/presets/quietForestModels.ts)와 [군집의 초기 위치와 위상](src/application/swimPreview.ts)을 재현한다. [군집 규칙](src/domain/fish/steering.ts)과 [장애물 회피](src/domain/fish/avoidance.ts)는 초당 30회 계산한다.

저장 검증과 편집, 장면 구성에 같은 [모델 카탈로그](src/presets/quietForestModels.ts)를 쓴다. 등록 ID 8개 중 [GLB 6종](qa/assets.md)은 직접 제작한 시제품이다. 구피와 코리도라스는 저장 계약에서만 지원한다. 장면에서 파일을 불러오지 못하면 해당 종류만 임시 형상으로 바뀌며 브라우저 콘솔에서 모델 ID와 원인을 확인할 수 있다.

## 처음 시작하기

이 문서와 [AGENTS.md](AGENTS.md)가 있는 루트에서 실행한다. 검증 환경은 Node.js 26.12.0, npm 11.20.0이다.

```sh
npm ci
npm run dev
```

[기본 화면](http://127.0.0.1:5173/)은 고요한 숲으로 시작한다. 창 크기를 바꿔도 수조 전체와 받침대가 보인다. 감상 중에는 드래그해도 정면 시점이 유지된다. 탭을 숨기면 렌더 요청과 유영이 멈춘다. 돌아오면 물결과 수초, 물고기가 마지막으로 보인 위치에서 이어 움직인다. 숨겨진 동안의 이동은 건너뛴다.

오른쪽 아래 **편집**을 누르면 [대각선에서 본 수조](qa/captures/e0201-edit.png)가 열리고 물고기의 위치가 고정된다. 빈 곳을 왼쪽 버튼으로 드래그하면 카메라가 회전한다. 휠로 확대·축소하고 오른쪽 버튼으로 드래그해 시점을 옮긴다.

- 수조에서 대상을 직접 드래그한다. 가려진 대상은 왼쪽 위 **배치 선택**에서 고른 뒤 연두색 고리를 잡는다. 돌·유목과 지면형 수초는 지형 높이에 맞춰지고, [활착 수초](qa/captures/e0202-surface.png)는 돌이나 유목 표면에 붙는다. 드래그 중 Esc를 누르면 현재 이동만 취소한다.
- [오른쪽 속성 패널](qa/captures/e0202-wood.png)에서 15°씩 회전하거나 배율을 10%p씩 조절한다. 돌이나 유목을 복제하면 붙어 있는 수초도 복제된다. 삭제할 때는 함께 사라질 수초 목록을 먼저 확인할 수 있다.
- 왼쪽 위 [지형 브러시](qa/captures/e0203-gravel.png)를 켜고 바닥을 드래그해 높이를 바꾸거나 모래·소일·자갈을 칠한다. 반경은 10~60mm이며 기본값은 30mm다. 같은 자리를 한 획 안에서 여러 번 지나도 높이는 최대 10mm만 변한다. 지면 수초의 뿌리는 새 높이를 따르고 활착 수초는 돌이나 유목에 붙어 있다. 드래그 중 Esc를 누르면 그 획만 취소한다.
- 편집 중 돌·유목의 충돌체가 [수조를 벗어나거나](qa/captures/e0204-bounds.png), 추정 물 용량이 소진되거나, 물고기가 헤엄칠 공간이 사라지면 이유와 수정 방법이 표시된다. 초안과 선택은 그대로 유지된다. 예를 들어 고요한 숲에서 유목 1을 오른쪽으로 두 번 돌리면 앞 유리 경고가 뜨고, 왼쪽으로 한 번 돌리면 사라진다.
- 왼쪽 위 **실행 취소**와 **다시 실행** 화살표로 이번 편집의 최근 50건을 되짚을 수 있다. 드래그 한 번, 브러시 한 획, [유목과 부착 수초의 동반 삭제](qa/captures/e0205-restored.png)는 각각 한 번에 되돌린다. 되돌린 뒤 새로 변경하면 다시 실행할 이력이 사라진다.
- **적용**을 누르면 검사에 통과한 배치와 지형을 확정하고 충돌하는 물고기만 가까운 빈 곳으로 옮긴다. **취소**를 누르면 이번 초안을 버린다. 두 경우 모두 편집 이력을 닫고 이전 시간 설정과 정면 구도로 돌아가 유영이 이어진다. 적용한 내용은 현재 탭에서 새로고침하기 전까지 유지된다. 저장과 복원은 [E06](tasks/mvp/E06.md) 범위다.

고요한 숲과 [빈 어항](qa/captures/e0103-empty.png)은 같은 [세션 생성 함수](src/application/session.ts)를 사용한다. 새 세션은 게임 시각 오전 9시, 1배속으로 시작하며 자동 급여는 꺼져 있다. 개발 서버에서 [30cm 빈 어항 검사 화면](http://127.0.0.1:5173/tests/e2e/scene.html?empty)을 열 수 있다. 시작 화면에서 어항을 고르는 기능은 [E07-01](tasks/mvp/E07.md) 범위다.

오른쪽 아래 전체 화면 버튼을 누르면 [전체 화면](qa/captures/p018-fullscreen.png)으로 전환한다. 같은 버튼이나 Esc로 돌아온다. 브라우저가 전체 화면을 지원하지 않거나 요청을 거부하면 창 모드를 유지하고 3초간 안내한다.

창 모드와 전체 화면 모두 4초 동안 입력이 없으면 감상 도구가 사라진다. 포인터를 움직이거나 누르면 도구가 다시 나타난다. 키보드로도 표시할 수 있다. 숨겨진 상태에서 Tab은 첫 도구로, Shift+Tab은 마지막 도구로 이동한다. 도구에 키보드 포커스가 있으면 계속 표시한다.

오른쪽 아래에서 화면 품질을 바꿀 수 있다. 기본값은 Balanced다. Ambient는 20 FPS·0.75배, Balanced는 30 FPS·1배, High는 60 FPS·1.25배를 목표로 한다. 배율은 화면에 표시되는 CSS 너비와 높이에 각각 적용한다. 기기 픽셀 비율과 관계없이 같은 배율을 쓰며 유영 속도는 유지한다. [실측 결과](qa/performance.md)는 기기와 부하에 따라 달라질 수 있다.

처음에는 소리가 꺼져 있다. 오른쪽 아래 스피커 버튼을 누르면 잔물결과 낮은 여과기 소리가 함께 들린다. 키보드로는 Tab으로 버튼을 선택하고 Enter나 스페이스바로 켜고 끈다. 탭을 숨기면 재생이 멈추고 돌아오면 직전의 음소거 상태를 유지한다. 새로고침하면 다시 꺼진 상태로 시작한다.

개발 서버의 [렌더 통계](http://127.0.0.1:5173/?debug)는 왼쪽 위에 누적 렌더 수와 최근 최대 60초의 활성·숨김 시간 및 구간별 렌더 수를 표시한다. 활성 평균 FPS와 간격 p95(ms)는 숨김 구간을 제외한다. 마지막 렌더의 그리기 호출과 삼각형 수, 텍스처와 지오메트리 수도 함께 표시한다. 화면은 초당 한 번 갱신한다. [디버그 끄기](http://127.0.0.1:5173/?debug=off)와 기본 화면, 프로덕션에서는 통계가 나타나지 않는다.

개발 서버에서 [수초 흔들림](http://127.0.0.1:5173/?sway=off), [물고기](http://127.0.0.1:5173/?fish=off), [거리 감쇠](http://127.0.0.1:5173/?attenuation=off), [기포](http://127.0.0.1:5173/?bubbles=off), [잔물결](http://127.0.0.1:5173/?ripples=off), [카스틱](http://127.0.0.1:5173/?caustics=off)을 각각 끌 수 있다. [수초만 움직이는 화면](http://127.0.0.1:5173/?fish=off&bubbles=off&ripples=off&caustics=off)에서 잎을 관찰할 수 있다. [움직이는 요소를 모두 끄면](http://127.0.0.1:5173/?debug&fish=off&bubbles=off&ripples=off&caustics=off&sway=off) 화면이 바뀔 때만 다시 그린다.

개발 서버의 [어두운 배경](http://127.0.0.1:5173/?probe=dark)과 [밝은 배경](http://127.0.0.1:5173/?probe=light)에서 반투명 시험체를 옮길 수 있다. ←·→로 좌우 이동하고 ↑로 뒤쪽 유리, ↓로 전면 유리에 접근한다. 주소 뒤에 `&glass=off` 또는 `&water=off`를 붙여 유리와 물을 각각 숨길 수 있다. 프로덕션은 이 설정을 무시한다.

## 검사

```sh
npx playwright install chromium --only-shell
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
```

[저장 스키마](src/contracts/save-v1.schema.json)를 바꾸면 `npm run generate:save`로 TypeScript 타입을 갱신한다. 개발 도구인 json-schema-to-typescript가 타입을 생성하고, Ajv가 실행 시 같은 스키마로 입력을 검사한다. `npm run typecheck`는 생성 타입의 불일치도 감지한다.

`npm run test:e2e`는 프로덕션 빌드를 다시 생성하고 개발 서버(5173)와 미리보기 서버(4174)에서 Chromium으로 검사한다. 로컬에서 실행 중인 개발 서버는 재사용한다. `test-results/` 아래 환경별 폴더에 투명도 검사(`p007-*.png`), 잔물결·카스틱 비교(`p008-*.png`), 거리 감쇠·기포 비교(`p009-*.png`), 16대9·4대3·세로 창과 유영·수초 비교(`p013-*.png`) 캡처를 저장한다. 빌드 결과를 직접 보려면 `npm run preview`를 실행한다.

P-019 장시간 측정은 Chrome이 설치된 M4 16GB에서 별도로 실행한다.

```sh
AQUA_PERF=60 npm run test:e2e -- --project=production --workers=1 -g 'P-019 장시간 실측'
```

프로덕션 빌드의 Balanced 장면을 1920×1080으로 열고 2분간 예열한다. 5·15·30·60분마다 직전 60초의 렌더 결과를 콘솔과 `test-results/` 하위의 `renders.jsonl`에 기록한다. 다음 브라우저 검사에서 결과 폴더가 초기화되므로 기기·전원 정보, CPU·메모리, 에너지 영향과 발열 관찰을 함께 [측정표](qa/performance.md)에 옮긴다. `AQUA_PERF=5`는 첫 관측점까지만 실행하는 예비 검사다.

Vite와 React 플러그인은 개발 서버와 빌드를, React와 React DOM은 화면과 오류 안내를 담당한다. Zustand는 앱별로 편집 여부, 선택한 배치·브러시, 지형과 화면 품질의 변경을 React에 전달한다. Three.js와 React Three Fiber는 3D 출력에, Three.js의 OrbitControls는 편집 카메라에, Drei는 수조의 그라데이션, 정면 투시, 배경과 받침대에 사용한다. TypeScript와 타입 선언은 정적 검사에, ESLint와 TypeScript·React Hooks 규칙은 코드 검사에 사용한다. Vitest는 수조 경계, 장면 맞춤 계산과 지형 높이를, Playwright는 브라우저 출력을 검증한다.

[진행표](tasks/README.md)에서 결과와 다음 작업을 확인한다. 다음 세션에서는 [인수인계](docs/07-codex-handoff.md)의 이어가기 요청을 쓴다.

<details>
<summary>최초 M0 구현 요청문</summary>

```text
AQUA M0을 진행해줘. 루트 AGENTS.md와 tasks/prototype/M0.md를 먼저 읽고
기존 파일 및 Git 변경 사항을 보존해줘. P-001, P-002만 구현해.
Vite + React + strict TypeScript로 시작하고 R3F에서 외부 에셋 없는
테스트 장면을 그려줘. 타입 검사, 린트, 단위 테스트, 빌드, 브라우저 검증을
실제로 실행하고 실패 또는 미실행 항목을 구분해줘.
tasks/README.md에 결과와 다음 작업을 기록하고 M1 구현 전 멈춰줘.
```

</details>

## 문서 지도

| 순서 | 문서 | 결정할 때 읽을 내용 |
|---|---|---|
| 01 | [콘셉트](docs/01-game-concept.md) | 이 게임을 계속 켜 두는 이유 |
| 02 | [게임 시스템](docs/02-game-design.md) | 시간, 편집, 관리, 성장의 상호작용 |
| 03 | [아트 디렉션](docs/03-art-direction.md) | 화면과 소리, 에셋 규격 |
| 04 | [Quiet Forest](docs/04-prototype.md) | 기준 장면과 기술 검증 |
| 05 | [MVP](docs/05-mvp-scope.md) | 화면별 요구사항과 출시 범위 |
| 06 | [기술 아키텍처](docs/06-technical-architecture.md) | 도메인·렌더링·저장 경계 |
| 07 | [Codex 인수인계](docs/07-codex-handoff.md) | 작업 순서, 요청문, 완료 보고 |
| 기록 | [의사결정](docs/decisions.md) | 확정 사항과 검증할 가정 |

[저장 계약과 예제](contracts/README.md) · [품질 검증표](qa/acceptance.md) · [성능 기록](qa/performance.md) · [에셋 대장](qa/assets.md)

문서 링크는 Git 저장소와 Obsidian에서 같은 상대 경로로 열 수 있다. 게임을 옮길 때는 백업 파일을 사용한다. 브라우저 로컬 저장은 기기 간에 동기화되지 않는다.
