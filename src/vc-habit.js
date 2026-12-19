/* 보컬 코치 — 「내 피드백 기준」 재기. 화면 · 저장 없이 숫자만 → 브라우저(vocal.html)와 node 시험(tests/vc)이 같이 쓴다.
   기준 목록 · 단계 숫자 · 설명 글은 vc-habits.json(데이터) — 여기는 읽어서 재기만 한다(앱 규칙 2).
   들어오는 것: judge()(vc-analyze.js)가 낸 녹음 판정(음마다 marks · durMs · joinCurve · headDb · fadeDb · tailCents …)
     + 켠 기준 [{id, w: "must"|"normal", lv: "strict"|"normal"|"loose"}] + 곡에서 끈 구간(off(id, 자리)) · 연습 포인트.
   나가는 것: 기준마다 { st: ok|warn|bad|none, n 걸린 수, kinds 종류별 수, items 근거(자리 · 음 · 잰 값), where 마디 이름, goal 목표, ctx 참고 }.
   판정은 부를 때의 기준으로 녹음 문서에 남긴다(나중에 기준을 바꿔도 지난 판정은 그대로). */
(function (G) {
  "use strict";
  const DATA = (typeof module === "object" && module.exports && typeof require === "function") ? require("./vc-habits.json") : G.VC_HABITS_DATA;
  const PRE = {}; DATA.presets.forEach(p => { PRE[p.id] = p; });
  const LV = {}; DATA.levels.forEach(l => { LV[l.id] = l.name; });
  const WN = {}; DATA.weights.forEach(w => { WN[w.id] = w.name; });
  const lvOf = (p, lv) => p.levels[lv] || p.levels.normal;
  const fill = (tpl, v) => String(tpl || "").replace(/\{(\w+)\}/g, (m, k) => v[k] != null ? v[k] : m);
  const median = a => { if (!a.length) return NaN; const b = a.slice().sort((x, y) => x - y), h = b.length >> 1; return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; };
  const has = (n, m) => (n.marks || []).includes(m);
  const q = s => s ? "‘" + s + "’" : "";

  /* 켠 기준 — 설정(pref.habits.on) 에서 곡 전체로 끈 것(song.habitOv[id] = "off")을 뺀다 */
  function rules(h, song) {
    const on = (h && h.on) || {}, ov = (song && song.habitOv) || {};
    return DATA.presets.filter(p => on[p.id] && ov[p.id] !== "off").map(p => ({ id: p.id, w: on[p.id].w || p.default.w, lv: on[p.id].lv || p.default.lv }));
  }
  /* 곡 안 구간에서 끈 기준 — song.habitOff = [{from, to, ids}] (자리) */
  function offFn(song) { const R = (song && song.habitOff) || []; return (id, pos) => R.some(r => pos >= r.from && pos <= r.to && (r.ids || []).includes(id)); }
  /* 설명 글 — 단계 숫자를 끼워서 */
  function explain(id, lv) { const p = PRE[id]; if (!p) return []; const v = lvOf(p, lv); return p.explain.map(t => fill(t, v)).concat([fill(v.allow ? DATA.allowSay.some : DATA.allowSay.zero, v)]); }
  const goalOf = (id, lv) => { const p = PRE[id]; return p ? fill(p.goal, lvOf(p, lv)) : ""; };
  /* 접힌 줄 한 줄 — 「꼭 · 보통 기준 · 끊김 80ms · 첫머리 +6dB 안」 */
  const summary = r => `${WN[r.w] || r.w} · ${LV[r.lv] || r.lv} 기준 · ${goalOf(r.id, r.lv)}`;

  /* 직접 적은 말 → 재는 기준 하나(가장 길게 맞은 낱말이 많은 것) · 없으면 null(Claude 피드백에서만) */
  function suggest(text) {
    const t = String(text || "").replace(/\s+/g, " ").trim(); if (!t) return null;
    let best = null, top = 0;
    DATA.presets.forEach(p => { const sc = p.keywords.filter(k => t.includes(k)).reduce((s, k) => s + k.length, 0); if (sc > top) { top = sc; best = p.id; } });
    return top >= 2 ? best : null;
  }

  /* 이음 곡선에서 lim(dB) 아래로 내려간 가장 긴 줄 (ms) · 가장 깊이 내려간 값 */
  function dip(curve, lim, hop) { let run = 0, best = 0, lo = 0; (curve || []).forEach(v => { lo = Math.min(lo, v); if (v < -lim) { run++; best = Math.max(best, run); } else run = 0; }); return { ms: best * hop, depth: -lo }; }

  /* 기준 하나 재기 */
  const MEAS = {
    /* 강약이 너무 세서 끊겨 들림 — 이어 부를 음 사이(끊김) · 첫머리(튐) · 세기 고르기(참고) */
    choppy(res, L, o) {
      const N = res.notes, items = []; let elig = 0, offN = 0;
      const firstOf = n => !N.some(m => m.pos === n.pos && m.recMs < n.recMs);
      for (let i = 0; i + 1 < N.length; i++) {
        const a = N[i], b = N[i + 1];
        if (a.missed || b.missed || has(a, "stacc") || has(b, "stacc") || has(a, "breath") || has(a, "fermata")) continue;
        if (b.recMs - (a.recMs + (a.durMs || a.spanMs)) > 60) continue;   /* 악보에 쉼이 있음 */
        if (a.pos !== b.pos && firstOf(b) && ((o.points || {})[b.pos] || []).some(p => p.k === "breath")) continue;   /* 숨 포인트 앞 */
        if (o.off("choppy", a.pos) || o.off("choppy", b.pos)) { offN++; continue; }
        if (!a.joinCurve) continue;
        elig++;
        const d = dip(a.joinCurve, L.dipDb, o.hop);
        if (d.ms > L.gapMs) items.push({ kind: "gap", pos: a.pos, v: d.ms, val: `${q(a.lyric)}→${q(b.lyric)} 사이 ${d.ms}ms 끊김 (−${Math.round(d.depth)}dB)` });
      }
      const live = [];
      N.forEach(n => {
        if (n.missed || has(n, "stacc") || has(n, "accent")) return;
        if (o.off("choppy", n.pos)) { offN++; return; }
        live.push(n);
        if (n.headDb == null) return;
        elig++;
        if (n.headDb > L.headDb) items.push({ kind: "head", pos: n.pos, v: n.headDb, val: `${q(n.lyric)} 첫머리 +${n.headDb}dB` });
      });
      const lv = live.map(n => n.dbRel).filter(v => v != null);
      let ctx = "";
      if (lv.length >= 3) { const m = lv.reduce((s, v) => s + v, 0) / lv.length, sd = Math.sqrt(lv.reduce((s, v) => s + (v - m) * (v - m), 0) / lv.length); ctx = `음마다 세기 차이 ±${sd.toFixed(1)}dB (참고 — 클수록 들쭉날쭉)`; }
      return { items, elig, offN, ctx };
    },
    /* 스타카토가 덜 끊김 */
    stacc(res, L, o) {
      const items = []; let elig = 0, offN = 0;
      res.notes.forEach(n => { if (n.missed || !has(n, "stacc") || n.ratio == null) return; if (o.off("stacc", n.pos)) { offN++; return; } elig++;
        const pct = Math.round(n.ratio * 100); if (pct > L.maxPct) items.push({ kind: "long", pos: n.pos, v: pct, val: `${q(n.lyric)} 길이 ${pct}%` }); });
      return { items, elig, offN };
    },
    /* 고음에서 음이 뜸 · 끌어올림 */
    high(res, L, o) {
      const items = []; let elig = 0, offN = 0; const live = res.notes.filter(n => !n.missed); if (!live.length) return { items, elig, offN };
      const top = Math.max(...res.notes.map(n => n.midi));
      live.forEach(n => { if (n.midi < top - 2 || n.cents == null) return; if (o.off("high", n.pos)) { offN++; return; } elig++;
        if (n.cents > L.sharpC) items.push({ kind: "sharp", pos: n.pos, v: n.cents, val: `${q(n.lyric)} +${n.cents}¢` });
        else if ((n.scoop || 0) > L.scoopC) items.push({ kind: "scoop", pos: n.pos, v: n.scoop, val: `${q(n.lyric)} 끌어올림 ${n.scoop}¢` }); });
      return { items, elig, offN };
    },
    /* 박이 늦게 들어감 — 늦은 음 수 + 평균 치우침 */
    late(res, L, o) {
      const items = [], on = []; let offN = 0;
      res.notes.forEach(n => { if (n.missed || n.onsetMs == null || n.legato) return; if (o.off("late", n.pos)) { offN++; return; } on.push(n.onsetMs);
        if (n.onsetMs > L.lateMs) items.push({ kind: "late", pos: n.pos, v: n.onsetMs, val: `${q(n.lyric)} +${Math.round(n.onsetMs)}ms` }); });
      const bias = on.length ? Math.round(on.reduce((s, v) => s + v, 0) / on.length) : null;
      return { items, elig: on.length, offN, force: bias != null && bias > L.biasMs ? "bad" : "", ctx: bias == null ? "" : `평균 ${bias > 0 ? "+" : ""}${bias}ms (− 빠름 · + 늦음)` };
    },
    /* 긴 음 끝이 흐려짐 · 숨 모자람 */
    longend(res, L, o, p) {
      const items = []; let elig = 0, offN = 0;
      res.notes.forEach(n => { if (n.missed || (n.durMs || 0) < p.longMs || n.dyn === "dim" || has(n, "stacc")) return; if (o.off("longend", n.pos)) { offN++; return; } elig++;
        const pct = Math.round((n.ratio || 0) * 100);
        if (pct < L.minPct) items.push({ kind: "short", pos: n.pos, v: pct, val: `${q(n.lyric)} 길이 ${pct}%` });
        else if (n.fadeDb != null && n.fadeDb < -L.fadeDb) items.push({ kind: "fade", pos: n.pos, v: n.fadeDb, val: `${q(n.lyric)} 끝 ${n.fadeDb}dB` }); });
      return { items, elig, offN };
    },
    /* 음 끝이 처짐 */
    flat(res, L, o) {
      const items = []; let elig = 0, offN = 0;
      res.notes.forEach(n => { if (n.missed || n.tailCents == null || has(n, "stacc")) return; if (o.off("flat", n.pos)) { offN++; return; } elig++;
        if (n.tailCents < -L.dropC) items.push({ kind: "drop", pos: n.pos, v: n.tailCents, val: `${q(n.lyric)} 끝 ${n.tailCents}¢` }); });
      return { items, elig, offN };
    }
  };

  /* 켠 기준을 모두 잰다. opt: { off(id, 자리), points, labelOf(자리) } */
  function evaluate(res, list, opt) {
    opt = opt || {}; if (!res || res.silent || !list || !list.length) return [];
    const o = { off: opt.off || (() => false), points: opt.points || {}, hop: res.hop || 10 };
    const lab = {}; (res.measures || []).forEach(m => { lab[m.pos] = m.label; });
    const labelOf = opt.labelOf || (pos => lab[pos] || String(pos));
    return list.filter(r => PRE[r.id] && MEAS[r.id]).map(r => {
      const p = PRE[r.id], L = lvOf(p, r.lv), m = MEAS[r.id](res, L, o, p), n = m.items.length;
      const st = !m.elig ? "none" : m.force || (n === 0 ? "ok" : n <= L.allow ? "warn" : "bad");
      const kinds = {}; m.items.forEach(x => { kinds[x.kind] = (kinds[x.kind] || 0) + 1; });
      const pos = [...new Set(m.items.map(x => x.pos))].sort((a, b) => a - b);
      return { id: r.id, w: r.w, lv: r.lv, st, n, kinds, elig: m.elig, offN: m.offN || 0, pos, where: pos.map(labelOf),
        items: m.items.slice(0, 20).map(x => ({ kind: x.kind, pos: x.pos, v: x.v, val: x.val })), goal: goalOf(r.id, r.lv), ctx: m.ctx || "" };
    });
  }
  /* 「끊김 3번 · 첫머리 튐 2번」 */
  const countSay = h => { const p = PRE[h.id]; if (!p) return ""; const k = Object.keys(h.kinds || {}); return k.length ? k.map(x => `${p.kinds[x] || x} ${h.kinds[x]}번`).join(" · ") : `${Object.values(p.kinds)[0]} 0번`; };
  /* 「꼭」 기준이 포인트 점수에 더하는 몫 — 잰 것만(none 빼고) · ✓ 만 맞음 */
  function scoreAdd(hres) { const M = (hres || []).filter(h => h.w === "must" && h.st !== "none"); return { ok: M.filter(h => h.st === "ok").length, n: M.length }; }

  const api = { DATA, PRE, LV, WN, rules, offFn, explain, goalOf, summary, suggest, evaluate, countSay, scoreAdd, dip };
  G.VCH = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
