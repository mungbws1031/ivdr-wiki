import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Home, ScrollText, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { getSpec, setSpecField } from "../../../hooks/useSpecStore";
import { currentQuest, MARKET_NAME, MARKETS, newlyDone, objectiveDone, questProgress, type Market, type Quest, type QuestId, type QuestState } from "../../../lib/quest";
import { COUNTRY_ART } from "./countryArt";
import "./quest.css";
import { useQuests } from "./useQuests";
import type { World } from "./world";

const SEEN_KEY = "ivdr-quest-seen";
function readSeen(): string[] | null {
  try {
    const x = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "null");
    return Array.isArray(x) ? x : null;
  } catch {
    return null;
  }
}

const REGIONS: { name: string; ids: QuestId[] }[] = [
  { name: "시작 마을", ids: ["guild", "worldmap", "market", "smith"] },
  { name: "바다 건너 나라들", ids: [...MARKETS] },
  { name: "시험의 땅", ids: ["harbor", "lab", "trace"] },
  { name: "문서 왕국", ids: ["board", "library", "gate"] },
];
const STATE_KO: Record<QuestState, string> = { done: "완료", open: "진행 중", wait: "앞 단계 먼저", soon: "준비 중", closed: "안 고름" };
const GLYPH: Record<QuestState, string> = { done: "✓", open: "!", wait: "…", soon: "…", closed: "" };
const isMarket = (id: string): id is Market => (MARKETS as string[]).includes(id);

const toggleMarket = (m: Market) => {
  const cur = getSpec().markets ?? [];
  const next = cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m];
  setSpecField("markets", next.length ? next : null);
};

/** /auto/quest — 제품 한 줄부터 제출 준비까지를 용사가 걷는 퀘스트 지도로. */
export function QuestPage() {
  const quests = useQuests();
  const [params] = useSearchParams();
  const now = currentQuest(quests), prog = questProgress(quests);
  const [sel, setSel] = useState<QuestId>(() => { const at = params.get("at"); return quests.find((q) => q.id === at)?.id ?? now.id; });
  const [log, setLog] = useState(false);
  const [no3d, setNo3d] = useState(false);
  const [win, setWin] = useState<Quest[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null), world = useRef<World | null>(null), tags = useRef<Record<string, HTMLButtonElement | null>>({});
  const sheet = useRef<HTMLElement>(null), listBtn = useRef<HTMLButtonElement>(null), closeBtn = useRef<HTMLButtonElement>(null);
  const quest = quests.find((q) => q.id === sel)!;
  const idx = quests.indexOf(quest);
  const states = useMemo(() => Object.fromEntries(quests.map((q) => [q.id, q.state])) as Record<QuestId, QuestState>, [quests]);
  const latest = useRef({ states, now: now.id, sel });
  latest.current = { states, now: now.id, sel };

  const pick = useCallback((id: QuestId) => { setSel(id); setLog(false); world.current?.go(id); }, []);
  const inset = useCallback(() => {
    const wide = window.matchMedia("(min-width: 960px)").matches;
    world.current?.setInset(wide ? 316 : 0, (sheet.current?.offsetHeight ?? 0) * (wide ? 0.7 : 1));
  }, []);

  useEffect(() => {
    let dead = false, w: World | null = null;
    // 3D는 이 화면에서만, 따로 내려받는다. 안 되면 목록으로 쓴다.
    import("./world").then(({ createWorld }) => {
      if (dead || !canvas.current) return;
      w = createWorld(canvas.current, {
        calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        onPick: pick,
        onLabels: (p) => {
          for (const [id, el] of Object.entries(tags.current)) {
            if (!el) continue;
            const at = p[id];
            el.hidden = !at;
            if (at) el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -100%)`;
          }
        },
      });
      world.current = w;
      w.setStates(latest.current.states, latest.current.now);
      w.go(latest.current.sel, true);
      inset();
    }).catch(() => { if (!dead) setNo3d(true); });
    return () => { dead = true; w?.destroy(); world.current = null; };
  }, [pick, inset]);

  useEffect(() => { world.current?.setStates(states, now.id); }, [states, now.id]);
  useLayoutEffect(() => {
    if (!sheet.current) return;
    const ro = new ResizeObserver(inset);
    ro.observe(sheet.current);
    return () => ro.disconnect();
  }, [inset]);

  // 새로 끝낸 퀘스트 축하 — 다른 화면에서 끝내고 돌아왔을 때도
  useEffect(() => {
    const fresh = newlyDone(quests, readSeen());
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(quests.filter((q) => q.state === "done").map((q) => q.id))); } catch { /* 기억만 못 함 */ }
    if (fresh.length) { setWin(fresh); world.current?.cheer(); }
  }, [quests]);
  useEffect(() => {
    if (!win.length) return;
    const t = setTimeout(() => setWin([]), 3600);
    return () => clearTimeout(t);
  }, [win]);

  const openLog = () => { setLog(true); requestAnimationFrame(() => closeBtn.current?.focus()); };
  const closeLog = () => { setLog(false); requestAnimationFrame(() => listBtn.current?.focus()); };
  const wide = useWide();
  const closed = quest.state === "closed" && isMarket(quest.id);

  return (
    <main className="qw" onKeyDown={(e) => { if (e.key === "Escape" && log) closeLog(); }}>
      {!no3d && <canvas ref={canvas} aria-hidden />}
      {!no3d && quests.map((q) => (
        <button key={q.id} type="button" hidden tabIndex={-1} aria-hidden ref={(el) => { tags.current[q.id] = el; }} data-state={q.state} aria-current={q.id === sel} className="qw-tag jua" onClick={() => pick(q.id)}>{q.place}</button>
      ))}

      <div className="qw-top">
        <Link to="/" className="qw-pill" aria-label="인증 홈으로"><Home size={21} aria-hidden /></Link>
        <div className="qw-hud">
          <div><h1 className="jua">인증 퀘스트</h1><span>레벨 {prog.done + 1} ({prog.done}/{prog.total})</span></div>
          <div className="qw-bar" role="progressbar" aria-label="퀘스트 진행" aria-valuemin={0} aria-valuemax={prog.total} aria-valuenow={prog.done}><i style={{ width: `${prog.total ? (prog.done / prog.total) * 100 : 0}%` }} /></div>
        </div>
        <button ref={listBtn} type="button" className="qw-pill qw-listbtn jua" onClick={openLog}><ScrollText size={20} aria-hidden /> 목록</button>
      </div>

      {(wide || log || no3d) && (
        <nav className="qw-log" aria-label="퀘스트 목록" style={no3d && !log && !wide ? { bottom: "52dvh", top: 72 } : undefined}>
          <header><h2 className="jua">퀘스트 목록</h2>{log && <button ref={closeBtn} type="button" className="qw-pill" aria-label="목록 닫기" onClick={closeLog}><X size={21} aria-hidden /></button>}</header>
          {no3d && <p style={{ margin: "4px 4px 0", fontSize: 15 }}>이 기기에서는 3D 지도를 열 수 없어서 목록으로 보여 드려요.</p>}
          {REGIONS.map((r) => (
            <section key={r.name}>
              <h3 className="jua">{r.name}</h3>
              <ul>
                {r.ids.map((id) => {
                  const q = quests.find((x) => x.id === id)!, o = q.objectives[0];
                  return (
                    <li key={id}>
                      <button type="button" aria-current={id === sel} onClick={() => pick(id)}>
                        <span className="qw-dot" data-state={q.state} aria-hidden>{GLYPH[q.state]}</span>
                        <strong>{isMarket(id) ? MARKET_NAME[id] : q.title}</strong>
                        <em>{q.id === now.id && q.state === "open" ? "지금" : q.state === "open" && o && o.total > 1 ? `${o.done}/${o.total}` : q.optional && q.state === "open" ? "선택" : STATE_KO[q.state]}</em>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </nav>
      )}

      {win.length > 0 && (
        <div className="qw-win jua" role="status"><b>퀘스트 완료!</b>{win.length === 1 ? win[0].title : `${win[0].title} 외 ${win.length - 1}개`}</div>
      )}

      <section ref={sheet} className="qw-sheet" aria-label={`${quest.place} 퀘스트`}>
        <span className="qw-who jua">{quest.who}</span>
        <div className="qw-scroll" key={quest.id}>
          <div className="qw-place">{quest.place}{quest.optional ? " (선택 퀘스트)" : ""}</div>
          <h2 className="jua">{quest.title}</h2>
          <p className="qw-line">{closed ? `아직 안개에 싸인 나라예요. ${MARKET_NAME[quest.id as Market]}에서도 팔 생각이면 안개를 걷어 주세요.` : quest.line}</p>
          {quest.id === "worldmap" && (
            <div className="qw-lands" role="group" aria-label="출시할 나라">
              {MARKETS.map((m) => {
                const s = states[m], on = s !== "closed";
                return (
                  <button key={m} type="button" aria-pressed={on} onClick={() => toggleMarket(m)}>
                    <img src={COUNTRY_ART[m]} alt="" width={1120} height={480} loading="lazy" />
                    <span>{MARKET_NAME[m]}{on ? <Check size={18} aria-label="골랐어요" /> : m === "KR" || m === "EU" || m === "US" ? null : <small>준비 중</small>}</span>
                  </button>
                );
              })}
            </div>
          )}
          {!closed && quest.objectives.length > 0 && quest.id !== "worldmap" && (
            <ul className="qw-obj">
              {quest.objectives.map((o) => (
                <li key={o.label} data-done={objectiveDone(o)}>
                  <b aria-hidden>{objectiveDone(o) && <Check size={15} strokeWidth={4} />}</b>
                  <span>{o.label}{objectiveDone(o) && <span className="sr-only"> (완료)</span>}</span>
                  <em>{o.total === 0 ? "아직 셀 수 없어요" : o.total > 1 ? `${o.done}/${o.total}` : ""}</em>
                </li>
              ))}
            </ul>
          )}
          {!closed && quest.links.slice(1).map((l) => <Link key={l.to} to={l.to} className="qw-more">{l.label}</Link>)}
        </div>
        <div className="qw-act">
          <button type="button" className="qw-pill" aria-label="앞 장소" disabled={idx === 0} onClick={() => pick(quests[idx - 1].id)}><ChevronLeft size={22} aria-hidden /></button>
          {closed ? <button type="button" className="qw-go jua" onClick={() => toggleMarket(quest.id as Market)}>안개 걷고 이 나라 고르기</button>
            : quest.id === "worldmap" || (quest.state === "done" && now.id !== quest.id) ? <button type="button" className="qw-go jua" onClick={() => pick(now.id === "worldmap" ? "smith" : now.id)}>{now.id === "worldmap" ? "다음 장소로 가기" : `지금 퀘스트: ${now.place}`}</button>
            : <Link to={quest.links[0].to} className="qw-go jua">{quest.links[0].label}</Link>}
          <button type="button" className="qw-pill" aria-label="다음 장소" disabled={idx === quests.length - 1} onClick={() => pick(quests[idx + 1].id)}><ChevronRight size={22} aria-hidden /></button>
        </div>
      </section>
    </main>
  );
}

function useWide(): boolean {
  const [w, set] = useState(() => window.matchMedia("(min-width: 960px)").matches);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 960px)"), f = () => set(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return w;
}
