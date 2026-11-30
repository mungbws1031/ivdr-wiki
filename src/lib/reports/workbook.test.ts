import { describe, expect, it } from "vitest";
import { exampleSpec } from "../../data/spec/validate";
import { buildTrace, emptyTraceStore } from "../trace";
import { emptyResult } from "../results";
import { planStudies } from "../planner";
import { classify } from "../rules/classify";
import { evaluateDocSet } from "../rules/applicability";
import { traceReportModel } from "./traceReport";
import { rmrReportModel } from "./rmrReport";
import { PENDING, verificationReportModel, verificationRows } from "./verificationSummary";
import { traceWorkbook } from "./workbook";

const spec = exampleSpec();
const setup = (results = {}) => {
  const trace = buildTrace(spec, results, emptyTraceStore());
  const date = "2026-11-30";
  const verification = verificationReportModel({ plans: planStudies(spec), results, trace, productName: "예시", date });
  return {
    trace,
    verification,
    sheets: traceWorkbook({
      trace: traceReportModel({ trace, dsos: [], productName: "예시", assumedPaths: [], estimatedPaths: [], date }),
      rmr: rmrReportModel({ spec, trace, docSet: evaluateDocSet(spec, classify(spec)), classLabel: "Class B (추천)", date }),
      verification,
    }),
  };
};

describe("검증 요약", () => {
  it("시험 행 = 추적성의 VFY, 결과가 없으면 [실험 후 입력]", () => {
    const { trace } = setup();
    const { rows, tags } = verificationRows({ plans: planStudies(spec), results: {}, trace, productName: null, date: "" });
    expect(rows.map((r) => r[0])).toEqual(trace.vfys.map((v) => v.id));
    expect(rows.every((r) => r[6] === PENDING && r[5] === PENDING)).toBe(true);
    expect(tags.every((t) => t === "missing")).toBe(true);
  });

  it("결과 입력의 판정·날짜·원자료와 연결 REQ가 나온다", () => {
    const results = { "clinical-performance": { ...emptyResult(), verdict: "pass" as const, date: "2026-10-01", rawRef: "LIMS-12" } };
    const { trace } = setup(results);
    const row = verificationRows({ plans: planStudies(spec), results, trace, productName: null, date: "" }).rows.find((r) => r[0] === "VFY-clinical-performance")!;
    expect(row.slice(6, 9)).toEqual(["합격", "2026-10-01", "LIMS-12"]);
    expect(row[9]).toContain("REQ-PERF-001");
  });

  it("보고서 머리에 근거 확정 %", () => {
    expect(setup().verification.banner).toMatch(/근거 확정 0%/);
  });
});

describe("추적성 엑셀 묶음", () => {
  it("시트 5개 — 매트릭스·위험·검증 요약·근거 원장·안내", () => {
    expect(setup().sheets.map((s) => s.name)).toEqual(["추적성 매트릭스", "위험", "검증 요약", "근거 원장", "안내"]);
  });

  it("행 수가 모델과 같고 P·S는 [__]", () => {
    const { sheets, trace } = setup();
    expect(sheets[0].rows.length).toBe(trace.rows.length + 1);
    expect(sheets[1].rows.length).toBe(trace.risks.length + 1);
    const pIdx = sheets[1].rows[0].indexOf("P");
    expect(sheets[1].rows.slice(1).every((r) => r[pIdx] === "[__]")).toBe(true);
    expect(sheets[1].rows[0].at(-1)).toBe("통제 검증 상태");
  });
});
