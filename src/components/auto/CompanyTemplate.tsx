import { useState } from "react";
import { Download, FileUp, Trash2, Wand2 } from "lucide-react";
import { useWorkingSpec } from "../../hooks/useSpecStore";
import { useResults } from "../../hooks/useResultsStore";
import { useTraceStore } from "../../hooks/useTraceStore";
import { useClassConfirm } from "../../hooks/useClassConfirm";
import { useDsoStore } from "../../hooks/useDsoStore";
import { emitChange, useStoreVersion } from "../../hooks/useDraftStore";
import { downloadBlob } from "../../lib/docx";
import { buildReports } from "../../lib/reports/build";
import {
  b64ToBytes, bytesToB64, fillCompanyTemplate, placeholderGuide, REPORT_NAME, sampleTemplateDocx, TEMPLATE_MAX_BYTES, templateKey,
  type ReportId, type StoredTemplate,
} from "../../lib/reports/companyTemplate";

const IDS = Object.keys(REPORT_NAME) as ReportId[];
const btn = { minHeight: 40, padding: "4px 12px", fontSize: "var(--t-xs)", border: "1px solid var(--border-strong)", color: "var(--text)", background: "var(--bg)" } as const;

function loadTemplate(id: ReportId): StoredTemplate | null {
  try {
    const v = JSON.parse(localStorage.getItem(templateKey(id)) ?? "null");
    return v && typeof v.b64 === "string" && typeof v.name === "string" ? v : null;
  } catch {
    return null;
  }
}

/** 회사 양식(워드)으로 보고서 내보내기 — 양식은 이 브라우저에만 보관 */
export default function CompanyTemplate() {
  useStoreVersion();
  const { spec, assumed, estimated } = useWorkingSpec();
  const results = useResults();
  const store = useTraceStore();
  const confirm = useClassConfirm();
  const { dsos } = useDsoStore();
  const [id, setId] = useState<ReportId>("traceability-matrix");
  const [msg, setMsg] = useState<string | null>(null);
  const [guide, setGuide] = useState(false);
  const saved = loadTemplate(id);

  const save = async (f: File | undefined) => {
    if (!f) return;
    try {
      if (!f.name.toLowerCase().endsWith(".docx")) throw new Error("워드(.docx) 파일만 올릴 수 있어요");
      if (f.size > TEMPLATE_MAX_BYTES) throw new Error(`양식이 너무 커요 (${(f.size / 1e6).toFixed(1)}MB). 그림을 줄여 1.5MB 아래로 저장해 주세요`);
      const v: StoredTemplate = { name: f.name, size: f.size, savedAt: new Date().toISOString(), b64: bytesToB64(new Uint8Array(await f.arrayBuffer())) };
      localStorage.setItem(templateKey(id), JSON.stringify(v));
      emitChange();
      setMsg(`‘${f.name}’을 ${REPORT_NAME[id]} 양식으로 저장했어요. 이제 ‘회사 양식으로 만들기’를 누르세요.`);
    } catch (e) {
      setMsg((e as Error).name === "QuotaExceededError" ? "브라우저 저장 공간이 부족해요. 다른 양식을 지우고 다시 해 주세요." : (e as Error).message);
    }
  };

  const make = () => {
    if (!saved) return;
    try {
      const date = new Date().toISOString().slice(0, 10);
      const all = buildReports({ spec, results, store, dsos, confirm, assumedPaths: assumed.map((a) => a.path), estimatedPaths: estimated, date });
      const m = id === "traceability-matrix" ? all.trace : id === "risk-management-report" ? all.rmr : all.verification;
      const { blob, mode } = fillCompanyTemplate(b64ToBytes(saved.b64), m, date);
      downloadBlob(blob, `${m.id}-${date}.docx`);
      setMsg(mode === "filled" ? "회사 양식의 표시자 자리에 채웠어요." : "양식에 표시자가 없어서 보고서 내용을 문서 끝에 덧붙였어요. 표시자를 넣으면 원하는 자리에 들어가요.");
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  return (
    <div className="flex flex-col" style={{ gap: "var(--s-3)" }}>
      <div className="flex flex-wrap" style={{ gap: 6 }} role="group" aria-label="보고서 고르기">
        {IDS.map((k) => (
          <button key={k} type="button" aria-pressed={id === k} onClick={() => { setId(k); setMsg(null); }} className="rounded-full font-semibold text-text"
            style={{ minHeight: 40, padding: "4px 14px", fontSize: "var(--t-xs)", border: `1.5px solid ${id === k ? "var(--accent)" : "var(--border)"}`, background: id === k ? "var(--accent-weak)" : "var(--bg)" }}>
            {REPORT_NAME[k]}
          </button>
        ))}
      </div>
      <ol className="flex flex-col text-text" style={{ gap: 8, fontSize: "var(--t-sm)", paddingLeft: 18, listStyle: "decimal" }}>
        <li>
          샘플 양식을 받아 회사 로고·머리말·서식만 바꿔요 (중괄호 표시자는 그대로).{" "}
          <button type="button" onClick={async () => downloadBlob(await sampleTemplateDocx(id), `sample-template-${id}.docx`)} className="inline-flex items-center gap-1 rounded-[var(--r-md)] font-semibold" style={btn}>
            <Download size={14} aria-hidden /> 샘플 양식 받기
          </button>
        </li>
        <li>
          고친 양식을 올리면 이 브라우저에 보관해요 (1.5MB까지, 전체 백업에 포함).{" "}
          <label className="inline-flex items-center gap-1 rounded-[var(--r-md)] font-semibold cursor-pointer" style={btn}>
            <FileUp size={14} aria-hidden /> 양식 올리기
            <input type="file" accept=".docx" className="sr-only" onChange={(e) => { save(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {saved && (
            <span className="flex flex-wrap items-center text-text-muted" style={{ gap: 6, fontSize: "var(--t-xs)", marginTop: 4 }}>
              저장한 양식: {saved.name} ({Math.round(saved.size / 1024)}KB · {new Date(saved.savedAt).toLocaleDateString("ko-KR")})
              <button type="button" aria-label="저장한 양식 지우기" onClick={() => { localStorage.removeItem(templateKey(id)); emitChange(); setMsg("저장한 양식을 지웠어요."); }}
                className="inline-flex items-center justify-center rounded" style={{ width: 40, height: 40, border: "1px solid var(--border)" }}><Trash2 size={14} aria-hidden /></button>
            </span>
          )}
        </li>
        <li>
          지금 데이터로 회사 양식 문서를 만들어요.{" "}
          <button type="button" onClick={make} disabled={!saved} className="inline-flex items-center gap-1 rounded-[var(--r-md)] font-bold disabled:opacity-40" style={{ ...btn, background: "var(--accent)", color: "var(--text-on-color)", border: "none" }}>
            <Wand2 size={14} aria-hidden /> 회사 양식으로 만들기
          </button>
        </li>
      </ol>
      {msg && <p role="status" className="text-text" style={{ fontSize: "var(--t-sm)" }}>{msg}</p>}
      <button type="button" onClick={() => setGuide(!guide)} aria-expanded={guide} className="self-start text-accent font-semibold" style={{ minHeight: 40, fontSize: "var(--t-xs)" }}>
        {guide ? "표시자 목록 닫기 ▴" : "표시자 목록 보기 ▾"}
      </button>
      {guide && (
        <ul className="flex flex-col" style={{ gap: 6 }}>
          {placeholderGuide(id).map((g) => (
            <li key={g.name}>
              <span className="block text-text-muted" style={{ fontSize: 11 }}>{g.name}</span>
              <code className="block text-text" style={{ fontSize: 11, wordBreak: "break-all", background: "var(--surface-2)", padding: "4px 6px", borderRadius: 4 }}>{g.text}</code>
            </li>
          ))}
        </ul>
      )}
      <p className="text-text-subtle" style={{ fontSize: 11 }}>값은 보고서와 같아요. 빈칸([____]·[__])도 그대로 들어가고, 양식에 모르는 표시자가 있으면 [____]로 채워요. 양식 파일은 서버로 보내지 않아요.</p>
    </div>
  );
}
