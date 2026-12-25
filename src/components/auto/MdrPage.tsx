import { useMemo } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { PageHeader } from "../PageHeader";
import { AutoSteps } from "./AutoSteps";
import { CountryBanner } from "./quest/CountryBanner";
import { SpecField } from "./SpecField";
import { mdrSections, fieldByPath } from "../../data/spec/fields";
import { getAt } from "../../data/spec/validate";
import { leafById } from "../../data/docTree";
import { getSpec, replaceSpec, setSpecField, useSpec } from "../../hooks/useSpecStore";
import { clearMdrConfirm, confirmMdr, mdrHash, useMdrConfirm } from "../../hooks/useMdrConfirm";
import {
  classifyMdrSw, exampleSamdSpec, MDR_DOC_STATUS_LABEL, MDR_RULES, mdrDocSet, type MdrDocStatus, MDR_RULES_REVIEWED, MDR_SOURCES, mdrConfirmable, mdrRoute, RULE11_TEXT, type MdrStatus,
} from "../../lib/mdr";

const DOC_TONE: Record<MdrDocStatus, { fg: string; bg: string }> = {
  required: { fg: "var(--text-on-color)", bg: "var(--text)" },
  conditional: { fg: "var(--info)", bg: "var(--surface)" },
  check: { fg: "var(--warning)", bg: "var(--warning-bg)" },
  excluded: { fg: "var(--text-muted)", bg: "var(--surface)" },
};
const titleOf = (id: string) => leafById(id)?.title ?? id;
const card = { borderColor: "var(--border)", boxShadow: "var(--shadow-card)", padding: "var(--s-6)" } as const;
const STATUS: Record<MdrStatus, { label: string; fg: string; bg: string }> = {
  recommended: { label: "추천 — 사람이 확정", fg: "var(--success)", bg: "var(--success-bg)" },
  provisional: { label: "잠정 — 빈 칸이 있어요", fg: "var(--warning)", bg: "var(--warning-bg)" },
  "needs-review": { label: "담당자 판단 필요", fg: "var(--danger)", bg: "var(--danger-bg)" },
  ivdr: { label: "IVDR 대상일 수 있어요", fg: "var(--info)", bg: "var(--surface)" },
};

function VerifyBadge() {
  return <span className="inline-flex items-center rounded-full font-bold shrink-0" style={{ fontSize: 11, padding: "1px 8px", color: "var(--warning)", background: "var(--warning-bg)" }}>원문 확인 필요</span>;
}

/** /auto/mdr — EU MDR 소프트웨어(SaMD) 등급 추천 (Annex VIII Rule 11). */
export function MdrPage() {
  const spec = useSpec();
  const r = useMemo(() => classifyMdrSw(spec), [spec]);
  const route = useMemo(() => mdrRoute(r.value), [r.value]);
  const docs = useMemo(() => mdrDocSet(spec, r.value), [spec, r.value]);
  const confirm = useMdrConfirm();
  const hash = mdrHash(spec);
  const stale = !!confirm && (confirm.mdrHash !== hash || confirm.value !== r.value);
  const canConfirm = mdrConfirmable(r);
  const started = Object.values(spec.mdr).some((v) => v !== null);
  const st = STATUS[r.status];
  const fillExample = () => {
    const ex = exampleSamdSpec();
    const cur = getSpec();
    replaceSpec({ ...cur, mdr: ex.mdr, identity: cur.identity.productName ? cur.identity : ex.identity, markets: cur.markets ?? ex.markets });
  };

  return (
    <div className="min-h-screen bg-bg">
      <PageHeader crumb="EU MDR (소프트웨어)" accentColor="var(--accent)" />
      <main className="mx-auto" style={{ maxWidth: "var(--max-w)", padding: "var(--s-8) var(--margin) var(--s-16)" }}>
        <header className="flex flex-col" style={{ gap: "var(--s-3)", marginBottom: "var(--s-6)" }}>
          <AutoSteps current="/auto/mdr" />
          <CountryBanner market="EU" name="유럽" />
          <h1 className="font-extrabold text-text" style={{ fontSize: "var(--t-2xl)", lineHeight: "var(--lh-tight)", marginTop: "var(--s-2)" }}>EU MDR — 소프트웨어 등급</h1>
          <p className="text-text-muted" style={{ fontSize: "var(--t-base)", maxWidth: 720 }}>
            체외진단이 아닌 의료기기 소프트웨어(앱·프로그램)의 EU 등급을 MDR Annex VIII Rule 11로 추천해요. 지금은 소프트웨어만 지원해요. 추천일 뿐이고, 확정은 담당자가 해요.
          </p>
          {!started && (
            <button type="button" onClick={fillExample} className="inline-flex items-center gap-1.5 self-start rounded-[var(--r-md)] font-semibold" style={{ fontSize: "var(--t-sm)", padding: "8px 14px", minHeight: 40, background: "var(--accent)", color: "var(--text-on-color)" }}>
              <Sparkles size={15} aria-hidden /> 소프트웨어 예시로 채우기
            </button>
          )}
        </header>

        <div className="grid items-start grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" style={{ gap: "var(--s-6)" }}>
          {/* 질문 */}
          <div className="flex flex-col min-w-0" style={{ gap: "var(--s-4)" }}>
            {mdrSections.map((sec) => (
              <section key={sec.id} className="rounded-[var(--r-lg)] border bg-bg" style={card} aria-labelledby={`sec-${sec.id}`}>
                <h2 id={`sec-${sec.id}`} className="font-extrabold text-text" style={{ fontSize: "var(--t-lg)" }}>질문</h2>
                <p className="text-text-muted" style={{ fontSize: "var(--t-sm)", margin: "4px 0 var(--s-4)" }}>{sec.desc} 모르면 비워 두세요. 더 엄격한 쪽으로 가정해 보여 드려요.</p>
                <div className="flex flex-col" style={{ gap: "var(--s-4)" }}>
                  {sec.fields.map((f) => <SpecField key={f.path} def={f} value={getAt(spec, f.path)} onChange={(v) => setSpecField(f.path, v)} />)}
                </div>
              </section>
            ))}
          </div>

          {/* 결과 */}
          <div className="flex flex-col min-w-0" style={{ gap: "var(--s-4)" }}>
            <section className="rounded-[var(--r-lg)] border bg-bg" style={card} aria-labelledby="mdr-class-title">
              <div className="flex flex-wrap items-start" style={{ gap: "var(--s-4)" }}>
                <div className="flex flex-col items-center justify-center rounded-[var(--r-lg)] shrink-0" style={{ width: 112, height: 112, background: r.value ? "var(--accent-weak)" : "var(--surface)" }}>
                  <span className="text-text-muted font-bold" style={{ fontSize: "var(--t-xs)" }}>추천 등급</span>
                  <span id="mdr-class-title" data-mdr-class={r.value ?? ""} className="font-extrabold whitespace-nowrap" style={{ fontSize: 28, lineHeight: 1.1, color: r.value ? "var(--accent)" : "var(--text-subtle)" }}>{r.value ? `Class ${r.value}` : "—"}</span>
                  {r.assumed.length > 0 && <span className="font-bold" style={{ fontSize: 11, color: "var(--warning)" }}>(가정)</span>}
                </div>
                <div className="flex-1 flex flex-col" style={{ gap: "var(--s-2)", minWidth: 200 }}>
                  <span className="self-start rounded-full font-bold" style={{ fontSize: "var(--t-xs)", padding: "3px 10px", color: st.fg, background: st.bg }}>{st.label}</span>
                  <ul className="flex flex-col" style={{ gap: 4, paddingLeft: 18, listStyle: "disc" }}>
                    {r.rationale.map((x) => <li key={x} className="text-text" style={{ fontSize: "var(--t-sm)", lineHeight: "var(--lh-base)" }}>{x}</li>)}
                  </ul>
                  {r.openQuestions.length > 0 && (
                    <p className="text-text-muted" style={{ fontSize: "var(--t-xs)" }}>아직 답하지 않은 질문: {r.openQuestions.map((p) => fieldByPath(p)?.label ?? p).join(" · ")}</p>
                  )}
                  {r.verifyNotes.map((v) => <p key={v} className="flex items-center gap-1.5 text-text-muted" style={{ fontSize: "var(--t-xs)" }}><VerifyBadge /> {v}</p>)}
                </div>
              </div>

              {/* 확정 */}
              {r.value && (
                <div className="rounded-[var(--r-md)] flex flex-wrap items-center" style={{ gap: "var(--s-3)", padding: "var(--s-3) var(--s-4)", background: "var(--surface)", border: "1px solid var(--border)", marginTop: "var(--s-4)" }}>
                  {confirm && !stale ? (
                    <>
                      <CheckCircle2 size={18} aria-hidden style={{ color: "var(--success)" }} />
                      <span className="font-bold text-text" style={{ fontSize: "var(--t-sm)" }}>Class {confirm.value} 확정됨</span>
                      <button type="button" onClick={clearMdrConfirm} className="ml-auto font-semibold text-text-muted underline" style={{ minHeight: 40, fontSize: "var(--t-xs)" }}>확정 취소</button>
                    </>
                  ) : (
                    <>
                      <span className="text-text-muted" style={{ fontSize: "var(--t-sm)" }}>
                        {stale ? "확정한 뒤에 답이 바뀌었어요. 다시 확인해 주세요." : canConfirm ? "추천 등급이 맞는지 확인하고 확정해 주세요." : "가정한 칸이나 담당자 판단이 남아 있어서 아직 확정할 수 없어요."}
                      </span>
                      <button type="button" disabled={!canConfirm} onClick={() => r.value && confirmMdr(r.value, hash)} className="ml-auto rounded-[var(--r-md)] font-bold disabled:opacity-40" style={{ minHeight: 40, padding: "6px 14px", fontSize: "var(--t-sm)", background: "var(--accent)", color: "var(--text-on-color)" }}>
                        Class {r.value}로 확정
                      </button>
                    </>
                  )}
                </div>
              )}
            </section>

            <section className="rounded-[var(--r-lg)] border bg-bg" style={card} aria-labelledby="mdr-route-title">
              <h2 id="mdr-route-title" className="font-extrabold text-text" style={{ fontSize: "var(--t-lg)" }}>적합성 평가 경로</h2>
              <ol className="flex flex-col" style={{ gap: 6, paddingLeft: 18, listStyle: "decimal", marginTop: "var(--s-2)" }}>
                {route.map((x) => (
                  <li key={x.text} className="text-text" style={{ fontSize: "var(--t-sm)", lineHeight: "var(--lh-base)" }}>
                    {x.text} {x.verify && <VerifyBadge />}
                  </li>
                ))}
              </ol>
              <p className="text-text-subtle" style={{ fontSize: "var(--t-xs)", marginTop: "var(--s-2)" }}>등급별 절차: {MDR_SOURCES.art52Classes.ref} — 2차 자료 기준이에요.</p>
            </section>

            <section className="rounded-[var(--r-lg)] border bg-bg" style={card} aria-labelledby="mdr-docs-title">
              <h2 id="mdr-docs-title" className="font-extrabold text-text" style={{ fontSize: "var(--t-lg)" }}>필요한 문서 — IVDR과 다른 점</h2>
              <p className="text-text-muted" style={{ fontSize: "var(--t-xs)", marginTop: 2 }}>IVDR용으로 만든 문서 중 다시 쓸 수 있는 것을 함께 보여 드려요. {r.value ? `Class ${r.value}${r.assumed.length ? "(가정)" : ""} 기준이에요.` : ""}</p>
              <ul style={{ marginTop: "var(--s-2)" }}>
                {docs.map((d) => (
                  <li key={d.id} data-mdrdoc={d.id} data-status={d.status} className="grid items-start" style={{ gridTemplateColumns: "minmax(0,1fr) auto", gap: "4px var(--s-3)", padding: "10px 0", borderBottom: "1px dashed var(--border)" }}>
                    <span className="font-semibold text-text min-w-0" style={{ fontSize: "var(--t-sm)" }}>{d.title} {d.verify && <VerifyBadge />}</span>
                    <span className="rounded-full font-bold whitespace-nowrap" style={{ fontSize: "var(--t-xs)", padding: "2px 9px", color: DOC_TONE[d.status].fg, background: DOC_TONE[d.status].bg }}>{MDR_DOC_STATUS_LABEL[d.status]}</span>
                    <p className="text-text-muted" style={{ fontSize: "var(--t-xs)", lineHeight: "var(--lh-base)", gridColumn: "1 / -1" }}>
                      {d.reason} {d.diff}
                      {d.reuse.length > 0 && <> · 다시 쓸 문서: {d.reuse.map((id, i) => <span key={id}>{i > 0 && ", "}<Link to={`/doc/${id}`} className="underline decoration-dotted">{titleOf(id)}</Link></span>)}</>}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-[var(--r-lg)] border bg-bg" style={card} aria-labelledby="mdr-rule11-title">
              <h2 id="mdr-rule11-title" className="font-extrabold text-text" style={{ fontSize: "var(--t-lg)" }}>Rule 11 원문</h2>
              <p className="text-text-subtle" style={{ fontSize: "var(--t-xs)", margin: "2px 0 var(--s-2)" }}>{MDR_SOURCES.rule11.ref} · EUR-Lex 원문 대조 {MDR_SOURCES.rule11.checked}</p>
              <div className="flex flex-col" style={{ gap: 6 }}>
                {RULE11_TEXT.map((t) => <p key={t} lang="en" className="text-text-muted" style={{ fontSize: "var(--t-xs)", lineHeight: "var(--lh-base)" }}>{t}</p>)}
              </div>
              <p className="text-text-muted" style={{ fontSize: "var(--t-xs)", marginTop: "var(--s-3)" }}>
                지금 판정하는 규칙: Rule {MDR_RULES.filter((x) => x.implemented).map((x) => x.no).join(", ")} / 22 — 나머지(비침습·침습·능동 기기 등)는 다음 단계에서 지원해요.
              </p>
              <p className="flex items-center gap-1.5 text-text-subtle" style={{ fontSize: "var(--t-xs)", marginTop: "var(--s-3)", paddingTop: "var(--s-3)", borderTop: "1px solid var(--border)" }}>
                <ShieldCheck size={14} aria-hidden />
                {MDR_RULES_REVIEWED.by ? `MDR 규칙 검토: ${MDR_RULES_REVIEWED.by} · ${MDR_RULES_REVIEWED.date}` : "담당자가 검토하기 전이라 참고용이에요."}
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
