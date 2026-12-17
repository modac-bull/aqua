# AQUA v0.1 · 06 기술 아키텍처

> **핵심 결정**  어항 한 개의 확정 상태는 `AquariumSession`이 소유한다. 게임 규칙은 순수 TypeScript 함수로 실행하고, React Three Fiber(R3F)는 결과를 그린다. 저장·내보내기·복원은 동일한 문서 형식을 사용한다.

웹 브라우저에서 실행할 담수 수초 어항을 위한 설계안이다. Quiet Forest는 60 × 30 × 36cm 어항과 네온테트라 10마리로 구성한 기준 장면이다. 실제 구현과 기기 성능은 아직 검증하지 않았다. 30·90cm의 세부 치수, 수치 한도와 틱 주기는 1차 제안이다.

## 1. 변경이 흘러가는 경로

```text
편집 패널 / 3D 포인터 / 관리 패널
               │  사용자 의도와 값
               ▼
       AquariumSession ──── domain 함수 호출 ────► 다음 확정 상태
               │                               │
               ├── UI 요약 ──────► Zustand ───► React
               ├── 장면 변경 ────► R3F 배치, 충돌체 갱신
               ├── 유영 버퍼 ────► 보간, 메시 변환, 셰이더
               └── 저장 문서 ────► 저장 큐 ────► IndexedDB
```

이 그림의 화살표는 실행 중 데이터 흐름이다. 소스 코드의 import 방향은 10절에서 제한한다.

**예시**  사용자가 유목을 옮기면 뷰포트에서 포인터 좌표를 3D 좌표로 변환한다. 드래그 동안 임시 미리보기를 보여주고 손을 놓는 순간 명령 하나를 기록한다. 적용하면 붙어 있던 수초의 월드 위치, 장애물, 물 용량을 다시 계산한다. 물고기는 충돌하는 개체만 가까운 유효 위치로 옮긴다. 새 조건은 다음 생태계 계산부터 반영한다. 저장이 실패해도 메모리의 변경을 유지하고 재시도와 JSON 백업을 제공한다.

## 2. 상태 소유권과 수명

| 소유자 | 보관하는 값 | 갱신과 복원 |
|---|---|---|
| Session.world | 탱크, 지형, 배치, 개체 생체값, 조명·급여 정책, 생태계, 게임 시각 | 확정 시 교체하고 저장한다 |
| Session.edit | 시작 상태, 작업 초안, 과거·미래 명령 | 편집 진입부터 적용·취소까지 메모리에서만 유지한다 |
| Session.motion | 유영 위치와 속도, 전·현재 틱 버퍼 | 30Hz, 복원 시 개체 ID와 seed로 안전한 위치에 재생성한다 |
| Zustand | 화면, 선택, 패널, 품질, 음소거, 저장 상태와 요약 | 변경 시 또는 초당 2회 이내에 발행한다. 품질·음소거만 별도 설정으로 저장한다 |
| R3F / Three.js | 카메라, 메시, 재질, 텍스처, 셰이더 값 | 씬 수명에 맞춰 생성·해제한다 |
| IndexedDB | 확정 문서와 직전 복구본, 저장 순번 | 저장 성공 시점의 체크포인트다 |

같은 어항을 두 개의 store에서 수정하지 않는다. Session은 앱을 시작할 때 한 번 만든다. Canvas 재생성이나 설정 변경으로 새 어항을 생성하지 않는다. 지형·배치·생체값을 나눠 변경된 가지에만 새 참조를 할당한다. 렌더러가 읽는 유영 버퍼는 매 틱 재사용한다.

## 3. 도메인과 데이터 계약

### 저장 문서 SaveV1

묶음의 `contracts/save-v1.schema.json`은 JSON Schema 2020-12 기준이다. `contracts/fixtures/quiet-forest.v1.json`은 계약 검사용 소형 예제다. 실제 GLB의 크기·충돌체·부착면은 에셋 통합 때 확인한다. 스키마에서 TS 타입을 생성하고 CI에서 재생성 차이를 검사한다. 실행 시점에는 동일 스키마로 외부 입력을 검증한다. 아래 코드는 코드 생성 이후를 가정한 경계 예시다.

```ts
import type { SaveV1 } from './generated/save-v1'

type World = Pick<SaveV1, 'tank' | 'clock' | 'ecosystem' | 'care'>
type Catalog = ReadonlyMap<string, AssetSpec>
type AssetSpec = {
  kind: 'rock' | 'wood' | 'plant' | 'fish'
  displacementL: number
  attachment?: 'ground' | 'surface'
}
type Checkpoint = { payload: SaveV1; editing: boolean }
type SaveRecord = Checkpoint & { revision: number }
type CommitResult = { ok: true; revision: number } | { ok: false; reason: 'conflict' | 'quota' | 'io' }
interface SaveRepository {
  read(slot: 'current' | 'previous'): Promise<SaveRecord | undefined>
  commit(expectedRevision: number, next: Checkpoint): Promise<CommitResult>
}
```

| 필드 | 단위와 규칙 |
|---|---|
| schemaVersion / catalogVersion | 저장 문서의 구조와 에셋·어종 ID 목록을 각각 버전 관리한다 |
| asOfUnixMs | 이 상태에 반영된 현실 시간의 경계. 디스크 쓰기 완료 시각과 구분한다 |
| clock | 어항의 첫 자정부터 경과한 정수 초, 0~999ms 잔여량, 배속, 명시적 정지, 오프라인 정책. 정지해도 배속은 유지한다 |
| tank | 고유 ID, 이름, 규격, 수위, seed, 지형, 자연물, 수초, 어류 |
| ecosystem | 수온 °C, 유기물·영양분 총량 mg, 시간당 여과 처리량. 게임 모델용 단위다 |
| care | 매일 조명 시작 분·지속 분·광량 0~1, 자동 급여 여부·하루 한 번 급여 시각 |
| revision | IndexedDB 내부 저장 순번. 가져오기 파일이 이 값을 덮어쓸 수 없다 |

**타입 경계**  MVP의 World는 SaveV1의 값 타입을 재사용하지만 저장 메타데이터에는 의존하지 않는다. 저장 구조와 계산 구조의 변경 주기가 달라지면 application에서 toSave/fromSave 매핑으로 전환한다. Session은 외부에 원본의 수정 권한을 주지 않는다. 불러온 레코드의 스키마·마이그레이션 검사는 read가 반환하기 전에 수행하고, 손상과 미지원 버전은 타입이 있는 오류로 전달한다. 복구용 원본은 infrastructure에서 별도로 읽는다.

**좌표**  1 unit = 1m, Y가 위, +Z가 관찰자 방향이다. 원점은 어항 내부 바닥 중심이다. X·Z는 각각 폭과 깊이의 절반만큼 양쪽으로 확장한다. 회전은 XYZ 라디안, 크기는 균일 배율이다. 규격의 내부 폭·깊이·높이는 nano30 300×300×300, standard60 600×300×360, wide90 900×450×450mm로 둔다. 규격은 카탈로그 한 곳에서 관리한다.

**지형**  두 배열은 동일한 행 우선 순서를 사용하고 길이는 rows × cols다. 첫 점은 좌측 뒤쪽이다. 격자 사이의 높이는 양선형 보간한다. 지면 식재는 월드 좌표를 사용하고 지형 변경 시 Y를 맞춘다. 활착 수초는 parentId로 돌·유목을 가리키고 pose는 부모 기준 로컬 좌표로 저장한다. 부모의 월드 행렬과 로컬 행렬을 곱해 표시한다.

**개체**  물고기는 speciesId, ageSec, satiety, stress를 갖는다. 수초는 assetId와 growth를 갖는다. 생체 지표는 0~1, UI는 0~100으로 표시한다. 실제 어종별 생태 상수는 별도 자료 검증 후 카탈로그에 넣는다. 수초 모양과 군집 초기 위치는 seed 및 ID로 재구성한다. 재접속 시 정확한 순간 위치까지 유지하지 않는 정책이다.

### 도메인 검증과 생태계 규칙

1. 파일 크기 상한을 먼저 확인한다. 1차 제안은 2MiB다. JSON 파싱 → 지원 버전 확인 → 해당 버전 스키마 → 마이그레이션 → 최신 스키마 → 도메인 검증 순서로 처리한다.
2. 모든 숫자의 유한성, 공백 이름, 개체 ID 중복, 참조 대상의 종류, 유효한 카탈로그 ID, 격자 길이, 수위 범위, 유효한 부착면을 확인한다. 외부 파일에서 임의의 에셋 URL을 받지 않는다.
3. 지형 높이는 수위보다 낮아야 한다. 돌·유목의 변환된 충돌체가 어항 영역을 벗어나거나 유영 공간을 모두 막으면 적용을 거부한다. GLB 로딩 전에도 사용할 수 있게 단순 충돌체와 부피를 에셋 메타데이터에 둔다. 스키마 배열 상한은 방어용이며 실제 게임의 최대 개체 수는 기기 검증 후 정한다.
4. 물 용량은 수위까지의 부피에서 지형 적분량과 수중 자연물의 추정 부피를 뺀다. 균일 확대 시 부피는 배율의 세제곱으로 변한다. 겹친 부피와 다공성 재료는 근사값이다. 0L 이하이면 적용하지 않는다.
5. 유기물·영양분은 총량으로 보관하고 농도는 실제 물 용량으로 나눈다. 지형 변경 시 총량은 보존한다. 같은 수위까지 깨끗한 물로 25% 환수하면 해당 용존 총량에 0.75를 곱한다. 수초 성장도·나이·물고기 수는 유지한다.
6. 매 생태계 틱에 예약 동작 → 유기물 유입 → 여과와 영양분 전환 → 수초 흡수·성장 → 생물 상태 순으로 갱신한다. 처리·흡수량은 보유량을 초과할 수 없다. 성장·스트레스·포만감은 범위를 제한한다. 시각 효과가 성장량의 입력으로 역류하지 않도록 광량과 수류는 공통 도메인 값에서 읽는다.
7. 먹이 동작이 확정될 때 섭취분과 잔여분을 정산한다. 화면의 먹이 입자와 물고기의 접근은 그 결과를 보여준다. 20 FPS, 60 FPS, 오프라인 계산에서도 같은 급여 결과가 나온다. 질소 순환의 초기 근사 모델로 실제 사육 적합성을 판정하지 않는다.
## 4. Game Loop와 시간 정책

| 시간 | 기준 | 사용처 |
|---|---|---|
| 활성 화면 시간 | performance.now()의 차이 | 움직임, 기포, 수면. 감상 중에도 배속을 곱하지 않는다 |
| 유영 시간 | 현실 1/30초 고정 간격 | 군집·회피·꼬리 동작. 렌더 시 직전·현재 버퍼를 보간한다 |
| 생태계 시간 | 정수 1초 단위, 1·5·10·60배 | 성장, 조명 스케줄, 포만감, 자동 급여 |
| 오프라인 경과 | Date.now()와 asOfUnixMs 차이 | 숨긴 탭과 재접속 처리에만 사용한다 |

### 한 번만 실행되는 스케줄러

R3F Canvas는 `frameloop="demand"`로 설정한다. 앱의 단일 스케줄러가 활성 상태에서 시간을 전진시키고 화면 마감 시점에 invalidate()를 요청한다. useFrame은 읽기·보간·메시 갱신만 담당한다. R3F 내부 렌더와 별도로 gl.render()를 호출하지 않는다. demand는 입력·리사이즈로도 그릴 수 있으므로 실제 렌더 호출 횟수를 측정한다. 엄격한 상한이 필요할 때만 never와 advance로 교체한다.

```text
onPulse(monotonicNow)
  activeDelta = 이번 monotonicNow - 이전 monotonicNow
  이전 시각 갱신
  숨김이면 즉시 종료
  생태계가 실행 중이면
    정수 현실 ms를 배속으로 환산해 생태계 누산기에 더함
    1,000ms 단위로 생태계 전진, 나머지는 유지
    한 번에 너무 많으면 남은 시간을 다음 작업에 이월
  감상 중이면 유영 누산기에 min(activeDelta, 100ms) 더함
    고정 간격으로 최대 3회 계산, 남은 비율로 보간
  화면 갱신 시각이면 invalidate 후 마감 시각을 목표 간격만큼 전진
  UI 요약과 저장 요청은 각자의 주기로 발행
```

- 시각은 단조 시계의 누적 정수 ms를 뺀다. 매 프레임 delta를 반올림하면 장기 오차가 누적된다. 부동소수 프레임 간격 대신 유영 누산기에 ms × 30을 넣고 1,000마다 한 번 처리할 수 있다.
- 배속·정지·편집 전환 전에 이전 정책으로 전환 시각까지 정산한다. 밀린 생태계 계산은 버리지 않는다. 처리 중에는 상태 변경과 새 저장을 잠시 대기시켜 시간 경계가 틀어지지 않게 한다.
- 자동 급여는 게임 시간 구간 (이전 시각, 다음 시각]에 포함된 예약 시각만 실행한다. 어항의 하루는 86,400초다. 자정을 넘는 조명은 하루 길이로 나눈 나머지로 판정한다.
- 성능 비용을 줄이려면 오프라인 처리부터 짧은 작업으로 분할한다. 24시간은 최대 86,400틱이다. 온라인·오프라인 모두 동일한 step 함수를 사용한다. 가속 계산을 별도로 도입할 때는 경계 이벤트를 자르고 고정 틱 결과와 비교한다.

### 상태 전환표

| 상황 | 생태계 | 유영과 렌더 | 저장·복귀 |
|---|---|---|---|
| 일반 감상 | 선택 배속 | 1배속, 목표 20/30/60 FPS | 주기 저장 |
| 명시적 일시정지 | 정지 | 유영·수면 유지 | paused 보존, 급여 등 변경은 재개 후 |
| 편집 | 일시 정지 | 자유 카메라, 개체 위치 고정 | 확정본만 유지. 적용·취소 후 원래 paused와 speed 복원 |
| 숨김 | 실시간 타이머 중지 | 유영·오디오·렌더 요청 중단 | 마지막 확정 시각 기록, 복귀 때만 정산 |
| 오프라인 복원 | 최대 24시간, 1배속 | 유영은 재생성 | freeze 또는 명시적 정지면 0초 |
| 저장 충돌 | 자동 쓰기 중지 | 현재 어항과 백업 가능 | 사용자에게 로컬 변경 내보내기와 최신본 다시 열기 제공 |

**중복 방지**  탭 숨김과 복원은 한 상태 머신에서 처리한다. 살아 있는 세션 복귀 시 해당 세션의 숨김 시각을 사용하고, 새로 시작한 경우에만 디스크의 경계 시각을 읽는다. 중복 visibilitychange/pageshow는 동일한 복귀 처리로 합친다. 복귀 작업은 한 번에 하나만 실행한다. 시간 차가 음수면 0으로 하고 이전 경계를 뒤로 옮기지 않는다. 24시간 상한을 넘어도 새 경계는 복귀 시각까지 소비한다. 명시적 정지나 freeze도 경계를 갱신한다. 시뮬레이션 결과와 새 경계를 하나의 체크포인트에 기록한다.

**편집 복구 정책**  편집 진입 시 확정본을 저장하고 내부 레코드에 임시 플래그 `editing: true`를 기록한다. 편집 중 닫으면 초안은 버리고 직전 확정본에서 멈춘 동안을 0초로 정산한다. 복원·적용·취소는 각각 새 경계와 editing=false를 함께 커밋한다. 플래그는 JSON 백업에 포함하지 않는다. 저장이 실패한 경우 마지막 성공본까지만 복원 가능하므로 경고를 유지한다.

**예제 테스트**  예제 어항은 09:59:50, 60배속이며 자동 급여는 10:00이다. 활성 화면 1초 뒤 10:00:50에 급여가 한 번 발생한다. 이때 5분간 탭을 숨기면 돌아온 시각은 10:05:50이다. 복귀 이벤트가 두 번 들어와도 같은 결과여야 한다.

## 5. 편집 명령과 Undo/Redo

작업 중인 EditDraft는 지형, 자연물, 수초, 물고기의 편집 가능한 데이터를 가진다. 원본은 참조 공유하고 변경된 배열·항목만 복제한다. 브러시의 연속 입력은 셀별 최초값과 최종값만 남긴다.

```ts
type Tank = World['tank']
type Item = Tank['hardscape'][number] | Tank['plants'][number] | Tank['fish'][number]
type Cell = { heightMm: number; substrate: Tank['terrain']['substrate'][number] }
type Patch =
  | { kind: 'item'; list: 'hardscape' | 'plants' | 'fish'; id: string
      index: number; before: Item | null; after: Item | null }
  | { kind: 'terrain'; cells: { index: number; before: Cell; after: Cell }[] }
type EditCommand = { label: string; patches: readonly Patch[] }
```

- 생성은 before=null, 삭제는 after=null이다. 항목 교체 시 목록과 데이터 형식, ID, 이전 값이 현재 초안과 일치하는지 확인한다. index는 삭제 후 순서를 복구한다. 중첩 항목은 수정 전에 복사한다.
- pointerdown에서 시작값을 읽고 이동 중에는 미리보기만 바꾼다. pointerup에서 유효하고 달라진 명령 하나를 적용한다. Escape와 pointercancel은 미리보기만 버린다.
- execute는 정방향 패치를 순서대로 적용하고 past에 추가한 뒤 future를 비운다. undo는 역순으로 before를 적용한다. redo는 같은 ID와 after를 재사용한다. 편집당 최근 50개 명령을 시작값으로 둔다.
- 유목 삭제는 부착 수초 목록을 보여주고 함께 삭제하는 단일 복합 명령으로 처리한다. 같은 목록의 삭제는 뒤 인덱스부터 처리한다. 하나라도 실패하면 전체 명령을 폐기한다.
- 적용은 초안 검증 → 충돌체·유영 가능 영역 준비 → 기존 생물 재배치 → 확정본 교체 → 저장 요청 순서다. 실패하면 초안을 유지한다. 취소는 전체 초안을 버린다. 두 경우 모두 편집 이력을 닫는다.
- 급여·환수·트리밍은 확정된 관리 동작이다. 편집 이력에 넣지 않는다. 위치 편집으로 생태계 시간이 되돌아가는 것을 막는다.

## 6. Zustand와 React 경계

`zustand/vanilla`의 createStore로 앱 인스턴스당 하나를 만든다. React는 필요한 필드만 selector로 구독한다. Canvas 외부의 패널과 내부의 3D 입력은 동일한 세션 명령을 호출한다.

| 상태 묶음 | 예시 | 갱신 경로 |
|---|---|---|
| ui | mode, panel, tool, selectedId | 사용자 조작 또는 세션 전환 |
| preferences | quality, muted, volume | 사용자 조작, 별도 설정 저장 |
| editor | canUndo, canRedo, draftDirty, validationMessage | 편집 명령 완료 후 |
| summary | timeLabel, waterScore, plantHealth, fishCount | 도메인 값에서 파생, 변경 시만 발행 |
| persistence | status, lastSavedAt, error | 저장 큐의 실제 완료·실패 |

매 프레임 React setState, Zustand setState, 전체 장면 직렬화를 호출하지 않는다. 고빈도 포인터 좌표와 기포·꼬리 변위는 ref에 유지한다. 3D 객체 목록은 편집 확정이나 구조 변경 시에만 다시 바인딩한다. React 개발 모드에서 mount → cleanup → mount를 거쳐도 스케줄러, 오디오, 구독과 이벤트 핸들러가 하나씩 남아야 한다. 공유 재질은 소유 캐시가 해제하고 개체는 자신이 생성한 개별 자원만 해제한다.
## 7. IndexedDB와 복구 경로

**DB 구조**  aqua, DB 버전 1. saves 저장소에 current·previous 키, settings 저장소에 preferences 키를 둔다. 단일 어항만 지원한다. previous는 바로 이전 정상 체크포인트로 사용한다. 편집 이력과 관계가 없다.

**저장 순서**

1. 편집 적용·관리·정지·배속 전환 직후, 변경이 있는 동안 30초 간격, 탭 숨김 시 저장을 요청한다. 종료 이벤트에 의존하지 않는다.
2. session의 변경 순번인 generation과 상태의 시간 경계를 함께 캡처한다. 진행 중인 저장은 하나로 유지하고, 일반 주기 저장은 최신 대기본 하나로 병합한다. 편집 진입·종료, 가져오기 등 순서가 중요한 저장은 병합하지 않는다.
3. 스키마 검증과 문서 준비는 트랜잭션을 열기 전에 마친다. 같은 readwrite 트랜잭션 안에서 current를 읽고 revision이 기대값과 같은지 확인한다. 첫 저장의 기대값은 0이다. 다르면 쓰기를 중단한다. 같으면 정상 current를 previous에 복사하고 새 current를 revision+1로 기록한다.
4. 쓰기 요청 하나의 성공 후에도 transaction의 complete 이벤트를 기다린다. 완료된 generation이 현재 값과 일치할 때만 저장됨으로 표시한다. 진행 중 추가 변경이 있으면 다음 저장을 시작한다.
5. quota 또는 I/O 오류 시 메모리 상태와 직전 정상본을 유지한다. 저장 실패, 재시도, 파일 내보내기를 제공한다. 충돌 시 최신 revision을 강제로 채택하고 자동 재시도하지 않는다. 다른 탭의 변경을 보호한다.

**읽기 실패**  current가 손상되면 원본을 유지하고 previous를 검증한다. 복구본 미리보기와 원본 다운로드를 제공한다. 복구를 확정할 때 손상된 current로 정상 previous를 덮어쓰지 않는다. 미래 버전은 자동 롤백 없이 업데이트 안내와 원본 다운로드만 제공한다. 데이터 없음, 권한 오류, 손상은 다른 상태로 처리한다.

**가져오기**  현재 어항을 교체하므로 파일 검증 → 미리보기·교체 확인 → 기존 정상본 백업과 새 문서 저장 → 세션 교체 순서로 실행한다. 복원한 파일의 과거 시점은 그대로 보여주고 현실 시간의 기준은 가져온 시점으로 재설정한다. 가져오기 동안 편집·관리와 자동 저장을 잠시 직렬화한다. 실패 시 기존 어항이 유지된다.

### 마이그레이션

| 버전 | 변경 예 | 담당 |
|---|---|---|
| DB version | 저장소나 인덱스 변경 | IndexedDB upgradeneeded에서 구조 변경 |
| schemaVersion | clock에 새 필드 도입 | 저장 문서 순수 변환 |
| catalogVersion | wood-a를 새 ID로 변경 | 명시적 별칭과 호환성 표 |

v0.1은 V1만 지원한다. V2가 생기면 V1 입력 검증 → migrate1to2(원본 복사) → V2 검증 → 카탈로그와 참조 검사 → 원본 백업과 새 문서 동시 커밋을 적용한다. 예컨대 V2에 시간대 offset을 추가하면 기존 게임 시각을 유지하는 기본값 0을 넣는다. 이미 V2이면 입력을 그대로 통과시킨다. 변환 중 현재 시각과 난수는 사용하지 않는다. 실패한 변환을 빈 어항으로 대체하지 않는다. 다른 탭이 업그레이드를 막으면 blocked 안내를 표시하고 기존 연결은 versionchange에서 닫는다.

## 8. Web Worker 도입 기준

MVP는 메인 스레드로 시작한다. M4 16GB, 1920×1080 CSS 뷰포트, Balanced, production 빌드에서 캔버스 실픽셀과 브라우저 버전을 함께 기록한다. 어항 10마리와 실제 출시 상한 장면을 비교한다.

| 측정 결과 | 결정 |
|---|---|
| 물·굴절·그림자를 끄거나 해상도를 낮추면 개선 | GPU 비용부터 줄인다 |
| 개체 탐색과 임시 할당이 병목 | 재사용 버퍼, 공간 분할, 계산 주기를 먼저 점검한다 |
| 위 개선 후에도 계산 p95가 5ms를 넘고 30 FPS 유지에 지장을 줌 | 측정된 병목 한 곳만 Worker로 옮겨 비교한다 |
| 24시간 복원이 50ms 이상 메인 스레드를 자주 점유 | 작은 시간 단위로 분할한다. 여전히 입력이 막히면 복원 계산을 먼저 옮긴다 |

수치는 초기 실험 기준이다. 첫 Worker 후보는 입출력 경계가 명확한 오프라인 계산이다. Vite에서는 new Worker(new URL('./catchUp.worker.ts', import.meta.url), { type: 'module' }) 형태를 쓸 수 있다. 요청은 requestId, sessionId, generation, 시작 상태, 경과 ms와 카탈로그 규칙을 담는다. 응답의 세 식별자가 현재 요청과 같을 때만 적용한다. 복구 중 취소·다른 어항 열기·가져오기 시 오래된 결과를 폐기한다. 실패하면 원본 스냅샷부터 메인 스레드에서 재계산한다. 한 구간을 두 번 더하지 않는다. DOM, GLB, Three 객체는 보내지 않는다. 전달 비용을 포함해 p95와 입력 지연이 좋아져야 채택한다.

## 9. 테스트 전략과 출시 기준

| 수준 | 입력과 조작 | 확인할 결과 |
|---|---|---|
| Vitest · 시간 | 20·30·60 FPS로 같은 60초와 seed를 주입 | 생태계 결과 동일, 유영 이동량은 허용 오차 내 일치 |
| Vitest · 스케줄 | 09:59:50에서 60배속 1초, 자정 통과, 정확히 예약 시각에 저장·복원 | 급여 누락·중복 0건 |
| Vitest · 복귀 | 48시간 오프라인, 0초 후 다시 복원, 시계 역행, pause, freeze | 각각 최대 24시간, 추가 0초, 음수 진행 없음, 정지 0초 |
| Vitest · 편집 | 500회 포인터 이동 후 놓기, undo 후 새 명령, 부모·수초 동시 삭제 | 이력 1건, redo 비움, 원래 ID와 순서 복원 |
| Vitest · 생태계 | 같은 질량에 물 2배, 25% 환수, 24시간 시뮬레이션 | 농도 절반, 해당 총량 75%, 유한하고 음수 없음 |
| Vitest · 입력 | 예제 1건 + 거부 사례 10건 | 구조 오류 4건, 도메인 오류 6건. 기존 상태는 그대로 |
| 저장소 통합 | 저장 중 추가 변경, 두 탭의 같은 revision, 강제 abort, 이전 버전 처리 | 최신 상태 보존, 충돌 감지, 부분 커밋 없음, 실패 시 원본 유지 |
| Playwright | 새 어항 → 유목·수초 배치 → 취소/적용 → 새로고침 → 내보내기·가져오기 | 확정 데이터 일치, 임시 변경 미저장 |
| 브라우저 통합 | 화면 전환, 탭 숨김·복귀, 장면 재시작, 오디오 켜기 | 숨김 중 렌더 중단, 중복 루프·소리·유영 점프 없음 |
| 수동 검증 | 실제 Chrome과 Safari에서 물·유리·식생, 10분 감상, 60분 실행 | 시각 오류·조작 부담·발열 기록. 자동화 WebKit과 Safari 실기기 결과를 구분 |

**성능 보고**  2분 워밍업 후 5·15·30·60분 수치를 기록한다. 테스트마다 seed, 장면, 그래픽 설정, 실픽셀 수, 전원 연결 여부를 고정한다. 활성 탭에서 실제 렌더 평균 29~30 FPS와 프레임 간격 p95 ≤ 50ms를 초기 목표로 둔다. 탭 숨김 구간은 별도 집계한다. draw call 150, 삼각형 20만은 Quiet Forest 진단 예산이다. 설정 전환과 재마운트 후 리소스 개수가 안정되는지 확인한다. context loss, 미저장 데이터 유실, 지속적인 리소스 증가가 있으면 원인을 해결하고 다시 측정한다.

**계약 테스트 사용법**  rejection-cases의 각 항목은 원본 fixture를 새로 복사한 뒤 JSON Pointer 경로에 replace 값을 한 번 대입한다. rejectAt=schema는 스키마 단계에서 거절해야 한다. domain은 구조 검증을 통과하고 추가 규칙에서 거절되어야 한다. 테스트 카탈로그에는 rock-a, wood-a, anubias-a, carpet-a, stem-a와 3개 어종 ID를 등록한다.

## 10. 폴더와 import 규칙

```text
src/
  app/             bootstrap.ts, App.tsx
  domain/
    tank/          dimensions.ts, terrain.ts, validate.ts
    ecosystem/     step.ts, care.ts, schedule.ts
    fish/          steering.ts, avoidance.ts
  application/     session.ts, clock.ts, edit.ts, saveQueue.ts, ports.ts
  contracts/       save-v1.schema.json, generated/, migrations/
  infrastructure/  indexedDb.ts, backup.ts
  scene/           AquariumScene.tsx, fish/, plants/, water/, shaders/, scheduler.ts
  ui/              store.ts, panels/, controls/
  presets/         quietForest.ts, catalog.ts
tests/             fixtures/, integration/, e2e/
public/assets/     models/, textures/, audio/
```

묶음 안의 contracts는 배포용 배치다. 저장소에서는 스키마를 src/contracts로, 테스트 예제를 tests/fixtures로 옮긴다. 실제 Quiet Forest 렌더링용 프리셋은 별도 제작한다.

| 모듈 | 허용하는 내부 의존성 |
|---|---|
| contracts | 독립적인 데이터 정의와 순수 변환 |
| domain | domain 내부, contracts의 생성 타입만 |
| application | domain, contracts. 저장소 인터페이스를 이곳에 둔다 |
| infrastructure | contracts, application의 포트 타입 |
| scene / ui | 각각 application 공개 API·읽기 모델, 필요한 순수 데이터 타입 |
| presets | domain과 contracts의 데이터 타입 |
| app | 나머지 모듈을 조립하고 구체 저장소, 카탈로그와 시계를 주입 |

scene이 ui의 Zustand store를 직접 import하지 않게 app이 품질 설정과 콜백을 넘긴다. ui는 Three 객체를 받지 않는다. domain은 React, Three, Zustand, DOM, IndexedDB, Date.now(), Math.random()을 사용하지 않는다. ESLint no-restricted-imports로 루트 별칭과 상대 경로를 함께 막고, domain·application에는 브라우저 전역 접근 제한을 둔다. Vite 빌드와 타입 검사를 각각 실행한다.

**실용적인 SOLID 적용**  급여 계산과 IndexedDB 쓰기는 서로 다른 이유로 바뀌므로 분리한다. 구피 추가는 카탈로그와 행동 가중치만으로 먼저 시도한다. 실제로 계산 규칙이 갈라질 때 별도 함수를 둔다. 메모리 저장소와 IndexedDB에는 같은 충돌·실패 계약 테스트를 적용한다. 렌더러는 읽기 모델만, 저장 큐는 저장 포트만 받는다. 구체 구현은 앱에서 연결한다. 첫 버전에서 ECS, 범용 이벤트 버스, DI 컨테이너, 개체별 클래스 계층을 도입할 필요는 없다.

## 11. Codex 작업 단위

| 순서 | 산출물 | 검증 후 다음 단계로 넘기는 조건 |
|---|---|---|
| A1 | 저장 계약, 생성 타입, 예제, 카탈로그와 도메인 검증 | 정상 1건과 거부 10건, 카탈로그의 필수 ID 일치 |
| A2 | clock·schedule·step, 주입 가능한 시계 | 배속과 24시간 복원, 정지, 중복 급여 테스트 |
| A3 | session과 메모리 저장소, 최소 Zustand 요약 | 브라우저 없이 생성 → 급여 → 저장 → 복원 가능 |
| A4 | Quiet Forest 장면 어댑터, 고정 주기 유영과 FPS 제어 | 20/30/60 렌더에서 같은 시간 규칙, 리소스 중복 없음 |
| A5 | 편집 명령과 3D 선택·드래그 | 유목과 활착 수초를 함께 undo/redo, 적용·취소 확인 |
| A6 | IndexedDB, JSON 백업, 실제 UI 연결 | 새로고침·손상·저장 충돌·복구 시나리오 통과 |
| A7 | 성능 기록과 출시 검증 | 실제 장치 결과와 미검증 항목 분리, Worker 채택 근거 기록 |

프로토타입이 미구현이면 M0~M7의 그래픽 검증을 병행할 수 있다. 첫 번째 통합은 “Quiet Forest를 열고 유목 하나를 옮긴 뒤 저장하고 다시 연다”로 제한한다. 폴더는 기능이 생길 때 만들고 각 작업의 변경 파일·수행 검사·미확인 사항을 기록한다.

## 참고 문서

- [R3F Hooks](https://r3f.docs.pmnd.rs/api/hooks) · [프레임 루프 주의점](https://r3f.docs.pmnd.rs/advanced/pitfalls)
- [Zustand createStore](https://zustand.docs.pmnd.rs/reference/apis/create-store)
- [MDN Page Visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) · [Using Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) · [Vite Features](https://vite.dev/guide/features.html)
- [MDN Using IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) · [transaction complete](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/complete_event) · [업그레이드 차단](https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/blocked_event)
