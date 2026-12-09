// Brainy 홈 위키 탭 「볼트 4존 흐름」 (2026-12-09 동욱 「Brainy 홈에 띄워」) — Anatomy 스킬(wheresryan22 · MIT)의 kit 로 만든 그림 한 장 → home/vault-flow.html
// 노트가 00 입구 트레이 → 1 지식영역 서랍 5칸(영역마다 한 벌) → 3 실행 프레스(프로젝트 · 태스크 · 카드) → 4 산출 받침으로 흐르는 기계.
// 숫자는 코드에 넣지 않고 주소로 받는다: vault-flow.html?n=입구,영역1..5,프로젝트,태스크,카드,산출&a=영역1,…,영역5&at=센 시각&theme=light|dark
//   홈은 snapshot/main.flow(맥 dash_sync._export_flow 가 10분마다 셈)를 그대로 넘긴다. 숫자에 따라 바뀌는 더미 · 서랍 카드 · 읽기값 · 설명은 페이지가 그 자리에서 다시 그린다.
// 다시 만들기: node tools/anatomy/vault-flow.mjs — kit 위치 ~/agents/ref/anatomy (ANATOMY 로 바꿀 수 있음). 저장소에는 결과 home/vault-flow.html 만 둔다.
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const KIT = process.env.ANATOMY || join(homedir(), "agents/ref/anatomy");
const k = await import(pathToFileURL(join(KIT, "kit/iso-kit.mjs")).href);
const { kitScript } = await import(pathToFileURL(join(KIT, "scripts/inline-kit.mjs")).href);

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv.find((a) => a.startsWith("--out="))?.slice(6) || join(HERE, "../../home");

const AREAS = ["신앙", "기업", "신체", "자기경영", "관계"]; // 주소에 이름이 없을 때만 쓰는 처음 값
const C0 = { inbox: 0, areas: [0, 0, 0, 0, 0], project: 0, task: 0, card: 0, out: 0 }; // 숫자는 늘 주소로 — 처음 값은 0

// ── 세계 배치 (x: 흐름 방향, y: 앞쪽, z: 위) ───────────
const WIDTH = 640, HEIGHT = 360;
const G = {
  PER: 0.5, CAP: 120, // 노트 한 장 두께 · 더미는 120장 높이까지 그린다
  PLATE: { x: -184, y: -48, w: 368, d: 94, r: 8 },
  HOP: { x: -170, y: -40, w: 40, d: 38, r: 2 },
  HOP_STACK: { x: -165, y: -35, w: 30, d: 28, r: 1 },
  CAB: { x: -112, y: -42, w: 82, d: 42, r: 2 },
  DX: { x0: -109, w: 14, gap: 1.4 },
  PRESS: { x: 2, y: -44, w: 58, d: 34, r: 2 },
  STACK_X: [26, 36, 46],
  TRAY: { x: 88, y: -40, w: 44, d: 34, r: 2 },
  OUT_STACK: { x: 92, y: -36, w: 36, d: 26, r: 1 },
};
const PLATE_H = 12, FOOT_H = 5;
const RAIL_Y = [18, 27], RAIL_X = [-170, 168];
const CAR_Y = 16, CAR_D = 17, CAR_TOP = 8, CARD_T = 1.4;
const CARD_Y = 18.5, CARD_D = 12, CARD_W = 18;
const CAB_Z = [0, 3, 33, 36];
const DRAWER_OPEN = 12;
const drawerMid = (i) => G.DX.x0 + i * (G.DX.w + G.DX.gap) + G.DX.w / 2;
const COLUMN = { x: 6, y: -42, w: 14, d: 14, r: 1.5 };
const ARM = { x: 7, y: -42, w: 12, d: 76, r: 1.5 };
const ARM_Z = [62, 70];
const RAM = [ARM.x + ARM.w / 2, CARD_Y + CARD_D / 2];
const RAM_REST = 32, RAM_DOWN = CAR_TOP + CARD_T;
const SLEEVE_Z = 44; // 램 막대가 드나드는 통 (누를 때도 막대 끝이 통 안에 남는다)
const STOPS = [
  { x: G.HOP.x + G.HOP.w / 2, kind: "in" },
  ...AREAS.map((_, i) => ({ x: drawerMid(i), kind: "drawer", i })),
  { x: RAM[0], kind: "act" },
  { x: G.TRAY.x + G.TRAY.w / 2, kind: "out" },
];

const P = k.fitProjection(
  [...k.boxCorners(G.PLATE, -PLATE_H - FOOT_H, 0), [ARM.x, ARM.y, ARM_Z[1] + 4], [COLUMN.x, COLUMN.y, ARM_Z[1] + 4], [ARM.x + ARM.w, ARM.y + ARM.d, ARM_Z[1]],
    [G.OUT_STACK.x, G.OUT_STACK.y, 3 + G.CAP * G.PER + 6]],
  WIDTH, HEIGHT, { pad: 22, azimuth: 60 },
);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

// ── 숫자에 따라 바뀌는 부분: 만들 때(k)와 페이지(K)가 같은 함수를 쓴다 ──
// 노트 더미: 한 덩어리 + 5장마다 띠 (모든 더미가 같은 눈금, 120장 높이까지)
function stackSvg(K, P, G, plan, z, n) {
  const m = Math.min(n, G.CAP);
  if (m <= 0) return K.lineSvg(K.planOutline(plan, z + 0.05, P, 3), { tone: "faint" });
  const seams = [];
  for (let j = 5; j < m; j += 5) seams.push(K.sideSeam(plan, z + j * G.PER, P, 3));
  return K.solidSvg(K.slabOf(plan, z, m * G.PER, P, 3, 0.4), { tone: "hi", crease: "lo", inner: K.lineSvg(seams.join(""), { tone: "faint" }) });
}
// 00 입구: 네 기둥 트레이 (기둥은 더미보다 조금 높게)
function hopperSvg(K, P, G, n) {
  const H = G.HOP, out = [`<path class="iso-halo" d="${K.haloOf(H, 0, 3, P)}" style="filter:blur(3px)"/>`];
  out.push(K.solidSvg(K.slabOf(H, 0, 3, P, 4, 0.6), { tone: "mid" }));
  out.push(K.lineSvg(K.planOutline(K.insetPlan(H, 2.5), 3, P, 3), { tone: "faint" }));
  const top = 3 + Math.max(17, Math.min(n, G.CAP) * G.PER + 3);
  const posts = K.corners(H, 2.6).sort((a, b) => K.depthOf([a[0], a[1], 0], P) - K.depthOf([b[0], b[1], 0], P));
  const post = ([x, y]) => K.solidSvg(K.cylinder(x, y, 1.6, 3, top - 3, P, 16, 0.3), { tone: "mid" }) + K.solidSvg(K.cylinder(x, y, 2.1, top, 1.4, P, 16), { tone: "mid" });
  out.push(posts.slice(0, 2).map(post).join(""));
  out.push(stackSvg(K, P, G, G.HOP_STACK, 3, n));
  out.push(posts.slice(2).map(post).join(""));
  return out.join("");
}
// 서랍 한 칸: 앞판 · 손잡이 · 이름표, 열리면 바닥 · 옆벽 · 세운 카드(그 영역 노트 수)
function drawerSvg(K, P, i, open, cards, X) {
  const x = X.x0 + i * (X.w + X.gap), out = [];
  if (open > 0.5) {
    const y0 = Math.max(0.2, open - 34);
    const tray = (dx, w, z0, h) => K.solidSvg(K.slabOf({ x: x + dx, y: y0, w, d: open - y0, r: 0 }, z0, h, P, 2), { tone: "mid", crease: "none" });
    out.push(tray(0.8, 12.4, 7, 1));
    out.push(tray(0.8, 1, 8, 13));
    for (let j = cards - 1; j >= 0; j--) {
      const yc = open - 3.2 - j * 2.4;
      if (yc - 0.6 < 0.4) continue;
      out.push(K.solidSvg(K.slabOf({ x: x + 2.4, y: yc - 0.6, w: 9.2, d: 0.6, r: 0 }, 8, 25, P, 2), { tone: "hi", crease: "lo" }));
    }
    out.push(tray(12.2, 1, 8, 13));
  }
  out.push(K.solidSvg(K.slabOf({ x, y: open, w: X.w, d: 1.6, r: 0.6 }, 6, 24, P, 3, 0.4), { tone: "mid" }));
  out.push(K.solidSvg(K.slabOf({ x: x + 3.5, y: open + 1.6, w: 7, d: 0.4, r: 0.2 }, 13, 5, P, 2), { tone: "lo", crease: "none" }));
  out.push(K.solidSvg(K.slabOf({ x: x + 4.5, y: open + 1.6, w: 5, d: 1.6, r: 0.6 }, 22, 2.2, P, 3), { tone: "mid" }));
  out.push(K.dotsSvg([K.iso([x + 4.2, open + 2, 23.1], P), K.iso([x + 9.8, open + 2, 23.1], P)], { size: 0.4 }));
  return out.join("");
}
// 3 실행 바닥판 위 세 더미(프로젝트 · 태스크 · 카드)
function pressStacksSvg(K, P, G, ns) {
  return ns.map((n, i) => {
    const plan = { x: G.STACK_X[i], y: -34, w: 8, d: 16, r: 0.8 };
    return K.solidSvg(K.slabOf(K.insetPlan(plan, -1), 6, 1.2, P, 3), { tone: "lo" }) + stackSvg(K, P, G, plan, 7.2, n);
  }).join("");
}
// 4 산출: 뒤 모서리 안내 기둥 + 완성물 더미
function outSvg(K, P, G, n) {
  const g = K.corners(G.OUT_STACK, -1.6).sort((a, b) => K.depthOf([a[0], a[1], 0], P) - K.depthOf([b[0], b[1], 0], P))[0];
  return K.solidSvg(K.cylinder(g[0], g[1], 1.3, 3, Math.min(n, G.CAP) * G.PER + 6, P, 16, 0.3), { tone: "mid" }) + stackSvg(K, P, G, G.OUT_STACK, 3, n);
}

// ── 늘 같은 부분 ─────────────────────────────
function plate() {
  const PL = G.PLATE, out = [`<path class="iso-halo" d="${k.haloOf(PL, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PL, 22))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PL, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PL, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PL, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  const strip = { x: -166, y: PL.y + PL.d - 9, w: 330, d: 5, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [1.8, 3.4], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 3, 0.6]), at([strip.x + strip.w - 2, strip.y + 3, 0.6])], { size: 0.45 }));
  return out.join("");
}
function cabinet() {
  const CB = G.CAB, out = [`<path class="iso-halo" d="${k.haloOf(CB, 0, CAB_Z[3], P)}" style="filter:blur(4px)"/>`];
  out.push(S(k.slabOf(k.insetPlan(CB, -1), CAB_Z[0], CAB_Z[1], P, 4, 0.5), { tone: "lo" }));
  out.push(S(k.slabOf(CB, CAB_Z[1], CAB_Z[2] - CAB_Z[1], P, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(CB, 18.5, P, 4), { tone: "faint" }) }));
  out.push(S(k.slabOf(k.insetPlan(CB, -1.2), CAB_Z[2], CAB_Z[3] - CAB_Z[2], P, 4, 0.8), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(CB, 4), CAB_Z[3], P, 3), { tone: "faint" }));
  out.push(D(k.corners(CB, 3).map(([x, y]) => at([x, y, CAB_Z[3]])), { size: 0.45 }));
  out.push(k.faceTextSvg(k.topMatrix([CB.x + CB.w / 2, CB.y + CB.d - 8], CAB_Z[3], P, "x"), "1", { size: 6, tone: "mid", anchor: "middle" }));
  return out.join("");
}
function pressBody() {
  const PR = G.PRESS, out = [`<path class="iso-halo" d="${k.haloOf(PR, 0, 6, P)}" style="filter:blur(4px)"/>`];
  out.push(S(k.slabOf(PR, 0, 6, P, 4, 0.8), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PR, 3), 6, P, 3), { tone: "faint" }));
  out.push(D(k.corners(PR, 3).map(([x, y]) => at([x, y, 6])), { size: 0.45 }));
  out.push(S(k.slabOf(COLUMN, 6, ARM_Z[0] - 6, P, 4, 0.6), { tone: "mid", inner: L([20, 40].map((z) => k.sideSeam(COLUMN, z, P, 4)).join(""), { tone: "faint" }) }));
  return out.join("");
}
function ram() {
  const out = [];
  const head = { x: RAM[0] - 8, y: RAM[1] - 6, w: 16, d: 12, r: 1.2 };
  out.push(S(k.slabOf(head, 0, 4, P, 3, 0.5), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(head, 2), 4, P, 3), { tone: "faint" }));
  out.push(S(k.cylinder(RAM[0], RAM[1], 3.4, 4, 2.5, P, 24), { tone: "mid" }));
  out.push(S(k.cylinder(RAM[0], RAM[1], 2, 6.5, ARM_Z[1] - RAM_REST - 6.5, P, 18), { tone: "hi", crease: "none" }));
  return out.join("");
}
function arm() {
  const out = [];
  out.push(S(k.slabOf(ARM, ARM_Z[0], ARM_Z[1] - ARM_Z[0], P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(ARM, 66, P, 4), { tone: "faint" }) }));
  out.push(S(k.cylinder(RAM[0], RAM[1], 3.4, SLEEVE_Z, ARM_Z[0] - 3 - SLEEVE_Z, P, 24, 0.3), { tone: "mid", inner: L(k.sideArc(RAM[0], RAM[1], 3.4, SLEEVE_Z + 4, P, 16), { tone: "faint" }) }));
  out.push(S(k.cylinder(RAM[0], RAM[1], 5, ARM_Z[0] - 3, 3, P, 28), { tone: "mid" }));
  out.push(D([-34, -12, 10, 28].map((y) => at([ARM.x + ARM.w / 2, y, ARM_Z[1]])), { size: 0.45 }));
  const wheel = [ARM.x + ARM.w / 2, -35];
  out.push(S(k.cylinder(wheel[0], wheel[1], 2.4, ARM_Z[1], 3, P, 18), { tone: "mid" }));
  out.push(S(k.cylinder(wheel[0], wheel[1], 7, ARM_Z[1] + 3, 2.4, P, 40, 0.4), { tone: "mid" }));
  out.push(L(k.knurl(wheel[0], wheel[1], 7, ARM_Z[1] + 3, ARM_Z[1] + 5.4, 40, P), { tone: "lo" }));
  out.push(L(k.lineOnTop([wheel[0], wheel[1]], [wheel[0] + 6, wheel[1] + 2], ARM_Z[1] + 5.4, P), { tone: "hi" }));
  out.push(D([at([wheel[0], wheel[1], ARM_Z[1] + 5.4])], { size: 0.5, tone: "hi" }));
  return out.join("");
}
function trayBase() {
  const T = G.TRAY, out = [`<path class="iso-halo" d="${k.haloOf(T, 0, 3, P)}" style="filter:blur(3px)"/>`];
  out.push(S(k.slabOf(T, 0, 3, P, 4, 0.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(T, 2.5), 3, P, 3), { tone: "faint" }));
  return out.join("");
}
// 칸 번호판: 폴더 앞 번호(00 · 3 · 4 — 1 은 캐비닛 위에 새김)
function tags() {
  const out = [];
  for (const [x, text] of [[STOPS[0].x, "00"], [G.PRESS.x + G.PRESS.w / 2 + 8, "3"], [STOPS[7].x, "4"]]) {
    const tag = { x: x - 8, y: 2, w: 16, d: 8, r: 1 };
    out.push(S(k.slabOf(tag, 0, 0.8, P, 3, 0.3), { tone: "lo", crease: "none" }));
    out.push(D([at([tag.x + 1.8, tag.y + 4, 0.8]), at([tag.x + tag.w - 1.8, tag.y + 4, 0.8])], { size: 0.4 }));
    out.push(k.faceTextSvg(k.topMatrix([x, tag.y + 5.6], 0.8, P, "x"), text, { size: 4.6, tone: "hi", anchor: "middle" }));
  }
  return out.join("");
}
function rails() {
  const out = [];
  for (const x of [RAIL_X[0] - 5, RAIL_X[1]]) {
    out.push(S(k.slabOf({ x, y: RAIL_Y[0] - 3, w: 5, d: RAIL_Y[1] - RAIL_Y[0] + 10, r: 1.2 }, 0, 7, P, 3, 0.5), { tone: "mid" }));
    out.push(D([at([x + 2.5, RAIL_Y[0], 7]), at([x + 2.5, RAIL_Y[1] + 4, 7])], { size: 0.45 }));
  }
  for (const y of RAIL_Y) {
    out.push(S(k.slabOf({ x: RAIL_X[0], y, w: RAIL_X[1] - RAIL_X[0], d: 4, r: 1 }, 0, 3, P, 3, 0.4), { tone: "mid" }));
    out.push(D([-120, -40, 40, 120].map((x) => at([x, y + 2, 3])), { size: 0.4 }));
  }
  return out.join("");
}
// 운반대: 레일 위 수레와 그 위의 노트 한 장(빛나는 부분)
function carriage() {
  const plan = { x: -15, y: CAR_Y, w: 30, d: CAR_D, r: 2 };
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(plan, 3), 3, 0.1, P)}" style="filter:blur(4px)"/>`];
  for (const [x, y] of byDepth([[-10, RAIL_Y[0] + 2], [10, RAIL_Y[0] + 2], [-10, RAIL_Y[1] + 2], [10, RAIL_Y[1] + 2]])) out.push(S(k.cylinder(x, y, 2.6, 2, 1.6, P, 16), { tone: "lo" }));
  out.push(S(k.slabOf(plan, 3.6, CAR_TOP - 3.6, P, 4, 0.6), { tone: "mid" }));
  out.push(D([-12, 12].flatMap((x) => [at([x, CAR_Y + 2, CAR_TOP]), at([x, CAR_Y + CAR_D - 2, CAR_TOP])]), { size: 0.4, tone: "lo" }));
  const knob = [13, CAR_Y + CAR_D + 2.6];
  out.push(S(k.slabOf({ x: knob[0] - 1.4, y: CAR_Y + CAR_D - 0.5, w: 2.8, d: 2.4, r: 0.6 }, 4.4, 2.4, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(knob[0], knob[1], 2.6, 3.6, 4.4, P, 18), { tone: "mid" }));
  out.push(L(k.knurl(knob[0], knob[1], 2.6, 3.6, 8, 16, P), { tone: "lo" }));
  const card = { x: -CARD_W / 2, y: CARD_Y, w: CARD_W, d: CARD_D, r: 0.6 };
  out.push(S(k.slabOf(card, CAR_TOP, CARD_T, P, 2), { tone: "hi", lit: true }));
  out.push(L([3, 5.5, 8].map((dy) => k.lineOnTop([card.x + 3, card.y + dy], [card.x + (dy === 8 ? 10 : 15), card.y + dy], CAR_TOP + CARD_T, P)).join(""), { tone: "lo", free: true }));
  return out.join("");
}

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "볼트의 노트 흐름을 한 대의 기계로 그렸다. 레일 위 수레가 노트 한 장을 싣고 왼쪽부터 네 칸을 돈다: 00 입구 트레이, 1 지식영역 서랍 다섯 칸, 3 실행 프레스, 4 산출 받침.",
  body: [
    plate(),
    `<g data-part="hopper">${hopperSvg(k, P, G, C0.inbox)}</g>`,
    cabinet(),
    `<g data-part="drawers">${AREAS.map((_, i) => drawerSvg(k, P, i, 0, 0, G.DX)).join("")}</g>`,
    pressBody(),
    `<g data-part="press-stacks">${pressStacksSvg(k, P, G, [0, 0, 0])}</g>`,
    trayBase(),
    `<g data-part="out">${outSvg(k, P, G, 0)}</g>`,
    tags(), rails(),
    `<g data-part="carriage" transform="${k.translateAlong(P, [STOPS[0].x, 0, 0])}">${carriage()}</g>`,
    `<g data-part="ram" transform="${k.translateAlong(P, [0, 0, RAM_REST])}">${ram()}</g>`,
    arm(),
  ],
});

const live = `
const P = ${JSON.stringify(P)};
const G = ${JSON.stringify(G)};
const STOPS = ${JSON.stringify(STOPS)};
const OPEN = ${DRAWER_OPEN}, RAM_REST = ${RAM_REST}, RAM_DOWN = ${RAM_DOWN};
const K = { solidSvg, slabOf, lineSvg, dotsSvg, iso, planOutline, insetPlan, sideSeam, haloOf, corners, cylinder, depthOf };
const stackSvg = ${stackSvg.toString()};
const hopperSvg = ${hopperSvg.toString()};
const drawerSvg = ${drawerSvg.toString()};
const pressStacksSvg = ${pressStacksSvg.toString()};
const outSvg = ${outSvg.toString()};
// 주소에서 숫자 · 영역 이름 · 센 시각 · 색 (홈이 snapshot/main.flow 를 넘긴다)
const Q = new URLSearchParams(location.search);
const N = String(Q.get("n") || "").split(",").map((v) => { const x = Number(v); return Number.isInteger(x) && x >= 0 && x < 100000 ? x : 0; });
while (N.length < 10) N.push(0);
const NAMES = String(Q.get("a") || ${JSON.stringify(AREAS.join(","))}).split(",").map((s) => s.trim().slice(0, 8));
while (NAMES.length < 5) NAMES.push("영역");
const C = { inbox: N[0], areas: N.slice(1, 6), project: N[6], task: N[7], card: N[8], out: N[9] };
const AT = String(Q.get("at") || "").slice(0, 16).replace("T", " ");
const TH = Q.get("theme");
document.body.dataset.theme = TH === "light" || TH === "dark" ? TH : (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
if (window.frameElement) {   // 앱 안(iframe): 위아래 여백 없이, 높이는 내용만큼 (안쪽 스크롤 없게)
  const pg = document.querySelector(".iso-page"); pg.style.margin = "0 auto"; pg.style.width = "100%"; document.documentElement.style.overflow = "hidden"; document.body.style.background = "transparent"; document.documentElement.style.colorScheme = document.body.dataset.theme; document.querySelector(".iso-figure").style.margin = "0";
  const fit = () => { window.frameElement.style.height = document.documentElement.scrollHeight + "px"; };
  new ResizeObserver(fit).observe(document.body); fit();
}
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
svg.querySelector('[data-part="hopper"]').innerHTML = hopperSvg(K, P, G, C.inbox);
svg.querySelector('[data-part="press-stacks"]').innerHTML = pressStacksSvg(K, P, G, [C.project, C.task, C.card]);
svg.querySelector('[data-part="out"]').innerHTML = outSvg(K, P, G, C.out);
const known = C.areas.reduce((a, b) => a + b, 0);
const empty = NAMES.filter((_, i) => !C.areas[i]);
document.querySelector(".iso-caption").textContent = "노트는 왼쪽에서 오른쪽으로 흐른다: 00 입구(분류 대기) → 1 지식영역 서랍(영역마다 한 벌만, 다시 쓸 땐 링크로) → 3 실행(프로젝트 · 태스크 · 카드로 찍어 냄) → 4 산출(완성물). 숫자는 " + (AT ? AT + " 에 맥이 센 " : "") + "볼트의 노트 수다 (CLAUDE.md 뺌, 4_Outputs 의 에이전트 볼트 사본 뺌, 10분마다 다시 셈). 지식 서랍 " + known + "장 · 실행 카드 " + C.card + "장" + (empty.length ? " — " + empty.join(" · ") + " 서랍은 아직 비어 있다." : ".") + " 더미는 120장 높이까지 그린다.";
svg.setAttribute("aria-label", "볼트 4존 흐름 기계. 00 입구 " + C.inbox + "장, 지식영역 " + NAMES.map((a, i) => a + " " + C.areas[i]).join(", ") + ", 실행 프로젝트 " + C.project + " · 태스크 " + C.task + " · 카드 " + C.card + ", 산출 " + C.out + "장.");
const car = svg.querySelector('[data-part="carriage"]');
const ramG = svg.querySelector('[data-part="ram"]');
const drawerG = svg.querySelector('[data-part="drawers"]');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const say = (s) => {
  if (s.kind === "in") return "00 입구 · 분류 대기 " + C.inbox + "장";
  if (s.kind === "drawer") return "1 지식영역 · " + NAMES[s.i] + " " + C.areas[s.i] + "장";
  if (s.kind === "act") return "3 실행 · 프로젝트 " + C.project + " · 태스크 " + C.task + " · 카드 " + C.card;
  return "4 산출 · " + C.out + "장";
};
const TOUR = [];
for (let i = 0; i < 5; i++) TOUR.push(0, 1 + i, 6, 7);
const DWELL = 3.2;
let x = STOPS[0].x, stop = 0, opens = [0, 0, 0, 0, 0], ramZ = RAM_REST;
let frame = 0, last = 0, clock = 0, touring = true, visible = false, idle = 0, drawn = "";
function draw() {
  car.setAttribute("transform", translateAlong(P, [x, 0, 0]));
  ramG.setAttribute("transform", translateAlong(P, [0, 0, ramZ]));
  const key = opens.map((o) => o.toFixed(2)).join();
  if (key !== drawn) { drawn = key; drawerG.innerHTML = opens.map((o, i) => drawerSvg(K, P, i, o, C.areas[i], G.DX)).join(""); }
  const s = STOPS[stop];
  const text = Math.abs(x - s.x) > 1.5 ? "옮기는 중 → " + say(s).split(" · ")[0] : say(s);
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", String(stop));
  stage.setAttribute("aria-valuetext", text);
}
const ease = (v, t, dt, tau, calm) => { if (calm) return t; const n = v + (t - v) * (1 - Math.exp(-dt / tau)); return Math.abs(t - n) < 0.02 ? t : n; };
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60; last = now;
  const calm = still.matches;
  let phase = 1.5;
  if (touring) { clock += dt; stop = TOUR[Math.floor(clock / DWELL) % TOUR.length]; phase = clock % DWELL; }
  const s = STOPS[stop];
  x = ease(x, s.x, dt, 0.32, calm);
  const hold = Math.abs(x - s.x) < 1 && phase > 0.8 && phase < 2.5;
  opens = opens.map((o, i) => ease(o, s.kind === "drawer" && s.i === i && hold ? OPEN : 0, dt, 0.22, calm));
  ramZ = ease(ramZ, s.kind === "act" && hold && phase < 1.8 ? RAM_DOWN : RAM_REST, dt, 0.12, calm);
  draw();
  const settled = !touring && x === s.x && ramZ === (s.kind === "act" ? RAM_DOWN : RAM_REST) && opens.every((o, i) => o === (s.kind === "drawer" && s.i === i ? OPEN : 0));
  frame = visible && !settled ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (next) => { touring = false; stop = Math.max(0, Math.min(STOPS.length - 1, next)); clearTimeout(idle); idle = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 5000); run(); };
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
if (still.matches) touring = false;
const screenX = STOPS.map((s) => iso([s.x, 24, 9], P)[0]);
const pick = (ev) => {
  const box = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
  const px = vb.x + (ev.clientX - box.left) / box.width * vb.width;
  let best = 0; screenX.forEach((sx, i) => { if (Math.abs(sx - px) < Math.abs(screenX[best] - px)) best = i; });
  if (best !== stop || touring) steer(best);
};
stage.addEventListener("pointermove", pick);
stage.addEventListener("pointerdown", pick);
stage.addEventListener("keydown", (ev) => {
  let to = null;
  if (ev.key === "ArrowRight" || ev.key === "ArrowUp") to = stop + 1;
  if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") to = stop - 1;
  if (ev.key === "Home") to = 0; if (ev.key === "End") to = STOPS.length - 1;
  if (to === null) return; ev.preventDefault(); steer(to);
});
draw();
`;

const body = k.plateHtml({
  fig: "볼트 구조",
  title: "4존 흐름",
  hint: "칸에 마우스를 올리거나 눌러 보세요 · ← →",
  readout: "00 입구",
  keys: [
    { mark: "lit", label: "수레 위 노트 한 장 — 지금 흐르는 노트" },
    { mark: "raised", label: `노트 더미 — 한 장이 ${G.PER} 두께, 5장마다 띠` },
    { mark: "edge", label: "번호판 00 · 1 · 3 · 4 = 볼트 폴더 번호" },
  ],
  caption: "숫자를 불러오는 중…",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="볼트 4존 흐름: 좌우 화살표로 수레를 칸마다 옮긴다" aria-valuemin="0" aria-valuemax="${STOPS.length - 1}" aria-valuenow="0">${svg}</div>`,
});

const html = k.pageHtml({ title: "볼트 4존 흐름", theme: "light", body, script: kitScript() + live }).replace('<html lang="en">', `<!-- 그림 도구: Anatomy kit (github.com/wheresryan22/anatomy) · 다시 만들기: tools/anatomy/vault-flow.mjs\n${readFileSync(join(KIT, "LICENSE"), "utf8").replace(/--/g, "-")}-->\n<html lang="ko">`);
writeFileSync(join(OUT, "vault-flow.html"), html);
console.log("wrote", join(OUT, "vault-flow.html"));
