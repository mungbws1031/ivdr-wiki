import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { useWorkingSpec } from "../../hooks/useSpecStore";
import { useResults } from "../../hooks/useResultsStore";
import { useTraceStore } from "../../hooks/useTraceStore";
import { useClassConfirm } from "../../hooks/useClassConfirm";

/** 위험관리 보고서(RMR) Word 내보내기 — 추적성 화면·위험관리 문서 화면에서 같이 쓴다. 라이브러리는 누를 때 불러온다. */
export function RmrButton({ label = "위험관리 보고서 (Word)" }: { label?: string }) {
  const { spec } = useWorkingSpec();
  const results = useResults();
  const store = useTraceStore();
  const confirm = useClassConfirm();
  const [msg, setMsg] = useState<string | null>(null);

  const run = async () => {
    setMsg("Word 만드는 중…");
    try {
      const [{ rmrReportModel }, { reportToDocx }, { downloadBlob }, { buildTrace }, { classify }, { evaluateDocSet }] = await Promise.all([
        import("../../lib/reports/rmrReport"), import("../../lib/reports/docxReport"), import("../../lib/docx"),
        import("../../lib/trace"), import("../../lib/rules/classify"), import("../../lib/rules/applicability"),
      ]);
      const { specHash } = await import("../../data/spec/validate");
      const cls = classify(spec);
      const ok = !!confirm && confirm.specHash === specHash(spec) && confirm.value === cls.value;
      const classLabel = ok ? `Class ${confirm!.value} (확정)` : cls.value ? `Class ${cls.value} (추천 — 확정 전)` : "[등급 미정]";
      const m = rmrReportModel({ spec, trace: buildTrace(spec, results, store), docSet: evaluateDocSet(spec, cls), classLabel, date: new Date().toISOString().slice(0, 10) });
      downloadBlob(await reportToDocx(m), `${m.id}.docx`);
      setMsg(null);
    } catch (e) {
      setMsg(`Word를 만들지 못했어요: ${(e as Error).message}`);
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center" style={{ gap: 8 }}>
      <button type="button" onClick={run} disabled={msg === "Word 만드는 중…"} className="inline-flex items-center gap-1 rounded-[var(--r-md)] font-semibold disabled:opacity-50"
        style={{ minHeight: 40, padding: "4px 12px", fontSize: "var(--t-xs)", border: "1px solid var(--border-strong)", color: "var(--text)", background: "var(--bg)" }}>
        <ShieldAlert size={14} aria-hidden /> {label}
      </button>
      {msg && <span role="status" className="text-text-muted" style={{ fontSize: "var(--t-xs)" }}>{msg}</span>}
    </span>
  );
}
