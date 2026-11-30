// =====================================================================
// src/lib/reports/verificationSummary.ts
// 검증 요약 — 시험별 계획(규격·합격 기준)·결과·판정·연결 REQ/RSK.
// 결과·판정은 결과 입력에서만 가져온다. 비어 있으면 [실험 후 입력].
// =====================================================================

import type { StudyPlan } from "../planner";
import { VERDICT_KO, type ResultsMap } from "../results";
import type { Trace } from "../trace";
import type { EvidenceTag } from "../evidence";
import { confirmedPct, draftBanner, TAG_LABEL, BLANK, type ReportModel } from "./model";

export const PENDING = "[실험 후 입력]";
const STATUS_KO: Record<StudyPlan["status"], string> = { required: "필수", recommended: "권장", optional: "선택", excluded: "제외", unknown: "확인 필요" };

export interface VerificationInput {
  plans: StudyPlan[];
  results: ResultsMap;
  trace: Trace;
  productName: string | null;
  date: string;
}

export const VERIFICATION_HEAD = ["VFY", "시험", "필수 여부", "규격·가이드", "합격 기준 (계획)", "결과 요약", "판정", "날짜", "원자료", "연결 REQ", "연결 RSK", "근거"];

/** 표 행 — 엑셀·Word가 같이 쓴다 */
export function verificationRows(x: VerificationInput): { rows: string[][]; tags: EvidenceTag[] } {
  const plans = x.plans.filter((p) => p.status !== "excluded");
  const tags: EvidenceTag[] = [];
  const rows = plans.map((p) => {
    const id = `VFY-${p.id}`;
    const r = x.results[p.id];
    const reqs = x.trace.rows.filter((row) => row.vfy.some((v) => v.id === id)).map((row) => row.req.id);
    const risks = x.trace.risks.filter((k) => k.vfy.includes(id)).map((k) => k.id);
    const tag: EvidenceTag = r?.verdict ? "input" : "missing";
    tags.push(tag);
    return [
      id,
      p.title,
      STATUS_KO[p.status],
      p.standards.join(", ") || BLANK,
      p.acceptance.join("\n") || BLANK,
      r?.summary?.trim() || PENDING,
      r?.verdict ? VERDICT_KO[r.verdict] : PENDING,
      r?.date ?? BLANK,
      r?.rawRef ?? BLANK,
      reqs.join(", ") || "—",
      risks.join(", ") || "—",
      TAG_LABEL[tag],
    ];
  });
  return { rows, tags };
}

export function verificationReportModel(x: VerificationInput): ReportModel {
  const { rows, tags } = verificationRows(x);
  const pct = confirmedPct(tags);
  const n = (v: string) => rows.filter((r) => r[6] === v).length;
  return {
    id: "verification-summary",
    title: "검증 요약 (Verification Summary)",
    subtitle: `${x.productName ?? "[제품명 미입력]"} · 작성일 ${x.date}`,
    banner: draftBanner(pct),
    landscape: true,
    sections: [
      {
        heading: "1. 요약",
        table: {
          head: ["항목", "수"],
          rows: [["계획된 시험", String(rows.length)], ["합격", String(n("합격"))], ["불합격", String(n("불합격"))], ["진행 중", String(n("진행 중"))], ["결과 없음", String(n(PENDING))]],
          widths: [60, 40],
        },
      },
      { heading: "2. 시험별 결과", paras: ["판정은 결과 입력에 사람이 넣은 값만 쓴다. 합격 기준은 계획 단계의 제안이므로 회사 기준으로 확정한다."], table: { head: VERIFICATION_HEAD, rows, widths: [8, 12, 5, 9, 14, 12, 6, 7, 7, 8, 7, 5] } },
      {
        heading: "3. 근거 원장",
        paras: [`결과가 들어온 시험 = 입력, 결과가 없는 시험 = 누락. 근거 확정 = ${pct}%.`],
        table: { head: ["태그", "시험 수"], rows: [[TAG_LABEL.input, String(tags.filter((t) => t === "input").length)], [TAG_LABEL.missing, String(tags.filter((t) => t === "missing").length)]], widths: [60, 40] },
      },
      { heading: "4. 검토·승인", table: { head: ["역할", "이름", "서명", "날짜"], rows: [["작성", BLANK, BLANK, BLANK], ["검토 (QA)", BLANK, BLANK, BLANK], ["승인", BLANK, BLANK, BLANK]], widths: [25, 25, 25, 25] } },
    ],
  };
}

/** 보고서 모델 → 엑셀 시트 (머리행 + 표 행). 표가 있는 절마다 시트 하나가 아니라 지정한 절의 표만 쓴다 */
export function sectionTableRows(m: ReportModel, headingIncludes: string): string[][] {
  const t = m.sections.find((s) => s.heading.includes(headingIncludes))?.table;
  return t ? [t.head, ...t.rows] : [];
}
