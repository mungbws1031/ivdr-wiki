// 마을 꾸미기 — 꽃밭, 울타리, 가로등과 깃발 줄, 연못, 동물, 물거품. 기능은 없고 보기 좋으라고 놓는 것들.
import { MARKETS } from "../../../lib/quest";
import { box, cone, cyl, plate, rb, sph, tor, type Kit } from "./kit";

const PI2 = Math.PI / 2;

export function decorate(k: Kit, SPOT: Record<string, [number, number]>): void {
  const PETAL = [
    ["#ff9fb8", "#fff3de"],
    ["#fffaf2", "#ffc94d"],
    ["#ffd25a", "#e8894a"],
    ["#c9a2e8", "#fff3de"],
    ["#ff8a7a", "#ffe08a"],
  ];
  /** 꽃 (x, z, 색 번호, 크기) */
  const flower = (x: number, z: number, c: number, s = 1) => {
    k.at(x, 0.02, z, s)
      .add(cyl(0.014, 0.014, 0.2, 4), "#7fb765", 0, 0.08, 0)
      .add(sph(0.05, 5), "#8fc46f", 0.05, 0.04, 0, 0, 0, 0.5, [1.4, 0.4, 0.7]);
    for (let q = 0; q < 5; q++) k.add(sph(0.048, 5), PETAL[c % 5][0], Math.cos(q * 1.257) * 0.06, 0.2 + Math.sin(q * 1.257) * 0.045, Math.sin(q * 1.257) * -0.045);
    k.add(sph(0.036, 5), PETAL[c % 5][1], 0, 0.215, 0.02);
  };
  /** 풀포기 */
  const grass = (x: number, z: number, s = 1) => {
    k.at(x, 0, z, s);
    for (let q = 0; q < 4; q++) k.add(cone(0.03, 0.2, 4), q % 2 ? "#8fc46f" : "#a5d67f", (q - 1.5) * 0.05, 0.09, 0, 0, 0, (1.5 - q) * 0.25);
  };
  /** 버섯 */
  const mushroom = (x: number, z: number, s = 1, c = "#ef6a62") => {
    k.at(x, 0, z, s)
      .add(cyl(0.05, 0.07, 0.16, 8), "#fff3de", 0, 0.08, 0)
      .add(sph(0.15, 10), c, 0, 0.18, 0, 0, 0, 0, [1, 0.7, 1]);
    for (const [a, b, d] of [
      [0, 0.27, 0.05],
      [0.08, 0.22, 0.1],
      [-0.09, 0.22, 0.08],
    ])
      k.add(sph(0.024, 5), "#fffaf2", a, b, d);
  };
  /** 오리 (x, z, 바라보는 각도, 크기, y, 색) */
  const duck = (x: number, z: number, r: number, s = 1, y = 0, c = "#ffd95c") => {
    const a = Math.sin(r),
      b = Math.cos(r);
    k.at(x, y, z, s)
      .add(sph(0.2, 10), c, 0, 0.12, 0, 0, r, 0, [0.85, 0.7, 1.15])
      .add(sph(0.13, 10), c, a * 0.15, 0.32, b * 0.15)
      .add(sph(0.05, 6), "#ff9a4d", a * 0.28, 0.3, b * 0.28, 0, r, 0, [1.1, 0.45, 1.1])
      .add(sph(0.07, 6), c, a * -0.24, 0.2, b * -0.24);
    for (const e of [-1, 1]) k.glow(sph(0.02, 5), "#4a2f2a", a * 0.25 + b * e * 0.06, 0.36, b * 0.25 - a * e * 0.06);
  };
  /** 양 */
  const sheep = (x: number, z: number, r: number) => {
    const a = Math.sin(r),
      b = Math.cos(r);
    k.at(x, 0, z);
    for (const [p, q] of [
      [-0.1, -0.12],
      [0.1, -0.12],
      [-0.1, 0.12],
      [0.1, 0.12],
    ])
      k.add(cyl(0.03, 0.03, 0.16, 5), "#6b5048", p, 0.08, q);
    for (let q = 0; q < 11; q++) k.add(sph(0.13, 7), "#fffaf2", Math.cos(q * 2.4) * 0.15, 0.27 + (q % 3) * 0.07, Math.sin(q * 2.4) * 0.18);
    k.add(sph(0.11, 9), "#f3d3bd", a * 0.3, 0.36, b * 0.3, 0, r, 0, [0.9, 1, 0.9]).add(sph(0.09, 7), "#fffaf2", a * 0.27, 0.47, b * 0.27);
    for (const e of [-1, 1])
      k.glow(sph(0.018, 5), "#4a2f2a", a * 0.39 + b * e * 0.05, 0.38, b * 0.39 - a * e * 0.05)
        .glow(sph(0.022, 5), "#ff9fae", a * 0.375 + b * e * 0.075, 0.335, b * 0.375 - a * e * 0.075)
        .add(sph(0.045, 5), "#f3d3bd", a * 0.26 + b * e * 0.12, 0.4, b * 0.26 - a * e * 0.12);
  };
  /** 고양이 */
  const cat = (x: number, z: number, c: string) => {
    k.at(x, 0, z)
      .add(sph(0.17, 9), c, 0, 0.16, 0, 0, 0, 0, [0.9, 1.1, 0.9])
      .add(sph(0.15, 10), c, 0, 0.4, 0.05, 0, 0, 0, [1.1, 0.95, 1])
      .add(sph(0.07, 7), "#fffaf2", 0, 0.36, 0.17)
      .add(cyl(0.03, 0.03, 0.3, 6), c, 0.18, 0.16, -0.08, 0, 0, -0.7);
    for (const e of [-1, 1])
      k.add(cone(0.05, 0.11, 4), c, e * 0.09, 0.54, 0.05)
        .glow(sph(0.02, 5), "#4a2f2a", e * 0.055, 0.42, 0.185)
        .add(sph(0.05, 6), "#fffaf2", e * 0.07, 0.04, 0.13);
    k.glow(sph(0.014, 5), "#ff8fa0", 0, 0.385, 0.235);
  };
  /** 가로등 */
  const lamp = (x: number, z: number) => {
    k.at(x, 0, z)
      .add(cyl(0.032, 0.05, 1.25, 7), "#8a5a3c", 0, 0.62, 0)
      .add(cyl(0.09, 0.11, 0.08, 8), "#e6d3bd", 0, 0.04, 0)
      .add(sph(0.05, 6), "#ffd25a", 0, 1.5, 0)
      .add(cone(0.13, 0.12, 6), "#ef8f86", 0, 1.44, 0)
      .glow(cyl(0.075, 0.06, 0.17, 8), "#ffeaa0", 0, 1.31, 0);
  };
  const FLAGS = ["#ff9fb0", "#ffd86b", "#9fd8c8", "#c3b1ea", "#8ecbe8"];
  /** 가로등 사이 깃발 줄 */
  const bunting = (x0: number, z0: number, x1: number, z1: number, y = 1.22, n = 9) => {
    k.at(0, 0, 0);
    for (let q = 0; q <= n; q++) {
      const u = q / n,
        g = Math.sin(u * Math.PI) * 0.28,
        x = x0 + (x1 - x0) * u,
        z = z0 + (z1 - z0) * u;
      q % n &&
        k.add(
          plate(
            [
              [-0.085, 0],
              [0.085, 0],
              [0, -0.19],
            ],
            0.02,
          ),
          FLAGS[q % 5],
          x,
          y - g,
          z,
          0,
          0.5 * Math.sign(x) * -1,
          0,
        );
      if (q < n) {
        const v = (q + 1) / n,
          h = Math.sin(v * Math.PI) * 0.28,
          d = (z1 - z0) / n;
        k.add(box(0.016, 0.016, Math.hypot(d, h - g)), "#fff3de", (x + x0 + (x1 - x0) * v) / 2, y - (g + h) / 2 + 0.01, z + d / 2, Math.atan2(g - h, d) * -1);
      }
    }
  };
  // 가로등 자리: 용사와 길잡이가 서는 곳은 비워 둔다
  const POSTS: [number, number[][]][] = [
    [
      -1,
      [
        [-2.9, -5.6],
        [-9.4, -11.7],
        [-15.6, -17.3],
        [-53.3, -54.6],
        [-57.4, -60.4],
        [-64.8, -67.7],
        [-67.7, -70.6],
      ],
    ],
    [
      1,
      [
        [-6, -9],
        [-12.8, -14.8],
        [-54.2, -57.6],
        [-61.2, -64.4],
        [-68.4, -71.4],
      ],
    ],
  ];
  for (const [q, h] of POSTS) for (const [c, d] of h) (c !== -67.7 && lamp(q * 0.86, c), lamp(q * 0.86, d), bunting(q * 0.86, c, q * 0.86, d));
  for (const [c, rz] of [
    [-8.5, 10.5],
    [-64.6, 13.6],
  ]) {
    const n = c < -9 ? 176 : 138;
    for (let q = 0; q < n; q++) {
      const a = (q / n) * Math.PI * 2,
        x = Math.cos(a) * 4.98,
        z = c + Math.sin(a) * (rz - 0.24);
      if (Math.abs(x) < 1.25 || Object.values(SPOT).some((p) => Math.abs(p[0]) < 2.6 && Math.abs(x - p[0]) < 1.95 && Math.abs(z - p[1]) < 2.1) || (z < -72 && Math.abs(x) < 3.2))
        continue;
      const T = Math.atan2(-Math.cos(a) * (rz - 0.24), -Math.sin(a) * 4.98);
      k.at(x, 0, z)
        .add(box(0.15, 0.34, 0.045), q % 2 ? "#fffaf2" : "#fff0dc", 0, 0.17, 0, 0, T, 0)
        .add(cyl(0.075, 0.075, 0.045, 8), q % 2 ? "#fffaf2" : "#fff0dc", 0, 0.34, 0, PI2, 0, -T)
        .add(box(0.36, 0.05, 0.03), "#f0cfb0", 0, 0.24, 0, 0, T, 0);
      q % 7 == 0 && flower(x * 0.93, c + (z - c) * 0.955, q / 7, 0.9);
      q % 4 == 0 && grass(x * 0.9, c + (z - c) * 0.93);
    }
  }
  for (let q = 0; q < 170; q++) {
    const f = q % 2,
      a = q * 2.39996,
      r = 0.5 + (0.38 * ((q * 13) % 41)) / 41,
      x = Math.cos(a) * 4.7 * r,
      z = (f ? -64.6 : -8.5) + Math.sin(a) * (f ? 12.6 : 9.6) * r;
    if (Math.abs(x) < 1.15) continue;
    q % 5 < 2 ? flower(x, z, q, 0.8 + (q % 4) * 0.12) : grass(x, z, 0.55 + (q % 3) * 0.25);
    q % 19 == 0 && mushroom(x + 0.25, z + 0.1, 0.8 + (q % 3) * 0.2, q % 2 ? "#ef6a62" : "#f2a65a");
  }
  k.at(3.35, 0, -2.75)
    .add(cyl(1, 1, 0.05, 26), "#e6d3bd", 0, 0.01, 0, 0, 0, 0, [0.98, 1, 0.72])
    .glow(cyl(1, 1, 0.05, 26), "#8fdbe6", 0, 0.025, 0, 0, 0, 0, [0.84, 1, 0.58]);
  for (let q = 0; q < 13; q++) k.add(sph(0.1, 6), q % 2 ? "#d9cfc6" : "#efe4d6", Math.cos(q * 0.483) * 0.94, 0.05, Math.sin(q * 0.483) * 0.68, 0, 0, 0, [1.2, 0.7, 1]);
  for (const [a, b] of [
    [-0.4, 0.15],
    [0.42, -0.2],
    [0.2, 0.3],
  ])
    k.add(cyl(0.13, 0.13, 0.02, 10), "#7fb765", a, 0.06, b).add(sph(0.045, 6), "#ffb9c9", a, 0.1, b);
  duck(3.1, -2.85, 0.6, 0.85, 0.02);
  duck(3.62, -2.65, -0.5, 0.6, 0.02, "#fffaf2");
  duck(3.8, -2.45, -0.3, 0.5, 0.02, "#fffaf2");
  sheep(3.2, -9.75, -0.6);
  sheep(3.85, -9.35, -1);
  cat(-3.35, -6.35, "#f0a860");
  cat(-2.8, -6.15, "#d9d2d6");
  k.at(-3.3, 0, -12.9);
  for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) k.add(box(0.24, 0.02, 0.24), (a + b) % 2 ? "#ff9fae" : "#fffaf2", (a - 2) * 0.24, 0.03, (b - 1.5) * 0.24);
  k.add(rb(0.36, 0.2, 0.24, 0.05), "#c98d58", -0.2, 0.15, 0)
    .add(tor(0.14, 0.02, Math.PI), "#a9683f", -0.2, 0.24, 0)
    .add(sph(0.07, 7), "#ff7f7a", 0.18, 0.1, 0.1)
    .add(cyl(0.1, 0.1, 0.06, 12), "#fff3de", 0.28, 0.07, -0.18)
    .add(sph(0.09, 8), "#ffb9c9", 0.28, 0.12, -0.18, 0, 0, 0, [1, 0.6, 1])
    .add(sph(0.03, 5), "#ff5d6c", 0.28, 0.19, -0.18);
  for (const [x, z, c] of [
    [2.4, -16.1, 0],
    [3.1, -16.2, 1],
    [-3.2, -61.6, 2],
    [3.3, -58.1, 3],
    [3.4, -65.2, 4],
    [-3.3, -69.1, 0],
  ])
    for (let q = 0; q < 7; q++) flower(x + Math.cos(q * 0.9) * 0.34, z + Math.sin(q * 0.9) * 0.26, c + q, 1.15);
  sheep(-3.2, -54.7, 0.7);
  cat(3.2, -57.4, "#8d7a86");
  duck(3.2, -72.4, -0.4, 0.9);
  duck(2.8, -72.1, -0.2, 0.55);
  duck(2.5, -71.9, 0, 0.5);
  cat(-3.6, -62.3, "#f0a860");
  for (const [x, z, r, s] of [
    [-6.4, -3.2, 0.8, 1.7],
    [-6.9, -4.1, 0.6, 1],
    [6.6, -13.5, -0.8, 1.7],
    [1.6, -20.6, -0.4, 1.3],
    [2, -21.2, -0.3, 0.8],
    [-1.9, -27.6, 0.5, 1.3],
    [1.7, -31, -0.6, 1.2],
    [-1.8, -35.2, 0.4, 1.2],
    [1.9, -46.8, -0.5, 1.3],
    [-6.5, -52, 0.7, 1.5],
  ])
    duck(x, z, r, s, -0.52);
  for (const o of MARKETS) {
    const X = SPOT[o][0] * 1.06,
      Z = SPOT[o][1] - 0.4;
    for (let q = 0; q < 12; q++) {
      const a = q * 0.5236 + 0.2,
        x = X + Math.cos(a) * 2.12,
        z = Z + Math.sin(a) * 1.92;
      Math.abs(x) < 1.05 || (q % 3 ? flower(x, z, q, 0.9) : grass(x, z, 1));
    }
  }
  k.at(0, 0, 0);
  for (let o = -18.2; o > -49; o -= 2.4)
    for (const l of [-1, 1])
      for (let q = 0; q < 6; q++) {
        const g = Math.sin(((q + 0.5) / 6) * Math.PI) * 0.16;
        k.add(cyl(0.022, 0.022, 0.42, 5), "#fff3de", l * 0.68, 0.33 - g, o - 0.4 * (q + 0.5), PI2 + Math.cos(((q + 0.5) / 6) * Math.PI) * 0.2);
      }
  /** 섬 둘레 물거품 (바깥은 옅은 물빛) */
  const foam = (x: number, z: number, a: number, b: number) =>
    k.glow(cyl(1, 1, 0.02, 84), "#a5e4e6", x, -0.487, z, 0, 0, 0, [a + 1.05, 1, b + 1.05]).glow(cyl(1, 1, 0.02, 84), "#e9fbf6", x, -0.468, z, 0, 0, 0, [a + 0.6, 1, b + 0.6]);
  foam(0, -8.5, 5.2, 10.5);
  foam(0, -64.6, 5.3, 13.6);
  for (const o of MARKETS) foam(SPOT[o][0] * 1.06, SPOT[o][1] - 0.4, 2.35, 2.15);
  for (const [x, y, z, c] of [
    [-3.9, 1.3, -1.9, 0],
    [3.1, 1.2, -4.4, 3],
    [-3.7, 1.4, -8, 4],
    [1.6, 1.6, -11.4, 1],
    [-1.7, 1.5, -60, 0],
    [1.8, 1.6, -64.4, 3],
  ])
    for (const e of [-1, 1])
      k.glow(sph(0.08, 6), PETAL[c][0], x + e * 0.07, y, z, 0, 0, e * 0.6, [1, 1.3, 0.25]).glow(sph(0.05, 6), PETAL[c][0], x + e * 0.06, y - 0.1, z, 0, 0, e * 0.6, [1, 1.1, 0.25]);
}
