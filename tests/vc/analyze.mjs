/* 보컬 코치 — 재기(vc-analyze) · 곡 모양(vc-song) 시험. 브라우저 없이 node 로 꾸민 소리를 만들어 넣는다.
   곡은 꾸민 「연습곡 1」(src/vc-sample.js)뿐 — 실제 노래 자료는 쓰지 않는다.
   음 높이 찾기는 앱과 같은 pitchy 4.1.0(jsDelivr 고정판). 처음 한 번 받아 임시 폴더에 둔다(VC_PITCHY_DIR 로 바꿀 수 있음).
   내 피드백 기준 시험(habits.mjs)도 여기서 같이 돈다.
   run.mjs 가 부른다 — 혼자: node tests/vc/analyze.mjs */
import { createRequire } from "node:module";
import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { run as runHabits } from "./habits.mjs";
import { run as runMetro } from "./metro.mjs";
import { run as runLane } from "./lane.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const require = createRequire(import.meta.url);
const S = require(join(ROOT, "src", "vc-song.js")), A = require(join(ROOT, "src", "vc-analyze.js")), SAMPLE = require(join(ROOT, "src", "vc-sample.js"));

async function pitchy() {
  const dir = process.env.VC_PITCHY_DIR || join(tmpdir(), "vc-pitchy-4.1.0"), f = join(dir, "pitchy.mjs");
  if (!existsSync(f)) {
    mkdirSync(dir, { recursive: true });
    const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + " " + r.status); return r.text(); };
    writeFileSync(join(dir, "fft.mjs"), await get("https://cdn.jsdelivr.net/npm/fft.js@4.0.4/+esm"));
    writeFileSync(f, (await get("https://cdn.jsdelivr.net/npm/pitchy@4.1.0/+esm")).replace(/from\s*"\/npm\/fft\.js@4\.0\.4\/\+esm"/, 'from"./fft.mjs"'));
  }
  return import(pathToFileURL(f).href);
}

let pass = 0, fail = 0; const fails = [];
const ok = (c, name, info) => { if (c) pass++; else { fail++; fails.push(name + (info != null ? " — " + JSON.stringify(info) : "")); } };

export async function run() {
  const { PitchDetector } = await pitchy();
  const det = PitchDetector.forFloat32Array(A.LIM.win); det.minVolumeDecibels = -60;
  const detect = (fr, sr) => det.findPitch(fr, sr);

  /* ── 곡 모양 ── */
  const song = SAMPLE.song, tl = S.timeline(song);
  ok(tl.occ.map(o => o.label).join(" ") === "1 2 3 4 5 2′ 3′ 4′ 6 7 8", "펼친 차례", tl.occ.map(o => o.label));
  ok(tl.occ.filter(o => !o.sing).length === 1, "전주 한 마디 안 부름");
  const sung = S.sungNotes(tl, 1, 99);
  ok(sung.filter(x => x.pos === 2).map(x => x.lyric).join("") === "하늘에" && sung.filter(x => x.pos === 6).map(x => x.lyric).join("") === "밤하늘", "두 번째 지날 때 2절 가사", sung.filter(x => x.pos === 6).map(x => x.lyric));
  const tie = sung.find(x => x.pos === 4 && x.midi === 69);
  ok(tie && Math.abs(tie.durMs - 3 * 60000 / 90) < 1, "붙임줄 한 음으로", tie && tie.durMs);
  ok(Math.abs(tl.totalMs - 11 * 4 * 60000 / 90) < 1, "곡 길이", tl.totalMs);
  /* 박자 · 조 바뀜 · 못갖춘마디 */
  const s2 = { bpm: 60, ts: [4, 4], measures: [{ n: 1, len: 1, notes: [{ midi: 60, beat: 0, dur: 1 }] }, { n: 2, ts: [2, 4], key: 1, notes: [{ midi: 62, beat: 0, dur: 2 }] }, { n: 3, notes: [] }, { n: 4, ts: [3, 4], bpm: 120, notes: [] }] };
  const t2 = S.timeline(s2);
  ok(t2.occ.map(o => o.startMs).join(",") === "0,1000,3000,5000" && t2.occ[2].ts.join("/") === "2/4" && t2.occ[2].key === 1 && t2.occ[3].lenMs === 1500, "박자 · 조 · 빠르기 바뀜 이어 받기", t2.occ.map(o => [o.startMs, o.lenMs]));
  /* 악보 초안 읽기 */
  const d1 = S.parseDraft({ bpm: 54, ts: [4, 4], key: -6, measures: [{ n: 1, sing: false, notes: [] }, { n: 2, repeatStart: true, notes: [{ midi: 66, beat: 0, dur: 1, lyric: ["가", "나"], conf: 0.4 }, { midi: 999, beat: 0, dur: 1 }] }, { n: 3, volta: [1], repeatEnd: 2, notes: [] }, { n: 4, volta: [2], notes: [] }], unsure: [{ n: 2, i: 0, why: "흐림" }] });
  ok(d1.song && d1.song.key === -6 && d1.song.measures[1].notes.length === 1 && d1.errors.length >= 1 && d1.song.unsure && d1.song.unsure.length >= 1, "초안 거르기 · 모르는 음", d1);
  ok(S.parseDraft("엉망").song === null, "깨진 초안 → 없음");
  /* 조표 빠뜨림(G♭장조 ♭6 에서 C♭ 을 C 로) — 실제 악보 시험에서 나온 틀림을 꾸민 음으로 */
  const kd = S.parseDraft({ bpm: 54, key: -6, measures: [{ n: 1, notes: [70, 77, 78, 72, 72, 73, 75, 72, 70].map((m, i) => ({ midi: m, beat: i * 0.25, dur: 0.25 })) }] });
  ok(kd.song.keyFix && kd.song.keyFix.length === 1 && kd.song.keyFix[0].from === 0 && kd.song.keyFix[0].to === 11 && kd.song.keyFix[0].n === 3 && kd.errors.some(e => /조표/.test(e)), "조표 빠뜨림 찾기", kd.song.keyFix);
  ok(S.applyKeyFix(kd.song, kd.song.keyFix) === 3 && kd.song.measures[0].notes.map(n => n.midi).join(",") === "70,77,78,71,71,73,75,71,70", "조표대로 고치기 → C♭ = 71");
  ok(!S.parseDraft({ key: -6, measures: [{ n: 1, notes: [71, 71, 72, 72].map((m, i) => ({ midi: m, beat: i, dur: 1 })) }] }).song.keyFix, "C♭ 도 있으면(제자리표 C 일 수 있음) 안 묻기");
  ok(!S.parseDraft({ key: 0, measures: [{ n: 1, notes: [72, 72, 72, 72].map((m, i) => ({ midi: m, beat: i, dur: 1 })) }] }).song.keyFix, "조표 없으면 안 봄");
  ok(S.midiName(70, -6) === "시♭(B♭4)" && S.midiName(71, -6) === "도♭(C♭5)" && S.midiName(70, 0) === "라♯(A♯4)" && S.midiName(66, 2) === "파♯(F♯4)", "♭ 조는 ♭ 이름 · ♭6 은 C♭", [S.midiName(70, -6), S.midiName(71, -6)]);
  ok(S.unfold(d1.song).map(u => u.n).join("") === "12324", "초안 도돌이 펼치기", S.unfold(d1.song).map(u => u.n));

  /* 반주와 원곡의 빠르기가 다르고, 원곡 전주에는 한 마디가 빠진 경우 */
  const mapped = { ...d1.song, map: { mr: [1000, 5100, 9100, 13300, 16900, 21100], original: [200, 200, 4200, 8200, 12600, 16800] },
    mr: { offsetMs: 1000 }, original: { offsetMs: 200 }, measures: d1.song.measures.map(m => m.n === 2 ?
      { ...m, notes2: [{ midi: 62, beat: 1, dur: 2, lyric: "두" }] } : m) };
  const tm = S.timeline(mapped), orig = S.sourceClock(mapped, tm, "orig", 4), backing = S.sourceClock(mapped, tm, "mr", 4);
  ok(tm.edges.join() === "0,4100,8100,12300,15900,20100" && tm.totalMs === 20100, "반주 첫 박부터 펼친 마디 경계", tm.edges);
  const verse2 = tm.occ[3].notes[0];
  ok(tm.occ[1].notes[0].lyric === "가" && verse2.lyric === "두" && verse2.startMs === 13200 && verse2.durMs === 1800,
    "도돌이의 두 번째 리듬 · 실제 반주 빠르기", verse2);
  ok(backing.fileMs(verse2.startMs) === 14200 && orig.fileMs(verse2.startMs) === 9300 && orig.songMs(9300) === verse2.startMs,
    "같은 박을 원곡 → 반주로 바꿔 듣기");
  ok(orig.fileMs(1000) === 200 && orig.songMs(200) === 4100 && orig.fileMs(15900) === 12600 && orig.songMs(12600) === 15900,
    "원곡에 없는 마디는 넘기고 다음 첫 박으로");
  ok(orig.fileMs(-300) === -100 && orig.songMs(17100) === tm.totalMs + 300, "곡 양쪽 여백은 늘리지 않음");
  const shifted = S.sourceClock({ ...mapped, phrases: [{ id: "p", from: 4, to: 5 }], original: { offsetMs: 300, nudge: { p: -40 } } }, tm, "orig", 4);
  ok(shifted.fileMs(13200) === 9360 && shifted.songMs(9360) === 13200, "첫 박과 소절 밀기를 한 번만 반영");
  const badMap = S.timeline({ ...mapped, map: { mr: [1, 2, 3, 3, 4, 5], original: [0, 1] } });
  ok(!badMap.mr && !badMap.original && badMap.totalMs === S.timeline(d1.song).totalMs, "무효 시간표는 악보 빠르기로");
  const all = S.span(tm, 2, 5, "all");
  ok(all.startMs === 0 && all.fromMs === 4100 && all.endMs >= tm.totalMs, "전체 녹음에 전주와 후주도 포함");

  /* ── 소리 꾸미기 ── */
  const SR = 16000;
  const P = A.place(tl, 1, 11, 1000);   /* 녹음 1초 뒤가 1마디 첫 박 */
  ok(P.occ.length === 10 && P.notes.length === sung.length, "녹음 안 자리 옮기기", [P.occ.length, P.notes.length]);
  function synth(mod, PP, totMs) {
    PP = PP || P; const len = Math.ceil((1000 + (totMs || tl.totalMs) + 1500) / 1000 * SR), x = new Float32Array(len);
    let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5);
    for (let i = 0; i < len; i++) x[i] = rnd() * 0.002;   /* 바닥 잡음 */
    PP.notes.forEach((nt, i) => {
      const m = mod(nt, i) || {}; if (m.skip) return;
      const on = nt.recMs + (m.late || 0), keep = (m.keep || 0.85) * nt.spanMs, f0 = 440 * Math.pow(2, (nt.midi - 69 + (m.oct || 0) + (m.cents || 0) / 100) / 12), amp = 0.25 * (m.gain || 1);
      const a = Math.floor(on / 1000 * SR), b = Math.floor((on + keep) / 1000 * SR); let ph = 0;
      for (let k = a; k < b && k < len; k++) {
        const t = (k - a) / SR, env = Math.min(1, t / 0.02) * Math.min(1, (b - k) / SR / 0.02);
        ph += 2 * Math.PI * f0 / SR;
        x[k] += amp * env * (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.25 * Math.sin(3 * ph) + 0.12 * Math.sin(4 * ph));
      }
    });
    return x;
  }
  const judge = (mod, opt) => A.judge(A.track(synth(mod), SR, detect), P.notes, P.occ, SAMPLE.points, opt);
  const stacc = nt => (nt.marks || []).includes("stacc");

  /* 1 음정 · 박자 맞게 (스타카토는 짧게) */
  const good = judge(nt => ({ keep: stacc(nt) ? 0.4 : 0.85 }));
  ok(!good.silent && good.total >= 90, "맞게 부름 → 높은 점수", { total: good.total, pitch: good.pitch, timing: good.timing });
  ok(good.measures.every(m => m.st === "ok"), "맞게 부름 → 모든 마디 ok", good.measures.filter(m => m.st !== "ok").map(m => [m.label, m.score]));
  const st3 = good.measures.find(m => m.pos === 3).points.find(p => p.k === "stacc");
  ok(st3 && st3.ok === true, "짧은 스타카토 통과", st3);
  ok(good.notes.every(r => !r.missed && Math.abs(r.cents) <= 10), "맞게 부름 → 음마다 ±10¢", good.notes.filter(r => r.missed || Math.abs(r.cents) > 10).map(r => [r.pos, r.midi, r.cents]));
  ok(good.notes.filter(r => r.onsetMs != null).every(r => Math.abs(r.onsetMs) <= 40), "맞게 부름 → 시작 ±40ms", good.notes.filter(r => Math.abs(r.onsetMs) > 40).map(r => [r.pos, r.onsetMs]));

  /* 2 ±50¢ 어긋남 — 부호까지 */
  const det50 = judge(nt => ({ keep: stacc(nt) ? 0.4 : 0.85, cents: nt.pos === 2 ? -50 : nt.pos === 10 ? 50 : 0 }));
  const lo = det50.notes.filter(r => r.pos === 2), hi = det50.notes.filter(r => r.pos === 10);
  ok(lo.every(r => r.cents <= -38 && r.cents >= -62 && r.pSt === "warn"), "−50¢ → 낮게(−) 괜찮음", lo.map(r => r.cents));
  ok(hi.every(r => r.cents >= 38 && r.cents <= 62 && r.pSt === "warn"), "+50¢ → 높게(+) 괜찮음", hi.map(r => r.cents));
  ok(det50.measures.find(m => m.pos === 2).st !== "ok" && det50.measures.find(m => m.pos === 3).st === "ok", "어긋난 마디만 표시", det50.measures.map(m => [m.label, m.st]));
  ok(!det50.measures.find(m => m.pos === 10).strain.some(s => s.includes("고음")), "허용 범위의 고음은 힘 단서에 넣지 않음");
  const det200 = judge(nt => ({ keep: stacc(nt) ? 0.4 : 0.85, cents: nt.pos === 10 ? 200 : 0 }));
  ok(det200.measures.find(m => m.pos === 10).strain.some(s => s.includes("고음")), "높은 음 뜸 → 힘 단서(추정)");
  const wrong = det200.notes.filter(n => n.pos === 10);
  ok(wrong.every(n => n.pSt === "bad" && n.cents >= 190 && n.tSt === "ok" && !n.missed),
    "제 박에 두 반음 높게 → 음정만 어긋남", wrong.map(n => [n.cents, n.onsetMs, n.pSt, n.tSt]));
  for (const d of [1, -1]) {
    for (const [c, t, st] of [[30, 80, "ok"], [31, 81, "warn"], [50, 150, "warn"], [51, 151, "bad"]]) {
      const g = A.grade(d*c, d*t);
      const valid = x => st === "ok" ? x === 100 : st === "warn" ? x >= 70 && x < 100 : x >= 0 && x < 70;
      ok(g.pSt === st && g.tSt === st && valid(g.pScore) && valid(g.tScore), "판정과 점수 범위 " + [d*c, d*t], g);
    }
  }
  const oneAxis = A.summary([A.grade(undefined, 90), A.grade(10, null), A.grade(NaN, NaN)]);
  ok(oneAxis.pitch === 100 && oneAxis.timing === A.grade(null, 90).tScore, "축마다 따로 합산하고 측정 보류 제외", oneAxis);
  const blank = A.summary([A.grade(null, null)]);
  ok(blank.score === null && blank.st === "none" && blank.pitch === null && blank.timing === null, "못 잰 마디는 점수 없음", blank);

  /* 3 +120ms 늦게 */
  const late = judge(nt => ({ keep: stacc(nt) ? 0.4 : 0.8, late: nt.pos === 9 ? 120 : 0 }));
  const L9 = late.notes.filter(r => r.pos === 9);
  ok(L9.every(r => r.onsetMs >= 100 && r.onsetMs <= 140 && r.tSt === "warn"), "+120ms → 조금 늦음 괜찮음", L9.map(r => r.onsetMs));
  ok(late.measures.find(m => m.pos === 9).st !== "ok" && late.measures.find(m => m.pos === 8).st === "ok", "늦은 마디만 표시", late.measures.map(m => [m.label, m.st, m.timing]));

  /* 4 스타카토를 길게 끌면 걸림 */
  const longS = judge(nt => ({ keep: 0.9 }));
  const sp = longS.measures.find(m => m.pos === 3).points.find(p => p.k === "stacc"), sp7 = longS.measures.find(m => m.pos === 7).points.find(p => p.k === "stacc");
  ok(sp && sp.ok === false && sp7 && sp7.ok === false, "끈 스타카토 걸림", [sp, sp7]);

  /* 5 소리 없음 */
  const quiet = judge(() => ({ skip: true }));
  ok(quiet.silent === true && quiet.total === undefined, "소리 없음 → 점수 안 만듦", quiet);
  /* 5-2 앞 두 마디만 부르고 멈춤 → 멈춘 뒤 음은 판정 안 함 */
  const stop = judge(nt => ({ skip: nt.pos > 3, keep: stacc(nt) ? 0.4 : 0.85 }), { upto: P.occ.find(o => o.pos === 4).recMs });
  ok(!stop.silent && stop.measures.length === 2 && stop.notes.every(r => r.pos <= 3), "멈춘 뒤는 빼기", stop.measures.map(m => m.label));

  /* 6 한 옥타브 아래로 불러도(남자 키) 음정은 맞음 */
  const oct = judge(nt => ({ keep: stacc(nt) ? 0.4 : 0.85, oct: -12 }));
  ok(oct.octave === -12 && oct.total >= 88, "옥타브 아래 → 맞게", { octave: oct.octave, total: oct.total });

  /* 7 한 음 빠뜨림 */
  const miss = judge(nt => ({ keep: stacc(nt) ? 0.4 : 0.85, skip: nt.pos === 11 && nt.midi === 72 }));
  const skipped = miss.notes.find(r => r.pos === 11 && r.missed);
  ok(skipped && skipped.pSt === "none" && skipped.tSt === "none" && skipped.pScore === null && skipped.tScore === null &&
      miss.measures.find(m => m.pos === 11).score === 100, "못 잰 음 → 측정 보류, 나머지로만 계산", skipped);

  /* 실제 파형 시험 위에 소리 시작·음정 선만 따로 만든 경계 시험 */
  function frames(target, add) {
    const midi = new Float32Array(320).fill(NaN), db = new Float32Array(320).fill(-85);
    const tone = (a, b, value, vol = -20) => {
      for (let j = a; j < b; j++) { midi[j] = typeof value === "function" ? value(j) : value; db[j] = vol; }
    };
    add(tone);
    const notes = target.map((midi, i) => ({ midi, recMs: 500 + i*500, spanMs: 500, pos: i+1 }));
    return A.judge({ hop: 10, t0: 0, midi, db }, notes, notes.map(n => ({...n, lenMs: 500})), {});
  }
  const slide = frames([60, 62], tone => {
    tone(40, 42, 65); tone(50, 66, j => 57 + (j-50)*3/16); tone(66, 92, 60); tone(118, 147, 62);
  });
  ok(slide.notes[0].onsetMs === 0 && slide.notes[0].pSt === "ok" && slide.notes[0].scoop > 200,
    "20ms 잡음 무시 · 끌어올리기 시작은 제 박이고 중심음 맞음", slide.notes[0]);
  ok(slide.notes[1].onsetMs === 180 && slide.notes[1].tSt === "bad" && slide.notes[1].pSt === "ok",
    "180ms 늦게 제 음 → 박자만 어긋남", slide.notes[1]);
  const rep = frames([60, 60, 60, 61], tone => {
    tone(50, 200, 60); tone(98, 100, 60, -34); tone(200, 250, 61);
  });
  ok(rep.notes[1].tSt === "ok" && rep.notes[1].onsetMs === 0, "같은 음을 다시 낸 곳", rep.notes[1]);
  ok(rep.notes[2].pSt === "ok" && rep.notes[2].tSt === "none" && rep.notes[2].legato, "계속 끈 음은 박자 보류", rep.notes[2]);
  ok(rep.notes[3].tSt === "ok" && rep.notes[3].pSt === "ok", "끊김 없는 반음 진행", rep.notes[3]);
  const missingBar = frames([60, 62, 64], tone => { tone(50, 90, 60); tone(101, 103, 62); tone(150, 194, 64); });
  ok(missingBar.measures[1].st === "none" && missingBar.measures[1].score === null && missingBar.total === 100 && missingBar.missed === 1,
    "짧은 소리만 잡힌 마디는 감점 없이 보류", missingBar.measures[1]);
  ok(frames([60], tone => tone(0, 20, 60)).silent, "앞 여유에서만 부르면 점수 없음");
  const vib = frames([60, 60], tone => tone(50, 150, j => 60 + 0.35 * Math.sin(j * 0.35)));
  ok(vib.notes[1].pSt === "ok" && vib.notes[1].tSt === "none", "비브라토를 새 박으로 보지 않음");
  ok(frames([60], tone => tone(50, 100, j => j%2 ? 54 : 66)).silent, "음 높이가 튀어 섞이면 가상의 가운데 음으로 채점하지 않음");

  /* 8 셈여림 — 7마디(자리 10) f 를 세게 · 아니면 걸림 */
  const loud = judge(nt => ({ keep: stacc(nt) ? 0.4 : 0.85, gain: nt.pos === 10 ? 2.2 : 1 }));
  const soft = judge(nt => ({ keep: stacc(nt) ? 0.4 : 0.85, gain: nt.pos === 10 ? 0.6 : 1 }));
  const dl = loud.measures.find(m => m.pos === 10).points.find(p => p.k === "dyn"), ds = soft.measures.find(m => m.pos === 10).points.find(p => p.k === "dyn");
  ok(dl && dl.ok === true && ds && ds.ok === false, "f 세게 통과 · 여리면 걸림", [dl, ds]);

  /* 10 앞 여유 · 못갖춘 음 (2026-12-19 동욱 「그전 한두 마디 … 충분히 전에 녹음 시작」) */
  const sp6 = S.span(tl, 6, 9, "auto");
  ok(sp6 && sp6.startMs === tl.occ[3].startMs && sp6.preBars === 2 && sp6.pickup.length === 0, "앞 여유 자동 — ♩=90 은 2마디(4초 이상)", sp6);
  ok(S.span(tl, 6, 9, 1).startMs === tl.occ[4].startMs && S.span(tl, 6, 9, 0).startMs === tl.occ[5].startMs, "앞 여유 1 · 0마디", [S.span(tl, 6, 9, 1).startMs, S.span(tl, 6, 9, 0).startMs]);
  ok(Math.abs(sp6.endMs - (tl.occ[8].startMs + tl.occ[8].lenMs + tl.occ[8].lenMs / 2)) < 1, "뒤 여유 반 마디", sp6.endMs);
  /* 앞 여유(자리 4 · 5)에서 틀리게 불러도 고른 구간(6~9) 점수는 그대로 */
  const recAt6 = 1000 + (tl.occ[5].startMs - sp6.startMs);
  const P6 = A.place(tl, 6, 9, recAt6), Ppre = A.place(tl, 4, 5, 1000);
  const both = { notes: Ppre.notes.concat(P6.notes) };
  const pre = A.judge(A.track(synth((nt, i) => ({ keep: stacc(nt) ? 0.4 : 0.85, cents: i < Ppre.notes.length ? 80 : 0 }), both, sp6.endMs - sp6.startMs), SR, detect), P6.notes, P6.occ, SAMPLE.points);
  ok(!pre.silent && pre.total >= 90 && pre.measures.map(m => m.pos).join(",") === "6,7,8,9", "앞 여유의 틀린 음은 점수에 안 들어감", { total: pre.total, ms: pre.measures.map(m => [m.label, m.score]) });
  /* 못갖춘 음 — 11마디 끝 박 「My」 같은 음은 다음 소절 첫 마디 판정에 들어간다 */
  const s3 = { bpm: 54, ts: [4, 4], measures: [{ n: 1, sing: false, notes: [] }, { n: 2, notes: [{ midi: 66, beat: 3, dur: 1, lyric: "My" }] }, { n: 3, notes: [{ midi: 68, beat: 0, dur: 2, lyric: "a" }, { midi: 70, beat: 2, dur: 2, lyric: "b" }] }, { n: 4, notes: [{ midi: 71, beat: 0, dur: 4, lyric: "c" }] }] };
  const t3 = S.timeline(s3), sp3 = S.span(t3, 3, 4, "auto"), q54 = 60000 / 54;
  ok(sp3.pickup.length === 1 && sp3.pickup[0].lyric === "My" && Math.abs(sp3.anchorMs - 7 * q54) < 1 && sp3.startMs === 0, "못갖춘 음 찾기 · 그 음 앞에서 여유", sp3);
  ok(S.pickupNotes(t3, 4).length === 0, "이어 부르는 선율은 못갖춘 음 아님");
  const t4 = S.timeline(Object.assign({}, s3, { bpm: 120 })), sp4 = S.span(t4, 4, 4, "auto");
  ok(sp4.preBars === 2 && sp4.startMs === t4.occ[1].startMs, "빠른 곡은 앞 여유 2마디", sp4);
  const P3 = A.place(t3, 3, 4, 1000 + sp3.fromMs);
  ok(P3.notes.length === 4 && P3.notes[0].pickup && P3.notes[0].pos === 3, "못갖춘 음은 첫 마디(자리 3)에 붙음", P3.notes.map(x => [x.pos, x.lyric]));
  const j3 = c => A.judge(A.track(synth(nt => ({ keep: 0.85, cents: nt.pickup ? c : 0 }), P3, t3.totalMs), SR, detect), P3.notes, P3.occ, {});
  const okP = j3(0), badP = j3(60);
  const r0 = okP.notes.find(r => r.lyric === "My"), r1 = badP.notes.find(r => r.lyric === "My");
  ok(r0 && !r0.missed && Math.abs(r0.cents) <= 10 && r1 && r1.cents > 40 && badP.measures[0].score < okP.measures[0].score, "못갖춘 음도 판정 · 틀리면 첫 마디 점수 내려감", [r0 && r0.cents, r1 && r1.cents, okP.measures[0].score, badP.measures[0].score]);

  const tc = S.timeline({ ...s3, map: { mr: [500, 4900, 8900, 13700, 17700] } });
  const sc = S.span(tc, 3, 3, "auto"), pc = A.place(tc, 3, 3, sc.fromMs - sc.startMs, sc.fromMs);
  ok(sc.anchorMs === 7400 && sc.startMs === 0 && sc.endMs === 15600 && pc.notes.length === 3 && pc.notes[0].recMs === 7400 &&
    pc.notes[0].pickup && pc.notes[1].recMs === 8400 && pc.notes[2].recMs === 10800, "반주에 맞춘 앞뒤 여유와 못갖춘 음 채점", sc);

  /* 9 기록용 작은 줄 */
  const cp = A.compact(A.track(synth(() => ({})), SR, detect));
  ok(cp.step === 50 && cp.v.some(v => v != null) && cp.v.length > 200, "작은 음 높이 줄", cp.v.length);

  /* 12 긴 지속음의 짧은 또렷함 흔들림(40ms)은 끊지 않고, 실제 무음은 그대로 끊는다 */
  const sustain = frames([60], tone => {
    tone(50, 200, 60, -24);
    for (let j = 90; j < 94; j++) { /* 40ms 동안 소리는 유지되지만 음정만 잠깐 빠진 상황 */
      tone(j, j + 1, NaN, -24);
    }
  });
  ok(!sustain.silent && sustain.notes[0].ratio >= 1.2, "긴 지속음의 40ms 흔들림은 이어서 잰다", sustain.notes[0]);

  /* 13 MR 섞임 상쇄 — 스피커 반주가 목소리와 같은 크기로 섞여도 복구, 무성 반주만 있으면 silent, 헤드폰 깨끗한 목소리는 건드리지 않음 */
  {
    const clean = synth(nt => ({ keep: stacc(nt) ? 0.4 : 0.85, gain: 0.25 }));
    const mrLen = clean.length + SR * 2, mr = new Float32Array(mrLen);
    /* 여러 화음 + 리듬이 섞인 가상 반주(실제 노래 자료 아님) */
    /* 바닥 잡음과 겹치지 않는 긴 주기 난수 — 옛 식은 1만 번쯤에서 되풀이돼 서로 무관한 소리가 닮아 보였다 */
    const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 - 0.5; };
    const r1 = rng(19);
    for (let i = 0; i < mrLen; i++) {
      const t = i / SR, bar = Math.floor(t / 2) % 4, root = [130.8, 146.8, 164.8, 174.6][bar];
      const beat = Math.exp(-((t % 0.5) * 9));
      mr[i] = 0.22 * (Math.sin(2 * Math.PI * root * t) + 0.7 * Math.sin(2 * Math.PI * root * 1.25 * t) + 0.6 * Math.sin(2 * Math.PI * root * 1.5 * t) + 0.4 * Math.sin(2 * Math.PI * root * 2.5 * t) + 0.3 * beat * r1());
    }
    const offMs = 500, offS = Math.round(offMs / 1000 * SR), lagS = Math.round(0.032 * SR);
    const mixWithMr = (base, mrScale) => {
      const out = new Float32Array(clean.length);
      for (let i = 0; i < clean.length; i++) {
        let v = base[i];
        const m1 = i + offS - lagS, m2 = m1 - Math.round(0.012 * SR);
        if (m1 >= 0 && m1 < mrLen) v += mr[m1] * mrScale * 0.8;
        if (m2 >= 0 && m2 < mrLen) v += mr[m2] * mrScale * 0.35;
        out[i] = v;
      }
      return out;
    };
    const bleedMix = mixWithMr(clean, 0.35), bleedBefore = bleedMix.slice();
    const Tclean = A.track(clean, SR, detect, { mr: { samples: mr, sr: SR, offsetMs: offMs } });
    ok(Tclean.mrCancel && Tclean.mrCancel.applied === false, "헤드폰 깨끗한 녹음은 MR 상쇄 건너뜀", Tclean.mrCancel);
    const Tbleed = A.track(bleedMix, SR, detect, { mr: { samples: mr, sr: SR, offsetMs: offMs } });
    const Jbleed = A.judge(Tbleed, P.notes, P.occ, SAMPLE.points);
    ok(Tbleed.mrCancel && Tbleed.mrCancel.applied === true && !Jbleed.silent && Jbleed.total >= 80, "스피커 MR 섞임 상쇄 후 정상 판정", { cancel: Tbleed.mrCancel, silent: Jbleed.silent, total: Jbleed.total, missed: Jbleed.missed });
    ok(Tbleed.down.length === bleedBefore.length && Math.abs(Tbleed.down[1000] - bleedBefore[1000]) < 1e-6, "MR 상쇄는 저장용 원음(T.down)을 바꾸지 않음");
    const mrOnly = mixWithMr(new Float32Array(clean.length), 0.35);
    const TmrOnly = A.track(mrOnly, SR, detect, { mr: { samples: mr, sr: SR, offsetMs: offMs } });
    const JmrOnly = A.judge(TmrOnly, P.notes, P.occ, SAMPLE.points);
    ok(JmrOnly.silent === true, "목소리 없이 MR만 섞인 녹음은 silent 유지", { cancel: TmrOnly.mrCancel, voicedMs: JmrOnly.voicedMs });
    /* 좌우가 다른 반주 — 스피커에선 둘 다 나온다. 앱이 쓰는 mrRef 로 섞어야 지워진다 */
    const L = new Float32Array(mrLen), R = new Float32Array(mrLen), r2 = rng(5), r3 = rng(6);
    for (let i = 0; i < mrLen; i++) {
      const t = i / SR, k = Math.floor(t / 2) % 4, e = Math.exp(-(t % 0.5) * 4), root = [261.6, 293.7, 329.6, 349.2][k];
      L[i] = 0.2 * (e * Math.sin(2 * Math.PI * root * t) + e * 0.5 * Math.sin(2 * Math.PI * root * 3 * t) + e * r2());
      R[i] = 0.2 * (Math.sin(2 * Math.PI * root * 1.26 * t) + 0.6 * Math.sin(2 * Math.PI * root * 2.99 * t) + 0.5 * Math.exp(-(t % 0.25) * 20) * r3());
    }
    const stereo = { sampleRate: SR, length: mrLen, numberOfChannels: 2, getChannelData: c => c ? R : L }, durMs = clean.length / SR * 1000;
    const ref = A.mrRef(stereo, offMs, durMs);
    const spk = (voice, g) => voice.map((v, i) => { const m = i + offS - lagS; return v + (m >= 0 && m < mrLen ? (L[m] + R[m]) * g : 0); });
    const loud = A.track(spk(clean, 0.8), SR, detect, { mr: ref }), Jl = A.judge(loud, P.notes, P.occ, SAMPLE.points);
    ok(loud.mrCancel.applied && loud.mrCancel.peak > 20 && !Jl.silent && Jl.pitch >= 85, "좌우가 다른 반주가 크게 새도 판정", { cancel: loud.mrCancel, silent: Jl.silent, pitch: Jl.pitch, missed: Jl.missed });
    const only = A.track(spk(new Float32Array(clean.length), 0.8), SR, detect, { mr: ref });
    ok(A.judge(only, P.notes, P.occ, SAMPLE.points).silent, "좌우가 다른 반주만 녹음되면 점수 없음", only.mrCancel);
    const head = A.track(clean, SR, detect, { mr: ref });
    ok(!head.mrCancel.applied && head.mrCancel.peak < 8, "반주가 안 섞이면 손대지 않음", head.mrCancel);
    const cut = A.mrRef(stereo, 3000, 1000);
    ok(cut.samples.length === SR * 3 && cut.offsetMs === 1000 && Math.abs(cut.samples[0] - (L[SR * 2] + R[SR * 2]) / 2) < 1e-6, "반주는 녹음한 만큼만 · 시각 그대로", [cut.samples.length, cut.offsetMs]);
    /* 숨소리 · 방 소음이 섞여 또렷함이 내려간 목소리 */
    const r4 = rng(23), hiss = g => Float32Array.from({ length: clean.length }, () => r4() * g);
    const nz = hiss(0.085), Jn = A.judge(A.track(clean.map((v, i) => v + nz[i]), SR, detect), P.notes, P.occ, SAMPLE.points);
    ok(!Jn.silent && Jn.pitch >= 85 && Jn.missed <= 3, "소음 섞인 목소리도 이어서 잰다", { silent: Jn.silent, ms: Jn.voicedMs, pitch: Jn.pitch, missed: Jn.missed });
    ok(A.judge(A.track(hiss(0.085), SR, detect), P.notes, P.occ, SAMPLE.points).silent, "소음만 있으면 점수 없음");
  }

  /* 11 내 피드백 기준(vc-habit.js) — 끊겨 들림 · 스타카토 빼기 · 소절 덮어쓰기 · 단계 · 다른 기준 · 직접 적기 (tests/vc/habits.mjs) */
  const h = await runHabits(detect);
  pass += h.pass; fail += h.fail; fails.push(...h.fails);
  /* 12 메트로놈 — 박 자리 · 예약기 · 미리듣기 따라가기 (tests/vc/metro.mjs) */
  const mt = await runMetro();
  pass += mt.pass; fail += mt.fail; fails.push(...mt.fails);
  /* 13 음정 길 목소리 선 — 순간 튐 · 범위 밖 수직선 · 무성 끊기 · 비브라토/도약/글리산도 보존 (tests/vc/lane.mjs) */
  const ln = await runLane();
  pass += ln.pass; fail += ln.fail; fails.push(...ln.fails);
  return { pass, fail, fails };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = await run();
  r.fails.forEach(f => console.log("✗ " + f));
  console.log(`재기 · 곡 모양: ${r.pass} 통과 · ${r.fail} 실패`);
  process.exit(r.fail ? 1 : 0);
}
