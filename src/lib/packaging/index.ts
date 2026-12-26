// =====================================================================
// src/lib/packaging/index.ts
// 제품 정보 → 포장 밸리데이션의 근거 규격과 시험 목록. 순수 함수 (DOM 의존 금지).
// 운송(낙하·진동·온도 노출)은 lib/transport 가 맡는다. 여기는 포장이 유효기간 동안 제품과 표시를 지키는지만 본다.
// 합격 기준 수치는 만들지 않는다 — [사양: … — 사람이 정함].
// 시험법의 판과 적용 범위는 astm.org 규격 소개에서 확인했다. 유료 본문은 보지 않았다.
// =====================================================================

import type { ProductSpec } from "../../data/spec/types";
import type { ApplStatus } from "../rules/applicability";
import { applicableStandards, type StandardItem } from "../transport";

export const PACKAGING_METHODS_CHECKED = "2026-12-26";

export interface PackagingTest {
  id: string;
  title: string;
  /** 시험법과 확인한 판. 정해진 시험법이 없으면 null */
  method: string | null;
  status: ApplStatus;
  reason: string;
  acceptance: string;
  /** 판정에 쓴 제품 정보 칸 */
  dependsOn: string[];
}

const BASIS_IDS = ["ivdr-gspr7", "iso13485-7511", "iso-11607", "ppwr"];

/** 포장 밸리데이션의 근거 — 운송 시험 규격(ISTA·ASTM D4169)은 뺀다. */
export const packagingBasis = (s: ProductSpec): StandardItem[] => applicableStandards(s).filter((x) => BASIS_IDS.includes(x.id));

const SPEC = (what: string) => `[사양: ${what} — 사람이 정함]`;
type Verdict = Pick<PackagingTest, "status" | "reason" | "dependsOn">;

const SEALED = "packaging.sealedPouch";
const POROUS = "packaging.porousSide";
const CLEAR = "packaging.transparentSide";

/** 밀봉 파우치가 있을 때만 의미 있는 시험 — 없으면 불필요, 모르면 확인 필요. */
function whenSealed(s: ProductSpec, judge: () => Verdict): Verdict {
  const x = s.packaging.sealedPouch;
  if (x === null) return { status: "unknown", reason: "밀봉한 파우치가 있는지 정하면 판단해요.", dependsOn: [SEALED] };
  if (!x) return { status: "excluded", reason: "밀봉한 파우치가 없는 포장이에요.", dependsOn: [SEALED] };
  return judge();
}

export function packagingTests(s: ProductSpec): PackagingTest[] {
  const p = s.packaging;

  const sealVisual = whenSealed(s, () =>
    p.transparentSide === null ? { status: "unknown", reason: "파우치에 속이 보이는 투명한 면이 있는지 정하면 판단해요.", dependsOn: [CLEAR] }
    : p.transparentSide ? { status: "required", reason: "투명한 면으로 밀봉 부위를 볼 수 있어요. 끊김·주름·통로를 눈으로 확인해요.", dependsOn: [CLEAR] }
    : { status: "excluded", reason: "이 시험의 밀봉 검사는 투명한 면이 있어야 해요. 알루미늄 파우치처럼 속이 안 보이면 밀봉 강도와 누설 시험으로 확인하세요.", dependsOn: [CLEAR] });

  const porous = whenSealed(s, () =>
    p.porousSide === null ? { status: "unknown", reason: "파우치에 종이·부직포처럼 공기가 통하는 면이 있는지 정하면 판단해요.", dependsOn: [POROUS] }
    : !p.porousSide ? { status: "excluded", reason: "공기가 통하는 면이 없는 파우치예요. 이 시험은 한 면이 다공성일 때 써요.", dependsOn: [POROUS] }
    : p.transparentSide ? { status: "required", reason: "투명한 면과 다공성 면을 붙인 밀봉이라 염료 침투로 누설을 확인해요.", dependsOn: [POROUS, CLEAR] }
    : { status: "unknown", reason: "이 시험은 투명한 면과 다공성 면을 붙인 밀봉에 써요. 투명한 면이 없으면 다른 시험법을 시험기관과 정해 주세요.", dependsOn: [CLEAR] });

  const nonporous = whenSealed(s, () =>
    p.porousSide === null ? { status: "unknown", reason: "파우치에 종이·부직포처럼 공기가 통하는 면이 있는지 정하면 판단해요.", dependsOn: [POROUS] }
    : p.porousSide ? { status: "excluded", reason: "다공성 면이 있는 파우치예요. 이 시험은 비다공성 포장에 써요.", dependsOn: [POROUS] }
    : { status: "required", reason: "알루미늄·필름처럼 공기가 통하지 않는 파우치라 비다공성용 염료 침투 시험으로 누설을 확인해요.", dependsOn: [POROUS] });

  const lay = s.user === "lay" || s.user === "both";
  return [
    { id: "seal-visual", title: "밀봉 외관 검사", method: "ASTM F1886/F1886M-25", acceptance: SPEC("허용하지 않을 밀봉 결함과 크기"), ...sealVisual },
    {
      id: "seal-strength", title: "밀봉 강도", method: "ASTM F88/F88M-23", acceptance: SPEC("밀봉 강도 하한과 근거"),
      ...whenSealed(s, () => ({ status: "required", reason: "밀봉이 약하면 유통·보관 중에 열려 습기가 들어가요. 밀봉 부위를 당겨 떼는 힘을 재요.", dependsOn: [SEALED] })),
    },
    { id: "leak-nonporous", title: "누설 — 비다공성 포장", method: "ASTM F3039-23", acceptance: SPEC("누설 허용 건수와 시료 수"), ...nonporous },
    { id: "leak-porous", title: "누설 — 다공성 포장", method: "ASTM F1929-23", acceptance: SPEC("누설 허용 건수와 시료 수"), ...porous },
    {
      id: "leak-gross", title: "큰 누설 (기포 시험)", method: "ASTM F2096-11(2019)", acceptance: SPEC("누설 허용 건수와 시료 수"),
      ...whenSealed(s, () => ({ status: "optional", reason: "파우치 전체의 큰 구멍을 빠르게 거를 때 써요. 비다공성 포장에서는 시험법이 감도를 평가하지 않았으니 이 시험만으로 판정하지 마세요.", dependsOn: [SEALED] })),
    },
    {
      id: "moisture-barrier", title: "습기 차단 (투습도)", method: "ASTM F1249-25", acceptance: SPEC("투습도 상한과 근거"),
      ...(p.moistureSensitive === null ? { status: "unknown" as const, reason: "제품이 습기에 약한지 정하면 판단해요.", dependsOn: ["packaging.moistureSensitive"] }
        : p.moistureSensitive ? { status: "required" as const, reason: "습기에 약한 제품이라 포장재가 습기를 막는 정도를 알아야 해요. 포장재 공급사 성적서로 대신할 수 있는지 먼저 확인하세요.", dependsOn: ["packaging.moistureSensitive"] }
        : { status: "excluded" as const, reason: "습기에 약하지 않은 제품이에요. 그렇게 본 근거를 남겨 두세요.", dependsOn: ["packaging.moistureSensitive"] }),
    },
    {
      id: "aged-seal", title: "유효기간 끝의 포장 성능", method: null, acceptance: SPEC("유효기간 끝에서의 밀봉·누설 기준"),
      ...whenSealed(s, () => ({ status: "required", reason: "새 포장만 시험하면 유효기간 끝을 입증하지 못해요. 실시간 안정성 시료에 밀봉 강도와 누설 시험을 붙여 확인하세요.", dependsOn: [SEALED, "storage.shelfLifeMonths"] })),
    },
    { id: "label-legibility", title: "라벨 판독 유지", method: null, status: "required", reason: "로트·유효기간·보관 조건은 사용할 때까지 읽혀야 해요. 마찰·습기 뒤 판독 방법을 정해 확인하세요.", acceptance: SPEC("읽혀야 하는 항목과 판독 방법"), dependsOn: [] },
    {
      id: "opening", title: "개봉성", method: null, acceptance: SPEC("개봉 성공 기준과 참가자 수"),
      ...(s.user === null ? { status: "unknown" as const, reason: "사용자를 정하면 판단해요.", dependsOn: ["user"] }
        : lay ? { status: "recommended" as const, reason: "일반인이 도구 없이 열 수 있어야 해요. 사용적합성 평가와 같은 근거를 함께 쓰세요.", dependsOn: ["user"] }
        : { status: "optional" as const, reason: "전문가용이라 꼭 필요하지는 않아요.", dependsOn: ["user"] }),
    },
  ];
}
