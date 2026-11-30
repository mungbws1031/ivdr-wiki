import { useMemo, useState } from "react";
import { Upload } from "lucide-react";
import { updateTraceStore, getTraceStore } from "../../hooks/useTraceStore";
import { readTableFile } from "../../lib/tableFiles";
import type { ReadSheet } from "../../lib/xlsx";
import type { Trace } from "../../lib/trace";
import {
  applyImport, existingIndex, guessHeaderRow, guessKind, IMPORT_FIELDS, previewImport, STATUS_LABEL, suggestMapping,
  type ImportKind, type ImportStatus, type Mapping,
} from "../../lib/importRows";

const STATUS_COLOR: Record<ImportStatus, [string, string]> = {
  new: ["var(--success)", "var(--success-bg)"],
  same: ["var(--text-muted)", "var(--surface-2)"],
  conflict: ["var(--warning)", "var(--warning-bg)"],
  empty: ["var(--danger)", "var(--danger-bg)"],
};
const ctl = { maxWidth: "100%", minHeight: 40, padding: "4px 10px", border: "1.5px solid var(--border)", background: "var(--bg)", borderRadius: 6, fontSize: "var(--t-sm)" } as const;
const MAX_PREVIEW = 300;

/** 엑셀·CSV·워드 표 가져오기 — 열 맞추기 → 미리보기 → 사람이 고른 행만 넣기 (덮어쓰지 않음) */
export default function TraceImport({ trace }: { trace: Trace }) {
  const [file, setFile] = useState<string | null>(null);
  const [sheets, setSheets] = useState<ReadSheet[]>([]);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [headerRow, setHeaderRow] = useState(0);
  const [kind, setKind] = useState<ImportKind>("req");
  const [mapping, setMapping] = useState<Mapping>({});
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const rows = sheets[sheetIdx]?.rows ?? [];
  const header = rows[headerRow] ?? [];
  const width = Math.max(0, ...rows.slice(0, 50).map((r) => r.length));
  const cols = Array.from({ length: width }, (_, i) => header[i]?.trim() || `${i + 1}번째 열`);

  const setup = (all: ReadSheet[], si: number) => {
    const r = all[si]?.rows ?? [];
    const h = guessHeaderRow(r);
    const k = guessKind(r[h] ?? []);
    setSheetIdx(si); setHeaderRow(h); setKind(k); setMapping(suggestMapping(r[h] ?? [], k)); setChecked({});
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setMsg("파일 읽는 중…");
    try {
      if (f.size > 10 * 1024 * 1024) throw new Error("10MB보다 큰 파일은 못 읽어요");
      const all = (await readTableFile(f)).filter((s) => s.rows.some((r) => r.some((c) => c.trim())));
      if (!all.length) throw new Error("파일에서 표를 찾지 못했어요");
      setFile(f.name); setSheets(all); setup(all, 0); setMsg(null);
    } catch (e) {
      setFile(null); setSheets([]); setMsg((e as Error).message);
    }
  };

  const items = useMemo(() => (rows.length ? previewImport(rows, headerRow, mapping, kind, existingIndex(trace, kind)) : []), [rows, headerRow, mapping, kind, trace]);
  const isOn = (line: number, def: boolean) => checked[line] ?? def;
  const selected = items.filter((it) => it.status !== "empty" && it.status !== "same" && isOn(it.line, it.defaultOn));
  const missingRequired = IMPORT_FIELDS[kind].filter((f) => f.required && mapping[f.key] == null);

  const put = () => {
    const { store, added } = applyImport(getTraceStore(), trace, selected, kind, file ?? "");
    updateTraceStore(() => store);
    setMsg(`${added.length}행을 넣었어요 (${kind === "req" ? "요구사항" : "위험"}, '가져옴' 표시). 아래 표에서 검증을 연결하고 검토해 주세요.`);
    setChecked({});
  };

  return (
    <div className="flex flex-col" style={{ gap: "var(--s-3)" }}>
      <label className="inline-flex items-center gap-2 self-start rounded-[var(--r-md)] font-semibold cursor-pointer" style={{ minHeight: 44, padding: "8px 14px", border: "1.5px dashed var(--border-strong)", fontSize: "var(--t-sm)" }}>
        <Upload size={16} aria-hidden /> {file ? `다른 파일 고르기 (지금: ${file})` : "파일 고르기 — CSV · 엑셀(.xlsx) · 워드(.docx) 표"}
        <input type="file" accept=".csv,.tsv,.txt,.xlsx,.xlsm,.docx" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {msg && <p role="status" className="text-text" style={{ fontSize: "var(--t-sm)" }}>{msg}</p>}

      {sheets.length > 0 && (
        <>
          <div className="flex flex-wrap items-end" style={{ gap: 10 }}>
            {sheets.length > 1 && (
              <label className="flex flex-col text-text-muted" style={{ fontSize: "var(--t-xs)", gap: 2, maxWidth: "100%", minWidth: 0 }}>시트·표
                <select value={sheetIdx} onChange={(e) => setup(sheets, Number(e.target.value))} style={ctl} className="text-text">
                  {sheets.map((s, i) => <option key={i} value={i}>{s.name} ({s.rows.length}행)</option>)}
                </select>
              </label>
            )}
            <label className="flex flex-col text-text-muted" style={{ fontSize: "var(--t-xs)", gap: 2, maxWidth: "100%", minWidth: 0 }}>머리행(열 이름이 있는 줄)
              <select value={headerRow} onChange={(e) => { const h = Number(e.target.value); setHeaderRow(h); setMapping(suggestMapping(rows[h] ?? [], kind)); setChecked({}); }} style={ctl} className="text-text">
                {rows.slice(0, 10).map((r, i) => <option key={i} value={i}>{i + 1}행: {r.filter(Boolean).slice(0, 3).join(" · ").slice(0, 40) || "(빈 줄)"}</option>)}
              </select>
            </label>
            <fieldset className="flex flex-col text-text-muted" style={{ fontSize: "var(--t-xs)", gap: 2, maxWidth: "100%", minWidth: 0 }}>
              <legend>무엇을 넣나요</legend>
              <div className="flex" style={{ gap: 6 }}>
                {(["req", "risk"] as const).map((k) => (
                  <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setMapping(suggestMapping(header, k)); setChecked({}); }}
                    className="rounded-full font-semibold text-text" style={{ minHeight: 40, padding: "4px 14px", border: `1.5px solid ${kind === k ? "var(--accent)" : "var(--border)"}`, background: kind === k ? "var(--accent-weak)" : "var(--bg)" }}>
                    {k === "req" ? "요구사항" : "위험 (FMEA·위해요인 표)"}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <div>
            <h3 className="font-bold text-text" style={{ fontSize: "var(--t-sm)", marginBottom: 6 }}>열 맞추기 — 앱이 이름으로 추천했어요. 틀리면 바꿔 주세요</h3>
            <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 8 }}>
              {IMPORT_FIELDS[kind].map((f) => (
                <label key={f.key} className="flex flex-col text-text-muted" style={{ fontSize: "var(--t-xs)", gap: 2, maxWidth: "100%", minWidth: 0 }}>
                  {f.label}{f.required ? " (꼭 필요)" : ""}
                  <select value={mapping[f.key] ?? ""} onChange={(e) => { setMapping({ ...mapping, [f.key]: e.target.value === "" ? null : Number(e.target.value) }); setChecked({}); }} style={ctl} className="text-text">
                    <option value="">— 안 씀 —</option>
                    {cols.map((c, i) => <option key={i} value={i}>{c}</option>)}
                  </select>
                </label>
              ))}
            </div>
            {kind === "risk" && <p className="text-text-subtle" style={{ fontSize: 11, marginTop: 6 }}>P·S는 파일 값을 그대로 넣어요. 빈 칸은 빈 칸으로 두고 앱이 채우지 않아요. 검증 칸에 시험 이름·VFY 번호가 있으면 연결 후보로 잡아요.</p>}
          </div>

          {missingRequired.length > 0 ? (
            <p className="text-text" style={{ fontSize: "var(--t-sm)" }}>‘{missingRequired.map((f) => f.label).join(", ")}’ 열을 골라 주세요.</p>
          ) : (
            <div>
              <div className="flex flex-wrap items-center" style={{ gap: 8, marginBottom: 6 }}>
                <h3 className="font-bold text-text" style={{ fontSize: "var(--t-sm)", marginRight: "auto" }}>미리보기 — {items.length}행</h3>
                {(Object.keys(STATUS_LABEL) as ImportStatus[]).map((st) => {
                  const n = items.filter((i) => i.status === st).length;
                  return n ? <span key={st} className="rounded-full" style={{ fontSize: 11, padding: "2px 8px", color: STATUS_COLOR[st][0], background: STATUS_COLOR[st][1] }}>{STATUS_LABEL[st]} {n}</span> : null;
                })}
              </div>
              <div className="overflow-x-auto" style={{ maxHeight: 420, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
                <table className="w-full" style={{ borderCollapse: "collapse", minWidth: 640, fontSize: "var(--t-xs)" }}>
                  <thead><tr className="text-left text-text-muted">
                    <th style={{ padding: 6 }}>넣기</th><th style={{ padding: 6 }}>줄</th><th style={{ padding: 6 }}>상태</th>
                    {IMPORT_FIELDS[kind].filter((f) => mapping[f.key] != null).map((f) => <th key={f.key} style={{ padding: 6 }}>{f.label}</th>)}
                  </tr></thead>
                  <tbody>
                    {items.slice(0, MAX_PREVIEW).map((it) => {
                      const can = it.status !== "empty" && it.status !== "same";
                      return (
                        <tr key={it.line} style={{ borderTop: "1px solid var(--border)", verticalAlign: "top", opacity: can ? 1 : 0.6 }}>
                          <td style={{ padding: 2 }}>
                            <label className="inline-flex items-center justify-center" style={{ minWidth: 40, minHeight: 40 }}>
                              <input type="checkbox" aria-label={`${it.line}번째 줄 넣기`} disabled={!can} checked={can && isOn(it.line, it.defaultOn)} onChange={(e) => setChecked({ ...checked, [it.line]: e.target.checked })} style={{ width: 18, height: 18 }} />
                            </label>
                          </td>
                          <td style={{ padding: 6 }} className="text-text-subtle">{it.line}</td>
                          <td style={{ padding: 6 }}>
                            <span className="rounded-full" style={{ whiteSpace: "nowrap", padding: "2px 8px", color: STATUS_COLOR[it.status][0], background: STATUS_COLOR[it.status][1] }}>{STATUS_LABEL[it.status]}</span>
                            {it.matchId && <span className="block text-text-subtle" style={{ fontSize: 10, marginTop: 2 }}>{it.status === "conflict" ? `기존 ${it.matchId} — 넣으면 새 번호` : `= ${it.matchId}`}</span>}
                          </td>
                          {IMPORT_FIELDS[kind].filter((f) => mapping[f.key] != null).map((f) => <td key={f.key} style={{ padding: 6, whiteSpace: "pre-wrap", maxWidth: 260 }} className="text-text">{it.values[f.key] || <span className="text-text-subtle">—</span>}</td>)}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {items.length > MAX_PREVIEW && <p className="text-text-subtle" style={{ fontSize: 11, marginTop: 4 }}>처음 {MAX_PREVIEW}행만 보여요. 넣기는 체크한 행 전체에 적용돼요.</p>}
              <button type="button" onClick={put} disabled={!selected.length} className="rounded-[var(--r-md)] font-bold disabled:opacity-40" style={{ marginTop: 10, minHeight: 44, padding: "8px 16px", background: "var(--accent)", color: "var(--text-on-color)", fontSize: "var(--t-sm)" }}>
                선택한 {selected.length}행 넣기
              </button>
              <p className="text-text-subtle" style={{ fontSize: 11, marginTop: 6 }}>이미 있는 행은 바꾸지 않아요. ID가 겹치면 새 번호로 넣어요. 넣은 행은 ‘가져옴’으로 표시되고, 사람이 검토해야 확정돼요.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
