import type { Market } from "../../../lib/quest";
import kr from "../../../assets/country/kr.webp";
import eu from "../../../assets/country/eu.webp";
import us from "../../../assets/country/us.webp";
import jp from "../../../assets/country/jp.webp";
import ca from "../../../assets/country/ca.webp";
import au from "../../../assets/country/au.webp";
import br from "../../../assets/country/br.webp";

/** 나라 그림 (1120×480). scripts/country-art.mjs로 3D 장소에서 찍어 만든다. */
export const COUNTRY_ART: Record<Market, string> = { KR: kr, EU: eu, US: us, JP: jp, CA: ca, AU: au, BR: br };
