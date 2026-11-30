// =====================================================================
// src/lib/xlsx.ts
// 최소 xlsx 쓰기 — 새 라이브러리 없이 pizzip으로 OOXML을 직접 만든다.
// 모든 셀은 글자(inlineStr), 첫 행은 굵게, 열 너비 지정, 여러 시트.
// =====================================================================

import PizZip from "pizzip";

export interface XlsxSheet {
  name: string;
  rows: string[][];
  /** 열 너비(글자 수) */
  widths?: number[];
}

const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** XML 특수문자 + XML 1.0에 못 쓰는 제어문자 제거 */
export const xmlEsc = (s: string) =>
  s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** 0 → A, 25 → Z, 26 → AA */
export function colName(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** 시트 이름 규칙: 31자, []:*?/\ 금지, 중복 금지 */
export function safeSheetNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((raw, i) => {
    let base = raw.replace(/[[\]:*?/\\]/g, " ").trim().slice(0, 31) || `Sheet${i + 1}`;
    let name = base;
    for (let k = 2; used.has(name.toLowerCase()); k++) name = `${base.slice(0, 31 - String(k).length - 1)}_${k}`;
    used.add(name.toLowerCase());
    return name;
  });
}

function sheetXml(sh: XlsxSheet): string {
  const cols = sh.widths?.length
    ? `<cols>${sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>`
    : "";
  const rows = sh.rows
    .map((r, ri) => {
      const cells = r
        .map((v, ci) => (v === "" || v == null ? "" : `<c r="${colName(ci)}${ri + 1}" t="inlineStr" s="${ri === 0 ? 1 : 2}"><is><t xml:space="preserve">${xmlEsc(String(v))}</t></is></c>`))
        .join("");
      return `<row r="${ri + 1}">${cells}</row>`;
    })
    .join("");
  const freeze = sh.rows.length > 1 ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${freeze}${cols}<sheetData>${rows}</sheetData></worksheet>`;
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="10"/><name val="Malgun Gothic"/></font><font><b/><sz val="10"/><name val="Malgun Gothic"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8E8E8"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/** 시트들 → xlsx zip (테스트용으로 PizZip을 그대로 돌려준다) */
export function xlsxZip(sheets: XlsxSheet[]): PizZip {
  const names = safeSheetNames(sheets.map((s) => s.name));
  const zip = new PizZip();
  zip.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`);
  zip.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.file("xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${xmlEsc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`);
  zip.file("xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  zip.file("xl/styles.xml", STYLES);
  sheets.forEach((s, i) => zip.file(`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)));
  return zip;
}

export function writeXlsx(sheets: XlsxSheet[]): Blob {
  return xlsxZip(sheets).generate({ type: "blob", mimeType: XLSX_MIME, compression: "DEFLATE" }) as Blob;
}

// ---------------------------------------------------------------------
// 읽기 — 공유 문자열·inlineStr·숫자·논리값. 수식은 저장된 값만 읽는다(계산하지 않음).
// ---------------------------------------------------------------------

export interface ReadSheet { name: string; rows: string[][] }

const unesc = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, "&");

/** <si>·<is> 안의 모든 <t> 글자를 잇는다 (서식이 섞인 rich text 포함, 발음 표기 rPh는 뺀다) */
const textOf = (xml: string) => [...xml.replace(/<rPh[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unesc(m[1])).join("");

/** "AB12" → 27 */
export function colIndex(ref: string): number {
  const letters = ref.match(/^[A-Z]+/i)?.[0].toUpperCase() ?? "A";
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export function readXlsx(data: ArrayBuffer | Uint8Array): ReadSheet[] {
  const zip = new PizZip(data);
  const shared = [...(zip.file("xl/sharedStrings.xml")?.asText() ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));
  const wb = zip.file("xl/workbook.xml")?.asText();
  if (!wb) throw new Error("엑셀(xlsx) 파일이 아니에요");
  const rels = zip.file("xl/_rels/workbook.xml.rels")?.asText() ?? "";
  const target = new Map([...rels.matchAll(/<Relationship\b[^>]*>/g)].map((m) => [m[0].match(/Id="([^"]+)"/)?.[1] ?? "", m[0].match(/Target="([^"]+)"/)?.[1] ?? ""]));
  return [...wb.matchAll(/<sheet\b[^>]*>/g)].map((m, i) => {
    const name = unesc(m[0].match(/name="([^"]*)"/)?.[1] ?? `Sheet${i + 1}`);
    const rid = m[0].match(/r:id="([^"]+)"/)?.[1] ?? "";
    let path = target.get(rid) ?? `worksheets/sheet${i + 1}.xml`;
    path = path.startsWith("/") ? path.slice(1) : `xl/${path}`;
    const xml = zip.file(path)?.asText() ?? "";
    const rows: string[][] = [];
    for (const rm of xml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
      const rIdx = Number(rm[1].match(/r="(\d+)"/)?.[1] ?? rows.length + 1) - 1;
      const row: string[] = [];
      let next = 0;
      for (const cm of rm[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = cm[1];
        const ci = attrs.match(/r="([A-Z]+)\d+"/i) ? colIndex(attrs.match(/r="([A-Z]+)\d+"/i)![1]) : next;
        next = ci + 1;
        const body = cm[2] ?? "";
        const type = attrs.match(/t="([^"]+)"/)?.[1];
        const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
        let val = "";
        if (type === "s") val = shared[Number(v)] ?? "";
        else if (type === "inlineStr") val = textOf(body);
        else if (type === "b") val = v === "1" ? "TRUE" : v === "0" ? "FALSE" : "";
        else if (v != null) val = unesc(v);
        while (row.length < ci) row.push("");
        row[ci] = val;
      }
      while (rows.length < rIdx) rows.push([]);
      rows[rIdx] = row;
    }
    return { name, rows };
  });
}
