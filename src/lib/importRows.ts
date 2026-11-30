// =====================================================================
// src/lib/importRows.ts
// 표 가져오기 — 머리행 이름으로 열을 추천하고, 행마다 미리보기 판정을 낸다.
// 값은 파일에 있는 그대로 넣는다(P·S 등을 고치거나 채우지 않는다). 기존 행은 덮어쓰지 않는다.
// =====================================================================

import type { CustomRisk, ReqCategory, Trace, TraceStore } from "./trace";

export type ImportKind = "req" | "risk";

export interface ImportField { key: string; label: string; required?: boolean; aliases: string[] }

export const IMPORT_FIELDS: Record<ImportKind, ImportField[]> = {
  req: [
    { key: "id", label: "ID", aliases: ["id", "req", "req id", "요구사항 id", "요구사항 번호", "번호", "no", "ref", "srs"] },
    { key: "text", label: "요구사항", required: true, aliases: ["요구사항", "요구 사항", "설계 입력", "requirement", "requirements", "description", "내용", "설명", "사양", "specification"] },
    { key: "category", label: "분류", aliases: ["분류", "구분", "category", "type", "종류"] },
  ],
  risk: [
    { key: "id", label: "ID", aliases: ["id", "rsk", "risk id", "위험 id", "위험 번호", "번호", "no", "ref", "fmea id"] },
    { key: "hazard", label: "위해요인", required: true, aliases: ["위해요인", "위해 요인", "위험요인", "hazard", "failure mode", "고장 모드", "고장모드", "잠재적 고장 모드"] },
    { key: "situation", label: "위험상황", aliases: ["위험상황", "위험 상황", "hazardous situation", "situation", "원인", "cause", "sequence of events"] },
    { key: "harm", label: "위해", aliases: ["위해", "harm", "effect", "영향", "고장 영향", "잠재적 영향"] },
    { key: "p", label: "P (발생)", aliases: ["p", "발생", "발생 가능성", "발생도", "probability", "occurrence", "o", "확률"] },
    { key: "s", label: "S (심각도)", aliases: ["s", "심각도", "severity", "sev"] },
    { key: "controls", label: "통제 수단", aliases: ["통제", "통제 수단", "통제수단", "위험 통제", "control", "controls", "risk control", "mitigation", "조치", "대책"] },
    { key: "verify", label: "검증", aliases: ["검증", "통제 검증", "검증 방법", "verification", "verify", "vfy", "효과 검증"] },
  ],
};

const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)|\[.*?\]/g, "").replace(/[\s_\-·./:]+/g, " ").trim();

export type Mapping = Record<string, number | null>;

/** 머리행 → 필드별 열 추천. 정확히 같은 이름 > 포함. 한 열은 한 필드에만 */
export function suggestMapping(header: string[], kind: ImportKind): Mapping {
  const h = header.map((x) => norm(x ?? ""));
  const used = new Set<number>();
  const out: Mapping = {};
  const fields = IMPORT_FIELDS[kind];
  // 1차: 정확히 같음
  for (const f of fields) {
    const i = h.findIndex((x, j) => !used.has(j) && f.aliases.some((a) => norm(a) === x));
    out[f.key] = i >= 0 ? i : null;
    if (i >= 0) used.add(i);
  }
  // 2차: 두 글자 이상 별칭이 머리 이름에 들어 있음
  for (const f of fields) {
    if (out[f.key] != null) continue;
    const i = h.findIndex((x, j) => !used.has(j) && x.length > 0 && f.aliases.some((a) => norm(a).length >= 2 && x.includes(norm(a))));
    out[f.key] = i >= 0 ? i : null;
    if (i >= 0) used.add(i);
  }
  return out;
}

const score = (header: string[], kind: ImportKind) => Object.values(suggestMapping(header, kind)).filter((v) => v != null).length;

/** 머리행 찾기 — 처음 10행 중 아는 이름이 가장 많은 행 */
export function guessHeaderRow(rows: string[][]): number {
  let best = 0;
  let bestScore = -1;
  rows.slice(0, 10).forEach((r, i) => {
    const sc = Math.max(score(r, "req"), score(r, "risk"));
    if (sc > bestScore) { best = i; bestScore = sc; }
  });
  return best;
}

/** 위해요인 열이 있으면 위험, 아니면 요구사항 */
export function guessKind(header: string[]): ImportKind {
  const m = suggestMapping(header, "risk");
  return m.hazard != null && (m.harm != null || m.s != null || m.controls != null) ? "risk" : "req";
}

export type ImportStatus = "new" | "same" | "conflict" | "empty";
export const STATUS_LABEL: Record<ImportStatus, string> = { new: "새로 추가", same: "이미 있음 (같음)", conflict: "ID가 겹침 (내용 다름)", empty: "필수 칸이 비어 있음" };

export interface ImportItem {
  /** 파일의 행 번호 (1부터) */
  line: number;
  values: Record<string, string>;
  status: ImportStatus;
  /** 같은·겹치는 기존 항목 id */
  matchId?: string;
  /** 처음에 체크할지 — 새로 추가만 */
  defaultOn: boolean;
}

const textKey = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

/** 지금 있는 요구사항·위험 (자동 + 사람이 넣은 것) */
export function existingIndex(trace: Trace, kind: ImportKind): { byId: Map<string, string>; byText: Map<string, string> } {
  const list = kind === "req"
    ? trace.rows.map((r) => ({ id: r.req.id, text: r.req.text }))
    : trace.risks.map((r) => ({ id: r.id, text: r.custom ? `${r.custom.hazard}|${r.custom.situation}` : `${r.hazard}|` }));
  return { byId: new Map(list.map((x) => [x.id.toLowerCase(), x.text])), byText: new Map(list.map((x) => [textKey(x.text), x.id])) };
}

export function previewImport(rows: string[][], headerRow: number, mapping: Mapping, kind: ImportKind, existing: ReturnType<typeof existingIndex>): ImportItem[] {
  const fields = IMPORT_FIELDS[kind];
  const seen = new Set<string>();
  const items: ImportItem[] = [];
  rows.forEach((r, i) => {
    if (i <= headerRow) return;
    const values: Record<string, string> = {};
    for (const f of fields) { const c = mapping[f.key]; values[f.key] = c == null ? "" : (r[c] ?? "").trim(); }
    if (Object.values(values).every((v) => !v)) return; // 빈 줄
    const key = kind === "req" ? textKey(values.text) : textKey(`${values.hazard}|${values.situation}`);
    const missing = fields.some((f) => f.required && !values[f.key]);
    let status: ImportStatus = "new";
    let matchId: string | undefined;
    if (missing) status = "empty";
    else if (existing.byText.has(key) || seen.has(key)) { status = "same"; matchId = existing.byText.get(key); }
    else if (values.id && existing.byId.has(values.id.toLowerCase())) { status = "conflict"; matchId = values.id; }
    if (!missing) seen.add(key);
    items.push({ line: i + 1, values, status, matchId, defaultOn: status === "new" });
  });
  return items;
}

const CATS: ReqCategory[] = ["사용자 요구", "성능", "안정성", "검체", "사용적합성", "안전", "기타"];
const CAT_ALIAS: [RegExp, ReqCategory][] = [[/성능|performance/i, "성능"], [/안정|stability/i, "안정성"], [/검체|sample|specimen/i, "검체"], [/사용적합|usability/i, "사용적합성"], [/안전|safety/i, "안전"], [/사용자|user/i, "사용자 요구"]];
export const toCategory = (s: string): ReqCategory => (CATS.includes(s as ReqCategory) ? (s as ReqCategory) : CAT_ALIAS.find(([re]) => re.test(s))?.[1] ?? "기타");

/** 겹치지 않는 id — 파일 id를 쓰되 이미 있으면 접두 번호로 */
function freeId(want: string, prefix: string, taken: Set<string>): string {
  const w = want.trim();
  if (w && /^[\w.-]{1,40}$/.test(w) && !taken.has(w.toLowerCase())) { taken.add(w.toLowerCase()); return w; }
  let n = 1;
  while (taken.has(`${prefix}-${String(n).padStart(3, "0")}`.toLowerCase())) n++;
  const id = `${prefix}-${String(n).padStart(3, "0")}`;
  taken.add(id.toLowerCase());
  return id;
}

/** 검증 칸 글자에서 지금 있는 VFY id·시험 이름을 찾아 연결 후보로 */
export function matchVfy(text: string, vfys: Trace["vfys"]): string[] {
  const t = text.toLowerCase();
  if (!t.trim()) return [];
  return vfys.filter((v) => {
    const title = v.title.toLowerCase();
    const base = title.replace(/\s*\(.*\)\s*$/, ""); // "실시간 안정성 (유효기간)" → "실시간 안정성"
    return t.includes(v.id.toLowerCase()) || t.includes(v.studyId.toLowerCase()) || (title.length >= 4 && t.includes(title)) || (base.length >= 4 && t.includes(base));
  }).map((v) => v.id);
}

/** 고른 행을 저장소에 넣는다 — 기존 항목은 바꾸지 않고 새 항목만 붙인다 */
export function applyImport(store: TraceStore, trace: Trace, items: ImportItem[], kind: ImportKind, file: string): { store: TraceStore; added: string[] } {
  const ok = items.filter((x) => x.status !== "empty" && x.status !== "same");
  const added: string[] = [];
  if (kind === "req") {
    const taken = new Set(trace.rows.map((r) => r.req.id.toLowerCase()));
    const custom = [...store.custom];
    for (const it of ok) {
      const id = freeId(it.values.id, "REQ-IMP", taken);
      custom.push({ id, category: toCategory(it.values.category), text: it.values.text, source: "import", file });
      added.push(id);
    }
    return { store: { ...store, custom }, added };
  }
  const taken = new Set(trace.risks.map((r) => r.id.toLowerCase()));
  const customRisks: CustomRisk[] = [...(store.customRisks ?? [])];
  for (const it of ok) {
    const v = it.values;
    const id = freeId(v.id, "RSK-IMP", taken);
    customRisks.push({ id, hazard: v.hazard, situation: v.situation, harm: v.harm, p: v.p, s: v.s, controls: v.controls, verifyText: v.verify, vfy: matchVfy(v.verify, trace.vfys), source: "import", file });
    added.push(id);
  }
  return { store: { ...store, customRisks }, added };
}
