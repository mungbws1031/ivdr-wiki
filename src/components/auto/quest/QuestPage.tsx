import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Home, Info, MessageCircle, ScrollText, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { getSpec, setSpecField } from "../../../hooks/useSpecStore";
import { currentQuest, MARKET_NAME, MARKETS, newlyDone, objectiveDone, questProgress, type Market, type Quest, type QuestId, type QuestState } from "../../../lib/quest";
import { GUIDE_NAME, GUIDES, guideToMeet, TALK, type Guide } from "../../../lib/questTalk";
import type { CertKey } from "../../../lib/certInfo";
import { COUNTRY_ART } from "./countryArt";
import { InfoDesk } from "./InfoDesk";
import type { PlaceId } from "./places";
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

/** 이미 만난 길잡이 — 새 지역에서 처음 한 번만 먼저 말을 건다 */
const MET_KEY = "ivdr-quest-met";
function readMet(): string[] {
  try {
    const x = JSON.parse(localStorage.getItem(MET_KEY) ?? "[]");
    return Array.isArray(x) ? x : [];
  } catch {
    return [];
  }
}

interface Talk { key: string; who: string; lines: string[]; i: number; /** 길잡이와 이야기한 뒤 갈 곳 */ then?: QuestId }
const guideTalk = (g: Guide, then?: QuestId): Talk => ({ key: g.id, who: GUIDE_NAME, lines: g.lines, i: 0, then });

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
  const met = useRef<string[]>(readMet());
  // 처음 온 사람에게는 길잡이 토끼가 먼저 인사한다. 나라 화면에서 바로 온 경우는 그 자리로.
  const [talk, setTalk] = useState<Talk | null>(() => { const g = params.get("at") ? null : guideToMeet(sel, met.current); return g ? guideTalk(g, sel) : null; });
  // 안내소 — 어느 나라 설명을 펴 두었는지. walked면 안내소까지 걸어가 있다.
  const [info, setInfo] = useState<{ key: CertKey | null; walked: boolean } | null>(null);
  const [win, setWin] = useState<Quest[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null), world = useRef<World | null>(null), tags = useRef<Record<string, HTMLButtonElement | null>>({});
  const sheet = useRef<HTMLElement>(null), listBtn = useRef<HTMLButtonElement>(null), closeBtn = useRef<HTMLButtonElement>(null);
  const quest = quests.find((q) => q.id === sel)!;
  const idx = quests.indexOf(quest);
  const states = useMemo(() => Object.fromEntries(quests.map((q) => [q.id, q.state])) as Record<QuestId, QuestState>, [quests]);
  const latest = useRef({ states, now: now.id, sel, talk });
  latest.current = { states, now: now.id, sel, talk };

  const pick = useCallback((id: PlaceId) => {
    setLog(false);
    if (id === "info") {
      setTalk(null);
      setInfo({ key: null, walked: true });
      world.current?.go("info");
      return;
    }
    setInfo(null);
    const g = guideToMeet(id, met.current);
    if (g) { setTalk(guideTalk(g, id)); world.current?.goGuide(g.id); return; }
    setTalk(null); setSel(id); world.current?.go(id);
  }, []);
  const meet = useCallback((gid: string) => {
    const g = GUIDES.find((x) => x.id === gid);
    if (g) { setInfo(null); setTalk(guideTalk(g, latest.current.talk?.then ?? latest.current.sel)); world.current?.goGuide(gid); }
  }, []);
  const closeInfo = () => { if (info?.walked) pick(sel); else setInfo(null); };
  const endTalk = () => {
    if (!talk) return;
    setTalk(null);
    if (!talk.then) return;
    if (!met.current.includes(talk.key)) {
      met.current = [...met.current, talk.key];
      try { localStorage.setItem(MET_KEY, JSON.stringify(met.current)); } catch { /* 다음에 다시 인사할 뿐 */ }
    }
    setSel(talk.then); world.current?.go(talk.then);
  };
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
        onGuide: meet,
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
      const t0 = latest.current.talk;
      if (t0?.then) w.goGuide(t0.key, true); else w.go(latest.current.sel, true);
      w.setTalking(t0?.key ?? null);
      inset();
    }).catch(() => { if (!dead) setNo3d(true); });
    return () => { dead = true; w?.destroy(); world.current = null; };
  }, [pick, meet, inset]);

  const speaker = info ? (info.walked ? "info" : sel) : talk?.key ?? null;
  useEffect(() => { world.current?.setStates(states, now.id); }, [states, now.id]);
  useEffect(() => { world.current?.setTalking(speaker); }, [speaker]);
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
        <button key={q.id} type="button" hidden tabIndex={-1} aria-hidden ref={(el) => { tags.current[q.id] = el; }} data-state={q.state} aria-current={q.id === sel && !talk?.then && !info?.walked} className="qw-tag jua" onClick={() => pick(q.id)}>{q.place}</button>
      ))}

      {!no3d && <button type="button" hidden tabIndex={-1} aria-hidden ref={(el) => { tags.current.info = el; }} aria-current={!!info?.walked} className="qw-tag jua" onClick={() => pick("info")}>안내소</button>}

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
                {r.ids[0] === "KR" && (
                  <li>
                    <button type="button" aria-current={!!info?.walked} onClick={() => pick("info")}>
                      <span className="qw-dot" data-state="info" aria-hidden>i</span><strong>안내소</strong><em>결정 방식과 바뀌는 주기</em>
                    </button>
                  </li>
                )}
                {r.ids.map((id) => {
                  const q = quests.find((x) => x.id === id)!, o = q.objectives[0];
                  return (
                    <li key={id}>
                      <button type="button" aria-current={id === sel && !info?.walked} onClick={() => pick(id)}>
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

      <section ref={sheet} className="qw-sheet" data-info={!!info?.key} aria-label={info ? "안내소" : talk ? `${talk.who}의 설명` : `${quest.place} 퀘스트`}>
        {info ? (
          <InfoDesk cert={info.key} onCert={(key) => setInfo({ ...info, key })} onClose={closeInfo} backTo={quest.place} />
        ) : talk ? (
          <>
            <span className="qw-who jua">{talk.who}</span>
            <div className="qw-scroll qw-talk" aria-live="polite">
              <p key={`${talk.key}${talk.i}`}>{talk.lines[talk.i]}</p>
              <div className="qw-steps" aria-label={`${talk.lines.length}마디 중 ${talk.i + 1}번째`}>{talk.lines.map((l, i) => <i key={l} data-on={i <= talk.i} />)}</div>
            </div>
            <div className="qw-act">
              {talk.i > 0 && <button type="button" className="qw-pill" aria-label="앞 이야기" onClick={() => setTalk({ ...talk, i: talk.i - 1 })}><ChevronLeft size={22} aria-hidden /></button>}
              {talk.i < talk.lines.length - 1
                ? <><button type="button" className="qw-pill jua" onClick={endTalk}>건너뛰기</button><button type="button" className="qw-go jua" onClick={() => setTalk({ ...talk, i: talk.i + 1 })}>다음</button></>
                : <button type="button" className="qw-go jua" onClick={endTalk}>{talk.then ? `다음 장소: ${quests.find((q) => q.id === talk.then)!.place}` : "알겠어요"}</button>}
            </div>
          </>
        ) : (
          <>
        <span className="qw-who jua">{quest.who}</span>
        <div className="qw-scroll" key={quest.id}>
          <div className="qw-place">{quest.place}{quest.optional ? " (선택 퀘스트)" : ""}</div>
          <h2 className="jua">{quest.title}</h2>
          <p className="qw-line">{closed ? `아직 안개에 싸인 나라예요. ${MARKET_NAME[quest.id as Market]}에서도 팔 생각이면 안개를 걷어 주세요.` : quest.line}</p>
          <button type="button" className="qw-ask" onClick={() => setTalk({ key: quest.id, who: quest.who, lines: TALK[quest.id], i: 0 })}><MessageCircle size={18} aria-hidden /> 이게 뭐예요? 설명 듣기</button>
          {isMarket(quest.id) && <button type="button" className="qw-ask" onClick={() => setInfo({ key: quest.id as Market, walked: false })}><Info size={18} aria-hidden /> 어떻게 결정되고 언제 바뀌나요?</button>}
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
          </>
        )}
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
