/* 보컬 코치 — 「내 피드백 기준」(vc-habit.js) 시험. 꾸민 짧은 소절(지어낸 음 · 가사 없음 수준)을 합성해 넣는다 — 실제 노래 자료는 쓰지 않는다.
   analyze.mjs 가 부른다(pitchy 같이 씀) — 혼자: node tests/vc/analyze.mjs */
import { createRequire } from "node:module";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const require = createRequire(import.meta.url);
const S = require(join(ROOT, "src", "vc-song.js")), A = require(join(ROOT, "src", "vc-analyze.js")), H = require(join(ROOT, "src", "vc-habit.js"));

/* 꾸민 소절 — ♩=90 · 1마디 전주(안 부름) · 2~3마디 이어 부르는 4분음 8개 · 4마디 2분음 + 쉼 · 5마디 스타카토 4개 · 6마디 온음 */
const n = (midi, beat, dur, lyric, o) => Object.assign({ midi, beat, dur, lyric }, o || {});
export const PHRASE = { title: "기준 시험 소절", bpm: 90, ts: [4, 4], key: 0, measures: [
  { n: 1, sing: false, notes: [] },
  { n: 2, notes: [n(60, 0, 1, "가"), n(62, 1, 1, "나"), n(64, 2, 1, "다"), n(65, 3, 1, "라")] },
  { n: 3, notes: [n(67, 0, 1, "마"), n(65, 1, 1, "바"), n(64, 2, 1, "사"), n(62, 3, 1, "아")] },
  { n: 4, notes: [n(60, 0, 2, "자")] },
  { n: 5, notes: [n(64, 0, 1, "톡", { marks: ["stacc"] }), n(64, 1, 1, "톡", { marks: ["stacc"] }), n(65, 2, 1, "톡", { marks: ["stacc"] }), n(67, 3, 1, "톡", { marks: ["stacc"] })] },
  { n: 6, notes: [n(64, 0, 4, "차")] }
] };

export function make(detect) {
  const SR = 16000, tl = S.timeline(PHRASE), P = A.place(tl, 1, tl.occ.length, 1000);
  /* mod(note) → { gap: 다음 음 앞 쉼 ms(이어 부르면 0) · keep: 길이 비율(스타카토) · spike: 첫 60ms 더 크게(dB) · late · cents · tail(끝 30% 를 ¢ 만큼) · fade(끝 30% 동안 dB 줄임) } */
  function synth(mod) {
    const len = Math.ceil((1000 + tl.totalMs + 1500) / 1000 * SR), x = new Float32Array(len);
    let seed = 11; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5);
    for (let i = 0; i < len; i++) x[i] = rnd() * 0.002;
    P.notes.forEach((nt, i) => {
      const m = mod(nt, i) || {}; if (m.skip) return;
      const on = nt.recMs + (m.late || 0), dur = m.keep != null ? m.keep * nt.spanMs : nt.spanMs - (m.gap || 0);
      const amp = 0.25, f0 = 440 * Math.pow(2, (nt.midi - 69 + (m.cents || 0) / 100) / 12), ramp = m.ramp || 0.008;
      const a = Math.floor(on / 1000 * SR), b = Math.floor((on + dur) / 1000 * SR); let ph = 0;
      for (let k = a; k < b && k < len; k++) {
        const t = (k - a) / SR, fr = (k - a) / (b - a);
        let env = Math.min(1, t / ramp) * Math.min(1, (b - k) / SR / ramp);
        if (m.spike && t < 0.06) env *= Math.pow(10, m.spike / 20);
        if (m.fade && fr > 0.7) env *= Math.pow(10, -m.fade * (fr - 0.7) / 0.3 / 20);
        const c = (m.cents || 0) + (m.tail && fr > 0.7 ? m.tail : 0);
        ph += 2 * Math.PI * 440 * Math.pow(2, (nt.midi - 69 + c / 100) / 12) / SR;
        x[k] += amp * env * (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.25 * Math.sin(3 * ph) + 0.12 * Math.sin(4 * ph));
      }
    });
    return x;
  }
  const judge = mod => A.judge(A.track(synth(mod), SR, detect), P.notes, P.occ, {});
  return { tl, P, synth, judge };
}

let pass = 0, fail = 0; const fails = [];
const ok = (c, name, info) => { if (c) pass++; else { fail++; fails.push("기준 " + name + (info != null ? " — " + JSON.stringify(info) : "")); } };

export async function run(detect) {
  const { judge } = make(detect);
  const stc = nt => (nt.marks || []).includes("stacc");
  const ev = (res, id, lv, opt) => H.evaluate(res, [{ id, w: "must", lv: lv || "normal" }], opt)[0];
  const sung = (extra, stKeep) => nt => Object.assign({ keep: stc(nt) ? (stKeep || 0.4) : null }, stc(nt) ? {} : extra || {});

  /* 1 이어 부름(레가토) → 「끊겨 들림」 통과. 스타카토 음은 짧게 불렀어도(음 사이 390ms 쉼) 빼고 잼 */
  const smooth = judge(sung());
  const c0 = ev(smooth, "choppy");
  ok(c0.st === "ok" && c0.n === 0 && c0.elig === 18, "이어 부름 → 끊겨 들림 ✓ (이음 8 · 첫머리 10 잼)", c0);

  /* 2 음 사이 120ms 끊김 + 첫머리 +8dB → ✕ · 수 정확히(이음 8곳 · 첫머리 10음) · 스타카토(5마디)는 안 셈 */
  const chop = judge(nt => ({ keep: stc(nt) ? 0.4 : null, gap: stc(nt) ? 0 : 120, spike: 8 }));
  const c1 = ev(chop, "choppy");
  ok(c1.st === "bad" && c1.kinds.gap === 8 && c1.kinds.head === 10 && c1.n === 18, "120ms 끊김 · +8dB → ✕ 끊김 8 · 첫머리 튐 10", c1.kinds);
  ok(c1.where.join(",") === "2,3,4,6" && !c1.items.some(x => x.pos === 5), "걸린 마디 2 · 3 · 4 · 6 (스타카토 5마디 빼고)", c1.where);
  const g1 = c1.items.find(x => x.kind === "gap"), h1 = c1.items.find(x => x.kind === "head");
  ok(g1 && g1.v >= 100 && g1.v <= 130 && /‘가’→‘나’ 사이 \d+ms 끊김/.test(g1.val) && h1 && h1.v >= 7 && h1.v <= 9 && /첫머리 \+\d/.test(h1.val), "근거 — 끊긴 ms · 첫머리 dB", [g1, h1]);
  ok(/세기 차이 ±/.test(c1.ctx), "세기 고르기 참고", c1.ctx);
  ok(H.countSay(c1) === "끊김 8번 · 첫머리 튐 10번", "한 줄 수", H.countSay(c1));
  /* 스타카토 음에 끊김 · 튐을 일부러 넣어도 안 셈 */
  const stOnly = judge(nt => ({ keep: stc(nt) ? 0.4 : null, spike: stc(nt) ? 9 : 0 }));
  ok(ev(stOnly, "choppy").st === "ok", "스타카토 음만 튀면 → 그대로 ✓", ev(stOnly, "choppy").kinds);

  /* 3 소절 덮어쓰기 — 2~3마디를 「일부러 끊어 불러요」로 끄면 거기선 안 걸림 */
  const song = { habitOff: [{ from: 2, to: 3, ids: ["choppy"] }] };
  const c2 = ev(chop, "choppy", "normal", { off: H.offFn(song) });
  ok(!c2.items.some(x => x.pos === 2 || x.pos === 3) && c2.kinds.head === 2 && !c2.kinds.gap && c2.offN > 0, "끈 소절(2~3마디)은 안 걸림 · 4 · 6마디만", c2);
  ok(ev(chop, "choppy", "normal", { off: H.offFn({ habitOff: [{ from: 2, to: 6, ids: ["choppy"] }] }) }).st === "none", "모두 끄면 「잴 곳 없음」");
  ok(ev(chop, "choppy", "normal", { off: H.offFn({ habitOff: [{ from: 2, to: 3, ids: ["late"] }] }) }).n === 18, "다른 기준을 끈 건 상관없음");
  ok(H.rules({ on: { choppy: { w: "must", lv: "strict" }, late: { w: "normal" } } }, { habitOv: { late: "off" } }).map(r => r.id + r.w + r.lv).join() === "choppymuststrict", "곡 전체로 끈 기준은 빠짐 · 단계 · 중요도 그대로");

  /* 4 단계 — 엄격 / 보통 / 느슨 */
  const g100 = judge(sung({ gap: 100 }));
  ok(ev(g100, "choppy", "strict").st === "bad" && ev(g100, "choppy", "normal").st === "bad" && ev(g100, "choppy", "loose").st === "ok", "100ms 끊김 — 엄격 · 보통 ✕ · 느슨 ✓", ["strict", "normal", "loose"].map(l => ev(g100, "choppy", l).st));
  const sp5 = judge(sung({ spike: 5 }));
  ok(ev(sp5, "choppy", "strict").st === "bad" && ev(sp5, "choppy", "normal").st === "ok", "첫머리 +5dB — 엄격 ✕ · 보통 ✓", ["strict", "normal"].map(l => ev(sp5, "choppy", l).kinds));
  const one = judge((nt, i) => ({ keep: stc(nt) ? 0.4 : null, gap: i === 2 ? 120 : 0 }));
  ok(ev(one, "choppy", "strict").st === "bad" && ev(one, "choppy", "normal").st === "warn" && ev(one, "choppy", "normal").n === 1, "한 번 끊김 — 엄격 ✕ · 보통 ! 거의", ["strict", "normal"].map(l => ev(one, "choppy", l).st));

  /* 5 다른 기준 */
  const late = judge(sung({ late: 100 }));
  const l1 = ev(late, "late");
  ok(l1.st === "bad" && l1.n >= 8 && /평균 \+\d+ms/.test(l1.ctx), "박 늦음 +100ms → ✕ · 평균", [l1.st, l1.n, l1.ctx]);
  ok(ev(smooth, "late").st === "ok", "박 맞으면 ✓");
  const sharp = judge(nt => ({ keep: stc(nt) ? 0.4 : null, cents: nt.midi >= 65 ? 50 : 0 }));
  ok(ev(sharp, "high").st === "bad" && ev(sharp, "high").kinds.sharp >= 4 && ev(smooth, "high").st === "ok", "고음 +50¢ → 뜸 ✕", ev(sharp, "high").kinds);
  const sl = judge(nt => ({ keep: stc(nt) ? 0.9 : null }));
  ok(ev(sl, "stacc").st === "bad" && ev(sl, "stacc").kinds.long === 4 && ev(smooth, "stacc").st === "ok", "스타카토 길게 → 덜 끊김 ✕ (4음)", ev(sl, "stacc").kinds);
  const fl = judge(sung({ tail: -45 }));
  ok(ev(fl, "flat").st === "bad" && ev(smooth, "flat").st === "ok", "음 끝 −45¢ → 처짐 ✕", [ev(fl, "flat").kinds, ev(fl, "flat").items.slice(0, 2)]);
  const fd = judge(nt => ({ keep: stc(nt) ? 0.4 : nt.lyric === "차" ? 0.6 : null, fade: nt.lyric === "자" ? 14 : 0 }));
  const le = ev(fd, "longend");
  ok(le.st === "bad" && le.kinds.fade === 1 && le.kinds.short === 1 && ev(smooth, "longend").st === "ok", "긴 음 끝 흐림 · 일찍 끊김", le.items);

  /* 6 직접 적기 → 재는 기준 짐작 · 못 재면 없음 */
  ok(H.suggest("강약이 너무 세서 스타카토처럼 들려요") === "choppy" && H.suggest("스타카토가 덜 끊겨요") === "stacc" && H.suggest("고음에서 음이 떠요") === "high"
    && H.suggest("박자가 자꾸 밀려요") === "late" && H.suggest("발음이 뭉개져요") === null && H.suggest("") === null, "직접 적은 말 → 기준",
    ["강약이 너무 세서 스타카토처럼 들려요", "스타카토가 덜 끊겨요", "고음에서 음이 떠요", "박자가 자꾸 밀려요", "발음이 뭉개져요"].map(H.suggest));
  /* 7 설명 · 점수 몫 */
  ok(H.explain("choppy", "strict").some(t => /60ms/.test(t)) && H.explain("choppy", "strict").some(t => /한 번이라도/.test(t)) && H.explain("choppy", "loose").some(t => /2번까지/.test(t)), "단계 숫자가 설명에", H.explain("choppy", "strict"));
  const both = H.evaluate(chop, [{ id: "choppy", w: "must", lv: "normal" }, { id: "late", w: "must", lv: "normal" }, { id: "high", w: "normal", lv: "normal" }]);
  ok(JSON.stringify(H.scoreAdd(both)) === '{"ok":1,"n":2}', "「꼭」 둘만 포인트에 (끊김 ✕ · 박 ✓) · 「보통」은 밖", H.scoreAdd(both));
  ok(H.evaluate({ silent: true }, [{ id: "choppy" }]).length === 0 && H.evaluate(chop, []).length === 0, "소리 없음 · 켠 기준 없음 → 안 잼");
  return { pass, fail, fails };
}
