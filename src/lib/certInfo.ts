// =====================================================================
// src/lib/certInfo.ts
// 안내소 — 나라별 대표 인증이 어떻게 결정되고, 규정이 얼마나 자주 바뀌는지.
// 출처에서 확인한 내용만 적는다. 대부분의 나라는 규정 개정 주기가 정해져 있지 않으므로
// 정해진 주기가 있는 것(fixed)과 수시로 바뀌는 것을 구분해 보여 준다.
// 확인 못 한 것은 missing에 그대로 적는다.
// =====================================================================

import type { Market } from "./quest";

export type CertKey = Market | "MDSAP";
export const CERT_KEYS: CertKey[] = ["KR", "EU", "US", "JP", "CA", "AU", "BR", "MDSAP"];

export interface CertSource {
  title: string;
  url: string;
  /** official: 정부·기관·표준기구 · second: 그 밖의 2차 자료 */
  kind: "official" | "second";
}

export interface CertInfo {
  /** 탭 이름 */
  tab: string;
  cert: string;
  agency: string;
  /** 등급·인증이 결정되는 방식 */
  decide: string[];
  /** 등급별로 누가 허락하는가 */
  levels: { grade: string; who: string }[];
  /** 규정 자체가 바뀌는 주기. fixed면 정해진 주기가 있음 */
  rule: { cycle: string; fixed: boolean; lines: string[] };
  /** 인증을 받은 뒤 회사가 챙길 주기 */
  keep: { cycle: string; what: string }[];
  /** 확인하지 못한 것 */
  missing?: string;
  sources: CertSource[];
}

/** 모든 출처를 확인한 날 */
export const CERT_CHECKED = "2026-12-24";

export const CERT_INFO: Record<CertKey, CertInfo> = {
  KR: {
    tab: "한국", cert: "식약처 허가·인증·신고", agency: "식품의약품안전처(식약처), 한국의료기기안전정보원",
    decide: [
      "식약처가 품목마다 1~4등급을 정해 홈페이지에 올려요. 회사가 마음대로 고르는 것이 아니에요.",
      "무엇에 쓰는지, 결과가 틀렸을 때 개인과 여러 사람의 건강에 얼마나 위험한지를 보고 정해요.",
    ],
    levels: [
      { grade: "1등급", who: "신고 (안전정보원)" },
      { grade: "2등급", who: "인증이 기본 (안전정보원)" },
      { grade: "3·4등급", who: "허가 (식약처)" },
    ],
    rule: {
      cycle: "정해진 주기 없이 수시로", fixed: false,
      lines: [
        "체외진단의료기기법 시행규칙은 2020년 5월에 생긴 뒤 2026년 9월까지 7번 바뀌었어요. 거의 해마다 한 번꼴이에요.",
        "품목과 등급을 정한 고시도 따로 바뀌어요. 2026년 6월 30일에는 자가검사용 품목이 새로 들어갔어요.",
      ],
    },
    keep: [
      { cycle: "5년마다", what: "허가·인증·신고 갱신" },
      { cycle: "3년마다", what: "제조·품질관리(GMP) 정기심사" },
    ],
    missing: "GMP 정기심사가 1등급에도 필요한지는 확인하지 못했어요.",
    sources: [
      { title: "체외진단의료기기법 시행규칙 (네플라)", url: "https://www.nepla.ai/law/%EC%B2%B4%EC%99%B8%EC%A7%84%EB%8B%A8%EC%9D%98%EB%A3%8C%EA%B8%B0%EA%B8%B0%EB%B2%95-%EC%8B%9C%ED%96%89%EA%B7%9C%EC%B9%99", kind: "second" },
      { title: "의료기기법 제49조 갱신 (로플레이어)", url: "https://lawplayer.com/kr/article/009514/004900", kind: "second" },
      { title: "갱신제 안내 기사 (뉴스더보이스)", url: "https://www.newsthevoice.com/news/articleView.html?idxno=42392", kind: "second" },
      { title: "GMP 심사 안내 (KOTHEA)", url: "http://kothea.or.kr/gmp-1", kind: "second" },
    ],
  },
  EU: {
    tab: "유럽", cert: "CE 마크 (IVDR)", agency: "인증기관(Notified Body), 각 나라 담당 기관",
    decide: [
      "회사가 사용 목적을 바탕으로 IVDR 부속서 VIII의 분류 규칙을 적용해 A~D 클래스를 정해요.",
      "인증기관이 문서와 품질 시스템을 심사해요. 회사와 인증기관의 의견이 다르면 나라의 담당 기관이 결정해요.",
    ],
    levels: [
      { grade: "A (멸균 아님)", who: "회사가 스스로 적합하다고 선언" },
      { grade: "A (멸균)", who: "멸균 부분만 인증기관 심사" },
      { grade: "B·C·D", who: "인증기관 심사 (D가 가장 꼼꼼함)" },
    ],
    rule: {
      cycle: "정해진 주기 없이 수시로", fixed: false,
      lines: [
        "옛 규정에서 IVDR로 옮겨 가는 기간이 2022년과 2024년에 두 번 늘어났어요.",
        "지금 큰 개정을 논의하고 있어요. 2025년 12월에 안이 나왔고, 2026년 12월에 이사회와 의회가 각자 입장을 정했어요. 아직 법이 아니라서 지금 규정을 그대로 따라야 해요.",
        "이 안에는 5년마다 인증서를 다시 받는 제도를 크게 줄이는 내용이 있어요. 첫 협상은 2027년 1월 13일로 잡혀 있어요.",
      ],
    },
    keep: [
      { cycle: "최대 5년", what: "인증서 유효기간. 다시 심사받아 연장해요" },
      { cycle: "5년에 한 번 이상", what: "인증기관의 불시 심사" },
    ],
    sources: [
      { title: "IVDR 제47·51조 (legislation.gov.uk, 2017년 원문)", url: "https://legislation.gov.uk/eur/2017/746/chapter/V/adopted/data.pdf", kind: "official" },
      { title: "IVDR 제48조 (legislation.gov.uk, 2017년 원문)", url: "https://legislation.gov.uk/eur/2017/746/article/48/adopted", kind: "official" },
      { title: "전환 기간 안내 (유럽 집행위원회)", url: "https://health.ec.europa.eu/medical-devices-vitro-diagnostics/transitional-provisions_en", kind: "official" },
      { title: "개정안 COM(2025) 1023 (EUR-Lex)", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A52025PC1023", kind: "official" },
      { title: "2026년 12월 개정 진행 상황 (DSV)", url: "https://dsv-europa.de/en/news/2026/12/mdr.html", kind: "second" },
      { title: "불시 심사 안내 (TÜV SÜD)", url: "https://www.tuvsud.com/en/industries/healthcare-and-medical-devices/medical-devices-and-ivd/medical-device-market-approval-and-certification/unannounced-audits", kind: "second" },
    ],
  },
  US: {
    tab: "미국", cert: "FDA 510(k)·De Novo·PMA", agency: "FDA(미국 식품의약국)",
    decide: [
      "FDA가 위험한 정도와 안전을 지키는 데 필요한 관리 수준을 보고 Class I, II, III로 나눠요.",
      "비슷한 제품이 이미 팔리고 있으면 그 제품과 견주어 보여 줘요. 처음 나온 제품은 Class III에서 시작하고, 위험이 낮거나 중간이면 De Novo로 Class I·II를 신청할 수 있어요.",
    ],
    levels: [
      { grade: "Class I·II", who: "510(k)가 필요하면 FDA의 동등성 확인을 받은 뒤 판매" },
      { grade: "새로운 저·중위험", who: "De Novo (FDA)" },
      { grade: "Class III", who: "PMA (FDA)" },
    ],
    rule: {
      cycle: "법은 5년 단위, 규칙은 수시로", fixed: true,
      lines: [
        "FDA 심사 수수료 법(MDUFA)은 회계연도 5년 단위로 다시 정해요. 지금 것은 2027년 9월 30일에 끝나고, 2028~2032 회계연도 내용을 준비하고 있어요.",
        "나머지 규칙은 정해진 주기가 없어요. 2026년 2월 2일부터는 품질 규정이 ISO 13485를 바탕으로 한 QMSR로 바뀌었어요.",
        "제품 등급도 새로운 정보가 나오면 FDA가 다시 나눌 수 있어요.",
      ],
    },
    keep: [{ cycle: "해마다 10~12월", what: "FDA 등록 정보 확인" }],
    sources: [
      { title: "의료기기 규제 개요 (FDA)", url: "https://www.fda.gov/medical-devices/device-advice-comprehensive-regulatory-assistance/overview-device-regulation", kind: "official" },
      { title: "등급 분류와 재분류 (FDA)", url: "https://www.fda.gov/about-fda/cdrh-transparency/overview-medical-device-classification-and-reclassification", kind: "official" },
      { title: "MDUFA 재승인 공개회의 (FDA)", url: "https://www.fda.gov/medical-devices/medical-devices-news-and-events/register-fdas-public-meeting-reauthorization-medical-device-user-fee-amendments-08052026", kind: "official" },
      { title: "QMSR 안내 (FDA)", url: "https://www.fda.gov/medical-devices/postmarket-requirements-devices/quality-management-system-regulation-qmsr", kind: "official" },
    ],
  },
  JP: {
    tab: "일본", cert: "약기법 신고·인증·승인", agency: "후생노동성, PMDA, 등록 인증기관",
    decide: [
      "위험이 낮은 순서로 Class I부터 IV까지 나눠요.",
      "Class II·III은 정해진 인증 기준이 있으면 등록 인증기관이, 없으면 후생노동성이 결정해요.",
    ],
    levels: [
      { grade: "Class I", who: "PMDA에 신고" },
      { grade: "Class II·III", who: "기준 있으면 등록 인증기관, 없으면 후생노동성" },
      { grade: "Class IV", who: "후생노동성 승인" },
    ],
    rule: {
      cycle: "법을 약 5년마다 검토", fixed: true,
      lines: [
        "2019년 개정 때 시행 후 5년쯤에 다시 검토하기로 법에 적어 두었어요.",
        "그 검토로 2025년 5월에 개정됐고, 2025년 11월부터 2028년 5월까지 나누어 시행돼요.",
      ],
    },
    keep: [],
    missing: "인증을 받은 뒤 갱신하는 주기는 확인하지 못해 적지 않았어요.",
    sources: [
      { title: "의료기기 규제 (PMDA)", url: "https://www.pmda.go.jp/english/review-services/reviews/0004.html", kind: "official" },
      { title: "2025년 약기법 개정 해설 (Nishimura & Asahi)", url: "https://www.nishimura.com/sites/default/files/newsletters/file/lifesciences_healthcare_251023_en.pdf", kind: "second" },
    ],
  },
  CA: {
    tab: "캐나다", cert: "의료기기 허가 (MDL)", agency: "Health Canada(캐나다 보건부)",
    decide: [
      "의료기기 규정(SOR/98-282)의 분류 규칙에 따라 Class I부터 IV까지 나눠요. IV가 가장 위험해요.",
      "Class II부터는 품질 시스템 인증서가 필요하고, 제조사가 허가를 받아야 팔 수 있어요.",
    ],
    levels: [
      { grade: "Class I", who: "제품 허가(MDL) 대상 아님" },
      { grade: "Class II·III·IV", who: "Health Canada 허가" },
    ],
    rule: {
      cycle: "정해진 주기 없이 수시로", fixed: false,
      lines: ["규정은 필요할 때 바뀌어요. 확인한 판에서는 마지막 개정이 2026년 6월 17일이에요."],
    },
    keep: [{ cycle: "해마다 11월 1일 전", what: "허가 유지를 위한 연간 신고서 제출" }],
    missing: "Class I에 필요한 다른 의무는 여기에 적지 않았어요. 원문을 확인해 주세요.",
    sources: [{ title: "Medical Devices Regulations (캐나다 법무부)", url: "https://laws-lois.justice.gc.ca/eng/regulations/sor-98-282/fulltext.html", kind: "official" }],
  },
  AU: {
    tab: "호주", cert: "ARTG 등재", agency: "TGA(호주 의약품·의료기기 기관)",
    decide: [
      "제조사가 정한 사용 목적을 바탕으로 진단기기를 Class 1부터 4까지 나눠요. 개인과 여러 사람의 건강에 얼마나 위험한지를 봐요.",
      "TGA가 신청을 살펴 의료기기 명부(ARTG)에 올릴지 결정해요. Class 3·4, 자가검사, 현장검사는 꼭 자세히 심사해요.",
    ],
    levels: [
      { grade: "Class 1", who: "건강 위험이 없거나 낮음" },
      { grade: "Class 2", who: "개인 위험 중간 또는 여러 사람 위험 낮음" },
      { grade: "Class 3", who: "개인 위험 높음 또는 여러 사람 위험 중간" },
      { grade: "Class 4", who: "여러 사람 위험 높음" },
    ],
    rule: {
      cycle: "정해진 주기 없이 수시로", fixed: false,
      lines: [
        "의료기기 규정은 2026년 9월에도 바뀌었고, 일부는 11월 1일부터 시행됐어요.",
        "진단기기 분류 규칙을 바꾸는 안도 있어요. 확인한 자료에서는 정부 승인을 받는 단계였어요.",
      ],
    },
    keep: [{ cycle: "해마다 (7월~다음 해 6월)", what: "ARTG 등재 유지 비용" }],
    sources: [
      { title: "진단기기 분류하기 (TGA)", url: "https://www.tga.gov.au/resources/resource/guidance/classification-ivd-medical-devices/classifying-ivds", kind: "official" },
      { title: "진단기기 제도 변화 (TGA, 2026-07)", url: "https://www.tga.gov.au/sites/default/files/2026-07/in-vitro-diagnostic-ivd-medical-device-reforms-and-processes.pdf", kind: "official" },
      { title: "비용 요약 (TGA, 2026-07)", url: "https://www.tga.gov.au/sites/default/files/2026-06/fees-charges-summary-1-july-2026.pdf", kind: "official" },
      { title: "2026년 9월 개정 설명서 (호주 법령)", url: "https://www.legislation.gov.au/F2026L01167/asmade/2026-09-07/es/original/epub/OEBPS/document_1/document_1.html", kind: "official" },
    ],
  },
  BR: {
    tab: "브라질", cert: "ANVISA 신고·등록", agency: "ANVISA(브라질 위생감시청)",
    decide: [
      "사용 목적과 위험에 따라 Class I부터 IV까지 나눠요. 진단기기는 RDC 830/2023을 따라요.",
      "규칙이 여러 개 걸리거나 목적이 여러 개면 더 높은 등급을 써요.",
    ],
    levels: [
      { grade: "Class I·II", who: "신고 (ANVISA)" },
      { grade: "Class III·IV", who: "등록 (ANVISA, 더 자세히 심사)" },
    ],
    rule: {
      cycle: "2년짜리 규제 계획", fixed: true,
      lines: [
        "ANVISA는 새로 만들거나 고칠 규정을 2년짜리 계획으로 미리 알려요. 지금 계획은 2026~2027년이에요.",
        "계획에 올랐다고 꼭 그때 바뀌는 것은 아니에요. 지금의 진단기기 규정은 2024년 6월부터 시행됐어요.",
      ],
    },
    keep: [
      { cycle: "10년마다", what: "Class III·IV 등록 갱신" },
      { cycle: "만료 없음", what: "Class I·II 신고. 취소될 수는 있어요" },
    ],
    sources: [
      { title: "의료기기 안내 (ANVISA)", url: "https://www.gov.br/anvisa/en/regulation-of-products/medical-devices", kind: "official" },
      { title: "RDC 830/2023 (Lex)", url: "https://www.lex.com.br/resolucao-anvisa-no-830-de-6-de-dezembro-de-2023/", kind: "second" },
      { title: "규제 계획 2026~2027 해설 (Pure Global)", url: "https://www.pureglobal.com/pt/news/brazil-anvisa-regulatory-agenda-2026-2027.md", kind: "second" },
    ],
  },
  MDSAP: {
    tab: "MDSAP", cert: "MDSAP·ISO 13485 (품질 시스템)", agency: "심사기관. 호주·브라질·캐나다·일본·미국이 함께 씀",
    decide: [
      "제품이 아니라 회사의 품질 시스템을 심사해요. 이것만으로 제품을 팔 수 있는 것은 아니에요.",
      "ISO 13485에 다섯 나라의 요구사항을 더해 한 번에 심사해요. 결과를 어떻게 쓰는지는 나라마다 달라요.",
    ],
    levels: [
      { grade: "첫해", who: "전체 심사 (1단계, 2단계)" },
      { grade: "그다음 2년", who: "해마다 일부를 보는 사후 심사" },
      { grade: "3년째", who: "전체 재심사" },
    ],
    rule: {
      cycle: "ISO 표준은 5년마다 검토", fixed: true,
      lines: [
        "ISO 13485:2016은 2025년에 검토했고, 내용을 바꾸지 않고 그대로 쓰기로 했어요.",
        "MDSAP 심사 문서는 따로 바뀌어요. 확인한 심사 방법 문서는 2024년 8월 6일 판이에요.",
      ],
    },
    keep: [{ cycle: "3년 주기", what: "MDSAP 심사. 그 사이 해마다 사후 심사" }],
    sources: [
      { title: "MDSAP 심사 방법 AU P0002 (FDA)", url: "https://fda.gov/media/166672/download", kind: "official" },
      { title: "ISO 13485:2016 (ISO)", url: "https://www.iso.org/standard/59752.html?browse=ics", kind: "official" },
    ],
  },
};
