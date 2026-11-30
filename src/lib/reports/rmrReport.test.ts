import { describe, expect, it } from "vitest";
import PizZip from "pizzip";
import { exampleSpec } from "../../data/spec/validate";
import { buildTrace, emptyTraceStore } from "../trace";
import { emptyResult, type ResultsMap } from "../results";
import { hazards } from "../drafts";
import { classify } from "../rules/classify";
import { evaluateDocSet } from "../rules/applicability";
import { controlStatus, rmrReportModel } from "./rmrReport";
import { reportToDocx } from "./docxReport";

const model = (results: ResultsMap = {}) => {
  const spec = exampleSpec();
  const docSet = evaluateDocSet(spec, classify(spec));
  return rmrReportModel({ spec, trace: buildTrace(spec, results, emptyTraceStore()), docSet, classLabel: "Class B (추천)", date: "2026-11-30" });
};
const sec = (m: ReturnType<typeof model>, h: string) => m.sections.find((s) => s.heading.includes(h))!;

describe("위험관리 보고서(RMR) 모델", () => {
  it("위해요인 행이 hazards()와 같다 (예시 LH)", () => {
    const rows = sec(model(), "위해요인·위험 평가").table!.rows;
    const hz = hazards(exampleSpec());
    expect(rows.length).toBe(hz.length);
    expect(rows.map((r) => r[1])).toEqual(hz.map((h) => h.hazard));
  });

  it("P·S·위험 수준은 모두 [__] — 지어내지 않는다", () => {
    const rows = sec(model(), "위해요인·위험 평가").table!.rows;
    expect(rows.every((r) => r[4] === "[__]" && r[5] === "[__]" && r[6] === "[__]")).toBe(true);
    expect(sec(model(), "잔여 위험").table!.rows.every((r) => r[1] === "[__]" && r[2] === "[__]")).toBe(true);
  });

  it("편익 판단은 사람 결정 빈칸으로 둔다", () => {
    expect(sec(model(), "편익").paras!.join(" ")).toMatch(/\[____\].*앱은 결론을 쓰지 않는다/);
  });

  it("검증 결과가 FAIL이면 '통제 검증 실패'", () => {
    const m = model({ "clinical-performance": { ...emptyResult(), verdict: "fail" } });
    const rows = sec(m, "통제 수단 검증").table!.rows;
    expect(rows.some((r) => r[4] === "통제 검증 실패")).toBe(true);
    expect(sec(m, "계획 대비").table!.rows.find((r) => r[0] === "통제 수단 검증")![1]).toMatch(/검증 실패 [1-9]/);
  });

  it("상태 판정 규칙", () => {
    const v = (verdict: "pass" | "fail" | null) => ({ id: "VFY-x", studyId: "x", title: "x", status: "required" as const, verdict, date: null, rawRef: null });
    expect(controlStatus([])).toBe("검증 없음");
    expect(controlStatus([v("pass"), v(null)])).toBe("증거 대기");
    expect(controlStatus([v("pass")])).toBe("PASS — 사람 확인 필요");
  });

  it("근거 원장: P·S 칸은 누락으로 세어 확정 %가 낮게 나온다", () => {
    const m = model();
    expect(m.banner).toMatch(/근거 확정 3\d%/); // 위해요인(규칙) 1 : P·S(누락) 2
  });
});

describe("RMR docx", () => {
  it("제목·초안 표시·위해요인·근거 원장이 들어간다", async () => {
    const xml = new PizZip(await (await reportToDocx(model())).arrayBuffer()).file("word/document.xml")!.asText();
    expect(xml).toContain("위험관리 보고서");
    expect(xml).toContain("검토 전 초안");
    expect(xml).toContain("위양성 결과");
    expect(xml).toContain("근거 원장");
  });
});
