/* 보컬 코치 — 녹음 재기(브라우저 안). 화면 없이 숫자만 → 브라우저(vocal.html)와 node 시험(tests/vc)이 같이 쓴다.
   1) track(): 녹음 원음을 약 16kHz 로 줄여 10ms 마다 음 높이(pitchy — 앱이 detect 로 넘김) · 또렷함 · 소리 크기(dB)
   2) judge(): 악보 시간표(vc-song timeline, 녹음 안 시각으로 옮긴 것)와 견줘 음마다
        · 소리 시작(onset): 악보 시각 ±250ms(앞뒤 음 중간까지) 안에서 그 음 ±1반음에 처음 들어온 곳(모음 시작) — 같은 음이 이어지면 소리가 다시 커진 곳
        · 음정(cents): 소리 난 구간 가운데 20~80% 의 중앙값(시작 · 끝 미끄러짐 뺌) · 처음 끌어올림(scoop)
        · 길이 비율(ratio) = 소리 난 길이 ÷ 다음 음까지 간격 · 다음 음 전 쉼(gapMs) — 스타카토
        · 크기(dbRel) = 그 음 중앙값 − 이 녹음 목소리 중앙값(폰 마이크라 절대값은 안 씀)
        · 내 피드백 기준(vc-habit.js)이 쓰는 값 — 짧은 창(20ms) 세기 edb 로: 첫머리 튐(headDb) · 끝 세기 변화(fadeDb) ·
          음 끝 음정 처짐(tailCents) · 다음 음까지 이음 곡선(joinCurve — 두 음 가운데 세기 기준 dB, 10ms 마다)
      마디마다 점수(음정 55% · 박자 45%) · 연습 포인트 판정 · 「힘 들어감」 단서(추정 — 점수에 안 넣음).
   소리가 거의 없으면 점수를 만들지 않고 silent:true 만 돌려준다(「소리 없음」).
   기준 숫자는 참고 「기술 조사.md」 실용값 — 동욱 녹음으로 맞춰 갈 값이라 한 곳(LIM)에 둔다. */
(function (G) {
  "use strict";
  const LIM = {
    hopMs: 10, win: 1024, clarity: 0.86, minHz: 60, maxHz: 1400,
    search: 250, semitone: 100,
    pitchOk: 15, pitchWarn: 35, timeOk: 50, timeWarn: 100,
    staccOk: 0.6, staccWarn: 0.7, breathGap: 150, highCents: 35, highScoop: 80,
    dynStep: 3, sharpHigh: 20, spikeDb: 10, hardMs: 15,
    silentMs: 400, silentFrac: 0.12
  };
  const median = a => { if (!a.length) return NaN; const b = Float64Array.from(a).sort(); const h = b.length >> 1; return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; };
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
  const hz2midi = hz => 69 + 12 * Math.log2(hz / 440);

  /* 원음 → 10ms 줄. detect(frame Float32Array, sr) → [hz, clarity] */
  function track(samples, sr, detect, opt) {
    opt = opt || {};
    const f = Math.max(1, Math.round(sr / 16000)), sr2 = sr / f, n2 = Math.floor(samples.length / f), x = new Float32Array(n2);
    for (let i = 0; i < n2; i++) { let s = 0; for (let k = 0; k < f; k++) s += samples[i * f + k]; x[i] = s / f; }
    const hop = Math.round(sr2 * LIM.hopMs / 1000), W = LIM.win, N = Math.max(0, Math.floor((n2 - W) / hop) + 1);
    const midi = new Float32Array(N).fill(NaN), clar = new Float32Array(N), db = new Float32Array(N), edb = new Float32Array(N), frame = new Float32Array(W);
    /* 짧은 창(20ms) 세기 — 음 사이 끊김 · 첫머리 튐은 긴 창(64ms)으로는 뭉개진다. 창 가운데 시각은 긴 창과 같다 */
    const cs = new Float64Array(n2 + 1); for (let i = 0; i < n2; i++) cs[i + 1] = cs[i] + x[i] * x[i];
    const SW = Math.max(2, Math.round(sr2 * 0.02));
    for (let j = 0; j < N; j++) { const c = j * hop + (W >> 1), a = Math.max(0, c - (SW >> 1)), b = Math.min(n2, a + SW); edb[j] = 10 * Math.log10((cs[b] - cs[a]) / Math.max(1, b - a) + 1e-12); }
    for (let j = 0; j < N; j++) {
      const o = j * hop; let e = 0;
      for (let k = 0; k < W; k++) { const v = x[o + k]; frame[k] = v; e += v * v; }
      db[j] = 10 * Math.log10(e / W + 1e-12);
      if (db[j] < -70) continue;
      const r = detect(frame, sr2), hz = r[0], c = r[1];
      clar[j] = c || 0;
      if (c >= LIM.clarity && hz >= LIM.minHz && hz <= LIM.maxHz) midi[j] = hz2midi(hz);
    }
    /* 시각 = 창 가운데. 첫 줄 가운데 = W/2 샘플 */
    return { hop: LIM.hopMs, t0: (W / 2) / sr2 * 1000, midi, clar, db, edb, sr: sr2, down: x, durMs: n2 / sr2 * 1000 };
  }
  const tAt = (T, j) => T.t0 + j * T.hop;
  const jAt = (T, ms) => Math.round((ms - T.t0) / T.hop);

  /* notes: [{midi, recMs, spanMs(다음 음까지 · 마지막은 길이), marks, dyn, pos, n, label, lyric}] (녹음 안 시각 · 지연 보정 끝)
     occ: [{pos, n, label, recMs, lenMs}] · points: {자리: [{k, text}]} · upto: 이 시각(녹음 ms) 뒤 음은 빼기(멈춘 뒤) */
  function judge(T, notes, occ, points, opt) {
    opt = opt || {};
    const N = T.midi.length, upto = opt.upto != null ? opt.upto : Infinity;
    notes = notes.filter(x => x.recMs + Math.min(x.spanMs, 200) <= upto);
    occ = occ.filter(o => notes.some(x => x.pos === o.pos) || o.recMs + o.lenMs <= upto);
    /* 목소리 프레임 · 바닥 소리 */
    const vdb = [], alldb = [];
    for (let j = 0; j < N; j++) { alldb.push(T.db[j]); if (!isNaN(T.midi[j])) vdb.push(T.db[j]); }
    const floor = alldb.length ? Float64Array.from(alldb).sort()[Math.floor(alldb.length * 0.1)] : -90;
    const voiced = j => j >= 0 && j < N && !isNaN(T.midi[j]) && T.db[j] > floor + 8;
    let vN = 0; for (let j = 0; j < N; j++) if (voiced(j)) vN++;
    const expected = notes.reduce((s, x) => s + Math.min(x.spanMs, 1500), 0);
    const voicedMs = vN * T.hop;
    if (!notes.length || voicedMs < LIM.silentMs || voicedMs < expected * LIM.silentFrac) return { silent: true, voicedMs, notes: [], measures: [] };
    const vMed = median(vdb);

    /* 옥타브 — 남자가 한 옥타브 낮게 부르는 등. 음마다 창 안 목소리 − 목표의 중앙값 */
    const diffs = [];
    notes.forEach(x => { const a = jAt(T, x.recMs - 100), b = jAt(T, x.recMs + Math.min(x.spanMs, 800)); for (let j = Math.max(0, a); j < Math.min(N, b); j++) if (voiced(j)) diffs.push(T.midi[j] - x.midi); });
    const dm = median(diffs), oct = Math.abs(dm) >= 9 ? Math.round(dm / 12) * 12 : 0;
    const dev = (j, m) => (T.midi[j] - oct - m) * 100;   /* cents */
    /* 그 음 ±1반음 안 · 앞뒤 음 높이보다 이 음에 더 가까움(반음 이웃 음과 헷갈리지 않게) */
    let nb = [];
    const E = T.edb || T.db, medE = (a, b) => { const v = []; for (let j = Math.max(0, a); j <= Math.min(N - 1, b); j++) v.push(E[j]); return median(v); };
    const FR = [];   /* 음마다 소리 난 줄(on ~ e) — 이음 곡선에 쓴다 */
    const inR = (j, m) => { if (!voiced(j)) return false; const d = Math.abs(dev(j, m)); return d <= LIM.semitone && nb.every(o => o === m || d <= Math.abs(dev(j, o))); };

    const res = notes.map((x, i) => {
      const prev = notes[i - 1], next = notes[i + 1];
      nb = [prev && prev.midi, next && next.midi].filter(v => v != null);
      let lo = x.recMs - LIM.search, hi = x.recMs + LIM.search;
      if (prev) lo = Math.max(lo, (prev.recMs + x.recMs) / 2);
      if (next) hi = Math.min(hi, (x.recMs + next.recMs) / 2);
      const ja = Math.max(0, jAt(T, lo)), jb = Math.min(N - 1, jAt(T, hi));
      let on = -1, any = false;
      for (let j = ja; j <= jb; j++) {
        if (!inR(j, x.midi)) continue; any = true;
        const fresh = !inR(j - 1, x.midi) || (T.db[j] - Math.min(T.db[j - 1], T.db[j - 2] ?? Infinity, T.db[j - 3] ?? Infinity) >= 6);
        const holds = inR(j + 1, x.midi) || inR(j + 2, x.midi);
        if (fresh && holds) { on = j; break; }
      }
      const r = { pos: x.pos, n: x.n, k: x.k, midi: x.midi, lyric: x.lyric, marks: x.marks || [], dyn: x.dyn || "", recMs: x.recMs, spanMs: x.spanMs, durMs: x.durMs };
      if (x.pickup) r.pickup = true;
      if (on < 0 && !any) { r.missed = true; return r; }
      if (on < 0) { r.legato = true; on = ja; while (on > 0 && inR(on - 1, x.midi) && tAt(T, on - 1) > x.recMs - LIM.search) on--; }   /* 앞 음에서 이어 부름 — 시작은 못 잼 */
      if (!r.legato) r.onsetMs = Math.round(tAt(T, on) - x.recMs);
      /* 소리 난 길이 — 그 음 ±1반음에 머문 동안(2줄 끊김은 이어 봄) */
      const endLim = Math.min(N - 1, jAt(T, x.recMs + x.spanMs + 120));
      let e = on, gap = 0;
      for (let j = on + 1; j <= endLim; j++) { if (inR(j, x.midi)) { e = j; gap = 0; } else if (++gap > 2) break; }
      if (next) { const nj = jAt(T, next.recMs - 60); if (next.midi === x.midi && e > nj) { /* 같은 음이 이어짐 — 다음 음 다시 내기 전까지 */ for (let j = on + 1; j <= e; j++) if (T.db[j] - Math.min(T.db[j - 1], T.db[j - 2] ?? Infinity) >= 6 && tAt(T, j) > x.recMs + 60) { e = j - 1; break; } } }
      const soundMs = (e - on + 1) * T.hop;
      r.ratio = Math.round(soundMs / x.spanMs * 100) / 100;
      /* 다음 음 전 쉼 */
      if (next) { let s = 0; const jn = Math.min(N - 1, jAt(T, next.recMs + 60)); for (let j = e + 1; j <= jn; j++) { if (voiced(j)) break; s++; } r.gapMs = s * T.hop; }
      const L = e - on + 1, ca = on + Math.floor(L * 0.2), cb = on + Math.max(Math.floor(L * 0.2) + 1, Math.ceil(L * 0.8));
      const cs = []; for (let j = ca; j < cb; j++) if (voiced(j)) cs.push(dev(j, x.midi));
      if (!cs.length) for (let j = on; j <= e; j++) if (voiced(j)) cs.push(dev(j, x.midi));
      r.cents = Math.round(median(cs));
      const head = []; for (let j = on; j < on + 3 && j <= e; j++) if (voiced(j)) head.push(dev(j, x.midi));
      r.scoop = head.length ? Math.round(r.cents - median(head)) : 0;   /* + 면 아래에서 끌어올림 */
      const ds = []; for (let j = on; j <= e; j++) ds.push(T.db[j]);
      r.dbRel = Math.round((median(ds) - vMed) * 10) / 10;
      let mx = -Infinity, mj = on; for (let j = on; j <= Math.min(e, on + 10); j++) if (T.db[j] > mx) { mx = T.db[j]; mj = j; }
      let rise = mj; for (let j = on; j <= mj; j++) if (T.db[j] >= mx - 3) { rise = j; break; }
      r.attackMs = (rise - on) * T.hop; r.peakRel = Math.round((mx - vMed) * 10) / 10;
      /* 내 피드백 기준 값 — 짧은 창 세기 · 음 끝 음정 */
      const r1 = v => Math.round(v * 10) / 10;
      const sus = L >= 25 ? medE(on + Math.max(12, Math.floor(L * 0.3)), on + Math.floor(L * 0.85)) : NaN;
      if (isFinite(sus)) { let pk = -Infinity; for (let j = Math.max(0, on - 2); j <= Math.min(N - 1, on + 8); j++) pk = Math.max(pk, E[j]); r.headDb = r1(pk - sus); }
      if (L >= 50) r.fadeDb = r1(medE(on + Math.floor(L * 0.75), e) - medE(on + Math.floor(L * 0.25), on + Math.floor(L * 0.6)));
      if (L >= 30) { const cm = [], ct = []; for (let j = on + Math.floor(L * 0.2); j < on + Math.floor(L * 0.6); j++) if (voiced(j)) cm.push(dev(j, x.midi));
        for (let j = on + Math.floor(L * 0.65); j < on + Math.floor(L * 0.95); j++) if (voiced(j)) ct.push(dev(j, x.midi));
        if (cm.length >= 3 && ct.length >= 3) r.tailCents = Math.round(median(ct) - median(cm)); }
      FR[i] = { on, e, lv: medE(on + Math.floor(L * 0.2), on + Math.max(Math.floor(L * 0.2), Math.floor(L * 0.8))) };
      return r;
    });

    /* 다음 음까지 이음 곡선 — 앞 음 가운데 ~ 다음 음 가운데의 세기를 두 음 중 작은 쪽 세기 기준 dB 로(10ms 마다).
       끊김 판정(얼마나 · 얼마 동안 줄었나)은 기준 단계마다 다르니 vc-habit.js 가 이 곡선으로 한다 */
    res.forEach((r, i) => { const a = FR[i], b = FR[i + 1]; if (!a || !b) return;
      const ja = a.on + Math.floor((a.e - a.on + 1) * 0.5), jb = Math.min(b.on + Math.floor((b.e - b.on + 1) * 0.5), jAt(T, res[i + 1].recMs + 250));
      if (jb <= ja) return; const ref = Math.min(a.lv, b.lv); if (!isFinite(ref)) return;
      const c = []; for (let j = ja; j <= jb; j++) c.push(Math.round(E[j] - ref)); r.joinCurve = c; });

    /* 음 점수 */
    const pS = c => { c = Math.abs(c); return c <= LIM.pitchOk ? 100 : c <= LIM.pitchWarn ? 100 - (c - LIM.pitchOk) * 2 : Math.max(0, 60 - (c - LIM.pitchWarn) * 60 / 65); };
    const tS = o => { o = Math.abs(o); return o <= 40 ? 100 : o <= 100 ? 100 - (o - 40) * 40 / 60 : Math.max(0, 60 - (o - 100) * 60 / 150); };
    const st3 = (v, ok, warn) => Math.abs(v) <= ok ? "ok" : Math.abs(v) <= warn ? "warn" : "bad";
    res.forEach(r => {
      if (r.missed) { r.pScore = 0; r.tScore = 0; r.pSt = "bad"; r.tSt = "bad"; return; }
      r.pScore = Math.round(pS(r.cents)); r.pSt = st3(r.cents, LIM.pitchOk, LIM.pitchWarn);
      if (r.legato) { r.tSt = "none"; } else { r.tScore = Math.round(tS(r.onsetMs)); r.tSt = st3(r.onsetMs, LIM.timeOk, LIM.timeWarn); }
      if (r.marks.includes("stacc")) r.sSt = r.ratio <= LIM.staccOk ? "ok" : r.ratio <= LIM.staccWarn ? "warn" : "bad";
    });
    const top = Math.max(...notes.map(x => x.midi));

    /* 마디 */
    const measures = occ.map(o => {
      const R = res.filter(r => r.pos === o.pos), P = (points && points[o.pos]) || [];
      const m = { pos: o.pos, n: o.n, label: o.label || String(o.n), notes: R.map(r => res.indexOf(r)), points: [], strain: [] };
      if (!R.length) { m.empty = true; return m; }
      const ps = R.map(r => r.pScore), ts = R.filter(r => r.tScore != null).map(r => r.tScore);
      m.pitch = Math.round(mean(ps)); m.timing = ts.length ? Math.round(mean(ts)) : null;
      m.score = Math.round(m.timing == null ? m.pitch : 0.55 * m.pitch + 0.45 * m.timing);
      m.st = m.score >= 85 ? "ok" : m.score >= 70 ? "warn" : "bad";
      if (m.st === "ok" && R.some(r => r.pSt === "bad" || r.tSt === "bad")) m.st = "warn";   /* 크게 틀린 음이 하나라도 있으면 ok 아님 */
      const live = R.filter(r => !r.missed);
      m.dbRel = live.length ? Math.round(median(live.map(r => r.dbRel)) * 10) / 10 : null;
      /* 연습 포인트 — 표시한 것 + 악보의 스타카토 점 */
      const kinds = new Set(P.map(p => p.k)); if (R.some(r => r.marks.includes("stacc"))) kinds.add("stacc");
      kinds.forEach(k => {
        const text = (P.find(p => p.k === k) || {}).text || "";
        if (k === "stacc") {
          let S = R.filter(r => r.marks.includes("stacc")); if (!S.length) S = R.filter(r => r.spanMs <= 700);
          S = S.filter(r => !r.missed); if (!S.length) { m.points.push({ k, ok: null, val: "잴 음 없음" }); return; }
          const avg = mean(S.map(r => r.ratio)), bad = S.filter(r => r.ratio > LIM.staccWarn).length;
          m.points.push({ k, ok: avg <= LIM.staccOk && !bad, val: `음 길이 ${Math.round(avg * 100)}%`, goal: `${Math.round(LIM.staccOk * 100)}% 아래`, detail: S.map(r => Math.round(r.ratio * 100) + "%").join(" · ") });
        } else if (k === "dyn") {
          const D = live.filter(r => r.dyn && r.dyn !== "cresc" && r.dyn !== "dim"), want = { pp: -6, p: -3, mp: -1, mf: 1, f: 3, ff: 6 };
          const cr = R.find(r => r.dyn === "cresc" || r.dyn === "dim");
          if (cr && live.length >= 2) { const d = live[live.length - 1].dbRel - live[0].dbRel, up = cr.dyn === "cresc";
            m.points.push({ k, ok: up ? d >= LIM.dynStep : d <= -LIM.dynStep, val: `처음→끝 ${d > 0 ? "+" : ""}${d.toFixed(1)}dB`, goal: up ? `+${LIM.dynStep}dB 넘게 (점점 세게)` : `−${LIM.dynStep}dB 넘게 (점점 여리게)` }); }
          else if (D.length) { const d = D[0].dyn, v = median(D.map(r => r.dbRel)), w = want[d];
            m.points.push({ k, ok: w < 0 ? v <= w + 1 : v >= w - 1, val: `내 평소보다 ${v > 0 ? "+" : ""}${v.toFixed(1)}dB`, goal: `${d} — ${w > 0 ? "+" : ""}${w}dB쯤` }); }
          else m.points.push({ k, ok: null, val: `내 평소보다 ${m.dbRel > 0 ? "+" : ""}${m.dbRel}dB`, goal: text || "악보에 셈여림이 없어 크기만 보여요" });
        } else if (k === "breath") {
          const first = R[0], i0 = res.indexOf(first), pr = res[i0 - 1];
          const g = pr && pr.gapMs != null ? pr.gapMs : null;
          m.points.push({ k, ok: g == null ? null : g >= LIM.breathGap, val: g == null ? "앞 음 없음" : `앞에서 쉰 ${g}ms`, goal: `${LIM.breathGap}ms 넘게` });
        } else if (k === "high") {
          const h = live.slice().sort((a, b) => b.midi - a.midi)[0];
          if (!h) { m.points.push({ k, ok: false, val: "고음을 못 냄" }); return; }
          m.points.push({ k, ok: Math.abs(h.cents) <= LIM.highCents && h.scoop <= LIM.highScoop, val: `${h.lyric ? "‘" + h.lyric + "’ " : ""}${h.cents > 0 ? "+" : ""}${h.cents}¢ · 끌어올림 ${Math.max(0, h.scoop)}¢`, goal: `±${LIM.highCents}¢ 안 · 끌어올림 ${LIM.highScoop}¢ 아래` });
        } else m.points.push({ k, ok: null, val: text || "직접 확인", goal: "앱이 못 재요 — 들어 보고 판단" });
      });
      /* 힘 들어감 단서 — 추정 */
      const sharp = live.filter(r => r.midi >= top - 2 && r.cents > LIM.sharpHigh);
      if (sharp.length) m.strain.push(`고음 ${sharp.length}개가 +${Math.max(...sharp.map(r => r.cents))}¢ 높게 뜸`);
      const spike = live.filter(r => r.peakRel > LIM.spikeDb);
      if (spike.length) m.strain.push(`소리 크기 급히 ↑ (평소보다 +${Math.max(...spike.map(r => r.peakRel)).toFixed(0)}dB)`);
      const hard = live.filter(r => !r.legato && r.attackMs < LIM.hardMs && r.peakRel > 6);
      if (hard.length >= 2) m.strain.push(`급한 소리 시작 ${hard.length}번`);
      return m;
    });
    const judged = measures.filter(m => !m.empty), live = res.filter(r => !r.missed);
    const pAll = res.map(r => r.pScore), tAll = res.filter(r => r.tScore != null).map(r => r.tScore);
    const out = { silent: false, voicedMs, octave: oct, notes: res, measures, hop: T.hop,
      pitch: Math.round(mean(pAll)), timing: tAll.length ? Math.round(mean(tAll)) : null };
    const w = judged.reduce((s, m) => s + m.notes.length, 0);
    out.total = w ? Math.round(judged.reduce((s, m) => s + m.score * m.notes.length, 0) / w) : 0;
    const pts = measures.flatMap(m => m.points).filter(p => p.ok != null);
    out.pointsOk = pts.filter(p => p.ok).length; out.pointsN = pts.length;
    out.missed = res.length - live.length;
    return out;
  }

  /* 시간표 → 녹음 안 음 목록. 고른 자리 from~to 의 음 + 그 소절로 들어가는 못갖춘 음(첫 마디 판정에 넣음).
     recAt = 곡 시각 atMs 가 녹음 안에서 「들린」 시각(지연 보정 포함). 앞 여유 동안 부른 음은 여기 없으니 판정 · 점수에 안 들어간다 */
  function place(tl, from, to, recAt, atMs) {
    const S = G.VCSONG, occ = S.occRange(tl, from, to); if (!occ.length) return { notes: [], occ: [] };
    if (atMs == null) atMs = occ[0].startMs;
    const pk = S.pickupNotes(tl, from).map(x => Object.assign({}, x, { pos0: x.pos, pos: from, pickup: true }));
    const sung = pk.concat(S.sungNotes(tl, from, to)), at = ms => recAt + ms - atMs;
    const notes = sung.map((x, i) => { const nx = sung[i + 1], gapTo = nx ? nx.startMs - x.startMs : x.durMs;
      return Object.assign({}, x, { recMs: at(x.startMs), spanMs: Math.max(40, Math.min(gapTo, gapTo > x.durMs * 1.5 ? x.durMs : gapTo)) }); });
    return { notes, occ: occ.filter(o => o.sing).map(o => ({ pos: o.pos, n: o.n, label: o.label, recMs: at(o.startMs), lenMs: o.lenMs })) };
  }

  /* 기록용 작은 음 높이 줄 — 50ms 마다 (cent/10 정수, 무음 = null). 기기 저장소에만 (비교 그림) */
  function compact(T) { const k = Math.round(50 / T.hop), out = []; for (let j = 0; j < T.midi.length; j += k) { const v = T.midi[j]; out.push(isNaN(v) ? null : Math.round(v * 10)); } return { step: 50, t0: T.t0, v: out }; }

  const api = { LIM, track, judge, place, compact, median, hz2midi };
  G.VCA = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
