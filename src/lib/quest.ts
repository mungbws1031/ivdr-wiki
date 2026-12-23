// =====================================================================
// src/lib/quest.ts
// 인증 퀘스트 — 처음(제품 한 줄)부터 제출 준비까지를 퀘스트로 묶는다.
// 완료 여부·숫자는 모두 앱에 저장된 실제 진행에서만 계산한다. 점수를 지어내지 않는다.
// "제출 준비"까지만 다룬다. 인증을 받았다고 표시하지 않는다. 순수 함수.
// =====================================================================

export type QuestId =
  | "guild" | "worldmap" | "market" | "smith"
  | "KR" | "EU" | "US" | "JP" | "CA" | "AU" | "BR"
  | "harbor" | "lab" | "trace" | "board" | "library" | "gate";

export type Market = "KR" | "EU" | "US" | "JP" | "CA" | "AU" | "BR";
export const MARKETS: Market[] = ["KR", "EU", "US", "JP", "CA", "AU", "BR"];
export const MARKET_NAME: Record<Market, string> = { KR: "한국", EU: "유럽(EU)", US: "미국", JP: "일본", CA: "캐나다", AU: "호주", BR: "브라질" };

export interface Objective {
  label: string;
  done: number;
  total: number;
}

/**
 * done: 목표를 다 채움 · open: 지금 할 수 있음 · closed: 고르지 않은 나라(안개)
 * soon: 골랐지만 자동작성이 아직 없는 나라 · wait: 셀 것이 아직 없음(앞 단계가 먼저)
 */
export type QuestState = "done" | "open" | "wait" | "soon" | "closed";

export interface Quest {
  id: QuestId;
  /** 지도에 보이는 장소 이름 */
  place: string;
  title: string;
  /** 말을 거는 사람 */
  who: string;
  line: string;
  objectives: Objective[];
  /** 진행률에 넣는 퀘스트인가 (선택 퀘스트·준비 중 나라는 뺀다) */
  counted: boolean;
  optional?: boolean;
  state: QuestState;
  links: { to: string; label: string }[];
}

export interface QuestInput {
  /** 제품 한 줄 설명을 적었거나 제품 정보를 적기 시작함 */
  started: boolean;
  /** 나라 말고 제품 정보를 하나라도 적음 — 아니면 실험·문서 수를 세지 않는다 */
  specStarted: boolean;
  markets: string[];
  /** 사람이 넣은 필수 칸 (가정값 제외) */
  spec: { filled: number; total: number };
  marketEvidence: { filled: number; total: number };
  classConfirmed: boolean;
  /** 추천 IVDR 클래스 (없으면 null) */
  className: string | null;
  docsUnknown: number;
  /** MDR 소프트웨어 판정을 시작했을 때만 값이 있음. only: 검체 정보를 다루지 않아 IVDR 클래스가 필요 없음 */
  mdr: { confirmed: boolean; only: boolean } | null;
  krGradeSet: boolean;
  usCodeSet: boolean;
  transportSet: boolean;
  results: { entered: number; total: number };
  trace: { reviewed: number; total: number; highGaps: number };
  tasksLeft: number;
  docs: { done: number; total: number };
}

const one = (label: string, ok: boolean): Objective => ({ label, done: ok ? 1 : 0, total: 1 });
export const objectiveDone = (o: Objective) => o.total > 0 && o.done >= o.total;

const PLANNED: Record<"JP" | "CA" | "AU" | "BR", { place: string; who: string; agency: string }> = {
  JP: { place: "일본 신사 마을", who: "PMDA 안내인", agency: "PMDA" },
  CA: { place: "캐나다 단풍 숲", who: "Health Canada 안내인", agency: "Health Canada" },
  AU: { place: "호주 항구 극장", who: "TGA 안내인", agency: "TGA" },
  BR: { place: "브라질 언덕", who: "ANVISA 안내인", agency: "ANVISA" },
};

export function buildQuests(q: QuestInput): Quest[] {
  const picked = (m: Market) => q.markets.includes(m);
  const { specStarted } = q;
  const mk = (x: Omit<Quest, "state" | "counted"> & { counted?: boolean; state?: QuestState }): Quest => {
    const objs = x.objectives;
    const state: QuestState = x.state ?? (objs.length > 0 && objs.every(objectiveDone) ? "done" : objs.some((o) => o.total === 0) ? "wait" : "open");
    return { ...x, counted: x.counted ?? true, state };
  };
  const country = (m: Market, x: Omit<Quest, "state" | "counted" | "id">): Quest =>
    picked(m) ? mk({ id: m, ...x }) : mk({ id: m, ...x, counted: false, state: "closed" });

  const list: Quest[] = [
    mk({
      id: "guild", place: "모험가 길드", title: "어떤 제품인지 말하기", who: "길드장",
      line: "어서 오게. 자네가 만들려는 제품을 한 줄로 말해 주면 길을 잡아 주지.",
      objectives: [one("제품 설명 한 줄 적기", q.started)],
      links: [{ to: "/auto/start", label: "제품 한 줄 적으러 가기" }],
    }),
    mk({
      id: "worldmap", place: "세계 지도 광장", title: "떠날 나라 고르기", who: "지도 장인",
      line: "나라마다 인증 길이 달라요. 어느 나라에서 팔고 싶은지 골라 주세요. 고른 나라의 안개가 걷혀요.",
      objectives: [one("출시할 나라 고르기", q.markets.length > 0)],
      links: [],
    }),
    mk({
      id: "market", place: "시장 골목", title: "팔릴 만한지 살펴보기", who: "상인", optional: true, counted: false,
      line: "시장 크기와 경쟁 제품을 출처와 함께 적어 두면 셈은 내가 해 줄게요. 급하면 나중에 와도 돼요.",
      objectives: [{ label: "시장 근거 적기", done: q.marketEvidence.filled, total: q.marketEvidence.total }],
      links: [{ to: "/auto/market", label: "시장성 살펴보러 가기" }],
    }),
    mk({
      id: "smith", place: "대장간", title: "제품 정보 채우기", who: "대장장이",
      line: "재료가 다 모여야 문서를 단단하게 벼릴 수 있어. 모르는 칸은 비워 둬도 괜찮아.",
      objectives: [{ label: "필수 제품 정보 적기", done: q.spec.filled, total: q.spec.total }],
      links: [{ to: "/auto", label: "제품 정보 적으러 가기" }],
    }),
    country("KR", {
      place: "한국 궁궐", title: "식약처 등급 확인하기", who: "궁궐 문지기",
      line: "식약처 관문이오. 추천 등급을 품목 분류와 맞춰 보고, 확인한 등급을 적어 주시오.",
      objectives: [one("식약처 등급 확인해 적기", q.krGradeSet)],
      links: [{ to: "/auto/kr", label: "한국 관문으로 가기" }],
    }),
    country("EU", {
      place: "유럽 광장", title: "CE 마킹 등급 확정하기", who: "광장 서기",
      line: q.mdr?.only ? "검체 정보를 다루지 않는 소프트웨어군요. MDR 등급 추천을 읽고 직접 확정해 주세요." : q.className ? `추천은 Class ${q.className}예요. 근거를 읽고 직접 확정해 주세요. 필요한 문서도 여기서 정해져요.` : "제품 정보가 조금 더 있어야 등급을 추천할 수 있어요. 대장간에 먼저 들러 주세요.",
      objectives: [
        ...(q.mdr?.only ? [] : [one("IVDR 클래스 확정하기", q.classConfirmed)]),
        ...(specStarted ? [one(q.docsUnknown > 0 ? `필요한지 못 정한 문서 ${q.docsUnknown}개 정하기` : "필요한 문서 정하기", q.docsUnknown === 0)] : []),
        ...(q.mdr ? [one("MDR 소프트웨어 등급 확정하기", q.mdr.confirmed)] : []),
      ],
      links: q.mdr?.only
        ? [{ to: "/auto/mdr", label: "MDR 관문으로 가기" }, { to: "/auto/docs", label: "문서 세트 보기" }]
        : [{ to: "/auto/docs", label: "유럽 관문으로 가기" }, { to: "/auto/mdr", label: "MDR 소프트웨어" }],
    }),
    country("US", {
      place: "미국 의사당", title: "FDA 제품 코드 찾기", who: "FDA 안내인",
      line: "FDA는 제품 코드로 등급과 길이 정해져요. 추천을 보고 분류 데이터베이스에서 코드를 확인해 적어 주세요.",
      objectives: [one("FDA 제품 코드 확인해 적기", q.usCodeSet)],
      links: [{ to: "/auto/us", label: "미국 관문으로 가기" }],
    }),
    ...(["JP", "CA", "AU", "BR"] as const).map((m) =>
      mk({
        id: m, place: PLANNED[m].place, title: `${MARKET_NAME[m]} 인증 길 살펴보기`, who: PLANNED[m].who, counted: false, objectives: [],
        state: picked(m) ? "soon" : "closed",
        line: `${PLANNED[m].agency} 문서 자동작성은 아직 공사 중이에요. 지금은 여러 나라를 한 번에 심사받는 MDSAP 지도를 볼 수 있어요.`,
        links: [{ to: "/mdsap", label: "MDSAP 지도 보기" }],
      })),
    mk({
      id: "harbor", place: "운송 항구", title: "포장하고 배에 싣기", who: "선장",
      line: "어떻게 실어 나를지 알려 줘. 그래야 포장과 온도 시험을 정할 수 있어.",
      objectives: [one("운송 방식 고르기", q.transportSet)],
      links: [{ to: "/auto/transport", label: "운송·포장 정하러 가기" }],
    }),
    mk({
      id: "lab", place: "연금술 실험실", title: "실험하고 결과 적기", who: "연금술사",
      line: specStarted ? "필요한 실험을 골라 뒀어요. 결과는 실제로 실험한 다음에만 적어 주세요." : "제품 정보가 있어야 어떤 실험이 필요한지 알 수 있어요.",
      objectives: [{ label: "필수·권장 실험 결과 적기", done: specStarted ? q.results.entered : 0, total: specStarted ? q.results.total : 0 }],
      links: [{ to: "/auto/results", label: "결과 적으러 가기" }, { to: "/auto/plan", label: "실험계획 보기" }],
    }),
    mk({
      id: "trace", place: "별자리 천문대", title: "요구사항과 증거 잇기", who: "천문학자",
      line: "요구사항, 위험, 시험, 증거를 별자리처럼 이어요. 끊긴 선이 없는지 하나씩 확인해 주세요.",
      objectives: [
        { label: "요구사항 연결 검토하기", done: specStarted ? q.trace.reviewed : 0, total: specStarted ? q.trace.total : 0 },
        ...(specStarted && q.trace.total > 0 ? [one(q.trace.highGaps > 0 ? `끊긴 곳 ${q.trace.highGaps}군데 잇기` : "끊긴 곳 없애기", q.trace.highGaps === 0)] : []),
      ],
      links: [{ to: "/auto/trace", label: "추적성 확인하러 가기" }],
    }),
    mk({
      id: "board", place: "할 일 게시판", title: "사람이 할 일 끝내기", who: "게시판지기",
      line: "도구가 대신 정할 수 없는 일만 붙여 뒀어요. 하나씩 떼어 가 주세요.",
      objectives: specStarted ? [one(q.tasksLeft > 0 ? `남은 할 일 ${q.tasksLeft}건 처리하기` : "남은 할 일 처리하기", q.tasksLeft === 0)] : [{ label: "할 일 처리하기", done: 0, total: 0 }],
      links: [{ to: "/auto/overview", label: "할 일 보러 가기" }],
    }),
    mk({
      id: "library", place: "문서의 탑", title: "문서 완성하기", who: "사서",
      line: "초안은 준비해 뒀어요. 읽고 고친 다음 '완료'로 표시하면 탑에 꽂아 둘게요.",
      objectives: [{ label: "문서 완료로 표시하기", done: specStarted ? q.docs.done : 0, total: specStarted ? q.docs.total : 0 }],
      links: [{ to: "/auto/factory", label: "문서 공장으로 가기" }, { to: "/documents", label: "문서 목록" }],
    }),
  ];

  const p = questProgress(list);
  const ready = p.total > 0 && p.done === p.total;
  list.push(mk({
    id: "gate", place: "제출의 성문", title: "제출 준비 마치기", who: "성문 수호자", counted: false,
    line: ready
      ? "여기서 챙길 일은 모두 끝났소. 제출하기 전에 담당자가 문서를 마지막으로 검토해 주시오. 인증은 심사 기관이 정하오."
      : `앞의 퀘스트 ${p.total - p.done}개가 남았소. 모두 마치면 성문이 열리오.`,
    objectives: [{ label: "앞의 퀘스트 마치기", done: p.done, total: p.total }],
    links: [{ to: "/auto/overview", label: "결과 한눈에 보기" }],
  }));
  return list;
}

/** 진행률 — 고른 나라와 필수 퀘스트만 센다. */
export function questProgress(quests: Quest[]): { done: number; total: number } {
  const c = quests.filter((x) => x.counted);
  return { done: c.filter((x) => x.state === "done").length, total: c.length };
}

/** 지금 할 퀘스트 — 길 순서로 첫 번째 미완료. 다 끝나면 성문. */
export function currentQuest(quests: Quest[]): Quest {
  return quests.find((x) => x.counted && x.state === "open") ?? quests.find((x) => x.counted && x.state === "wait") ?? quests[quests.length - 1];
}

/** 지난번 이후 새로 끝낸 퀘스트 (축하 표시용). seen이 null이면 첫 방문이라 비운다. */
export function newlyDone(quests: Quest[], seen: string[] | null): Quest[] {
  return seen === null ? [] : quests.filter((x) => x.state === "done" && !seen.includes(x.id));
}
