# 12 포장·운송 밸리데이션

- 묶음: 제품 기능 확장 · 시작 조건: **새 세션에서 시작** (목표·범위는 첫 대화에서 정한다)

## 목표
포장 밸리데이션과 운송 밸리데이션을 계획 → 결과 입력 → 문서까지 이어지게 만든다. 지금은 운송·포장 판정과 체크리스트까지만 있다.

## 왜
- 운송 화면은 어떤 규격과 시험이 필요한지 판정하고 포장 체크리스트를 보여 준다. 하지만 시험 결과를 넣거나 추적성(검증·증거)과 잇는 길이 없다.
- 운송 밸리데이션 문서(`transport-validation`)는 있지만, 포장 밸리데이션은 따로 나뉘어 있지 않다.

## 지금 있는 것
- `src/lib/transport/` (순수 함수, 테스트 `transport.test.ts`)
  - `facts.ts`: 제품 정보 → 운송 사실값(무게·부피·콜드체인·목적지). 모르면 null
  - `standards.ts`: 적용 규격과 이유 — ISTA 3A, ASTM D4169(대안), ISTA 7E(콜드체인), PPWR 등. PPWR은 원문 확인 필요(verify)
  - `packaging.ts`: 1차(파우치)·2차(키트 상자)·3차(출하 박스)·PPWR 체크리스트
  - `testPlan.ts`: 운송 시험 순서(ISTA 3A 경로)와 판정 기준. 낙하 높이·진동 강도 같은 수치는 넣지 않고 원문 표를 따르라고만 쓴다
  - `process.ts`: 출하 → 수령 단계별 위험·관리·기록
- 화면: `/auto/transport` (`src/components/auto/TransportPage.tsx`) — 결과 4블록(규격·포장·시험·과정)
- 문서 템플릿: `transport-validation` "운송(수송) 밸리데이션 (ISTA 3A)" 9개 섹션 (`src/data/documents.ts`)
- 검토 체크리스트 E-04: PPWR 원문 확인 필요 (`docs/review-checklist.md`)

## 범위 (첫 대화에서 정할 것)
- 포장 밸리데이션과 운송 밸리데이션을 어떻게 나눌지
  - 예: 포장 = 밀봉·포장재·라벨 유지, 운송 = 낙하·진동·온도
  - 포장 쪽 규격(예: ISO 11607 해당 여부)은 제품이 멸균품인지 등 사람이 확인해야 한다
- 실험계획(`src/lib/planner`)과 결과 입력에 시험을 넣을지, 추적성(VFY·증거)과 잇을지
- 새 문서 템플릿이 필요한지. 섹션은 끝에만 추가한다(CLAUDE.md 규칙 3)
- 다룰 시장(EU·한국·미국)

뺄 것(제안)
- 시험 수행, 시험 기관 선정
- 규격 원문 표의 수치 입력(낙하 높이·진동 PSD·박스 수 등)

## 원칙
- 규격 수치·합격 기준은 지어내지 않는다. `[사양: …]`·`[실험 후 입력]`으로 둔다.
- 2차 자료로 넣는 규정에는 출처·확인 날짜와 "원문 확인 필요"를 단다.
- 판단 로직은 `src/lib`의 순수 함수로 짜고 `*.test.ts`를 붙인다.

## 관련 파일
- `src/lib/transport/*`
- `src/components/auto/TransportPage.tsx`
- `src/data/documents.ts` (`transport-validation`)
- `src/lib/planner/`, `src/lib/results.ts`, `src/lib/trace.ts` (연결할 경우)

## 선행 조건
- 없음. 다만 규격·규정 원문(ISTA, ASTM, ISO, PPWR)을 대조하려면 사람이 원문을 보거나 세션 네트워크 허용이 필요하다.

## 완료 기준 (초안 — 첫 대화에서 확정)
- 포장·운송 밸리데이션 계획이 제품 정보로 만들어지고, 결과를 넣을 수 있다.
- 결과가 문서 초안과 추적성에 근거 원장과 함께 나온다.

## 새 대화 첫 문장
> CLAUDE.md와 projects/12-packaging-transport-validation/BRIEF.md를 읽고, 계획부터 세워줘.
