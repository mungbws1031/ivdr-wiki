import { useMemo } from "react";
import { resolveDoc } from "../../../data/documents";
import { completion, specHash, unresolvedFields } from "../../../data/spec/validate";
import { useClassConfirm } from "../../../hooks/useClassConfirm";
import { getConcept } from "../../../hooks/useConceptStore";
import { hasDraft, useStoreVersion } from "../../../hooks/useDraftStore";
import { mdrHash, useMdrConfirm } from "../../../hooks/useMdrConfirm";
import { useResults } from "../../../hooks/useResultsStore";
import { useWorkingSpec } from "../../../hooks/useSpecStore";
import { useTraceStore } from "../../../hooks/useTraceStore";
import { buildFactory } from "../../../lib/factory";
import { EVIDENCE_FIELDS } from "../../../lib/market";
import { buildQuests, type Quest } from "../../../lib/quest";
import { resultsProgress } from "../../../lib/results";
import { classify } from "../../../lib/rules/classify";
import { evaluateDocSet } from "../../../lib/rules/applicability";
import { buildTokenContext, docMissingTokens } from "../../../lib/tokens";
import { buildTrace } from "../../../lib/trace";

function readStatus(): Record<string, "not_started" | "in_progress" | "done"> {
  try {
    return JSON.parse(localStorage.getItem("cert-progress-ivdr") ?? "{}") ?? {};
  } catch {
    return {};
  }
}

/** 앱에 저장된 실제 진행 → 퀘스트. 사람이 적은 칸은 원본(raw)으로, 문서·실험 수는 문서 공장과 같은 계산으로 센다. */
export function useQuests(): Quest[] {
  const version = useStoreVersion();
  const { spec, raw } = useWorkingSpec();
  const results = useResults();
  const confirm = useClassConfirm();
  const mdrConfirm = useMdrConfirm();
  const traceStore = useTraceStore();
  return useMemo(() => {
    const cls = classify(spec), docSet = evaluateDocSet(spec, cls), ctx = buildTokenContext(spec, cls, results), status = readStatus();
    const classConfirmed = !!confirm && confirm.specHash === specHash(spec) && confirm.value === cls.value;
    const factory = buildFactory({
      spec, cls, docSet, results, classConfirmed,
      status: (id) => status[id] ?? "not_started",
      sections: (id) => { const d = resolveDoc(id); return d ? [d.sections.filter((_, i) => hasDraft(id, i)).length, d.sections.length] : [0, 0]; },
      missingSpec: (id) => { const d = resolveDoc(id); return d ? docMissingTokens(d, ctx).length : 0; },
      specMissingCount: unresolvedFields(spec).length,
    });
    const trace = buildTrace(spec, results, traceStore), rp = resultsProgress(spec, results), filled = completion(raw);
    const specStarted = filled.filled > (raw.markets?.length ? 1 : 0);
    const mdrStarted = Object.values(raw.mdr).some((v) => v !== null);
    return buildQuests({
      started: getConcept().text.trim() !== "" || specStarted,
      specStarted,
      markets: raw.markets ?? [],
      spec: filled,
      marketEvidence: { filled: EVIDENCE_FIELDS.filter((f) => f.ok(raw)).length, total: EVIDENCE_FIELDS.length },
      classConfirmed, className: specStarted ? cls.value : null,
      docsUnknown: docSet.filter((a) => a.status === "unknown").length,
      mdr: mdrStarted ? { confirmed: !!mdrConfirm && mdrConfirm.mdrHash === mdrHash(raw), only: raw.mdr.specimenInfo === false } : null,
      krGradeSet: raw.krGrade !== null, usCodeSet: !!raw.usProductCode?.trim(),
      transportSet: (raw.transport.modes?.length ?? 0) > 0,
      results: { entered: rp.entered, total: rp.total },
      trace: { reviewed: trace.rows.filter((r) => r.reviewed).length, total: trace.rows.length, highGaps: trace.gaps.filter((g) => g.level === "high").length },
      tasksLeft: factory.overall.tasks,
      docs: { done: factory.overall.done, total: factory.overall.total },
    });
    // version: 초안·체크 상태처럼 스펙 밖에서 바뀐 값도 다시 센다
  }, [version, spec, raw, results, confirm, mdrConfirm, traceStore]);
}
