/* 보컬 코치 — 음정 길 목소리 선 시험(vc-views.js 의 laneSegs). 꾸민 음높이 점만 쓴다 — 실제 노래 자료 없음.
   범위 밖 값이 바닥 수직선을 못 만들고 · 순간 오인식 1~2점은 빠지고 · 무성 구간은 이어지지 않으며 · 비브라토 · 지속 도약 · 글리산도는 남는다.
   analyze.mjs 가 부른다 — 혼자: node tests/vc/lane.mjs */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import vm from "node:vm";

export async function run() {
  let pass = 0, fail = 0; const fails = [];
  const ok = (c, name, info) => { if (c) pass++; else { fail++; fails.push("음정 길 " + name + (info != null ? " — " + JSON.stringify(info) : "")); } };
  const src = readFileSync(new URL("../../src/vc-views.js", import.meta.url), "utf8");
  const a = src.indexOf("/* LANE_SEGS_BEGIN"), b = src.indexOf("/* LANE_SEGS_END */");
  ok(a >= 0 && b > a, "laneSegs 구간 표시가 있다");
  if (!(a >= 0 && b > a)) return { pass, fail, fails };
  const c = vm.createContext({ Math, isFinite, Array }); vm.runInContext(src.slice(a, b), c);
  const seg = (P, from = 0, to = 100000, lo = 50, hi = 70) => c.laneSegs(P, from, to, lo, hi).map(s => s.map(p => p.midi));
  const mk = (ms, step = 10, t0 = 0) => ms.map((m, i) => ({ t: t0 + i * step, midi: m }));
  const flat = n => Array(n).fill(60);

  /* 순간 오인식 */
  let r = seg(mk([60, 60, 60, 72, 60, 60, 60]), 0, 1e5, 40, 90);
  ok(r.length === 1 && r[0].every(m => m === 60) && r[0].length === 6, "한 점 순간 튐(+12)은 빠진다", r);
  r = seg(mk([60, 60, 60, 48, 60, 60, 60]), 0, 1e5, 40, 90);
  ok(r.length === 1 && r[0].every(m => m === 60), "한 점 아래로 튐(−12)도 빠진다", r);
  r = seg(mk([60, 60, 66, 67, 60, 60]));
  ok(r.length === 1 && r[0].every(m => m === 60), "두 점(20ms) 튐도 빠진다", r);
  r = seg(mk([60, 60, 60, 60, 60, 80, 60, 60]), 0, 1e5, 40, 90);
  ok(r[0].indexOf(80) < 0, "범위 안 + 큰 튐 80 이어도(범위 넓힘) 빠진다", r);

  /* 드문 표본(100ms 간격)은 한 점이어도 지우지 않는다 */
  r = seg(mk([60, 60, 67, 60, 60], 100));
  ok(r.length === 1 && r[0].length === 5 && r[0][2] === 67, "100ms 간격 [60,60,67,60,60]은 그대로(직선으로 안 지움)", r);
  r = seg(mk([60, 60, 67, 60, 60], 80));
  ok(r.length === 1 && r[0].length === 5, "80ms 간격 한 점 튐(돌아오기까지 80ms)은 남는다", r);
  r = seg(mk([60, 60, 67, 60, 60], 35));
  ok(r.length === 1 && r[0].length === 4 && r[0].every(m => m === 60), "35ms 간격 한 점 튐(70ms 이내)은 빠진다", r);
  r = seg([{ t: 0, midi: 60 }, { t: 10, midi: 60 }, { t: 100, midi: 72 }, { t: 135, midi: 60 }, { t: 145, midi: 60 }], 0, 1e5, 40, 90);
  ok(r.length === 1 && r[0].length === 5 && r[0].indexOf(72) >= 0, "앞뒤 점이 120ms 넘게 벌어졌으면(드문 표본) 지우지 않는다", r);
  r = seg([{ t: 0, midi: 60 }, { t: 100, midi: 60 }, { t: 130, midi: 72 }, { t: 160, midi: 60 }, { t: 170, midi: 60 }], 0, 1e5, 40, 90);
  ok(r.length === 1 && r[0].length === 4 && r[0].indexOf(72) < 0, "튄 점이 짧고 앞뒤 60ms면 빠진다", r);

  /* 범위 밖 — 바닥 수직선 */
  r = seg(mk([60, 60, 20, 60, 60]));
  ok(r.length === 1 && r[0].length === 2 || r.length === 0 || r.every(s => s.every(m => m >= 49 && m <= 71)), "범위 밖(20)은 그려지지 않는다", r);
  r = seg(mk([60, 60, 60, 20, 20, 20, 60, 60, 60]));
  ok(r.length === 2 && r.every(s => s.every(m => m === 60)), "범위 밖이 이어지면 선이 끊긴 두 조각", r);
  const clampLike = c.laneSegs(mk([60, 60, 30, 30, 60, 60]), 0, 1e5, 49, 71).flat().filter(p => p.midi < 49 || p.midi > 71);
  ok(clampLike.length === 0, "가장자리로 눌러 붙인 점이 없다");
  r = seg(mk([60, 60, 60]).concat([{ t: 30, midi: NaN }, { t: 40, midi: Infinity }]).concat(mk([60, 60, 60], 10, 50)));
  ok(r.length === 2, "숫자가 아닌 값에서 끊긴다", r);

  /* 무성 구간 */
  r = seg([{ t: 0, midi: 60 }, { t: 10, midi: 60 }, { t: 20, midi: null }, { t: 30, midi: 67 }, { t: 40, midi: 67 }]);
  ok(r.length === 2 && r[0][0] === 60 && r[1][0] === 67, "무성(null)을 건너 이어지지 않는다", r);
  r = seg([{ t: 0, midi: 60 }, { t: 10, midi: 60 }, { t: 300, midi: 62 }, { t: 310, midi: 62 }]);
  ok(r.length === 2, "120ms 넘는 빈틈은 이어지지 않는다", r);
  r = seg([{ t: 0, midi: 60 }, { t: 10, midi: 60 }, { t: 120, midi: 60 }, { t: 130, midi: 60 }]);
  ok(r.length === 1, "120ms 이하 짧은 빈틈은 이어진다", r);

  /* 보존 */
  const vib = Array.from({ length: 40 }, (_, i) => 60 + 1.2 * Math.sin(i * 0.9));
  r = seg(mk(vib, 10));
  ok(r.length === 1 && r[0].length === 40, "비브라토(±1.2반음)는 그대로", r.map(s => s.length));
  const vib2 = Array.from({ length: 40 }, (_, i) => 60 + 2 * Math.sin(i * 1.1));
  r = seg(mk(vib2, 10));
  ok(r.length === 1 && r[0].length === 40, "넓은 비브라토(±2반음)도 그대로", r.map(s => s.length));
  r = seg(mk([...flat(8), ...Array(8).fill(67)]));
  ok(r.length === 1 && r[0].length === 16, "돌아오지 않는 7반음 도약은 남는다", r.map(s => s.length));
  r = seg(mk([...flat(6), 67, 67, 67, 60, 60, 60]));
  ok(r.length === 1 && r[0].length === 12, "3점(30ms↑)짜리 높은음은 순간 튐이 아님 — 남는다", r.map(s => s.length));
  r = seg(mk([...flat(5), ...Array(12).fill(0).map((_, i) => 60 + i * 0.7), ...Array(5).fill(68.7)]));
  ok(r.length === 1 && r[0].length === 22, "글리산도(작은 걸음 연속)는 남는다", r.map(s => s.length));
  r = seg(mk([...flat(4), 66, 66, 66, 66, 66, 66, 66, 66, ...flat(4)]));
  ok(r.length === 1 && r[0].length === 16, "길게 이어지는 높은 음(80ms↑)은 남는다", r.map(s => s.length));

  /* 가장자리 · 입력 */
  ok(seg([]).length === 0 && seg(null).length === 0 && seg(undefined).length === 0, "빈 입력");
  r = seg(mk([72, 60, 60, 60, 72]), 0, 1e5, 40, 90);
  ok(r.length === 1 && r[0].length === 5, "앞뒤 이웃이 없으면(가장자리) 건드리지 않는다", r);
  r = seg(mk([60, 60, 60]), 1000, 2000);
  ok(r.length === 0, "화면 구간 밖 점은 버린다", r);
  const input = mk([60, 60, 72, 60, 60]); const copy = JSON.stringify(input); c.laneSegs(input, 0, 1e5, 50, 70);
  ok(JSON.stringify(input) === copy, "원본 점(저장·채점용)을 바꾸지 않는다");
  return { pass, fail, fails };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = await run();
  r.fails.forEach(f => console.log("✗ " + f));
  console.log(`음정 길: ${r.pass} 통과 · ${r.fail} 실패`);
  process.exit(r.fail ? 1 : 0);
}
