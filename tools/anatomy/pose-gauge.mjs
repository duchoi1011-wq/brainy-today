// 운동 자세 앱 「판정 원리 그림」 (2026-12-09 동욱 「앱에 넣어 봐」) — Anatomy 스킬(wheresryan22 · MIT)의 kit 로 만든 그림 한 장 → pose/gauge.html
// 판정 = 반복마다 가장 굽은 장면의 무릎 각도를 위키 기준과 견줘 ±15° 맞음 · ±25° 거의 (src/pose.html judge · pose-cam.js).
// 기준 각도 · 폭 · 화면 색은 코드에 넣지 않고 주소로 받는다: gauge.html?ref=65&ok=15&near=25&theme=light|dark
// 단순화: 정강이는 고정, 엉덩이만 기둥을 따라 내려간다(넓적다리 봉은 무릎 축을 지나는 망원 봉). 몸통 · 팔꿈치 판정은 그리지 않는다.
// 다시 만들기: node tools/anatomy/pose-gauge.mjs — kit 위치 ~/agents/ref/anatomy (ANATOMY 로 바꿀 수 있음). 저장소에는 결과 pose/gauge.html 만 둔다.
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const KIT = process.env.ANATOMY || join(homedir(), "agents/ref/anatomy");
const k = await import(pathToFileURL(join(KIT, "kit/iso-kit.mjs")).href);
const { kitScript } = await import(pathToFileURL(join(KIT, "scripts/inline-kit.mjs")).href);

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv.find((a) => a.startsWith("--out="))?.slice(6) || join(HERE, "../../pose");

const WIDTH = 600, HEIGHT = 400;
const REF = 65, OK = 15, NEAR = 25; // 주소에 값이 없을 때만 쓰는 처음 값 (위키 스쿼트 · 동윤 어깨너비 맨 아래)
const PLATE = { x: -120, y: -40, w: 230, d: 96, r: 8 };
const PLATE_H = 10, FOOT_H = 5;
const LEG_Y = 14; // 다리가 움직이는 면
const ANKLE = [-6, LEG_Y, 10];
const KNEE = [34, LEG_Y, 74];
const POST = [-66, LEG_Y]; // 엉덩이 기둥
const POST_TOP = 200;
const HIP_RANGE = [30, 188]; // 엉덩이 높이 (월드 z)
const BOARD = { x: -6, y: -18, w: 80, d: 4, r: 1 }; // 각도판 (세운 판)
const BOARD_Z = [36, 112];
const FACE_Y = BOARD.y + BOARD.d;
const ARC_R = 30;
const LAMP = [84, 36];

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [POST[0], POST[1], POST_TOP + 4], [BOARD.x + BOARD.w, BOARD.y, BOARD_Z[1]]],
  WIDTH, HEIGHT, { pad: 26, azimuth: 40 },
);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const rad = (deg) => (deg * Math.PI) / 180;

// 무릎 각도: 무릎에서 엉덩이로 · 무릎에서 발목으로 가는 두 방향 사이
function kneeAngle(hipZ) {
  const h = [POST[0] - KNEE[0], hipZ - KNEE[2]];
  const a = [ANKLE[0] - KNEE[0], ANKLE[2] - KNEE[2]];
  const cos = (h[0] * a[0] + h[1] * a[1]) / (Math.hypot(...h) * Math.hypot(...a));
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}
const SHIN_DIR = Math.atan2(ANKLE[2] - KNEE[2], ANKLE[0] - KNEE[0]); // x–z 면에서 정강이 방향
// 각도판 위 θ(무릎 각도)가 가리키는 점: 정강이 방향에서 엉덩이 쪽으로 θ만큼 돌린 방향
// 방향 부호 확인: θ=그때 무릎 각도면 바늘이 엉덩이 쪽을 가리켜야 한다
const sign = (() => {
  const z = 110, th = kneeAngle(z);
  const want = Math.atan2(z - KNEE[2], POST[0] - KNEE[0]);
  const t1 = SHIN_DIR + rad(th), t2 = SHIN_DIR - rad(th);
  const diff = (u) => Math.abs(Math.atan2(Math.sin(u - want), Math.cos(u - want)));
  return diff(t1) < diff(t2) ? 1 : -1;
})();
const onBoard = (theta, r, y = FACE_Y) => {
  const dir = SHIN_DIR + sign * rad(theta);
  return [KNEE[0] + Math.cos(dir) * r, y, KNEE[2] + Math.sin(dir) * r];
};
const arcPath = (from, to, r, steps = 40) => k.pathOf(Array.from({ length: steps + 1 }, (_, i) => at(onBoard(from + ((to - from) * i) / steps, r))));

// 화면에서 굵기가 있는 봉 (두 끝 + 반지름)
function rodPaths(p, q, w) {
  const a = at(p), b = at(q);
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * w, ny = (dx / len) * w;
  const cap = (c, sx, sy, flip) => {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = Math.PI * (i / 8);
      pts.push([c[0] + nx * Math.cos(t) * flip + (sx * Math.sin(t)) , c[1] + ny * Math.cos(t) * flip + (sy * Math.sin(t))]);
    }
    return pts;
  };
  const ux = (dx / len) * w, uy = (dy / len) * w;
  const ring = [...cap(a, -ux, -uy, 1), ...cap(b, ux, uy, -1)];
  const d = k.pathOf(ring, true);
  const shine = k.pathOf([[a[0] + nx * 0.45, a[1] + ny * 0.45], [b[0] + nx * 0.45, b[1] + ny * 0.45]]);
  return { fill: d, outline: d, shine };
}
const rodSvg = (p, q, w, tone = "hi", lit = false) => {
  const r = rodPaths(p, q, w);
  return `<g class="iso-solid"${lit ? " data-lit" : ""}><path class="iso-fill" d="${r.fill}"/><path class="iso-line" data-tone="faint" data-free="" d="${r.shine}"/><path class="iso-line iso-edge" data-tone="${tone}" d="${r.outline}"/></g>`;
};

function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of k.corners(PLATE, 20).sort((m, n) => k.depthOf([m[0], m[1], 0], P) - k.depthOf([n[0], n[1], 0], P))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.4), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // 앞쪽 눈금자
  const strip = { x: -100, y: PLATE.y + PLATE.d - 14, w: 150, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const t = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));
  // 이름판
  const tag = { x: 58, y: PLATE.y + PLATE.d - 22, w: 40, d: 14, r: 1.2 };
  out.push(S(k.slabOf(tag, 0, 0.8, P, 3, 0.3), { tone: "lo", crease: "none" }));
  out.push(k.faceTextSvg(k.topMatrix([tag.x + 4, tag.y + 9], 0.8, P, "x"), "KNEE · 15 / 25", { size: 3, tone: "mid" }));
  out.push(D([at([tag.x + 2, tag.y + 2, 0.8]), at([tag.x + tag.w - 2, tag.y + 2, 0.8])], { size: 0.4 }));
  return out.join("");
}

function board() {
  const out = [];
  // 받침 기둥 둘
  for (const x of [BOARD.x + 10, BOARD.x + BOARD.w - 10]) {
    out.push(S(k.cylinder(x, BOARD.y + 2, 4, 0, 2, P, 24), { tone: "lo" }));
    out.push(S(k.cylinder(x, BOARD.y + 2, 2.4, 2, BOARD_Z[0] - 2, P, 20), { tone: "mid", crease: "none" }));
  }
  out.push(S(k.slabOf(BOARD, BOARD_Z[0], BOARD_Z[1] - BOARD_Z[0], P, 3, 0.4), { tone: "mid" }));
  // 각도판 눈금: 0~130°, 10°마다 긴 눈금
  const minor = [], major = [];
  for (let th = 20; th <= 140; th += 2) {
    const long = th % 10 === 0;
    const r0 = ARC_R - (long ? 5 : 2.6);
    (long ? major : minor).push(k.pathOf([at(onBoard(th, r0)), at(onBoard(th, ARC_R))]));
  }
  out.push(L(arcPath(20, 140, ARC_R), { tone: "lo" }));
  out.push(L(minor.join(""), { tone: "lo" }), L(major.join(""), { tone: "mid" }));
  // 통과 칸 (기준 ± 허용)
  // 맞음 · 거의 칸과 기준 눈금은 주소 값으로 그린다 (live)
  out.push(`<path data-part="near" class="iso-line" data-tone="mid" data-free="" d="${arcPath(REF - NEAR, REF + NEAR, ARC_R + 3)}" style="stroke-width:1.4"/>`);
  out.push(`<path data-part="okband" class="iso-line" data-tone="green" data-free="" d="${arcPath(REF - OK, REF + OK, ARC_R + 3)}" style="stroke-width:2.4"/>`);
  out.push(`<path data-part="reftick" class="iso-line" data-tone="hi" data-free="" d="${k.pathOf([at(onBoard(REF, ARC_R - 6)), at(onBoard(REF, ARC_R + 5))])}"/>`);
  for (const th of [40, 60, 80, 100, 120]) {
    const p = onBoard(th, ARC_R + 9);
    out.push(k.faceTextSvg(k.sideMatrix(p, p[2], P, "right"), String(th), { size: 3.2, tone: "lo", anchor: "middle" }));
  }
  // 판 모서리 나사
  const sc = [[BOARD.x + 4, BOARD_Z[0] + 4], [BOARD.x + BOARD.w - 4, BOARD_Z[0] + 4], [BOARD.x + 4, BOARD_Z[1] - 4], [BOARD.x + BOARD.w - 4, BOARD_Z[1] - 4]];
  out.push(D(sc.map(([x, z]) => at([x, FACE_Y, z])), { size: 0.5 }));
  return out.join("");
}

function post() {
  const out = [];
  const [x, y] = POST;
  out.push(S(k.cylinder(x, y, 9, 0, 3, P, 32, 0.4), { tone: "lo" }));
  out.push(S(k.cylinder(x, y, 6, 3, 5, P, 28), { tone: "mid" }));
  out.push(S(k.cylinder(x, y, 3.4, 8, POST_TOP - 8, P, 24), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(x, y, 4.4, POST_TOP, 3, P, 24, 0.3), { tone: "mid" }));
  out.push(D([at([x, y, POST_TOP + 3])], { size: 0.5, tone: "hi" }));
  return out.join("");
}

function ankle() {
  const out = [];
  const blk = { x: ANKLE[0] - 12, y: LEG_Y - 9, w: 24, d: 18, r: 2 };
  out.push(S(k.slabOf(blk, 0, ANKLE[2] - 3, P, 4, 0.6), { tone: "mid" }));
  out.push(D(k.corners(blk, 3).map(([x, y]) => at([x, y, ANKLE[2] - 3])), { size: 0.45 }));
  out.push(S(k.cylinder(ANKLE[0], LEG_Y, 4, ANKLE[2] - 3, 4, P, 20), { tone: "mid" }));
  return out.join("");
}

function knee() {
  const out = [];
  out.push(`<path class="iso-line" data-tone="lo" d="${k.sideRing([KNEE[0], LEG_Y + 3, KNEE[2]], 7, "y", P, 32)}"/>`);
  out.push(`<path class="iso-line" data-tone="mid" d="${k.sideRing([KNEE[0], LEG_Y + 3, KNEE[2]], 4.2, "y", P, 24)}"/>`);
  out.push(D([at([KNEE[0], LEG_Y + 3, KNEE[2]])], { size: 0.9, tone: "hi" }));
  // 무릎 축이 각도판으로 이어지는 짧은 축
  out.push(L(k.pathOf([at([KNEE[0], FACE_Y, KNEE[2]]), at([KNEE[0], LEG_Y + 3, KNEE[2]])]), { tone: "mid" }));
  return out.join("");
}

function lamp(on) {
  const out = [];
  const [x, y] = LAMP;
  out.push(S(k.cylinder(x, y, 8, 0, 3, P, 32, 0.4), { tone: "lo" }));
  out.push(S(k.cylinder(x, y, 5.2, 3, 4, P, 28), { tone: "mid" }));
  out.push(`<g data-part="lamp">${S(k.cylinder(x, y, 3.8, 7, 5, P, 28, 0.4), { tone: "hi", lit: on })}</g>`);
  out.push(L(k.knurl(x, y, 5.2, 3, 7, 30, P), { tone: "lo" }));
  return out.join("");
}

const hip0 = 120;
const hipPoint = (z) => [POST[0], LEG_Y, z];
// 넓적다리 봉은 무릎 축을 지나 조금 더 나간다 (망원 봉)
const thighEnd = (z) => {
  const h = hipPoint(z), dx = KNEE[0] - h[0], dz = KNEE[2] - h[2], len = Math.hypot(dx, dz);
  return [KNEE[0] + (dx / len) * 10, LEG_Y, KNEE[2] + (dz / len) * 10];
};

function carriage() {
  const blk = { x: POST[0] - 8, y: LEG_Y - 8, w: 16, d: 16, r: 2.5 };
  return [
    S(k.slabOf(blk, -7, 14, P, 4, 0.5), { tone: "mid" }),
    D([at([POST[0], LEG_Y + 8, 0])], { size: 1.1, tone: "hi" }),
    D(k.corners(blk, 2.4).map(([x, y]) => at([x, y, 7])), { size: 0.4 }),
  ].join("");
};

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "스쿼트 판정 시험대. 엉덩이 블록이 기둥을 따라 내려가면, 발목에 고정된 정강이 봉과 무릎 축을 지나는 넓적다리 봉 사이의 무릎 각도가 바뀐다. 뒤의 각도판에 초록 칸(기준 65도 ±15도)이 있고, 바늘이 그 칸 안에 들면 앞의 램프가 켜진다.",
  body: [
    plate(),
    board(),
    `<path data-part="pointer" class="iso-line" data-tone="lit" data-free="end" d="" style="stroke-width:1.2"/>`,
    post(),
    ankle(),
    rodSvg(ANKLE, KNEE, 3.2, "mid"),
    knee(),
    `<g data-part="thigh">${rodSvg(hipPoint(hip0), thighEnd(hip0), 3.6, "hi", true)}</g>`,
    `<g data-part="carriage" transform="${k.translateAlong(P, [0, 0, hip0])}">${carriage()}</g>`,
    lamp(false),
  ],
});

const live = `
const P = ${JSON.stringify(P)};
const POST = ${JSON.stringify(POST)}, KNEE = ${JSON.stringify(KNEE)}, ANKLE = ${JSON.stringify(ANKLE)};
const LEG_Y = ${LEG_Y}, FACE_Y = ${FACE_Y}, ARC_R = ${ARC_R};
const Q = new URLSearchParams(location.search), num = (k, d, lo, hi) => { const v = Number(Q.get(k)); return Number.isFinite(v) && v >= lo && v <= hi && Q.get(k) !== "" && Q.get(k) !== null ? v : d; };
const REF = num("ref", ${REF}, 20, 140), OK = num("ok", ${OK}, 1, 60), NEAR = Math.max(OK, num("near", ${NEAR}, 1, 80));
const TH = Q.get("theme");
if (window.frameElement) {   // 앱 안(iframe): 위아래 여백 없이, 높이는 내용만큼 (안쪽 스크롤 없게)
  const pg = document.querySelector(".iso-page"); pg.style.margin = "0 auto"; pg.style.width = "100%"; document.documentElement.style.overflow = "hidden";
  const fit = () => { window.frameElement.style.height = document.documentElement.scrollHeight + "px"; };
  new ResizeObserver(fit).observe(document.body); fit();
}
const JN = (Q.get("j") || "무릎").slice(0, 8);   // 판정하는 관절 이름 (앞무릎 · 뒷무릎 · 무릎)
document.body.dataset.theme = TH === "light" || TH === "dark" ? TH : (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
const SHIN_DIR = ${SHIN_DIR}, SIGN = ${sign};
const RANGE = ${JSON.stringify(HIP_RANGE)};
const rad = (d) => d * Math.PI / 180;
const at = (p) => iso(p, P);
${kneeAngle.toString()}
const onBoard = (theta, r, y = FACE_Y) => { const dir = SHIN_DIR + SIGN * rad(theta); return [KNEE[0] + Math.cos(dir) * r, y, KNEE[2] + Math.sin(dir) * r]; };
const hipPoint = (z) => [POST[0], LEG_Y, z];
const thighEnd = (z) => { const h = hipPoint(z), dx = KNEE[0] - h[0], dz = KNEE[2] - h[2], len = Math.hypot(dx, dz); return [KNEE[0] + dx / len * 10, LEG_Y, KNEE[2] + dz / len * 10]; };
${rodPaths.toString().replace(/k\.pathOf/g, "pathOf")}
const rodSvg = ${rodSvg.toString()};
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const thigh = svg.querySelector('[data-part="thigh"]');
const car = svg.querySelector('[data-part="carriage"]');
const pointer = svg.querySelector('[data-part="pointer"]');
const lampSolid = svg.querySelector('[data-part="lamp"] .iso-solid');
const readout = document.querySelector("[data-readout]");
// 판정 글은 길이가 바뀐다 — 좁은 폭에서 왼쪽으로 잘리지 않게 줄바꿈 허용 (2026-12-09 검증 지적: 390 폭 런지 -49px)
Object.assign(readout.style, { whiteSpace: "normal", maxWidth: "100%", textAlign: "right" });
{ const css = document.createElement("style"); css.textContent = '@media (max-width:560px){.iso-plate-corner[data-corner="hint"]{bottom:40px}}'; document.head.appendChild(css); }   // 두 줄이 된 판정 글과 겹치지 않게 안내 글을 위로
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const arcD = (from, to, r, n = 40) => pathOf(Array.from({ length: n + 1 }, (_, i) => at(onBoard(from + (to - from) * i / n, r))));
const LO = kneeAngle(RANGE[0]), HI = kneeAngle(RANGE[1]);   // 이 시험대가 낼 수 있는 무릎 각도
const cl = (a) => clamp(a, LO, HI);
svg.querySelector('[data-part="near"]').setAttribute("d", arcD(cl(REF - NEAR), cl(REF + NEAR), ARC_R + 3));
svg.querySelector('[data-part="okband"]').setAttribute("d", arcD(cl(REF - OK), cl(REF + OK), ARC_R + 3));
svg.querySelector('[data-part="reftick"]').setAttribute("d", pathOf([at(onBoard(cl(REF), ARC_R - 6)), at(onBoard(cl(REF), ARC_R + 5))]));
// 각도 → 엉덩이 높이 (높을수록 각도가 커진다)
const zOf = (deg) => { let a = RANGE[0], b = RANGE[1]; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (kneeAngle(m) < deg) a = m; else b = m; } return (a + b) / 2; };
const TOUR = [REF + 35, REF + 12, REF, REF - 12, REF - 30, REF].map((d) => zOf(cl(d)));
let z = zOf(cl(REF + 12)), target = z, frame = 0, last = 0, clock = 0, touring = true, visible = false, idle = 0;
function draw() {
  car.setAttribute("transform", translateAlong(P, [0, 0, z]));
  thigh.innerHTML = rodSvg(hipPoint(z), thighEnd(z), 3.6, "hi", true).replace(/^<g[^>]*>|<\\/g>$/g, "");
  const th = kneeAngle(z);
  pointer.setAttribute("d", pathOf([at(onBoard(th, 6)), at(onBoard(th, ARC_R + 2))]));
  const d = th - REF, pass = Math.abs(d) <= OK, near = Math.abs(d) <= NEAR;
  if (pass) lampSolid.setAttribute("data-lit", ""); else lampSolid.removeAttribute("data-lit");
  const tip = JN === "뒷무릎" ? (d > 0 ? "뒷무릎을 바닥 쪽으로 더 내려요" : "뒷무릎을 조금 덜 굽혀요") : (d > 0 ? "조금 더 앉아요" : "너무 깊어요");   // 앱 fixWord 와 같은 말
  const note = pass ? "맞음" : (near ? "거의" : "고칠 곳") + " · " + tip;
  const text = JN + " " + Math.round(th) + "° · 기준 " + Math.round(REF) + "° · " + note;
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", String(Math.round(th)));
  stage.setAttribute("aria-valuetext", text);
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60; last = now;
  if (touring) { clock += dt; target = TOUR[Math.floor(clock / 2.2) % TOUR.length]; }
  z = still.matches ? target : z + (target - z) * (1 - Math.exp(-dt / 0.35));
  if (Math.abs(target - z) < 0.02) z = target;
  draw();
  frame = visible && (touring || z !== target) ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (next) => { touring = false; target = clamp(next, RANGE[0], RANGE[1]); clearTimeout(idle); idle = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 4000); run(); };
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
if (still.matches) touring = false;
const aim = (ev) => { const b = svg.getBoundingClientRect(); const share = clamp((ev.clientY - b.top) / b.height, 0, 1); steer(RANGE[1] - share * (RANGE[1] - RANGE[0])); };
stage.addEventListener("pointermove", aim);
stage.addEventListener("pointerdown", aim);   // 폰: 끌면 화면이 스크롤되니 누른 높이로 옮긴다
stage.addEventListener("keydown", (ev) => {
  let to = null;
  if (ev.key === "ArrowDown") to = target - 6; if (ev.key === "ArrowUp") to = target + 6;
  if (ev.key === "Home") to = RANGE[1]; if (ev.key === "End") to = RANGE[0];
  if (to === null) return; ev.preventDefault(); steer(to);
});
draw();
`;

const body = k.plateHtml({
  fig: "판정 원리",
  title: "무릎 판정 시험대",
  hint: "위아래로 움직이거나 눌러 보세요 · ↑↓",
  readout: `무릎 · 기준 ${REF}°`,
  keys: [
    { mark: "lit", label: "넓적다리 봉과 바늘 — 엉덩이 높이가 바뀌면 같이 움직인다" },
    { mark: "green", label: "맞음 칸 — 기준에서 ±15° 안 (램프가 켜짐)" },
    { mark: "edge", label: "거의 칸 — 기준에서 ±25° 안" },
    { mark: "raised", label: "정강이 봉 — 이 시험대에서는 고정" },
  ],
  caption: "카메라는 반복마다 가장 많이 굽힌 순간의 무릎 각도를 2D로 재고, 위키의 이 자세 기준과 견줘요 — ±15° 안이면 맞음, ±25° 안이면 거의. 이 그림은 정강이를 고정한 단순화예요(실제로는 정강이도 기울어요). 몸통 · 팔꿈치 판정은 그리지 않았어요. 2D로 재서 ±10° 어긋날 수 있어요.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="무릎 판정 시험대: 위아래 화살표로 엉덩이 높이를 바꾼다" aria-valuemin="20" aria-valuemax="140" aria-valuenow="0">${svg}</div>`,
});

const html = k.pageHtml({ title: "무릎 판정 시험대", theme: "light", body, script: kitScript() + live }).replace('<html lang="en">', `<!-- 그림 도구: Anatomy kit (github.com/wheresryan22/anatomy) · 다시 만들기: tools/anatomy/pose-gauge.mjs\n${readFileSync(join(KIT, "LICENSE"), "utf8").replace(/--/g, "-")}-->\n<html lang="ko">`);
writeFileSync(join(OUT, "gauge.html"), html);
console.log("wrote", join(OUT, "gauge.html"), "knee range", Math.round(kneeAngle(HIP_RANGE[0])), "→", Math.round(kneeAngle(HIP_RANGE[1])));
