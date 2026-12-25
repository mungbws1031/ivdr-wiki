import { describe, expect, it } from "vitest";
import { CERT_CHECKED, CERT_INFO, CERT_KEYS } from "./certInfo";
import { MARKETS } from "./quest";

describe("안내소 자료", () => {
  it("지도에 있는 모든 나라를 설명한다", () => {
    for (const m of MARKETS) expect(CERT_KEYS).toContain(m);
    expect(Object.keys(CERT_INFO).sort()).toEqual([...CERT_KEYS].sort());
  });
  it("모든 항목에 출처 주소와 확인 날짜가 있다", () => {
    expect(CERT_CHECKED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const k of CERT_KEYS) {
      expect(CERT_INFO[k].sources.length, k).toBeGreaterThan(0);
      for (const s of CERT_INFO[k].sources) expect(() => new URL(s.url)).not.toThrow();
    }
  });
  it("정해진 주기가 없으면 '수시로'라고 밝힌다", () => {
    for (const k of CERT_KEYS) if (!CERT_INFO[k].rule.fixed) expect(CERT_INFO[k].rule.cycle).toContain("수시로");
  });
  it("챙길 주기를 못 찾은 나라는 못 찾았다고 적는다", () => {
    for (const k of CERT_KEYS) if (!CERT_INFO[k].keep.length) expect(CERT_INFO[k].missing).toBeTruthy();
  });
});
