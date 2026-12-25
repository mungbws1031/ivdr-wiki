import { describe, expect, it } from "vitest";
import { buildQuests, currentQuest, MARKETS, newlyDone, questProgress, type QuestInput } from "./quest";

const empty: QuestInput = {
  started: false, specStarted: false, markets: [], spec: { filled: 0, total: 20 }, marketEvidence: { filled: 0, total: 4 },
  classConfirmed: false, className: null, docsUnknown: 5, mdr: null, krGradeSet: false, usCodeSet: false, transportSet: false,
  results: { entered: 0, total: 8 }, trace: { reviewed: 0, total: 9, highGaps: 2 }, tasksLeft: 12, docs: { done: 0, total: 40 },
};
const all: QuestInput = {
  ...empty, started: true, specStarted: true, markets: ["KR", "EU", "US", "JP"], spec: { filled: 20, total: 20 }, classConfirmed: true, className: "C", docsUnknown: 0,
  krGradeSet: true, usCodeSet: true, transportSet: true, results: { entered: 8, total: 8 }, trace: { reviewed: 9, total: 9, highGaps: 0 }, tasksLeft: 0, docs: { done: 40, total: 40 },
};
const by = (q: QuestInput, id: string) => buildQuests(q).find((x) => x.id === id)!;

describe("인증 퀘스트", () => {
  it("처음이면 길드부터, 완료 0", () => {
    const qs = buildQuests(empty);
    expect(questProgress(qs).done).toBe(0);
    expect(currentQuest(qs).id).toBe("guild");
  });
  it("고르지 않은 나라는 닫혀 있고 진행률에서 빠진다", () => {
    const qs = buildQuests(empty);
    for (const m of MARKETS) {
      expect(qs.find((x) => x.id === m)!.state).toBe("closed");
      expect(qs.find((x) => x.id === m)!.counted).toBe(false);
    }
    expect(questProgress(buildQuests({ ...empty, markets: ["KR"] })).total).toBe(questProgress(qs).total + 1);
  });
  it("자동작성이 없는 나라는 골라도 '준비 중'이고 진행률에 안 들어간다", () => {
    expect(by({ ...empty, markets: ["JP"] }, "JP")).toMatchObject({ state: "soon", counted: false, objectives: [] });
  });
  it("제품 정보가 없으면 실험·문서는 기다림 — 가정으로 나온 수를 보여 주지 않는다", () => {
    expect(by(empty, "lab").state).toBe("wait");
    expect(by(empty, "library").objectives[0].total).toBe(0);
    expect(by({ ...empty, specStarted: true, spec: { filled: 3, total: 20 } }, "lab").state).toBe("open");
  });
  it("EU는 클래스 확정과 문서 판단이 모두 끝나야 완료", () => {
    expect(by({ ...all, docsUnknown: 2 }, "EU").state).toBe("open");
    expect(by({ ...all, classConfirmed: false }, "EU").state).toBe("open");
    expect(by({ ...all, mdr: { confirmed: false, only: false } }, "EU").state).toBe("open");
    expect(by(all, "EU").state).toBe("done");
    // IVDR 대상이 아닌 소프트웨어는 IVDR 클래스를 요구하지 않는다
    expect(by({ ...all, classConfirmed: false, mdr: { confirmed: true, only: true } }, "EU").state).toBe("done");
  });
  it("모두 끝나면 성문이 열리지만 인증을 받았다고 하지 않는다", () => {
    const qs = buildQuests(all);
    const gate = qs[qs.length - 1];
    expect(gate.id).toBe("gate");
    expect(gate.state).toBe("done");
    expect(currentQuest(qs).id).toBe("gate");
    expect(gate.line).toContain("인증은 심사 기관이 정하오");
    expect(buildQuests(empty).at(-1)!.state).toBe("open");
  });
  it("나라만 골라서는 제품 설명이나 실험 퀘스트가 시작되지 않는다", () => {
    const q = { ...empty, markets: ["KR"], spec: { filled: 1, total: 20 } };
    expect(by(q, "worldmap").state).toBe("done");
    expect(by(q, "guild").state).toBe("open");
    expect(by(q, "lab").state).toBe("wait");
  });
  it("새로 끝낸 퀘스트만 축하한다", () => {
    const qs = buildQuests({ ...empty, started: true });
    expect(newlyDone(qs, null)).toHaveLength(0);
    expect(newlyDone(qs, []).map((x) => x.id)).toEqual(["guild"]);
    expect(newlyDone(qs, ["guild"])).toHaveLength(0);
  });
});
