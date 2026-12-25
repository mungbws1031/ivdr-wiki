// 퀘스트 세계 — 바다 위 섬을 잇는 길, 장소, 용사. React는 createWorld가 돌려주는 손잡이만 쓴다.
import * as THREE from "three";
import type { QuestId, QuestState } from "../../../lib/quest";
import { waterShader, box, cone, cyl, dispose, Kit, painted, pine, plate, rb, sph, starPts, tor, tree } from "./kit";
import { decorate } from "./decor";
import { flagMesh } from "./flags";
import { makeGuide, makeNpc, type Npc } from "./npc";
import { PLACES, type PlaceId } from "./places";
import { MARKETS, type Market } from "../../../lib/quest";

/** 지도 위 자리 — z가 작을수록 뒤(먼저 가야 하는 곳이 앞) */
export const SPOT: Record<PlaceId, [number, number]> = {
  info: [-2.35, -15.7],
  guild: [-2.35, -3.2], worldmap: [2.35, -6.4], market: [-2.35, -9.8], smith: [2.35, -13.2],
  KR: [-3, -23.6], EU: [3, -27.2], US: [-3, -31.2], JP: [3, -35], CA: [-3, -39], AU: [3, -42.9], BR: [-3, -46.8],
  harbor: [2.35, -54.6], lab: [-2.35, -58], trace: [2.35, -61.6], board: [-2.35, -65.2], library: [2.35, -68.8], gate: [0, -75],
};
const isMarket = (id: PlaceId): id is Market => (MARKETS as string[]).includes(id);
const front = (id: PlaceId): [number, number] => { const [x, z] = SPOT[id]; return id === "gate" ? [0, z + 2.1] : [x * (isMarket(id) ? 0.55 : 0.42), z + 1.55]; };

/** 길잡이 토끼가 기다리는 길목 (GUIDES와 같은 id) */
export const GUIDE_SPOT: Record<string, [number, number]> = { start: [1.05, -0.9], sea: [1.15, -17], test: [-1.15, -52.7], docs: [-1.1, -63.2] };
const guideFront = (g: string): [number, number] => [GUIDE_SPOT[g][0] * -0.1, GUIDE_SPOT[g][1] + 0.75];
/** 장소 NPC 자리 (장소 기준) — 용사가 서는 곳의 건물 쪽 옆 */
const npcAt = (id: PlaceId): [number, number] => (id === "gate" ? [1.15, 1.6] : [Math.sign(SPOT[id][0]) * -0.25, 1.2]);

function scenery(): Kit {
  const k = new Kit();
  // 섬: 모래 테두리 + 풀밭
  const land = (x: number, z: number, rx: number, rz: number, c: string) => {
    k.add(cyl(1, 0.94, 0.5, 84), "#f4e0b8", x, -0.36, z, 0, 0, 0, [rx + 0.34, 1, rz + 0.34]).add(cyl(1, 1, 0.16, 84), c, x, -0.09, z, 0, 0, 0, [rx, 1, rz]);
  };
  land(0, -8.5, 5.2, 10.5, "#bfe0a4");
  land(0, -64.6, 5.3, 13.6, "#c6e2ae");
  for (const m of MARKETS) land(SPOT[m][0] * 1.06, SPOT[m][1] - 0.4, 2.35, 2.15, PLACES[m].ground);
  // 장소 앞마당
  for (const id of Object.keys(SPOT) as PlaceId[]) if (!isMarket(id)) k.add(cyl(1, 1, 0.05, 30), PLACES[id].ground, SPOT[id][0], 0, SPOT[id][1] - 0.2, 0, 0, 0, [id === "gate" ? 3 : 1.95, 1, id === "gate" ? 2.2 : 1.8]);
  // 돌길
  const stones = (z0: number, z1: number) => {
    k.add(box(1.24, 0.05, z0 - z1), "#f0dcc8", 0, 0.005, (z0 + z1) / 2);
    for (let z = z0 - 0.25, r = 0; z > z1; z -= 0.42, r++) for (let i = 0; i < 3; i++) k.add(rb(0.34, 0.32, 0.05, 0.09), ["#ffd9df", "#ffe9cf", "#e4dcf5", "#d9ecf7"][(r * 2 + i * 3) % 4], -0.4 + i * 0.4 + (r % 2 ? 0.05 : -0.05), 0.035, z, PI2);
  };
  stones(1.2, -18.2); stones(-51.6, -73);
  for (const id of Object.keys(SPOT) as PlaceId[]) if (!isMarket(id) && id !== "gate") {
    const [fx, fz] = front(id);
    for (let i = 1; i < 4; i++) k.add(cyl(0.2, 0.2, 0.05, 9), i % 2 ? "#ffe9cf" : "#ffd9df", fx * (0.55 + i * 0.28), 0.03, fz - i * 0.24);
  }
  // 바다 위 나무다리
  const plank = (x: number, z: number, w: number, d: number, i: number, ry = 0) => k.add(rb(w, d, 0.09, 0.03), i % 2 ? "#e0b07c" : "#eac692", x, 0.0, z, PI2, 0, ry);
  let i = 0;
  for (let z = -18.2; z > -51.8; z -= 0.4, i++) {
    plank(0, z, 1.3, 0.35, i);
    if (i % 6 === 0) for (const s of [-1, 1]) {
      k.add(cyl(0.07, 0.07, 0.95, 8), "#a8713f", s * 0.68, -0.1, z).add(sph(0.09, 8), "#fff3de", s * 0.68, 0.4, z);
    }
  }
  for (const m of MARKETS) { const s = Math.sign(SPOT[m][0]); for (let j = 0; j < 4; j++) plank(s * (0.82 + j * 0.24), SPOT[m][1] + 1.1, 0.22, 0.95, j); }
  // 나무와 꽃, 울타리
  for (const [x, z, s, c] of [[-4.2, -1.4, 1.1, "#8cc47a"], [4, -2.2, 1.2, "#7fb56a"], [-4.4, -6.4, 1.2, "#f7b3c8"], [4.5, -9.6, 1.1, "#8cc47a"], [1.7, -1, 0.7, "#f7b3c8"], [-4.6, -61.6, 1.1, "#8cc47a"], [4.6, -58.2, 1.2, "#f7b3c8"], [-4.4, -69, 1.2, "#7fb56a"], [4.5, -65.2, 1, "#8cc47a"], [-3.6, -54.4, 1, "#f7b3c8"], [-3.5, -73.4, 1.2, "#8cc47a"], [3.6, -73.6, 1.1, "#f7b3c8"]] as const) tree(k, x, z, c, s);
  pine(k, -4.9, -9.6, 1.1); pine(k, 4.8, -6, 1); pine(k, -4.9, -65.6, 1.1); pine(k, 4.9, -62.2, 1);
  for (let n = 0; n < 70; n++) {
    const a = n * 2.39996, far = n % 2, cz = far ? -64.6 : -7.4, rz = far ? 12.6 : 8.4, r = 0.55 + 0.42 * ((n * 7) % 10) / 10, x = Math.cos(a) * 4.7 * r, z = cz + Math.sin(a) * rz * r;
    if (Math.abs(x) < 0.95) continue;
    k.add(sph(0.07, 6), ["#ff9fb8", "#ffffff", "#ffd25a", "#c9a2e8"][n % 4], x, 0.1, z).add(cyl(0.015, 0.015, 0.1, 4), "#7fb56a", x, 0.04, z);
  }
  // 바깥 바다의 작은 섬과 배
  for (const [x, z, s] of [[-9.5, -12, 1], [9.8, -18, 1.2], [-10.5, -33, 1.3], [10.5, -48, 1], [-9.8, -56, 1.1], [11, -70, 1.4], [11.5, -4, 1.1]] as const) {
    k.add(cyl(1, 0.9, 0.4, 20), "#f4e0b8", x, -0.4, z, 0, 0, 0, [1.5 * s, 1, 1.1 * s]).add(sph(1, 14), "#bfe0a4", x, -0.3, z, 0, 0, 0, [1.2 * s, 0.55, 0.85 * s]);
    pine(k, x - 0.3, z, s); pine(k, x + 0.5, z + 0.2, s * 0.75);
  }
  for (const [x, z, c] of [[8.2, -30, "#ff9fb8"], [-8.4, -22, "#ffd25a"], [8.4, -39, "#8fd0f0"], [-8.2, -44.5, "#c9a2e8"]] as const) {
    k.add(sph(0.7, 12), "#b57a48", x, -0.25, z, 0, 0.4, 0, [1.5, 0.55, 0.65]).add(cyl(0.04, 0.04, 1.7, 7), "#7a4b28", x, 0.8, z).add(plate([[0, 0], [0.9, 0.1], [0.05, 1.35]], 0.05), c, x + 0.06, 0.32, z, 0, 0.3).add(plate([[0, 0], [-0.6, 0.1], [-0.05, 1.1]], 0.05), "#ffffff", x - 0.06, 0.32, z, 0, 0.3);
  }
  decorate(k, SPOT);
  return k;
}
const PI2 = Math.PI / 2;

/** 용사 — 깃펜 창과 문서 방패를 든 꼬마 */
export function makeHero(): { root: THREE.Group; pose: (t: number, walking: boolean, cheer: number) => void } {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const k = new Kit();
  k.add(cyl(0.2, 0.31, 0.44, 14), "#5b8fd6", 0, 0.5, 0).add(cyl(0.3, 0.31, 0.07, 14), "#f0c25a", 0, 0.38, 0).add(box(0.13, 0.1, 0.05), "#fff3de", 0, 0.38, 0.3);
  // 망토
  k.add(plate([[-0.2, 0.3], [0.2, 0.3], [0.36, -0.34], [0.12, -0.28], [0, -0.36], [-0.12, -0.28], [-0.36, -0.34]], 0.05), "#f0365f", 0, 0.5, -0.27, 0.2).add(tor(0.17, 0.055), "#f0365f", 0, 0.73, 0, PI2);
  // 머리
  k.add(sph(0.36, 18), "#ffdcc2", 0, 1.06, 0, 0, 0, 0, [1.04, 0.96, 0.98]).add(new THREE.SphereGeometry(0.4, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), "#8a5634", 0, 1.1, -0.035, -0.32);
  for (const [x, r] of [[-0.2, 0.5], [-0.04, 0.1], [0.14, -0.35]]) k.add(sph(0.13, 9), "#8a5634", x, 1.29, 0.25, 0.5, 0, r, [0.95, 0.7, 0.7]);
  k.add(cone(0.07, 0.2, 7), "#8a5634", 0.03, 1.53, -0.04, 0, 0, -0.5);
  for (const s of [-1, 1]) k.add(sph(0.075, 8), "#ffdcc2", s * 0.36, 1.03, 0);
  // 머리띠
  k.add(tor(0.375, 0.035), "#f0c25a", 0, 1.19, 0, PI2 - 0.12);
  k.add(plate(starPts(0.09), 0.06), "#ffd25a", 0, 1.25, 0.39);
  body.add(k.build());
  const face = new Kit();
  for (const s of [-1, 1]) face.glow(sph(.07,10),"#4a2f2a",s*.14,1.02,.315,0,0,0,[.85,1.2,.6]).glow(sph(.05,8),"#8a5238",s*.14,.995,.334,0,0,0,[.8,.9,.5]).glow(sph(.026,7),"#ffffff",s*.14+.02,1.055,.36).glow(sph(.013,6),"#ffffff",s*.14-.02,.985,.366).glow(sph(.065,8),"#ff9fae",s*.235,.925,.262,0,0,0,[1.15,.62,.5]).glow(box(.07,.014,.02),"#8a5a4a",s*.14,1.135,.335,0,0,s*.06);
  face.glow(tor(0.045, 0.012, Math.PI), "#b04a5e", 0, 0.945, 0.345, 0, 0, Math.PI);
  body.add(face.build());
  const limb = (f: (q: Kit) => void, x: number, y: number) => { const g = new THREE.Group(), q = new Kit(); f(q); g.add(q.build()); g.position.set(x, y, 0); body.add(g); return g; };
  const legs = [-1, 1].map((s) => limb((q) => q.add(cyl(0.075, 0.08, 0.22, 9), "#6b5a86", 0, -0.08, 0).add(rb(0.17, 0.13, 0.26, 0.05), "#a8643f", 0, -0.22, 0.04), s * 0.13, 0.29));
  const right = limb((q) => {
    q.add(cyl(0.06, 0.07, 0.26, 9), "#5b8fd6", 0, -0.1, 0).add(sph(0.08, 9), "#ffdcc2", 0, -0.25, 0);
    q.add(cyl(0.022, 0.03, 1, 7), "#fff3de", 0, 0.05, 0.1).add(cone(0.045, 0.16, 7), "#59617a", 0, -0.5, 0.1, Math.PI).add(sph(0.15, 10), "#ffffff", 0.02, 0.68, 0.1, 0, 0, -0.12, [0.65, 2.1, 0.2]).add(sph(0.1, 9), "#ffc0d0", 0.05, 0.92, 0.1, 0, 0, -0.2, [0.6, 1.6, 0.26]);
  }, -0.32, 0.64);
  const left = limb((q) => {
    q.add(cyl(0.06, 0.07, 0.26, 9), "#5b8fd6", 0, -0.1, 0).add(sph(0.08, 9), "#ffdcc2", 0, -0.25, 0);
    q.add(rb(0.38, 0.46, 0.07, 0.07), "#fffaf0", 0.05, -0.14, 0.17);
    for (let i = 0; i < 3; i++) q.add(box(0.22, 0.03, 0.02), i ? "#b9aecb" : "#f0365f", 0.05, -0.03 - i * 0.1, 0.215);
  }, 0.32, 0.64);
  return {
    root,
    pose(t, walking, cheer) {
      const s = walking ? Math.sin(t * 11) : 0;
      legs[0].rotation.x = s * 0.85; legs[1].rotation.x = -s * 0.85;
      right.rotation.x = -s * 0.3; left.rotation.x = s * 0.3;
      right.rotation.z = -cheer * 0.5; left.rotation.z = 0.12 + cheer * 1.9;
      body.position.y = walking ? Math.abs(Math.sin(t * 11)) * 0.07 : Math.sin(t * 2.4) * 0.012 + Math.abs(Math.sin(cheer * Math.PI * 2)) * 0.4;
      body.rotation.z = walking ? s * 0.05 : 0;
    },
  };
}

function marker(kind: "!" | "✓" | "…"): THREE.Mesh {
  const color = { "!": "#ffd05c", "✓": "#7cbf72", "…": "#d9ccc0" }[kind];
  const m = painted(0.72, 0.72, (c, W) => {
    c.fillStyle = INK; c.beginPath(); c.arc(W / 2, W / 2, W * 0.48, 0, 7); c.fill();
    c.fillStyle = color; c.beginPath(); c.arc(W / 2, W / 2, W * 0.41, 0, 7); c.fill();
    c.fillStyle = kind === "✓" ? "#fff" : INK; c.strokeStyle = c.fillStyle; c.lineWidth = W * 0.12; c.lineCap = c.lineJoin = "round";
    c.beginPath();
    if (kind === "!") { c.moveTo(W / 2, W * 0.26); c.lineTo(W / 2, W * 0.52); c.stroke(); c.beginPath(); c.arc(W / 2, W * 0.73, W * 0.07, 0, 7); c.fill(); }
    else if (kind === "✓") { c.moveTo(W * 0.3, W * 0.52); c.lineTo(W * 0.45, W * 0.67); c.lineTo(W * 0.71, W * 0.35); c.stroke(); }
    else for (const x of [0.3, 0.5, 0.7]) { c.beginPath(); c.arc(W * x, W / 2, W * 0.06, 0, 7); c.fill(); }
  }, 200);
  return m;
}
const INK = "#5b4034";

export interface World {
  setStates(s: Record<QuestId, QuestState>, current: QuestId): void;
  /** 용사를 그 장소로 걷게 한다. instant면 바로 옮긴다 */
  go(id: PlaceId, instant?: boolean): void;
  /** 길목의 길잡이에게 걸어간다 */
  goGuide(g: string, instant?: boolean): void;
  /** 말하고 있는 NPC (장소 id 또는 길잡이 id) */
  setTalking(key: string | null): void;
  cheer(): void;
  /** 화면에서 UI가 가리는 만큼 비켜 보기 (px) */
  setInset(left: number, bottom: number): void;
  destroy(): void;
}

export function createWorld(canvas: HTMLCanvasElement, opt: {
  calm: boolean;
  onPick: (id: PlaceId) => void;
  onGuide: (g: string) => void;
  /** 매 장면 이름표 위치. null이면 숨긴다 */
  onLabels: (p: Record<string, { x: number; y: number } | null>) => void;
}): World {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true });
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  R.setPixelRatio(dpr);
  R.shadowMap.enabled = true;
  const S = new THREE.Scene();
  S.fog = new THREE.Fog("#e9f3ea", 34, 84);
  const cam = new THREE.PerspectiveCamera(38, 1, 0.5, 160);
  S.add(new THREE.HemisphereLight("#fffaf2", "#d9c4c0", 2.15));
  const sun = new THREE.DirectionalLight("#ffefd2", 1.75);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 16, bottom: -16, near: 1, far: 60 });
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05;
  S.add(sun, sun.target);

  // 하늘·바다·구름
  const sky = painted(2, 2, (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0,"#8fd3e8"),g.addColorStop(.5,"#c9ecee"),g.addColorStop(1,"#fff1de"),c.fillStyle=g,c.fillRect(0,0,W,H);for(let q=0;q<26;q++){const x=(q*47)%128,y=(q*29)%80,s=14+q*7%22,G=c.createRadialGradient(x,y,s*.3,x,y,s),k=q%2?"255,255,255":"140,205,225";G.addColorStop(0,`rgba(${k},.2)`),G.addColorStop(.85,`rgba(${k},.13)`),G.addColorStop(1,`rgba(${k},0)`),c.fillStyle=G,c.fillRect(0,0,W,H)}}, 64);
  S.background = (sky.material as THREE.MeshBasicMaterial).map;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(160, 180), new THREE.MeshBasicMaterial({ color: "#62c4cf" }));
  sea.material.onBeforeCompile = waterShader;
  sea.rotation.x = -PI2; sea.position.set(0, -0.5, -40);
  S.add(sea);
  const wk = new Kit();
  for (let i = 0; i < 130; i++) { const x = ((i * 37) % 53) - 26, z = 6 - ((i * 23) % 92); wk.glow(rb(0.7 + (i % 3) * 0.35, 0.07, 0.02, 0.03), "#d8f6f3", x, 0, z, PI2); }
  const waves = wk.build();
  waves.position.y = -0.48;
  S.add(waves);
  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const q = new Kit();
    for (const [x, y, s] of [[0, 0, 0.8], [0.8, -0.1, 0.6], [-0.85, -0.12, 0.62], [0.35, 0.35, 0.55], [-0.4, 0.28, 0.5]]) q.glow(sph(s, 12), "#ffffff", x, y, 0, 0, 0, 0, [1.15, 0.8, 0.8]);
    const c = q.build();
    c.position.set((i % 2 ? 1 : -1) * (7.6 + (i % 3) * 1.4), 1.6 + (i % 3) * 0.7, -6 - i * 9);
    clouds.push(c);
    S.add(c);
  }
  const petals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.08), new THREE.MeshBasicMaterial({ color: "#ffb9c9", side: THREE.DoubleSide }), 46);
  petals.frustumCulled = false;
  S.add(petals);

  for (const part of scenery().split(4, (z) => (2 - z) / 20)) S.add(part.build());

  // 장소
  const holders = {} as Record<PlaceId, { root: THREE.Group; art: THREE.Object3D | null; mark: THREE.Mesh | null; state: QuestState | null; npc?: Npc; flag?: THREE.Mesh }>;
  const hits: THREE.Mesh[] = [];
  for (const id of Object.keys(SPOT) as PlaceId[]) {
    const root = new THREE.Group();
    root.position.set(SPOT[id][0], 0.02, SPOT[id][1]);
    const h = PLACES[id].top;
    const hit = new THREE.Mesh(box(id === "gate" ? 5.4 : 3.6, h, 2.8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, h / 2, -0.4);
    hit.userData.id = id;
    root.add(hit);
    hits.push(hit);
    holders[id] = { root, art: null, mark: null, state: null };
    S.add(root);
  }
  const guides: Record<string, Npc> = {};
  for (const [g, [x, z]] of Object.entries(GUIDE_SPOT)) {
    const n = makeGuide();
    n.root.position.set(x, 0.04, z);
    n.root.rotation.y = x > 0 ? -0.45 : 0.45;
    n.root.scale.setScalar(0.95);
    n.pose(0, false);
    const hit = new THREE.Mesh(box(0.95, 2, 0.9), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1; hit.userData.guide = g;
    n.root.add(hit); hits.push(hit);
    guides[g] = n;
    S.add(n.root);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 32), new THREE.MeshBasicMaterial({ color: "#ffb84d" }));
  ring.rotation.x = PI2; ring.position.y = 0.07;
  S.add(ring);

  const hero = makeHero();
  hero.root.scale.setScalar(1.12);
  hero.root.position.set(0, 0.06, 0.6);
  S.add(hero.root);

  // 상태
  let route: THREE.Vector3[] = [], speed = 4, cheerT = 0, current: QuestId = "guild", scrollZ = 0, inset = { l: 0, b: 0 }, at: PlaceId = "guild", atGuide: string | null = null, talking: string | null = null, dirty = true;
  const camAt = new THREE.Vector3(0, 0, 0);
  const w = { w: 1, h: 1 };

  const layout = () => {
    w.w = canvas.clientWidth || 1; w.h = canvas.clientHeight || 1;
    R.setSize(w.w, w.h, false);
    cam.aspect = w.w / w.h;
    cam.setViewOffset(w.w, w.h, -inset.l / 2, (inset.b - (w.w < 960 ? 60 : 0)) / 2, w.w, w.h);
    cam.updateProjectionMatrix();
    dirty = true;
  };
  const ro = new ResizeObserver(layout);
  ro.observe(canvas);

  // 끌면 둘러보고, 짧게 누르면 그 장소로
  let drag: { y: number; z: number; moved: boolean } | null = null;
  const down = (e: PointerEvent) => { drag = { y: e.clientY, z: scrollZ, moved: false }; canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const d = e.clientY - drag.y;
    if (Math.abs(d) > 7) drag.moved = true;
    if (drag.moved) { scrollZ = drag.z - d * 0.034; clampScroll(); }
  };
  const ray = new THREE.Raycaster();
  const up = (e: PointerEvent) => {
    const d = drag; drag = null;
    if (!d || d.moved) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
    const f = ray.intersectObjects(hits)[0];
    if (f?.object.userData.guide) opt.onGuide(f.object.userData.guide as string);
    else if (f) opt.onPick(f.object.userData.id as PlaceId);
  };
  const wheel = (e: WheelEvent) => { e.preventDefault(); scrollZ += e.deltaY * 0.018; clampScroll(); };
  const clampScroll = () => { const z = hero.root.position.z; scrollZ = Math.min(1 - z, Math.max(-75 - z, scrollZ)); dirty = true; };
  const cancel = () => { drag = null; };
  canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", cancel); canvas.addEventListener("wheel", wheel, { passive: false });

  const v = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  let last = performance.now(), raf = 0, slow = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    if (now - last > 45 && dpr > 1 && ++slow > 50) { dpr = Math.max(1, dpr - 0.5); slow = 0; R.setPixelRatio(dpr); layout(); }
    last = now;
    const t = now / 1000, walking = route.length > 0;
    if (walking) {
      let go = speed * dt;
      while (go > 0 && route.length) {
        v.copy(route[0]).sub(hero.root.position);
        const L = v.length();
        if (L > 0.02) { const want = Math.atan2(v.x, v.z); let d = want - hero.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); hero.root.rotation.y += d * Math.min(1, dt * 14); }
        if (L <= go) { hero.root.position.copy(route[0]); route.shift(); go -= L; } else { hero.root.position.add(v.multiplyScalar(go / L)); go = 0; }
      }
      scrollZ *= Math.max(0, 1 - dt * 6);
    } else {
      // 도착하면 카메라 쪽을 살짝 돌아본다
      const want = atGuide ? Math.sign(GUIDE_SPOT[atGuide][0]) * 0.5 : at === "gate" ? 0.3 : SPOT[at][0] > 0 ? 0.5 : -0.5;
      let d = want - hero.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      hero.root.rotation.y += d * Math.min(1, dt * 7);
    }
    cheerT = Math.max(0, cheerT - dt / 1.6);
    if (!opt.calm || walking || cheerT > 0 || dirty) {
      hero.pose(opt.calm && !walking ? 0 : t, walking, cheerT);
      // 카메라
      const H = hero.root.position, narrow = cam.aspect < 0.9, dist = narrow ? 21.5 : 16.5;
      // 걷는 동안은 용사를, 도착하면 용사와 건물 사이를 본다
      const lookX = walking ? H.x * 0.6 : atGuide ? 0 : SPOT[at][0] * (narrow ? 0.72 : 0.5);
      for (const [g, n] of Object.entries(guides)) if (Math.abs(GUIDE_SPOT[g][1] - camAt.z) < 18) n.pose(opt.calm ? 0 : t, talking === g && !walking);
      for (const id of Object.keys(holders) as PlaceId[]) if (Math.abs(SPOT[id][1] - camAt.z) < 18) holders[id].npc?.pose(opt.calm ? 0 : t + SPOT[id][1], talking === id && !walking);
      const kf = opt.calm ? 1 : Math.min(1, dt * 5);
      camAt.x += (lookX - camAt.x) * kf; camAt.z += (H.z + scrollZ - 1.1 - camAt.z) * (drag?.moved ? 1 : kf); camAt.y = narrow ? 2.1 : 1.6;
      cam.position.set(camAt.x * 0.8, camAt.y + dist * 0.6, camAt.z + dist * 0.8);
      cam.lookAt(camAt);
      sun.position.set(camAt.x - 7, 15, camAt.z + 9); sun.target.position.copy(camAt);
      ring.position.x = front(current)[0]; ring.position.z = front(current)[1];
      if (!opt.calm) {
        ring.scale.setScalar(1 + Math.sin(t * 3.4) * 0.08);
        clouds.forEach((c, i) => { c.position.x += Math.sin(t * 0.15 + i) * dt * 0.12; });
        waves.position.x = Math.sin(t * 0.5) * 0.35;
        for (let i = 0; i < 46; i++) {
          const f = (t * 0.07 + i * 0.137) % 1;
          m4.compose(v.set(camAt.x + ((i * 5.3) % 18) - 9 + Math.sin(t * 0.7 + i) * 0.8, 7 - f * 7.4, camAt.z + 6 - ((i * 3.7) % 22)), q4.setFromEuler(e4.set(t + i, t * 0.8 + i * 2, i)), one);
          petals.setMatrixAt(i, m4);
        }
        petals.instanceMatrix.needsUpdate = true;
      }
      const out: Record<string, { x: number; y: number } | null> = {};
      cam.updateMatrixWorld();
      for (const id of Object.keys(holders) as PlaceId[]) {
        const h = holders[id];
        if (h.mark) { h.mark.position.y = PLACES[id].top + 0.25 + (opt.calm ? 0 : Math.sin(t * 3 + SPOT[id][1]) * 0.09); h.mark.quaternion.copy(cam.quaternion); }
        if (h.flag && !opt.calm) h.flag.rotation.y = Math.sin(t * 2 + SPOT[id][1]) * 0.14;
        const far = Math.abs(SPOT[id][1] - camAt.z);
        if (far > 15) { out[id] = null; continue; }
        v.set(SPOT[id][0], PLACES[id].top + (h.mark ? 0.72 : 0.1), SPOT[id][1]).project(cam);
        out[id] = Math.abs(v.x) > 1 || Math.abs(v.y) > 1 ? null : { x: ((v.x + 1) / 2) * w.w, y: ((1 - v.y) / 2) * w.h };
      }
      opt.onLabels(out);
      R.render(S, cam);
      dirty = false;
    }
  };
  layout();
  raf = requestAnimationFrame(frame);

  const setMark = (id: PlaceId, s: QuestState) => {
    const h = holders[id];
    if (h.mark) { h.root.remove(h.mark); dispose(h.mark); h.mark = null; }
    if (s === "closed" || id === "info") return;
    h.mark = marker(s === "done" ? "✓" : s === "open" ? "!" : "…");
    h.mark.position.set(0, PLACES[id].top + 0.25, 0);
    h.root.add(h.mark);
  };
  const walkTo = ([x, z]: [number, number], instant: boolean, lookX: number) => {
    const y = 0.06, P = hero.root.position;
    dirty = true;
    if (instant || opt.calm) { route = []; P.set(x, y, z); scrollZ = 0; if (instant) camAt.set(lookX, 1.6, z - 1.1); return; }
    const pts = [new THREE.Vector3(x, y, z)];
    if (Math.abs(P.z - z) > 0.3) pts.unshift(new THREE.Vector3(0, y, P.z + Math.sign(z - P.z) * Math.min(0.6, Math.abs(P.z - z) / 2)), new THREE.Vector3(0, y, z + 0.5));
    let L = 0, prev = P.clone();
    for (const p of pts) { L += p.distanceTo(prev); prev = p; }
    speed = Math.max(4.2, L / 2.4);
    route = pts;
  };
  return {
    setStates(states, cur) {
      current = cur;
      for (const id of Object.keys(holders) as PlaceId[]) {
        const h = holders[id], s: QuestState = id === "info" ? "open" : states[id];
        if (h.state === s) continue;
        const wasMist = h.state === "closed", mist = s === "closed";
        if (!h.art || wasMist !== mist) {
          if (h.art) { h.root.remove(h.art); dispose(h.art); }
          const art = new THREE.Group(), k = new Kit();
          PLACES[id].build(k);
          const f = PLACES[id].flag;
          if (f) k.add(cyl(0.035, 0.045, 2.3, 8), "#f4eef8", f[0], 1.15, f[2]).add(sph(0.07, 8), "#ffd25a", f[0], 2.33, f[2]);
          art.add(k.build({ mist: mist ? 0.62 : 0 }));
          h.flag = undefined;
          if (f && isMarket(id)) {
            const cloth = flagMesh(id), piv = new THREE.Group();
            const side = f[0] > 0 ? -1 : 1;
            cloth.position.x = side * 0.5;
            piv.position.set(f[0], 1.92, f[2]);
            piv.add(cloth);
            if (mist) (cloth.material as THREE.MeshBasicMaterial).color.set("#ffffff"), ((cloth.material as THREE.MeshBasicMaterial).opacity = 0.55);
            art.add(piv);
            h.flag = piv as unknown as THREE.Mesh;
          }
          if (mist) {
            // 발밑 안개
            const fog = new Kit();
            for (let i = 0; i < 9; i++) fog.glow(sph(0.42 + (i % 3) * 0.13, 10), "#fffaf2", -1.7 + i * 0.42, 0.18, 0.55 + Math.sin(i * 2) * 0.35, 0, 0, 0, [1.2, 0.7, 0.8]);
            art.add(fog.build());
          }
          const npc = makeNpc(id, mist ? 0.62 : 0), [nx, nz] = npcAt(id);
          npc.root.position.set(nx, 0.03, nz);
          npc.root.rotation.y = nx > 0 ? -0.3 : 0.3;
          npc.root.scale.setScalar(1.05);
          npc.pose(0, false);
          art.add(npc.root);
          h.npc = npc;
          h.root.add(art);
          h.art = art;
        }
        setMark(id, s);
        h.state = s;
      }
      dirty = true;
    },
    go(id, instant) {
      at = id; atGuide = null;
      walkTo(front(id), !!instant, SPOT[id][0] * 0.6);
    },
    goGuide(g, instant) {
      atGuide = g;
      walkTo(guideFront(g), !!instant, 0);
    },
    setTalking(key) { talking = key; dirty = true; },
    cheer() { if (!opt.calm) cheerT = 1; },
    setInset(l, b) { if (inset.l === l && inset.b === b) return; inset = { l, b }; layout(); },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", cancel); canvas.removeEventListener("wheel", wheel);
      dispose(S);
      R.dispose();
    },
  };
}

/** 나라 그림엽서 한 장 (정지 그림). scripts/country-art.mjs가 이 함수로 파일을 만든다. */
export function renderPostcard(canvas: HTMLCanvasElement, id: Market, W: number, H: number): void {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(W, H, false); R.shadowMap.enabled = true;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(21, W / H, 0.5, 90);
  const sky = painted(2, 2, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#8fd3e8"); g.addColorStop(0.6, "#c9ecee"); g.addColorStop(1, "#fff1de"); c.fillStyle = g; c.fillRect(0, 0, w, h); }, 64);
  S.background = (sky.material as THREE.MeshBasicMaterial).map;
  S.fog = new THREE.Fog("#fff1de", 20, 60);
  S.add(new THREE.HemisphereLight("#fffaf2", "#d9c4c0", 2.15));
  const sun = new THREE.DirectionalLight("#ffefd2", 1.75);
  sun.position.set(-6, 11, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.04; sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -6, near: 1, far: 40 });
  S.add(sun);
  const k = new Kit(), p = PLACES[id];
  k.add(cyl(1, 1, 0.16, 48), p.ground, 0, -0.08, -1, 0, 0, 0, [16, 1, 7]);
  for (let i = 0; i < 8; i++) k.add(sph(1, 14), ["#c6e2ae", "#d5ebc4"][i % 2], -11 + i * 3.1, -0.4, -6 - (i % 3), 0, 0, 0, [2.6, 1.2 + (i % 3) * 0.35, 1.4]);
  p.build(k);
  if (p.flag) k.add(cyl(0.035, 0.045, 2.3, 8), "#f4eef8", p.flag[0], 1.15, p.flag[2]).add(sph(0.07, 8), "#ffd25a", p.flag[0], 2.33, p.flag[2]);
  for (const [x, z, s] of [[-3.6, -1.6, 1.1], [3.5, -1.8, 1.2], [-5.2, -0.8, 0.9], [5.3, -0.9, 1]]) id === "CA" ? pine(k, x, z, s * 1.2, true) : tree(k, x, z, x < -5 || x > 5 ? "#f7b3c8" : "#8cc47a", s);
  for (let i = 0; i < 26; i++) { const x = -6.5 + ((i * 2.7) % 13), z = 0.4 + ((i * 1.3) % 1.7); if (Math.abs(x) > 1.9) k.add(sph(0.06, 6), ["#ff9fb8", "#ffffff", "#ffd25a"][i % 3], x, 0.07, z); }
  for (const [cx, cy, s] of [[-5.4, 3.9, 1], [4.9, 4.3, 0.85], [7.6, 3.2, 0.8], [-8, 2.9, 0.7]]) for (const [x, y, r] of [[0, 0, 0.8], [0.8, -0.1, 0.6], [-0.85, -0.12, 0.62], [0.35, 0.35, 0.55]]) k.glow(sph(r * s * 0.7, 12), "#ffffff", cx + x * s * 0.8, cy + y * s, -5, 0, 0, 0, [1.2, 0.8, 0.6]);
  S.add(k.build());
  if (p.flag) { const f = flagMesh(id, 0.72); f.position.set(p.flag[0] + (p.flag[0] > 0 ? 0.56 : -0.56), 1.88, p.flag[2]); S.add(f); }
  const hero = makeHero();
  hero.root.position.set(p.flag && p.flag[0] > 0 ? -2.45 : 2.45, 0, 0.75); hero.root.rotation.y = p.flag && p.flag[0] > 0 ? 0.35 : -0.35; hero.pose(0, false, 0.25);
  S.add(hero.root);
  cam.position.set(0, 2.9, 13.2); cam.lookAt(0, 1.95, -0.6);
  R.render(S, cam);
}
