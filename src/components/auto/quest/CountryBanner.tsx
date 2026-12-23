import { Link } from "react-router-dom";
import type { Market } from "../../../lib/quest";
import { COUNTRY_ART } from "./countryArt";

/** 용사가 왼쪽에 선 그림 — 버튼을 오른쪽에 둔다 */
const HERO_LEFT: Market[] = ["US", "JP", "AU"];

/** 국가별 인증 화면 맨 위 그림 — 누르면 퀘스트 지도의 그 나라로 간다. */
export function CountryBanner({ market, name }: { market: Market; name: string }) {
  return (
    <Link to={`/auto/quest?at=${market}`} className="relative block overflow-hidden rounded-[var(--r-lg)]" style={{ marginTop: "var(--s-2)" }}>
      <img src={COUNTRY_ART[market]} alt={`${name} 인증 관문 그림`} width={1120} height={480} className="block w-full" style={{ height: "clamp(150px, 24vw, 250px)", objectFit: "cover", objectPosition: "50% 42%" }} />
      <span className="absolute font-bold" style={{ [HERO_LEFT.includes(market) ? "right" : "left"]: 12, bottom: 12, minHeight: 40, display: "inline-flex", alignItems: "center", padding: "0 16px", borderRadius: 12, background: "#fffbfe", color: "#4b3b63", fontSize: "var(--t-sm)", boxShadow: "0 3px 0 #4b3b632b" }}>
        퀘스트 지도에서 보기
      </span>
    </Link>
  );
}
