import { describe, expect, it } from "vitest";
import PizZip from "pizzip";
import { exampleSpec } from "../data/spec/validate";
import { buildTrace, emptyTraceStore, type TraceStore } from "./trace";
import { emptyResult } from "./results";
import { applyImport, existingIndex, guessHeaderRow, guessKind, matchVfy, previewImport, suggestMapping, toCategory } from "./importRows";
import { parseCsv, readDocxTables } from "./tableFiles";
import { readXlsx, xlsxZip } from "./xlsx";
import { classify } from "./rules/classify";
import { evaluateDocSet } from "./rules/applicability";
import { rmrReportModel } from "./reports/rmrReport";
import { traceWorkbook } from "./reports/workbook";
import { buildReports } from "./reports/build";

const spec = exampleSpec();
const FMEA = [
  ["FMEA 시트 (회사 양식)"],
  ["ID", "Hazard", "Hazardous situation", "Harm", "Severity", "Occurrence", "Risk control", "Verification"],
  ["F-01", "시약 변질", "고온 보관", "위음성 결과", "4", "2", "건조제 포장", "실시간 안정성 시험 결과"],
  ["F-02", "판독창 오염", "", "판독 불가", "", "", "", ""],
  ["", "", "", "", "", "", "", ""],
];

describe("열 매핑 추천", () => {
  it("한글 머리행 — 요구사항", () => {
    const m = suggestMapping(["번호", "요구사항 (설계 입력)", "분류"], "req");
    expect(m).toEqual({ id: 0, text: 1, category: 2 });
  });

  it("영문 FMEA 머리행 — 위험, P·S 열을 구분", () => {
    const m = suggestMapping(FMEA[1], "risk");
    expect(m).toMatchObject({ id: 0, hazard: 1, situation: 2, harm: 3, s: 4, p: 5, controls: 6, verify: 7 });
  });

  it("머리행·종류 추측", () => {
    expect(guessHeaderRow(FMEA)).toBe(1);
    expect(guessKind(FMEA[1])).toBe("risk");
    expect(guessKind(["ID", "Requirement"])).toBe("req");
  });

  it("분류 이름 맞추기 (모르면 기타)", () => {
    expect(toCategory("Performance")).toBe("성능");
    expect(toCategory("안정성")).toBe("안정성");
    expect(toCategory("포장")).toBe("기타");
  });
});

describe("CSV·워드 표 읽기", () => {
  it("BOM·따옴표·줄바꿈·쉼표", () => {
    expect(parseCsv('﻿ID,요구사항\r\nR1,"민감도 ≥ [____], 둘째 ""줄""\n다음"\r\nR2,간단\r\n')).toEqual([
      ["ID", "요구사항"], ["R1", '민감도 ≥ [____], 둘째 "줄"\n다음'], ["R2", "간단"],
    ]);
  });

  it("세미콜론 구분 (유럽 엑셀)", () => {
    expect(parseCsv("a;b\n1;2")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("워드 표의 칸 글자", () => {
    const zip = new PizZip();
    zip.file("word/document.xml", `<w:document><w:body><w:p><w:r><w:t>앞 글</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>ID</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>요구사항</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:p><w:r><w:t>U-1</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t xml:space="preserve">10분 </w:t></w:r><w:r><w:t>안에 판독 &amp; 표시</w:t></w:r></w:p><w:p><w:r><w:t>둘째 문단</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>`);
    const t = readDocxTables(zip.generate({ type: "uint8array" }));
    expect(t).toEqual([{ name: "표 1", rows: [["ID", "요구사항"], ["U-1", "10분 안에 판독 & 표시\n둘째 문단"]] }]);
  });

  it("엑셀 공유 문자열·숫자·빈 칸 위치", () => {
    const zip = new PizZip();
    zip.file("xl/workbook.xml", `<workbook xmlns:r="r"><sheets><sheet name="FMEA &amp; 위험" sheetId="1" r:id="rId1"/></sheets></workbook>`);
    zip.file("xl/_rels/workbook.xml.rels", `<Relationships><Relationship Id="rId1" Type="x" Target="worksheets/sheet1.xml"/></Relationships>`);
    zip.file("xl/sharedStrings.xml", `<sst><si><t>Hazard</t></si><si><r><t>시약 </t></r><r><t>변질</t></r></si></sst>`);
    zip.file("xl/worksheets/sheet1.xml", `<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>S</t></is></c></row><row r="3"><c r="A3" t="s"><v>1</v></c><c r="C3"><f>2*2</f><v>4</v></c></row></sheetData></worksheet>`);
    expect(readXlsx(zip.generate({ type: "uint8array" }))).toEqual([{ name: "FMEA & 위험", rows: [["Hazard", "", "S"], [], ["시약 변질", "", "4"]] }]);
  });
});

describe("미리보기·넣기", () => {
  const trace = () => buildTrace(spec, {}, emptyTraceStore());

  it("FMEA 행 판정 — 새로 추가 / 필수 칸 비어 있음, 빈 줄은 건너뜀", () => {
    const m = suggestMapping(FMEA[1], "risk");
    const items = previewImport(FMEA, 1, m, "risk", existingIndex(trace(), "risk"));
    expect(items.map((i) => [i.line, i.status])).toEqual([[3, "new"], [4, "new"]]);
    const noHazard = previewImport([FMEA[1], ["F-9", "", "x", "y"]], 0, m, "risk", existingIndex(trace(), "risk"));
    expect(noHazard[0].status).toBe("empty");
  });

  it("P·S는 파일 값 그대로 — 비어 있으면 비워 둔다 (지어내지 않음)", () => {
    const t = trace();
    const items = previewImport(FMEA, 1, suggestMapping(FMEA[1], "risk"), "risk", existingIndex(t, "risk"));
    const { store, added } = applyImport(emptyTraceStore(), t, items, "risk", "fmea.xlsx");
    expect(added).toEqual(["F-01", "F-02"]);
    expect(store.customRisks[0]).toMatchObject({ p: "2", s: "4", hazard: "시약 변질", source: "import", file: "fmea.xlsx" });
    expect(store.customRisks[1]).toMatchObject({ p: "", s: "", controls: "" });
    // 검증 칸의 VFY id가 지금 있는 시험이면 연결 후보
    expect(store.customRisks[0].vfy).toEqual(["VFY-stability-realtime"]);
  });

  it("같은 행을 두 번 넣으면 두 번째는 '이미 있음'으로 빠진다", () => {
    const t0 = trace();
    const m = suggestMapping(FMEA[1], "risk");
    const s1 = applyImport(emptyTraceStore(), t0, previewImport(FMEA, 1, m, "risk", existingIndex(t0, "risk")), "risk", "a").store;
    const t1 = buildTrace(spec, {}, s1);
    const again = previewImport(FMEA, 1, m, "risk", existingIndex(t1, "risk"));
    expect(again.every((i) => i.status === "same" && !i.defaultOn)).toBe(true);
    expect(applyImport(s1, t1, again, "risk", "a").store.customRisks.length).toBe(2);
  });

  it("ID가 겹치고 내용이 다르면 '충돌' — 넣어도 덮어쓰지 않고 새 ID", () => {
    const t = trace();
    const rows = [["ID", "요구사항"], ["REQ-PERF-001", "완전히 다른 문구"]];
    const items = previewImport(rows, 0, suggestMapping(rows[0], "req"), "req", existingIndex(t, "req"));
    expect(items[0].status).toBe("conflict");
    expect(items[0].defaultOn).toBe(false);
    const { store, added } = applyImport(emptyTraceStore(), t, items, "req", "srs.csv");
    expect(added[0]).toBe("REQ-IMP-001");
    expect(buildTrace(spec, {}, store).rows.find((r) => r.req.id === "REQ-PERF-001")!.req.text).not.toBe("완전히 다른 문구");
  });

  it("가져온 위험이 매트릭스·RMR·엑셀에 나온다", () => {
    const t0 = trace();
    const store: TraceStore = applyImport(emptyTraceStore(), t0, previewImport(FMEA, 1, suggestMapping(FMEA[1], "risk"), "risk", existingIndex(t0, "risk")), "risk", "f").store;
    const t = buildTrace(spec, { "stability-realtime": { ...emptyResult(), verdict: "fail" } }, store);
    expect(t.risks.at(-1)!.id).toBe("F-02");
    expect(t.gaps.some((g) => g.ref === "F-02" && /가져온 위험/.test(g.text))).toBe(true);
    const rmr = rmrReportModel({ spec, trace: t, docSet: evaluateDocSet(spec, classify(spec)), classLabel: "B", date: "d" });
    const row = rmr.sections.find((s) => s.heading.includes("위해요인·위험 평가"))!.table!.rows.find((r) => r[0] === "F-01 (가져옴)")!;
    expect(row.slice(4, 7)).toEqual(["2", "4", "[__]"]);
    const ctlRow = rmr.sections.find((s) => s.heading.includes("통제 수단 검증"))!.table!.rows.find((r) => r[0] === "F-01")!;
    expect(ctlRow[4]).toBe("통제 검증 실패");
    const sheets = traceWorkbook(buildReports({ spec, results: {}, store, dsos: [], confirm: null, assumedPaths: [], estimatedPaths: [], date: "d" }));
    expect(sheets[1].rows.some((r) => r[0] === "F-02 (가져옴)")).toBe(true);
  });

  it("왕복: 내보낸 엑셀의 매트릭스 시트를 다시 읽으면 모두 '이미 있음'", () => {
    const t = trace();
    const sheets = traceWorkbook(buildReports({ spec, results: {}, store: emptyTraceStore(), dsos: [], confirm: null, assumedPaths: [], estimatedPaths: [], date: "d" }));
    const back = readXlsx(xlsxZip(sheets).generate({ type: "uint8array" }));
    const mx = back[0].rows;
    const m = suggestMapping(mx[0], "req");
    expect(m.id).toBe(0);
    expect(m.text).toBe(2);
    expect(previewImport(mx, 0, m, "req", existingIndex(t, "req")).every((i) => i.status === "same")).toBe(true);
  });

  it("검증 칸 글자에서 시험 연결 후보", () => {
    const t = trace();
    const v = t.vfys[0];
    expect(matchVfy(`시험: ${v.title}`, t.vfys)).toContain(v.id);
    expect(matchVfy("", t.vfys)).toEqual([]);
  });
});
