// 설명해 주는 NPC들 — 장소마다 한 명, 길목마다 길잡이 토끼.
import * as THREE from "three";
import { box, cone, cyl, Kit, plate, rb, sph, starPts, tor } from "./kit";
import { MAPLE } from "./flags";
import type { PlaceId } from "./places";

const PI = Math.PI;
interface Look { robe: string; trim: string; hair: string; skin?: string; long?: boolean; beard?: string; hat?: (k: Kit) => void; hold?: (k: Kit) => void }

const brim = (k: Kit, c: string, band: string, h = 0.28) => k.add(cyl(0.56, 0.56, 0.05, 20), c, 0, 1.28, 0).add(cyl(0.29, 0.34, h, 16), c, 0, 1.3 + h / 2, 0).add(cyl(0.345, 0.345, 0.07, 16), band, 0, 1.34, 0);
const scroll = (k: Kit) => k.add(cyl(0.07, 0.07, 0.42, 10), "#fff3de", 0, -0.24, 0.14, 0, 0, PI / 2).add(cyl(0.075, 0.075, 0.07, 10), "#e8486a", 0, -0.24, 0.14, 0, 0, PI / 2);
const cap = (k: Kit, c: string, visor = "#3f4a66") => k.add(cyl(0.42, 0.34, 0.16, 16), c, 0, 1.4, 0).add(cyl(0.36, 0.36, 0.1, 16), visor, 0, 1.3, 0).add(box(0.42, 0.04, 0.2), visor, 0, 1.27, 0.36, 0.2);

const LOOK: Record<PlaceId, Look> = {
  info: { robe: "#3f9a8c", trim: "#ffd25a", hair: "#5b3b2a", long: true, hat: (k) => { k.add(sph(0.3, 14), "#3f9a8c", 0, 1.41, -0.02, 0, 0, 0, [1.1, 0.4, 0.95]).add(cyl(0.1, 0.1, 0.04, 14), "#ffd25a", 0, 1.38, 0.31, PI / 2); }, hold: (k) => k.add(box(0.3, 0.38, 0.03), "#ffffff", 0, -0.18, 0.15).add(box(0.3, 0.1, 0.04), "#e8486a", 0, -0.04, 0.15) },
  guild: { robe: "#8a5a3c", trim: "#f0c25a", hair: "#c9c2cc", beard: "#e9e4ec", hold: (k) => k.add(cyl(0.12, 0.12, 0.2, 12), "#dba566", 0, -0.24, 0.12).add(sph(0.12, 8), "#ffffff", 0, -0.13, 0.12, 0, 0, 0, [1, 0.5, 1]) },
  worldmap: { robe: "#3f9a8c", trim: "#ffd25a", hair: "#5b3b2a", long: true, hat: (k) => brim(k, "#c98d58", "#e8486a", 0.2), hold: scroll },
  market: { robe: "#ef8a5a", trim: "#fff3de", hair: "#3f3550", hat: (k) => k.add(sph(0.41, 16), "#ffd25a", 0, 1.2, -0.02, 0, 0, 0, [1, 0.8, 1]).add(sph(0.1, 8), "#ffd25a", 0.3, 1.05, -0.26), hold: (k) => k.add(sph(0.12, 9), "#e2574a", 0, -0.24, 0.12).add(cyl(0.012, 0.012, 0.08, 5), "#6b4127", 0, -0.12, 0.12) },
  smith: { robe: "#6b6f8c", trim: "#a8643f", hair: "#3f3550", skin: "#eebf9c", beard: "#5b4a5a", hat: (k) => k.add(tor(0.375, 0.045), "#e8486a", 0, 1.2, 0, PI / 2 - 0.1), hold: (k) => k.add(cyl(0.03, 0.03, 0.55, 7), "#8a5a34", 0, -0.12, 0.12).add(rb(0.28, 0.17, 0.17), "#7a83a0", 0, 0.16, 0.12) },
  KR: { robe: "#c23b32", trim: "#3f6fb0", hair: "#2f2a3c", beard: "#2f2a3c", hat: (k) => { k.add(cyl(0.62, 0.62, 0.035, 24), "#2f2a3c", 0, 1.3, 0).add(cyl(0.24, 0.29, 0.36, 16), "#2f2a3c", 0, 1.48, 0); for (const s of [-1, 1]) k.add(sph(0.045, 7), "#ffd25a", s * 0.34, 1.12, 0.12).add(sph(0.045, 7), "#e8486a", s * 0.34, 1.02, 0.12); }, hold: (k) => k.add(cyl(0.025, 0.025, 1.4, 7), "#8a5a34", 0, 0.2, 0.1).add(cone(0.075, 0.28, 6), "#c5cbdc", 0, 1.02, 0.1) },
  EU: { robe: "#2f55c4", trim: "#ffd25a", hair: "#f2c14e", skin: "#ffe4d2", long: true, hat: (k) => {k.add(cyl(.5,.5,.05,22),"#27408f",0,1.37,-.13,-.42,0,-.1).add(cyl(.24,.3,.27,16),"#27408f",.01,1.49,-.19,-.42,0,-.1).add(cyl(.305,.31,.07,16),"#ffd25a",0,1.41,-.15,-.42,0,-.1).add(plate(starPts(.1),.05),"#ffd25a",.08,1.53,.13,-.42);for(let q=0;q<5;q++)k.add(sph(.12-q*.012,9),"#ffffff",-.28-q*.07,1.5+q*.08-(q>2?(q-2)*.07:0),-.12-q*.06,0,0,.5,[1.25,.8,.55]);for(const q of[-1,1])k.add(sph(.13,9),"#f2c14e",q*.33,.86,.06).add(sph(.11,9),"#f2c14e",q*.35,.7,.08).add(cyl(.12,.14,.07,10),"#ffd25a",q*.27,.72,0).glow(sph(.045,8),"#3a93ee",q*.135,1.025,.352,0,0,0,[.85,1.2,.5]).glow(sph(.014,6),"#ffffff",q*.135+.016,1.055,.37);k.glow(sph(.036,8),"#ffc9ae",0,.99,.365,0,0,0,[.8,1.1,1]);for(let q=0;q<11;q++)k.add(sph(.075,7),"#ffffff",Math.sin(q*.571)*.23,.735,Math.cos(q*.571)*.23,0,0,0,[1,.6,1]);k.add(box(.05,.3,.03),"#ffd25a",0,.55,.27,-.24)}, hold: scroll },
  US: { robe: "#35457d", trim: "#d8433f", hair: "#8a5634", hat: (k) => k.add(cyl(0.52, 0.52, 0.05, 20), "#35457d", 0, 1.3, 0).add(cyl(0.31, 0.29, 0.42, 16), "#ffffff", 0, 1.53, 0).add(cyl(0.315, 0.315, 0.13, 16), "#35457d", 0, 1.39, 0).add(plate(starPts(0.08), 0.05), "#ffd25a", 0, 1.4, 0.32), hold: scroll },
  JP: { robe: "#f6eef4", trim: "#d02a45", hair: "#2f2a3c", long: true, hat: (k) => { for (let i = 0; i < 5; i++) k.add(sph(0.07, 7), "#f9aec8", 0.27 + Math.cos(i * 1.257) * 0.08, 1.28 + Math.sin(i * 1.257) * 0.08, 0.2); }, hold: (k) => k.add(cyl(0.02, 0.02, 0.5, 6), "#c98d58", 0, 0, 0.12).add(box(0.24, 0.3, 0.02), "#ffffff", 0, 0.24, 0.12) },
  CA: { robe: "#d8322f", trim: "#fff3de", hair: "#b5652f", hat: (k) => { brim(k, "#c98d58", "#7a4b28", 0.26); k.add(plate(MAPLE.map(([a, b]) => [a * 0.1, b * 0.1]), 0.04), "#d8322f", 0, 1.42, 0.35); }, hold: scroll },
  AU: { robe: "#d9b36a", trim: "#4f8f6a", hair: "#e8c46a", hat: (k) => brim(k, "#a8794f", "#4f8f6a", 0.22), hold: scroll },
  BR: { robe: "#ffd25a", trim: "#1f9b4d", hair: "#3b2a2a", skin: "#d9a07a", long: true, hat: (k) => { for (let i = 0; i < 6; i++) k.add(sph(0.09, 8), i % 2 ? "#ff8fa8" : "#6fc3e0", Math.sin((i - 2.5) * 0.42) * 0.36, 1.32 - Math.abs(i - 2.5) * 0.045, 0.14); } },
  harbor: { robe: "#3f5f8f", trim: "#ffffff", hair: "#e9e4ec", beard: "#ffffff", hat: (k) => { cap(k, "#ffffff"); k.add(sph(0.05, 7), "#ffd25a", 0, 1.33, 0.37); }, hold: (k) => k.add(cyl(0.05, 0.075, 0.42, 10), "#e0a93a", 0, -0.14, 0.24, PI / 2.6) },
  lab: { robe: "#ffffff", trim: "#8a6bb0", hair: "#8a6bb0", long: true, hat: (k) => { for (const s of [-1, 1]) k.add(tor(0.1, 0.022), "#4b3b63", s * 0.135, 1.03, 0.36); k.add(box(0.07, 0.02, 0.02), "#4b3b63", 0, 1.03, 0.38); }, hold: (k) => k.add(sph(0.14, 12), "#7fe0ae", 0, -0.25, 0.14).add(cyl(0.045, 0.055, 0.18, 9), "#e6fbf0", 0, -0.09, 0.14) },
  trace: { robe: "#4f5fa8", trim: "#ffd25a", hair: "#c9c2cc", hat: (k) => { k.add(cone(0.38, 0.72, 16), "#4f5fa8", 0, 1.62, -0.02).add(plate(starPts(0.1), 0.05), "#ffd25a", 0.02, 1.5, 0.23); }, beard: "#e9e4ec", hold: (k) => k.add(cyl(0.05, 0.07, 0.42, 10), "#e0a93a", 0, -0.16, 0.2, 0.9) },
  board: { robe: "#6aa86f", trim: "#fff3de", hair: "#d98a4a", hat: (k) => cap(k, "#6aa86f", "#4a8262"), hold: (k) => k.add(box(0.28, 0.34, 0.03), "#fffaf0", 0, -0.18, 0.15).add(box(0.18, 0.025, 0.01), "#e8486a", 0, -0.1, 0.17).add(box(0.18, 0.025, 0.01), "#b9aecb", 0, -0.18, 0.17) },
  library: { robe: "#a8527a", trim: "#fff3de", hair: "#7a5a8c", long: true, hat: (k) => { k.add(sph(0.17, 11), "#7a5a8c", 0, 1.48, -0.1); for (const s of [-1, 1]) k.add(tor(0.095, 0.02), "#4b3b63", s * 0.135, 1.03, 0.36); }, hold: (k) => k.add(rb(0.3, 0.38, 0.1, 0.03), "#6fa8dc", 0, -0.18, 0.15).add(box(0.24, 0.32, 0.11), "#fff8ea", 0.03, -0.18, 0.15) },
  gate: { robe: "#c5cbdc", trim: "#e8486a", hair: "#6b5a86", hat: (k) => { k.add(new THREE.SphereGeometry(0.42, 18, 10, 0, PI * 2, 0, PI * 0.5), "#aeb7cf", 0, 1.1, -0.02).add(cyl(0.425, 0.425, 0.07, 18), "#f0c25a", 0, 1.13, -0.02).add(sph(0.12, 9), "#e8486a", 0, 1.6, -0.1, 0, 0, 0, [0.6, 1.5, 1.6]); }, hold: (k) => k.add(cyl(0.028, 0.028, 1.5, 7), "#8a5a34", 0, 0.2, 0.1).add(cone(0.09, 0.32, 6), "#f0c25a", 0, 1.08, 0.1) },
};

export interface Npc { root: THREE.Group; pose: (t: number, talking: boolean) => void }

function assemble(body: Kit, face: Kit, arms: [Kit, Kit], mist: number): Npc {
  const root = new THREE.Group(), g = new THREE.Group();
  root.add(g);
  g.add(body.build({ mist }), face.build({ mist }));
  const [l, r] = arms.map((k, i) => { const a = new THREE.Group(); a.add(k.build({ mist })); a.position.set(i ? 0.32 : -0.32, 0.64, 0); g.add(a); return a; });
  return {
    root,
    pose(t, talking) {
      g.position.y = talking ? Math.abs(Math.sin(t * 5)) * 0.06 : Math.sin(t * 2) * 0.01;
      g.rotation.z = talking ? Math.sin(t * 2.5) * 0.045 : 0;
      l.rotation.z = -0.12 - (talking ? 1.9 + Math.sin(t * 7) * 0.35 : 0);
      r.rotation.z = 0.1;
    },
  };
}
function faceOf(y = 0): Kit {
  const f = new Kit();
  for (const s of [-1, 1]) f.glow(sph(.07,10),"#4a2f2a",s*.14,1.02+y,.315,0,0,0,[.85,1.2,.6]).glow(sph(.05,8),"#8a5238",s*.14,.995+y,.334,0,0,0,[.8,.9,.5]).glow(sph(.026,7),"#ffffff",s*.14+.02,1.055+y,.36).glow(sph(.013,6),"#ffffff",s*.14-.02,.985+y,.366).glow(sph(.065,8),"#ff9fae",s*.235,.925+y,.262,0,0,0,[1.15,.62,.5]).glow(box(.07,.014,.02),"#8a5a4a",s*.14,1.135+y,.335,0,0,s*.06);
  return f.glow(tor(0.045, 0.012, PI), "#b04a5e", 0, 0.945 + y, 0.345, 0, 0, PI);
}
const arm = (sleeve: string, hand: string) => new Kit().add(cyl(0.065, 0.085, 0.26, 9), sleeve, 0, -0.1, 0).add(sph(0.08, 9), hand, 0, -0.25, 0);

export function makeNpc(id: PlaceId, mist = 0): Npc {
  const o = LOOK[id], skin = o.skin ?? "#ffdcc2", k = new Kit();
  k.add(cyl(0.2, 0.36, 0.66, 16), o.robe, 0, 0.4, 0).add(cyl(0.365, 0.375, 0.08, 16), o.trim, 0, 0.1, 0).add(cyl(0.285, 0.29, 0.06, 16), o.trim, 0, 0.44, 0);
  k.add(sph(0.36, 18), skin, 0, 1.06, 0, 0, 0, 0, [1.04, 0.96, 0.98]).add(new THREE.SphereGeometry(0.4, 18, 10, 0, PI * 2, 0, PI * 0.5), o.hair, 0, 1.11, -0.04, -0.34);
  for (const s of [-1, 1]) k.add(sph(0.075, 8), skin, s * 0.36, 1.03, 0);
  if (o.long) k.add(sph(0.36, 14), o.hair, 0, 0.92, -0.16, 0, 0, 0, [1.06, 1.15, 0.65]);
  if (o.beard) k.add(sph(0.2, 11), o.beard, 0, 0.84, 0.21, 0, 0, 0, [1.15, 0.85, 0.7]).add(sph(0.08, 8), o.beard, -0.08, 0.965, 0.34, 0, 0, 0.3, [1.4, 0.6, 0.6]).add(sph(0.08, 8), o.beard, 0.08, 0.965, 0.34, 0, 0, -0.3, [1.4, 0.6, 0.6]);
  o.hat?.(k);
  const hand = arm(o.robe, skin);
  o.hold?.(hand);
  return assemble(k, faceOf(), [arm(o.robe, skin), hand], mist);
}

/** 길잡이 토끼 — 조끼, 배낭, 지도 */
export function makeGuide(): Npc {
  const F = "#ffffff", k = new Kit();
  k.add(sph(0.3, 14), F, 0, 0.42, 0, 0, 0, 0, [1, 1.15, 0.9]).add(cyl(0.2, 0.315, 0.36, 16), "#e8486a", 0, 0.52, 0).add(box(0.12, 0.34, 0.05), F, 0, 0.5, 0.27, -0.25).add(sph(0.05, 7), "#ffd25a", 0.1, 0.5, 0.3);
  for (const s of [-1, 1]) k.add(sph(0.13, 9), F, s * 0.15, 0.09, 0.08, 0, 0, 0, [0.9, 0.7, 1.4]);
  k.add(sph(0.12, 9), F, 0, 0.32, -0.3).add(rb(0.42, 0.42, 0.22, 0.09), "#c98d58", 0, 0.6, -0.32).add(cyl(0.08, 0.08, 0.5, 9), "#6fa8dc", 0, 0.86, -0.32, 0, 0, PI / 2);
  k.add(sph(0.36, 18), F, 0, 1.06, 0, 0, 0, 0, [1.06, 0.95, 0.98]).add(sph(0.16, 10), F, 0, 0.95, 0.24, 0, 0, 0, [1.1, 0.7, 0.8]);
  for (const s of [-1, 1]) k.add(sph(0.13, 11), F, s * 0.17, 1.62, -0.03, 0, 0, -s * 0.16, [0.85, 2.5, 0.6]).add(sph(0.08, 9), "#ffc0d0", s * 0.175, 1.62, 0.035, 0, 0, -s * 0.16, [0.8, 2.7, 0.4]);
  k.add(tor(0.21, 0.05), "#ffd25a", 0, 0.74, 0, PI / 2);
  const f = faceOf().glow(sph(0.045, 7), "#ff8fa8", 0, 0.995, 0.375, 0, 0, 0, [1.2, 0.8, 0.7]);
  const map = arm(F, F).add(box(0.42, 0.3, 0.02), "#fff3de", 0, -0.2, 0.17, -0.3).add(box(0.2, 0.025, 0.02), "#e8486a", -0.04, -0.17, 0.19, -0.3, 0, 0.5);
  return assemble(k, f, [arm(F, F), map], 0);
}
