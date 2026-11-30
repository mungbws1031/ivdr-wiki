// =====================================================================
// src/lib/tableFiles.ts
// 가져오기용 표 읽기 — CSV(UTF-8·BOM·따옴표·줄바꿈)와 Word(.docx) 안의 표.
// 엑셀은 lib/xlsx의 readXlsx. 값은 그대로 읽고 고치지 않는다.
// =====================================================================

import PizZip from "pizzip";
import type { ReadSheet } from "./xlsx";

/** RFC 4180 CSV. 구분자는 첫 줄에서 , ; 탭 중 많은 것 */
export function parseCsv(text: string): string[][] {
  const t = text.replace(/^﻿/, "");
  const first = t.split(/\r?\n/, 1)[0] ?? "";
  const count = (c: string) => first.split(c).length - 1;
  const sep = [",", ";", "\t"].reduce((a, b) => (count(b) > count(a) ? b : a), ",");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"') {
        if (t[i + 1] === '"') { cell += '"'; i++; } else q = false;
      } else cell += ch;
    } else if (ch === '"' && cell === "") q = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const unesc = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** 문단 하나의 글자 (줄바꿈 w:br, 탭 w:tab 포함) */
const paraText = (p: string) =>
  [...p.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:br\b[^>]*\/>|<w:tab\/>/g)].map((m) => (m[1] != null ? unesc(m[1]) : m[0].startsWith("<w:br") ? "\n" : "\t")).join("");

/** 바깥쪽 표만 (표 안의 표는 칸 글자로 합친다) */
function topLevelTables(xml: string): string[] {
  const out: string[] = [];
  const re = /<w:tbl>|<\/w:tbl>/g;
  let depth = 0;
  let start = 0;
  for (const m of xml.matchAll(re)) {
    if (m[0] === "<w:tbl>") { if (depth === 0) start = m.index!; depth++; }
    else { depth--; if (depth === 0) out.push(xml.slice(start, m.index! + m[0].length)); }
  }
  return out;
}

export function readDocxTables(data: ArrayBuffer | Uint8Array): ReadSheet[] {
  const zip = new PizZip(data);
  const xml = zip.file("word/document.xml")?.asText();
  if (!xml) throw new Error("Word(docx) 파일이 아니에요");
  return topLevelTables(xml).map((tbl, i) => ({
    name: `표 ${i + 1}`,
    rows: [...tbl.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)].map((tr) =>
      [...tr[0].matchAll(/<w:tc>([\s\S]*?)<\/w:tc>/g)].map((tc) => [...tc[1].matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((p) => paraText(p[0])).join("\n").trim()),
    ),
  }));
}

/** 파일 이름으로 읽기 방식 고르기 */
export async function readTableFile(file: { name: string; arrayBuffer(): Promise<ArrayBuffer>; text(): Promise<string> }): Promise<ReadSheet[]> {
  const n = file.name.toLowerCase();
  if (n.endsWith(".csv") || n.endsWith(".tsv") || n.endsWith(".txt")) return [{ name: file.name, rows: parseCsv(await file.text()) }];
  if (n.endsWith(".xlsx") || n.endsWith(".xlsm")) {
    const { readXlsx } = await import("./xlsx");
    return readXlsx(await file.arrayBuffer());
  }
  if (n.endsWith(".docx")) return readDocxTables(await file.arrayBuffer());
  if (n.endsWith(".xls") || n.endsWith(".doc")) throw new Error("예전 형식(.xls·.doc)은 못 읽어요. 엑셀·워드에서 .xlsx·.docx로 저장한 뒤 올려 주세요");
  throw new Error("CSV·엑셀(.xlsx)·워드(.docx) 파일만 읽을 수 있어요");
}
