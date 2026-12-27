/* ── 보컬 코치: 내 음정 그래프 · 녹음 즐겨찾기 ──
   판정 화면(#song/<곡>/take/<녹음>)과 기록 화면(#log/<곡>/t/<녹음>)이 같은 그래프 칸(#pg)을 쓴다.
   · 막대 = 기준 음(악보, 원곡 기준이면 원곡 가수가 실제로 낸 높이 · 시작) — 색은 지금 고른 채점 단계의 음정 판정.
   · 선 = 이 기기에 남은 내 목소리: 녹음할 때 남긴 상세 음높이(trk:) → 없으면 이 기기 원음(rec:)을 다시 재서(화면용 · 저장 안 함) →
     둘 다 없으면 판정에 남은 「음마다 잰 높이」만 점으로. 없는 구간을 이어 그리지 않는다(가짜 선 금지).
   · 틀린 음 = ↑↓ 높낮이(내가 낸 높이에 같은 색 줄) · 늦/빠 박자(기준 시작 → 내 시작 꺾쇠). 빨강 = 다시, 주황 = 괜찮음.
     누르면 아래에 방향 · 수치 · 고칠 말과 그 음 앞뒤만 다시 듣기(내 녹음 · 기준 음 · 원곡).
   · 앞뒤 구간(‹ › · 마디 띠 · 좌우 밀기)으로 녹음 전체를 넘긴다. 듣는 중이면 그래프의 지금 줄이 따라가고, 창 밖으로 나가면 다음 구간으로 넘어간다.
     그래프 빈 곳을 누르면 그 자리로 재생 위치가 옮겨진다(판정 화면은 아래 바꿔 듣기 줄, 기록 화면은 그래프 아래 줄).
   즐겨찾기(★)는 계정 설정 vc.pref/main 의 takeStars(녹음 id 목록) — 녹음 문서(점수 · 원본)는 건드리지 않는다. */

/* ── 즐겨찾기 ── */
const takeStars = () => new Set((typeof PREF !== "undefined" && PREF && PREF.takeStars) || []);
ACT["take-star"] = b => {
  if (!LIVE.pref || !LIVE.take) { toast("기록을 아직 못 읽었어요 — 잠깐 뒤 다시 눌러 주세요"); return; }
  const S = takeStars(), id = b.dataset.tid, on = !S.has(id);
  if (on) S.add(id); else S.delete(id);
  savePref({ takeStars: [...S].filter(x => TAKES[x] && !TAKES[x].gone) });
  cmpOff(); render();
  toast(on ? "★ 즐겨찾기에 넣었어요" : "즐겨찾기에서 뺐어요");
};

/* ── 그래프에 쓸 음 · 틀린 음 ── */
const PG = { tid: "", key: "", i: 0, sel: -1 };
let PGD = null;
/* 선 — 녹음 · 시작점 · 옥타브가 같으면 다시 재지 않는다. LINEV = 다 받은 값(다시 그릴 때 깜빡임 없이) · LINEP = 받는 중 */
const LINEV = new Map(), LINEP = new Map();
const pgLineKey = t => [t.id, t.rec && t.rec.at, (t.res && t.res.octave) || 0, have("trk:" + t.id) ? 1 : 0, have("rec:" + t.id) ? 1 : 0].join("|");   /* 이 기기 파일 목록이 늦게 읽혀도 다시 찾게 */
const songAt = (t, ms) => ms - t.rec.at + t.rec.fromMs;   /* 녹음 파일 시각 → 반주(곡) 시각 */
function pgNotes(s, t){
  const tl = tlOf(s);
  return (t.res.notes || []).map((n, i) => {
    if (!t.rec || !Number.isFinite(n.recMs) || (t.original && n.target == null)) return null;
    const occPos = n.pickup ? n.pos - 1 : n.pos, x = tl.occ[occPos - 1]?.notes.find(y => y.k === n.k);
    const start = songAt(t, n.recMs) + (n.offset || 0), dur = n.spanMs || x?.durMs || 300;
    const raw = n.actual ?? n.cents, on = n.attack ?? n.onsetMs;
    return { i, n, start, dur, midi: n.midi + (n.target || 0) / 100, st: n.pSt, lyric: n.lyric,
      mine: !n.missed && Number.isFinite(raw) ? n.midi + raw / 100 : null,
      onset: !n.missed && Number.isFinite(on) ? songAt(t, n.recMs) + on : null,
      p: !n.missed && Number.isFinite(n.cents) && (n.pSt === "bad" || n.pSt === "warn"),
      q: !n.missed && Number.isFinite(n.onsetMs) && (n.tSt === "bad" || n.tSt === "warn") };
  }).filter(Boolean);
}
function pgData(s, t){
  const tl = tlOf(s), R = t.res || {}, silent = !!R.silent;
  const occ = pos => tl.occ.find(x => x.pos === pos);
  const meas = silent
    ? tl.occ.filter(o => o.sing && o.pos >= t.from && o.pos <= t.to).map(o => ({ pos: o.pos, label: o.label, st: "", startMs: o.startMs, endMs: o.startMs + o.lenMs }))
    : (R.measures || []).filter(m => !m.empty).map(m => { const o = occ(m.pos); return o && { pos: m.pos, label: m.label, st: m.st, score: m.score, startMs: o.startMs, endMs: o.startMs + o.lenMs }; }).filter(Boolean);
  const notes = silent
    ? tl.notes.filter(x => x.sing && !x.tiedInto && x.pos >= t.from && x.pos <= t.to).map(x => ({ start: x.startMs, dur: x.durMs, midi: x.midi, st: "", mine: null, onset: null, p: false, q: false, n: { pos: x.pos, lyric: x.lyric, midi: x.midi } }))
    : pgNotes(s, t);
  const issues = notes.filter(x => x.p || x.q);
  const cnt = meas.map(m => issues.filter(x => x.start >= m.startMs - 1 && x.start < m.endMs).length);
  return { sid: s.id, tid: t.id, t, s, silent, meas, notes, issues, cnt, hits: [], win: null, line: undefined };
}
/* 보이는 구간 — 이어진 마디만 폰 2 · 넓은 화면 4마디(긴 간주를 건너 한 창에 몰지 않는다) */
function pgWin(D, i){
  const W = window.innerWidth >= 700 ? 4 : 2, M = D.meas; if (!M.length) return { i: 0, j: 0, from: 0, to: 1 };
  i = Math.max(0, Math.min(i, M.length - 1)); let j = i;
  while (j + 1 < M.length && j + 1 < i + W && M[j + 1].startMs - M[j].endMs < 1) j++;
  return { i, j, from: M[i].startMs, to: M[j].endMs };
}
function pgIndexAt(ms){ const M = PGD.meas; const k = M.findIndex(m => ms < m.endMs); return k < 0 ? M.length - 1 : k; }

/* ── 화면 조각 ── */
function pgSrcText(D){
  if (D.line === undefined) return "음정선을 찾는 중…";
  if (D.line === "busy") return "이 기기 원음에서 음정선을 다시 재는 중… (기록은 그대로예요)";
  if (D.line && D.line.src === "trk") return "선은 녹음할 때 이 기기에 남긴 내 음정이에요.";
  if (D.line && D.line.src === "rec") return "선은 이 기기 원음에서 다시 잰 내 음정이에요(화면용 · 기록은 그대로).";
  return D.silent ? "이 기기에 상세 음정이 없어 그릴 선이 없어요." : "이 기기에는 상세 음정선이 없어 음마다 잰 높이만 점으로 보여요. 녹음한 기기에서 열면 선으로 보여요.";
}
function pgHtml(s, t, o = {}){
  const D = pgData(s, t), key = [t.id, t.original ? "o" : "s", t.level || "", (t.res || {}).total ?? ""].join("|");
  if (PG.tid !== t.id) {
    const first = D.issues.find(x => x.n.pSt === "bad" || x.n.tSt === "bad") || D.issues[0];
    Object.assign(PG, { tid: t.id, i: first ? Math.max(0, D.meas.findIndex(m => first.start < m.endMs)) : 0, sel: -1 });
  }
  if (PG.key !== key) { PG.key = key; PG.sel = -1; }
  D.lineKey = pgLineKey(t); D.line = LINEV.get(D.lineKey);
  PGD = D; D.win = pgWin(D, PG.i); PG.i = D.win.i;
  const basis = t.original ? "원곡 가수" : "악보";
  if (!D.meas.length) return `<section class="card pg stack" id="pg"><b>내 음정 그래프</b><p class="small muted">이 녹음에는 그래프로 볼 음이 없어요.</p></section>`;
  return `<section class="card pg stack" id="pg" data-tid="${esc(t.id)}">
    <div class="pg-head"><b>내 음정 그래프</b><span class="pg-where num tiny muted" id="pg-where"></span><span class="sp"></span>
      <button class="iconbtn" data-act="pg-nav" data-d="-1" aria-label="앞 구간">‹</button><button class="iconbtn" data-act="pg-nav" data-d="1" aria-label="뒤 구간">›</button></div>
    <div class="pg-bar" id="pg-strip" data-act="pg-bar" role="slider" tabindex="0" aria-label="녹음 전체 마디 — 누른 마디로 이동(← → 로도)" aria-valuemin="1" aria-valuemax="${D.meas.length}">${D.meas.map((m, i) => `<i class="${m.st || "na"}${D.cnt[i] ? " x" : ""}"></i>`).join("")}<span class="pg-win"></span></div>
    <div class="lane-box"><canvas class="lane" id="pg-lane" aria-label="${esc(basis)} 음 막대와 내 목소리 · 틀린 음 표시 — 아래 목록에서도 고를 수 있어요"></canvas></div>
    <div class="legend pg-legend"><span><i class="t"></i>${basis} 음</span><span><i class="v"></i>내 목소리</span>${D.silent ? "" : `<span><b class="pg-g bad">↑</b><b class="pg-g bad">↓</b>높낮이</span><span><b class="pg-g warn">늦</b><b class="pg-g warn">빠</b>박자</span><span>빨강 다시 · 주황 괜찮음</span>`}</div>
    <p class="limit" id="pg-src">${esc(pgSrcText(D))}</p>
    ${D.silent ? "" : `<div class="pg-issues" id="pg-issues"></div><div id="pg-detail"></div>`}
    ${o.bar || ""}</section>`;
}
function pgIssueText(it){
  const n = it.n, t = PGD.t, base = t.original ? "원곡" : "악보", out = [];
  if (it.p) { const c = n.cents, far = Math.abs(c) > 200;
    out.push({ st: n.pSt, tag: c > 0 ? "↑ 높음" : "↓ 낮음", text: `${base}보다 ${pitchDistance(c)} ${c > 0 ? "높아요" : "낮아요"}${far ? " — 같은 박에 부른 음인지 먼저 들어 보세요." : ` — 조금 ${c > 0 ? "낮춰" : "높여"} 불러 보세요.`}${pitchTail(n) ? " " + pitchTail(n).replace("끝에서", "음 끝에서") + "." : ""}` }); }
  if (it.q) { const d = n.onsetMs;
    out.push({ st: n.tSt, tag: d > 0 ? "늦음" : "빠름", text: `시작이 ${Math.abs(d)}ms(${(Math.abs(d) / 1000).toFixed(2)}초) ${d > 0 ? "늦어요 — 반 박 앞을 느끼고 조금 일찍" : "빨라요 — 박을 기다렸다가 조금 늦게"} 들어가 보세요.` }); }
  return out;
}
function pgRow(it, k, sel){
  const n = it.n, m = PGD.meas.find(x => x.pos === (n.pickup ? n.pos - 1 : n.pos)) || PGD.meas.find(x => it.start >= x.startMs && it.start < x.endMs);
  const g = [it.p ? (n.cents > 0 ? "↑" : "↓") : "", it.q ? (n.onsetMs > 0 ? "늦" : "빠") : ""].filter(Boolean).join(" "), bad = n.pSt === "bad" || n.tSt === "bad";
  const v = [it.p ? sgn(n.cents, "¢") : "", it.q ? sgn(n.onsetMs, "ms") : ""].filter(Boolean).join(" · ");
  return `<button class="pg-chip ${bad ? "bad" : "warn"}" data-act="pg-issue" data-i="${k}" aria-pressed="${sel}"><b>${g}</b><span>${esc((m ? m.label + "마디 " : "") + (n.lyric ? "‘" + n.lyric + "’" : VCSONG.midiName(n.midi, PGD.s.key)))}</span><small class="num">${esc(v)}</small></button>`;
}
function pgDetailHtml(){
  const it = PGD.issues[PG.sel]; if (!it) return "";
  const s = PGD.s, t = PGD.t, n = it.n, tl = tlOf(s), pos = n.pickup ? n.pos - 1 : n.pos;
  const from = Math.round(Math.min(it.start, it.onset ?? it.start) - 500), to = Math.round(Math.max(it.start + it.dur, (it.onset ?? 0) + 200) + 400);
  const hasRec = have("rec:" + t.id), hasOrig = s.original && have("orig:" + s.id) && originalRange(tl, pos, pos);
  const play = (k, title) => `<button class="btn" data-act="pg-play" data-preview="${esc(k)}" data-title="${esc(title)}" aria-pressed="false">${IC.play} ${esc(title)} 듣기</button>`;
  const m = PGD.meas.find(x => x.pos === pos);
  return `<div class="pg-hit" id="pg-hit" data-sid="${esc(s.id)}" data-a="${pos}" data-from="${from}" data-to="${to}" data-k="${hasRec ? "rec:" + esc(t.id) : "score"}">
    <div class="row"><b>${esc((m ? m.label + "마디 " : "") + (n.lyric ? "‘" + n.lyric + "’" : ""))}</b><span class="tiny muted">${t.original ? "원곡 가수 기준" : "악보 " + esc(VCSONG.midiName(n.midi, s.key))}</span><span class="sp"></span><button class="iconbtn" data-act="pg-issue" data-i="-1" aria-label="설명 닫기">${IC.x}</button></div>
    ${pgIssueText(it).map(x => `<p><span class="st ${x.st}">${esc(x.tag)}</span> ${esc(x.text)}</p>`).join("")}
    <div class="btns">${hasRec ? play("rec:" + t.id, "내 녹음") : ""}${play("score", "악보 음")}${hasOrig ? play("orig", "원곡") : ""}</div>
    <p class="limit">${hasRec ? "이 음 앞뒤만 들려줘요." : "내 녹음 소리는 녹음한 기기에만 있어요 — 여기서는 악보 음" + (hasOrig ? " · 원곡" : "") + "만 들을 수 있어요."}</p></div>`;
}

/* ── 그리기 ── */
function pgDraw(now){
  const cv = document.getElementById("pg-lane"); if (!cv || !PGD || !PGD.win || !cv.clientWidth) return;
  const D = PGD, w = D.win, pad = Math.max(120, (w.to - w.from) * 0.04), from = w.from - pad, to = w.to + pad, wide = window.innerWidth >= 700;
  const inWin = x => x.start + x.dur > from && x.start < to;
  const line = D.line && D.line.pts ? D.line.pts : null;
  const tl = tlOf(D.s);
  const M = drawLane(cv, { notes: D.notes.filter(inWin).map(x => ({ startMs: x.start, durMs: x.dur, midi: x.midi, st: x.st, lyric: x.lyric })),
    voice: line, dots: line ? null : D.notes.filter(x => x.mine != null && inWin(x)).map(x => ({ t: x.start + x.dur * 0.4, midi: x.mine, st: x.st })),
    from, to, now, bars: tl.occ.filter(o => o.startMs > from && o.startMs < to).map(o => o.startMs), h: wide ? 260 : 210 });
  const g = cv.getContext("2d"), H = cv.clientHeight, Wd = cv.clientWidth, placed = [];
  D.hits = [];
  const col = st => cssv(st === "bad" ? "--bad" : "--warn"), ink = cssv("--surface"), F = cssv("--g-font");
  const clampY = y => Math.max(13, Math.min(H - 13, y));
  const badge = (x, y, glyph, st, k, dir) => {
    x = Math.max(12, Math.min(Wd - 12, x)); y = clampY(y);
    for (let tries = 0; tries < 4 && placed.some(p => Math.abs(p[0] - x) < 22 && Math.abs(p[1] - y) < 22); tries++) y = clampY(y + dir * 24);
    placed.push([x, y]);
    if (PG.sel === k) { g.strokeStyle = cssv("--ink"); g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 15, 0, 7); g.stroke(); }
    g.fillStyle = col(st); g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill();
    g.fillStyle = ink; g.font = "700 " + (glyph.length > 1 || /[가-힣]/.test(glyph) ? 11 : 14) + "px " + F; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(glyph, x, y + 0.5);
    g.textAlign = "start"; g.textBaseline = "alphabetic";
    D.hits.push({ x, y, k });
  };
  D.issues.forEach((it, k) => {
    if (!inWin(it)) return;
    const x0 = M.X(it.start), x1 = M.X(it.start + it.dur), yT = M.Y(it.midi), half = M.bh / 2;
    if (PG.sel === k) { g.fillStyle = cssv("--zone"); g.globalAlpha = .55; g.fillRect(x0 - 4, 0, Math.max(8, x1 - x0 + 8), H); g.globalAlpha = 1; }
    let up = true;
    if (it.p) {
      const c = it.n.cents, ym = it.mine != null ? clampY(M.Y(it.mine)) : null;
      if (ym != null) { g.strokeStyle = col(it.n.pSt); g.lineWidth = 3; g.setLineDash([6, 3]); g.beginPath(); g.moveTo(x0, ym); g.lineTo(Math.max(x0 + 8, x1 - 2), ym); g.stroke(); g.setLineDash([]); }
      up = c > 0;
      badge((x0 + x1) / 2, up ? Math.min(yT - half - 14, (ym ?? yT) - 14) : Math.max(yT + half + 14, (ym ?? yT) + 14), c > 0 ? "↑" : "↓", it.n.pSt, k, up ? -1 : 1);
    }
    if (it.q && it.onset != null) {
      const xa = M.X(it.start), xb = M.X(it.onset), yb = it.p && up ? yT + half + 4 : yT - half - 4;
      g.strokeStyle = col(it.n.tSt); g.lineWidth = 2.5; g.beginPath(); g.moveTo(xa, yb); g.lineTo(xb, yb); g.moveTo(xb, yb - 5); g.lineTo(xb, yb + 5); g.moveTo(xa, yb - 4); g.lineTo(xa, yb + 4); g.stroke();
      badge(xb, it.p && up ? yT + half + 18 : yT - half - 18, it.n.onsetMs > 0 ? "늦" : "빠", it.n.tSt, k, it.p && up ? 1 : -1);
    }
  });
}
function pgPaint(moveCursor){
  const box = document.getElementById("pg"); if (!box || !PGD || !PGD.meas.length) return;
  const D = PGD; D.win = pgWin(D, PG.i); PG.i = D.win.i;
  const a = D.meas[D.win.i], b = D.meas[D.win.j], where = document.getElementById("pg-where");
  if (where) where.textContent = (a.label === b.label ? a.label : a.label + "~" + b.label) + "마디 · " + (D.win.i + 1) + "–" + (D.win.j + 1) + " / " + D.meas.length;
  box.querySelectorAll("[data-act=pg-nav]").forEach(x => { x.disabled = +x.dataset.d < 0 ? D.win.i === 0 : D.win.j >= D.meas.length - 1; });
  const strip = document.getElementById("pg-strip");
  if (strip) { const C = strip.querySelectorAll("i"), a0 = C[D.win.i], b0 = C[D.win.j], w = strip.querySelector(".pg-win");
    if (a0 && b0 && w) { w.style.left = (a0.offsetLeft - 3) + "px"; w.style.width = (b0.offsetLeft + b0.offsetWidth - a0.offsetLeft + 6) + "px"; }
    strip.setAttribute("aria-valuenow", String(D.win.i + 1)); strip.setAttribute("aria-valuetext", where ? where.textContent : ""); }
  const list = document.getElementById("pg-issues");
  if (list) {
    const here = D.issues.map((it, k) => [it, k]).filter(([it]) => it.start + it.dur > D.win.from && it.start < D.win.to);
    const next = D.issues.findIndex(it => it.start >= D.win.to), prev = D.issues.map(it => it.start + it.dur <= D.win.from).lastIndexOf(true);   /* 창에 걸친 음은 앞 · 다음이 아니다 */
    list.innerHTML = `<div class="pg-issues-h"><span class="small"><b>틀린 음</b> ${here.length ? `이 구간 ${here.length}개` : "이 구간에는 없어요"} · 전체 ${D.issues.length}개</span><span class="sp"></span>
      ${prev >= 0 ? `<button class="btn" data-act="pg-issue" data-i="${prev}" aria-label="앞의 틀린 음">‹ 앞</button>` : ""}${next >= 0 ? `<button class="btn" data-act="pg-issue" data-i="${next}" aria-label="다음 틀린 음">다음 ›</button>` : ""}</div>
      ${here.length ? `<div class="pg-chips">${here.map(([it, k]) => pgRow(it, k, PG.sel === k)).join("")}</div>` : D.issues.length ? "" : `<p class="small">${PGD.t.res.total == null ? "비교할 수 있는 음이 부족해 표시할 틀린 음이 없어요(측정 부족)." : "고른 채점 단계에서 다시 볼 음이 없어요."}</p>`}`;
  }
  const det = document.getElementById("pg-detail");
  if (det && det.dataset.k !== String(PG.sel) + "|" + PG.key) { det.dataset.k = String(PG.sel) + "|" + PG.key; det.innerHTML = pgDetailHtml(); }
  if (moveCursor) {
    const m = pgMain();
    if (m && pgOwns(m)) {
      const ms = Math.max(+m.dataset.from, Math.min(+m.dataset.to - 1, Math.round(D.win.from - 150)));   /* 구간 바로 앞에서 — 첫 음을 놓치지 않게 */
      if (CMP.on && CMP.el === m) cmpPlay(m, CMP.k, ms).catch(err => toast(err.message));
      else { m.dataset.ms = ms; cmpProgress(m, ms); }
    }
  }
  pgDraw(pgNowMs());
}

/* ── 재생과 맞추기 — 판정 화면은 아래 바꿔 듣기 줄(.cmp.dock), 기록 화면은 그래프 아래 줄(#pg .cmp), 틀린 음 다시 듣기(#pg-hit) ── */
function pgOwns(el){ return !!el && !!PGD && el.isConnected && el.dataset.sid === PGD.sid && (el.classList.contains("dock") || !!el.closest("#pg")); }
function pgMain(){ return document.querySelector("#pg .cmp") || document.querySelector(".cmp.dock"); }
function pgNowMs(){
  if (CMP.on && pgOwns(CMP.el)) return cmpNow();
  const m = pgMain(); return m && pgOwns(m) && m.dataset.ms != null ? +m.dataset.ms : null;
}
/* cmpProgress 가 부른다 — 재생 · 끌기 · 멈춤마다 지금 줄을 옮기고, 창 밖이면 그 자리 구간으로 넘긴다 */
function pgSync(){
  if (!PGD || !PGD.win || !document.getElementById("pg-lane")) return;
  const now = pgNowMs();
  if (now != null && (now < PGD.win.from - 300 || now > PGD.win.to + 60)) { const i = pgIndexAt(now); if (i !== PG.i) { PG.i = i; pgPaint(false); return; } }
  pgDraw(now);
}
function pgStopClip(){ if (CMP.on && CMP.el && CMP.el.id === "pg-hit") cmpOff(); }
ACT["pg-nav"] = b => { if (!PGD) return; pgStopClip(); const w = PGD.win, W = w.j - w.i + 1; PG.i = +b.dataset.d < 0 ? Math.max(0, w.i - W) : Math.min(PGD.meas.length - 1, w.j + 1); pgPaint(true); };
/* 마디 띠 — 누른 자리의 마디가 보이는 구간의 처음이 된다 */
ACT["pg-bar"] = (b, e) => { if (!PGD || !e || e.clientX == null) return; const r = b.getBoundingClientRect(), n = PGD.meas.length; pgStopClip(); PG.i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / Math.max(1, r.width) * n))); pgPaint(true); };
ACT["pg-issue"] = b => {
  if (!PGD) return; pgStopClip();
  const k = +b.dataset.i; PG.sel = k === PG.sel || k < 0 ? -1 : k;
  const it = PGD.issues[PG.sel];
  if (it && (it.start + it.dur <= PGD.win.from || it.start >= PGD.win.to)) PG.i = pgIndexAt(it.start);
  pgPaint(false);
  if (it) { const d = document.getElementById("pg-detail"); if (d && d.getBoundingClientRect().bottom > window.innerHeight - 140) d.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
};
ACT["pg-play"] = b => {
  const el = b.closest(".pg-hit"), k = b.dataset.preview; if (!el) return;
  if (CMP.on && CMP.el === el && CMP.k === k) { cmpOff(); return; }
  return cmpPlay(el, k, +el.dataset.from);
};
/* 누르기 — 표시 근처면 그 음 설명, 빈 곳이면 재생 위치 옮기기. 좌우로 밀면 앞뒤 구간 */
function pgBind(cv){
  const bar = document.getElementById("pg-strip");
  if (bar) bar.onkeydown = e => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault(); ACT["pg-nav"]({ dataset: { d: e.key === "ArrowLeft" ? -1 : 1 } }); };
  let d = null;
  cv.onpointerdown = e => { if (!e.isPrimary || e.button > 0) return; d = { x: e.clientX, y: e.clientY, id: e.pointerId }; };
  cv.onpointercancel = () => { d = null; };
  cv.onpointerup = e => {
    if (!d || e.pointerId !== d.id || !PGD) { d = null; return; }
    const dx = e.clientX - d.x, dy = e.clientY - d.y; d = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) { ACT["pg-nav"]({ dataset: { d: dx < 0 ? 1 : -1 } }); return; }
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const hit = PGD.hits.map(h => [h, Math.hypot(h.x - x, h.y - y)]).filter(([, dd]) => dd <= 24).sort((p, q) => p[1] - q[1])[0];
    if (hit) { ACT["pg-issue"]({ dataset: { i: String(hit[0].k === PG.sel ? -1 : hit[0].k) } }); return; }
    const m = pgMain(); if (!m || !pgOwns(m)) return;
    const w = PGD.win, pad = Math.max(120, (w.to - w.from) * 0.04), ms = Math.round(w.from - pad + x / r.width * (w.to - w.from + 2 * pad));
    const at = Math.max(+m.dataset.from, Math.min(+m.dataset.to - 1, ms));
    pgStopClip();
    if (CMP.on && CMP.el === m) cmpPlay(m, CMP.k, at).catch(err => toast(err.message));
    else { m.dataset.ms = at; cmpProgress(m, at); }
  };
}
/* 화면이 그려진 뒤 — 선 찾기(trk → rec → 점) · 누르기 묶기 · 그리기 */
function pgMount(){
  const cv = document.getElementById("pg-lane"); if (!cv || !PGD) return;
  pgBind(cv); pgPaint(false);
  const D = PGD, key = D.lineKey; if (LINEV.has(key)) return;
  if (!LINEP.has(key)) LINEP.set(key, pgLoadLine(D.s, D.t).then(v => { LINEV.set(key, v); LINEP.delete(key); return v; }));
  if (have("rec:" + D.t.id) && !have("trk:" + D.t.id)) pgShowLine("busy");
  LINEP.get(key).then(v => { if (PGD && PGD.lineKey === key) pgShowLine(v); });
}
function pgShowLine(v){ PGD.line = v; const src = document.getElementById("pg-src"); if (src) src.textContent = pgSrcText(PGD); pgDraw(pgNowMs()); }
async function pgLoadLine(s, t){
  if (!t.rec) return null;
  const off = (t.res && t.res.octave) || 0, pts = k => k.v.map((v, i) => ({ t: songAt(t, k.t0 + i * k.step), midi: v == null ? null : v / 10 - off }));
  if (have("trk:" + t.id)) { const k = await VDB.get("trk:" + t.id).catch(() => null); if (k && k.v) return { src: "trk", pts: pts(k) }; }
  if (!have("rec:" + t.id)) return null;
  try {   /* 이 기기 원음에서 다시 재기 — 화면용, 저장하지 않는다 */
    await new Promise(r => setTimeout(r, 30));
    const [buf, det] = await Promise.all([VA.recBuf(t.id), VA.detector()]);
    const mrOpt = await mrOptFor(s, t, t.rec.at, buf.duration * 1000);
    const T = VCA.track(buf.getChannelData(0), buf.sampleRate, det.batch, mrOpt ? { mr: mrOpt } : undefined);
    return { src: "rec", pts: pts(VCA.compact(T)) };
  } catch { return null; }
}
window.addEventListener("resize", () => { clearTimeout(pgDraw.t); pgDraw.t = setTimeout(() => { if (PGD && document.getElementById("pg-lane")) pgPaint(false); }, 150); });
