// =====================================================================
// src/lib/mdr/index.ts
// EU MDR(Regulation (EU) 2017/745) 소프트웨어 등급 추천 — Annex VIII Rule 11.
// 추천일 뿐이다. 사람이 확정한다. 빈 칸은 더 엄격한 쪽으로 가정하고 "(가정)"을 단다.
// Rule 11 문장은 EUR-Lex 원문과 대조했다(2026-12-13). 그 밖의 조항은 2차 자료 기준이라
// verify: true 와 "원문 확인 필요"를 단다. 순수 함수 (DOM 의존 금지).
// =====================================================================

import type { MdrDecisionImpact, ProductSpec } from "../../data/spec/types";
import { emptySpec } from "../../data/spec/validate";

export type MdrClass = "I" | "IIa" | "IIb" | "III";
export type MdrStatus = "recommended" | "provisional" | "needs-review" | "ivdr";

/** 규칙 코드가 RA 담당자 검토를 받았는지 — 검토 후 이름·날짜를 채운다 */
export const MDR_RULES_REVIEWED: { by: string | null; date: string | null } = { by: null, date: null };

/** 원문 대조 상태 — checked가 있으면 EUR-Lex 원문과 맞춰 본 것 */
export const MDR_SOURCES = {
  rule11: { ref: "Regulation (EU) 2017/745 Annex VIII 6.3 Rule 11", checked: "2026-12-13" as string | null },
  art52: { ref: "Regulation (EU) 2017/745 Article 52(1)·(2)", checked: "2026-12-13" as string | null },
  art52Classes: { ref: "Regulation (EU) 2017/745 Article 52(3)~(7) — 등급별 절차", checked: null as string | null },
  impl33: { ref: "Regulation (EU) 2017/745 Annex VIII Chapter II 3.3 — 소프트웨어 적용 규칙", checked: null as string | null },
  mdcg201911: { ref: "MDCG 2019-11 — 소프트웨어 자격·분류 지침", checked: null as string | null },
};

/** Rule 11 원문 (EUR-Lex, 2026-12-13 대조) — 화면·문서에 그대로 보여 준다 */
export const RULE11_TEXT = [
  "Software intended to provide information which is used to take decisions with diagnosis or therapeutic purposes is classified as class IIa, except if such decisions have an impact that may cause: — death or an irreversible deterioration of a person's state of health, in which case it is in class III; or — a serious deterioration of a person's state of health or a surgical intervention, in which case it is classified as class IIb.",
  "Software intended to monitor physiological processes is classified as class IIa, except if it is intended for monitoring of vital physiological parameters, where the nature of variations of those parameters is such that it could result in immediate danger to the patient, in which case it is classified as class IIb.",
  "All other software is classified as class I.",
];

export interface MdrResult {
  value: MdrClass | null;
  status: MdrStatus;
  rule: string;
  rationale: string[];
  /** 아직 답하지 않은 칸 (스펙 경로) */
  openQuestions: string[];
  /** 빈 칸이라 더 엄격한 쪽으로 가정한 칸 — 하나라도 있으면 확정할 수 없다 */
  assumed: string[];
  /** 원문 확인이 필요한 안내 */
  verifyNotes: string[];
}

const IMPACT_CLASS: Record<MdrDecisionImpact, MdrClass> = { "death-irreversible": "III", "serious-surgery": "IIb", other: "IIa" };
const IMPACT_KO: Record<MdrDecisionImpact, string> = {
  "death-irreversible": "사망이나 회복할 수 없는 건강 악화",
  "serious-surgery": "심각한 건강 악화나 수술",
  other: "그보다 가벼운 영향",
};

/** MDR 소프트웨어 등급 추천 (Rule 11) */
export function classifyMdrSw(s: ProductSpec): MdrResult {
  const m = s.mdr;
  const openQuestions: string[] = [];
  const assumed: string[] = [];
  const rationale: string[] = [];
  const verifyNotes: string[] = [];

  // 체외진단 정보 SW → IVDR 쪽 (자격 판단은 원문 확인 필요)
  if (m.specimenInfo === true) {
    return {
      value: null, status: "ivdr", rule: "자격 판정",
      rationale: ["사람 몸에서 채취한 검체를 검사한 정보만 다루는 소프트웨어는 MDR이 아니라 IVDR(체외진단) 대상일 수 있어요. IVDR 분류 화면에서 판정해 주세요."],
      openQuestions: [], assumed: [],
      verifyNotes: [`IVD 소프트웨어 자격 판단 — ${MDR_SOURCES.mdcg201911.ref} (원문 확인 필요)`],
    };
  }
  if (m.specimenInfo === null) openQuestions.push("mdr.specimenInfo");

  let value: MdrClass;
  let rule = "Rule 11";
  if (m.purpose === "decision") {
    if (m.decisionImpact) {
      value = IMPACT_CLASS[m.decisionImpact];
      rationale.push(`진단·치료 결정에 쓰는 정보를 주고, 그 결정이 미칠 수 있는 영향이 '${IMPACT_KO[m.decisionImpact]}'이라 Rule 11에 따라 Class ${value}예요.`);
    } else {
      value = "III";
      assumed.push("mdr.decisionImpact");
      openQuestions.push("mdr.decisionImpact");
      rationale.push("진단·치료 결정에 쓰는 정보를 주는데, 결정의 영향을 아직 정하지 않았어요. 더 엄격한 쪽인 Class III로 가정했어요(가정).");
    }
  } else if (m.purpose === "monitor") {
    if (m.vitalImmediateDanger === true) {
      value = "IIb";
      rationale.push("생명 징후를 감시하고, 그 변화가 환자에게 즉각 위험이 될 수 있어 Rule 11에 따라 Class IIb예요.");
    } else if (m.vitalImmediateDanger === false) {
      value = "IIa";
      rationale.push("몸의 생리 과정을 감시하는 소프트웨어라 Rule 11에 따라 Class IIa예요.");
    } else {
      value = "IIb";
      assumed.push("mdr.vitalImmediateDanger");
      openQuestions.push("mdr.vitalImmediateDanger");
      rationale.push("생리 과정을 감시하는데, 생명 징후·즉각 위험 여부를 아직 정하지 않았어요. 더 엄격한 쪽인 Class IIb로 가정했어요(가정).");
    }
  } else if (m.purpose === "other") {
    value = "I";
    rationale.push("진단·치료 결정 정보도, 생리 과정 감시도 아닌 그 밖의 소프트웨어라 Rule 11에 따라 Class I이에요.");
  } else {
    value = "III";
    rule = "Rule 11 (용도 미정)";
    assumed.push("mdr.purpose");
    openQuestions.push("mdr.purpose");
    rationale.push("소프트웨어가 하는 일을 아직 정하지 않았어요. Rule 11에서 가장 엄격한 Class III로 가정했어요(가정).");
  }

  // 다른 기기를 구동하는 SW (Annex VIII 3.3 — 원문 확인 필요)
  let needsReview = false;
  if (m.drivesDevice === true) {
    needsReview = true;
    rationale.push("다른 의료기기를 움직이거나 그 사용에 영향을 줘요. 이 경우 그 기기와 같은 등급으로 볼 수 있어, 기기 등급과 Rule 11 등급 중 높은 쪽을 담당자가 확인해야 해요.");
    verifyNotes.push(`기기 구동 소프트웨어의 등급 — ${MDR_SOURCES.impl33.ref} (원문 확인 필요)`);
  } else if (m.drivesDevice === null) openQuestions.push("mdr.drivesDevice");
  if (m.standalone === null) openQuestions.push("mdr.standalone");

  const status: MdrStatus = needsReview ? "needs-review" : assumed.length || openQuestions.length ? "provisional" : "recommended";
  return { value, status, rule, rationale, openQuestions, assumed, verifyNotes };
}

/** 확정할 수 있는지 — 가정이 남았거나 담당자 확인이 필요하면 안 된다 (절대 규칙 2) */
export function mdrConfirmable(r: MdrResult): boolean {
  return r.value !== null && r.assumed.length === 0 && r.status === "recommended";
}

export interface MdrRouteStep { text: string; verify: boolean }

/** 등급별 적합성 평가 경로 — Art.52(1)·(2)만 원문 대조, 등급별 절차는 2차 자료 기준 */
export function mdrRoute(cls: MdrClass | null): MdrRouteStep[] {
  const common: MdrRouteStep = { text: "시장에 내놓기 전에 Annex IX~XI의 적합성 평가 절차를 거쳐야 해요 (Art.52(1)).", verify: false };
  if (!cls) return [common];
  const byClass: Record<MdrClass, string[]> = {
    I: ["기술문서를 작성하고 EU 적합성 선언을 해요 — 소프트웨어만인 Class I은 인증기관(NB) 심사 없이 진행해요."],
    IIa: ["인증기관(NB)이 품질경영시스템(QMS)을 심사해요 (Annex IX).", "NB가 대표 기기의 기술문서를 평가해요."],
    IIb: ["인증기관(NB)이 품질경영시스템을 심사해요 (Annex IX).", "NB가 기술문서를 평가해요."],
    III: ["인증기관(NB)이 품질경영시스템을 심사해요 (Annex IX).", "NB가 기기마다 기술문서를 평가해요."],
  };
  return [common, ...byClass[cls].map((text) => ({ text, verify: true }))];
}

/** Annex VIII Rule 1~22 틀 — 이번에는 Rule 11만 구현. 제목은 원문 대조한 것만 적는다 */
export interface MdrRuleRow { no: number; title: string; implemented: boolean }
export const MDR_RULES: MdrRuleRow[] = Array.from({ length: 22 }, (_, i) => {
  const no = i + 1;
  if (no === 11) return { no, title: "소프트웨어", implemented: true };
  if (no === 12) return { no, title: "의약품·체액 등을 몸에 넣거나 빼는 능동 기기", implemented: false };
  return { no, title: "[____]", implemented: false };
});

/** 예시 — 진단 결정 정보를 주는 독립 앱. 값은 예시이고 등급은 규칙이 계산한다 */
export function exampleSamdSpec(): ProductSpec {
  const s = emptySpec();
  s.identity = { productName: "(예시) 수면 무호흡 선별 보조 앱", model: "SAMD-01", manufacturerName: "(예시) 제조사", manufacturerCountry: "대한민국", manufacturerIsEU: false, basicUdiDi: null };
  s.productType = "software";
  s.markets = ["EU"];
  s.user = "lay";
  s.software = { hasApp: true, isMdsw: true };
  s.mdr = { standalone: true, drivesDevice: false, specimenInfo: false, purpose: "decision", decisionImpact: "other", vitalImmediateDanger: null };
  return s;
}

// ---------------------------------------------------------------------
// MDR 문서 세트 — IVDR 문서와의 차이. 새 템플릿은 만들지 않고, 다시 쓸 IVDR 문서를 연결한다.
// 조항·주기는 2차 자료 기준이라 verify: true (원문 확인 필요).
// ---------------------------------------------------------------------

export type MdrDocStatus = "required" | "conditional" | "excluded" | "check";
export const MDR_DOC_STATUS_LABEL: Record<MdrDocStatus, string> = { required: "필수", conditional: "해당 시", excluded: "불필요", check: "확인 필요" };
export interface MdrDoc {
  id: string;
  title: string;
  status: MdrDocStatus;
  reason: string;
  /** IVDR용으로 만든 문서 중 다시 쓸 수 있는 것 (docTree 잎 id) */
  reuse: string[];
  /** IVDR과 무엇이 다른지 */
  diff: string;
  verify: boolean;
}

export function mdrDocSet(s: ProductSpec, cls: MdrClass | null): MdrDoc[] {
  const high = cls === "IIa" || cls === "IIb" || cls === "III";
  const networked = s.software.hasApp;
  return [
    { id: "mdr-td", title: "기술문서 (Annex II)", status: "required", reason: "모든 등급에 필요해요.", reuse: ["device-description", "intended-purpose", "classification-rationale", "design-manufacturing-info"], diff: "목차 구성은 비슷하지만 MDR Annex II 항목으로 다시 맞춰야 해요.", verify: true },
    { id: "mdr-gspr", title: "일반 안전·성능 요구사항(GSPR) 체크리스트 (Annex I)", status: "required", reason: "기술문서의 핵심 표예요.", reuse: ["tech-doc-toc-gspr"], diff: "MDR Annex I은 IVDR Annex I과 조항 번호·내용이 달라요. 소프트웨어 조항(전자 프로그래밍 시스템)을 따로 봐야 해요.", verify: true },
    { id: "mdr-cer", title: "임상평가 계획·보고서 (Art.61, Annex XIV Part A)", status: "required", reason: "등급과 관계없이 임상평가가 필요해요.", reuse: ["performance-eval-plan"], diff: "IVDR의 성능평가(과학적 타당성·분석 성능·임상 성능) 대신 MDR 임상평가로 써요. 틀만 참고할 수 있어요.", verify: true },
    { id: "mdr-pmcf", title: "시판 후 임상 추적(PMCF) 계획·보고서 (Annex XIV Part B)", status: "required", reason: "필요 없다고 판단하면 그 근거를 시판 후 감시 계획에 적어요.", reuse: [], diff: "IVDR의 PMPF(시판 후 성능 추적)에 해당해요.", verify: true },
    { id: "mdr-sw", title: "소프트웨어 수명주기 문서 (IEC 62304)", status: "required", reason: "의료기기 소프트웨어라 개발·검증·유지보수 기록이 필요해요.", reuse: ["sw-validation"], diff: "IVDR 앱 검증 문서를 그대로 이어 쓸 수 있어요. 소프트웨어 안전 등급은 MDR 위험 분석으로 다시 정해요.", verify: false },
    { id: "mdr-usability", title: "사용적합성 파일 (IEC 62366-1)", status: "required", reason: "사용 오류가 위험으로 이어지는지 봐요.", reuse: ["usability-file"], diff: "같은 규격이라 대부분 다시 쓸 수 있어요.", verify: false },
    { id: "mdr-risk", title: "위험관리 계획·파일 (ISO 14971)", status: "required", reason: "모든 의료기기에 필요해요.", reuse: ["risk-management-plan", "risk-management-file"], diff: "같은 규격이에요. 위해요인은 소프트웨어 기준으로 다시 찾아야 해요.", verify: false },
    { id: "mdr-cyber", title: "사이버보안 (MDCG 2019-16)", status: networked === false ? "check" : "required", reason: networked === false ? "연결 기능이 없다고 답했어요. 필요한지 확인해 주세요." : "앱·네트워크로 동작하는 소프트웨어라 사실상 꼭 필요해요.", reuse: ["cybersecurity"], diff: "IVDR과 같은 지침을 써요.", verify: true },
    { id: "mdr-label", title: "라벨·사용설명서", status: "required", reason: "소프트웨어도 라벨(화면 정보)과 사용설명서가 필요해요. 전자 사용설명서를 쓸 수 있는지 확인해요.", reuse: ["labelling-spec", "ifu"], diff: "MDR Annex I 23장 기준으로 다시 맞춰요.", verify: true },
    { id: "mdr-udi", title: "UDI 부여 (Basic UDI-DI, 소프트웨어 UDI 규칙)", status: "required", reason: "소프트웨어는 버전이 바뀔 때 UDI를 새로 줘야 하는 경우가 있어요.", reuse: ["udi-assignment"], diff: "소프트웨어 버전별 UDI 규칙을 따로 확인해야 해요.", verify: true },
    { id: "mdr-pms", title: "시판 후 감시 계획 (Annex III)", status: "required", reason: "모든 등급에 필요해요.", reuse: ["pms-plan"], diff: "구조는 비슷해요.", verify: true },
    {
      id: "mdr-psur", title: high ? "주기적 안전성 최신 보고서 (PSUR)" : "시판 후 감시 보고서",
      status: cls === null ? "check" : "required",
      reason: cls === null ? "등급이 정해지면 정해져요." : high ? "Class IIa 이상은 PSUR을 정해진 주기로 고쳐 써요. 주기는 등급마다 달라요." : "Class I은 PSUR 대신 시판 후 감시 보고서를 필요할 때 고쳐 써요.",
      reuse: high ? ["psur"] : ["pms-report"], diff: "주기가 IVDR과 달라요.", verify: true,
    },
    { id: "mdr-sscp", title: "안전성·임상 성능 요약(SSCP)", status: cls === "III" ? "required" : cls === null ? "check" : "excluded", reason: cls === "III" ? "Class III 기기는 요약을 만들어 공개해요." : cls === null ? "등급이 정해지면 정해져요." : "Class III·이식형이 아니면 필요 없어요.", reuse: [], diff: "IVDR의 SSP에 해당해요.", verify: true },
    { id: "mdr-doc", title: "EU 적합성 선언", status: "required", reason: "모든 등급에서 제조자가 선언해요.", reuse: ["declaration-of-conformity"], diff: "MDR 조항과 등급으로 고쳐 써요.", verify: true },
    { id: "mdr-prrc", title: "규제 준수 책임자(PRRC) 지정", status: "required", reason: "제조자는 규제 준수 책임자를 둬야 해요.", reuse: [], diff: "IVDR과 같은 제도예요.", verify: true },
  ];
}
