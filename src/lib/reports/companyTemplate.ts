// =====================================================================
// src/lib/reports/companyTemplate.ts
// 회사 양식(워드 템플릿)에 보고서 데이터 채우기.
//  · 데이터와 양식 분리: 보고서 모델 → docxtemplater 데이터(표시자 이름 고정)
//  · 샘플 양식: 표시자가 든 docx (표의 행 반복 포함)
//  · 회사 양식에 표시자가 없으면 문서 끝에 보고서 본문(제목·문단·표)을 덧붙인다
// 값은 모델에 있는 그대로 — 빈칸([____]·[__])도 그대로 간다.
// =====================================================================

import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import { Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from "docx";
import { DOCX_MIME } from "../docx";
import type { ReportModel, ReportTable } from "./model";

export type ReportId = "traceability-matrix" | "risk-management-report" | "verification-summary";

export const REPORT_NAME: Record<ReportId, string> = {
  "traceability-matrix": "추적성 매트릭스",
  "risk-management-report": "위험관리 보고서",
  "verification-summary": "검증 요약",
};

interface LoopSpec { name: string; label: string; section: string; keys: string[] }

/** 보고서별 반복 표 — keys 순서 = 모델 표의 열 순서 */
export const LOOPS: Record<ReportId, LoopSpec[]> = {
  "traceability-matrix": [
    { name: "coverage", label: "커버리지", section: "커버리지", keys: ["label", "value"] },
    { name: "reqs", label: "추적성 매트릭스", section: "추적성 매트릭스", keys: ["id", "category", "text", "source", "rsk", "vfy", "evidence", "dso", "review", "tag"] },
    { name: "ledger", label: "근거 원장 (태그별 수)", section: "근거 원장", keys: ["tag", "count"] },
    { name: "approvals", label: "검토·승인", section: "검토·승인", keys: ["role", "name", "sign", "date"] },
  ],
  "risk-management-report": [
    { name: "plan", label: "계획 대비 실행", section: "계획 대비", keys: ["item", "status"] },
    { name: "risks", label: "위해요인·위험 평가", section: "위해요인·위험 평가", keys: ["id", "hazard", "situation", "harm", "p", "s", "level", "controls"] },
    { name: "controls", label: "통제 수단 검증", section: "통제 수단 검증", keys: ["id", "hazard", "vfy", "evidence", "status", "docs"] },
    { name: "residual", label: "잔여 위험", section: "잔여 위험", keys: ["id", "p", "s", "accept", "action"] },
    { name: "gspr", label: "GSPR 추적", section: "GSPR", keys: ["no", "title", "verdict", "risks"] },
    { name: "ledger", label: "근거 원장 (태그별 수)", section: "근거 원장", keys: ["tag", "count"] },
    { name: "approvals", label: "검토·승인", section: "검토·승인", keys: ["role", "name", "sign", "date"] },
  ],
  "verification-summary": [
    { name: "summary", label: "요약", section: "요약", keys: ["item", "count"] },
    { name: "tests", label: "시험별 결과", section: "시험별 결과", keys: ["id", "title", "need", "standards", "acceptance", "result", "verdict", "date", "raw", "reqs", "risks", "tag"] },
    { name: "ledger", label: "근거 원장 (태그별 수)", section: "근거 원장", keys: ["tag", "count"] },
    { name: "approvals", label: "검토·승인", section: "검토·승인", keys: ["role", "name", "sign", "date"] },
  ],
};

export const SCALARS = ["title", "subtitle", "banner", "pct", "date"] as const;

const tableOf = (m: ReportModel, section: string) => m.sections.find((s) => s.heading.includes(section))?.table;

/** 보고서 모델 → docxtemplater 데이터 */
export function templateData(m: ReportModel, date: string) {
  const data: Record<string, unknown> = {
    title: m.title,
    subtitle: m.subtitle,
    banner: m.banner,
    pct: m.banner.match(/근거 확정 (\d+)%/)?.[1] ?? "",
    date,
    sections: m.sections.map((s) => ({
      heading: s.heading,
      paras: (s.paras ?? []).map((text) => ({ text })),
      bullets: (s.bullets ?? []).map((text) => ({ text })),
    })),
  };
  for (const l of LOOPS[m.id as ReportId] ?? []) {
    const t = tableOf(m, l.section);
    data[l.name] = (t?.rows ?? []).map((r) => Object.fromEntries(l.keys.map((k, i) => [k, r[i] ?? ""])));
  }
  return data;
}

/** 표시자 목록 (화면 안내·샘플용) */
export function placeholderGuide(id: ReportId): { name: string; text: string }[] {
  return [
    { name: "한 칸 값", text: SCALARS.map((s) => `{${s}}`).join(" ") },
    ...LOOPS[id].map((l) => ({ name: `${l.label} — 표의 한 행에 넣으면 행이 반복돼요`, text: `{#${l.name}}${l.keys.map((k) => `{${k}}`).join(" ")}{/${l.name}}` })),
    { name: "모든 절 (제목·문단·글머리)", text: "{#sections}{heading} {#paras}{text}{/paras} {#bullets}{text}{/bullets}{/sections}" },
  ];
}

const HAS_TAG = /\{[#/]?\s*[A-Za-z][\w]*\s*\}/;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const runs = (text: string, bold = false, size?: number) =>
  text.split("\n").map((line, i) => `<w:r><w:rPr>${bold ? "<w:b/>" : ""}${size ? `<w:sz w:val="${size}"/>` : ""}</w:rPr>${i ? "<w:br/>" : ""}<w:t xml:space="preserve">${esc(line)}</w:t></w:r>`).join("");
const p = (text: string, bold = false, size?: number) => `<w:p>${runs(text, bold, size)}</w:p>`;
const B = `<w:top w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:left w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:right w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="999999"/>`;
const tbl = (t: ReportTable) =>
  `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${B}</w:tblBorders></w:tblPr>` +
  [t.head, ...t.rows].map((r, ri) => `<w:tr>${t.head.map((_, ci) => `<w:tc>${p(r[ci] ?? "", ri === 0, 18)}</w:tc>`).join("")}</w:tr>`).join("") +
  `</w:tbl>`;

/** 표시자 없는 양식용 — 보고서 본문을 그대로 XML로 */
export function modelBodyXml(m: ReportModel): string {
  const out = [p(m.title, true, 32), p(m.subtitle), p(m.banner, true)];
  for (const s of m.sections) {
    out.push(p(s.heading, true, 26));
    for (const x of s.paras ?? []) out.push(p(x));
    if (s.table) out.push(tbl(s.table), p(""));
    for (const x of s.bullets ?? []) out.push(p(`• ${x}`));
  }
  return out.join("");
}

export type TemplateMode = "filled" | "appended";

/** 회사 양식 채우기 — 표시자가 있으면 그 자리에, 없으면 끝에 덧붙인다 */
export function fillCompanyTemplate(buf: ArrayBuffer | Uint8Array, m: ReportModel, date: string): { blob: Blob; mode: TemplateMode } {
  let zip: PizZip;
  try { zip = new PizZip(buf); } catch { throw new Error("파일을 열 수 없어요. .docx 형식인지 확인해 주세요"); }
  const xml = zip.file("word/document.xml")?.asText();
  if (!xml) throw new Error("올바른 .docx가 아니에요 (word/document.xml 없음)");
  // 글자 조각(run)으로 나뉜 표시자도 찾도록 태그를 지운 글자로 검사
  if (HAS_TAG.test(xml.replace(/<[^>]+>/g, ""))) {
    const dt = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true, nullGetter: () => "[____]" });
    try {
      dt.render(templateData(m, date));
    } catch (e) {
      const errs = (e as { properties?: { errors?: { properties?: { explanation?: string } }[] } }).properties?.errors;
      throw new Error(`양식의 표시자를 읽지 못했어요: ${errs?.map((x) => x.properties?.explanation).filter(Boolean).slice(0, 3).join(" / ") || (e as Error).message}`);
    }
    return { blob: dt.getZip().generate({ type: "blob", mimeType: DOCX_MIME }) as Blob, mode: "filled" };
  }
  const body = modelBodyXml(m);
  const i = xml.lastIndexOf("<w:sectPr");
  zip.file("word/document.xml", i !== -1 ? xml.slice(0, i) + body + xml.slice(i) : xml.replace("</w:body>", body + "</w:body>"));
  return { blob: zip.generate({ type: "blob", mimeType: DOCX_MIME }) as Blob, mode: "appended" };
}

/** 표시자가 든 샘플 양식 — 회사 로고·서식만 바꿔 쓰면 된다 */
export async function sampleTemplateDocx(id: ReportId): Promise<Blob> {
  const line = (text: string, o: { bold?: boolean; heading?: (typeof HeadingLevel)[keyof typeof HeadingLevel] } = {}) =>
    new Paragraph({ heading: o.heading, children: [new TextRun({ text, bold: o.bold })] });
  const cell = (text: string, bold = false) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text, bold, size: 18 })] })] });
  const children: (Paragraph | Table)[] = [
    line(`[샘플 양식] ${REPORT_NAME[id]} — {중괄호} 표시자는 그대로 두고 회사 서식·로고만 바꾸세요. 쓰지 않는 표는 지워도 돼요.`, { bold: true }),
    line("{title}", { heading: HeadingLevel.TITLE }),
    line("{subtitle}"),
    line("{banner}", { bold: true }),
  ];
  for (const l of LOOPS[id]) {
    children.push(line(l.label, { heading: HeadingLevel.HEADING_1 }));
    children.push(new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ tableHeader: true, children: l.keys.map((k) => cell(k, true)) }),
        new TableRow({ children: l.keys.map((k, i) => cell(`${i === 0 ? `{#${l.name}}` : ""}{${k}}${i === l.keys.length - 1 ? `{/${l.name}}` : ""}`)) }),
      ],
    }));
    children.push(line(""));
  }
  children.push(line("모든 절 (문단·글머리)", { heading: HeadingLevel.HEADING_1 }));
  children.push(line("{#sections}"), line("{heading}", { bold: true }), line("{#paras}"), line("{text}"), line("{/paras}"), line("{#bullets}"), line("• {text}"), line("{/bullets}"), line("{/sections}"));
  return Packer.toBlob(new Document({ creator: "ivdr-wiki", sections: [{ children }] }));
}

// ---------------------------------------------------------------------
// 브라우저 보관 — ivdr- 접두라 전체 백업에 포함된다
// ---------------------------------------------------------------------

export const TEMPLATE_MAX_BYTES = 1_500_000;
export const templateKey = (id: ReportId) => `ivdr-company-template-${id}`;
export interface StoredTemplate { name: string; size: number; savedAt: string; b64: string }

export function bytesToB64(u8: Uint8Array): string {
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}
export function b64ToBytes(b64: string): Uint8Array {
  const s = atob(b64);
  const u8 = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
  return u8;
}
