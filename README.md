# AQUA · 고요한 숲

실사형 담수 어항을 꾸미고, 물고기가 그 공간에서 살아가는 모습을 감상하는 데스크톱 웹 게임.

**현재 단계**  [M0 · P-001 Vite 초기화](tasks/prototype/M0.md)를 완료했다. React 진입점과 개발·검사 환경을 구성했다. 다음 작업은 P-002 Canvas와 디버그 환경이다.

## 처음 시작하기

이 문서와 [AGENTS.md](AGENTS.md)가 있는 루트에서 실행한다. 검증 환경은 Node.js 26.12.0, npm 11.20.0이다.

```sh
npm ci
npm run dev
```

[개발 서버](http://127.0.0.1:5173/)에서 React 진입점을 확인한다. 3D 테스트 장면은 P-002에서 추가한다.

## 검사

```sh
npm run typecheck
npm run lint
npm run test
npm run build
```

빌드 결과를 직접 보려면 `npm run preview`를 실행한다. Playwright 브라우저 검사는 P-002에서 장면과 함께 추가한다.

Vite와 React 플러그인은 개발 서버와 빌드를, React와 React DOM은 화면 출력을 담당한다. Three.js와 React Three Fiber는 3D 출력용, Drei는 R3F 보조 구성요소 모음으로 설치했다. TypeScript와 타입 선언은 정적 검사에, ESLint와 TypeScript·React Hooks 규칙은 코드 검사에 사용한다. Vitest는 장면 맞춤 계산을, Playwright는 브라우저 출력을 검증한다.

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
