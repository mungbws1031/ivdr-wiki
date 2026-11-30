import { describe, expect, it } from "vitest";
import PizZip from "pizzip";
import { exampleSpec } from "../../data/spec/validate";
import { buildTrace, emptyTraceStore } from "../trace";
import { emptyResult } from "../results";
import { traceReportModel } from "./traceReport";
import { reportToDocx } from "./docxReport";
import type { Dso } from "../dso";

const base = (over: Partial<Parameters<typeof traceReportModel>[0]> = {}) => {
  const trace = buildTrace(exampleSpec(), {}, emptyTraceStore());
  return traceReportModel({ trace, dsos: [], productName: "예시 제품", assumedPaths: [], estimatedPaths: [], date: "2026-11-30", ...over });
};
const sec = (m: ReturnType<typeof base>, h: string) => m.sections.find((s) => s.heading.includes(h))!;

describe("추적성 매트릭스 보고서 모델", () => {
  it("매트릭스 행 수·커버리지가 buildTrace와 같다", () => {
    const trace = buildTrace(exampleSpec(), {}, emptyTraceStore());
    const m = base({ trace });
    expect(sec(m, "추적성 매트릭스").table!.rows.length).toBe(trace.rows.length);
    expect(sec(m, "커버리지").table!.rows[0][1]).toBe(`${trace.coverage.reqWithVfy}%`);
  });

  it("맨 위에 검토 전 초안·근거 확정 %를 단다", () => {
    expect(base().banner).toMatch(/^검토 전 초안 — 근거 확정 \d+%/);
  });

  it("값이 빈 요구사항은 [미입력]이고 근거 원장에 '누락'으로 잡힌다 (예시 스펙은 목표 특이도가 비어 있다)", () => {
    const m = base();
    const row = sec(m, "추적성 매트릭스").table!.rows.find((r) => r[0] === "REQ-PERF-002")!;
    expect(row[2]).toMatch(/미입력/);
    expect(row[9]).toBe("누락");
    expect(sec(m, "근거 원장").bullets!.some((b) => b.startsWith("REQ-PERF-002 — 누락"))).toBe(true);
  });

  it("추정·가정 칸에서 온 요구사항은 그 태그를 단다", () => {
    const m = base({ estimatedPaths: ["targets.sensitivity"], assumedPaths: ["storage.shelfLifeMonths"] });
    const rows = sec(m, "추적성 매트릭스").table!.rows;
    expect(rows.find((r) => r[0] === "REQ-PERF-001")![9]).toBe("추정");
    expect(rows.find((r) => r[0] === "REQ-STAB-001")![9]).toBe("가정");
  });

  it("증거는 결과 입력에서만 — PASS·날짜·원자료 위치", () => {
    const trace = buildTrace(exampleSpec(), { "clinical-performance": { ...emptyResult(), verdict: "pass", date: "2026-10-01", rawRef: "LIMS-12" } }, emptyTraceStore());
    const row = sec(base({ trace }), "추적성 매트릭스").table!.rows.find((r) => r[0] === "REQ-PERF-001")!;
    expect(row[6]).toContain("PASS (2026-10-01) · LIMS-12");
  });

  it("설계 출력(DSO)이 연결된 REQ에 나온다", () => {
    const dso: Dso = { id: "DSO-001", kind: "pcb", name: "메인보드", revision: "B", reqs: ["REQ-PERF-001"], revSeq: 0 };
    const row = sec(base({ dsos: [dso] }), "추적성 매트릭스").table!.rows.find((r) => r[0] === "REQ-PERF-001")!;
    expect(row[7]).toContain("DSO-001 PCB 리비전 메인보드 rev B");
  });

  it("검토·승인 칸은 비워 둔다 (지어내지 않음)", () => {
    expect(sec(base(), "검토·승인").table!.rows.every((r) => r.slice(1).every((c) => c === "[____]"))).toBe(true);
  });
});

describe("docx로 내보내기", () => {
  it("제목·초안 표시·표·근거 원장이 문서에 들어간다", async () => {
    const blob = await reportToDocx(base());
    const zip = new PizZip(await blob.arrayBuffer());
    const xml = zip.file("word/document.xml")!.asText();
    expect(xml).toContain("요구사항 추적성 매트릭스");
    expect(xml).toContain("검토 전 초안");
    expect(xml).toContain("근거 원장");
    expect((xml.match(/<w:tbl>/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(xml).toContain("REQ-PERF-001");
    expect(zip.file("word/header1.xml")?.asText() ?? "").toContain("검토 전 초안");
  });
});
