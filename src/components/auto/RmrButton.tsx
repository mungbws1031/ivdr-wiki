import { useState, type ReactNode } from "react";
import { FileSpreadsheet, ClipboardCheck, ShieldAlert } from "lucide-react";
import { useWorkingSpec } from "../../hooks/useSpecStore";
import { useResults } from "../../hooks/useResultsStore";
import { useTraceStore } from "../../hooks/useTraceStore";
import { useClassConfirm } from "../../hooks/useClassConfirm";
import { useDsoStore } from "../../hooks/useDsoStore";

export type ReportKind = "rmr" | "verification" | "xlsx";

const META: Record<ReportKind, { label: string; icon: ReactNode; busy: string }> = {
  rmr: { label: "위험관리 보고서 (Word)", icon: <ShieldAlert size={14} aria-hidden />, busy: "Word 만드는 중…" },
  verification: { label: "검증 요약 (Word)", icon: <ClipboardCheck size={14} aria-hidden />, busy: "Word 만드는 중…" },
  xlsx: { label: "엑셀로 내보내기", icon: <FileSpreadsheet size={14} aria-hidden />, busy: "엑셀 만드는 중…" },
};

/** 보고서 내보내기 버튼 — 추적성 화면·위험관리 문서 화면에서 같이 쓴다. 라이브러리는 누를 때 불러온다. */
export function ReportButton({ kind, label }: { kind: ReportKind; label?: string }) {
  const { spec, assumed, estimated } = useWorkingSpec();
  const results = useResults();
  const store = useTraceStore();
  const confirm = useClassConfirm();
  const { dsos } = useDsoStore();
  const [msg, setMsg] = useState<string | null>(null);
  const meta = META[kind];

  const run = async () => {
    setMsg(meta.busy);
    try {
      const [{ buildReports }, { downloadBlob }] = await Promise.all([import("../../lib/reports/build"), import("../../lib/docx")]);
      const date = new Date().toISOString().slice(0, 10);
      const m = buildReports({ spec, results, store, dsos, confirm, assumedPaths: assumed.map((a) => a.path), estimatedPaths: estimated, date });
      if (kind === "xlsx") {
        const [{ writeXlsx }, { traceWorkbook }] = await Promise.all([import("../../lib/xlsx"), import("../../lib/reports/workbook")]);
        downloadBlob(writeXlsx(traceWorkbook(m)), `traceability-${date}.xlsx`);
      } else {
        const { reportToDocx } = await import("../../lib/reports/docxReport");
        const model = kind === "rmr" ? m.rmr : m.verification;
        downloadBlob(await reportToDocx(model), `${model.id}.docx`);
      }
      setMsg(null);
    } catch (e) {
      setMsg(`파일을 만들지 못했어요: ${(e as Error).message}`);
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center" style={{ gap: 8 }}>
      <button type="button" onClick={run} disabled={msg === meta.busy} className="inline-flex items-center gap-1 rounded-[var(--r-md)] font-semibold disabled:opacity-50"
        style={{ minHeight: 40, padding: "4px 12px", fontSize: "var(--t-xs)", border: "1px solid var(--border-strong)", color: "var(--text)", background: "var(--bg)" }}>
        {meta.icon} {label ?? meta.label}
      </button>
      {msg && <span role="status" className="text-text-muted" style={{ fontSize: "var(--t-xs)" }}>{msg}</span>}
    </span>
  );
}

export const RmrButton = ({ label }: { label?: string }) => <ReportButton kind="rmr" label={label} />;
