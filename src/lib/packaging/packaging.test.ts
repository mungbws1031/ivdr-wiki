import { describe, expect, it } from "vitest";
import { leafById } from "../../data/docTree";
import type { ProductSpec } from "../../data/spec/types";
import { emptySpec, exampleSpec, specHash, validateSpec } from "../../data/spec/validate";
import { classify } from "../rules/classify";
import { evaluateLeaf } from "../rules/applicability";
import { packagingBasis, packagingTests } from "./index";

/** 알루미늄 파우치(불투명·비다공성)에 든 비멸균 일반인용 키트 */
function foilKit(patch: Partial<ProductSpec["packaging"]> = {}): ProductSpec {
  const s = exampleSpec();
  s.packaging = { sealedPouch: true, porousSide: false, transparentSide: false, moistureSensitive: true, ...patch };
  return s;
}
const status = (s: ProductSpec, id: string) => packagingTests(s).find((t) => t.id === id)?.status;
const basis = (s: ProductSpec, id: string) => packagingBasis(s).find((b) => b.id === id)?.status;
const leaf = (s: ProductSpec) => evaluateLeaf(leafById("packaging-validation")!, s, classify(s));

describe("포장 — 문서 필요 여부", () => {
  it("비멸균 제품도 포장 밸리데이션을 권장하고, ISO 11607 대상이라고 하지 않는다", () => {
    const r = leaf(foilKit());
    expect(r.status).toBe("recommended");
    expect(r.reason).toContain("7.5.11");
    expect(r.reason).toContain("ISO 11607은 멸균 제품용");
  });
  it("멸균 제품은 필수, 멸균 여부를 모르면 확인 필요", () => {
    const sterile = foilKit();
    sterile.sterile = true;
    expect(leaf(sterile).status).toBe("required");
    expect(leaf(emptySpec()).status).toBe("unknown");
  });
});

describe("포장 — 근거 규격", () => {
  it("비멸균: ISO 11607은 불필요, 제품 보존과 IVDR 7항은 필수", () => {
    const s = foilKit();
    expect(basis(s, "iso-11607")).toBe("excluded");
    expect(basis(s, "iso13485-7511")).toBe("required");
    expect(basis(s, "ivdr-gspr7")).toBe("required");
  });
  it("멸균: ISO 11607 필수", () => {
    const s = foilKit();
    s.sterile = true;
    expect(basis(s, "iso-11607")).toBe("required");
  });
  it("운송 시험 규격은 넣지 않는다", () => {
    expect(packagingBasis(foilKit()).some((b) => b.id.startsWith("ista") || b.id === "astm-d4169")).toBe(false);
  });
});

describe("포장 — 누설 시험은 소재로 고른다", () => {
  it("비다공성 파우치는 F3039, F1929는 쓰지 않는다", () => {
    const s = foilKit({ porousSide: false });
    expect(status(s, "leak-nonporous")).toBe("required");
    expect(status(s, "leak-porous")).toBe("excluded");
  });
  it("한 면이 다공성이고 다른 면이 투명하면 F1929", () => {
    const s = foilKit({ porousSide: true, transparentSide: true });
    expect(status(s, "leak-porous")).toBe("required");
    expect(status(s, "leak-nonporous")).toBe("excluded");
  });
  it("다공성인데 투명한 면이 없으면 F1929를 정하지 못하고 담당자 확인으로 남긴다", () => {
    expect(status(foilKit({ porousSide: true, transparentSide: false }), "leak-porous")).toBe("unknown");
  });
  it("소재를 모르면 어느 쪽도 고르지 않는다", () => {
    const s = foilKit({ porousSide: null });
    expect(status(s, "leak-porous")).toBe("unknown");
    expect(status(s, "leak-nonporous")).toBe("unknown");
  });
});

describe("포장 — 나머지 시험", () => {
  it("밀봉 외관(F1886)은 투명한 면이 있을 때만", () => {
    expect(status(foilKit({ transparentSide: false }), "seal-visual")).toBe("excluded");
    expect(status(foilKit({ transparentSide: true }), "seal-visual")).toBe("required");
    expect(status(foilKit({ transparentSide: null }), "seal-visual")).toBe("unknown");
  });
  it("밀봉 파우치가 없으면 밀봉·누설 시험은 불필요", () => {
    const s = foilKit({ sealedPouch: false });
    for (const id of ["seal-visual", "seal-strength", "leak-porous", "leak-nonporous", "leak-gross", "aged-seal"]) expect(status(s, id), id).toBe("excluded");
    expect(status(s, "label-legibility")).toBe("required");
  });
  it("습기 차단은 습기에 약한 제품에만", () => {
    expect(status(foilKit({ moistureSensitive: true }), "moisture-barrier")).toBe("required");
    expect(status(foilKit({ moistureSensitive: false }), "moisture-barrier")).toBe("excluded");
    expect(status(foilKit({ moistureSensitive: null }), "moisture-barrier")).toBe("unknown");
  });
  it("개봉성은 일반인용이면 권장", () => {
    const pro = foilKit();
    pro.user = "professional";
    expect(status(foilKit(), "opening")).toBe("recommended");
    expect(status(pro, "opening")).toBe("optional");
  });
  it("빈 제품 정보에서도 시험을 확정하지 않는다", () => {
    expect(packagingTests(emptySpec())).toHaveLength(9);
    const sealed = packagingTests(emptySpec()).filter((t) => t.id !== "label-legibility");
    expect(sealed.every((t) => t.status === "unknown")).toBe(true);
  });
  it("확인 필요인 시험은 무엇을 입력하면 되는지 알려 준다", () => {
    for (const t of packagingTests(emptySpec()).filter((x) => x.status === "unknown")) expect(t.dependsOn.length, t.id).toBeGreaterThan(0);
  });
});

describe("포장 — 수치를 지어내지 않는다", () => {
  it("합격 기준은 모두 사람이 정할 칸으로 남긴다", () => {
    const all = packagingTests(foilKit());
    expect(all).toHaveLength(9);
    for (const t of all) {
      expect(t.acceptance, t.id).toContain("[사양:");
      expect(t.acceptance, t.id).not.toMatch(/\d/);
    }
  });
});

describe("포장 — 제품 정보", () => {
  it("포장 정보는 등급 확정 해시에 영향이 없다", () => {
    expect(specHash(foilKit())).toBe(specHash(exampleSpec()));
  });
  it("포장 칸이 없던 예전 백업도 빈 포장 정보로 읽는다", () => {
    const old = JSON.parse(JSON.stringify(exampleSpec()));
    delete old.packaging;
    const r = validateSpec(old);
    expect(r.ok).toBe(true);
    expect(r.spec.packaging).toEqual({ sealedPouch: null, porousSide: null, transparentSide: null, moistureSensitive: null });
  });
  it("백업에 담긴 포장 정보를 그대로 되살린다", () => {
    const s = foilKit();
    expect(validateSpec(JSON.parse(JSON.stringify(s))).spec.packaging).toEqual(s.packaging);
  });
});
