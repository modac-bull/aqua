# SaveV1 계약 검증

- [JSON Schema 2020-12](../src/contracts/save-v1.schema.json)
- [Quiet Forest 정상 예제](../tests/fixtures/quiet-forest.v1.json)
- [거부 사례 10건](../tests/fixtures/rejection-cases.json)

스키마를 변경하면 `npm run generate:save`로 [SaveV1 타입](../src/contracts/generated/save-v1.ts)을 다시 생성한다. `npm run typecheck`와 [CI](../.github/workflows/save-contract.yml)는 재생성한 결과를 파일과 비교한다. 생성 파일을 직접 고치거나 스키마 복사본을 따로 유지하지 않는다.

[validateSaveV1](../src/application/validateSave.ts)은 파싱한 값과 읽기 전용 카탈로그를 받는다. [구조 검사](../src/contracts/save.ts)를 통과한 값만 [어항 검사](../src/domain/tank/validate.ts)에 넘긴다. 성공하면 원래 값을 반환하고, 실패하면 `rejectAt`과 오류 메시지를 반환한다. 입력을 수정하거나 저장하지 않는다.

## 계약 테스트

`npm run test`에서 [다음 사례](../src/application/validateSave.test.ts)를 검사한다.

1. 정상 예제를 읽고 구조 검증과 도메인 검증을 통과시키며 예제의 10마리를 확인한다.
2. 거부 사례마다 원본을 새로 복제한다. path는 JSON Pointer, replace는 해당 위치에 대입할 값이다. 직전 실패 입력에 다음 변경을 누적하지 않는다.
3. schema 4건은 최신 스키마 검증에서 거절한다. 도메인 검사까지 넘기지 않는다. domain 6건은 스키마를 통과하고 격자 길이, ID 중복, 부모 참조, 지형과 수위, 카탈로그, 수조 높이 검사에서 각각 거절한다.

[E06](../tasks/mvp/E06.md)의 실제 가져오기 테스트에서는 잘못된 입력으로 인해 기존 확정 문서와 revision이 변경되지 않는지도 확인한다.

테스트용 ID는 rock-a, wood-a, anubias-a, carpet-a, stem-a, neon-tetra, guppy, corydoras다. 예제의 시간은 오전 9시 59분 50초이며 60배속에서 1초 뒤 자동 급여 1회를 기대한다. 시간 테스트에서는 현실 시계를 고정하고 브라우저 저장본의 오프라인 진행과 섞지 않는다.

[세부 규칙](../docs/06-technical-architecture.md)
