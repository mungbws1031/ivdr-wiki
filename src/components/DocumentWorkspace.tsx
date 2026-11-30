import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ListChecks,
  ArrowUpRight,
  Compass,
  Lightbulb,
  Sparkles,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
  Calculator,
  FileQuestion,
  Files,
  PenLine,
  Home,
  Square,
  CheckSquare,
  Glasses,
} from "lucide-react";
import { loadSchedule, getScheduleForCert, CERT_META, parseLocalDate } from "../data/projectSchedule";
import { resolveDoc, toMarkdown, type DocTemplate } from "../data/documents";
import { isISO13485Doc } from "../data/schemes";
import { useProgress, STATUS_LABEL, STATUS_NEXT, STATUS_COLOR } from "../data/progress";
import { stations, phaseById, type Station } from "../data/stations";
import { iso13485Stations } from "../data/iso13485/stations";
import { ivddStations } from "../data/ivdd/stations";
import { mdsapStations } from "../data/mdsap/stations";

function adaptISO13485Station(s: typeof iso13485Stations[0]): Station {
  return { ...s, phase: s.phase as any };
}
import { getIcon } from "../lib/icons";
import { renderRich } from "../lib/richText";
import { PageHeader } from "./PageHeader";
import { DocxExport } from "./DocxExport";
import { PipelineExportButton } from "./auto/PipelineExportButton";
import { P1_DOCS } from "../lib/pipelineExport";
import { TranslatePanel } from "./TranslatePanel";
import { LevelMeter } from "./LevelMeter";
import { EffortTimeline } from "./EffortTimeline";
import { SensSpecCalc } from "./calcs/SensSpecCalc";
import { SampleSizeCalc } from "./calcs/SampleSizeCalc";
import { RiskMatrixCalc } from "./calcs/RiskMatrixCalc";
import { LodCalc } from "./calcs/LodCalc";
import { MktCalc } from "./calcs/MktCalc";
import { RegressionCalc } from "./calcs/RegressionCalc";
import { InlineEditor } from "./InlineEditor";
import { useWorkingSpec } from "../hooks/useSpecStore";
import { markAssumed } from "../lib/evidence";
import { EvidencePanel } from "./EvidencePanel";
import { ImpactPanel } from "./ImpactPanel";
import { docImpact, snapshotOf } from "../lib/impact";
import { getReview, saveReview } from "../hooks/useReviewStore";
import { completion } from "../data/spec/validate";
import { useResults } from "../hooks/useResultsStore";
import { buildTokenContext, docMissingTokens, fillDoc, hasTokens, TOKEN_LABEL } from "../lib/tokens";
import { SnippetLibrary } from "./SnippetLibrary";
import { WritingKit } from "./WritingKit";
import { hasDraft, docWithDrafts, getCheck, setCheck, countChecks, useStoreVersion } from "../hooks/useDraftStore";
import type { CalcToolType } from "../data/documents";
import { reviewerFindings } from "../lib/reviewerCheck";
import { ReviewerPanel } from "./ReviewerPanel";
import { RmrButton } from "./auto/RmrButton";

// 내장 계산기 한글 라벨 (헤더 배지·계산 영역에서 공용)
const CALC_LABEL: Record<CalcToolType, string> = {
  "sens-spec": "민감도·특이도",
  "sample-size": "검체수 산출",
  "lod-calc": "검출한계(LoD)",
  "risk-matrix": "위험 매트릭스",
  "mkt": "평균동력학적온도(MKT)",
  "regression": "방법비교 회귀분석",
};

// ── 작성 진척 바 (헤더) — 실제로 채운 섹션 수를 실시간 표시 ─────────
function SectionProgress({ doc, color }: { doc: DocTemplate; color: string }) {
  useStoreVersion(); // 초안 변경 시 리렌더
  const total = doc.sections.length;
  const written = doc.sections.reduce((n, _s, i) => (hasDraft(doc.id, i) ? n + 1 : n), 0);
  const pct = total > 0 ? Math.round((written / total) * 100) : 0;
  const done = written === total && total > 0;
  return (
    <div className="flex items-center gap-2.5" style={{ marginTop: "var(--s-3)", maxWidth: 420 }}>
      <div
        className="relative flex-1 overflow-hidden rounded-full"
        style={{ height: 7, background: "var(--surface-2)" }}
        role="progressbar"
        aria-valuenow={written}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label={`섹션 ${written}/${total} 작성됨`}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: `${pct}%`, background: done ? "var(--success)" : color, transition: "width .35s ease" }}
        />
      </div>
      <span
        className="font-bold shrink-0"
        style={{ fontSize: "var(--t-xs)", color: done ? "var(--success)" : "var(--text-muted)" }}
      >
        {done ? "✓ 섹션 완료" : `섹션 ${written}/${total}`}
      </span>
    </div>
  );
}

// ── 완료 체크리스트 (인터랙티브) — 클릭해 체크·저장 ────────────────
function CompletionChecklist({ doc }: { doc: DocTemplate }) {
  useStoreVersion(); // 체크 변경 시 리렌더
  const total = doc.checklist.length;
  const checked = countChecks(doc.id, total);
  const allDone = checked === total && total > 0;

  // 체크리스트가 false → true로 완성되는 순간만 0.6초 펄스로 축하.
  const wasAllDone = useRef(allDone);
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    if (!allDone) {
      // 미완료 상태에서는 celebrate가 항상 false로 강제된다 (타이머가 끝나기 전에 체크를
      // 해제해도 영구 축하 배경이 남지 않도록).
      setCelebrate(false);
      wasAllDone.current = allDone;
      return;
    }
    if (!wasAllDone.current) {
      setCelebrate(true);
      const t = setTimeout(() => setCelebrate(false), 600);
      wasAllDone.current = allDone;
      return () => clearTimeout(t);
    }
    wasAllDone.current = allDone;
  }, [allDone]);

  return (
    <div
      className={`rounded-[var(--r-md)]${celebrate ? " ivdr-checklist-celebrate" : ""}`}
      style={{
        border: "1px solid var(--border)",
        background: celebrate ? "var(--success-bg)" : "var(--surface)",
        transition: "background .3s ease",
      }}
    >
      <div className="flex items-center gap-2" style={{ padding: "var(--s-3) var(--s-4)", borderBottom: "1px solid var(--border)" }}>
        <ListChecks size={15} style={{ color: allDone ? "var(--success)" : "var(--text-muted)" }} aria-hidden />
        <h3 className="font-bold text-text" style={{ fontSize: "var(--t-sm)" }}>다 썼는지 확인하기</h3>
        <span
          className="ml-auto font-bold"
          style={{ fontSize: "var(--t-xs)", color: allDone ? "var(--success)" : "var(--text-subtle)" }}
        >
          {checked}/{total}
        </span>
      </div>
      <ul className="flex flex-col" style={{ padding: "var(--s-2) var(--s-2)" }}>
        {doc.checklist.map((c, i) => {
          const on = getCheck(doc.id, i);
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => setCheck(doc.id, i, !on)}
                className="w-full flex items-start gap-2 rounded-[var(--r-sm)] text-left transition-colors hover:bg-bg"
                style={{ padding: "6px 8px" }}
                aria-pressed={on}
              >
                {on ? (
                  <CheckSquare size={15} style={{ color: "var(--success)", flexShrink: 0, marginTop: 1 }} aria-hidden />
                ) : (
                  <Square size={15} style={{ color: "var(--text-subtle)", flexShrink: 0, marginTop: 1 }} aria-hidden />
                )}
                <span
                  style={{
                    fontSize: "var(--t-xs)",
                    lineHeight: "var(--lh-base)",
                    color: on ? "var(--text-subtle)" : "var(--text)",
                    textDecoration: on ? "line-through" : "none",
                  }}
                >
                  {c}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ── 마크다운 복사 버튼 ──────────────────────────────────────────
// 클릭 시점에 저장된 초안을 반영해 마크다운을 생성한다(빈 템플릿이 아닌 실제 작성 내용).
function CopyMdButton({ doc, filename }: { doc: DocTemplate; filename: string }) {
  const [copied, setCopied] = useState(false);
  const handle = () => {
    const markdown = toMarkdown(docWithDrafts(doc));
    navigator.clipboard.writeText(markdown).catch(() => {
      const ta = document.createElement("textarea");
      ta.value = markdown;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handle}
      title={`${filename} 복사`}
      className="inline-flex items-center gap-1.5 rounded-[var(--r-md)] font-semibold hover:bg-surface transition-colors"
      style={{
        border: "1px solid var(--border)",
        fontSize: "var(--t-sm)",
        padding: "7px 14px",
        color: copied ? "var(--success)" : "var(--text-muted)",
      }}
    >
      <Copy size={14} aria-hidden />
      {copied ? "복사됐어요!" : "글자로 복사(MD)"}
    </button>
  );
}

// ── "심사관에게 물어보기" 버튼 — 결정적 규칙 점검(C-01·C-05·C-10)만 본다 ────
// rawDoc(제품 정보로 채우기 전 원본 템플릿)의 섹션을 넘긴다 — {{auto.*}} 토큰이 남아 있으면
// "자동 채움 대상"이라 C-05(순수 예시) 판정에서 빠진다. 빈칸 패턴([____] 등)은 템플릿에 그대로
// 있는 문구라 원본으로도 똑같이 잡힌다.
function ReviewerButton({ doc, rawDoc }: { doc: DocTemplate; rawDoc: DocTemplate }) {
  useStoreVersion(); // 체크·초안 변경 시 재계산
  const [open, setOpen] = useState(false);
  const findings = reviewerFindings({
    docId: doc.id,
    sections: rawDoc.sections.map((s) => ({ heading: s.heading, placeholder: s.placeholder })),
    checklist: doc.checklist,
    checkedIdx: doc.checklist.map((_, i) => i).filter((i) => getCheck(doc.id, i)),
    draftedIdx: doc.sections.map((_, i) => i).filter((i) => hasDraft(doc.id, i)),
  });
  const hasMajor = findings.some((f) => f.severity === "주요");
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="심사관에게 물어보기"
        className="inline-flex items-center gap-1.5 rounded-[var(--r-md)] font-semibold hover:bg-surface transition-colors"
        style={{
          border: "1px solid var(--border)",
          fontSize: "var(--t-sm)",
          padding: "7px 14px",
          color: hasMajor ? "var(--warning)" : "var(--text-muted)",
        }}
      >
        <Glasses size={14} aria-hidden />
        심사관에게 물어보기
        {findings.length > 0 && (
          <span
            className="rounded-full font-bold"
            style={{ fontSize: 11, padding: "0 6px", color: "var(--text-on-color)", background: hasMajor ? "var(--warning)" : "var(--text-subtle)" }}
          >
            {findings.length}
          </span>
        )}
      </button>
      {open && <ReviewerPanel docTitle={doc.docTitle} findings={findings} onClose={() => setOpen(false)} />}
    </>
  );
}

// ── 문서 정보 패널 (사이드바용, 접을 수 있음) ──────────────────
function DocInfoPanel({ doc, color }: { doc: ReturnType<typeof resolveDoc> & object; color: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-[var(--r-md)] overflow-hidden" style={{ border: "1px solid var(--border)", background: "var(--surface)" }}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-2 text-left"
        style={{ padding: "var(--s-3) var(--s-4)" }}
      >
        <Lightbulb size={14} style={{ color }} aria-hidden />
        <span className="font-bold text-text flex-1" style={{ fontSize: "var(--t-sm)" }}>문서 정보</span>
        {open ? <ChevronDown size={15} aria-hidden /> : <ChevronRight size={15} aria-hidden />}
      </button>
      {open && (
        <div className="flex flex-col" style={{ gap: "var(--s-2)", padding: "0 var(--s-4) var(--s-4)", borderTop: "1px solid var(--border)" }}>
          {(doc.difficulty || doc.importance) && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-3">
              {doc.importance && <LevelMeter kind="importance" level={doc.importance} />}
              {doc.difficulty && <LevelMeter kind="difficulty" level={doc.difficulty} />}
            </div>
          )}
          {doc.rationale && (
            <div className="flex gap-2 rounded-[var(--r-sm)]" style={{ background: "var(--info-bg)", border: "1px solid var(--info)", padding: "var(--s-2) var(--s-3)", marginTop: "var(--s-2)" }}>
              <Lightbulb size={13} style={{ color: "var(--info)", flexShrink: 0, marginTop: 1 }} aria-hidden />
              <p className="text-text" style={{ fontSize: "var(--t-xs)", lineHeight: "var(--lh-base)" }}>
                <span className="font-bold" style={{ color: "var(--info)" }}>왜 쓰는가</span> {renderRich(doc.rationale)}
              </p>
            </div>
          )}
          {doc.intent && (
            <div className="flex gap-2 rounded-[var(--r-sm)]" style={{ background: "var(--accent-weak)", border: "1px solid var(--accent)", padding: "var(--s-2) var(--s-3)" }}>
              <Sparkles size={13} style={{ color: "var(--accent)", flexShrink: 0, marginTop: 1 }} aria-hidden />
              <p className="text-text" style={{ fontSize: "var(--t-xs)", lineHeight: "var(--lh-base)" }}>
                <span className="font-bold" style={{ color: "var(--accent)" }}>기획 의도</span> {doc.intent}
              </p>
            </div>
          )}
          {doc.effort && <div style={{ marginTop: "var(--s-1)" }}><EffortTimeline effort={doc.effort} /></div>}
        </div>
      )}
    </div>
  );
}

/** /doc/:id — 문서 작성 워크스페이스 */
export function DocumentWorkspace() {
  const { id } = useParams();
  const rawDoc = id ? resolveDoc(id) : undefined;
  // 제품 스펙으로 {{auto.*}} 자리를 채운 문서. 사람이 쓴 초안이 있는 섹션은 초안이 우선한다.
  const { spec, assumed, estimated } = useWorkingSpec();
  const results = useResults();
  const rawCtx = useMemo(() => buildTokenContext(spec, undefined, results), [spec, results]);
  const tokenCtx = useMemo(() => markAssumed(rawCtx, assumed, estimated), [rawCtx, assumed, estimated]);
  const assumedPaths = useMemo(() => new Set(assumed.map((a) => a.path)), [assumed]);
  const estimatedPaths = useMemo(() => new Set(estimated), [estimated]);
  const doc = useMemo(() => (rawDoc ? fillDoc(rawDoc, tokenCtx) : undefined), [rawDoc, tokenCtx]);
  const autoFilled = !!rawDoc && rawDoc.sections.some((s) => hasTokens(s.placeholder));
  const autoMissing = rawDoc && autoFilled ? docMissingTokens(rawDoc, tokenCtx) : [];
  // 변경 영향: 처음 연 때의 값을 검토 기준으로 저장하고, 이후 바뀐 값·영향받는 섹션을 보여준다
  const review = rawDoc && autoFilled ? getReview(rawDoc.id) : null;
  useEffect(() => {
    if (rawDoc && autoFilled && !getReview(rawDoc.id)) saveReview(rawDoc.id, snapshotOf(rawDoc, rawCtx), false);
  }, [rawDoc, autoFilled, rawCtx]);
  const impact = rawDoc && review ? docImpact(rawDoc, review.values, rawCtx, (i) => hasDraft(rawDoc.id, i)) : null;
  const impacted = new Map((impact?.sections ?? []).map((x) => [x.index, x]));

  const isISODoc = (doc?.id ?? "").startsWith("iso-");
  const isIVDDDoc = (doc?.id ?? "").startsWith("ivdd-");
  const isMDSAPDoc = (doc?.id ?? "").startsWith("mdsap-");

  const ivdrProgress = useProgress("ivdr");
  const isoProgress = useProgress("iso13485");
  const { getStatus, setStatus } = isISODoc ? isoProgress : ivdrProgress;
  const status = doc ? getStatus(doc.id) : "not_started";
  const nextStatus = STATUS_NEXT[status];

  const certTypeKey = isISODoc ? "iso13485" : isIVDDDoc ? "ivdd" : isMDSAPDoc ? "mdsap" : "ivdr";
  const scheduleEntries = (() => {
    try {
      const store = loadSchedule();
      return getScheduleForCert(store, certTypeKey);
    } catch {
      return [];
    }
  })();

  // 정거장 조회 — 매칭되는 정거장이 없으면 undefined로 두어 아래 not-found 가드가 처리한다.
  // (논-널 단언 대신 안전 처리 — stationId 불일치 시 깨진 렌더 대신 친절한 안내 화면)
  const station: Station | undefined = (() => {
    if (!doc) return undefined;
    if (isISODoc) {
      const s = iso13485Stations.find((s) => s.id === doc.stationId);
      return s ? adaptISO13485Station(s) : undefined;
    }
    if (isIVDDDoc) {
      const s = ivddStations.find((s) => s.id === doc.stationId);
      return s ? ({ ...s, phase: "p1" as any } as Station) : undefined;
    }
    if (isMDSAPDoc) {
      const s = mdsapStations.find((s) => s.id === doc.stationId);
      return s ? ({ ...s, phase: "p1" as any } as Station) : undefined;
    }
    return stations.find((s) => s.id === doc.stationId);
  })();

  if (!doc || !station) {
    const NAV = [
      { to: "/documents", Icon: Files, label: "문서 전체 보기", desc: "모든 문서를 트리로", primary: true },
      { to: "/write", Icon: PenLine, label: "문서 작성 모음", desc: "바로 쓸 문서 고르기" },
      { to: "/", Icon: Home, label: "인증 홈", desc: "처음으로" },
    ];
    return (
      <div className="min-h-screen bg-bg">
        <PageHeader crumb="문서 작성" />
        <main className="mx-auto" style={{ maxWidth: 640, padding: "var(--s-16) var(--margin)" }}>
          <div className="flex flex-col items-center text-center">
            <span
              className="grid place-items-center rounded-full"
              style={{ width: 64, height: 64, background: "var(--surface)", border: "1px solid var(--border)", marginBottom: "var(--s-5)" }}
              aria-hidden
            >
              <FileQuestion size={30} style={{ color: "var(--text-muted)" }} />
            </span>
            <h1 className="font-extrabold text-text" style={{ fontSize: "var(--t-xl)", marginBottom: "var(--s-2)", wordBreak: "keep-all" }}>
              문서를 찾을 수 없어요
            </h1>
            <p className="text-text-muted" style={{ fontSize: "var(--t-base)", lineHeight: "var(--lh-base)", maxWidth: 440, marginBottom: "var(--s-6)", wordBreak: "keep-all" }}>
              주소가 바뀌었거나 오타가 있을 수 있어요. 아래에서 이어가 보세요.
            </p>
            <div className="grid w-full gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
              {NAV.map(({ to, Icon: NavIcon, label, desc, primary }) => (
                <Link
                  key={to}
                  to={to}
                  className="flex items-center gap-3 rounded-[var(--r-md)] text-left transition-colors hover:bg-surface"
                  style={{
                    padding: "var(--s-3) var(--s-4)",
                    border: `1px solid ${primary ? "var(--accent)" : "var(--border)"}`,
                    background: primary ? "var(--accent-weak)" : "var(--bg)",
                  }}
                >
                  <NavIcon size={18} style={{ color: primary ? "var(--accent)" : "var(--text-muted)", flexShrink: 0 }} aria-hidden />
                  <span className="min-w-0">
                    <span className="block font-bold text-text" style={{ fontSize: "var(--t-sm)" }}>{label}</span>
                    <span className="block text-text-subtle" style={{ fontSize: "var(--t-xs)" }}>{desc}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  const phase = phaseById(station.phase);
  const color = isIVDDDoc ? "var(--p2)" : isMDSAPDoc ? "var(--p4)" : `var(${phase.colorVar})`;
  const Icon = getIcon(station.icon);
  const certPrefix = isISODoc ? "ISO13485" : isIVDDDoc ? "IVDD" : isMDSAPDoc ? "MDSAP" : "IVDR";
  const filename = `${certPrefix}-${String(station.id).padStart(2, "0")}-${doc.docTitle}.md`;
  const journeyPath = isISODoc ? "/iso13485" : isIVDDDoc ? "/ivdd" : isMDSAPDoc ? "/mdsap" : "/ivdr";
  const journeyLabel = isISODoc ? "ISO 13485" : isIVDDDoc ? "IVDD" : isMDSAPDoc ? "MDSAP" : "IVDR";

  // 가장 가까운 D-day
  const nearestDday = (() => {
    if (!scheduleEntries.length) return null;
    const today = new Date(); today.setHours(0,0,0,0);
    const upcoming = scheduleEntries
      .map(({ milestone, date }) => {
        const d = parseLocalDate(date);
        return { label: milestone.label, diff: Math.ceil((d.getTime() - today.getTime()) / 86400000) };
      })
      .filter(x => x.diff >= 0)
      .sort((a, b) => a.diff - b.diff);
    return upcoming[0] ?? null;
  })();

  const certBadgeColor = isISODoc ? "var(--p3)" : isIVDDDoc ? "var(--p2)" : isMDSAPDoc ? "var(--p4)" : "var(--accent)";
  const certBadgeLabel = isISODoc ? "ISO 13485" : isIVDDDoc ? "IVDD" : isMDSAPDoc ? "MDSAP" : "IVDR";
  // 더블 배지 여부 (IVDR + ISO)
  const showDualBadge = isISO13485Doc(doc.id) && !isISODoc;

  return (
    <div className="min-h-screen bg-bg">
      <PageHeader crumb="문서 작성" accentColor={color} />

      <main
        className="mx-auto"
        style={{ maxWidth: "var(--max-w)", padding: "var(--s-4) var(--margin) var(--s-16)" }}
      >
        {/* ── 미니 헤더: 1-2줄만 쓰고 바로 글쓰기 ─────────────── */}
        <div className="flex flex-wrap items-start gap-x-4 gap-y-2" style={{ marginBottom: "var(--s-4)" }}>
          {/* 왼쪽: 배지 + 브레드크럼 + 제목 + 목적 */}
          <div className="min-w-0" style={{ flex: "1 1 320px" }}>
            <div className="flex flex-wrap items-center gap-1.5" style={{ marginBottom: "var(--s-1)" }}>
              <span
                className="inline-flex items-center rounded-full font-bold text-text-on-color"
                style={{ background: certBadgeColor, fontSize: 11, padding: "2px 9px" }}
              >
                {certBadgeLabel}
              </span>
              {showDualBadge && (
                <span
                  className="inline-flex items-center rounded-full font-bold text-text-on-color"
                  style={{ background: "var(--p3)", fontSize: 11, padding: "2px 9px" }}
                >
                  ISO 13485
                </span>
              )}
              <span className="text-text-subtle" style={{ fontSize: "var(--t-xs)" }} aria-hidden>·</span>
              <Link to="/" className="text-text-subtle hover:text-text" style={{ fontSize: "var(--t-xs)" }}>인증 홈</Link>
              <span className="text-text-subtle" style={{ fontSize: "var(--t-xs)" }}>/</span>
              <Link to={journeyPath} className="text-text-subtle hover:text-text" style={{ fontSize: "var(--t-xs)" }}>{journeyLabel}</Link>
              <span className="text-text-subtle" style={{ fontSize: "var(--t-xs)" }}>/</span>
              <Link
                to={`${journeyPath}/station/${station.id}`}
                className="inline-flex items-center gap-1 font-semibold"
                style={{ color, fontSize: "var(--t-xs)" }}
              >
                <Icon size={11} aria-hidden />
                정거장 {station.id}
              </Link>
            </div>
            <h1 className="font-extrabold text-text" style={{ fontSize: "var(--t-xl)", lineHeight: "var(--lh-tight)", wordBreak: "keep-all" }}>
              {doc.docTitle}
            </h1>
            <p className="text-text-muted" style={{ fontSize: "var(--t-sm)", lineHeight: "var(--lh-base)", marginTop: 2, maxWidth: 560, wordBreak: "keep-all" }}>
              {doc.purpose}
            </p>

            {/* 작성 진척 — 실제 채운 섹션 수 (수동 상태 배지와 별개로 실시간 반영) */}
            <SectionProgress doc={doc} color={color} />

            {/* 계산 필요 — 계산기를 개별 칩으로 가지런히 배열 (클릭 시 계산 영역으로 스크롤) */}
            {doc.calcTools && doc.calcTools.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5" style={{ marginTop: "var(--s-3)" }}>
                <span
                  className="inline-flex items-center gap-1 rounded-full font-bold text-text-on-color"
                  style={{ background: "var(--warning)", fontSize: 11, padding: "3px 10px" }}
                >
                  <Calculator size={12} aria-hidden />
                  계산이 필요해요
                </span>
                {doc.calcTools.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => document.getElementById("calc-tools")?.scrollIntoView({ behavior: "smooth", block: "start" })}
                    title={`${CALC_LABEL[t]} 계산기로 이동`}
                    className="inline-flex items-center rounded-full font-semibold transition-[filter] hover:brightness-95"
                    style={{ background: "var(--warning-bg)", color: "var(--warning)", border: "1px solid var(--warning)", fontSize: 11, padding: "3px 10px" }}
                  >
                    {CALC_LABEL[t]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 오른쪽: 액션 버튼들 */}
          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full" style={{ paddingTop: "var(--s-1)" }}>
            <button
              type="button"
              onClick={() => setStatus(doc.id, nextStatus)}
              className="inline-flex items-center gap-2 rounded-[var(--r-md)] border font-semibold hover:bg-surface transition-colors"
              style={{ fontSize: "var(--t-sm)", padding: "6px 12px", borderColor: STATUS_COLOR[status], color: STATUS_COLOR[status] }}
            >
              <span aria-hidden className="inline-block rounded-full shrink-0" style={{ width: 7, height: 7, background: STATUS_COLOR[status] }} />
              {STATUS_LABEL[status]}
            </button>
            {nearestDday && (
              <Link
                to="/schedule"
                className="inline-flex items-center gap-1 rounded-[var(--r-md)] font-semibold hover:bg-surface transition-colors"
                style={{ fontSize: "var(--t-xs)", padding: "6px 10px", border: "1px solid var(--border)", color: "var(--text-muted)" }}
              >
                <CalendarDays size={13} aria-hidden />
                {nearestDday.diff === 0 ? "D-Day" : `D-${nearestDday.diff}`}
              </Link>
            )}
            <CopyMdButton doc={doc} filename={filename} />
            {rawDoc && <ReviewerButton doc={doc} rawDoc={rawDoc} />}
          </div>
        </div>

        {/* ── 2열 레이아웃: 작성(좌) + 사이드바(우) ──────────── */}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] items-start">

          {/* 작성 영역 — 바로 시작 */}
          <div className="flex flex-col" style={{ gap: "var(--s-3)" }}>
            {/* 템플릿 — 실제 작성 영역 */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1" style={{ marginTop: "var(--s-2)" }}>
              <FileText size={16} style={{ color }} aria-hidden />
              <h2 className="font-extrabold text-text" style={{ fontSize: "var(--t-base)" }}>여기에 작성해요</h2>
              <span className="text-text-muted" style={{ fontSize: "var(--t-xs)" }}>
                예시를 우리 제품에 맞게 고치기만 하면 돼요 · 자동으로 저장돼요
              </span>
              <span className="ml-auto text-text-subtle" style={{ fontSize: "var(--t-xs)" }}>
                {doc.sections.length}개 섹션
              </span>
            </div>

            {autoFilled && (
              <div
                className="flex flex-wrap items-center rounded-[var(--r-md)]"
                style={{ gap: "6px var(--s-3)", padding: "var(--s-3) var(--s-4)", background: autoMissing.length ? "var(--warning-bg)" : "var(--success-bg)", border: `1px solid ${autoMissing.length ? "var(--warning)" : "var(--success)"}` }}
              >
                <span className="font-bold" style={{ fontSize: "var(--t-sm)", color: autoMissing.length ? "var(--warning)" : "var(--success)" }}>
                  제품 정보로 자동 채움
                </span>
                <span className="text-text-muted" style={{ fontSize: "var(--t-xs)" }}>
                  {autoMissing.length && completion(spec).filled === 0
                    ? "제품 정보를 적으면 이 문서의 제품명·의도된 목적·분류 등이 자동으로 채워져요."
                    : autoMissing.length
                    ? `제품 정보가 비어 있는 항목: ${autoMissing.map((k) => TOKEN_LABEL[k] ?? k).join(", ")}`
                    : "직접 고치지 않은 섹션은 제품 정보를 바꾸면 함께 바뀌어요. 직접 고친 섹션은 그대로 둬요."}
                </span>
                <Link to="/auto" className="ml-auto font-semibold" style={{ fontSize: "var(--t-xs)", color: "var(--info)" }}>제품 정보 →</Link>
              </div>
            )}

            {/* 문서 작성 패키지 — 자동작성 문서는 접힌 한 줄로 (U-4) */}
            <WritingKit doc={doc} color={color} defaultOpen={!autoFilled} />

            {impact && review && rawDoc && <ImpactPanel impact={impact} since={review.at} onReviewed={() => saveReview(rawDoc.id, snapshotOf(rawDoc, rawCtx))} />}

            {autoFilled && rawDoc && <EvidencePanel raw={rawDoc} filled={doc} ctx={tokenCtx} assumedPaths={assumedPaths} estimatedPaths={estimatedPaths} docId={doc.id} />}

            {/* 섹션 카드들 */}
            {doc.sections.map((s, i) => {
              const sectionWritten = hasDraft(doc.id, i);
              return (
                <section
                  key={i}
                  className="rounded-[var(--r-lg)] bg-bg overflow-hidden"
                  style={{ border: `1.5px solid ${sectionWritten ? "var(--success)" : "var(--border)"}` }}
                >
                  <div
                    className="flex items-center gap-3"
                    style={{
                      padding: "var(--s-3) var(--s-4)",
                      borderBottom: `1px solid ${sectionWritten ? "color-mix(in srgb, var(--success) 25%, transparent)" : "var(--border)"}`,
                      background: sectionWritten ? "color-mix(in srgb, var(--success) 6%, var(--surface))" : "var(--surface)",
                    }}
                  >
                    <span
                      className="shrink-0 grid place-items-center rounded-full font-extrabold text-text-on-color"
                      style={{ width: 24, height: 24, background: sectionWritten ? "var(--success)" : color, fontSize: 11 }}
                      aria-hidden
                    >
                      {sectionWritten ? "✓" : i + 1}
                    </span>
                    <h3 className="font-bold text-text" style={{ fontSize: "var(--t-base)" }}>{s.heading}</h3>
                    {impacted.get(i) && (
                      <span className="rounded-full font-bold shrink-0" title={`바뀐 값: ${impacted.get(i)!.keys.map((k) => TOKEN_LABEL[k] ?? k).join(", ")}`}
                        style={{ fontSize: 11, padding: "1px 8px", color: impacted.get(i)!.drafted ? "var(--danger)" : "var(--info)", border: `1px solid ${impacted.get(i)!.drafted ? "var(--danger)" : "var(--info)"}` }}>
                        {impacted.get(i)!.drafted ? "재검토 필요" : "값 바뀜 — 자동 반영"}
                      </span>
                    )}
                    {sectionWritten && (
                      <span className="ml-auto font-semibold" style={{ fontSize: "var(--t-xs)", color: "var(--success)" }}>
                        작성됨
                      </span>
                    )}
                  </div>
                  <div style={{ padding: "var(--s-4)" }}>
                    <InlineEditor
                      docId={doc.id}
                      sectionIdx={i}
                      originalPlaceholder={s.placeholder}
                      guidance={s.guidance}
                    />
                  </div>
                </section>
              );
            })}

            {/* 계산 도구 (해당 있을 때만) */}
            {doc.calcTools && doc.calcTools.length > 0 && (
              <div id="calc-tools" style={{ scrollMarginTop: 80 }}>
                <div className="flex items-center gap-2" style={{ marginBottom: "var(--s-3)", marginTop: "var(--s-2)" }}>
                  <Calculator size={16} style={{ color: "var(--warning)" }} aria-hidden />
                  <h2 className="font-extrabold text-text" style={{ fontSize: "var(--t-base)" }}>내장 계산 도구</h2>
                  <span className="text-text-muted" style={{ fontSize: "var(--t-xs)" }}>
                    {doc.calcTools.map((t) => CALC_LABEL[t]).join(" · ")}
                  </span>
                </div>
                {doc.calcTools.includes("sens-spec") && <SensSpecCalc />}
                {doc.calcTools.includes("sample-size") && <SampleSizeCalc />}
                {doc.calcTools.includes("risk-matrix") && <RiskMatrixCalc />}
                {doc.calcTools.includes("lod-calc") && <LodCalc />}
                {doc.calcTools.includes("mkt") && <MktCalc />}
                {doc.calcTools.includes("regression") && <RegressionCalc />}
              </div>
            )}
          </div>

          {/* 사이드바 (sticky) */}
          <aside
            className="flex flex-col"
            style={{ gap: "var(--s-3)", position: "sticky", top: 72, maxHeight: "calc(100vh - 88px)", overflowY: "auto" }}
          >
            {/* 문서 정보 (접을 수 있음) */}
            {(doc.rationale || doc.intent || doc.effort || doc.difficulty) && (
              <DocInfoPanel doc={doc} color={color} />
            )}

            {/* 문구 라이브러리 */}
            <SnippetLibrary certTypeKey={certTypeKey} />

            {/* 완료 체크리스트 (클릭해 체크·저장) */}
            <CompletionChecklist doc={doc} />

            {/* 워드(.docx) 내보내기 — 완성 후 내보내는 도구 */}
            <DocxExport doc={doc} />

            {/* 위험관리 보고서(RMR) — 위해요인·검증 증거를 모은 Word 초안 */}
            {doc.id === "risk-management-file" && (
              <section className="rounded-[var(--r-lg)] border bg-bg" style={{ borderColor: "var(--border)", padding: "16px 20px" }} aria-label="위험관리 보고서 만들기">
                <p className="text-text-muted" style={{ fontSize: "var(--t-sm)", marginBottom: 8 }}>위해요인·통제 검증 결과를 모아 위험관리 보고서 초안(Word)을 만들어요. P·S·잔여 위험·편익 판단은 빈칸으로 두니 위험관리 팀이 채워 주세요.</p>
                <RmrButton label="위험관리 보고서 만들기 (Word)" />
              </section>
            )}

            {/* P1 초안 — sug-doc-pipeline 형식(초안 docx + state.json + input.json) */}
            {P1_DOCS.some((d) => d.id === doc.id) && (
              <section className="rounded-[var(--r-lg)] border bg-bg" style={{ borderColor: "var(--border)", padding: "16px 20px" }} aria-label="초안 묶음 내보내기">
                <PipelineExportButton ids={[doc.id]} label="초안 묶음 내보내기 (zip — 문서 작성 도구용)" />
              </section>
            )}

            {/* 영문 번역 (AI) — 해외 인증을 고른 경우 (한국만 골랐으면 숨김) */}
            {!(spec.markets?.length && spec.markets.every((m) => m === "KR")) && <TranslatePanel doc={doc} />}

            {/* 일정 패널 */}
            {scheduleEntries.length > 0 && (() => {
              const meta = CERT_META[certTypeKey];
              const today = new Date(); today.setHours(0, 0, 0, 0);
              return (
                <div className="rounded-[var(--r-md)]" style={{ border: `1px solid var(${meta.colorVar})`, background: `var(${meta.tintVar})` }}>
                  <div className="flex items-center gap-2" style={{ padding: "var(--s-3) var(--s-4)", borderBottom: `1px solid var(${meta.colorVar})` }}>
                    <CalendarDays size={15} style={{ color: `var(${meta.colorVar})` }} aria-hidden />
                    <h3 className="font-bold text-text" style={{ fontSize: "var(--t-sm)" }}>{meta.label} 일정</h3>
                    <Link to="/schedule" className="ml-auto font-semibold" style={{ fontSize: "var(--t-xs)", color: `var(${meta.colorVar})` }}>편집 →</Link>
                  </div>
                  <ul className="flex flex-col" style={{ gap: 4, padding: "var(--s-3) var(--s-4)" }}>
                    {scheduleEntries.map(({ milestone, date }) => {
                      const d = parseLocalDate(date);
                      const isPast = d < today;
                      const diffDays = Math.ceil((d.getTime() - today.getTime()) / 86400000);
                      return (
                        <li key={milestone.key} className="flex items-start gap-2">
                          <span className="shrink-0 rounded-full mt-1" style={{ width: 6, height: 6, background: isPast ? "var(--text-subtle)" : `var(${meta.colorVar})` }} aria-hidden />
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-text truncate" style={{ fontSize: "var(--t-xs)" }}>{milestone.label}</div>
                            <div className="text-text-muted" style={{ fontSize: "var(--t-xs)" }}>
                              {date}
                              {!isPast && diffDays === 0 && <span className="ml-1 font-bold" style={{ color: `var(${meta.colorVar})` }}>D-Day</span>}
                              {!isPast && diffDays > 0 && <span className="ml-1 text-text-subtle">D-{diffDays}</span>}
                              {isPast && <span className="ml-1 text-text-subtle">(지남)</span>}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })()}

            {/* 정거장 링크 */}
            <Link
              to={`${journeyPath}/station/${station.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-[var(--r-md)] font-semibold text-text-muted hover:bg-surface transition-colors"
              style={{ fontSize: "var(--t-sm)", padding: "10px", border: "1px solid var(--border)" }}
            >
              <Compass size={15} aria-hidden />
              정거장 설명 보기
              <ArrowUpRight size={13} aria-hidden />
            </Link>
          </aside>
        </div>
      </main>
    </div>
  );
}
