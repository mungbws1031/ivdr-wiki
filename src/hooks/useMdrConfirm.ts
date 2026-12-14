import { emitChange, useStoreVersion } from "./useDraftStore";
import type { ProductSpec } from "../data/spec/types";
import type { MdrClass } from "../lib/mdr";

/** EU MDR 소프트웨어 등급 확정 — ivdr- 접두라 전체 백업에 포함된다 */
export const MDR_CONFIRM_KEY = "ivdr-mdr-confirm";

export interface MdrConfirm {
  value: MdrClass;
  /** 확정 당시 mdr 칸 — 달라지면 재확인 필요 */
  mdrHash: string;
  at: string;
}

const CLASSES: MdrClass[] = ["I", "IIa", "IIb", "III"];
export const mdrHash = (s: ProductSpec): string => JSON.stringify(s.mdr);

export function getMdrConfirm(): MdrConfirm | null {
  try {
    const x = JSON.parse(localStorage.getItem(MDR_CONFIRM_KEY) ?? "null") as Partial<MdrConfirm> | null;
    if (!x || !CLASSES.includes(x.value as MdrClass) || typeof x.mdrHash !== "string") return null;
    return { value: x.value as MdrClass, mdrHash: x.mdrHash, at: String(x.at ?? "") };
  } catch {
    return null;
  }
}

export function confirmMdr(value: MdrClass, hash: string): void {
  try { localStorage.setItem(MDR_CONFIRM_KEY, JSON.stringify({ value, mdrHash: hash, at: new Date().toISOString() })); } catch { /* 저장 불가 */ }
  emitChange();
}

export function clearMdrConfirm(): void {
  try { localStorage.removeItem(MDR_CONFIRM_KEY); } catch { /* 무시 */ }
  emitChange();
}

export function useMdrConfirm(): MdrConfirm | null {
  useStoreVersion();
  return getMdrConfirm();
}
