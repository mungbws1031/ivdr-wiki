import { Link } from "react-router-dom";
import { Compass, CheckCircle, Layers, Clock, Activity, Globe, CheckSquare, CalendarDays, PenLine, MapPinned, FileEdit, Download, HelpCircle, ArrowRight, Library, Sparkles } from "lucide-react";
import { useProgress } from "../data/progress";
import { allLeaves } from "../data/docTree";
import { sharedDocIds } from "../data/schemes";
import { allISO13485DocIds } from "../data/iso13485/docTree";
import { concepts } from "../data/concepts";
import { getSpec } from "../hooks/useSpecStore";
import { completion } from "../data/spec/validate";
import { StorageNote } from "./StorageNote";
import { COUNTRY_ART } from "./auto/quest/countryArt";

export function CertHub() {
  const ivdrProgress = useProgress("ivdr");
  const isoProgress = useProgress("iso13485");

  const ivdrDocIds = allLeaves().map((l) => l.id);
  const isoSharedIds = sharedDocIds();
  const isoSpecificIds = allISO13485DocIds();
  const isoDocIds = [...isoSharedIds, ...isoSpecificIds];

  const ivdrCount = ivdrProgress.countByStatus(ivdrDocIds);
  const isoCount = isoProgress.countByStatus(isoDocIds);
  // 자동작성에 이미 입력한 스펙이 있으면 "이어서" 링크를 보여 준다
  const specFilled = completion(getSpec()).filled;

  return (
    <div className="min-h-screen bg-bg">
      <main
        className="mx-auto"
        style={{ maxWidth: "var(--max-w)", padding: "var(--s-12) var(--margin) var(--s-16)" }}
      >
        {/* Hero */}
        <header style={{ marginBottom: "var(--s-8)", textAlign: "center" }}>
          <span
            className="inline-flex items-center gap-2 rounded-full font-semibold"
            style={{ background: "var(--accent-weak)", color: "var(--accent)", fontSize: "var(--t-sm)", padding: "4px 12px" }}
          >
            <Layers size={16} strokeWidth={2.5} aria-hidden />
            의료기기 인증 문서 작성 플랫폼
          </span>
          <h1
            className="font-extrabold text-text"
            style={{ fontSize: "var(--t-3xl)", lineHeight: "var(--lh-tight)", marginTop: "var(--s-4)" }}
          >
            의료기기 인증 문서, 어디서 시작할까요?
          </h1>
          <p
            className="text-text-muted"
            style={{ fontSize: "var(--t-lg)", marginTop: "var(--s-4)", maxWidth: 680, margin: "var(--s-4) auto 0" }}
          >
            새 제품이면 한 줄 설명으로 시작하고, 이미 진행 중이면 인증별 여정에서 이어 써 주세요.
          </p>
        </header>

        {/* 퀘스트 지도 입구 */}
        <Link to="/auto/quest" className="block overflow-hidden rounded-[var(--r-lg)]" style={{ marginBottom: "var(--s-4)", background: "#ffc928", color: "#4b3b63" }}>
          <span className="grid grid-cols-3" aria-hidden>
            {(["KR", "EU", "US"] as const).map((m) => <img key={m} src={COUNTRY_ART[m]} alt="" width={1120} height={480} className="block w-full" style={{ height: "clamp(96px, 17vw, 190px)", objectFit: "cover", objectPosition: "50% 45%" }} />)}
          </span>
          <span className="flex flex-wrap items-center justify-between" style={{ gap: "var(--s-3)", padding: "var(--s-4) var(--s-6)" }}>
            <span className="flex flex-col" style={{ gap: 2 }}>
              <span className="font-extrabold" style={{ fontSize: "var(--t-xl)", lineHeight: "var(--lh-tight)" }}>인증 퀘스트로 시작하기</span>
              <span className="font-semibold" style={{ fontSize: "var(--t-sm)" }}>처음부터 제출 준비까지, 용사와 함께 나라별 관문을 하나씩 지나가요.</span>
            </span>
            <span className="inline-flex items-center font-bold rounded-[var(--r-md)]" style={{ minHeight: 44, padding: "0 20px", background: "#4b3b63", color: "#fff", fontSize: "var(--t-sm)" }}>모험 떠나기</span>
          </span>
        </Link>

        {/* 두 갈래 입구 — 새 제품(자동작성) / 인증별 여정 */}
        <div className="grid grid-cols-1 md:grid-cols-2" style={{ gap: "var(--s-4)", marginBottom: "40px" }}>
          <div className="rounded-[var(--r-lg)] border flex flex-col" style={{ borderColor: "var(--accent)", background: "var(--accent-weak)", padding: "var(--s-6)", gap: "var(--s-3)" }}>
            <Link to="/auto/start" className="flex items-start" style={{ gap: "var(--s-4)" }}>
              <span className="inline-flex items-center justify-center rounded-full shrink-0" style={{ width: 48, height: 48, background: "var(--bg)" }}>
                <Sparkles size={22} style={{ color: "var(--accent)" }} aria-hidden />
              </span>
              <span className="flex flex-col" style={{ gap: 4 }}>
                <span className="font-extrabold text-text" style={{ fontSize: "var(--t-xl)" }}>새 제품 — 한 줄 설명으로 시작</span>
                <span className="text-text-muted" style={{ fontSize: "var(--t-sm)" }}>필요한 인증·기간·일정과 문서 초안까지 자동으로 만들어요.</span>
                <span className="inline-flex items-center gap-1 font-bold" style={{ color: "var(--accent)", fontSize: "var(--t-sm)", marginTop: 4 }}>시작하기 <ArrowRight size={15} aria-hidden /></span>
              </span>
            </Link>
            {specFilled > 0 && (
              <Link to="/auto/overview" className="self-start font-semibold underline decoration-dotted text-text" style={{ fontSize: "var(--t-sm)", marginLeft: 64 }}>
                이어서: 결과 한눈에 (제품 정보 {specFilled}칸 채움) →
              </Link>
            )}
          </div>
          <a href="#certs" onClick={(e) => { e.preventDefault(); document.getElementById("certs")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
            className="rounded-[var(--r-lg)] border flex items-start" style={{ borderColor: "var(--border-strong)", background: "var(--bg)", padding: "var(--s-6)", gap: "var(--s-4)" }}>
            <span className="inline-flex items-center justify-center rounded-full shrink-0" style={{ width: 48, height: 48, background: "var(--surface)" }}>
              <MapPinned size={22} className="text-text" aria-hidden />
            </span>
            <span className="flex flex-col" style={{ gap: 4 }}>
              <span className="font-extrabold text-text" style={{ fontSize: "var(--t-xl)" }}>인증별 여정에서 문서 쓰기</span>
              <span className="text-text-muted" style={{ fontSize: "var(--t-sm)" }}>IVDR·ISO 13485·MDSAP 정거장별로 문서를 골라 이어 써요.</span>
              <span className="inline-flex items-center gap-1 font-bold text-text" style={{ fontSize: "var(--t-sm)", marginTop: 4 }}>인증 고르기 <ArrowRight size={15} aria-hidden /></span>
            </span>
          </a>
        </div>
        <div style={{ marginBottom: "var(--s-6)" }}><StorageNote /></div>

        {/* 처음이신가요? — 3단계 오리엔테이션 (규제가 처음이어도 30초면 감 잡을 수 있게) */}
        <section
          className="rounded-[var(--r-lg)] border"
          style={{ borderColor: "var(--border)", background: "var(--surface)", padding: "var(--s-6) var(--s-8)", marginBottom: "var(--s-6)" }}
        >
          <div className="font-bold text-text-muted" style={{ fontSize: "var(--t-xs)", letterSpacing: "var(--ls-label)", marginBottom: "var(--s-4)", textTransform: "uppercase" }}>
            처음이신가요? 이렇게 쓰면 돼요
          </div>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "var(--s-5)" }}>
            {([
              { Icon: MapPinned, step: "1", title: "인증 선택 & 여정 확인", desc: "아래에서 내 상황에 맞는 인증을 고르면, 인증을 받기까지의 전체 과정(여정)과 지금 할 일이 지도로 보여요." },
              { Icon: FileEdit, step: "2", title: "단계(정거장)별 문서 작성", desc: "단계마다 필요한 문서를 열어 안내를 보며 예시 틀을 채워요. 자동으로 저장돼요." },
              { Icon: Download, step: "3", title: "완성본 내보내기", desc: "글자로 복사(MD)하거나 워드(.docx)로 받아 제출·공유해요." },
            ] as const).map(({ Icon, step, title, desc }) => (
              <div key={step} className="flex gap-3">
                <span
                  className="inline-flex items-center justify-center rounded-full shrink-0 font-bold"
                  style={{ width: 28, height: 28, background: "var(--accent-weak)", color: "var(--accent)", fontSize: "var(--t-sm)" }}
                  aria-hidden
                >
                  {step}
                </span>
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-text" style={{ fontSize: "var(--t-sm)", marginBottom: 3 }}>
                    <Icon size={14} style={{ color: "var(--text-muted)" }} aria-hidden />
                    {title}
                  </div>
                  <p className="text-text-muted" style={{ fontSize: "var(--t-xs)", lineHeight: "var(--lh-base)" }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 어느 인증인지 모르겠다면 — 상황별 추천 (규제 초심자를 위한 진입 가이드) */}
        <section
          className="rounded-[var(--r-lg)] border"
          style={{ borderColor: "var(--info)", background: "var(--info-bg)", padding: "var(--s-6) var(--s-8)", marginBottom: "var(--s-6)" }}
        >
          <div className="flex items-center gap-2" style={{ marginBottom: "var(--s-4)" }}>
            <HelpCircle size={17} style={{ color: "var(--info)" }} aria-hidden />
            <span className="font-bold text-text" style={{ fontSize: "var(--t-base)" }}>어느 인증이 필요한지 모르겠다면?</span>
          </div>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "var(--s-4)" }}>
            {([
              {
                situation: "EU에 처음 출시하는 신제품이다",
                answer: "IVDR",
                detail: "CE 마킹을 받으려면 IVDR이 꼭 필요해요. 품질 시스템(QMS) 바탕이 되는 ISO 13485도 함께 준비해 주세요.",
                to: "/ivdr",
                color: "var(--accent)",
              },
              {
                situation: "이미 IVDD 인증이 있고, IVDR 전환 기한이 다가온다",
                answer: "IVDD → IVDR",
                detail: "먼저 IVDD 여정에서 내 등급(클래스)의 전환 기한을 확인한 뒤 IVDR로 넘어가세요.",
                to: "/ivdd",
                color: "var(--p2)",
              },
              {
                situation: "EU 외에 미국·캐나다·호주 등에도 동시 진출하고 싶다",
                answer: "MDSAP",
                detail: "ISO 13485 품질 시스템(QMS)을 바탕으로 5개국 규제를 한 번의 심사로 함께 맞출 수 있어요.",
                to: "/mdsap",
                color: "var(--p4)",
              },
            ] as const).map((r) => (
              <Link
                key={r.answer}
                to={r.to}
                className="flex flex-col rounded-[var(--r-md)] hover:shadow-sm transition-shadow"
                style={{ background: "var(--bg)", border: "1px solid var(--border)", padding: "var(--s-4)" }}
              >
                <p className="text-text-muted" style={{ fontSize: "var(--t-xs)", lineHeight: "var(--lh-base)", marginBottom: "var(--s-2)" }}>
                  "{r.situation}"
                </p>
                <div className="flex items-center gap-1.5 font-extrabold" style={{ color: r.color, fontSize: "var(--t-base)", marginBottom: 4 }}>
                  {r.answer}
                  <ArrowRight size={15} aria-hidden />
                </div>
                <p className="text-text-muted" style={{ fontSize: "var(--t-xs)", lineHeight: "var(--lh-base)" }}>{r.detail}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* 인증 카드 */}
        <div
          id="certs"
          className="grid grid-cols-1 md:grid-cols-2"
          style={{ gap: "var(--s-6)", marginBottom: "var(--s-12)" }}
        >
          <Link
            to="/ivdr"
            className="rounded-[var(--r-lg)] border block hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            style={{ borderColor: "var(--accent)", background: "var(--surface)", padding: "var(--s-8)", transition: "box-shadow 0.15s" }}
          >
            <div className="flex items-center gap-3" style={{ marginBottom: "var(--s-4)" }}>
              <span
                className="inline-flex items-center justify-center rounded-full shrink-0"
                style={{ width: 48, height: 48, background: "var(--accent-weak)" }}
              >
                <Compass size={24} style={{ color: "var(--accent)" }} aria-hidden />
              </span>
              <div>
                <div className="font-extrabold text-text" style={{ fontSize: "var(--t-xl)" }}>IVDR</div>
                <div className="text-text-muted" style={{ fontSize: "var(--t-sm)" }}>EU 체외진단기기 규정</div>
              </div>
            </div>
            <p className="text-text-muted" style={{ fontSize: "var(--t-base)", lineHeight: "var(--lh-base)", marginBottom: "var(--s-6)" }}>
              5 페이즈 · 11 정거장 · {ivdrDocIds.length}개 문서<br />
              Regulation (EU) 2017/746 — CE 마킹 취득
            </p>
            <div className="text-text-subtle" style={{ fontSize: "var(--t-xs)", marginBottom: "var(--s-2)" }}>
              완료 {ivdrCount.done} / {ivdrCount.total}개
              {ivdrCount.inProgress > 0 && ` · 작성 중 ${ivdrCount.inProgress}개`}
            </div>
            <span className="font-bold" style={{ color: "var(--accent)", fontSize: "var(--t-sm)" }}>
              여정 시작 →
            </span>
          </Link>

          <Link
            to="/iso13485"
            className="rounded-[var(--r-lg)] border block hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p3)]"
            style={{ borderColor: "var(--p3)", background: "var(--surface)", padding: "var(--s-8)", transition: "box-shadow 0.15s" }}
          >
            <div className="flex items-center gap-3" style={{ marginBottom: "var(--s-4)" }}>
              <span
                className="inline-flex items-center justify-center rounded-full shrink-0"
                style={{ width: 48, height: 48, background: "var(--p3-tint)" }}
              >
                <CheckCircle size={24} style={{ color: "var(--p3)" }} aria-hidden />
              </span>
              <div>
                <div className="font-extrabold text-text" style={{ fontSize: "var(--t-xl)" }}>ISO 13485</div>
                <div className="text-text-muted" style={{ fontSize: "var(--t-sm)" }}>의료기기 품질경영시스템</div>
              </div>
            </div>
            <p className="text-text-muted" style={{ fontSize: "var(--t-base)", lineHeight: "var(--lh-base)", marginBottom: "var(--s-6)" }}>
              4 페이즈 · 10 정거장 · 전용 + 공통 문서<br />
              ISO 13485:2016 — QMS 인증 취득
            </p>
            <div className="text-text-subtle" style={{ fontSize: "var(--t-xs)", marginBottom: "var(--s-2)" }}>
              완료 {isoCount.done} / {isoCount.total}개
              {isoCount.inProgress > 0 && ` · 작성 중 ${isoCount.inProgress}개`}
            </div>
            <span className="font-bold" style={{ color: "var(--p3)", fontSize: "var(--t-sm)" }}>
              여정 시작 →
            </span>
          </Link>

          <Link
            to="/ivdd"
            className="rounded-[var(--r-lg)] border block hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p2)]"
            style={{ borderColor: "var(--p2)", background: "var(--surface)", padding: "var(--s-8)", transition: "box-shadow 0.15s" }}
          >
            <div className="flex items-center gap-3" style={{ marginBottom: "var(--s-4)" }}>
              <span className="inline-flex items-center justify-center rounded-full shrink-0" style={{ width: 48, height: 48, background: "var(--p2-tint)" }}>
                <Activity size={24} style={{ color: "var(--p2)" }} aria-hidden />
              </span>
              <div>
                <div className="font-extrabold text-text" style={{ fontSize: "var(--t-xl)" }}>IVDD</div>
                <div className="text-text-muted" style={{ fontSize: "var(--t-sm)" }}>98/79/EC 체외진단기기 지침</div>
              </div>
            </div>
            <p className="text-text-muted" style={{ fontSize: "var(--t-base)", lineHeight: "var(--lh-base)", marginBottom: "var(--s-6)" }}>
              4 페이즈 · 7 정거장 · IVDR 전환 기한 대응<br />
              NB 신청 기한 Class D 2025 · C 2026 · B 2027
            </p>
            <span className="font-bold" style={{ color: "var(--p2)", fontSize: "var(--t-sm)" }}>
              여정 시작 →
            </span>
          </Link>

          <Link
            to="/mdsap"
            className="rounded-[var(--r-lg)] border block hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p4)]"
            style={{ borderColor: "var(--p4)", background: "var(--surface)", padding: "var(--s-8)", transition: "box-shadow 0.15s" }}
          >
            <div className="flex items-center gap-3" style={{ marginBottom: "var(--s-4)" }}>
              <span className="inline-flex items-center justify-center rounded-full shrink-0" style={{ width: 48, height: 48, background: "var(--p4-tint)" }}>
                <Globe size={24} style={{ color: "var(--p4)" }} aria-hidden />
              </span>
              <div>
                <div className="font-extrabold text-text" style={{ fontSize: "var(--t-xl)" }}>MDSAP</div>
                <div className="text-text-muted" style={{ fontSize: "var(--t-sm)" }}>의료기기 단일 심사 프로그램</div>
              </div>
            </div>
            <p className="text-text-muted" style={{ fontSize: "var(--t-base)", lineHeight: "var(--lh-base)", marginBottom: "var(--s-6)" }}>
              4 페이즈 · 7 정거장 · 5개국 동시 인정<br />
              🇺🇸🇨🇦🇧🇷🇦🇺🇯🇵 FDA · Health Canada · ANVISA · TGA · PMDA
            </p>
            <span className="font-bold" style={{ color: "var(--p4)", fontSize: "var(--t-sm)" }}>
              여정 시작 →
            </span>
          </Link>
        </div>

        {/* 프로젝트 일정 플래너 */}
        <Link
          to="/schedule"
          className="block rounded-[var(--r-lg)] border hover:shadow-md"
          style={{
            borderColor: "var(--border)",
            background: "var(--surface)",
            padding: "var(--s-5) var(--s-8)",
            marginBottom: "var(--s-6)",
            transition: "box-shadow 0.15s",
            display: "grid",
            gridTemplateColumns: "auto 1fr auto",
            gap: "var(--s-5)",
            alignItems: "center",
          }}
        >
          <span className="inline-flex items-center justify-center rounded-full shrink-0" style={{ width: 44, height: 44, background: "var(--accent-weak)" }}>
            <CalendarDays size={20} style={{ color: "var(--accent)" }} aria-hidden />
          </span>
          <div>
            <div className="font-bold text-text" style={{ fontSize: "var(--t-base)" }}>
              프로젝트 일정 플래너
            </div>
            <div className="text-text-muted" style={{ fontSize: "var(--t-sm)", marginTop: 2 }}>
              인증별 마일스톤 날짜 설정 · 타임라인 시각화 · IVDR · ISO 13485 · IVDD · MDSAP
            </div>
          </div>
          <span className="font-bold shrink-0" style={{ color: "var(--accent)", fontSize: "var(--t-sm)" }}>
            설정 →
          </span>
        </Link>

        {/* 사전 준비 체크리스트 */}
        <Link
          to="/prep-notes"
          className="block rounded-[var(--r-lg)] border hover:shadow-md"
          style={{
            borderColor: "var(--border)",
            background: "var(--surface)",
            padding: "var(--s-5) var(--s-8)",
            marginBottom: "var(--s-6)",
            transition: "box-shadow 0.15s",
            display: "grid",
            gridTemplateColumns: "auto 1fr auto",
            gap: "var(--s-5)",
            alignItems: "center",
          }}
        >
          <span className="inline-flex items-center justify-center rounded-full shrink-0" style={{ width: 44, height: 44, background: "var(--success-bg)" }}>
            <CheckSquare size={20} style={{ color: "var(--success)" }} aria-hidden />
          </span>
          <div>
            <div className="font-bold text-text" style={{ fontSize: "var(--t-base)" }}>
              업무 시작 전 사전 준비 체크리스트
            </div>
            <div className="text-text-muted" style={{ fontSize: "var(--t-sm)", marginTop: 2 }}>
              인증별 문서 작성 전 미리 준비해 둘 자료·메모 목록 · IVDR · ISO 13485 · IVDD · MDSAP
            </div>
          </div>
          <span className="font-bold shrink-0" style={{ color: "var(--success)", fontSize: "var(--t-sm)" }}>
            보기 →
          </span>
        </Link>

        {/* 규제 역사 진입점 */}
        <Link
          to="/history"
          className="block rounded-[var(--r-lg)] border hover:shadow-md"
          style={{
            borderColor: "var(--border)",
            background: "var(--surface)",
            padding: "var(--s-5) var(--s-8)",
            marginBottom: "var(--s-6)",
            transition: "box-shadow 0.15s",
            display: "grid",
            gridTemplateColumns: "auto 1fr auto",
            gap: "var(--s-5)",
            alignItems: "center",
          }}
        >
          <span
            className="inline-flex items-center justify-center rounded-full shrink-0"
            style={{ width: 44, height: 44, background: "var(--info-bg)" }}
          >
            <Clock size={20} style={{ color: "var(--info)" }} aria-hidden />
          </span>
          <div>
            <div className="font-bold text-text" style={{ fontSize: "var(--t-base)" }}>
              🇰🇷 규제 역사 60년 — 한국 × 해외 동시 비교 인포그래픽
            </div>
            <div className="text-text-muted" style={{ fontSize: "var(--t-sm)", marginTop: 2 }}>
              약사법(1953)부터 EU IVDR 이중 의무(2025)까지 · 4개 시대 · 21개 사건
            </div>
          </div>
          <span className="font-bold shrink-0" style={{ color: "var(--info)", fontSize: "var(--t-sm)" }}>
            보기 →
          </span>
        </Link>

        {/* 개념 위키 진입점 */}
        <Link
          to="/wiki"
          className="block rounded-[var(--r-lg)] border hover:shadow-md"
          style={{
            borderColor: "var(--border)",
            background: "var(--surface)",
            padding: "var(--s-5) var(--s-8)",
            marginBottom: "var(--s-6)",
            transition: "box-shadow 0.15s",
            display: "grid",
            gridTemplateColumns: "auto 1fr auto",
            gap: "var(--s-5)",
            alignItems: "center",
          }}
        >
          <span
            className="inline-flex items-center justify-center rounded-full shrink-0"
            style={{ width: 44, height: 44, background: "var(--info-bg)" }}
          >
            <Library size={20} style={{ color: "var(--info)" }} aria-hidden />
          </span>
          <div>
            <div className="font-bold text-text" style={{ fontSize: "var(--t-base)" }}>
              개념 위키 — 용어·부속서·표준 한눈에
            </div>
            <div className="text-text-muted" style={{ fontSize: "var(--t-sm)", marginTop: 2 }}>
              GSPR·UDI·NB 같은 낯선 용어를 검색·카테고리별로 정리 · 총 {concepts.length}개 개념
            </div>
          </div>
          <span className="font-bold shrink-0" style={{ color: "var(--info)", fontSize: "var(--t-sm)" }}>
            보기 →
          </span>
        </Link>

        {/* 공통 문서 강조 */}
        <section
          className="rounded-[var(--r-lg)] border text-center"
          style={{ borderColor: "var(--border)", background: "var(--surface)", padding: "var(--s-8)" }}
        >
          <div className="font-extrabold text-text" style={{ fontSize: "var(--t-2xl)", marginBottom: "var(--s-2)" }}>
            공통 문서 <span style={{ color: "var(--accent)" }}>{isoSharedIds.length}개</span>
          </div>
          <p className="text-text-muted" style={{ fontSize: "var(--t-base)", marginBottom: "var(--s-4)" }}>
            QMS · 설계관리 · 위험관리 · 기술/성능 증거 — 한 번 작성, 양쪽 인증에 반영
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/write"
              className="inline-flex items-center gap-2 rounded-[var(--r-md)] font-bold text-text-on-color"
              style={{ background: "var(--accent)", fontSize: "var(--t-sm)", padding: "10px 20px" }}
            >
              <PenLine size={15} aria-hidden />
              이제 문서를 써볼까?
            </Link>
            <Link
              to="/documents"
              className="inline-flex items-center gap-2 rounded-[var(--r-md)] border font-semibold text-text hover:bg-bg"
              style={{ borderColor: "var(--border-strong)", fontSize: "var(--t-sm)", padding: "10px 16px" }}
            >
              문서 전체 보기
            </Link>
          </div>
        </section>

        {/* Attribution */}
        <footer
          className="text-center"
          style={{
            borderTop: "1px solid var(--border)",
            marginTop: "var(--s-12)",
            paddingTop: "var(--s-8)",
          }}
        >
          <p className="text-text-subtle" style={{ fontSize: "var(--t-xs)", lineHeight: "var(--lh-base)" }}>
            작성/기획/아이디어: 연구개발본부 Self-Test 시스템팀 노미희<br />
            목적: IVDR 인증 여정별 산출물, 작성 가이드, 체크리스트, 선행문서를 한눈에 파악하기 위한 문서 시스템<br />
            기대효과: 신규 작성자 온보딩, 문서 누락 방지, 담당/기한 관리, 규제 요구사항-증거 연결
          </p>
        </footer>
      </main>
    </div>
  );
}

