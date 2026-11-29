# 11 첫 사용 흐름 고치기

- 묶음: 제품 품질 · 시작 조건: 바로 가능

## 목표
새 기능 없이, 처음 쓰는 사람이 컨셉 한 줄 → 결과 화면까지 가는 길에서
막히는 5곳을 고친다.

## 왜
2026-11-30에 빌드해서 390px·1280px로 12개 화면을 띄우고
"집에서 쓰는 소변 호르몬 측정기, 스마트폰 연동"을 넣어 확인했다.
가로 넘침 0건, 콘솔 오류 0건. 문제는 아래 5개다.

## 고칠 것 (순서대로)

### 1. 컨셉으로 알 수 있는 분류 질문을 다시 묻지 않기 (가장 중요)
- 증상: 소변 호르몬 자가검사인데 /auto/overview "지금 할 일" 1~3위가
  감염병·혈액형·조직 적합성 질문이다. /auto/docs에서 분류 질문 8개가
  미답으로 남아 등급이 계속 "잠정 추천"이다.
- 대상 필드: rule1to3Flags 의 transmissibleAgent, bloodGrouping,
  tissueTyping, geneticTesting, cancerScreening, companionDiagnostic,
  congenitalScreening, lifeThreatening
- 고치는 법: analyte.preset 이 LH·hCG·glucose·cholesterol·urine-cells·
  other(FSH) 로 정해지면 위 필드를 "아니오"로 추정 채움한다.
  기존 추정 칩(ConceptBox의 "자동으로 채운 칸")에 같이 보여 주고
  "모두 맞아요" 한 번으로 확인받는다.
- 지킬 것: 추정값은 "(추정)" 표시를 유지한다. 사람이 확인하기 전에는
  등급을 확정할 수 없어야 한다(CLAUDE.md 절대 규칙 2). preset 이
  없거나 감염병 계열이면 채우지 않는다. 사람이 이미 답한 값은
  덮어쓰지 않는다.
- 관련 파일: src/lib/concept.ts, src/lib/nextActions.ts,
  src/components/auto/ConceptBox.tsx, src/lib/rules/classify.ts
- 테스트: concept.test.ts, nextActions.test.ts 에 위 컨셉 사례 추가

### 2. 결과 화면 맨 위 버튼 정리
- 증상: /auto/overview 에서 "문서 공장 건물로 보기 · 진행률"이
  주 버튼으로 "지금 할 일"보다 위에 있다.
- 고치는 법: "지금 할 일" 카드를 맨 위로, 공장 버튼은 화면 아래
  보조 링크로 내린다.
- 관련 파일: src/components/auto/OverviewPage.tsx (231행 근처)

### 3. 긴 화면 접기
- 측정(390px): /auto 12,938px·버튼 175개, /auto/docs 11,344px·161개,
  /auto/transport 10,685px, /write 13,797px
- 고치는 법: 섹션을 접힌 상태로 시작하고 미입력 개수를 제목에 표시.
  /auto/docs 문서 목록은 "필수만" 필터를 기본값으로.
- 완료 기준: 네 화면 모두 처음 열었을 때 390px에서 5,000px 이하
- 관련 파일: SpecPage.tsx, DocSetPage.tsx, TransportPage.tsx, WriteHub.tsx

### 4. 등급 문구의 단정 표현 (이슈 F-11, F-14)
- 증상: 분석물이 미정이거나 other 인데 "Rule 4(a)에 따라 C입니다"로
  끝난다. FSH 자동 문구가 "여부 확인 보조"로 들어가 진단처럼 읽힌다.
- 고치는 법: classify.ts 의 preset null/other 분기에
  "(Rule 4(a) 예외 목록 원문 확인 필요)" 꼬리말 추가.
  concept.ts 의 DECISION.other 옆에 "앱이 추정한 문구 — 안전·광고
  문구는 RA 담당자가 확정" 안내 추가.
- 규정 내용 자체는 바꾸지 않는다(02 묶음 몫).
- 관련 파일: src/lib/rules/classify.ts (118~135행), src/lib/concept.ts

### 5. 자잘한 불일치
- README 는 IVDR 문서 76종, /auto/docs 화면은 77개 → 한 곳에서 세기
- TracePage.tsx 56행 삭제 버튼 32×32, 193행 "검토함" minHeight 36
  → 둘 다 40px 이상으로 (3차 점검 V-1)

## 뺄 것
- 새 화면·새 인증·새 국가
- 규칙 데이터 변경(02 규정 원문 대조에서)
- AI 서버, 다중 사용자

## 완료 기준
- npm run typecheck, npm test, npm run build 통과
- Playwright로 390·1280에서 같은 컨셉을 넣었을 때
  "지금 할 일"에 감염병·혈액형·조직 적합성 질문이 없다
- 가로 넘침 0건, 콘솔 오류 0건 유지
- docs/PRD.md 출시 이력과 projects/README.md 표 갱신

## 진행 메모 (계획 단계에서 확인)
- 확인용 컨셉 "집에서 쓰는 소변 호르몬 측정기, 스마트폰 연동"은 '호르몬'만으로 검사 대상(preset)이 정해지지 않는다.
  그래서 preset이 비어 있으면 "지금 할 일"에서 분류 질문을 미루고 "검사 대상 고르기"를 먼저 보여 준다(고르면 분류 질문이 추정으로 채워짐).
- 지금까지는 한 줄 설명의 추정값이 남아 있어도 등급 확정이 막히지 않았다. 등급 입력(사용자·검사 대상·분류 질문)에 추정이 남아 있으면 확정을 막는다.
