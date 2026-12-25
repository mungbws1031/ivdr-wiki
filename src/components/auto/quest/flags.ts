import * as THREE from "three";
import type { Market } from "../../../lib/quest";
import { painted, starPts } from "./kit";

type C = CanvasRenderingContext2D;
const star = (c: C, x: number, y: number, R: number, n = 5, r = R * 0.4) => {
  c.beginPath();
  starPts(R, r, n).forEach(([a, b], i) => (i ? c.lineTo(x + a, y - b) : c.moveTo(x + a, y - b)));
  c.fill();
};
/** 단풍잎 외곽 (반지름 1) */
export const MAPLE: [number, number][] = (() => {
  const h: [number, number][] = [[0, 1], [0.17, 0.67], [0.37, 0.77], [0.27, 0.25], [0.5, 0.5], [0.56, 0.37], [0.86, 0.43], [0.76, 0.13], [0.9, 0.06], [0.42, -0.34], [0.48, -0.5], [0.05, -0.43], [0.05, -1]];
  return [...h, ...h.slice(1).reverse().map(([x, y]) => [-x, y] as [number, number])];
})();

export const FLAG: Record<Market, (c: C, W: number, H: number) => void> = {
  KR(c, W, H) {
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    const D = H / 2, R = D / 2, t = Math.atan2(2, 3);
    c.translate(W / 2, H / 2);
    c.save(); c.rotate(t);
    c.fillStyle = "#cd2e3a"; c.beginPath(); c.arc(0, 0, R, Math.PI, 0); c.fill();
    c.fillStyle = "#0047a0"; c.beginPath(); c.arc(0, 0, R, 0, Math.PI); c.fill();
    c.fillStyle = "#cd2e3a"; c.beginPath(); c.arc(-R / 2, 0, R / 2, 0, 7); c.fill();
    c.fillStyle = "#0047a0"; c.beginPath(); c.arc(R / 2, 0, R / 2, 0, 7); c.fill();
    c.restore();
    c.fillStyle = "#111";
    // 건(왼쪽 위)·곤(오른쪽 아래)·감(오른쪽 위)·리(왼쪽 아래). 1 = 이어진 획 (바깥→안)
    const tri = (rot: number, side: number, bars: number[]) => {
      c.save(); c.rotate(rot);
      bars.forEach((b, i) => {
        const x = side * ((11 * D) / 12 + (1 - i) * (D / 8)) - D / 24;
        if (b) c.fillRect(x, -D / 4, D / 12, D / 2);
        else { c.fillRect(x, -D / 4, D / 12, D / 4 - D / 48); c.fillRect(x, D / 48, D / 12, D / 4 - D / 48); }
      });
      c.restore();
    };
    tri(t, -1, [1, 1, 1]); tri(t, 1, [0, 0, 0]); tri(-t, 1, [0, 1, 0]); tri(-t, -1, [1, 0, 1]);
  },
  EU(c, W, H) {
    c.fillStyle = "#1f4aa8"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#ffd617";
    for (let i = 0; i < 12; i++) star(c, W / 2 + Math.sin((i * Math.PI) / 6) * H * 0.33, H / 2 - Math.cos((i * Math.PI) / 6) * H * 0.33, H * 0.065);
  },
  US(c, W, H) {
    for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? "#fff" : "#c8313e"; c.fillRect(0, (i * H) / 13, W, H / 13 + 1); }
    c.fillStyle = "#35457d"; c.fillRect(0, 0, W * 0.4, (H * 7) / 13);
    c.fillStyle = "#fff";
    for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) star(c, (W * 0.4 * (k * 2 + (r % 2) + 1)) / 12, (((H * 7) / 13) * (r + 1)) / 10, H * 0.026);
  },
  JP(c, W, H) {
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#d02a45"; c.beginPath(); c.arc(W / 2, H / 2, H * 0.3, 0, 7); c.fill();
  },
  CA(c, W, H) {
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#d8322f"; c.fillRect(0, 0, W / 4, H); c.fillRect(W * 0.75, 0, W / 4, H);
    c.beginPath(); MAPLE.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](W / 2 + x * H * 0.36, H / 2 - y * H * 0.36)); c.fill();
  },
  AU(c, W, H) {
    c.fillStyle = "#1c3f94"; c.fillRect(0, 0, W, H);
    const w = W / 2, h = H / 2;
    c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
    const ln = (a: number[], col: string, t: number) => { c.strokeStyle = col; c.lineWidth = t; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[2], a[3]); c.stroke(); };
    ln([0, 0, w, h], "#fff", h * 0.2); ln([0, h, w, 0], "#fff", h * 0.2); ln([0, 0, w, h], "#d8322f", h * 0.07); ln([0, h, w, 0], "#d8322f", h * 0.07);
    ln([w / 2, 0, w / 2, h], "#fff", h * 0.33); ln([0, h / 2, w, h / 2], "#fff", h * 0.33); ln([w / 2, 0, w / 2, h], "#d8322f", h * 0.2); ln([0, h / 2, w, h / 2], "#d8322f", h * 0.2);
    c.restore();
    c.fillStyle = "#fff";
    star(c, W / 4, H * 0.76, H * 0.14, 7, H * 0.065);
    for (const [x, y, r] of [[0.75, 0.84, 0.07], [0.625, 0.45, 0.07], [0.75, 0.17, 0.07], [0.86, 0.37, 0.07]]) star(c, W * x, H * y, H * r, 7, H * r * 0.45);
    star(c, W * 0.8, H * 0.55, H * 0.04);
  },
  BR(c, W, H) {
    c.fillStyle = "#1f9b4d"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#ffdf2e"; c.beginPath(); c.moveTo(W * 0.08, H / 2); c.lineTo(W / 2, H * 0.1); c.lineTo(W * 0.92, H / 2); c.lineTo(W / 2, H * 0.9); c.fill();
    c.save(); c.beginPath(); c.arc(W / 2, H / 2, H * 0.25, 0, 7); c.fillStyle = "#26418f"; c.fill(); c.clip();
    c.strokeStyle = "#fff"; c.lineWidth = H * 0.05; c.beginPath(); c.arc(W * 0.42, H * 0.98, H * 0.52, 0, 7); c.stroke(); c.restore();
  },
};

/** 깃발 천 — 살짝 물결치는 판 */
export function flagMesh(m: Market, h = 0.62): THREE.Mesh {
  const w = h * 1.5;
  const f = painted(w, h, (c, W, H) => { FLAG[m](c, W, H); }, 220);
  f.geometry.dispose();
  const g = new THREE.PlaneGeometry(w, h, 10, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + 0.5) * 5) * 0.06);
  f.geometry = g;
  return f;
}
