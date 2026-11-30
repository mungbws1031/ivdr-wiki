// =====================================================================
// src/lib/reports/rmrReport.ts
// 위험관리 보고서(RMR) 모델 — ISO 14971 보고서 흐름.
// 위해요인은 제품 정보로 고른 초안(hazards)이고, P·S·잔여 위험·편익 판단은 사람이 정한다(빈칸).
// 통제 수단의 검증 상태는 결과 입력에서만 가져온다. 결론 문장을 지어내지 않는다.
// =====================================================================

import type { ProductSpec } from "../../data/spec/types";
import { leafById } from "../../data/docTree";
import { hazards } from "../drafts";
import { gsprChecklist } from "../gspr";
import type { Applicability } from "../rules/applicability";
import type { Trace, TraceVfy } from "../trace";
import type { EvidenceTag } from "../evidence";
import { BLANK, confirmedPct, draftBanner, TAG_LABEL, type ReportModel } from "./model";

export interface RmrInput {
  spec: ProductSpec;
  trace: Trace;
  docSet: Applicability[];
  /** 추천·확정 등급 표시용 (예: "Class B (추천)") */
  classLabel: string;
  date: string;
}

/** 통제 수단 검증 상태 — 결과 입력 기준 */
export function controlStatus(vfys: TraceVfy[]): string {
  if (!vfys.length) return "검증 없음";
  if (vfys.some((v) => v.verdict === "fail")) return "통제 검증 실패";
  if (vfys.every((v) => v.verdict === "pass")) return "PASS — 사람 확인 필요";
  return "증거 대기";
}

const docTitle = (id: string) => leafById(id)?.title ?? id;

export function rmrReportModel(x: RmrInput): ReportModel {
  const hz = hazards(x.spec);
  const vById = new Map(x.trace.vfys.map((v) => [v.id, v]));
  const riskById = new Map(x.trace.risks.map((r) => [r.id, r]));
  const excluded = new Set(x.docSet.filter((a) => a.status === "excluded").map((a) => a.leafId));

  const vfysOf = (rid: string) => (riskById.get(rid)?.vfy ?? []).map((id) => vById.get(id)!).filter(Boolean);
  const auto = hz.map((h) => {
    const rid = h.id.replace(/^R-/, "RSK-");
    const vfys = vfysOf(rid);
    return {
      rid, hazard: h.hazard, situation: h.situation, harm: h.harm, p: "[__]", s: "[__]", controls: h.controls, vfys, status: controlStatus(vfys),
      docs: h.verify.filter((d) => !excluded.has(d)).map(docTitle).join(", ") || "[근거 문서 지정 필요]", gspr: h.gspr, imported: false,
    };
  });
  // 사람이 넣은(가져온) 위험 — 파일 값 그대로, 빈 칸은 [__]
  const custom = x.trace.risks.filter((r) => r.custom).map((r) => {
    const c = r.custom!;
    const vfys = vfysOf(r.id);
    return {
      rid: r.id, hazard: c.hazard, situation: c.situation || BLANK, harm: c.harm || BLANK, p: c.p || "[__]", s: c.s || "[__]", controls: c.controls || BLANK, vfys, status: controlStatus(vfys),
      docs: c.verifyText ? `가져온 검증 칸: ${c.verifyText}` : "[근거 문서 지정 필요]", gspr: [] as number[], imported: true,
    };
  });
  const rows = [...auto, ...custom];

  // 근거 원장: 자동 위해요인 행은 규칙(위해 문구가 비면 누락), 가져온 행은 입력. P·S는 값이 없으면 누락
  const tags: EvidenceTag[] = rows.flatMap((r) => [
    r.imported ? "input" : /미입력/.test(r.harm) ? "missing" : "rule",
    r.p === "[__]" ? "missing" : "input",
    r.s === "[__]" ? "missing" : "input",
  ] as EvidenceTag[]);
  const pct = confirmedPct(tags);
  const count = (t: EvidenceTag) => String(tags.filter((g) => g === t).length);

  const gspr = gsprChecklist(x.spec, x.docSet).filter((r) => r.verdict !== "na");
  const failCount = rows.filter((r) => r.status === "통제 검증 실패").length;
  const noVfy = rows.filter((r) => r.status === "검증 없음").length;

  return {
    id: "risk-management-report",
    title: "위험관리 보고서 (Risk Management Report)",
    subtitle: `${x.spec.identity.productName ?? "[제품명 미입력]"} · ${x.classLabel} · 작성일 ${x.date}`,
    banner: draftBanner(pct),
    landscape: true,
    sections: [
      {
        heading: "1. 범위",
        paras: [
          `제품: ${x.spec.identity.productName ?? "[제품명 미입력]"} · 모델 ${x.spec.identity.model ?? BLANK} · 제조자 ${x.spec.identity.manufacturerName ?? BLANK}`,
          "근거: ISO 14971(위험관리 보고서), IVDR Annex I §1~§8·Annex II. 위험관리 계획서(risk-management-plan)의 활동이 실행됐는지 정리한다. (규격 원문 확인 필요)",
        ],
      },
      {
        heading: "2. 위험관리 계획 대비 실행 요약",
        table: {
          head: ["항목", "상태"],
          rows: [
            ["위해요인 식별", `${rows.length}건 (제품 정보로 고른 초안 ${auto.length}건${custom.length ? ` + 가져온 위험 ${custom.length}건` : ""} — 위험관리 팀 검토 필요)`],
            ["위험 평가 (P·S)", `${BLANK} — 회사 위험 수용 기준으로 위험관리 팀이 매김`],
            ["통제 수단 검증", `검증 연결 ${rows.length - noVfy}/${rows.length}건 · 검증 실패 ${failCount}건`],
            ["잔여 위험 평가", BLANK],
            ["전체 잔여 위험·편익 판단", `${BLANK} — 사람 결정`],
            ["생산·생산 후 정보 수집 체계", `${BLANK} — PMS 계획 참조`],
          ],
          widths: [35, 65],
        },
      },
      {
        heading: "3. 위해요인·위험 평가",
        paras: ["P(발생 가능성)·S(심각도)는 지어내지 않는다. 회사 기준표로 위험관리 팀이 매긴다. '(가져옴)' 행의 P·S는 가져온 파일 값 그대로이며 위험 수준은 회사 기준으로 정한다."],
        table: {
          head: ["RSK", "위해요인", "위험상황", "위해", "P", "S", "위험 수준", "통제 수단 (제안)"],
          rows: rows.map((r) => [r.imported ? `${r.rid} (가져옴)` : r.rid, r.hazard, r.situation, r.harm, r.p, r.s, "[__]", r.controls]),
          widths: [6, 12, 18, 18, 4, 4, 8, 20],
        },
      },
      {
        heading: "4. 통제 수단 검증",
        paras: ["검증 상태는 결과 입력에서만 가져온다. 'PASS'도 통제가 충분한지는 사람이 확인한다."],
        table: {
          head: ["RSK", "위해요인", "검증 (VFY)", "증거", "상태", "근거 문서"],
          rows: rows.map(({ rid, hazard, vfys, status, docs }) => [
            rid, hazard,
            vfys.map((v) => `${v.id} ${v.title}`).join("\n") || "—",
            vfys.map((v) => `${v.id}: ${v.verdict === "pass" ? "PASS" : v.verdict === "fail" ? "FAIL" : v.verdict === "in-progress" ? "진행 중" : "증거 없음"}${v.date ? ` (${v.date})` : ""}${v.rawRef ? ` · ${v.rawRef}` : ""}`).join("\n") || "—",
            status,
            docs,
          ]),
          widths: [6, 14, 22, 22, 12, 24],
        },
      },
      {
        heading: "5. 잔여 위험",
        table: {
          head: ["RSK", "통제 후 P", "통제 후 S", "잔여 위험 수용 여부", "추가 조치·IFU 공개"],
          rows: rows.map(({ rid }) => [rid, "[__]", "[__]", BLANK, BLANK]),
          widths: [10, 12, 12, 26, 40],
        },
      },
      {
        heading: "6. 전체 잔여 위험과 편익 판단",
        paras: [`${BLANK} — 위험관리 책임자가 의도된 목적의 편익과 전체 잔여 위험을 비교해 결정하고 근거를 쓴다. (앱은 결론을 쓰지 않는다)`],
      },
      {
        heading: "7. GSPR 추적 (Annex I)",
        table: {
          head: ["GSPR", "요약 (원문 확인 필요)", "판정", "관련 위험"],
          rows: gspr.map((g) => {
            const ids = rows.filter((r) => r.gspr.includes(g.no)).map((r) => r.rid);
            return [`§${g.no}`, g.title, g.verdict === "check" ? "확인 필요" : "해당", [1, 2, 3, 4, 8].includes(g.no) ? "전체 위험" : ids.join(", ") || "—"];
          }),
          widths: [8, 52, 12, 28],
        },
      },
      {
        heading: "8. 근거 원장",
        paras: [
          "위해요인 행은 제품 정보로 고른 규칙 초안이다. 가져온 위험 행은 사람이 넣은 값(입력)이다. 위해 문구가 비어 있거나 P·S가 매겨지지 않은 칸은 '누락'으로 센다.",
          `근거 확정 = (입력 + 규칙) ÷ 전체 = ${pct}%.`,
        ],
        table: { head: ["태그", "칸 수"], rows: [["입력", count("input")], [TAG_LABEL.rule, count("rule")], [TAG_LABEL.missing, count("missing")]], widths: [60, 40] },
      },
      {
        heading: "9. 검토·승인",
        table: {
          head: ["역할", "이름", "서명", "날짜"],
          rows: [["작성", BLANK, BLANK, BLANK], ["위험관리 책임자", BLANK, BLANK, BLANK], ["승인 (경영)", BLANK, BLANK, BLANK]],
          widths: [25, 25, 25, 25],
        },
      },
    ],
  };
}
