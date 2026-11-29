import { describe, expect, it } from "vitest";
import { classify } from "./classify";
import { emptySpec } from "../../data/spec/validate";

describe("Rule 4(a) 문구 — 검사 대상 미정·기타 (11-4)", () => {
  it("검사 대상이 없거나 기타면 '예외 목록 원문 확인 필요'를 붙인다", () => {
    for (const preset of [null, "other"] as const) {
      const s = emptySpec();
      s.productType = "reagent-kit";
      s.user = "lay";
      s.analyte.preset = preset;
      const r = classify(s);
      expect(r.value).toBe("C");
      expect(r.rationale.join(" ")).toMatch(/Rule 4\(a\) 예외 목록 원문 확인 필요/);
    }
  });
});
