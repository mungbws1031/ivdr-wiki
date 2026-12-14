import { describe, expect, it } from "vitest";
import { emptySpec, specHash, validateSpec } from "../../data/spec/validate";
import type { ProductSpec } from "../../data/spec/types";
import { classifyMdrSw, exampleSamdSpec, MDR_RULES, mdrConfirmable, mdrDocSet, mdrRoute, RULE11_TEXT } from ".";
import { allLeaves } from "../../data/docTree";

const spec = (mdr: Partial<ProductSpec["mdr"]>): ProductSpec => {
  const s = emptySpec();
  s.mdr = { standalone: true, drivesDevice: false, specimenInfo: false, purpose: null, decisionImpact: null, vitalImmediateDanger: null, ...mdr };
  return s;
};

describe("Rule 11 등급", () => {
  it.each([
    ["death-irreversible", "III"],
    ["serious-surgery", "IIb"],
    ["other", "IIa"],
  ] as const)("결정 정보 SW — 영향 %s → %s", (impact, cls) => {
    const r = classifyMdrSw(spec({ purpose: "decision", decisionImpact: impact }));
    expect(r.value).toBe(cls);
    expect(r.status).toBe("recommended");
    expect(mdrConfirmable(r)).toBe(true);
  });

  it("감시 SW — 생명 징후·즉각 위험이면 IIb, 아니면 IIa", () => {
    expect(classifyMdrSw(spec({ purpose: "monitor", vitalImmediateDanger: true })).value).toBe("IIb");
    expect(classifyMdrSw(spec({ purpose: "monitor", vitalImmediateDanger: false })).value).toBe("IIa");
  });

  it("그 밖의 SW → I", () => {
    expect(classifyMdrSw(spec({ purpose: "other" })).value).toBe("I");
  });
});

describe("빈 칸은 더 엄격한 쪽으로 가정 — 확정 불가", () => {
  it("용도 미정 → III (가정)", () => {
    const r = classifyMdrSw(spec({}));
    expect(r.value).toBe("III");
    expect(r.assumed).toEqual(["mdr.purpose"]);
    expect(r.rationale.join(" ")).toMatch(/\(가정\)/);
    expect(mdrConfirmable(r)).toBe(false);
  });

  it("결정 영향 미정 → III, 감시 위험 미정 → IIb", () => {
    expect(classifyMdrSw(spec({ purpose: "decision" })).value).toBe("III");
    const m = classifyMdrSw(spec({ purpose: "monitor" }));
    expect(m.value).toBe("IIb");
    expect(m.assumed).toEqual(["mdr.vitalImmediateDanger"]);
  });

  it("빈 스펙은 질문 목록에 남는다", () => {
    const r = classifyMdrSw(emptySpec());
    expect(r.openQuestions).toEqual(expect.arrayContaining(["mdr.specimenInfo", "mdr.purpose", "mdr.drivesDevice", "mdr.standalone"]));
    expect(r.status).toBe("provisional");
  });
});

describe("자격·특수 경우", () => {
  it("검체 정보만 다루면 IVDR 쪽으로 안내하고 등급을 내지 않는다", () => {
    const r = classifyMdrSw(spec({ specimenInfo: true, purpose: "decision", decisionImpact: "other" }));
    expect(r.status).toBe("ivdr");
    expect(r.value).toBeNull();
    expect(r.verifyNotes.join(" ")).toMatch(/원문 확인 필요/);
  });

  it("다른 기기를 구동하면 담당자 확인 필요 — 확정 불가, 3.3 원문 확인 표시", () => {
    const r = classifyMdrSw(spec({ purpose: "other", drivesDevice: true }));
    expect(r.status).toBe("needs-review");
    expect(mdrConfirmable(r)).toBe(false);
    expect(r.verifyNotes.join(" ")).toMatch(/3\.3.*원문 확인 필요/);
  });
});

describe("경로·규칙 틀·예시", () => {
  it("Art.52(1)은 원문 대조, 등급별 절차는 원문 확인 필요", () => {
    const steps = mdrRoute("IIa");
    expect(steps[0]).toMatchObject({ verify: false });
    expect(steps.slice(1).every((s) => s.verify)).toBe(true);
    expect(mdrRoute(null)).toHaveLength(1);
  });

  it("Rule 1~22 틀 — Rule 11만 구현, 원문을 못 본 제목은 빈칸", () => {
    expect(MDR_RULES).toHaveLength(22);
    expect(MDR_RULES.filter((r) => r.implemented).map((r) => r.no)).toEqual([11]);
    expect(MDR_RULES.filter((r) => r.title === "[____]")).toHaveLength(20);
  });

  it("Rule 11 원문 세 문단", () => {
    expect(RULE11_TEXT).toHaveLength(3);
    expect(RULE11_TEXT[2]).toBe("All other software is classified as class I.");
  });

  it("SaMD 예시 → IIa 추천, 확정 가능", () => {
    const r = classifyMdrSw(exampleSamdSpec());
    expect(r.value).toBe("IIa");
    expect(mdrConfirmable(r)).toBe(true);
  });
});

describe("스펙 저장소", () => {
  it("mdr 칸은 IVDR 분류 해시에 영향을 주지 않는다", () => {
    const a = emptySpec();
    const b = emptySpec();
    b.mdr.purpose = "decision";
    expect(specHash(a)).toBe(specHash(b));
  });

  it("가져오기(validateSpec)에서 mdr 칸을 되살린다", () => {
    const r = validateSpec(JSON.parse(JSON.stringify(exampleSamdSpec())));
    expect(r.spec.mdr).toEqual(exampleSamdSpec().mdr);
  });
});


describe("MDR 문서 세트", () => {
  it("다시 쓸 IVDR 문서 id가 모두 문서 트리에 있다", () => {
    const ids = new Set(allLeaves().map((l) => l.id));
    for (const cls of ["I", "IIa", "IIb", "III", null] as const) {
      for (const d of mdrDocSet(exampleSamdSpec(), cls)) for (const r of d.reuse) expect(ids.has(r), `${d.id} → ${r}`).toBe(true);
    }
  });

  it("등급에 따라 PSUR·SSCP가 달라진다", () => {
    const by = (cls: Parameters<typeof mdrDocSet>[1]) => Object.fromEntries(mdrDocSet(exampleSamdSpec(), cls).map((d) => [d.id, d]));
    expect(by("I")["mdr-psur"].title).toMatch(/시판 후 감시 보고서/);
    expect(by("IIa")["mdr-psur"].title).toMatch(/PSUR/);
    expect(by("III")["mdr-sscp"].status).toBe("required");
    expect(by("IIa")["mdr-sscp"].status).toBe("excluded");
    expect(by(null)["mdr-sscp"].status).toBe("check");
  });

  it("조항·주기가 들어간 항목은 원문 확인 필요 표시", () => {
    const docs = mdrDocSet(exampleSamdSpec(), "IIa");
    expect(docs.filter((d) => /Annex|Art\./.test(d.title)).every((d) => d.verify)).toBe(true);
  });
});
