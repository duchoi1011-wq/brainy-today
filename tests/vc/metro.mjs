/* 보컬 코치 — 메트로놈 시험. 박 자리(VCSONG.beatGrid · 부분 마디 · 못갖춘마디 · 박자 바뀜 · MR 시간표) · 예약기(VA.metroFollow · 가짜 AudioContext 시계)
   · 미리듣기 따라가기(metroSync — 원곡 생략 마디 · 배속 · 멈춤). 꾸민 마디만 쓴다 — 실제 노래 자료 없음.
   analyze.mjs 가 부른다 — 혼자: node tests/vc/metro.mjs */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import vm from "node:vm";

const load = name => readFileSync(new URL("../../src/vc-" + name + ".js", import.meta.url), "utf8");
const near = (a, b, e = 0.5) => Math.abs(a - b) <= e;

export async function run() {
  let pass = 0, fail = 0; const fails = [];
  const ok = (c, name, info) => { if (c) pass++; else { fail++; fails.push("메트로놈 " + name + (info != null ? " — " + JSON.stringify(info) : "")); } };

  /* 가짜 소리 시계 — 예약 · 멈춤 · 연결만 기록한다 */
  const made = [], events = [], ticks = [];
  class FakeCtx {
    constructor(){ this.currentTime = 0; this.state = "running"; this.destination = { name: "destination" }; this.sampleRate = 48000; }
    resume(){ return Promise.resolve(); }
    createGain(){ const g = { kind: "gain", gain: { value: 1, setValueAtTime(){}, linearRampToValueAtTime(){}, exponentialRampToValueAtTime(){}, setTargetAtTime(){}, cancelScheduledValues(){} }, to: [],
      connect(x){ this.to.push(x); }, disconnect(){ this.to = []; this.cut = true; } }; return g; }
    createOscillator(){ const ctx = this, o = { kind: "osc", frequency: { value: 0 }, to: [], connect(x){ this.to.push(x); }, disconnect(){ this.to = []; },
      start(t){ this.startAt = t; }, stop(t){ if (t === undefined) this.killedAt = ctx.currentTime; else this.endAt = t; } }; made.push(o); return o; }
  }
  const c = vm.createContext({ console, Math, JSON, Promise, Float32Array, Map, Set, Error, Object, Number, Array, Blob: class {},
    setInterval: fn => { ticks.push(fn); return ticks.length; }, clearInterval: () => {}, setTimeout, clearTimeout,
    CustomEvent: class { constructor(type, o){ this.type = type; this.detail = o && o.detail; } }, addEventListener(){}, document: { addEventListener(){} }, ACT: {} });
  c.window = c; c.AudioContext = FakeCtx; c.dispatchEvent = e => { if (e.type === "vc:metro") events.push(e.detail); };
  for (const name of ["song", "analyze", "audio"]) vm.runInContext(load(name), c);
  const S = c.VCSONG, VA = c.VA;

  /* ── 1. 박 자리 ── */
  const n = (midi, beat, dur) => ({ midi, beat, dur, lyric: "라" });
  const basic = { bpm: 120, ts: [4, 4], measures: [{ n: 1, sing: false, notes: [] }, { n: 2, notes: [n(60, 0, 4)] }, { n: 3, notes: [n(62, 0, 4)] }] };
  const tlB = S.timeline(basic), gB = S.beatGrid(basic, tlB, 0, tlB.totalMs);
  ok(gB.length === 12 && gB.filter(b => b.down).length === 3, "4/4 세 마디 = 12박 · 첫 박 3개", gB.length);
  ok(gB.every((b, i) => near(b.ms, i * 500)), "♩=120 → 500ms 간격");
  ok(gB.filter(b => b.down).map(b => b.ms).join() === "0,2000,4000", "첫 박은 마디 시작에만");
  const mid = S.beatGrid(basic, tlB, 2250, 4000);
  ok(mid.map(b => b.ms).join() === "2500,3000,3500", "중간 시작 · 끝 시각은 빼고(반 박 뒤부터)", mid.map(b => b.ms));

  /* 2/2 악보 · 못갖춘마디(소절 시작) · 같은 번호로 나눈 마디(3.5 + 0.5) · 짧은 끝 마디 */
  const cut = { bpm: 120, ts: [2, 2], measures: [
    { n: "못갖춘", len: 1, phraseStart: true, notes: [n(60, 0, 1)] },
    { n: 1, notes: [n(62, 0, 4)] },
    { n: 2, len: 3.5, notes: [n(64, 0, 3.5)] },
    { n: 2, len: 0.5, phraseStart: true, notes: [n(65, 0, 0.5)] },
    { n: 3, notes: [n(67, 0, 4)] },
    { n: 4, len: 2, notes: [n(60, 0, 2)] }] };
  const tlC = S.timeline(cut), gC = S.beatGrid(cut, tlC, 0, tlC.totalMs);
  ok(gC[0].pos === 1 && !gC[0].down && near(gC[0].ms, 0), "못갖춘마디 한 박은 첫 박 강조 없음", gC[0]);
  ok(gC.filter(b => b.pos === 3).length === 4 && gC.find(b => b.pos === 3).down, "나눈 마디 앞쪽(3.5박) — 4박 · 첫 박 강조");
  ok(!gC.some(b => b.pos === 4), "나눈 마디 뒤쪽(0.5박) — 박 자리 없음 · 첫 박 다시 강조 안 함", gC.filter(b => b.pos === 4));
  ok(gC.filter(b => b.pos === 5)[0].down && near(gC.filter(b => b.pos === 5)[0].ms, tlC.occ[4].startMs), "나눈 마디 다음 마디 첫 박 = 그 마디 시작");
  ok(gC.filter(b => b.pos === 6).length === 2 && gC.filter(b => b.pos === 6)[0].down, "짧은 끝 마디(2박)는 첫 박부터");
  ok(gC.filter(b => b.down).length === 4, "첫 박 수 = 온전한 마디 3 + 끝 마디 1", gC.filter(b => b.down).length);
  /* 나눈 마디 뒤쪽이 1박이면 그 박은 「4박째」 */
  const split = { bpm: 60, ts: [4, 4], measures: [{ n: 7, len: 3, notes: [n(60, 0, 3)] }, { n: 7, len: 1, phraseStart: true, notes: [n(62, 0, 1)] }] };
  const gS = S.beatGrid(split, S.timeline(split), 0, 4000);
  ok(gS.length === 4 && gS.filter(b => b.down).length === 1 && gS[3].pos === 2 && !gS[3].down && near(gS[3].ms, 3000), "3+1 로 나눈 마디 — 넷째 박은 강조 없음", gS);

  /* 박자 바뀜 — 6/8 은 점4분 두 박 · 3/4 는 세 박 */
  const meter = { bpm: 60, ts: [4, 4], measures: [{ n: 1, ts: [6, 8], notes: [] }, { n: 2, ts: [3, 4], notes: [] }, { n: 3, ts: [5, 8], notes: [] }] };
  const tlM = S.timeline(meter), gM = S.beatGrid(meter, tlM, 0, tlM.totalMs);
  ok(gM.filter(b => b.pos === 1).map(b => b.ms).join() === "0,1500", "6/8 → 점4분 2박", gM.filter(b => b.pos === 1));
  ok(gM.filter(b => b.pos === 2).length === 3, "3/4 → 3박");
  ok(gM.filter(b => b.pos === 3).length === 5 && near(gM.filter(b => b.pos === 3)[1].ms - gM.filter(b => b.pos === 3)[0].ms, 500), "5/8 → 8분 5박");

  /* MR 시간표(마디 경계 ms)가 있으면 그 마디 길이로 박을 나눈다 — 템포가 흔들리는 반주 */
  const mapped = Object.assign({}, basic, { map: { mr: [0, 2000, 4400, 6400] } });
  const tlP = S.timeline(mapped), gP = S.beatGrid(mapped, tlP, 0, tlP.totalMs);
  ok(gP.filter(b => b.pos === 2).map(b => b.ms).join() === "2000,2600,3200,3800", "MR 시간표 — 늘어난 마디는 박 간격도 늘어남", gP.filter(b => b.pos === 2).map(b => b.ms));
  ok(gP.filter(b => b.down).map(b => b.ms).join() === "0,2000,4400", "MR 시간표 — 첫 박 = 그 마디 경계");

  /* 도돌이 펼친 순서 — 예시 곡 꼴: 자리마다 첫 박 */
  const rep = { bpm: 90, ts: [4, 4], measures: [{ n: 1, repeatStart: true, notes: [] }, { n: 2, repeatEnd: 2, notes: [] }, { n: 3, notes: [] }] };
  const tlR = S.timeline(rep);
  ok(S.beatGrid(rep, tlR, 0, tlR.totalMs).filter(b => b.down).length === 5, "도돌이 펼친 5자리 — 첫 박 5번");

  /* ── 2. 예약기 ── */
  ok(c.VCA.LIM.maxHz < 1700, "박 소리 높이가 음 높이 찾기 범위 밖", c.VCA.LIM.maxHz);
  const C = VA.ctx(); C.currentTime = 1;
  let state = { t0: 1, ms0: 0, rate: 1, end: 6000 }, active = true;
  const map = () => active ? { songMs: (C.currentTime - state.t0) * 1000 * state.rate + state.ms0, rate: state.rate, end: state.end, toCtx: ms => state.t0 + (ms - state.ms0) / 1000 / state.rate } : null;
  VA.metroFollow({ beats: gB, map });
  const tick = () => ticks[ticks.length - 1]();
  ok(events.length === 1 && events[0].down && near(events[0].at, 1, 1e-9), "시작 박 바로 예약 · 첫 박", events);
  const clicks = () => made.filter(o => o.startAt != null);
  ok(clicks()[0].frequency.value === 2200 && clicks()[0].to[0].to.some(x => x.to && x.to[0] === C.destination), "첫 박 높은 소리 · 메트로놈 음량 → 스피커로만");
  C.currentTime = 1.35; tick();
  ok(events.length === 2 && near(events[1].at, 1.5, 1e-9) && !events[1].down && clicks()[1].frequency.value === 1700, "0.2초 앞까지만 예약 · 둘째 박 낮은 소리", events.slice(1));
  C.currentTime = 1.4; tick();
  ok(events.length === 2, "같은 박은 한 번만");
  /* 반복 — 곡 시각이 뒤로 가면 아직 안 난 박을 지우고 처음부터 */
  C.currentTime = 1.85; tick();   /* 2.0 박 예약됨 */
  const pending = clicks()[clicks().length - 1];
  state = { t0: 1.9, ms0: 0, rate: 1, end: 6000 }; C.currentTime = 1.9; tick();
  ok(pending.killedAt === 1.9, "반복으로 돌아가면 예약된 앞쪽 박 지움", pending);
  ok(events[events.length - 1].ms === 0 && near(events[events.length - 1].at, 1.9, 1e-9), "반복 시작 박 다시 예약", events[events.length - 1]);
  /* 배속 0.5 — 박 간격 두 배 */
  state = { t0: 3, ms0: 1000, rate: 0.5, end: 6000 }; C.currentTime = 3; tick();
  const at1 = events[events.length - 1];
  C.currentTime = 3.85; tick();
  const at2 = events[events.length - 1];
  ok(at1.ms === 1000 && at2.ms === 1500 && near(at2.at - at1.at, 1, 1e-9), "0.5배 — 500ms 박이 1초 간격", [at1, at2]);
  /* 재생 중 배속만 바꿈(파일 재생 · 위치는 이어짐) — 이미 예약된 다음 박을 지우고 새 배속 시각으로 */
  state = { t0: 40, ms0: 0, rate: 1, end: 6000 }; C.currentTime = 40; tick(); C.currentTime = 40.35; tick();
  const old = clicks()[clicks().length - 1];
  state = { t0: 40.4, ms0: 400, rate: 0.5, end: 6000 }; C.currentTime = 40.4; tick();
  const moved = events[events.length - 1];
  ok(old.startAt === 40.5 && old.killedAt === 40.4 && moved.ms === 500 && near(moved.at, 40.6, 1e-9), "재생 중 배속 바꿈 — 예약된 박 옮김", { old: [old.startAt, old.killedAt], moved });
  /* 끝 시각의 박은 내지 않는다(반복 끝 B 와 처음 A 가 겹치지 않게) */
  state = { t0: 10, ms0: 1000, rate: 1, end: 2000 }; C.currentTime = 10; tick(); C.currentTime = 10.9; tick(); C.currentTime = 11.2; tick();
  ok(!events.some(e => e.ms === 2000 && e.at >= 10), "끝 시각(B)의 박은 안 냄", events.slice(-3));
  /* 이미 지난 박(늦음 60ms 넘음)은 건너뜀 */
  const before = events.length;
  state = { t0: 19.5, ms0: 0, rate: 1, end: 6000 }; C.currentTime = 20; tick();
  ok(events.slice(before).every(e => e.at >= 20 - 1e-9) && events.slice(before).every(e => e.ms >= 500), "지나간 박은 늦게 몰아 내지 않음", events.slice(before));
  /* 소리 시계가 멈춘 동안(iOS 잠금)엔 예약하지 않고, 다시 돌면 지금 박부터 — 몰아서 안 냄 */
  state = { t0: 50, ms0: 0, rate: 1, end: 6000 }; C.currentTime = 50; tick();
  const ns = events.length; C.state = "suspended";
  for (const t of [50.3, 50.3, 50.3]) { C.currentTime = t; state.t0 -= 0.5; tick(); }   /* 파일은 계속 감(곡 시각 1.5초) */
  ok(events.length === ns, "멈춘 시계에는 예약 안 함", events.length - ns);
  C.state = "running"; C.currentTime = 50.35; tick();
  const after = events.slice(ns);
  ok(after.length === 1 && after[0].ms === 2000, "다시 돌면 지금 자리 박 하나만", after);
  /* 미리듣기 메트로놈은 멈춤(stopClip)으로 남은 박까지 지운다 */
  C.currentTime = 20.85; tick();
  const left = clicks()[clicks().length - 1];
  VA.stopClip();
  ok(left.killedAt === 20.85, "정지 — 예약된 박 지움 · 잔여 소리 없음", left);
  const n0 = events.length; C.currentTime = 22; tick();
  ok(events.length === n0, "정지 뒤에는 더 안 냄");
  /* map 이 null(소리 끝 · 화면 이탈)이면 스스로 끔 */
  VA.metroFollow({ beats: gB, map }); active = false; tick(); const n1 = events.length; active = true; tick();
  ok(events.length === n1, "따라갈 소리가 없으면 꺼짐");

  /* 녹음 차례의 메트로놈 — 한 번에 모두 예약 · 미리듣기 정지로는 안 지워짐 · 녹음 끝/끄기에서만 */
  const R = { done: false };
  C.currentTime = 30;
  const n2 = events.length;
  VA.metroFollow({ beats: gB, run: R, ahead: Infinity, map: () => R.done ? null : { songMs: (C.currentTime - 30.4) * 1000, rate: 1, end: 5500, toCtx: ms => 30.4 + ms / 1000 } });
  const runEv = events.slice(n2);
  ok(runEv.length === 11 && runEv.every(e => e.run) && runEv[0].ms === 0 && runEv.filter(e => e.down).length === 3, "녹음 — 끝 전까지 박 11개 한꺼번에 예약 · 첫 박 3개", runEv.length);
  const runNodes = clicks().slice(-11);
  VA.stopClip();
  ok(runNodes.every(o => o.killedAt == null), "미리듣기 정지는 녹음 박을 안 건드림");
  C.currentTime = 31; VA.setMetro(false);
  ok(runNodes.every(o => o.killedAt === 31), "녹음 아닐 때 끄기 → 남은 박 모두 지움");

  /* ── 2b. 파일 A/B 반복 · 시작 — 지정한 자리(sync)에서 다시 맞춤. 틱이 늦게 와 곡 시각이 A 를 지나 있어도 A 의 첫 박을 버리지 않는다 ──
     (예전: 반복으로 A 로 되돌린 뒤 25ms 틱이 A+2ms 를 넘겨 보면 reset 이 A 박을 건너뜀 — 120bpm 4/4, 반주 A=4000 B=4750 4번에 첫 박 3번) */
  const loopRun = ({ A, B, rate, passes, lag, kick }) => {
    const P = { t0: 0, ms0: A, sync: 1 };
    const mapL = () => ({ songMs: (C.currentTime - P.t0) * 1000 * rate + P.ms0, rate, end: B, sync: P.ms0, syncId: P.sync, toCtx: ms => P.t0 + (ms - P.ms0) / 1000 / rate });
    C.currentTime = 200; P.t0 = 200; C.currentTime += lag;   /* 재생 시작 뒤 첫 틱이 늦게 옴 */
    const e0 = events.length;
    VA.metroFollow({ beats: gB, map: mapL });
    for (let k = 1; k < passes; k++) {
      while ((C.currentTime - P.t0) * 1000 * rate + P.ms0 < B) { C.currentTime += 0.025; tick(); }
      P.t0 = C.currentTime; P.ms0 = A; P.sync++;   /* cmpTick 이 player.currentTime 을 A 로 되돌림 */
      if (kick) VA.metroTick();
      C.currentTime += lag; tick();
    }
    for (let k = 0; k < 40; k++) { C.currentTime += 0.025; tick(); }
    VA.metroOff();
    return events.slice(e0);
  };
  let L = loopRun({ A: 4000, B: 4750, rate: 1, passes: 4, lag: 0.03 });
  ok(L.filter(e => e.ms === 4000 && e.down).length === 4 && L.filter(e => e.ms === 4500).length === 4 && L.length === 8, "반주 A=4000 B=4750 4번 — 첫 박 4번(틱 30ms 늦음)", L.map(e => e.ms));
  L = loopRun({ A: 4000, B: 4650, rate: 1, passes: 3, lag: 0.04 });
  ok(L.filter(e => e.ms === 4000 && e.down).length === 3 && L.length === 6, "원곡 A=4000 B=4650 3번 — 첫 박 3번(틱 40ms 늦음)", L.map(e => e.ms));
  L = loopRun({ A: 4000, B: 4750, rate: 0.5, passes: 3, lag: 0.08 });
  ok(L.filter(e => e.ms === 4000 && e.down).length === 3 && L.length === 6, "0.5배 반복 — 늦은 틱(80ms = 곡 40ms)에도 첫 박 3번", L.map(e => e.ms));
  const L5 = L.filter(e => e.ms === 4500)[0], L4 = L.filter(e => e.ms === 4000)[0];
  ok(L4 && L5 && near(L5.at - 200, 1, 1e-6), "0.5배 — 둘째 박은 1초 뒤(늦은 첫 박이 뒤 박 시각을 밀지 않음)", L5 && L5.at);
  L = loopRun({ A: 4000, B: 4750, rate: 1, passes: 4, lag: 0, kick: true });
  ok(L.filter(e => e.ms === 4000 && e.down).length === 4 && L.length === 8, "반복 즉시 맞춤(metroTick) — 첫 박 4번", L.map(e => e.ms));
  L = loopRun({ A: 4250, B: 4750, rate: 1, passes: 2, lag: 0.03 });
  ok(!L.some(e => e.ms === 4000) && L.filter(e => e.ms === 4500).length === 2, "박 중간(A=4250)에서 시작 — 앞 박(4000)은 안 냄", L.map(e => e.ms));
  L = loopRun({ A: 4000, B: 4750, rate: 1, passes: 2, lag: 0.3 });
  ok(!L.some(e => e.ms === 4000) && L.filter(e => e.ms === 4500).length === 2, "너무 늦은 틱(300ms)엔 지난 첫 박을 몰아 내지 않음", L.map(e => e.ms));
  /* 재생 중 켜기 — 이미 맞춘 번호(o.syncId)로 시작하면 시작 자리로 되돌아가 박을 내지 않고 지금 다음 박부터 */
  { const P = { t0: 300, ms0: 4000 }; C.currentTime = 300.03; const e0 = events.length;
    VA.metroFollow({ beats: gB, syncId: 9, map: () => ({ songMs: (C.currentTime - P.t0) * 1000 + P.ms0, rate: 1, end: 6000, sync: 4000, syncId: 9, toCtx: ms => P.t0 + (ms - P.ms0) / 1000 }) });
    for (let k = 0; k < 20; k++) { C.currentTime += 0.025; tick(); }
    VA.metroOff();
    const T = events.slice(e0);
    ok(T.length && T[0].ms === 4500, "재생 중 켜기 — 시작 박 다시 안 냄 · 다음 박부터", T.map(e => e.ms)); }

  /* 녹음 준비 중(마이크 여는 중 · R.metro 지정 전) 켜고 끈 것도 반영 — 가짜 마이크 · 녹음기 */
  async function prepToggle(start, flip) {
    const ev2 = [], intervals = [];
    let resolveMic, proc = null;
    class Ctx2 {
      constructor(){ this.currentTime = 1; this.state = "running"; this.destination = {}; this.sampleRate = 48000; }
      resume(){ return Promise.resolve(); }
      createGain(){ return { gain: { value: 1, setValueAtTime(){}, linearRampToValueAtTime(){}, exponentialRampToValueAtTime(){}, setTargetAtTime(){} }, connect(){}, disconnect(){} }; }
      createOscillator(){ return { type: "", frequency: { value: 0 }, connect(){}, disconnect(){}, start(t){ this.startAt = t; }, stop(){} }; }
      createMediaStreamSource(){ return { connect(){}, disconnect(){} }; }
      createScriptProcessor(){ return proc = { connect(){}, disconnect(){}, onaudioprocess: null }; }
    }
    const g2 = vm.createContext({ console, Math, JSON, Promise, Float32Array, Map, Set, Error, Object, Number, Array, Blob: class {}, URL,
      setInterval: fn => { intervals.push(fn); return intervals.length; }, clearInterval(){}, setTimeout: () => 0, clearTimeout(){},
      requestAnimationFrame: () => 0, cancelAnimationFrame(){}, performance: { now: () => 0 }, location: { hash: "#s" },
      navigator: { mediaDevices: { getUserMedia: () => new Promise(r => { resolveMic = r; }) } },
      CustomEvent: class { constructor(type, o){ this.type = type; this.detail = o && o.detail; } }, addEventListener(){}, document: { addEventListener(){} }, ACT: {} });
    g2.window = g2; g2.AudioContext = Ctx2; g2.dispatchEvent = e => { if (e.type === "vc:metro") ev2.push(e.detail); };
    for (const name of ["song", "analyze", "audio"]) vm.runInContext(load(name), g2);
    const S2 = g2.VCSONG, VA2 = g2.VA, tl = S2.timeline(basic), sp = S2.span(tl, 1, 3, 0);
    const flush = () => new Promise(r => setImmediate(r));
    const job = VA2.run({ song: basic, tl, span: sp, mode: "none", metro: start, latencyMs: 0 });
    await flush();
    const busy = VA2.busy();
    VA2.setMetro(flip);   /* 마이크 여는 중 — R.metro 아직 없음 */
    resolveMic({ getAudioTracks: () => [{ readyState: "live" }], getTracks: () => [] });
    for (let k = 0; k < 5 && !proc; k++) await flush();
    const C2 = VA2.ctx(); C2.currentTime = 1.05;
    const block = { getChannelData: () => new Float32Array(2048) };
    proc.onaudioprocess({ playbackTime: 1.0, inputBuffer: block }); proc.onaudioprocess({ playbackTime: 1.043, inputBuffer: block });
    for (let k = 0; k < 5; k++) await flush();
    const info = VA2.metroInfo(), n = ev2.filter(e => e.run).length;
    VA2.stopNow(); await job;
    return { busy, info, n, after: VA2.metroInfo() };
  }
  const pOn = await prepToggle(false, true), pOff = await prepToggle(true, false);
  ok(pOn.busy && pOn.info && pOn.info.run && pOn.n > 0, "녹음 준비 중 켜기 — 시작하면 박 예약", pOn);
  ok(pOff.busy && pOff.info === null && pOff.n === 0, "녹음 준비 중 끄기 — 박 없음", pOff);
  ok(pOn.after === null, "녹음 멈춘 뒤 박 없음", pOn.after);

  /* ── 3. 미리듣기 따라가기(metroSync) — 부르기 화면 원곡 · 반주 · 악보 음 ── */
  const views = load("views");
  const syncSrc = views.slice(views.indexOf("const metroOn = "), views.indexOf("const metroBtn = "));
  const followed = [], offs = [];
  const v = vm.createContext({ console, Math, Number, JSON });
  Object.assign(v, { VCSONG: S, location: { hash: "#sing" }, lsGet: () => v.on, on: true,
    VA: { busy: () => false, metroOff: () => offs.push(1), metroFollow: o => followed.push(o), ctx: () => ({}), outputTime: () => 50 },
    songOf: () => song4, tlOf: () => tl4, cmpNow: () => 1234 });
  /* 4마디 · 원곡에선 2마디가 없음(같은 경계 두 번) */
  const song4 = { bpm: 60, ts: [4, 4], original: {}, measures: [1, 2, 3, 4].map(k => ({ n: k, notes: [] })), map: { original: [1000, 5000, 5000, 9000, 13000] } };
  const tl4 = S.timeline(song4);
  vm.runInContext(syncSrc + ";this.metroSync=metroSync;", v);
  const el = { id: "sg-foot", dataset: { sid: "x", from: "0", to: "16000" } };
  const orig = S.sourceClock(song4, tl4, "orig", 1);
  v.CMP = { on: true, el, k: "orig", gen: 3, hash: "#sing", clock: orig, ms0: 0, pos: 1000, to: 16000, playRate: 1,
    player: { paused: false, playbackRate: 0.75, currentTime: 9.5 } };
  v.metroSync();
  const f = followed[0];
  ok(f && !f.beats.some(b => b.pos === 2) && f.beats.length === 12, "원곡에 없는 마디의 박은 뺌", f && f.beats.map(b => b.pos));
  const w = f.map();
  ok(near(w.songMs, 12500) && w.rate === 0.75 && w.end === 16000, "원곡 재생 위치 → 곡 시각(반주 기준) · 배속", w);
  ok(near(w.toCtx(13000), 50 + (orig.fileMs(13000) - 9500) / 1000 / 0.75, 1e-9) && near(w.toCtx(13000), 50 + 0.5 / 0.75, 1e-9), "다음 박 = 기기 출력 시각 + 남은 파일 시간 ÷ 배속(생략 마디 건너뜀)", w.toCtx(13000));
  v.CMP.sync = 5; v.metroSync(true);
  const fr = followed[followed.length - 1], fw = fr.map();
  ok(fr.syncId === undefined && fw.sync === 0 && fw.syncId === 5, "재생 시작(fresh) — 시작 자리(CMP.ms0)에서 맞춤", { syncId: fr.syncId, sync: fw.sync, id: fw.syncId });
  v.metroSync();
  ok(followed[followed.length - 1].syncId === 5, "재생 중 켜기 — 지금 번호로 시작(다시 맞추지 않음)", followed[followed.length - 1].syncId);
  followed.length = 1;
  v.CMP.player.paused = true;
  ok(f.map() === null, "일시정지 → 메트로놈 끔");
  v.CMP.player.paused = false; v.CMP.gen = 4;
  ok(f.map() === null, "다른 재생(탐색 · 소리 바꿈)으로 바뀌면 이전 박 따라가기 끝");
  /* 반주(MR) — 시계 없이 선형 */
  v.CMP = { on: true, el, k: "mr", gen: 5, hash: "#sing", clock: S.sourceClock(song4, tl4, "mr", 1), ms0: 2000, pos: 2000, to: 16000, playRate: 1, player: { paused: false, playbackRate: 1, currentTime: 2.2 } };
  v.metroSync();
  ok(followed[1].beats.length === 16 && near(followed[1].map().toCtx(3000), 50.8, 1e-9), "반주 — 모든 마디 박 · 남은 0.8초 뒤", followed[1].map().toCtx(3000));
  /* 악보 음 — AudioContext 예약 시계(t0) 그대로 */
  v.CMP = { on: true, el, k: "score", gen: 6, hash: "#sing", clock: undefined, ms0: 4000, t0: 7, to: 16000, playRate: 0.5, player: null };
  v.metroSync();
  const sw = followed[2].map();
  ok(sw.songMs === 1234 && sw.rate === 0.5 && near(sw.toCtx(5000), 9, 1e-9), "악보 음 0.5배 — 1초 뒤 박은 2초 뒤", sw.toCtx(5000));
  /* 꺼짐 · 다른 화면 · 내 녹음은 따라가지 않음 */
  const fl = followed.length;
  v.on = false; v.metroSync();
  v.on = true; v.CMP = Object.assign({}, v.CMP, { el: { id: "cmp-x", dataset: el.dataset } }); v.metroSync();
  v.CMP = Object.assign({}, v.CMP, { el, k: "rec:t1" }); v.metroSync();
  ok(followed.length === fl && offs.length === 3, "꺼짐 · 판정 화면 비교 줄 · 내 녹음에는 박 없음", { followed: followed.length - fl, offs: offs.length });

  return { pass, fail, fails };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = await run();
  r.fails.forEach(f => console.log("✗ " + f));
  console.log(`메트로놈: ${r.pass} 통과 · ${r.fail} 실패`);
  process.exit(r.fail ? 1 : 0);
}
