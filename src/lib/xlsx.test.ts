import { describe, expect, it } from "vitest";
import PizZip from "pizzip";
import { colName, safeSheetNames, writeXlsx, xlsxZip } from "./xlsx";

/** 테스트용 간단 읽기 — inlineStr만 */
function readBack(zip: PizZip) {
  const wb = zip.file("xl/workbook.xml")!.asText();
  const names = [...wb.matchAll(/<sheet name="([^"]*)"/g)].map((m) => m[1]);
  return names.map((name, i) => {
    const xml = zip.file(`xl/worksheets/sheet${i + 1}.xml`)!.asText();
    const rows = [...xml.matchAll(/<row [^>]*>([\s\S]*?)<\/row>/g)].map((r) =>
      [...r[1].matchAll(/<t xml:space="preserve">([\s\S]*?)<\/t>/g)].map((c) => c[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&")),
    );
    return { name, rows };
  });
}

describe("writeXlsx", () => {
  it("열 이름", () => {
    expect([0, 25, 26, 27, 701, 702].map(colName)).toEqual(["A", "Z", "AA", "AB", "ZZ", "AAA"]);
  });

  it("시트 이름 규칙 (금지 문자·31자·중복)", () => {
    const n = safeSheetNames(["a/b", "x".repeat(40), "Same", "same", ""]);
    expect(n[0]).toBe("a b");
    expect(n[1].length).toBe(31);
    expect(n[3]).toBe("same_2");
    expect(n[4]).toBe("Sheet5");
  });

  it("여러 시트 왕복 — 값이 그대로 (특수문자·줄바꿈·한글)", () => {
    const sheets = [
      { name: "매트릭스", rows: [["REQ", "요구사항"], ["REQ-1", "민감도 ≥ [____] & <95%> \"원문\"\n둘째 줄"]] },
      { name: "위험", rows: [["RSK", "P"], ["RSK-001", "[__]"]] },
    ];
    const back = readBack(xlsxZip(sheets));
    expect(back).toEqual(sheets);
  });

  it("머리행은 굵은 스타일(s=1), 본문은 s=2", () => {
    const xml = xlsxZip([{ name: "A", rows: [["h"], ["v"]] }]).file("xl/worksheets/sheet1.xml")!.asText();
    expect(xml).toContain('r="A1" t="inlineStr" s="1"');
    expect(xml).toContain('r="A2" t="inlineStr" s="2"');
    expect(xml).toContain('state="frozen"');
  });

  it("제어문자는 빼고 Blob을 만든다", async () => {
    const blob = writeXlsx([{ name: "A", rows: [["a\u0001b"]] }]);
    const zip = new PizZip(await blob.arrayBuffer());
    expect(zip.file("xl/worksheets/sheet1.xml")!.asText()).toContain(">ab<");
    expect(zip.file("[Content_Types].xml")).toBeTruthy();
  });
});
