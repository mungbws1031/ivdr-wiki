// =====================================================================
// src/lib/reports/model.ts
// 제출용 보고서의 공통 모양 — 순수 데이터(문서 라이브러리와 무관).
// docx·xlsx·회사 양식 채우기가 모두 이 모델을 그린다.
// =====================================================================

import type { EvidenceTag } from "../evidence";

export interface ReportTable {
  head: string[];
  rows: string[][];
  /** 열 너비 비율(합이 100이 아니어도 된다) */
  widths?: number[];
}

export interface ReportSection {
  heading: string;
  paras?: string[];
  bullets?: string[];
  table?: ReportTable;
}

export interface ReportModel {
  /** 파일 이름에 쓰는 짧은 영문 id */
  id: string;
  title: string;
  /** 제품명 · 날짜 */
  subtitle: string;
  /** 맨 위 "검토 전 초안 — 근거 확정 n%" */
  banner: string;
  landscape: boolean;
  sections: ReportSection[];
}

/** 근거 원장 태그 이름 (evidence.ts TAG_META와 같은 말) */
export const TAG_LABEL: Record<EvidenceTag, string> = {
  input: "입력", estimated: "추정", rule: "규칙", assumed: "가정", missing: "누락",
};

/** 근거 확정 비율 = (입력 + 규칙) ÷ 전체 — 문서 화면 근거 원장과 같은 식 */
export function confirmedPct(tags: EvidenceTag[]): number {
  if (!tags.length) return 0;
  return Math.round((tags.filter((t) => t === "input" || t === "rule").length / tags.length) * 100);
}

export const draftBanner = (pct: number) => `검토 전 초안 — 근거 확정 ${pct}% · 자동 연결은 후보이며 사람이 검토해 확정합니다`;

/** 사람이 채울 칸 */
export const BLANK = "[____]";
