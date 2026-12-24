# 작업 진행표

**E03-04 성장 표현 완료.** 진행표 순서상 다음 작업은 [E04-01 고정 틱](mvp/E04.md)이다. M4 16GB 확보 시 P-019 실측을 재개한다. [P-020의 MVP 진입 판정](../qa/acceptance.md)은 보류 상태다. 상태는 대기, 진행, 검증 대기, 차단, 완료로 구분한다. 마지막 열에 검사 근거 혹은 차단 원인과 다음 ID를 적는다. 단계별 상세 명세는 각 ID 링크에서 확인한다.

### E03-04 검증 기록 · 2026-12-24

- [수초 3종](../qa/assets.md)의 잎 크기와 수, 수류에 따른 휘어짐을 포기별 성장도로 보간했다. [어린 잎(0)](../qa/captures/e0304-young.png), [기본 형태(0.5)](../qa/captures/e0304-middle.png), [성숙한 잎(1)](../qa/captures/e0304-mature.png)에서 지면형 79포기와 활착형 5포기의 월드 변환이 같았다. 뿌리 쪽 정점 7,968개는 변위와 수류 가중치가 모두 0이었다. 시간과 조명에 따른 성장량 계산은 [E04-03](mvp/E04.md)에서 연결한다.
- A1에서 [SaveV1](../contracts/README.md) 정상 1건과 거부 10건(구조 4건·도메인 6건), 카탈로그 ID와 빌드 GLB 8종을 확인했다. [복제·부착면 교체·실행 취소·적용](../src/app/session.test.ts) 후에도 성장도를 유지했다. 저장 계약과 예제는 보존했다.
- A4에서 Chrome 159 헤드리스와 자동화용 WebKit 27.2로 60Hz 시각을 1초간 입력했다. 실제 렌더는 품질별 20·30·60회였고 수초 84포기와 물고기 10마리의 자세가 일치했다. 성장도 0과 1의 활착 수초를 각각 유목에서 돌로 드래그한 뒤 실행 취소·다시 실행·적용을 확인했다. [512포기까지 복제한 뒤 복원](../qa/performance.md)해도 모델 재요청이 없었다.
- 성숙한 잎과 물고기의 겹침을 줄이도록 전경·활착 수초를 조정했다. 성장도 9개에서 기본 10마리와 혼영 18마리를 각각 10분씩 모의했다. 30Hz 표본에서 수초 정점이 몸통 안에 들어간 경우는 없었다. 잎 전체와 지느러미의 연속 충돌은 미검증이다.
- `npm run typecheck`, `npm run lint`, `npm run test`(256건), `npm run build`, `npm run test:e2e -- --workers=1`(56건) 통과. 기존 번들 크기와 `THREE.Clock` 경고가 남았다. 실제 Safari, M4 16GB 60분 실측과 최종 에셋 검수는 남아 있다.

### E03-03 검증 기록 · 2026-12-24

- 기본 어항의 네온테트라 10마리와 구도를 유지했다. 편집에서 [구피·코리도라스](../qa/captures/e0303-models.png)를 각각 4마리 추가했다. [14초 영상](../qa/captures/e0303-mixed.webm)과 [10분 모의 기록](../qa/performance.md)에서 네온테트라는 중층에서 방향을 맞추고 구피는 상층을 오갔다. 코리도라스는 관측값의 80.38%가 지형 위 6cm 미만이었다.
- [세 어종의 공통 검사](../src/app/swim.test.ts)에서 변형한 몸통과 지느러미가 반경 22mm 안에 들어왔다. 어종별 10마리와 혼영 18마리를 각각 10분, 혼영은 추가로 세 가지 seed에서 각 60분 분량 모의했다. 유리·수면·지형·돌·유목 관통과 5초 이상 정체가 없었다. [지형 편집 후 바닥 추종](../src/app/species.test.ts)과 30·60·90cm 수조에서 어종별 평균 높이 순서도 확인했다.
- A1에서 [SaveV1](../contracts/README.md) 정상 1건과 거부 10건(구조 4건·도메인 6건), [카탈로그 ID와 빌드 GLB 8종](../src/app/catalog.test.ts)을 확인했다. 기존 6종의 원본은 유지했고 [신규 2종의 출처와 사용 조건](../qa/assets.md)을 기록했다.
- A4에서 Chrome 159 헤드리스와 자동화용 WebKit 27.2 모두 품질별 실제 렌더 20·30·60회에서 1초 뒤 18마리의 자세와 꼬리 변형이 일치했다. [어종별 삭제·복원과 화면 설명](../tests/e2e/scene.spec.ts), 적용 6회·취소 6회 후 자원 수 유지, 두 신규 모델 요청 실패 시 해당 어종만 임시 형상으로 전환되는 동작을 확인했다. 기본 어항의 5초 화면은 두 브라우저에서 각각 직전 커밋 `30d9c5e`와 픽셀 단위로 일치했다.
- `npm run typecheck`, `npm run lint`, `npm run test`(250건), `npm run build`, `npm run test:e2e -- --workers=1`(54건) 통과. 기존 번들 크기와 `THREE.Clock` 경고가 남았다. 실제 Safari와 M4 16GB의 60분 렌더 실측, 최종 실사 품질과 외부 배포 검토는 남아 있다.

### E03-02 검증 기록 · 2026-12-23

- [물고기 편집](../qa/captures/e0302-fish.png)에서 입력한 수만큼 네온테트라를 추가하고 수조나 목록에서 선택한 한 마리를 삭제한다. [서로 다른 나이·포만감·스트레스를 가진 개체](../src/app/fishEdit.test.ts) 중 `f4`를 삭제·복원해 다른 9마리의 ID·순서·생체값과 유영 자세가 유지됨을 확인했다. 세 가지 seed로 개체 교체를 총 120회 적용하거나 취소했다. 새 개체에 삭제·취소한 ID를 다시 부여하지 않았고 매번 확정본을 JSON으로 변환해 저장 검사를 통과했다.
- [편집 이력](../src/application/editHistory.ts)에 물고기·배치·지형 입력을 150회씩 네 차례 섞었다. 최근 50건을 되돌리고 다시 실행할 때마다 목록과 유영 상태, 배치와 지형이 일치했다. 편집 취소와 배치 검사 실패 시 확정본도 유지됐다.
- A1에서 [SaveV1](../contracts/README.md) 정상 1건과 거부 10건, 카탈로그 ID 8개를 확인했다. 고요한 숲과 30·60·90cm 빈 어항을 각각 128마리로 채워 30초씩 모의했다. 0.1초 간격으로 검사한 두 유영 버퍼에서 유리·수면·지형·장애물 침범이 없었다. 128마리는 저장 형식의 상한이며 출시 수량은 실측 후 정한다.
- A4에서 Chrome 159 헤드리스와 자동화용 WebKit 27.2로 60Hz 입력을 1초간 모의했다. 1마리 삭제와 4마리 추가 후 실제 렌더는 품질별 20·30·60회였고 13마리의 자세와 꼬리 변형은 같았다. 각 브라우저의 5초 시점 정면 화면은 직전 커밋 `1e8ce80` 및 삭제를 되돌려 적용한 뒤와 픽셀 단위로 일치했다.
- 두 브라우저에서 각각 적용 6회·취소 6회 후 정면 지오메트리 28개·텍스처 14개를 유지했고 GLB 재요청은 없었다. [빈 어항에서 첫 개체 추가와 마지막 개체 삭제](../tests/e2e/scene.spec.ts)까지 어종 모델 요청은 한 번이었다.
- `npm run typecheck`, `npm run lint`, `npm run test`(233건), `npm run build`, `npm run test:e2e -- --workers=1`(52건) 통과. 병렬 실행에서 시간 초과가 발생해 전체를 순차 검증한 뒤 관련 12건을 두 작업자로 다시 실행해 모두 통과했다. 기존 번들 크기와 `THREE.Clock` 경고가 남았다. 실제 Safari와 M4 16GB 장시간 성능은 미검증이다.

### E03-01 검증 기록 · 2026-12-22

- [카탈로그](../src/presets/quietForestModels.ts)에 모델 ID·종류·배율·부착면·충돌체를 모았다. [중복 등록과 미등록 참조](../src/app/catalog.test.ts)를 거부하고 실제 카탈로그로 [SaveV1](../contracts/README.md) 정상 1건, 구조 거부 4건과 도메인 거부 6건을 확인했다. 저장 형식과 예제는 유지했다.
- 등록 ID 8개 중 당시 빌드에 포함된 [GLB 6종의 출처](../qa/assets.md)를 검토했다. 이때 구피·코리도라스는 저장 계약에서만 지원했다. 시제품의 외부 배포와 최종 감상 품질 판정은 보류한다.
- Chrome 159 헤드리스와 자동화용 WebKit 27.2에서 60Hz 입력을 1초간 모의했다. 실제 렌더는 품질별 20·30·60회였고 같은 시각의 네온테트라 10마리 자세와 꼬리 변형이 일치했다. 각 브라우저의 5초 시점 정면 화면은 직전 커밋 `5d02441`과 픽셀 단위로 같았다.
- 두 브라우저에서 배치 93개의 이름, 돌·유목 9개의 부착면, [복제 시 모델 공유](../src/scene/modelPlacement.test.ts)와 배율 10~400%를 확인했다. 각각 적용 6회·취소 6회 후 정면 지오메트리 28개·텍스처 14개를 유지했고 GLB 재요청은 없었다.
- `npm run typecheck`, `npm run lint`, `npm run test`(224건), `npm run build`, `npm run test:e2e -- --workers=2`(50건) 통과. 기존 번들 크기와 `THREE.Clock` 경고가 남았다. Safari 실기기와 M4 16GB 장시간 성능은 미검증이다.

### E02-05 검증 기록 · 2026-12-22

- [편집 이력](../src/application/editHistory.ts)에 바뀐 항목과 지형 칸만 최근 50건까지 기록한다. [복합 명령](../src/application/editHistory.test.ts)의 일부가 잘못되면 초안과 이력을 보존한다. 150회씩 네 차례 여러 명령을 섞어 입력하고 최근 50건씩 되돌린 뒤 다시 실행했다. 각 단계의 배치·지형·검사 결과가 모두 일치했다.
- [브라우저 검사](../tests/e2e/scene.spec.ts)에서 유목을 잡고 포인터를 500회 움직인 뒤 놓았을 때 한 번에 되돌아왔다. 다시 실행 후 유목과 수초 3포기를 함께 삭제하고 [한 번에 복원](../qa/captures/e0205-restored.png)했다. 배치 93개의 순서·ID·부모·월드 변환과 유목 선택이 일치했다. [지형 한 획과 뿌리](../src/app/history.test.ts)도 함께 복원됐다.
- [적용](../src/application/session.ts) 시 배치 검사에 실패하면 초안과 선택을 유지한다. 유목과 겹친 [네온테트라 3마리](../src/app/swim.test.ts)만 옮기고 다른 7마리의 유영 상태를 보존했다. 수면까지 지형이 솟은 곳에서는 옆의 빈 공간을 찾는다. 정지·60배속 정책과 SaveV1 호환성, 다음 편집 취소 후 적용본 유지를 확인했다.
- Chrome 159 헤드리스와 자동화용 WebKit 27.2에서 각각 적용 6회·취소 6회 후 정면 지오메트리 28개·텍스처 14개, GLB 재요청 0건이었다. 60Hz 입력을 1초간 모의한 실제 렌더 수는 품질별 20·30·60회였다. 각 브라우저의 5초 시점 정면 캔버스가 직전 커밋 `d6c0a65` 및 삭제를 되돌려 적용한 뒤와 일치했다.
- `npm run typecheck`, `npm run lint`, `npm run test`(218건), `npm run build`, `npm run test:e2e -- --workers=2`(50건) 통과. 기존 번들 크기와 `THREE.Clock` 경고가 남았다. 적용은 현재 세션에 한정하며 [자동 저장과 새로고침 복구](mvp/E06.md), Safari 실기기와 M4 16GB 실측은 미검증이다.

### E02-04 검증 기록 · 2026-12-22

- [배치 검사](../src/domain/tank/layout.ts)에서 변환된 충돌 구체를 수조 여섯 면과 비교한다. 수위까지의 부피에서 양선형 지형과 [수중 자연물의 추정 부피](../qa/assets.md)를 뺀다. 고요한 숲은 약 43.83L다. 자연물 부피는 배율의 세제곱에 비례하며 겹친 부분이 중복 차감될 수 있다.
- [유영 검사](../src/domain/fish/avoidance.ts)는 빈 어항을 포함해 현재 네온테트라의 반경 22mm를 기준으로 수평 최대 2mm 간격에서 지면·수면·충돌체 사이의 빈 높이를 찾는다. [경계 검사](../src/domain/tank/layout.test.ts)에서 깊이 44mm의 반올림 오차, 성긴 격자의 높은 모서리 때문에 반대편까지 막히던 문제, 중심에서 비껴난 48mm 통로 누락을 고쳤다. 수조 3종의 수위·바닥 높이 조합 4,032건과 44·48mm 통로의 방향·위치 조합 324건을 재검사했다. 검사 간격보다 좁은 여유 공간은 놓칠 수 있다.
- Chrome 159 헤드리스와 자동화용 WebKit 27.2에서 [유목 회전 후 앞 유리 이탈](../qa/captures/e0204-bounds.png), 돌 1을 같은 위치에 반복 복제했을 때의 용량 소진, 빈 어항의 수심 40mm에서 유영 공간 부족을 확인했다. [초안과 확정본](../src/app/layoutEdit.test.ts)을 유지했고 조작을 되돌리면 안내가 사라졌다. [브라우저 검사](../tests/e2e/scene.spec.ts)에서 경고가 선택 도구와 속성 패널을 밀던 문제를 고치고 320×568~1280×720 일곱 크기에서 확인했다.
- 두 브라우저에서 각각 편집·취소 12회 후 지오메트리 28개·텍스처 14개, GLB 재요청 0건이었다. 60Hz 입력을 1초간 모의한 실제 렌더 수는 품질별 20·30·60회였다. 각 브라우저의 5초 시점 정면 캔버스가 직전 커밋 `4f5f976` 및 취소 후와 일치했다. seed 3개로 각각 10분 모의 실행한 열 마리의 유영 상태도 0.1초 간격으로 비교해 일치했다.
- `npm run typecheck`, `npm run lint`, `npm run test`(208건), `npm run build`, `npm run test:e2e -- --workers=2`(48건) 통과. 기존 번들 크기와 `THREE.Clock` 경고가 남았다. [이력·적용과 물고기 재배치](mvp/E02.md), [저장·복원](mvp/E06.md), Safari 실기기와 M4 16GB 실측은 미검증이다.

### E02-03 검증 기록 · 2026-12-22

- [지형 브러시](../qa/captures/e0203-gravel.png)로 높이와 모래·소일·자갈을 바꿀 수 있다. 한 획에 최대 10mm, 반경 10~60mm(기본 30mm)로 설정했다. 빈 어항의 2×2 격자에서는 가까운 점에 맞춘다. [지형 규칙](../src/domain/tank/terrainBrush.test.ts)과 별도로 수조 3종, 수위 3개, 격자 4종, 반경 11개, 도구 5종의 1,980가지 조합에서 높이 제한과 중복 방지를 확인했다.
- Chrome 159 헤드리스와 자동화용 WebKit 27.2에서 각각 한 획에 이동 이벤트 500건을 추가했다. 놓을 때만 명령 1건이 전달됐고 8,385칸 중 바뀐 374칸의 처음값과 최종값만 남았다. Esc·포인터 취소·캡처 해제·창 포커스 이탈·페이지 숨김에서는 명령 0건이었다.
- 전경 수초의 뿌리가 지면을 따라 32.1mm에서 42.1mm로 올라갔고 편집 취소 후 원래 높이로 돌아왔다. [세션 검사](../src/app/terrainEdit.test.ts)에서 활착 수초와 부모의 자세, 확정본 유지와 잘못된 획 전체 거부를 확인했다. [브라우저 검사](../tests/e2e/scene.spec.ts)에서 획마다 지형을 다시 생성하던 문제, 높이 0mm에서 유리와 겹치는 줄무늬, 640×360에서 반경 조절기가 잘리는 문제를 고쳐 재검증했다.
- 두 브라우저에서 각각 편집·취소를 12회 반복해도 지형 버퍼를 재사용했고 취소 후 지오메트리 28개·텍스처 14개, GLB 재요청 0건을 확인했다. 60Hz 입력을 1초간 모의했을 때 실제 렌더는 품질별 20·30·60회였다. 각 브라우저에서 1280×720, 5초 시점의 정면 캔버스가 직전 커밋 `ea810b5` 및 편집 취소 후와 바이트 단위로 일치했다.
- 개발용 빈 어항을 여는 중 한 차례 검사 제한 시간 30초를 넘겼다. 같은 제한 시간으로 다시 검사했고 최종 `npm run typecheck`, `npm run lint`, `npm run test`(186건), `npm run build`, `npm run test:e2e -- --workers=2`(46건)를 통과했다. 기존 번들 크기와 `THREE.Clock` 경고가 남았다. [배치 검사와 이력·적용](mvp/E02.md), [저장·복원](mvp/E06.md), Safari 실기기와 M4 16GB 실측은 미검증이다.

### E02-02 검증 기록 · 2026-12-22

- [유목을 이동·회전·확대](../qa/captures/e0202-wood.png)하자 부착 수초 3포기가 따라왔다. 함께 복제한 뒤 97개 배치의 ID가 모두 달랐다. [돌 표면으로 옮긴 수초](../qa/captures/e0202-surface.png)는 돌의 회전을 따랐다. [초안 검사](../src/app/placementEdit.test.ts)에서 ID 충돌 회피, 지형 높이 보정, 잘못된 부모·배율 거부와 수량 상한에서 부분 복제 방지를 확인했다.
- Chrome에서 드래그를 시작할 때 버튼이 포커스를 잃어 이동이 취소되는 문제와 마지막 이동 좌표가 놓은 위치와 다를 때 이전 좌표가 반영되는 문제를 고쳤다. [브라우저 검사](../tests/e2e/scene.spec.ts)에 드래그, Esc, 마지막 이동 이벤트 누락, 복제·삭제 확인과 취소 후 복원을 포함했다.
- Chrome 159 헤드리스와 자동화용 WebKit 27.2 각각에서 드래그 중 이동 이벤트 500건을 추가로 보냈다. 놓을 때만 명령 1건이 전달됐고 포인터 취소·캡처 해제·창 포커스 이탈·페이지 숨김·Esc에서는 0건이었다. 60Hz 입력을 1초간 모의할 때 실제 렌더는 품질별 20·30·60회였다.
- 두 브라우저에서 각각 12회 편집·취소 후 93개 배치와 텍스처 14개·지오메트리 28개가 복원됐다. [모델 재사용](../src/scene/modelPlacement.test.ts)으로 GLB 재요청은 0건이었다. 각 브라우저에서 1280×720, 5초 시점의 정면 캔버스가 직전 커밋 `3c367f5` 및 편집 취소 후와 바이트 단위로 일치했다.
- `npm run typecheck`, `npm run lint`, `npm run test`(172건), `npm run build`, `npm run test:e2e`(44건) 통과. 기존 번들 크기와 `THREE.Clock` 경고가 남았다. [충돌 검사와 이력·적용](mvp/E02.md), [저장·복원](mvp/E06.md), Safari 실기기와 M4 16GB 실측은 미검증이다.

### E02-01 검증 기록 · 2026-12-21

- [세션](../src/application/session.ts)에서 편집 중에만 초안을 유지한다. 바뀌지 않은 지형·배치·물고기 데이터를 공유하고 임시 정지 상태를 확정본에 쓰지 않는다. [단위 검사](../src/app/session.test.ts)에서 중복 진입·취소, 편집 중 시간 변경 차단, 잘못된 입력 거부와 유영 재개를 확인했다.
- [브라우저 검사](../tests/e2e/scene.spec.ts)에서 개발용 세션을 5배속 일시정지와 60배속 재생으로 각각 설정했다. [편집 화면](../qa/captures/e0201-edit.png)에서 회전·확대·이동 중 10마리의 자세가 고정됐다. 취소하면 기존 정지 여부와 배속이 돌아오고 렌더에 사용한 카메라의 월드·투영 행렬이 진입 전과 일치했다. 프로덕션의 기본 1배속에서도 정면 복귀와 유영 재개를 확인했다.
- Chrome 159 헤드리스와 자동화용 WebKit 27.2에서 각각 12회 진입·취소 후 텍스처 14개, 지오메트리 28개를 유지했다. 800×500에서 카메라 회전 입력을 60Hz로 1초간 모의했을 때 실제 렌더는 품질별 20·30·60회였다. 페이지 숨김 이벤트 이후 렌더 0회, 복귀 시 카메라와 유영 자세 유지도 확인했다.
- `npm run typecheck`, `npm run lint`, `npm run test`(164건), `npm run build`, `npm run test:e2e`(40건) 통과. 기존 번들 크기와 `THREE.Clock` 경고가 남았다. [생태 시간 진행](mvp/E04.md)과 [편집 중 새로고침 복구](mvp/E06.md), Safari 실기기는 미검증이다.

### P-011 유영 개선 · 2026-12-21

- [군집 탐색](../src/domain/fish/steering.ts)에 seed에 따라 부드럽게 달라지는 이동 목표와 개체별 감속을 적용했다. [선회](../src/domain/fish/swim.ts) 중 뒤로 밀리는 거리를 줄이고 거의 멈췄을 때는 모서리에서 빠져나오도록 했다. [36초 영상](../qa/captures/p011-varied-swim.webm)과 [정면 화면](../qa/captures/p011-varied-1280x720.png)을 기록했다.
- [10분 무조작 관찰](../qa/acceptance.md)에서 오른쪽 방향 [중앙 통과 간격](../qa/captures/p011-crossings.svg)이 10.58~12.46초에서 4.77~19.53초로 달라졌다. [P-012 모의 검사](../qa/performance.md)는 seed 3개로 각각 60분 분량을 실행했으며 관통과 5초 이상 갇힘은 없었다.
- `npm run typecheck`, `npm run lint`, `npm run test`(161건), `npm run build` 통과. 촬영용 서버와 충돌해 첫 E2E 실행이 시작되지 않았다. 서버를 분리하고 `npm run test:e2e`(38건)를 통과했다. 기존 번들 크기와 R3F의 `THREE.Clock` 경고가 남았다. 최종 모델 검수와 M4 16GB 실측은 대기 중이다.

### E01-03 검증 기록 · 2026-12-21

- 고요한 숲과 세 규격의 빈 어항이 [같은 세션 생성 함수](../src/application/session.ts)를 사용한다. [초기 설정](../docs/decisions.md)은 오전 9시, 1배속, 정지 해제, 자동 급여 꺼짐이다. [앱 시작 시](../src/app/main.tsx) 세션을 한 번 생성하고 화면 품질을 바꾸거나 캔버스를 다시 만들 때 유지한다.
- [세션 검사](../src/app/session.test.ts)에서 두 번 생성한 어항의 지형·배치·유영 상태가 독립적이고 복사본 변경이 원본에 영향을 주지 않았다. 빈 어항의 유효 수위 1,107건과 고요한 숲을 JSON으로 변환해 다시 읽은 뒤 [SaveV1 검사](../src/application/validateSave.ts)를 통과했다.
- Chrome 159에서 1280×720, 5초 시점의 고요한 숲 화면이 같은 환경에서 빌드한 직전 커밋 `e2578b3`과 바이트 단위로 일치했다. 물고기 10마리·수초 84포기·돌 8개·유목 1개를 확인했다. [30cm 빈 어항](../qa/captures/e0103-empty.png)은 수위 270mm, GLB 요청 0건이었다.
- 첫 전체 검사 중 유영 1건이 모델 로딩 대기 5초를 넘겼다. [장면 배치가 준비된 뒤 93개 모델을 확인](../tests/e2e/scene.spec.ts)하도록 수정했다. 유영·세션 반복 12건 및 최종 `npm run typecheck`, `npm run lint`, `npm run test`(157건), `npm run build`, `npm run test:e2e`(38건) 통과. 기존 번들 크기와 R3F의 `THREE.Clock` 경고가 남았다.
- 초기값 이후의 생태 시간 진행은 [E04](mvp/E04.md), 저장·복원은 [E06](mvp/E06.md), 시작 화면에서의 어항 선택은 [E07-01](mvp/E07.md)에서 검증한다.

### E01-02 검증 기록 · 2026-12-21

- [스키마와 두 예제](../contracts/README.md)의 내용을 보존하고 지정 경로로 옮겼다. [생성 타입](../src/contracts/generated/save-v1.ts)과 [실행 시 구조 검사](../src/contracts/save.ts)는 같은 스키마를 사용한다. 별도 설치 환경에서 스키마만 바꾸면 `npm run typecheck`가 실패하고, 원본 복원 후 `npm run generate:save`로 동일한 타입이 생성됨을 확인했다.
- [계약 테스트](../src/application/validateSave.test.ts)에서 정상 예제의 물고기 10마리와 저장값을 보존했다. [거부 예제](../tests/fixtures/rejection-cases.json)는 한 건씩 복제한 입력에서 구조 오류 4건과 [도메인 오류](../src/domain/tank/validate.ts) 6건으로 구분했고, 실패한 입력도 변하지 않았다. 최대 격자 129×129의 마지막 점과 배열 상한도 검사했다.
- `npm run typecheck`, `npm run lint`, `npm run test`(147건), `npm run build`, `npm run test:e2e`(36건) 통과. 별도 프로덕션 번들로 Chrome 159에서 계약 예제 11건과 빈 어항 수위 1,107건을 확인했다. 기존 번들 크기와 R3F의 `THREE.Clock` 경고가 남았다.
- [CI](../.github/workflows/save-contract.yml) 명령은 로컬에서 검증했다. 원격 실행, [실제 에셋 카탈로그](mvp/E03.md)와 [저장·복원](mvp/E06.md) 통합은 미검증이다.

### E01-01 검증 기록 · 2026-12-21

- [빈 어항 생성](../src/domain/tank/emptyTank.ts)은 이름의 앞뒤 공백을 제거하고 1~60자를 허용한다. 입력한 ID·seed·수위를 사용하고, 매번 높이 0mm의 2×2 모래 지형과 빈 자연물·수초·어류 목록을 만든다. 경계와 물 용량은 저장 데이터에서 분리했다.
- [세 규격](../src/domain/tank/dimensions.ts)의 정수 수위 전 범위(nano30 1~299mm, standard60 1~359mm, wide90 1~449mm)를 검사했다. 1,107건 모두 [SaveV1](../src/contracts/save-v1.schema.json) 검증을 통과했고 물 용량은 별도로 계산한 양의 값과 일치했다. [단위 테스트](../src/domain/tank/emptyTank.test.ts)로 공백 이름과 잘못된 수위 거부를 확인했다.
- `npm run typecheck`, `npm run lint`, `npm run test`(112건), `npm run build`, `npm run test:e2e`(36건) 통과. 고요한 숲의 1280×720 캡처가 [기준 이미지](../qa/captures/p018-fullscreen.png)와 일치했다. 기존 Vite 번들 크기 경고가 남았다. 프리셋과 빈 어항의 [세션 통합 검사](../qa/acceptance.md)는 E01-03에서 진행한다.

### P-020 검증 기록 · 2026-12-21

- M6 완료와 P-019의 장비 대기를 재확인하고 [인계 지침](../docs/07-codex-handoff.md)에 따라 독립적인 [10분 무조작 관찰과 진입 판단](../qa/acceptance.md)을 진행했다. 최종 에셋 감상과 기준 기기 성능 검토가 남았다.
- [어군의 좌우 왕복](../qa/captures/p020-school.svg)이 평균 11.62초 간격으로 반복됐다. P-011 재검토 방법을 기록했다. 기준 장면은 seed 42로 재현되고 [M3 Pro 관찰](../qa/performance.md)에서 컨텍스트 손실은 없었다.
- 프로덕션 [환경음 검사](../tests/e2e/audio.spec.ts)에서 재시도 직전에 감상 도구가 숨겨져 클릭 대기가 만료됐다. 도구가 숨겨진 뒤 포인터로 복귀해 재시도하도록 검사 순서를 고쳤다.
- `npm run typecheck`, `npm run lint`, `npm run test`(87건), `npm run build`, `npm run test:e2e`(36건) 통과. 기존 Vite 번들 크기 경고가 남았다. 게임 코드 및 데이터 계약은 유지했다.

### P-019 검증 기록 · 2026-12-21

- [시제품 GLB 6종](../qa/assets.md)으로 [탭 복귀·품질 10회 전환·장면 재마운트](../tests/e2e/scene.spec.ts)를 검사했다. 실제 Chrome 탭 3회 왕복 중 숨김 렌더는 0회였다. 개발 화면에서 두 번 재마운트해 모델 자원별 1회 해제와 이전 컨텍스트 정리를 확인했다.
- [예비 측정](../qa/performance.md)에서 M3 Pro 18GB, 프로덕션 Balanced, 1920×1080, 2분 예열 후 5분 시점의 직전 60초는 1,800회 렌더, 평균 30 FPS, p95 34.8ms였다. [측정 절차](../README.md)와 [관측점별 기록 코드](../tests/e2e/performance.ts)를 추가했다.
- `npm run typecheck`, `npm run lint`, `npm run test`(87건), `npm run build`, `npm run test:e2e`(36건) 통과. 기존 Vite 번들 크기 경고가 남았다. 연결된 M4 16GB가 없어 5·15·30·60분 실측이 남았다. P-020은 시작하지 않았다.

### P-018 검증 기록 · 2026-12-18

- [전체 화면 버튼](../src/app/FullscreenButton.tsx)으로 진입하고 같은 버튼이나 Esc로 종료한다. [감상 도구](../src/app/ViewControls.tsx)는 입력이 없으면 4초 뒤에 숨고 포인터나 키보드로 복원된다. 키보드 포커스가 있는 동안은 계속 표시한다.
- [도구 표시](../qa/captures/p018-1280x720.png)와 [전체 화면](../qa/captures/p018-fullscreen.png)을 같은 구도에서 비교했다. [Chrome·WebKit 검사](../qa/performance.md)에서 Tab·Shift+Tab 복귀와 전환 전후 어군·자원 수 유지를 확인했다. 요청 거부를 모의해 창 모드 유지와 재시도도 확인했다.
- `npm run typecheck`, `npm run lint`, `npm run test`(87건), `npm run build`, `npm run test:e2e`(36건) 통과. 기존 Vite 번들 크기 경고가 남았다. Safari 실기기, 운영체제의 실제 권한 거부, 기준 장치 60분 성능은 미검증이다.

### P-017 검증 기록 · 2026-12-18

- 개발 서버의 [계측 화면](../qa/captures/p017-debug-1280x720.png)에 누적 렌더 수, 최근 최대 60초의 활성·숨김 시간과 렌더 수, 활성 평균 FPS, 간격 p95(ms), 마지막 렌더의 그리기 호출·삼각형·텍스처·지오메트리 수를 표시했다. 기본 화면과 디버그 해제 시, 프로덕션에서는 패널이 나타나지 않는다.
- [Chrome 60초 실측](../qa/performance.md)에서 활성 1,704회, 숨김 0회, 활성 평균 29.98 FPS, 간격 p95 34.3ms를 별도 기록과 대조했다. 마지막 렌더는 그리기 호출 126회, 삼각형 184,912개, 텍스처 14개, 지오메트리 28개였다.
- `npm run typecheck`, `npm run lint`, `npm run test`(87건), `npm run build`, `npm run test:e2e`(32건) 통과. 기존 Vite 번들 크기 경고가 남았다. Safari 실기기와 기준 장치의 60분 성능, 장시간 계측 부하는 미검증이다.

### P-016 검증 기록 · 2026-12-18

- [가시성 처리](../src/scene/pageVisibility.ts)를 렌더와 오디오가 공유한다. 중복 이벤트를 건너뛰고, 숨길 때 미처 그리지 못한 프레임을 취소한다. 복귀 시 [유영 누산기](../src/application/swimPreview.ts)를 비우고 마지막으로 표시한 자세에서 이어 간다.
- [Chrome 탭 전환 6회](../qa/performance.md)에서 숨김 중 렌더 0회, 오디오 시각 변화 0ms, 복귀 첫 화면에서 물고기 위치 차이 0mm를 확인했다. [브라우저 검사](../tests/e2e/scene.spec.ts)에서 복귀 후 예약은 1개였고, 고정 구도는 [P-015](../qa/captures/p015-1280x720.png)와 같았다.
- `npm run typecheck`, `npm run lint`, `npm run test`(82건), `npm run build`, `npm run test:e2e`(32건) 통과. 기존 Vite 번들 크기 경고가 남았다. Safari 실기기, 실제 뒤로 가기 캐시 복원, 기준 장치 60분 성능은 미검증이다.

### P-015 검증 기록 · 2026-12-18

- [화면 품질 메뉴](../qa/captures/p015-1280x720.png)에서 Ambient·Balanced·High를 전환한다. [프리셋](../src/app/Aquarium.tsx)은 CSS 크기의 0.75·1·1.25배를 적용하며 기본값은 Balanced다. [렌더 시계](../src/scene/water/clock.ts)의 상한을 20·30·60 FPS로 바꿔도 수조와 유영 시간을 유지한다.
- [프로덕션 실측](../qa/performance.md)에서 CSS 1920×1080, 기기 DPR 2, 각 10초 동안 1440×810에서 200회, 1920×1080에서 300회, 2400×1350에서 566회 렌더했다. 전환 전후 수조·어군 객체와 자원 수가 유지됐다. High 평균은 56.6 FPS로 목표 60 FPS에 미달했다.
- `npm run typecheck`, `npm run lint`, `npm run test`(80건), `npm run build`, `npm run test:e2e`(30건) 통과. 기존 Vite 번들 크기 경고가 남았다. Safari 실기기와 기준 장치 60분 성능은 미검증이다.

### P-014 검증 기록 · 2026-12-18

- [정면 화면](../qa/captures/p014-1280x720.png)에서 [스피커 버튼](../src/app/AmbientSound.tsx)을 누르면 [직접 합성한 수면·여과기 루프](../qa/assets.md)가 시작된다. [재생 제어](../src/scene/audio/ambience.ts)는 80ms 페이드, 탭 숨김 시 즉시 정지, 음소거 유지, 해제 시 타이머·이벤트·오디오 정리를 담당한다.
- 개발·프로덕션에서 빠른 연속 입력이 한 번만 반영되던 문제를 수정하고 [회귀 검사](../tests/e2e/audio.spec.ts)에 포함했다. Chrome과 자동화용 WebKit에서 [숨김·복귀 모의 및 재마운트](../qa/performance.md) 후 활성 컨텍스트 1개와 두 음원 각 1개를 확인했다. 오디오 시작 거부 후에도 다시 켤 수 있다.
- `npm run typecheck`, `npm run lint`, `npm run test`(79건), `npm run build`, `npm run test:e2e`(28건) 통과. 기존 Vite 번들 크기 경고가 남았다. Safari 실기기와 이어폰·스피커 장시간 청취는 미검증이다.

### P-013 검증 기록 · 2026-12-18

- [시제품 GLB 3종](../qa/assets.md)에 [정점 변형](../src/scene/plants/sway.ts)을 적용했다. 뿌리에서 잰 높이의 제곱에 비례해 잎이 휘며 포기의 월드 위치마다 위상이 다르다. 기존 물의 시계를 공유한다. 개발 화면에서 `?sway=off`로 수초 변형만 끌 수 있다.
- [P-012 정면](../qa/captures/p012-1280x720.png)과 같은 구도의 [5초 시점](../qa/captures/p013-1280x720.png)과 [10초 영상](../qa/captures/p013-sway.webm)을 기록했다. [GPU 측정](../qa/performance.md)에서 뿌리 정점 6,808개가 고정되고 84포기의 잎 끝이 모두 움직였다. 수초 재질 3개, 장면 그리기 호출 126회를 유지했다.
- `npm run typecheck`, `npm run lint`, `npm run test`(78건), `npm run build`, `npm run test:e2e`(24건) 통과. Chrome과 자동화용 WebKit에서 탭 숨김·복귀를 모의했다. Safari 실기기, 기준 환경의 60분 성능과 최종 실사 품질은 미검증이다. 기존 Vite 번들 크기 경고가 남아 있다.

### P-012 검증 기록 · 2026-12-18

- [회피 규칙](../src/domain/fish/avoidance.ts)은 0.45초 앞의 이동 경로를 보고 수조 벽·수면·지형·돌·유목에 접근하는 속도를 조절한다. [시제품 GLB](../qa/assets.md)의 돌과 유목을 구 34개로 감싸고 꼬리 변형을 포함한 물고기 반경을 22mm로 잡았다.
- [경계 검사](../src/domain/fish/avoidance.test.ts)에서 모서리·지형 봉우리·정면 접근·폭 48mm 통로를 확인했다. 지형과 유목에 동시에 끼는 경우를 재현해 [복구 검사](../src/app/swim.test.ts)에 추가했다. [60분 분량 모의 실행](../qa/performance.md)에서 열 마리의 이동 선분 108만 개를 검사했다. 관통은 0건, 5mm 이내 최장 체류는 3.23초로 설정한 갇힘 기준 5초 미만이었다.
- Chromium 160, 1280×720, DPR 1에서 시작 화면은 [P-011 정면](../qa/captures/p011-1280x720.png)과 바이트 단위로 같았다. [이전 영상](../qa/captures/p011-swim.webm)과 같은 구도에서 [5초 시점](../qa/captures/p012-1280x720.png)과 [회피 영상](../qa/captures/p012-swim.webm)을 기록했다. 실제 기준 장치 60분 렌더링, Safari 실기기와 최종 실사 품질은 미검증이다.
- `npm run typecheck`, `npm run lint`, `npm run test`(74건), `npm run build`, `npm run test:e2e`(22건) 통과. 최초 병렬 검사에서 모델 로딩 지연으로 시간 초과가 발생했다. Chrome 159와 Chromium 160에서 직렬로 각각 22건을 통과한 뒤 기존 병렬 설정으로 전체 검사를 다시 통과했다. 기존 Vite 번들 크기 경고가 남아 있다.

### P-011 검증 기록 · 2026-12-18

- [P-010 개별 시험 경로](../qa/captures/p010-swim.webm)를 [이웃과의 응집·정렬·분리 및 탐색](../src/domain/fish/steering.ts)으로 교체했다. [정면 캡처](../qa/captures/p011-1280x720.png)와 [군집 영상](../qa/captures/p011-swim.webm)은 기존 구도와 [시제품 GLB 6종](../qa/assets.md)을 유지했다.
- [고정 틱 검사](../src/app/swim.test.ts)에서 seed 42로 10분간 18,000틱을 실행했다. 10마리의 위치·속도·자세가 매 틱 유한했다. 같은 위치와 속도로 시작한 두 마리의 X축 간격은 1초 뒤 2cm를 넘었다. 20·30·60 FPS로 각각 60초를 입력하면 1,800틱 후 열 마리의 상태가 일치했다.
- [측정 기록](../qa/performance.md)에서 렌더 호출과 삼각형 수는 P-010과 같았다. 낮은 수역의 탐색 위치를 조정했고 방향 전환 중 순간적으로 머리와 이동 방향이 어긋나는 경우가 남았다. 장애물 회피는 P-012 범위다.
- `npm run typecheck`, `npm run lint`, `npm run test`(68건), `npm run build`, `npm run test:e2e`(22건)를 통과했다. Chrome과 자동화용 WebKit의 숨김·복귀를 모의했다. Safari 실기기, 기준 환경 60분 성능, 최종 실사 품질은 미검증이다.

### P-010 검증 기록 · 2026-12-18

- [P-009 정면](../qa/captures/p009-1280x720.png)과 같은 1280×720, DPR 1에서 [네온테트라 10마리](../qa/captures/p010-1280x720.png)를 추가했다. Chromium 160에서 `?fish=off`인 개발 화면은 P-009와 바이트 단위로 일치했다. 기본 화면에는 [직접 제작한 시제품 GLB](../qa/assets.md)를 썼다. 파일 누락 시 임시 몸통과 꼬리로 대체했다. 최종 실사 품질은 미검증이다.
- [개별 시험 경로](../src/application/swimPreview.ts)의 실제 위치 차이로 속도를 구하고 [자세와 꼬리 파형](../src/domain/fish/swim.ts)을 갱신했다. 급정지 시 마지막 방향을 유지하고 반대 방향 재출발과 ±π 경계에서 회전량을 제한했다. 60초 입력에서 한 틱 어긋나던 문제를 누적 시각의 정수 ms 차이로 수정해 20·30·60Hz에서 같은 자세를 확인했다.
- [10초 영상](../qa/captures/p010-swim.webm)의 300프레임에서 몸통과 지느러미 변환이 일치했다. 확대 검사에서도 24개 위상에 걸쳐 꼬리가 이어졌다. [측정 기록](../qa/performance.md)에서 물고기 10마리의 추가 그리기 호출은 2회였다. 수초와 유목을 지나던 시험 경로를 전경으로 조정했다. 개체 간 상호작용과 장애물 회피는 P-011·P-012 범위다.
- `npm run typecheck`, `npm run lint`, `npm run test`(62건), `npm run build`, `npm run test:e2e`(22건) 모두 통과했다. Chrome 159와 자동화용 WebKit 27.2에서 숨김·복귀를 모의했다. Safari 실기기와 60분 성능은 미검증이다. 기존 Vite 번들 크기, `THREE.Clock`, 헤드리스 `ReadPixels` 경고가 남아 있다.

### P-009 검증 기록 · 2026-12-18

- [P-008 정면](../qa/captures/p008-1280x720.png)과 같은 Chromium 160, 1280×720, DPR 1에서 [거리 감쇠만](../qa/captures/p009-attenuation.png)·[기포만](../qa/captures/p009-bubbles.png)·[둘 다 켠 프로덕션](../qa/captures/p009-1280x720.png)을 비교했다. 새 효과를 모두 끈 캡처는 P-008과 바이트 단위로 일치했다. [시제품 GLB 5종](../qa/assets.md)과 기존 잔물결·카스틱을 유지했다.
- 전면 유리에서 멀어질수록 수중 물체의 대비를 낮췄다. 밝고 어두운 배경에서 반투명 시험체의 빨강과 초록 채널 차이가 뒤쪽보다 중앙에서, 중앙보다 앞쪽에서 컸다. 배경과 받침대에는 감쇠를 적용하지 않았다.
- [기포 20개](../src/scene/water/bubbleMotion.ts)가 물의 시계를 공유한다. Chrome 159에서 두 주기 동안 1,201프레임을 그리며 수면에서 총 810회 재사용했다. 행렬 버퍼는 같은 1,280바이트를 유지했고 WebGL 버퍼·텍스처가 추가 생성되지 않았다. [렌더 비용과 재사용 측정](../qa/performance.md)에서 기포로 인한 추가 그리기 호출은 1회였다.
- `npm run typecheck`, `npm run lint`, `npm run test`(56건), `npm run build`, `npm run test:e2e`(18건) 모두 통과했다. Chrome과 자동화용 WebKit에서 숨김·복귀를 모의했다. Safari 실기기와 60분 성능은 미검증이다. 기존 Vite 번들 크기, `THREE.Clock`, 헤드리스 `ReadPixels` 경고는 남아 있다.

### P-008 검증 기록 · 2026-12-18

- 기존 [시제품 GLB 5종](../qa/assets.md)과 정면 구도를 유지했다. 수면 노멀과 지형에 투영한 빛무늬가 같은 [파형](../src/scene/water/shaders.ts)을 사용한다. 수심에 따라 빛무늬의 대비를 낮추고 탭을 숨기면 [물의 시계](../src/scene/water/clock.ts)를 멈춘다.
- Chromium 160, 1280×720, DPR 1에서 [둘 다 끔](../qa/captures/p007-1280x720.png)·[잔물결만](../qa/captures/p008-ripples.png)·[카스틱만](../qa/captures/p008-caustics.png)·[둘 다 켬](../qa/captures/p008-1280x720.png)을 비교했다. 둘 다 끈 캡처는 P-007과 바이트 단위로 일치했다. 프로덕션은 개발용 끄기 설정을 무시하고 두 효과를 모두 표시했다.
- 네 조합에서 37프레임씩 확인했다. 꺼진 영역은 변하지 않았다. Chrome 159에서 두 효과를 켜고 60초 주기 경계를 포함한 1,802프레임을 확인했을 때 밝기 급변은 관측되지 않았다. [동일 구도 측정](../qa/performance.md)에서 두 효과를 켜면 GPU 시간 중앙값이 1.95ms에서 2.10ms로 늘었다. 그리기 호출 123회와 삼각형 146,052개는 같았다.
- `npm run typecheck`, `npm run lint`, `npm run test`(54건), `npm run build`, `npm run test:e2e`(16건) 모두 통과했다. 유목 누락 시 캡처 시간 초과가 한 번 발생해 장면 비교 시각을 고정하고 개발·프로덕션에서 각각 두 번씩 재검사한 뒤 전체 검사를 통과했다. Safari 실기기와 장시간 성능은 미검증이다. 기존 Vite 번들 크기, `THREE.Clock`, 헤드리스 `ReadPixels` 경고는 남아 있다.

### P-007 검증 기록 · 2026-12-17

- [P-006](../qa/captures/p006-1280x720.png)과 같은 [프로덕션 정면](../qa/captures/p007-1280x720.png)을 유지했다. 돌·유목·수초는 기존 시제품 GLB다. 개발 서버에서만 [반투명 구](../src/scene/TransparencyProbe.tsx)를 수면 아래 2mm까지 올려 이동했다. 유리와 물은 개별로 끌 수 있다.
- 기존 정렬에서는 구가 수조 중앙을 지나면서 물보다 늦게 그려졌다. [수조](../src/scene/Tank.tsx)에서 후면·측면 유리 → 수면 → 수중 시험체 → 물의 전면 색층 → 전면 유리 순서로 고정했다. 투명 재질은 깊이를 검사하되 깊이 버퍼에 기록하지 않는다.
- Chromium 160 개발 화면 1280×720, DPR 1, X=0, Y=312mm, Z=132mm에서 어두운 배경 [수정 전](../qa/captures/p007-dark-before.png)·[수정 후](../qa/captures/p007-dark-after.png)와 밝은 배경 [수정 전](../qa/captures/p007-light-before.png)·[수정 후](../qa/captures/p007-light-after.png)를 비교했다. 각 배경에서 Z가 −132, −66, 0, 66, 132mm일 때 실제 그리기 순서와 시험체 픽셀을 검사했다. 구가 사라지거나 유리 앞으로 나오지 않았다. 프로덕션에서는 개발 설정이 적용되지 않았다.
- Chrome 159 헤드리스 DPR 2와 자동화용 WebKit 27.2 DPR 1에서도 두 배경의 뒤·중앙·앞에서 합성 순서와 시험체 표시를 확인했다. [단일 프레임 비교](../qa/performance.md)에서 유리와 물을 모두 켜면 수정 전후 각각 124회 그렸다.
- `npm run typecheck`, `npm run lint`, `npm run test`(48건), `npm run build`, `npm run test:e2e`(14건) 모두 종료 코드 0. Safari 26.5는 원격 자동화가 꺼져 있어 실기기 미검증이다. 장시간 성능과 실제 물고기 지느러미는 미검증이며 기존 Vite 번들 크기와 `THREE.Clock`, 헤드리스 `ReadPixels` 경고가 남아 있다.

### P-006 검증 기록 · 2026-12-17

- [P-005 지형](../qa/captures/p005-1280x720.png)과 같은 1280×720 정면에서 [모델 배치 후](../qa/captures/p006-1280x720.png)를 비교했다. 돌과 유목에 그림자를 적용하고 모래길 양옆에 전경·후경 수초를 심었다. [직접 제작한 시제품 GLB 5종](../qa/assets.md)을 로딩했다. 최종 실사 품질은 검증 대기다.
- Chromium 160의 개발·프로덕션에서 각각 두 번 새로고침했다. 매번 seed 42의 93개 배치에서 ID, 모델, 부모, 월드 변환이 일치했다. [16대9](../qa/captures/p006-1280x720.png), [4대3](../qa/captures/p006-960x720.png), [세로](../qa/captures/p006-480x800.png)에서 양쪽 수초와 모래길이 보이고 드래그해도 정면을 유지했다.
- 유목 GLB만 HTTP 404로 응답시키자 해당 유목 한 개만 임시 형상으로 바뀌었다. 콘솔에 해당 요청의 404와 진단 경고 한 건이 남았고 부착 수초 3포기와 나머지 장면은 유지됐다. 정상 시나리오에서 콘솔 오류는 없었다.
- Chrome 159 헤드리스 DPR 2에서 모델별 요청 한 번과 93개 메시의 지오메트리·재질 각 5개 공유를 확인했다. 유목을 왼쪽으로 14mm 옮기면 활착 수초 3포기도 각각 14mm 이동했다. 돌 파일 대신 HTML을 반환한 검사에서는 돌 8개만 대체됐다.
- `npm run typecheck`, `npm run lint`, `npm run test`(48건), `npm run build`, `npm run test:e2e`(12건) 모두 종료 코드 0. 기존 Vite 번들 크기, `THREE.Clock`, 헤드리스 `ReadPixels` 경고가 남아 있다. Safari 실기기와 장시간 성능은 미검증이다.

### P-005 검증 기록 · 2026-12-17

- [빈 수조](../qa/captures/p004-1280x720.png)와 같은 1280×720 정면에서 [지형 적용 후](../qa/captures/p005-1280x720.png)를 비교했다. seed 42의 129×65 격자에 좌우 소일 언덕과 뒤로 좁아지는 모래길을 만들었다. [메시와 입자 텍스처](../qa/assets.md)는 절차 생성했고 외부 모델은 사용하지 않았다.
- [표면 높이](../src/domain/tank/terrain.ts)는 좌측 뒤부터 행 우선으로 저장된 mm를 양선형 보간해 m로 반환한다. 뒤쪽 좌·우 97·112mm, 앞쪽 좌·우 27·26mm, 중앙 46mm 모두 입력·보간값·메시 정점이 일치했다. Chrome 159 헤드리스에서 DPR 2로 1024×640과 520×780을 확인했다. 메시의 월드 범위는 X ±300mm, Z ±150mm, Y 0~145mm로 수위 330mm 아래에 있다.
- Chromium 160에서 개발·프로덕션의 정면 캡처가 [16대9](../qa/captures/p005-1280x720.png), [4대3](../qa/captures/p005-960x720.png), [세로](../qa/captures/p005-480x800.png) 각각 일치했다. 모래길이 양쪽 소일보다 밝게 보이고 드래그해도 구도가 유지됐다. 모래길을 끊던 소일 한 칸을 수정하고 모든 행에서 모래가 이어지는지 검사했다.
- `npm run typecheck`, `npm run lint`, `npm run test`(44건), `npm run build`, `npm run test:e2e`(8건) 모두 종료 코드 0. 브라우저 콘솔 오류는 없었다. Vite 번들 크기와 `THREE.Clock` 경고가 남아 있고 헤드리스 Chromium에서 `ReadPixels` GPU 대기 경고가 관측됐다. Safari 실기기, 장시간 성능과 최종 수중 풍경의 시각 품질은 미검증이다.

### P-004 검증 기록 · 2026-12-17

- [P-003 정면](../qa/captures/p003.png)과 같은 1280×720에서 [스튜디오 적용 후](../qa/captures/p004-1280x720.png)를 비교했다. 기존 수조 치수와 수위를 유지하고 중립 상단광, 보조 환경광, 회녹색 무한 배경과 높이 24mm 받침대를 적용했다. 외부 모델 없이 [절차 생성](../src/scene/Studio.tsx)했으며 받침대 그림자는 정적이다.
- Chromium 160에서 개발·프로덕션 각각 [16대9](../qa/captures/p004-1280x720.png), [4대3](../qa/captures/p004-960x720.png), [세로](../qa/captures/p004-480x800.png)로 창 크기를 변경했다. 유리 네 변과 받침대 아래 여백을 확인했고, 각 크기에서 드래그 전·중·후 캡처가 일치했다. 링크는 프로덕션 DPR 1 기준이다.
- Chrome 159 헤드리스에서도 DPR 2로 같은 세 크기와 390×844에서 정면 고정과 여백을 확인했다. Safari 실기기와 장시간 성능은 미검증이다. 빈 수조 기준이므로 수중 풍경을 추가한 뒤 조명을 다시 살펴본다.
- `npm run typecheck`, `npm run lint`, `npm run test`(15건), `npm run build`, `npm run test:e2e`(8건) 모두 종료 코드 0. 브라우저 콘솔 오류는 없었다. 기존 Vite 번들 크기와 `THREE.Clock` 경고는 남아 있다.

### P-003 검증 기록 · 2026-12-17

- 프로덕션 1280×720, DPR 1 정면에서 [M0의 매듭과 구](../qa/captures/m0.png)를 [P-003 빈 수조](../qa/captures/p003.png)로 교체했다. 수면 깊이를 보이기 위해 정면 투시를 사용했다. [수조](../src/scene/Tank.tsx)는 절차 생성 모델로, 외부 에셋 없이 내부 경계 바깥에 검증용 유리 6mm를 두었다. 최종 조명·받침대와 물·유리의 실사 품질은 판정하지 않았다.
- [치수](../src/presets/quietForest.ts)와 [경계 계산](../src/domain/tank/dimensions.ts)을 분리했다. Chrome 159 헤드리스에서 DPR 2, 1024×640 → 520×780으로 바꾸며 메시의 월드 좌표를 확인했다. 내부 바닥 중심은 (0, 0, 0), X는 ±0.30m, Y는 0~0.36m, Z는 ±0.15m이며 수면은 Y=0.33m였다.
- `npm run typecheck`, `npm run lint`, `npm run test`(15건), `npm run build`, `npm run test:e2e`(8건) 모두 종료 코드 0. Chromium 개발·프로덕션에서 1280×720과 480×800의 양쪽 모서리와 수면 간격을 픽셀로 확인했다. 콘솔 오류는 없었다. M0의 번들 크기·`THREE.Clock` 경고는 남아 있다.

### M0 검증 기록 · 2026-12-17

- 문서와 계약만 있던 저장소에 테스트 장면을 추가했다. [정면 기준 캡처](../qa/captures/m0.png)는 프로덕션 1280×720, DPR 1이다. 조명을 받은 기본 매듭과 구만 사용했다. 실제 어항 모델의 시각 품질과 장시간 성능은 평가하지 않았다.
- [실행 절차](../README.md#검사)에 따라 `npm ci` 후 재검증했다. 처음에는 Vite 개발 서버 중복 실행으로 브라우저 검사가 시작되지 않아 로컬 개발 서버를 재사용하도록 수정했다. 새 서버와 기존 서버에서 모두 통과했다.
- Chromium 160에서 외부 요청을 차단하고 개발·프로덕션 각각 4건을 통과했다. 1280×720 → 480×800에서 두 메시의 픽셀과 캔버스 크기를 확인했다. 그리기 호출을 막은 대조 실험에서는 빈 화면을 검출했다. WebGL 2 생성 실패(`null`·예외) 시 안내가 표시됐고 최종 검사에서 콘솔 오류와 처리되지 않은 예외는 없었다.
- Chrome 159 헤드리스에서도 DPR 2로 창을 줄여 개발 모드 `?debug`의 렌더 횟수 증가와 실픽셀 1536×1024 → 780×1380을 확인했다. Safari 실기기는 미검증이다. Vite의 단일 JS 청크 크기 경고와 R3F 내부의 `THREE.Clock` 사용 중단 예고가 남아 있다.

## 프로토타입 · 20건

| 작업 | 목표 | 상태 | 근거와 다음 작업 |
|---|---|---|---|
| [P-001](prototype/M0.md) | Vite 초기화 | 완료 | `npm run typecheck`, `lint`, `test`([단위 7건](../src/scene/fitScale.test.ts)), `build` 모두 종료 코드 0. 기획·계약 원본 유지. 다음 P-002 |
| [P-002](prototype/M0.md) | Canvas와 디버그 환경 | 완료 | `npm run test:e2e` [8건](../tests/e2e/scene.spec.ts) 통과. 실제 출력·리사이즈·개발 전용 프레임·미지원 안내·콘솔과 [캡처](../qa/captures/m0.png) 확인. 다음 P-003 |
| [P-003](prototype/M1.md) | 어항 모델 | 완료 | [좌표·수위 검사](../src/presets/quietForest.test.ts)와 [브라우저 검사](../tests/e2e/scene.spec.ts) 통과. [정면 캡처](../qa/captures/p003.png)에서 양쪽 모서리·수면 확인. 다음 P-004 |
| [P-004](prototype/M1.md) | 조명과 카메라 | 완료 | [스튜디오](../src/scene/Studio.tsx) 적용. [브라우저 검사](../tests/e2e/scene.spec.ts)로 세 화면 비율에서 수조 전체·여백과 드래그 중·후 정면 고정 확인. 다음 P-005 |
| [P-005](prototype/M2.md) | 지형·재질 | 완료 | [격자·보간 검사](../src/domain/tank/terrain.test.ts), [메시 높이·경계 검사](../src/app/terrain.test.ts), [브라우저 검사](../tests/e2e/scene.spec.ts) 통과. [모래길과 소일](../qa/captures/p005-1280x720.png) 확인. 다음 P-006 |
| [P-006](prototype/M2.md) | 모델 로딩·배치 | 완료 | [GLB 및 부착 검사](../src/app/scenery.test.ts)와 [브라우저 검사](../tests/e2e/scene.spec.ts) 통과. [시제품 93개 배치](../qa/captures/p006-1280x720.png) 재현, 유목 누락 시 대체·진단 확인. 다음 P-007 |
| [P-007](prototype/M3.md) | 유리와 물의 투명도 | 완료 | [브라우저 검사](../tests/e2e/scene.spec.ts) 통과. [어두운 배경](../qa/captures/p007-dark-after.png)과 [밝은 배경](../qa/captures/p007-light-after.png)에서 다섯 깊이의 시험체 표시와 유리 합성 순서 확인. 다음 P-008 |
| [P-008](prototype/M3.md) | 잔물결·카스틱 | 완료 | [시계 검사](../src/scene/water/clock.test.ts)와 [브라우저 검사](../tests/e2e/scene.spec.ts) 통과. 효과별 비활성화, 밝기 변화와 [정면 렌더 비용](../qa/performance.md) 확인. 다음 P-009 |
| [P-009](prototype/M3.md) | 수중 거리와 기포 | 완료 | [수면 경계와 재사용 검사](../src/app/bubbles.test.ts), [브라우저 검사](../tests/e2e/scene.spec.ts) 통과. [두 주기 실측](../qa/performance.md)에서 기포 810회 재사용, 버퍼 1,280바이트 유지. 다음 P-010 |
| [P-010](prototype/M4.md) | 유영 애니메이션 | 완료 | [급정지·회전 검사](../src/domain/fish/swim.test.ts), [몸통·꼬리 연결 검사](../src/app/swim.test.ts), [브라우저 검사](../tests/e2e/scene.spec.ts) 통과. [유영 영상](../qa/captures/p010-swim.webm) 기록. 다음 P-011 |
| [P-011](prototype/M4.md) | 3D 군집 | 완료 | [군집 규칙](../src/domain/fish/steering.test.ts)과 [고정 틱·반복·선회 검사](../src/app/swim.test.ts) 통과. 20·30·60 FPS별 1,800틱 일치. [P-020 반복 개선](../qa/acceptance.md)과 P-012 재검증 완료. 다음 E02-01 |
| [P-012](prototype/M4.md) | 장애물 회피 | 완료 | [경계·통로 검사](../src/domain/fish/avoidance.test.ts), [충돌체 검증](../src/app/scenery.test.ts) 통과. [60분 분량 모의 실행](../qa/performance.md)에서 관통·지속 갇힘 0건. 다음 P-013 |
| [P-013](prototype/M5.md) | 수초 변형 | 완료 | [뿌리·가중치 검사](../src/app/scenery.test.ts), [브라우저 검사](../tests/e2e/scene.spec.ts) 통과. [84포기 잎 끝 이동·재질 3개 공유 확인](../qa/performance.md). 다음 P-014 |
| [P-014](prototype/M5.md) | 환경음 | 완료 | [루프 경계·진폭 검사](../src/scene/audio/loops.test.ts), [재생·음소거·재마운트 검사](../tests/e2e/audio.spec.ts) 통과. [숨김 중 오디오 시각 변화 0ms](../qa/performance.md). 다음 P-015 |
| [P-015](prototype/M6.md) | 품질 프리셋 | 완료 | [시계 검사](../src/scene/water/clock.test.ts), [전환·객체 유지 검사](../tests/e2e/scene.spec.ts) 통과. [실픽셀·렌더 수 기록](../qa/performance.md), High 평균 56.6 FPS. 다음 P-016 |
| [P-016](prototype/M6.md) | 프레임과 탭 수명 | 완료 | [예약 취소](../src/scene/water/clock.test.ts)·[유영 자세 유지](../src/app/swim.test.ts)·[오디오 복귀](../tests/e2e/audio.spec.ts) 검사 통과. [반복 전환 실측](../qa/performance.md). 다음 P-017 |
| [P-017](prototype/M6.md) | 계측 | 완료 | [표본 경계·p95 검사](../src/scene/renderWindow.test.ts), [실제 렌더·패널 제거 검사](../tests/e2e/scene.spec.ts) 통과. [활성·숨김 분리 실측](../qa/performance.md). 다음 P-018 |
| [P-018](prototype/M6.md) | 전체 화면 | 완료 | [자동 숨김·키보드와 포인터 복귀·Esc 종료·거부 후 재시도 검사](../tests/e2e/scene.spec.ts) 통과. [고정 구도와 자원 수 비교](../qa/performance.md). 다음 P-019 |
| [P-019](prototype/M7.md) | 통합 검증 | 검증 대기 | [탭 복귀·자원 해제와 M3 Pro 예비 측정](../qa/performance.md) 확인. M4 16GB에서 60분 실측 후 P-020 판정 재검토 |
| [P-020](prototype/M7.md) | 진입 판단 | 완료 | [10분 관찰과 P-011 재검증](../qa/acceptance.md) 기록. 최종 에셋 검수와 P-019 실측까지 판정 보류. 다음 E02-01 |

## MVP · 35건

| 작업 | 목표 | 상태 | 근거와 다음 작업 |
|---|---|---|---|
| [E01-01](mvp/E01.md) | 어항 생성 | 완료 | [공백 이름·잘못된 수위 거부](../src/domain/tank/emptyTank.test.ts) 및 세 규격의 유효 수위 1,107건에서 양의 물 용량 확인. 다음 E01-02 |
| [E01-02](mvp/E01.md) | 저장 데이터 계약 | 완료 | [SaveV1 구조와 참조 검사](../src/application/validateSave.test.ts)에서 정상 1건 통과, 구조 4건·도메인 6건을 지정 단계에서 거부. 다음 E01-03 |
| [E01-03](mvp/E01.md) | 프리셋 | 완료 | [공통 생성·1배속·상태 독립성](../src/app/session.test.ts)과 [고요한 숲 및 빈 어항 화면](../tests/e2e/scene.spec.ts) 확인. 다음 E02-01 |
| [E02-01](mvp/E02.md) | 편집 진입 | 완료 | [확정본 보존과 유영 고정](../src/app/session.test.ts), [정지·60배속에서 취소 후 시간 정책과 정면 구도 복원](../tests/e2e/scene.spec.ts) 확인. 다음 E02-02 |
| [E02-02](mvp/E02.md) | 오브젝트 변환 | 완료 | [복제 ID·수량 한도와 확정본 보존](../src/app/placementEdit.test.ts), [유목과 수초 동반 변환·표면 스냅·취소](../tests/e2e/scene.spec.ts) 확인. 다음 E02-03 |
| [E02-03](mvp/E02.md) | 지형 브러시 | 완료 | [한 획의 변경 칸과 높이 제한](../src/domain/tank/terrainBrush.test.ts), [뿌리 갱신·명령 수·취소 후 복원](../tests/e2e/scene.spec.ts) 확인. 다음 E02-04 |
| [E02-04](mvp/E02.md) | 배치 검사 | 완료 | [충돌체·유효 용량·유영 공간](../src/domain/tank/layout.test.ts), [사유 표시와 선택·초안·확정본 유지](../tests/e2e/scene.spec.ts) 확인. 다음 E02-05 |
| [E02-05](mvp/E02.md) | 이력과 확정 | 완료 | [500회 이동을 한 명령으로 처리](../tests/e2e/scene.spec.ts), [동반 삭제 후 순서·ID·부착 관계 복원과 적용·취소](../src/app/history.test.ts) 확인. 다음 E03-01 |
| [E03-01](mvp/E03.md) | 카탈로그 | 완료 | [ID 8개와 중복·미등록 참조 검사](../src/app/catalog.test.ts), [빌드에 포함한 GLB 6종 출처 검토](../qa/assets.md) 완료. 다음 E03-02 |
| [E03-02](mvp/E03.md) | 개체 상태 | 완료 | [수량 편집](../qa/captures/e0302-fish.png)과 [삭제·복원 후 다른 개체의 ID·나이·포만감·스트레스·유영 상태 유지](../src/app/fishEdit.test.ts) 확인. 다음 E03-03 |
| [E03-03](mvp/E03.md) | 어종 행동 | 완료 | [세 어종의 혼영 영상](../qa/captures/e0303-mixed.webm)과 [수심·군집 경향](../src/app/species.test.ts), [단일 어종·혼영 공통 경계 검사](../src/app/swim.test.ts) 확인. 다음 E03-04 |
| [E03-04](mvp/E03.md) | 성장 표현 | 완료 | [수초 84포기의 성장 영상](../qa/captures/e0304-growth.webm)과 [성장도 0·0.5·1에서 뿌리·부착점 유지](../src/app/scenery.test.ts), [브라우저 검사](../tests/e2e/scene.spec.ts) 확인. 다음 E04-01 |
| [E04-01](mvp/E04.md) | 고정 틱 | 대기 | — |
| [E04-02](mvp/E04.md) | 환경 변화 | 대기 | — |
| [E04-03](mvp/E04.md) | 조명과 성장 | 대기 | — |
| [E04-04](mvp/E04.md) | 배속과 복원 | 대기 | — |
| [E05-01](mvp/E05.md) | 먹이 | 대기 | — |
| [E05-02](mvp/E05.md) | 부분 환수 | 대기 | — |
| [E05-03](mvp/E05.md) | 조명 설정 | 대기 | — |
| [E05-04](mvp/E05.md) | 트리밍 | 대기 | — |
| [E05-05](mvp/E05.md) | 자동 관리 | 대기 | — |
| [E06-01](mvp/E06.md) | 저장소 | 대기 | — |
| [E06-02](mvp/E06.md) | 버전 처리 | 대기 | — |
| [E06-03](mvp/E06.md) | 자동 저장 | 대기 | — |
| [E06-04](mvp/E06.md) | JSON 백업 | 대기 | — |
| [E07-01](mvp/E07.md) | 시작과 감상 | 대기 | — |
| [E07-02](mvp/E07.md) | 패널 | 대기 | — |
| [E07-03](mvp/E07.md) | 품질 | 대기 | — |
| [E07-04](mvp/E07.md) | 오류 처리 | 대기 | — |
| [E07-05](mvp/E07.md) | 정적 배포 준비 | 대기 | — |
| [E08-01](mvp/E08.md) | E2E | 대기 | — |
| [E08-02](mvp/E08.md) | 성능 | 대기 | — |
| [E08-03](mvp/E08.md) | 경계 조건 | 대기 | — |
| [E08-04](mvp/E08.md) | 에셋 검토 | 대기 | — |
| [E08-05](mvp/E08.md) | 사용자 평가 | 대기 | — |

[개발 인계 순서](../docs/07-codex-handoff.md) · [처음으로](../README.md)
