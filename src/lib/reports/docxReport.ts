// =====================================================================
// src/lib/reports/docxReport.ts
// ReportModel → Word(.docx). 표·머리말(검토 전 초안)·가로 방향을 지원한다.
// 무거운 docx 라이브러리를 쓰므로 화면에서는 import()로 지연 로딩한다.
// =====================================================================

import {
  Document, Header, HeadingLevel, Packer, PageOrientation, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType,
} from "docx";
import type { ReportModel, ReportTable } from "./model";

const lines = (text: string, opts: { bold?: boolean; size?: number } = {}) =>
  text.split("\n").map((line, i) => new TextRun({ text: line, bold: opts.bold, size: opts.size, break: i === 0 ? undefined : 1 }));

const para = (text: string, opts: { bold?: boolean; size?: number } = {}) => new Paragraph({ children: lines(text, opts) });

function table(t: ReportTable): Table {
  const total = (t.widths ?? t.head.map(() => 1)).reduce((a, b) => a + b, 0);
  const w = (i: number) => Math.round(((t.widths?.[i] ?? 1) / total) * 100);
  const cell = (text: string, i: number, head = false) =>
    new TableCell({
      width: { size: w(i), type: WidthType.PERCENTAGE },
      shading: head ? { type: ShadingType.CLEAR, color: "auto", fill: "E8E8E8" } : undefined,
      children: [para(text, { bold: head, size: 18 })],
    });
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({ tableHeader: true, children: t.head.map((h, i) => cell(h, i, true)) }),
      ...t.rows.map((r) => new TableRow({ children: t.head.map((_, i) => cell(r[i] ?? "", i)) })),
    ],
  });
}

/** 보고서 모델을 docx 블롭으로 */
export async function reportToDocx(m: ReportModel): Promise<Blob> {
  const children: (Paragraph | Table)[] = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: m.title, bold: true })] }),
    para(m.subtitle),
    para(m.banner, { bold: true }),
  ];
  for (const s of m.sections) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: s.heading, bold: true })] }));
    for (const p of s.paras ?? []) children.push(para(p));
    if (s.table) { children.push(table(s.table)); children.push(new Paragraph({ children: [] })); }
    for (const b of s.bullets ?? []) children.push(new Paragraph({ bullet: { level: 0 }, children: lines(b) }));
  }
  const doc = new Document({
    creator: "ivdr-wiki",
    title: m.title,
    sections: [{
      properties: { page: { size: { orientation: m.landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT } } },
      headers: { default: new Header({ children: [para(`${m.title} — ${m.banner}`, { size: 16 })] }) },
      children,
    }],
  });
  return Packer.toBlob(doc);
}
