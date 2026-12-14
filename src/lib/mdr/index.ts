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
