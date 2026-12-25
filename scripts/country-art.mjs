// 나라 그림(src/assets/country/*.webp)을 다시 만든다 — 3D 장소(quest/places.ts)를 고친 뒤 실행.
//   npx vite --port 4188 &   그리고   node scripts/country-art.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? "/opt/node22/lib/node_modules/")("playwright");
const b = await chromium.launch({ args: ["--no-proxy-server", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage();
p.on("pageerror", (e) => console.error(String(e)));
await p.goto("http://127.0.0.1:4188/tools/country-art.html");
await p.waitForFunction("window.ready");
for (const id of ["KR", "EU", "US", "JP", "CA", "AU", "BR"]) {
  const url = await p.evaluate((x) => window.shot(x, 1120, 480), id);
  const buf = Buffer.from(url.split(",")[1], "base64");
  writeFileSync(new URL(`../src/assets/country/${id.toLowerCase()}.webp`, import.meta.url), buf);
  console.log(id, buf.length);
}
await b.close();
