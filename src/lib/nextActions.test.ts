import { describe, expect, it } from "vitest";
import { nextActions } from "./nextActions";
import { applyConcept, parseConcept } from "./concept";
import { emptySpec, exampleSpec } from "../data/spec/validate";
import { classify } from "./rules/classify";

const run = (s = exampleSpec(), o: Partial<Parameters<typeof nextActions>[2]> = {}) =>
  nextActions(s, classify(s), { confirmed: false, classAssumed: false, resultsEntered: 0, resultsTotal: 5, ...o });

describe("nextActions", () => {
  it("빈 스펙이면 등급을 막는 칸(제품 유형)이 먼저", () => {
    const a = run(emptySpec());
    expect(a[0].field).toBe("productType");
    expect(a.length).toBe(3);
  });
  it("최대 3개, 많이 막는 칸이 먼저", () => {
    const a = run(emptySpec());
    const n = (x: { why: string }) => Number(x.why.match(/문서 (\d+)개/)?.[1] ?? 0);
    expect(n(a[1])).toBeGreaterThanOrEqual(n(a[2]));
  });
  it("예시 스펙 — 클래스 확정이 들어간다", () => {
    const a = run();
    expect(a.some((x) => x.to === "/auto/docs")).toBe(true);
  });
  it("가정으로 나온 등급은 확정 항목이 없다", () => {
    expect(run(exampleSpec(), { classAssumed: true }).some((x) => x.to === "/auto/docs")).toBe(false);
  });
  it("확정하고 결과도 있으면 확정·결과 항목이 없다", () => {
    const a = run(exampleSpec(), { confirmed: true, resultsEntered: 2 });
    expect(a.every((x) => x.to !== "/auto/docs" && x.to !== "/auto/results")).toBe(true);
  });
});

describe("첫 사용 — 한 줄 설명에서 온 스펙 (11 묶음)", () => {
  const FLAG_WORDS = /감염|혈액형|조직/;

  it("'집에서 쓰는 소변 호르몬 측정기, 스마트폰 연동' — 분류 질문 대신 검사 대상이 먼저", () => {
    const { spec } = applyConcept(emptySpec(), parseConcept("집에서 쓰는 소변 호르몬 측정기, 스마트폰 연동"));
    const a = run(spec);
    expect(a.some((x) => FLAG_WORDS.test(x.title) || x.field?.startsWith("rule1to3Flags."))).toBe(false);
    expect(a[0].field).toBe("analyte.preset");
  });

  it("LH 컨셉 — 분류 질문이 추정으로 채워져 지금 할 일에 없고, 추정이 남으면 확정 대신 확인", () => {
    const { spec } = applyConcept(emptySpec(), parseConcept("집에서 쓰는 소변 LH 배란 테스트 스틱"));
    const a = run(spec, { classEstimated: true });
    expect(a.some((x) => x.field?.startsWith("rule1to3Flags."))).toBe(false);
    expect(a.some((x) => x.to === "/auto/docs")).toBe(false);
  });

  it("예시 스펙에서 추정이 남아 있으면 '확인하기'가 확정 자리에 들어간다", () => {
    const a = run(exampleSpec(), { classEstimated: true });
    expect(a.some((x) => x.to === "/auto/start" && /확인/.test(x.title))).toBe(true);
    expect(a.some((x) => x.to === "/auto/docs")).toBe(false);
  });
});

describe("가정 모드 — 비어 있는 검사 대상이 '기타'로 가정된 경우", () => {
  it("presetUnset이면 분류 질문을 미루고 검사 대상 고르기를 보여 준다", () => {
    const { spec } = applyConcept(emptySpec(), parseConcept("집에서 쓰는 소변 호르몬 측정기, 스마트폰 연동"));
    spec.analyte.preset = "other"; // 가정값
    const a = run(spec, { presetUnset: true });
    expect(a.some((x) => x.field?.startsWith("rule1to3Flags."))).toBe(false);
    expect(a.some((x) => x.field === "analyte.preset")).toBe(true);
  });
});
