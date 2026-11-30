// =====================================================================
// src/lib/reports/workbook.ts
// 추적성 엑셀 묶음 — 매트릭스 · 위험 · 검증 요약 · 근거 원장 시트.
// 각 시트 값은 Word 보고서와 같은 모델에서 가져온다(값이 서로 어긋나지 않게).
// =====================================================================

import type { XlsxSheet } from "../xlsx";
import type { ReportModel } from "./model";
import { sectionTableRows } from "./verificationSummary";

export interface WorkbookInput {
  trace: ReportModel; // traceReportModel
  rmr: ReportModel; // rmrReportModel
  verification: ReportModel; // verificationReportModel
}

export function traceWorkbook(x: WorkbookInput): XlsxSheet[] {
  const ledger: string[][] = [["보고서", "근거 확정", "설명"]];
  for (const m of [x.trace, x.rmr, x.verification]) {
    const pct = m.banner.match(/근거 확정 (\d+)%/)?.[1] ?? "";
    ledger.push([m.title, `${pct}%`, m.sections.find((s) => s.heading.includes("근거 원장"))?.paras?.join(" ") ?? ""]);
  }
  ledger.push([]);
  ledger.push(["요구사항", "근거", ""]);
  for (const r of sectionTableRows(x.trace, "추적성 매트릭스").slice(1)) ledger.push([r[0], r[9], r[3]]);

  return [
    { name: "추적성 매트릭스", rows: sectionTableRows(x.trace, "추적성 매트릭스"), widths: [16, 10, 50, 22, 14, 30, 28, 24, 10, 8] },
    { name: "위험", rows: mergeRisk(x.rmr), widths: [9, 24, 36, 30, 6, 6, 10, 36, 34, 18] },
    { name: "검증 요약", rows: sectionTableRows(x.verification, "시험별 결과"), widths: [22, 30, 8, 20, 36, 30, 10, 12, 16, 22, 18, 8] },
    { name: "근거 원장", rows: ledger, widths: [36, 12, 80] },
    { name: "안내", rows: [["안내"], [x.trace.banner], ["P·S·위험 수준·잔여 위험은 지어내지 않고 [__]로 둡니다. 회사 기준표로 위험관리 팀이 매깁니다."], ["판정·결과는 결과 입력에 사람이 넣은 값만 씁니다. 자동 연결은 후보이며 사람이 검토해 확정합니다."]], widths: [100] },
  ];
}

/** RMR의 위해요인 표 + 통제 검증 상태를 한 시트로 */
function mergeRisk(rmr: ReportModel): string[][] {
  const hz = sectionTableRows(rmr, "위해요인·위험 평가");
  const ctl = new Map(sectionTableRows(rmr, "통제 수단 검증").slice(1).map((r) => [r[0], r]));
  if (!hz.length) return [];
  return [
    [...hz[0], "검증 (VFY)", "통제 검증 상태"],
    ...hz.slice(1).map((r) => { const id = r[0].replace(/ \(가져옴\)$/, ""); return [...r, ctl.get(id)?.[2] ?? "—", ctl.get(id)?.[4] ?? "—"]; }),
  ];
}
