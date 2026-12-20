/* 보컬 코치 — 곡 모양(악보 JSON) 다루기. 화면 · 저장 · 소리 없이 숫자만 다룬다 → 브라우저(vocal.html 이 끼움)와 node 시험(tests/vc)이 같이 쓴다.
   곡 문서 vc.song/<id> 의 악보 칸:
     bpm(♩ 빠르기) · ts [박 수, 음표](기본 [4,4]) · key(조표 — ♯ 개수, ♭ 은 음수) · offsetMs(MR 에서 1마디 첫 박 자리)
     map? {mr, original}: 각각 펼친 자리 시작과 마지막 끝의 파일 시각(ms). notes2? 가 있으면 두 번째엔 그 리듬과 음을 쓴다.
     measures: [{ n 마디 번호, ts?/key?/bpm? 여기서 바뀜(뒤로 이어짐), len? 이 마디만 박 수(못갖춘마디), sing? false = 부르지 않는 마디(전주 · 간주),
                  repeatStart? 도돌이 시작, repeatEnd? 도돌이 끝(되풀이 횟수 — 기본 2), volta? [1] · [2] 몇 번째에만 부르는 괄호,
                  chords? 코드 글(보관만), box? [쪽, x0, y0, x1, y1] 사진에서 이 마디 자리(0~1),
                  notes: [{ midi 실제 나는 음(8va 반영), beat 마디 안 시작 박(4분음표 = 1), dur 길이 박, lyric 글 또는 [1절, 2절 …],
                            tie? 다음 음과 붙임줄, marks? ["stacc","accent","breath","fermata"], dyn? "pp"…"ff" · "cresc" · "dim", conf? 0~1 }] }]
   부르는 순서(unfold): 도돌이 · 괄호를 펼친 마디 차례 = 「자리」(1부터). 소절 · 연습 포인트 · 판정은 자리로 센다(도돌이가 없으면 자리 = 마디 번호). */
(function (G) {
  "use strict";
  const NAMES = ["도", "도♯", "레", "레♯", "미", "파", "파♯", "솔", "솔♯", "라", "라♯", "시"];
  const LETTERS = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const MARKS = ["stacc", "accent", "breath", "fermata"];
  const DYNS = ["pp", "p", "mp", "mf", "f", "ff", "cresc", "dim"];
  const POINT_KINDS = { stacc: "스타카토", dyn: "강약", breath: "숨", high: "고음", free: "직접" };

  const NAMES_F = ["도", "레♭", "레", "미♭", "미", "파", "솔♭", "솔", "라♭", "라", "시♭", "시"];
  const LETTERS_F = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  /* 음 이름 — key(조표)가 ♭ 이면 ♭ 으로(라♯ 대신 시♭), ♭6 이상이면 B 를 C♭ 으로 적는다(악보에 적힌 그대로 — 옥타브는 C♭5 = 시4 와 같은 소리) */
  const midiName = (m, key) => { if (m == null || !isFinite(m)) return "—"; const r = Math.round(m), pc = ((r % 12) + 12) % 12, o = Math.floor(r / 12) - 1;
    if (key <= -6 && pc === 11) return "도♭(C♭" + (o + 1) + ")";
    return key < 0 ? NAMES_F[pc] + "(" + LETTERS_F[pc] + o + ")" : NAMES[pc] + "(" + LETTERS[pc] + o + ")"; };
  const num = (v, d) => (typeof v === "number" && isFinite(v) ? v : d);
  const beatsOf = ts => (ts && ts[0] > 0 && ts[1] > 0 ? ts[0] * 4 / ts[1] : 4);

  /* 마디마다 지금 박자 · 조 · 빠르기 — 악보 차례로 앞 마디 값을 이어 받는다 */
  function effective(song) {
    let ts = Array.isArray(song.ts) ? song.ts : [4, 4], key = num(song.key, 0), bpm = num(song.bpm, 80);
    return (song.measures || []).map(m => {
      if (Array.isArray(m.ts) && m.ts[0] > 0 && m.ts[1] > 0) ts = m.ts;
      if (typeof m.key === "number") key = m.key;
      if (num(m.bpm, 0) > 0) bpm = m.bpm;
      return { ts, key, bpm, beats: num(m.len, 0) > 0 ? m.len : beatsOf(ts) };
    });
  }

  /* 부르는 순서 — [{i 악보 차례, n 마디 번호, pass 몇 번째(가사 줄), pos 자리}] · 도돌이 · 1·2번 괄호를 펼친다 */
  function unfold(song) {
    const M = song.measures || [], out = [], done = new Set();
    let i = 0, start = 0, pass = 1, guard = 0;
    while (i < M.length && guard++ < 5000) {
      const m = M[i];
      if (m.repeatStart && start !== i) { start = i; pass = 1; }   /* 새 도돌이 구간에 처음 들어옴 (되돌아온 때는 start === i) */
      const vol = Array.isArray(m.volta) && m.volta.length ? m.volta : null, play = !vol || vol.includes(pass);
      if (play) out.push({ i, n: m.n, pass, pos: out.length + 1 });
      const times = m.repeatEnd ? Math.max(2, num(m.repeatEnd === true ? 2 : m.repeatEnd, 2)) : 0;
      if (times && play && !done.has(i)) {
        if (pass < times) { pass++; i = start; continue; }
        done.add(i);
        if (!vol) { pass = 1; start = i + 1; }   /* 괄호 없는 도돌이는 끝 — 다음부터 1절 줄 */
      }
      i++;
    }
    return out;
  }

  const lyricOf = (note, pass) => { const l = note.lyric; if (Array.isArray(l)) return String(l[Math.min(pass, l.length) - 1] || l[0] || ""); return l == null ? "" : String(l); };

  /* 파일마다 펼친 순서의 경계가 전부 있어야 쓴다. 일부만 있으면 뒷마디가 잘못 짝지어진다. */
  function boundaries(values, count, allowSkip = false) {
    return Array.isArray(values) && values.length === count + 1 && count > 0 &&
      values[count] > values[0] && values.every((v, i) => Number.isFinite(v) &&
        (i === 0 || values[i - 1] < v || (allowSkip && values[i - 1] === v))) ? values : null;
  }
  /* 같은 마디 안의 비율로 양쪽 시각을 바꾼다. 전주 앞과 마지막 뒤의 여백은 그대로 둔다. */
  function convertMs(ms, src, dst) {
    /* 원곡에 없는 전주·간주는 경계를 같은 값으로 둔다. 원곡에서 돌아올 때 그 뒤 첫 마디를 고른다. */
    const j = src.findIndex(t => t > ms);
    if (j <= 0) { const k = j === 0 ? 0 : src.length - 1; return dst[k] + (ms - src[k]); }
    const i = j - 1;
    return dst[i] + (ms - src[i]) * (dst[j] - dst[i]) / (src[j] - src[i]);
  }
  /* 녹음과 채점은 MR 첫 박을 0으로 센다. 원곡은 재생 속도와 음높이를 그대로 두고 시계만 변환한다.
     수동으로 옮긴 첫 박과 소절 밀기는 파일 전체 시각 위에 한 번 더한다. */
  function sourceClock(song, tl, kind, pos) {
    const mr = kind === "mr", audio = (mr ? song.mr : song.original) || {};
    const phrase = (song.phrases || []).find(p => pos >= p.from && pos <= p.to);
    const marks = mr ? tl.mr : tl.original, first = marks ? marks[0] : 0;
    const shift = num(audio.offsetMs, mr && !marks ? num(song.offsetMs, 0) : first) + num(phrase && audio.nudge && audio.nudge[phrase.id], 0);
    if (mr || !marks) return { fileMs: ms => ms + shift, songMs: ms => ms - shift };
    const d = shift - first;
    return { fileMs: ms => convertMs(ms, tl.edges, marks) + d, songMs: ms => convertMs(ms - d, marks, tl.edges) };
  }

  /* 시간표 — 자리마다 시작 ms(1마디 첫 박 = 0) · 길이, 음마다 시작 · 길이 ms. 붙임줄은 한 음으로 합친다 */
  function timeline(song) {
    const E = effective(song), U = unfold(song), occ = [], notes = [];
    const mr = boundaries(song.map && song.map.mr, U.length), original = boundaries(song.map && song.map.original, U.length, true);
    let t = 0;
    U.forEach((u, j) => {
      const m = song.measures[u.i], e = E[u.i], lenMs = mr ? mr[j + 1] - mr[j] : e.beats * (60000 / e.bpm);
      const q = lenMs / e.beats;
      const seen = occ.filter(x => x.i === u.i).length;
      const o = { pos: u.pos, n: m.n, i: u.i, pass: u.pass, label: String(m.n) + "′".repeat(seen),
        startMs: t, lenMs, phraseStart: !!m.phraseStart, beats: e.beats, bpm: mr ? 60000 / q : e.bpm, ts: e.ts, key: e.key, sing: m.sing !== false, notes: [] };
      (u.pass === 2 && Array.isArray(m.notes2) ? m.notes2 : m.notes || []).slice().sort((a, b) => num(a.beat, 0) - num(b.beat, 0)).forEach((nt, k) => {
        if (nt == null || typeof nt.midi !== "number" || !isFinite(nt.midi)) return;   /* 쉼표 */
        const x = { pos: u.pos, n: m.n, k, midi: nt.midi, startMs: t + num(nt.beat, 0) * q, durMs: Math.max(1, num(nt.dur, 1) * q), beat: num(nt.beat, 0), dur: num(nt.dur, 1),
          lyric: lyricOf(nt, u.pass), marks: Array.isArray(nt.marks) ? nt.marks.slice() : [], dyn: nt.dyn || "", tie: !!nt.tie, sing: m.sing !== false };
        o.notes.push(x); notes.push(x);
      });
      occ.push(o); t += lenMs;
    });
    for (let j = 0; j < notes.length; j++) {   /* 붙임줄 — 다음 같은 음을 앞 음 길이에 더하고 판정에서 뺀다 */
      const a = notes[j]; if (!a.tie || a.tiedTo) continue;
      let b = notes[j + 1];
      while (a.tie && b && b.midi === a.midi && !b.tiedInto) { a.durMs = b.startMs + b.durMs - a.startMs; b.tiedInto = true; if (!b.tie) break; a.tie = b.tie; b = notes[notes.indexOf(b) + 1]; }
    }
    return { occ, notes, totalMs: t, mr, original, edges: occ.map(o => o.startMs).concat(t) };
  }
  /* 부를 음 — 부르지 않는 마디 · 붙임줄 뒤쪽 빼고. from~to 자리 안에서 */
  function sungNotes(tl, from, to) {
    return tl.notes.filter(x => x.sing && !x.tiedInto && x.pos >= from && x.pos <= to);
  }
  /* 메트로놈 박 — 곡 시각 [fromMs, toMs) 안의 박 {ms, down 첫 박, pos}. 박 단위는 화면의 ♩(x/8 중 3의 배수 박자는 점4분, 그 밖의 x/8 은 8분).
     부분 마디(len)는 악보에 쓰인 박 자리를 이어 받는다: 같은 번호로 나뉜 뒤쪽은 앞쪽 길이만큼 밀리고,
     홀로 짧은 마디(맨 앞 · 「소절 시작」 · 번호 없는 못갖춘마디)는 마디 끝 박들로 센다. 그래서 나눈 마디 뒤쪽에선 첫 박을 다시 강조하지 않는다. */
  function beatGrid(song, tl, fromMs, toMs) {
    const M = song.measures || [], E = effective(song), off = [];
    const offsetOf = i => {
      if (off[i] != null) return off[i];
      const e = E[i], full = beatsOf(e.ts), m = M[i];
      let v = 0;
      if (e.beats < full - 1e-6) {
        if (i > 0 && M[i - 1].n === m.n) v = offsetOf(i - 1) + E[i - 1].beats;
        else if (i + 1 < M.length && M[i + 1].n === m.n) v = 0;
        else if (i === 0 || m.phraseStart || !isFinite(Number(m.n))) v = full - e.beats;
      }
      return (off[i] = Math.max(0, v));
    };
    const out = [];
    for (const o of tl.occ) {
      if (o.startMs + o.lenMs <= fromMs || o.startMs >= toMs || !(o.beats > 0)) continue;
      const ts = o.ts || [4, 4], unit = ts[1] === 8 ? (ts[0] % 3 === 0 ? 1.5 : 0.5) : 1;
      const w0 = offsetOf(o.i), q = o.lenMs / o.beats;
      for (let w = Math.ceil(w0 / unit - 1e-6) * unit; w < w0 + o.beats - 1e-6; w += unit) {
        const ms = o.startMs + (w - w0) * q;
        if (ms >= fromMs - 0.5 && ms < toMs) out.push({ ms, down: Math.abs(w) < 1e-6, pos: o.pos });
      }
    }
    return out;
  }
  function occRange(tl, from, to) { return tl.occ.filter(o => o.pos >= from && o.pos <= to); }
  const occAt = (tl, pos) => tl.occ.find(o => o.pos === pos);

  /* 못갖춘 음 — from 자리 바로 앞 마디 끝에서 그 소절로 들어가는 음(가사 「My」 처럼 앞 마디 끝 박에서 시작).
     앞 마디 마지막 음부터 거꾸로, 사이가 반 박 안으로 붙은 음만 · 2박 안 · 그 마디 첫 박까지 이어지면(그냥 이어 부르는 선율) 못갖춘 음이 아니다 */
  function pickupNotes(tl, from) {
    const o = occAt(tl, from), pv = occAt(tl, from - 1); if (!o || !pv || o.phraseStart) return [];
    const P = tl.notes.filter(x => x.pos === from - 1 && x.sing && !x.tiedInto); if (!P.length) return [];
    const q = 60000 / pv.bpm, firstIn = tl.notes.find(x => x.pos === from && x.sing && !x.tiedInto);
    let anchor = firstIn ? Math.min(firstIn.startMs, o.startMs + o.lenMs) : o.startMs;
    if (firstIn && firstIn.startMs - o.startMs >= q / 2) return [];   /* 소절 첫 박이 쉼으로 시작하면 앞 음은 앞 소절 끝 */
    const out = [];
    for (let j = P.length - 1; j >= 0; j--) {
      const x = P[j]; if (anchor - (x.startMs + x.durMs) >= q / 2) break;
      out.unshift(x); anchor = x.startMs;
    }
    if (!out.length || out[0].startMs - pv.startMs < q / 2 || o.startMs - out[0].startMs > 2 * q + 1) return [];
    return out;
  }

  /* 소절 · 마디 연습의 녹음 범위 — 앞 여유(반주를 먼저 듣고 들어가게) · 고른 구간 · 뒤 여유(긴 음 끝 · 숨).
     bars "all" = 전주부터 후주까지 · "auto"(기본) = 앞 마디를 1마디 이상, 4초 이상이 될 때까지 · 0 · 1 · 2. 못갖춘 음이 있으면 그 음 시작부터 앞으로 센다.
     → {startMs 녹음 · 반주 시작(곡 시각), anchorMs 첫 음(못갖춘 음 포함) 시각, fromMs 고른 구간 첫 박, endMs 녹음 끝, pickup, preBars} */
  function span(tl, from, to, bars) {
    const o = occAt(tl, from), last = occAt(tl, to) || o; if (!o) return null;
    const pk = pickupNotes(tl, from), anchor = pk.length ? pk[0].startMs : o.startMs, aPos = pk.length ? from - 1 : from;
    let k = bars === "all" ? aPos - 1 : bars === 0 || bars === 1 || bars === 2 ? bars : -1;
    if (k < 0) { k = 1; while (aPos - k >= 1 && anchor - occAt(tl, aPos - k).startMs < 4000) k++; }
    let startMs = k === 0 ? Math.min(anchor, o.startMs) : aPos - k >= 1 ? occAt(tl, aPos - k).startMs : 0;
    if (pk.length && k > 0 && aPos - k < 1) startMs = 0;
    const sung = sungNotes(tl, from, to), endNote = sung.length ? Math.max(...sung.map(x => x.startMs + x.durMs)) : last.startMs + last.lenMs;
    const endMs = Math.max(bars === "all" ? tl.totalMs : 0, endNote + last.lenMs / 2);
    return { startMs, anchorMs: anchor, fromMs: o.startMs, endMs, pickup: pk, preBars: k, songEnd: tl.totalMs };
  }

  /* Claude 가 사진에서 읽은 초안 → 곡 악보 칸. 틀린 값은 고치거나 빼고, 무엇을 뺐는지 errors 에 적는다(화면에 보임) */
  function parseDraft(raw) {
    const errors = [], out = { bpm: 80, ts: [4, 4], key: 0, measures: [], unsure: [], title: "" };
    if (!raw || typeof raw !== "object") return { song: null, errors: ["답이 비었어요"] };
    out.title = typeof raw.title === "string" ? raw.title.slice(0, 80) : "";
    if (num(raw.bpm, 0) >= 20 && raw.bpm <= 300) out.bpm = Math.round(raw.bpm); else if (raw.bpm != null) errors.push("빠르기를 못 읽어 80으로 뒀어요");
    if (Array.isArray(raw.ts) && raw.ts[0] > 0 && raw.ts[0] <= 16 && [1, 2, 4, 8, 16].includes(raw.ts[1])) out.ts = [raw.ts[0] | 0, raw.ts[1] | 0];
    if (typeof raw.key === "number" && raw.key >= -7 && raw.key <= 7) out.key = raw.key | 0;
    const ms = Array.isArray(raw.measures) ? raw.measures : [];
    if (!ms.length) errors.push("마디를 하나도 못 읽었어요");
    let lastN = 0;
    ms.forEach((m, idx) => {
      if (!m || typeof m !== "object") { errors.push(`${idx + 1}번째 마디 모양이 이상해 뺐어요`); return; }
      const n = num(m.n, lastN + 1) | 0; lastN = n;
      const x = { n, notes: [] };
      if (Array.isArray(m.ts) && m.ts[0] > 0 && [1, 2, 4, 8, 16].includes(m.ts[1])) x.ts = [m.ts[0] | 0, m.ts[1] | 0];
      if (typeof m.key === "number" && m.key >= -7 && m.key <= 7) x.key = m.key | 0;
      if (num(m.bpm, 0) >= 20 && m.bpm <= 300) x.bpm = Math.round(m.bpm);
      if (num(m.len, 0) > 0 && m.len <= 16) x.len = m.len;
      if (m.sing === false) x.sing = false;
      if (m.repeatStart) x.repeatStart = true;
      if (m.repeatEnd) x.repeatEnd = num(m.repeatEnd, 2) >= 2 ? Math.min(4, num(m.repeatEnd, 2) | 0) : 2;
      if (Array.isArray(m.volta)) { const v = m.volta.filter(k => k >= 1 && k <= 4).map(k => k | 0); if (v.length) x.volta = v; }
      if (typeof m.chords === "string" && m.chords) x.chords = m.chords.slice(0, 60);
      if (Array.isArray(m.box) && m.box.length === 5 && m.box.every(v => typeof v === "number")) x.box = m.box.map((v, k) => k === 0 ? Math.max(0, v | 0) : Math.min(1, Math.max(0, v)));
      out.measures.push(x);
    });
    const E = effective(out);
    ms.forEach((m, idx) => {
      const x = out.measures[idx]; if (!x) return;
      const beats = E[idx].beats;
      (Array.isArray(m.notes) ? m.notes : []).forEach((nt, k) => {
        if (!nt || typeof nt !== "object") return;
        if (nt.midi == null || nt.rest) return;   /* 쉼표는 적지 않는다 */
        const midi = Math.round(+nt.midi), beat = +nt.beat, dur = +nt.dur;
        if (!(midi >= 33 && midi <= 96)) { errors.push(`${x.n}마디 ${k + 1}번째 음 높이(${nt.midi})가 노래 범위 밖이라 뺐어요`); return; }
        if (!(beat >= 0) || beat >= beats + 1e-6) { errors.push(`${x.n}마디 ${k + 1}번째 음 시작 박(${nt.beat})이 마디 밖이라 뺐어요`); return; }
        if (!(dur > 0) || dur > 16) { errors.push(`${x.n}마디 ${k + 1}번째 음 길이(${nt.dur})를 못 읽어 뺐어요`); return; }
        const y = { midi, beat: Math.round(beat * 1000) / 1000, dur: Math.round(dur * 1000) / 1000 };
        if (Array.isArray(nt.lyric)) y.lyric = nt.lyric.map(s => String(s == null ? "" : s).slice(0, 12));
        else if (nt.lyric != null && nt.lyric !== "") y.lyric = String(nt.lyric).slice(0, 12);
        if (nt.tie) y.tie = true;
        const mk = (Array.isArray(nt.marks) ? nt.marks : []).filter(v => MARKS.includes(v)); if (mk.length) y.marks = mk;
        if (DYNS.includes(nt.dyn)) y.dyn = nt.dyn;
        if (typeof nt.conf === "number") y.conf = Math.max(0, Math.min(1, nt.conf));
        x.notes.push(y);
      });
      x.notes.sort((a, b) => a.beat - b.beat);
    });
    /* 자신 없는 음 — 답이 준 목록 + conf 0.7 아래 */
    const seen = {};
    const addU = (n, i, why) => { const mm = out.measures.find(q => q.n === n); if (!mm || !mm.notes[i]) return; const k = n + ":" + i; if (seen[k]) return; seen[k] = 1; out.unsure.push({ n, i, why: String(why || "").slice(0, 80) }); };
    (Array.isArray(raw.unsure) ? raw.unsure : []).forEach(u => { if (u && typeof u.n === "number" && typeof u.i === "number") addU(u.n | 0, u.i | 0, u.why); });
    out.measures.forEach(m => m.notes.forEach((nt, i) => { if (typeof nt.conf === "number" && nt.conf < 0.7) addU(m.n, i, "자신 낮음"); }));
    out.unsure.sort((a, b) => a.n - b.n || a.i - b.i);   /* 악보 차례로 묻기 */
    const kf = keyCheck(out); if (kf.length) { out.keyFix = kf; errors.push("조표와 안 맞는 음이 많아요 — " + kf.map(f => `${LETTERS[f.from]} ${f.n}개`).join(" · ") + " (조표를 빠뜨렸을 수 있어요)"); }
    if (out.unsure.length > 40) { errors.push(`확인할 음이 ${out.unsure.length}개라 앞 40개만 물어요`); out.unsure = out.unsure.slice(0, 40); }
    return { song: out.measures.length ? out : null, errors };
  }

  /* 조표 빠뜨림 찾기 — 조표가 ♭(♯)을 붙이는 글자인데 붙지 않은 음이 3개 넘고, 붙은 음보다 2배 넘게 많으면 「조표대로 고치기」를 묻는다.
     (2026-12-19 실제 악보 G♭장조 1쪽: 맥 초안이 C♭ 을 C 로 9번 적음 — 다른 음은 맞음.) 마디에서 조가 바뀌는 곡은 보지 않는다. */
  const FLAT_ORDER = [11, 4, 9, 2, 7, 0, 5], SHARP_ORDER = [5, 0, 7, 2, 9, 4, 11];
  function keyCheck(song) {
    const k = song.key | 0; if (!k || song.measures.some(m => typeof m.key === "number" && m.key !== k)) return [];
    const cnt = new Array(12).fill(0); song.measures.forEach(m => m.notes.forEach(nt => { cnt[((nt.midi % 12) + 12) % 12]++; }));
    return (k < 0 ? FLAT_ORDER.slice(0, -k) : SHARP_ORDER.slice(0, k)).map(pc => ({ from: pc, to: (pc + (k < 0 ? 11 : 1)) % 12, n: cnt[pc], ok: cnt[(pc + (k < 0 ? 11 : 1)) % 12] }))
      .filter(f => f.n >= 3 && f.n > 2 * f.ok).map(f => ({ from: f.from, to: f.to, n: f.n }));
  }
  function applyKeyFix(song, fix) {
    let n = 0; (fix || []).forEach(f => { const d = ((f.to - f.from + 18) % 12) - 6; song.measures.forEach(m => m.notes.forEach(nt => { if (((nt.midi % 12) + 12) % 12 === f.from) { nt.midi += d; n++; } })); });
    return n;
  }

  /* 가사 글을 음에 차례로 붙인다 — 한글은 글자 하나가 한 음, 영어 등은 빈칸 · 붙임표(-)로 나눈 조각이 한 음.
     부르는 마디의 음만, line 번째 가사 줄에, fromN 마디부터(2절은 도돌이 안 마디부터 붙이도록) */
  function syllables(text) {
    const out = [];
    String(text || "").split(/\s+/).filter(Boolean).forEach(w => {
      if (/[\uAC00-\uD7A3]/.test(w)) Array.from(w).forEach(c => { if (/[\uAC00-\uD7A3]/.test(c) || !out.length) out.push(c); else out[out.length - 1] += c; });
      else w.split(/(?<=-)/).filter(Boolean).forEach(x => out.push(x));
    });
    return out;
  }
  function attachLyrics(song, text, line, fromN) {
    const syl = syllables(text);
    let k = 0, on = !fromN; line = Math.max(1, line | 0 || 1);
    (song.measures || []).forEach(m => { if (!on && m.n >= fromN) on = true; if (!on || m.sing === false) return; (m.notes || []).forEach((nt, i, arr) => {
      if (i > 0 && arr[i - 1].tie && arr[i - 1].midi === nt.midi) return;
      if (k >= syl.length) return;
      const v = syl[k++];
      if (line === 1 && !Array.isArray(nt.lyric)) nt.lyric = v;
      else { const L = Array.isArray(nt.lyric) ? nt.lyric.slice() : [nt.lyric || ""]; while (L.length < line) L.push(""); L[line - 1] = v; nt.lyric = L; }
    }); });
    return { used: k, total: syl.length };
  }

  const api = { midiName, keyCheck, applyKeyFix, unfold, timeline, sourceClock, effective, sungNotes, beatGrid, occRange, occAt, pickupNotes, span, parseDraft, attachLyrics, syllables, beatsOf, MARKS, DYNS, POINT_KINDS };
  G.VCSONG = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
