import { describe, expect, it } from "vitest";
import PizZip from "pizzip";
import { exampleSpec } from "../../data/spec/validate";
import { emptyTraceStore } from "../trace";
import { buildReports } from "./build";
import { b64ToBytes, bytesToB64, fillCompanyTemplate, LOOPS, placeholderGuide, sampleTemplateDocx, templateData, type ReportId } from "./companyTemplate";

const reports = buildReports({ spec: exampleSpec(), results: {}, store: emptyTraceStore(), dsos: [], confirm: null, assumedPaths: [], estimatedPaths: [], date: "2026-11-30" });
const byId: Record<ReportId, (typeof reports)["trace"]> = { "traceability-matrix": reports.trace, "risk-management-report": reports.rmr, "verification-summary": reports.verification };
const docXml = async (b: Blob) => new PizZip(await b.arrayBuffer()).file("word/document.xml")!.asText();
const plain = (xml: string) => xml.replace(/<[^>]+>/g, "");
const docWith = (body: string) => {
  const z = new PizZip();
  z.file("[Content_Types].xml", `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
  z.file("word/document.xml", `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr/></w:body></w:document>`);
  return z.generate({ type: "uint8array" });
};

describe("회사 양식 데이터", () => {
  it("반복 표의 행 수 = 보고서 표의 행 수, 열 이름 = 표시자", () => {
    const d = templateData(reports.rmr, "2026-11-30") as Record<string, Record<string, string>[]>;
    const risks = reports.rmr.sections.find((s) => s.heading.includes("위해요인·위험 평가"))!.table!.rows;
    expect(d.risks.length).toBe(risks.length);
    expect(Object.keys(d.risks[0])).toEqual(LOOPS["risk-management-report"][1].keys);
    expect(d.risks.every((r) => r.p === "[__]" && r.s === "[__]")).toBe(true); // 빈칸 그대로
    expect((d as unknown as { pct: string }).pct).toMatch(/^\d+$/);
  });

  it("모든 보고서의 표시자 안내에 반복 표가 있다", () => {
    for (const id of Object.keys(LOOPS) as ReportId[]) {
      expect(placeholderGuide(id).some((g) => g.text.startsWith(`{#${LOOPS[id][0].name}}`))).toBe(true);
    }
  });
});

describe("샘플 양식 → 채우기", () => {
  for (const id of Object.keys(LOOPS) as ReportId[]) {
    it(`${id}: 표의 행이 반복되고 표시자가 남지 않는다`, async () => {
      const sample = new Uint8Array(await (await sampleTemplateDocx(id)).arrayBuffer());
      const { blob, mode } = fillCompanyTemplate(sample, byId[id], "2026-11-30");
      expect(mode).toBe("filled");
      const text = plain(await docXml(blob));
      expect(text).toContain(byId[id].title);
      expect(text).toContain("검토 전 초안");
      expect(text).not.toMatch(/\{[#/]?[a-z]+\}/);
      const loop = LOOPS[id].find((l) => l.name !== "approvals")!;
      const first = (templateData(byId[id], "") as Record<string, Record<string, string>[]>)[loop.name];
      for (const row of first.slice(0, 3)) expect(text).toContain(row[loop.keys[0]]);
    });
  }

  it("모르는 표시자는 [____]로", async () => {
    const { blob } = fillCompanyTemplate(docWith(`<w:p><w:r><w:t>{title} / {회사코드없음}{unknownKey}</w:t></w:r></w:p>`), reports.trace, "d");
    expect(plain(await docXml(blob))).toContain("요구사항 추적성 매트릭스 / [____][____]");
  });

  it("표시자가 없는 회사 양식은 끝에 본문·표를 덧붙이고 앞 내용은 그대로", async () => {
    const { blob, mode } = fillCompanyTemplate(docWith(`<w:p><w:r><w:t>회사 머리말 (주)샘플</w:t></w:r></w:p>`), reports.trace, "d");
    expect(mode).toBe("appended");
    const xml = await docXml(blob);
    expect(plain(xml).startsWith("회사 머리말 (주)샘플")).toBe(true);
    expect(xml).toContain("<w:tbl>");
    expect(xml.indexOf("REQ-PERF-001")).toBeLessThan(xml.indexOf("<w:sectPr"));
  });

  it("docx가 아니면 알기 쉬운 오류", () => {
    expect(() => fillCompanyTemplate(new Uint8Array([1, 2, 3]), reports.trace, "d")).toThrow(/docx/);
  });

  it("base64 왕복", () => {
    const u = new Uint8Array(70000).map((_, i) => i % 256);
    expect(b64ToBytes(bytesToB64(u))).toEqual(u);
  });
});
