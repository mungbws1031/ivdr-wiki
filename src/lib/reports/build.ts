// =====================================================================
// src/lib/reports/build.ts
// 화면에서 지연 로딩하는 보고서 묶음 — 같은 입력으로 매트릭스·RMR·검증 요약 모델을 만든다.
// =====================================================================

import type { ProductSpec } from "../../data/spec/types";
import { specHash } from "../../data/spec/validate";
import type { ClassConfirm } from "../../hooks/useClassConfirm";
import type { Dso } from "../dso";
import { planStudies } from "../planner";
import type { ResultsMap } from "../results";
import { evaluateDocSet } from "../rules/applicability";
import { classify } from "../rules/classify";
import { buildTrace, type TraceStore } from "../trace";
import { rmrReportModel } from "./rmrReport";
import { traceReportModel } from "./traceReport";
import { verificationReportModel } from "./verificationSummary";

export interface ReportInputs {
  spec: ProductSpec;
  results: ResultsMap;
  store: TraceStore;
  dsos: Dso[];
  confirm: ClassConfirm | null;
  assumedPaths: string[];
  estimatedPaths: string[];
  date: string;
}

/** 확정은 확정 당시 스펙·등급이 지금과 같을 때만 */
export function classLabel(spec: ProductSpec, confirm: ClassConfirm | null): string {
  const cls = classify(spec);
  if (confirm && confirm.specHash === specHash(spec) && confirm.value === cls.value) return `Class ${confirm.value} (확정)`;
  return cls.value ? `Class ${cls.value} (추천 — 확정 전)` : "[등급 미정]";
}

export function buildReports(x: ReportInputs) {
  const trace = buildTrace(x.spec, x.results, x.store);
  const productName = x.spec.identity.productName;
  return {
    trace: traceReportModel({ trace, dsos: x.dsos, productName, assumedPaths: x.assumedPaths, estimatedPaths: x.estimatedPaths, date: x.date }),
    rmr: rmrReportModel({ spec: x.spec, trace, docSet: evaluateDocSet(x.spec, classify(x.spec)), classLabel: classLabel(x.spec, x.confirm), date: x.date }),
    verification: verificationReportModel({ plans: planStudies(x.spec), results: x.results, trace, productName, date: x.date }),
  };
}
