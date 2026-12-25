// 퀘스트 세계의 조각 도구 — "외식 골목 3D"에서 이어진 아기자기한 마을 그림체.
// 한 장소의 조각을 꼭짓점 색과 함께 한 덩어리로 합쳐 휴대폰에서도 가볍게 그린다.
import * as THREE from "three";

export const INK = "#4b3b63";
type V3 = [number, number, number];

const ramp = new THREE.DataTexture(new Uint8Array([168, 164, 170, 255, 222, 220, 222, 255, 255, 255, 255, 255]), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;
const TOON = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide });
const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
// 윤곽선: 살짝 부풀린 뒷면
const LINE = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
LINE.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal * .02;");
};
// 가장자리 빛과 작은 하이라이트 / 바다의 물결무늬
export const softShader = (t: THREE.WebGLProgramParametersWithUniforms) => {
    t.fragmentShader = t.fragmentShader.replace(
      "#include <dithering_fragment>",
      "#include <dithering_fragment>\nvec3 qv = normalize(vViewPosition);\nfloat qr = 1. - max(dot(qv, normal), 0.);\ngl_FragColor.rgb += smoothstep(.62, .7, qr) * (1. - smoothstep(.93, 1., qr)) * vec3(.09, .08, .06);\ngl_FragColor.rgb += smoothstep(.978, .984, dot(normal, normalize(qv + normalize(vec3(-.45, .7, .55))))) * .13;",
    );
  },
  waterShader = (t: THREE.WebGLProgramParametersWithUniforms) => {
    t.vertexShader = t.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vQs;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvQs = position.xy;");
    t.fragmentShader = t.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec2 vQs;\nvec2 qh2(vec2 p){ p = mod(p, 97.); return fract(sin(vec2(dot(p, vec2(12.7, 31.1)), dot(p, vec2(26.9, 18.3)))) * 437.58); }",
      )
      .replace(
        "#include <dithering_fragment>",
        "#include <dithering_fragment>\nvec2 qp = vQs * vec2(.7, .95); vec2 qi = floor(qp), qf = fract(qp); float qa = 9., qb = 9.;\nfor (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 d = g + qh2(qi + g) - qf; float l = length(d); if (l < qa) { qb = qa; qa = l; } else if (l < qb) qb = l; }\nfloat qe = qb - qa;\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.72, .93, .93), (1. - smoothstep(.03, .07, qe)) * .42);\ngl_FragColor.rgb *= 1. - smoothstep(.45, .47, qe) * .035;",
      );
  };
TOON.onBeforeCompile=softShader;

const hsl = { h: 0, s: 0, l: 0 };
/** 원래 색을 포근한 톤으로 옮긴다 */
function pastel(c: string): THREE.Color {
  const k = new THREE.Color(c);
  k.getHSL(hsl, THREE.SRGBColorSpace);
  const { h, s, l } = hsl;
  if (s < 0.12) return k.setHSL(.09,.2,.22+l*.73,THREE.SRGBColorSpace);
  return k.setHSL(h,Math.min(.95,s*.72+.12),.2+l*.62+Math.max(0,l-.72)*.55,THREE.SRGBColorSpace);
}

const MIST = new THREE.Color("#e6e6ee");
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

  /** 자리(z)에 따라 n묶음으로 나눈다 — 화면 밖 묶음은 그리지 않게 */
  split(n: number, zone: (z: number) => number): Kit[] {
    const out = Array.from({ length: n }, () => new Kit());
    for (const p of this.parts) out[Math.min(n - 1, Math.max(0, Math.floor(zone(p.g.attributes.position.array[2]))))].parts.push(p);
    return out.filter((q) => q.parts.length);
  }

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
        const d = new THREE.Color(c.r * c.r * 0.42, c.g * c.g * 0.42, c.b * c.b * 0.42).lerp(new THREE.Color(.075,.03,.02), .6).lerp(MIST, mist * 0.75);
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
export const sph = (r: number, n = 12) => new THREE.SphereGeometry(r, n, Math.max(n<7?3:5, (n * 0.7) | 0));
export const cone = (r: number, h: number, n = 14) => new THREE.ConeGeometry(r, h, n);
export const tor = (r: number, t: number, a = Math.PI * 2) => new THREE.TorusGeometry(r, t, 8, 22, a);

/** 모서리가 둥근 상자 */
export function rb(w: number, h: number, d: number, r = 0.06): THREE.BufferGeometry {
  const R = Math.min(r, w / 2.01, h / 2.01), a = w / 2 - R, b = h / 2 - R, q = Math.PI / 2, e = Math.min(0.035, R * 0.9, d / 3);
  const s = new THREE.Shape();
  s.absarc(a, b, R, 0, q); s.absarc(-a, b, R, q, 2 * q); s.absarc(-a, -b, R, 2 * q, 3 * q); s.absarc(a, -b, R, 3 * q, 4 * q);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelOffset: -e, bevelSegments: 1, curveSegments: 2 });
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

/** 박공지붕 — 기와를 한 장씩 얹는다. 앞이 삼각형, z=d가 앞면. (키트, 기와, 테두리, 벽, 폭, 깊이, 밑 높이, 지붕 높이, x, z) */
export function gable(t: Kit, e: string, n: string, r: string, i: number, o: number, l: number, u: number, f = 0, d = 0): void {
  const h = i / 2 + 0.22,
    m = Math.hypot(h, u),
    x = Math.atan2(u, h),
    R = 6,
    C = Math.round((o + 0.36) / 0.19);
  for (const g of [1, -1]) {
    t.add(box(m, 0.1, o + 0.34), n, f + (g * h) / 2, l + u / 2, d - o / 2, 0, 0, -g * x);
    for (let A = 0; A < R; A++)
      for (let q = 0; q <= C; q++) {
        const y = (A + 0.62) / R,
          z = d + 0.18 - (q + (A % 2 ? 0.5 : 0)) * ((o + 0.36) / C);
        z < d - o - 0.2 ||
          t.add(cyl(0.115, 0.115, 0.05, 8), (A * 2 + q) % 5 ? e : n, f + g * h * y, l + u * (1 - y) + 0.075, z, 0, 0, -g * (x - 0.16), [1.15, 1, 1]);
      }
    for (let A = 0; A < 7; A++) t.add(sph(0.055, 6), "#fff6e6", f + (g * h * (A + 0.6)) / 7, l + u * (1 - (A + 0.6) / 7) - 0.05, d + 0.2);
  }
  (t.add(rb(0.2, 0.16, o + 0.46), n, f, l + u + 0.05, d - o / 2),
    t.add(
      plate(
        [
          [-i / 2, 0],
          [i / 2, 0],
          [0, u - 0.05],
        ],
        o - 0.05,
      ),
      r,
      f,
      l,
      d - o / 2,
    ),
    t.add(sph(0.085, 8), "#ffd25a", f, l + u + 0.14, d + 0.2));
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

/** 창 — 커튼, 창턱, 꽃 화분. (키트, x, y, z, 폭, 높이, 틀 색) */
export function win(t: Kit, e: number, n: number, r: number, i: number, o: number, l = "#8a5a3c"): void {
  (t.add(rb(i + 0.14, o + 0.14, 0.08, 0.05), l, e, n, r + 0.02),
    t.glow(box(i, o, 0.02), "#ffe9b0", e, n, r + 0.075),
    t.add(box(0.03, o, 0.03), "#fff6e6", e, n, r + 0.085).add(box(i, 0.03, 0.03), "#fff6e6", e, n + o * 0.12, r + 0.085));
  for (const s of [-1, 1])
    t.glow(box(i * 0.2, o * 0.92, 0.012), "#ffb9c6", e + s * i * 0.39, n, r + 0.092).glow(sph(0.02, 5), "#fff6e6", e + s * i * 0.33, n - o * 0.1, r + 0.1);
  t.add(rb(i + 0.24, 0.09, 0.15, 0.03), "#a9683f", e, n - o / 2 - 0.1, r + 0.09);
  const q = Math.max(3, Math.round((i + 0.2) / 0.1));
  for (let s = 0; s < q; s++) {
    const u = e + ((s + 0.5) / q - 0.5) * (i + 0.18);
    t.add(sph(0.05, 5), "#7fb765", u, n - o / 2 - 0.045, r + 0.1).add(sph(0.036, 6), ["#ff8fa8", "#fff3de", "#ffc94d"][s % 3], u, n - o / 2 + 0.005, r + 0.14);
  }
}
/** 문 — 둥근 창과 리스, 디딤돌. (키트, x, z, 색, 폭, 높이) */
export function door(t: Kit, e: number, n: number, r: string, i = 0.6, o = 0.95): void {
  for (const [a, c, z, d] of [
    [0.1, "#fff1da", -0.05, 0.1],
    [0, r, -0.03, 0.1],
  ] as const) {
    const s = i / 2 + a / 2,
      l = new THREE.Shape();
    (l.moveTo(-s, 0),
      l.lineTo(s, 0),
      l.lineTo(s, o - i / 2),
      l.absarc(0, o - i / 2, s, 0, Math.PI),
      l.lineTo(-s, 0),
      t.add(new THREE.ExtrudeGeometry(l, { depth: d, bevelEnabled: !1, curveSegments: 8 }), c, e, 0, n + z));
  }
  t.glow(sph(0.045, 7), "#ffe08a", e + i * 0.3, o * 0.42, n + 0.1);
  for (const s of [-0.18, 0.02, 0.2]) t.add(box(0.018, o * 0.62, 0.02), "#6b4430", e + s * i, o * 0.34, n + 0.075);
  t.glow(cyl(i * 0.15, i * 0.15, 0.02, 12), "#ffe9b0", e, o * 0.76, n + 0.075, Math.PI / 2).add(tor(i * 0.17, 0.022), "#7fb765", e, o * 0.76, n + 0.09);
  for (let s = 0; s < 5; s++)
    t.add(sph(0.024, 5), s % 2 ? "#ff8fa8" : "#fff3de", e + Math.cos(s * 1.257) * i * 0.17, o * 0.76 + Math.sin(s * 1.257) * i * 0.17, n + 0.115);
  t.add(rb(i + 0.26, 0.07, 0.3, 0.03), "#e6d3bd", e, 0.035, n + 0.14).add(rb(i * 0.8, 0.02, 0.17, 0.01), "#ff9fb0", e, 0.08, n + 0.17);
}
/** 나무 — 분홍이면 꽃, 아니면 열매. (키트, x, z, 색, 크기, y) */
export function tree(t: Kit, e: number, n: number, r = "#7fb56a", i = 1, o = 0): void {
  const p = /^#f/.test(r);
  t.add(cyl(0.07 * i, 0.12 * i, 0.5 * i, 8), "#9a6a45", e, o + 0.25 * i, n);
  for (const [a, b, c, d] of [
    [0, 0.78, 0, 0.36],
    [0.25, 0.64, 0.08, 0.25],
    [-0.24, 0.67, 0.06, 0.24],
    [0.08, 0.62, 0.24, 0.23],
    [-0.06, 1.02, 0.04, 0.24],
  ])
    t.add(sph(d * i, 9), r, e + a * i, o + b * i, n + c * i);
  for (let a = 0; a < 9; a++) {
    const q = a * 2.4,
      y = 0.6 + (a % 4) * 0.13,
      R = 0.36 - Math.abs(y - 0.75) * 0.35;
    t.add(
      sph((p ? 0.042 : 0.05) * i, 6),
      p ? "#ffe6ea" : a % 3 ? "#a9d68c" : "#ff7f7a",
      e + Math.cos(q) * R * i,
      o + y * i,
      n + (Math.abs(Math.sin(q)) * R + 0.09) * i,
    );
  }
  for (let a = 0; a < 5; a++) t.add(cone(0.035 * i, 0.14 * i, 4), "#8fc46f", e + Math.cos(a * 1.3) * 0.17 * i, o + 0.06 * i, n + Math.sin(a * 1.3) * 0.17 * i);
}
/** (키트, x, z, 크기, 눈) */
export function pine(t: Kit, e: number, n: number, r = 1, i = false): void {
  t.add(cyl(0.06 * r, 0.09 * r, 0.35 * r, 7), "#9a6a45", e, 0.17 * r, n);
  for (let o = 0; o < 4; o++) {
    const R = (0.44 - o * 0.09) * r,
      y = (0.45 + o * 0.25) * r;
    t.add(cone(R, 0.45 * r, 10), i && o > 1 ? "#ffffff" : o % 2 ? "#6fae86" : "#5f9f7a", e, y, n);
    for (let q = 0; q < 7; q++)
      t.add(sph(0.04 * r, 5), i ? "#ffffff" : "#9fd0a2", e + Math.cos(q * 0.9 + o) * R * 0.93, y - 0.19 * r, n + Math.sin(q * 0.9 + o) * R * 0.93);
  }
}
/** 꽃 화분 (키트, x, z, 꽃 색) */
export function pot(t: Kit, e: number, n: number, r = "#e2574a"): void {
  t.add(cyl(0.15, 0.11, 0.2), "#d98a5f", e, 0.1, n)
    .add(cyl(0.175, 0.175, 0.06, 14), "#e9a37a", e, 0.21, n)
    .add(sph(0.17, 8), "#7fb765", e, 0.33, n);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05,
      x = e + Math.cos(a) * 0.13,
      y = 0.42 + (i % 2) * 0.08,
      z = n + Math.sin(a) * 0.12 + 0.04;
    for (let q = 0; q < 5; q++) t.add(sph(0.026, 5), i % 2 ? r : "#fff3de", x + Math.cos(q * 1.257) * 0.036, y + Math.sin(q * 1.257) * 0.036, z);
    t.add(sph(0.022, 5), "#ffc94d", x, y, z + 0.025);
  }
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
