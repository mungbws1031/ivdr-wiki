// =====================================================================
// src/lib/reports/traceReport.ts
// 추적성 매트릭스 보고서 모델 (REQ ↔ RSK ↔ VFY ↔ EVD ↔ DSO) + 근거 원장.
// 순수 함수 — 값은 buildTrace 결과에서만 가져오고 지어내지 않는다.
// =====================================================================

import type { Trace, TraceRow, TraceVfy } from "../trace";
import type { Dso } from "../dso";
import { DSO_KIND_LABEL } from "../dso";
import type { EvidenceTag } from "../evidence";
import { BLANK, confirmedPct, draftBanner, TAG_LABEL, type ReportModel } from "./model";

export interface TraceReportInput {
  trace: Trace;
  dsos: Dso[];
  productName: string | null;
  /** 가정 모드로 채운 스펙 칸 */
  assumedPaths: string[];
  /** 한 줄 설명에서 추정한(확인 전) 스펙 칸 */
  estimatedPaths: string[];
  /** YYYY-MM-DD */
  date: string;
}

const VERDICT: Record<NonNullable<TraceVfy["verdict"]>, string> = { pass: "PASS", fail: "FAIL", "in-progress": "진행 중" };

/** 요구사항 한 줄의 근거 태그 — 사람이 추가 > 누락 > 추정 > 가정 > 규칙(자동 문구) > 입력 */
export function reqTag(row: TraceRow, assumed: Set<string>, estimated: Set<string>): EvidenceTag {
  const r = row.req;
  if (r.custom) return r.missingValue ? "missing" : "input";
  if (r.missingValue) return "missing";
  if (r.source && estimated.has(r.source)) return "estimated";
  if (r.source && assumed.has(r.source)) return "assumed";
  if (!r.source) return "rule";
  return "input";
}

const evd = (v: TraceVfy) => `${v.id}: ${v.verdict ? VERDICT[v.verdict] : "증거 없음"}${v.date ? ` (${v.date})` : ""}${v.rawRef ? ` · ${v.rawRef}` : ""}`;

export function traceReportModel(x: TraceReportInput): ReportModel {
  const { trace: t } = x;
  const assumed = new Set(x.assumedPaths);
  const estimated = new Set(x.estimatedPaths);
  const tags = t.rows.map((r) => reqTag(r, assumed, estimated));
  const pct = confirmedPct(tags);
  const dsoOf = (reqId: string) => x.dsos.filter((d) => d.reqs.includes(reqId)).map((d) => `${d.id} ${DSO_KIND_LABEL[d.kind]} ${d.name} rev ${d.revision}`);

  const matrix = t.rows.map((r, i) => [
    r.req.id,
    r.req.category,
    r.req.text,
    r.req.custom ? "사람이 추가" : r.req.source ?? "자동(규칙)",
    r.risks.join(", ") || "—",
    r.vfy.map((v) => `${v.id} ${v.title}`).join("\n") || "⚠ 검증 없음",
    r.vfy.map(evd).join("\n") || "—",
    dsoOf(r.req.id).join("\n") || "—",
    r.suspect ? "재검토 필요" : r.reviewed ? "검토함" : "미검토",
    TAG_LABEL[tags[i]],
  ]);

  const tagCount = (Object.keys(TAG_LABEL) as EvidenceTag[]).map((k) => [TAG_LABEL[k], String(tags.filter((g) => g === k).length)]);
  const notInput = t.rows.map((r, i) => ({ r, tag: tags[i] })).filter((x) => x.tag !== "input" && x.tag !== "rule");

  return {
    id: "traceability-matrix",
    title: "요구사항 추적성 매트릭스",
    subtitle: `${x.productName ?? "[제품명 미입력]"} · 작성일 ${x.date}`,
    banner: draftBanner(pct),
    landscape: true,
    sections: [
      {
        heading: "1. 목적·범위",
        paras: [
          "설계 입력(요구사항)이 위험 통제, 검증 시험, 시험 결과(증거), 설계 출력과 어떻게 이어지는지 보여 준다 (ISO 13485 7.3, IVDR Annex II·Annex I).",
          `요구사항 ${t.coverage.reqTotal}개 · 위험 ${t.coverage.riskTotal}개 · 검증 ${t.vfys.length}개 · 설계 출력 ${x.dsos.length}개`,
        ],
      },
      {
        heading: "2. 커버리지",
        table: {
          head: ["지표", "값"],
          rows: [
            ["검증이 연결된 요구사항", `${t.coverage.reqWithVfy}%`],
            ["PASS 증거까지 있는 요구사항", `${t.coverage.reqVerified}%`],
            ["검증 실험이 있는 위험", `${t.coverage.riskWithVfy}%`],
            ["사람이 검토한 행", `${t.coverage.reviewed}%`],
          ],
          widths: [70, 30],
        },
      },
      {
        heading: "3. 추적성 매트릭스",
        table: {
          head: ["REQ", "분류", "요구사항", "출처", "RSK", "VFY (검증)", "증거", "DSO (설계 출력)", "검토", "근거"],
          rows: matrix,
          widths: [9, 7, 22, 9, 7, 13, 12, 10, 6, 5],
        },
      },
      {
        heading: "4. 빈칸·재검토가 필요한 연결",
        bullets: t.gaps.length ? t.gaps.map((g) => `[${g.level === "high" ? "빠짐" : g.level === "mid" ? "확인" : "참고"}] ${g.text}`) : ["빈칸 없음"],
      },
      {
        heading: "5. 근거 원장",
        paras: [
          "각 요구사항 값이 어디서 왔는지 표시한다. 입력 = 사람이 넣은 제품 정보, 규칙 = 앱 규칙으로 만든 문구, 추정 = 한 줄 설명에서 자동으로 채운 값(확인 전), 가정 = 비어 있어 더 엄격한 쪽으로 가정한 값, 누락 = 값이 없음.",
          `근거 확정 = (입력 + 규칙) ÷ 전체 = ${pct}%. 추정·가정·누락이 남은 행은 검토 전 초안이다.`,
        ],
        table: { head: ["태그", "행 수"], rows: tagCount, widths: [60, 40] },
        bullets: notInput.length ? notInput.map(({ r, tag }) => `${r.req.id} — ${TAG_LABEL[tag]}${r.req.source ? ` (칸: ${r.req.source})` : ""}`) : undefined,
      },
      {
        heading: "6. 검토·승인",
        table: {
          head: ["역할", "이름", "서명", "날짜"],
          rows: [["작성", BLANK, BLANK, BLANK], ["검토 (RA/QA)", BLANK, BLANK, BLANK], ["승인", BLANK, BLANK, BLANK]],
          widths: [25, 25, 25, 25],
        },
      },
    ],
  };
}
