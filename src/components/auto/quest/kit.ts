// 퀘스트 세계의 조각 도구 — "외식 골목 3D"와 같은 파스텔 툰 그림체.
// 한 장소의 조각을 꼭짓점 색과 함께 한 덩어리로 합쳐 휴대폰에서도 가볍게 그린다.
import * as THREE from "three";

export const INK = "#4b3b63";
type V3 = [number, number, number];

const ramp = new THREE.DataTexture(new Uint8Array([178, 178, 178, 255, 220, 220, 220, 255, 255, 255, 255, 255]), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;
const TOON = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide });
const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
// 윤곽선: 살짝 부풀린 뒷면
const LINE = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
LINE.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal * .03;");
};

const hsl = { h: 0, s: 0, l: 0 };
/** 원래 색을 파스텔로 옮긴다 */
function pastel(c: string): THREE.Color {
  const k = new THREE.Color(c);
  k.getHSL(hsl, THREE.SRGBColorSpace);
  let { h, s } = hsl;
  const { l } = hsl;
  if (s < 0.12) return k.setHSL(l < 0.5 ? 0.74 : 0.93, l < 0.5 ? 0.22 : 0.35, 0.6 + l * 0.38, THREE.SRGBColorSpace);
  if (h < 0.1 && h > 0.03 && s < 0.62 && l < 0.5) h = 0.045;
  s = Math.min(0.92, s * 0.75 + 0.25);
  return k.setHSL(h, s, Math.min(0.95, 0.58 + l * 0.37), THREE.SRGBColorSpace);
}

const MIST = new THREE.Color("#dfe6f3");
const m4 = new THREE.Matrix4(), qu = new THREE.Quaternion(), eu = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3();

export class Kit {
  private parts: { g: THREE.BufferGeometry; c: string; glow: boolean }[] = [];
  /** 이후 add의 기준점 */
  private o: V3 = [0, 0, 0];
  private k = 1;
  at(x: number, y: number, z: number, k = 1): this { this.o = [x, y, z]; this.k = k; return this; }

  add(g0: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: V3 = [1, 1, 1], glow = false): this {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    const k = this.k;
    m4.compose(pv.set(this.o[0] + x * k, this.o[1] + y * k, this.o[2] + z * k), qu.setFromEuler(eu.set(rx, ry, rz)), sv.set(s[0] * k, s[1] * k, s[2] * k));
    g.applyMatrix4(m4);
    this.parts.push({ g, c, glow });
    return this;
  }
  /** 빛나는 조각 (창문·불꽃·별) */
  glow(g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: V3 = [1, 1, 1]): this { return this.add(g, c, x, y, z, rx, ry, rz, s, true); }

  /** mist: 0이면 제 색, 1에 가까울수록 안개 색 */
  build({ mist = 0, line = true, raw = false }: { mist?: number; line?: boolean; raw?: boolean } = {}): THREE.Group {
    const out = new THREE.Group();
    for (const glow of [false, true]) {
      const ps = this.parts.filter((p) => p.glow === glow);
      if (!ps.length) continue;
      const n = ps.reduce((a, p) => a + p.g.attributes.position.count, 0);
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), smooth = new Float32Array(n * 3), ink = new Float32Array(n * 3);
      let o = 0;
      for (const p of ps) {
        const P = p.g.attributes.position.array, N = p.g.attributes.normal.array, e = p.g.attributes.position.count;
        pos.set(P, o * 3);
        nor.set(N, o * 3);
        const c = (raw || glow ? new THREE.Color(p.c) : pastel(p.c)).lerp(MIST, mist);
        const d = new THREE.Color(c.r * c.r * 0.42, c.g * c.g * 0.42, c.b * c.b * 0.42).lerp(new THREE.Color(0.13, 0.06, 0.2), 0.3).lerp(MIST, mist * 0.75);
        // 같은 자리 꼭짓점의 법선을 합쳐 윤곽선이 모서리에서 끊기지 않게
        const sum = new Map<string, V3>();
        const key = (i: number) => `${Math.round(P[i * 3] * 400)},${Math.round(P[i * 3 + 1] * 400)},${Math.round(P[i * 3 + 2] * 400)}`;
        const keys: string[] = [];
        for (let i = 0; i < e; i++) {
          const kk = key(i);
          keys.push(kk);
          const v = sum.get(kk) ?? [0, 0, 0];
          v[0] += N[i * 3]; v[1] += N[i * 3 + 1]; v[2] += N[i * 3 + 2];
          sum.set(kk, v);
        }
        for (let i = 0; i < e; i++) {
          const j = (o + i) * 3, v = sum.get(keys[i])!, L = Math.hypot(...v) || 1;
          col[j] = c.r; col[j + 1] = c.g; col[j + 2] = c.b;
          ink[j] = d.r; ink[j + 1] = d.g; ink[j + 2] = d.b;
          smooth[j] = v[0] / L; smooth[j + 1] = v[1] / L; smooth[j + 2] = v[2] / L;
        }
        o += e;
        p.g.dispose();
      }
      const geo = (nn: Float32Array, cc: Float32Array) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(nn, 3));
        g.setAttribute("color", new THREE.BufferAttribute(cc, 3));
        return g;
      };
      const m = new THREE.Mesh(geo(nor, col), glow ? GLOW : TOON);
      m.castShadow = m.receiveShadow = !glow;
      out.add(m);
      if (line && !glow) out.add(new THREE.Mesh(geo(smooth, ink), LINE));
    }
    this.parts = [];
    return out;
  }
}

export function dispose(o: THREE.Object3D): void {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    m.geometry?.dispose();
    const mat = m.material as THREE.Material & { map?: THREE.Texture } | undefined;
    if (mat?.map) { mat.map.dispose(); mat.dispose(); }
  });
}

// ── 도형 ──
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a: number, b: number, h: number, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
export const sph = (r: number, n = 12) => new THREE.SphereGeometry(r, n, Math.max(5, (n * 0.7) | 0));
export const cone = (r: number, h: number, n = 14) => new THREE.ConeGeometry(r, h, n);
export const tor = (r: number, t: number, a = Math.PI * 2) => new THREE.TorusGeometry(r, t, 8, 22, a);

/** 모서리가 둥근 상자 */
export function rb(w: number, h: number, d: number, r = 0.06): THREE.BufferGeometry {
  const R = Math.min(r, w / 2.01, h / 2.01), a = w / 2 - R, b = h / 2 - R, q = Math.PI / 2, e = Math.min(0.035, R * 0.9, d / 3);
  const s = new THREE.Shape();
  s.absarc(a, b, R, 0, q); s.absarc(-a, b, R, q, 2 * q); s.absarc(-a, -b, R, 2 * q, 3 * q); s.absarc(a, -b, R, 3 * q, 4 * q);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelOffset: -e, bevelSegments: 1, curveSegments: 3 });
  g.translate(0, 0, -d / 2 + e);
  return g;
}

/** 점 목록으로 만든 판 (별·잎·돛) */
export function plate(pts: [number, number][], d = 0.1): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}
export const starPts = (R: number, r = R * 0.42, n = 5): [number, number][] =>
  Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? r : R; return [Math.cos(a) * k, Math.sin(a) * k]; });

/** 박공지붕 (앞이 삼각형). z=0이 앞면, 뒤로 d */
export function gable(k: Kit, roof: string, trim: string, wall: string, w: number, d: number, y: number, h: number, cx = 0, cz = 0): void {
  const run = w / 2 + 0.22, L = Math.hypot(run, h), a = Math.atan2(h, run);
  for (const s of [1, -1]) {
    k.add(box(L, 0.12, d + 0.36), roof, cx + (s * run) / 2, y + h / 2, cz - d / 2, 0, 0, -s * a);
    for (let i = 0; i < 4; i++) k.add(box(0.06, 0.09, d + 0.38), trim, cx + (s * run * (i + 0.5)) / 4, y + h * (1 - (i + 0.5) / 4) + 0.07, cz - d / 2, 0, 0, -s * a);
  }
  k.add(rb(0.2, 0.16, d + 0.46), trim, cx, y + h + 0.05, cz - d / 2);
  k.add(plate([[-w / 2, 0], [w / 2, 0], [0, h - 0.05]], d - 0.05), wall, cx, y, cz - d / 2);
}

/** 기와지붕 — 처마 끝이 살짝 올라간다 */
export function hanok(k: Kit, c: string, trim: string, w: number, d: number, y: number, h: number, cz = 0): void {
  const W = w / 2 + 0.45, D = d / 2 + 0.45;
  const P = (u: number, v: number): V3 => [u * W * (0.66 + 0.34 * v), y + h * Math.pow(1 - v, 1.5) + 0.34 * Math.abs(u) ** 3 * v, v * D];
  for (const s of [1, -1]) {
    const p: number[] = [];
    for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) {
      const q = ([[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]] as const).map(([a, b]) => P(a / 6 - 1, b / 5));
      if (s < 0) q.reverse();
      q.forEach((t) => p.push(t[0], t[1], t[2] * s));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    k.add(g, c, 0, 0, cz);
    for (let i = 0; i <= 10; i++) for (let j = 0; j < 3; j++) {
      const a = P(i / 5 - 1, j / 3), b = P(i / 5 - 1, (j + 1) / 3);
      const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * s), g2 = cyl(0.05, 0.05, v.length() + 0.03, 6);
      g2.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()));
      k.add(g2, trim, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.05, cz + (s * (a[2] + b[2])) / 2);
    }
    // 옆면 막기
    const e = P(s, 1);
    const g3 = new THREE.BufferGeometry();
    g3.setAttribute("position", new THREE.Float32BufferAttribute([s * W * 0.66, y + h, 0, e[0], e[1], e[2], e[0], e[1], -e[2]], 3));
    g3.computeVertexNormals();
    k.add(g3, trim, 0, 0, cz);
  }
  k.add(rb(W * 1.36, 0.2, 0.22, 0.07), trim, 0, y + h + 0.06, cz);
  for (const s of [1, -1]) k.add(rb(0.18, 0.32, 0.26, 0.07), trim, s * W * 0.68, y + h + 0.12, cz);
}

export function win(k: Kit, x: number, y: number, z: number, w: number, h: number, frame = "#6b4327"): void {
  k.add(rb(w + 0.13, h + 0.13, 0.08, 0.04), frame, x, y, z + 0.02);
  k.glow(box(w, h, 0.02), "#ffe2a0", x, y, z + 0.075);
  k.add(box(0.04, h, 0.04), frame, x, y, z + 0.085);
}
export function door(k: Kit, x: number, z: number, c: string, w = 0.6, h = 0.95): void {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI); s.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false, curveSegments: 8 });
  k.add(g, c, x, 0, z - 0.03);
  k.glow(sph(0.045, 7), "#ffe08a", x + w * 0.27, h * 0.45, z + 0.1);
}
export function tree(k: Kit, x: number, z: number, c = "#7fb56a", s = 1, y = 0): void {
  k.add(cyl(0.07 * s, 0.1 * s, 0.5 * s, 8), "#8a5a34", x, y + 0.25 * s, z);
  k.add(sph(0.38 * s, 10), c, x, y + 0.75 * s, z).add(sph(0.27 * s, 9), c, x + 0.24 * s, y + 0.62 * s, z + 0.08 * s).add(sph(0.25 * s, 9), c, x - 0.23 * s, y + 0.66 * s, z + 0.05 * s);
}
export function pine(k: Kit, x: number, z: number, s = 1, snow = false): void {
  k.add(cyl(0.06 * s, 0.09 * s, 0.35 * s, 7), "#8a5a34", x, 0.17 * s, z);
  for (let i = 0; i < 3; i++) k.add(cone((0.44 - i * 0.1) * s, 0.55 * s, 9), snow && i === 2 ? "#ffffff" : "#5f9f7a", x, (0.55 + i * 0.32) * s, z);
}
export function pot(k: Kit, x: number, z: number, f = "#e2574a"): void {
  k.add(cyl(0.15, 0.11, 0.22), "#b5643a", x, 0.11, z).add(sph(0.19, 9), "#6f9150", x, 0.34, z);
  for (let i = 0; i < 4; i++) k.add(sph(0.05, 6), f, x + Math.cos(i * 1.6) * 0.14, 0.42 + (i % 2) * 0.07, z + Math.sin(i * 1.6) * 0.14 + 0.04);
}

/** 캔버스로 그린 판 (국기·글씨) */
export function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, px = 160): THREE.Mesh {
  const cv = document.createElement("canvas");
  cv.width = Math.round(w * px); cv.height = Math.round(h * px);
  draw(cv.getContext("2d")!, cv.width, cv.height);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: true }));
}
