// =====================================================================
// src/data/spec/types.ts
// 제품 스펙 — 자동작성 툴의 단일 입력. 규칙 엔진·실험계획·문서 채움이 모두 이걸 읽는다.
// null = "모름/나중에". 추측하지 않고 그대로 "사람이 할 일"로 넘긴다.
// DOM 의존 금지 (서버 함수도 import 할 예정).
// =====================================================================

export type Maybe<T> = T | null;

export type ProductType = "reagent-kit" | "instrument" | "software" | "accessory";
/** 제품 형태 — 스틱만 / 스틱+리더기 / 개인용 일체형 기기 / POCT 기기 / 병원·검사실 대형 장비 */
export type FormFactor = "strip-only" | "strip-reader" | "personal-device" | "poct" | "lab-analyzer";
export type Material = "plastic" | "paper-membrane" | "glass" | "metal" | "electronics" | "other";
export type Currency = "KRW" | "USD" | "EUR";
export type SalesChannel = "online" | "pharmacy" | "hospital" | "b2b" | "other";
export interface Competitor { name: string; company: string; price: number | null; cert: string; diff: string; source: string }

/** 분석물 종류 — IVDR Rule 4(a) 자가검사 예외 품목(LH·hCG·콜레스테롤·소변 일반, 포도당은 소변일 때만)과 기타 */
export type AnalytePreset = "LH" | "hCG" | "glucose" | "cholesterol" | "urine-cells" | "other";
export type SpecimenType = "urine" | "capillary-blood" | "venous-blood" | "saliva" | "swab" | "other";
export type ResultKind = "qualitative" | "semi-quantitative" | "quantitative";
export type Readout = "visual" | "reader" | "app";
/** 검사 방식 — 작동 원리·판독 규칙 초안이 이걸로 갈린다 */
export type AssayMethod = "lateral-flow" | "fluorescence" | "electrochemical" | "molecular" | "other";
export type UserType = "lay" | "professional" | "both";
export type Environment = "home" | "near-patient" | "lab";
export type Destination = "KR" | "EU" | "US" | "JP" | "SEA" | "ME" | "AU" | "other";
export type ShipMode = "parcel" | "air" | "road";
export type OuterMaterial = "corrugated" | "plastic" | "mixed";
/** EU MDR 소프트웨어 — Rule 11의 두 갈래(결정 정보 / 생리 과정 감시)와 그 밖 */
export type MdrSwPurpose = "decision" | "monitor" | "other";
/** Rule 11 결정 정보 SW — 그 결정이 미칠 수 있는 영향 */
export type MdrDecisionImpact = "death-irreversible" | "serious-surgery" | "other";

export interface KitComponent {
  name: string;
  qtyPerKit: Maybe<number>;
  isReagent: boolean;
}

export interface ProductSpec {
  schemaVersion: 1;
  identity: {
    productName: Maybe<string>;
    model: Maybe<string>;
    manufacturerName: Maybe<string>;
    manufacturerCountry: Maybe<string>;
    manufacturerIsEU: Maybe<boolean>;
    basicUdiDi: Maybe<string>;
  };
  productType: Maybe<ProductType>;
  formFactor: Maybe<FormFactor>;
  materials: Maybe<Material[]>;
  analyte: {
    preset: Maybe<AnalytePreset>;
    name: Maybe<string>;
    cutoffValue: Maybe<number>;
    cutoffUnit: Maybe<string>;
  };
  specimen: Maybe<SpecimenType>;
  result: {
    kind: Maybe<ResultKind>;
    readout: Maybe<Readout>;
  };
  assay: {
    method: Maybe<AssayMethod>;
  };
  user: Maybe<UserType>;
  environment: Maybe<Environment>;
  intendedPurpose: {
    clinicalDecision: Maybe<string>;
    targetPopulation: Maybe<string>;
    outOfScope: Maybe<string>;
  };
  /** Annex VIII Rule 1~3 판단용 — 하나라도 미답이면 분류는 잠정(provisional). */
  rule1to3Flags: {
    transmissibleAgent: Maybe<boolean>;
    bloodGrouping: Maybe<boolean>;
    tissueTyping: Maybe<boolean>;
    geneticTesting: Maybe<boolean>;
    cancerScreening: Maybe<boolean>;
    companionDiagnostic: Maybe<boolean>;
    congenitalScreening: Maybe<boolean>;
    lifeThreatening: Maybe<boolean>;
  };
  sterile: Maybe<boolean>;
  software: {
    hasApp: Maybe<boolean>;
    isMdsw: Maybe<boolean>;
  };
  /** 받아야 할 제품 인증(출시 시장) — 스펙 화면 첫 질문 */
  markets: Maybe<string[]>;
  qmsCerts: Maybe<string[]>;
  /** 식약처 체외진단의료기기 등급 (사람이 품목 분류로 확인) */
  krGrade: Maybe<"1" | "2" | "3" | "4">;
  /** FDA 제품 코드 (분류 데이터베이스에서 사람이 확인한 값, 예: LCX) */
  usProductCode: Maybe<string>;
  storage: {
    tempMinC: Maybe<number>;
    tempMaxC: Maybe<number>;
    shelfLifeMonths: Maybe<number>;
    openedStabilityMin: Maybe<number>;
  };
  kitComponents: KitComponent[];
  referenceMethod: {
    name: Maybe<string>;
    ceMarked: Maybe<boolean>;
    lab: Maybe<string>;
  };
  targets: {
    sensitivity: Maybe<number>; // %
    specificity: Maybe<number>; // %
    confidence: Maybe<number>; // %
    lots: Maybe<number>;
  };
  /** 시장성 — /auto/market 에서만 입력. 사람이 출처와 함께 넣는 값. 분류(specHash)에는 영향 없음. */
  market: {
    currency: Maybe<Currency>;
    year: Maybe<number>;
    /** 전체 시장(TAM)·목표 시장(SAM) — 단위: 백만 (currency) */
    tam: Maybe<number>;
    tamSource: Maybe<string>;
    sam: Maybe<number>;
    samSource: Maybe<string>;
    /** 목표 점유율 % — 회사가 정하는 값 */
    sharePct: Maybe<number>;
    /** 목표 소비자 가격 — 단위: currency (1개 기준) */
    price: Maybe<number>;
    channels: Maybe<SalesChannel[]>;
    target: Maybe<string>;
    differentiator: Maybe<string>;
    competitors: Competitor[];
  };
  /** EU MDR 소프트웨어 판정 — /auto/mdr 에서만 입력. IVDR 분류(specHash)에는 영향 없음. */
  mdr: {
    /** 하드웨어와 별개로 동작하는 독립 소프트웨어인가 */
    standalone: Maybe<boolean>;
    /** 하드웨어 기기를 구동하거나 기기 사용에 영향을 주나 (Annex VIII 3.3) */
    drivesDevice: Maybe<boolean>;
    /** 인체 유래 검체를 검사해 얻은 정보만 다루나 (그렇다면 IVDR 대상일 수 있음) */
    specimenInfo: Maybe<boolean>;
    purpose: Maybe<MdrSwPurpose>;
    decisionImpact: Maybe<MdrDecisionImpact>;
    /** 생명 징후를 감시하고, 그 변화가 환자에게 즉각 위험이 될 수 있나 */
    vitalImmediateDanger: Maybe<boolean>;
  };
  /** 운송·포장 — /auto/transport 에서만 입력. 분류(specHash)에는 영향 없음. */
  /** 제품 기획 — 개발 시작일·목표 판매일(YYYY-MM-DD), 사람이 고친 항목별 기간(개월) */
  plan: {
    startDate: Maybe<string>;
    launchDate: Maybe<string>;
    durations: Maybe<Record<string, number>>;
  };
  transport: {
    destinations: Maybe<Destination[]>;
    modes: Maybe<ShipMode[]>;
    lengthCm: Maybe<number>;
    widthCm: Maybe<number>;
    heightCm: Maybe<number>;
    grossWeightKg: Maybe<number>;
    kitsPerShipper: Maybe<number>;
    liquidReagent: Maybe<boolean>;
    dangerousGoods: Maybe<boolean>; // SDS 14항 기준 운송 위험물 해당 여부
    primaryPlastic: Maybe<boolean>; // 1차 포장(파우치)에 플라스틱이 들어가는지
    outerMaterial: Maybe<OuterMaterial>;
  };
  /** 1차 포장(파우치) — 포장 밸리데이션 판정에 쓴다. 분류(specHash)에는 영향 없음. */
  packaging: {
    sealedPouch: Maybe<boolean>;
    porousSide: Maybe<boolean>; // 종이·부직포처럼 공기가 통하는 면
    transparentSide: Maybe<boolean>; // 밀봉 부위가 보이는 투명한 면
    moistureSensitive: Maybe<boolean>;
  };
  meta: {
    updatedAt: string | null;
  };
}
