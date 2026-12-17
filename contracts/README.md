# SaveV1 계약 검증

- [JSON Schema 2020-12](save-v1.schema.json)
- [Quiet Forest 정상 예제](fixtures/quiet-forest.v1.json)
- [거부 사례 10건](fixtures/rejection-cases.json)

이 폴더는 구현 전 기준 자료다. E01-02에서 스키마를 src/contracts로, 입력 자료를 tests/fixtures로 옮기면 링크도 함께 수정한다. 같은 스키마의 복사본을 여러 곳에서 유지하지 않는다.

1. 정상 예제를 읽고 구조 검증과 도메인 검증을 통과시키며 예제의 10마리를 확인한다.
2. 거부 사례마다 원본을 새로 복제한다. path는 JSON Pointer, replace는 해당 위치에 대입할 값이다. 직전 실패 입력에 다음 변경을 누적하지 않는다.
3. schema 4건은 최신 스키마 검증에서 거절한다. 도메인 검사까지 넘기지 않는다. domain 6건은 스키마를 통과하고 격자 길이, ID 중복, 부모 참조, 지형과 수위, 카탈로그, 수조 높이 검사에서 각각 거절한다.
4. 실제 가져오기 테스트에서는 잘못된 입력으로 인해 기존 확정 문서와 revision이 변경되지 않는지도 확인한다.

테스트용 ID는 rock-a, wood-a, anubias-a, carpet-a, stem-a, neon-tetra, guppy, corydoras다. 예제의 시간은 오전 9시 59분 50초이며 60배속에서 1초 뒤 자동 급여 1회를 기대한다. 시간 테스트에서는 현실 시계를 고정하고 브라우저 저장본의 오프라인 진행과 섞지 않는다.

[세부 규칙](../docs/06-technical-architecture.md)
