import { describe, expect, it } from "vitest";
import { GUIDES, guideToMeet, TALK } from "./questTalk";

describe("퀘스트 NPC 대사", () => {
  it("모든 장소가 길잡이 한 명에게만 속한다", () => {
    const ids = GUIDES.flatMap((g) => g.ids);
    expect([...ids].sort()).toEqual(Object.keys(TALK).sort());
  });
  it("새 지역에 처음 갈 때만 길잡이를 만난다", () => {
    expect(guideToMeet("KR", ["start"])?.id).toBe("sea");
    expect(guideToMeet("US", ["start", "sea"])).toBeNull();
  });
  it("대사는 휴대폰 대화창에 들어갈 길이다", () => {
    for (const l of [...Object.values(TALK).flat(), ...GUIDES.flatMap((g) => g.lines)]) expect(l.length, l).toBeLessThanOrEqual(80);
  });
  it("인증을 받았다고 말하지 않는다", () => {
    expect(TALK.gate.join(" ")).toContain("인증을 받은 것은 아니오");
  });
});
