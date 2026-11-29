import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { allLeaves } from "./docTree";

// 문서 수는 docTree(allLeaves) 한 곳에서 센다 — 화면(/auto/docs·인증 홈)은 이 값을 쓰고,
// README 표의 IVDR 문서 수도 같아야 한다. 문서를 더하면 README도 고친다.
describe("IVDR 문서 수", () => {
  it("README 표의 IVDR 문서 수 = docTree 문서 수", () => {
    const readme = readFileSync(new URL("../../README.md", import.meta.url), "utf8");
    const m = readme.match(/\| \*\*IVDR\*\* \|[^|]*\|[^|]*\| (\d+) \|/);
    expect(m, "README의 IVDR 행").not.toBeNull();
    expect(Number(m![1])).toBe(allLeaves().length);
  });
});
