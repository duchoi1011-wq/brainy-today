/* ── 보컬 코치: 화면 — 오늘 · 곡 · 곡 지도(소절 · 포인트) · 부르기 · 판정 · 기록 · 설정 ──
   「내 피드백 기준」 조각(처음 카드 · 판정 「내 기준」 · 덮어쓰기 · 오늘 연습)은 vc-habit-views.js — 여기선 자리만 부른다. */
const notFound = () => `<div class="card stack center"><p class="lead">이 곡을 못 찾았어요</p><p class="sub">${LIVE.song ? "지워졌거나 주소가 바뀌었어요." : "곡 목록을 불러오는 중이에요…"}</p><a class="btn" href="#songs">곡 목록</a></div>`;
const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || "#888";
const stOf = s => s >= 85 ? "ok" : s >= 70 ? "warn" : "bad";
const sgn = (v, u) => v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + (u || "");
const takeScope = (s, t) => scopeOf(s, t.scope) || { label: t.scopeLabel || "구간", from: t.from, to: t.to };
const lastTake = (sid, scope) => takeList(sid).find(t => !scope || t.scope === scope);
const weekAgo = () => new Date(Date.now() - 7 * 86400000).toISOString();

/* ── 음정 길 그리기 (canvas) — 악보 음 막대 + 내 목소리 선(+ 지난번 점선) · 지금 줄 · 포인트 구역 ── */
/* LANE_SEGS_BEGIN — 음정 길에 그릴 목소리 점을 끊어진 선 조각으로 나눈다. 범위 밖 값은 가장자리로 눌러 붙이지 않고 선을 끊는다(바닥 수직선 방지).
   무성(midi null)·120ms 넘는 빈틈에서 끊는다. 튐은 점 개수가 아니라 시간으로 본다(화면 갱신이 빠르면 같은 튐도 점이 3개 넘게 찍힌다):
   · 가운데 — 3.5반음 넘게 갔다가 70ms 안(튄 첫 점 → 돌아온 점)에 같은 높이(2반음 안)로 돌아오면 몇 점이든 버린다. 앞뒤 점이 120ms 넘게 벌어졌거나 돌아오기까지 70ms 넘으면 드문 표본 · 실제 음 — 둔다.
   · 조각 처음 · 끝 — 70ms 넘게 이어진 몸통 앞뒤에 붙은 70ms 미만의 먼 점들(소리 나고 · 그칠 때 오인식)은 버린다.
   · live(부르는 중) — 끝점이 3.5반음 넘게 튄 지 70ms가 안 됐으면 아직 그리지 않는다(돌아오면 가운데 튐으로 지워지고, 이어지면 70ms 뒤 그려진다). 새 조각도 70ms 쌓인 뒤 그린다.
   비브라토(±1~2반음) · 이어지는 도약(돌아오지 않음) · 글리산도(작은 걸음의 연속)는 그대로 둔다. 채점·저장에는 쓰지 않는 그리기 전용 — 받은 점 배열은 바꾸지 않는다. */
function laneSegs(P, tFrom, tTo, mLo, mHi, live) {
  const GAP = 120, JUMP = 3.5, BACK = 2, GLITCH_MS = 70, out = []; let cur = [];
  const flush = () => { if (cur.length) out.push(cur); cur = []; };
  const src = P || [], tail = src[src.length - 1];
  src.forEach(p => { if (!p || p.midi == null || !isFinite(p.midi) || p.t < tFrom || p.t > tTo || p.midi < mLo || p.midi > mHi) { flush(); return; }
    if (cur.length && p.t - cur[cur.length - 1].t > GAP) flush(); cur.push(p); });
  flush();
  const far = (x, y) => Math.abs(x.midi - y.midi) > JUMP;
  return out.map(sg => {
    const a = sg.slice(), tip = live && sg[sg.length - 1] === tail;
    for (let i = 1; i < a.length - 1; i++) {
      const pre = a[i - 1]; if (!far(a[i], pre)) continue;
      let j = i + 1; while (j < a.length && Math.abs(a[j].midi - pre.midi) > BACK && a[j].t - a[i].t <= GLITCH_MS) j++;
      if (j >= a.length) break;
      const post = a[j];
      if (Math.abs(post.midi - pre.midi) > BACK || post.t - a[i].t > GLITCH_MS || post.t - pre.t > GAP) continue;
      if (a.slice(i, j).every(x => far(x, pre) && far(x, post))) { a.splice(i, j - i); i--; }
    }
    if (tip && a.length && a[a.length - 1].t - a[0].t < GLITCH_MS) return [];
    /* 처음 — 첫 도약 앞의 짧은 점들이 바로 뒤 몸통(도약 없이 이어진 부분 · 70ms 넘고 앞 점들의 두 배 넘게)과 멀면 버린다 */
    let j = 1; while (j < a.length && !far(a[j], a[j - 1])) j++;
    if (j < a.length && a[j].t - a[0].t <= GLITCH_MS && a.slice(0, j).every(x => far(x, a[j]))) {
      let e = j; while (e + 1 < a.length && !far(a[e + 1], a[e])) e++;
      const body = a[e].t - a[j].t, run = a[j].t - a[0].t;
      if (tip ? body >= run : body >= Math.max(GLITCH_MS, 2 * run)) a.splice(0, j);
    }
    /* 끝 — 마지막 도약 뒤의 짧은 점들이 바로 앞 몸통과 멀면 버린다(부르는 중 끝점은 70ms 차기 전까지 보류) */
    let k = a.length - 1; while (k > 0 && !far(a[k], a[k - 1])) k--;
    if (k > 0 && a.slice(k).every(x => far(x, a[k - 1]))) {
      let b = k - 1; while (b > 0 && !far(a[b], a[b - 1])) b--;
      const body = a[k - 1].t - a[b].t, run = a[a.length - 1].t - a[k - 1].t;   /* 끝 점들의 길이 = 몸통 끝부터(처음 쪽과 같이 한 칸 간격 포함) */
      if (run < GLITCH_MS && (tip || body >= Math.max(GLITCH_MS, 2 * run))) a.splice(k);
    }
    return a; }).filter(sg => sg.length > 1);
}
/* LANE_SEGS_END */

function drawLane(cv, o){
  const studio=cv.id==="sg-lane";
  const colors={"--accent":"#ff9279","--target":"#aeb9c8","--target-line":"#cbd3dd","--muted":"#e0e2e6","--line":"#414549","--now":"#f8f8f7","--zone":"#30353a","--voice":"#ff876c"};
  const tone=k=>(studio && colors[k])||cssv(k);
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || cv.parentNode.clientWidth || 360, H = o.h || 200;
  cv.style.height = H + "px"; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const N = o.notes || [], ms = N.map(x => x.midi).concat((o.voice || []).filter(p => p.midi != null).map(p => p.midi));
  let lo = Math.min(...N.map(x => x.midi), 127) - 3, hi = Math.max(...N.map(x => x.midi), 0) + 3; if (!isFinite(lo) || hi - lo < 8) { const c = N.length ? (lo + hi) / 2 : (ms.length ? VCA.median(ms) : 64); lo = c - 6; hi = c + 6; }
  const cue = cv.id === "sg-lane" && document.getElementById("sg-cue");
  const plotH = cue && !cue.hidden ? Math.max(100, H - cue.offsetHeight - 12) : H;
  const noteH=plotH-(o.cues?20:0);
  const X = t => (t - o.from) / (o.to - o.from) * W, Y = m => noteH - 14 - (m - lo) / (hi - lo) * (noteH - 28);
  (o.zones || []).forEach(z => { const za = X(z.startMs), zb = X(z.startMs + z.lenMs); g.fillStyle = tone("--zone"); g.fillRect(za, 0, zb - za, H); g.fillStyle = tone("--accent"); g.font = "600 12px " + tone("--g-font");
    const lx = Math.max(6, za + 6); if (zb - lx > 40) g.fillText(z.label, lx, 16); });   /* 구역이 왼쪽 밖에서 시작해도 이름은 안쪽에 */
  if (studio) {
    g.fillStyle="rgba(218,216,255,.065)";
    for(let m=Math.ceil(lo);m<=hi;m+=2)g.fillRect(0,Math.round(Y(m)),W,1);
  }
  (o.bars || []).forEach(t => { g.strokeStyle = tone("--line"); g.lineWidth = 1; g.beginPath(); g.moveTo(X(t) + .5, 0); g.lineTo(X(t) + .5, H); g.stroke(); });
  const stc = { none: tone("--muted"), ok: tone("--ok"), warn: tone("--warn"), bad: tone("--bad") }, bh = Math.max(10, Math.min(18, (H - 28) / (hi - lo) * 0.7));   /* 막대 두께는 칸 높이를 따라 */
  N.forEach(x => { const x0 = X(x.startMs), x1 = X(x.startMs + x.durMs), y = Y(x.midi); if (x1 < 0 || x0 > W) return;
    const active=o.now!=null && x.startMs<=o.now && o.now<x.startMs+x.durMs;
    g.fillStyle = active ? (studio ? "#fffefa" : tone("--accent")) : x.st ? stc[x.st] + "33" : tone("--target"); g.strokeStyle = x.st ? stc[x.st] : tone("--target-line"); g.lineWidth = 1;
    g.beginPath(); g.roundRect ? g.roundRect(x0, y - bh / 2, Math.max(3, x1 - x0 - 2), bh, 3) : g.rect(x0, y - bh / 2, Math.max(3, x1 - x0 - 2), bh); g.fill(); g.stroke();
    if (!o.cues && x.lyric && x1 - x0 > 14) { g.fillStyle = tone("--muted"); g.font = "12px " + tone("--g-font"); g.fillText(String(x.lyric).slice(0, 6), x0 + 2, y + bh / 2 + 14 > H ? y - bh / 2 - 4 : y + bh / 2 + 14); } });
  if (o.cues) {
    g.font="600 12px "+tone("--g-font");
    let right=-Infinity;
    for (const n of o.cues) {
      if (n.startMs>o.to || n.startMs+n.durMs<o.from) continue;
      const x=X(n.startMs), active=n.startMs<=o.now && o.now<n.startMs+n.durMs;
      if (x<right && !active) continue;
      g.fillStyle=tone(active?"--accent":"--muted");
      g.fillText(n.lyric,x,plotH-5);right=x+g.measureText(n.lyric).width+5;
    }
  }
  const line = (P, col, dash, w, live) => { const S = laneSegs(P, o.from - 200, o.to + 200, lo - 1, hi + 1, live); if (!S.length) return; g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath();
    S.forEach(sg => { sg.forEach((p, i) => { const x = X(p.t), y = Y(p.midi); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); }); g.stroke(); g.setLineDash([]); };
  line(o.old, tone("--voice-old"), [5, 4], 2);
  line(o.voice, tone("--voice"), null, 3, o.live);
  /* 상세 선이 없는 녹음은 음마다 잰 높이만 점으로(가짜 선을 잇지 않는다) — 예전 것은 속 빈 점 */
  if (o.oldDots) o.oldDots.forEach(d => { if (d.midi < lo - 1 || d.midi > hi + 1) return; g.strokeStyle = tone("--voice-old"); g.lineWidth = 2; g.beginPath(); g.arc(X(d.t), Y(d.midi), 4, 0, 7); g.stroke(); });
  if (o.dots) o.dots.forEach(d => { if (d.midi < lo - 1 || d.midi > hi + 1) return; g.fillStyle = stc[d.st] || tone("--voice"); g.beginPath(); g.arc(X(d.t), Y(d.midi), 4, 0, 7); g.fill(); });
  if (studio) {
    g.shadowColor="#87ffec";g.shadowBlur=7;
    const x=X(o.now);g.fillStyle="#f8f8f7";g.beginPath();g.arc(x,6,3.5,0,Math.PI*2);g.fill();
  }
  if (o.now != null) { g.strokeStyle = tone("--now"); g.lineWidth = 2; g.beginPath(); g.moveTo(X(o.now), 0); g.lineTo(X(o.now), H); g.stroke(); }
  return { X, Y, lo, hi, bh };   /* 위에 덧그릴 표시(내 음정 그래프의 틀린 음)용 */
}

/* ── 오선 2마디 (canvas) — 판정 색을 악보 위에(시안 A) · 악보 확인 초안. M = [{ label, beats, st, score, pts, notes: [{ midi, beat, dur, lyric, marks, st, ask }] }] ── */
const SPELL_S = { L: [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6], A: [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0] }, SPELL_F = { L: [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6], A: [0, -1, 0, -1, 0, 0, -1, 0, -1, 0, -1, 0] };
const KEY_ORDER = { s: [3, 0, 4, 1, 5, 2, 6], f: [6, 2, 5, 1, 4, 0, 3] }, KEY_AT = { s: [38, 35, 39, 36, 33, 37, 34], f: [34, 37, 33, 36, 32, 35, 31] };   /* 높은음자리표 위 조표 자리(온음 차례 · E4 = 30) */
function spell(midi, key){ const r = Math.round(midi), pc = ((r % 12) + 12) % 12, o = Math.floor(r / 12) - 1;
  if (key <= -6 && pc === 11) return { d: (o + 1) * 7, acc: -1, L: 0 };
  const T = key < 0 ? SPELL_F : SPELL_S; return { d: o * 7 + T.L[pc], acc: T.A[pc], L: T.L[pc] }; }
function drawStaff(cv, M, key){
  key = key || 0;
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || cv.parentNode.clientWidth || 340, H = 160;
  cv.style.height = H + "px"; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const F = cssv("--g-font"), ink = cssv("--ink"), sp = 9, bot = 92, Yd = d => bot - (d - 30) * sp / 2;
  const kind = key < 0 ? "f" : "s", nk = Math.min(7, Math.abs(key)), kAcc = {}; KEY_ORDER[kind].slice(0, nk).forEach(l => { kAcc[l] = key < 0 ? -1 : 1; });
  const lx = 8 + nk * 9 + (nk ? 6 : 0), mw = (W - lx - 6) / Math.max(1, M.length);
  const stc = { none: cssv("--muted"), ok: ink, warn: cssv("--warn"), bad: cssv("--bad") }, head = { none: cssv("--muted"), ok: cssv("--ok"), warn: cssv("--warn"), bad: cssv("--bad") }, bgc = { none: cssv("--surface-2"), ok: cssv("--ok-bg"), warn: cssv("--warn-bg"), bad: cssv("--bad-bg") };
  M.forEach((m, i) => { const x0 = lx + i * mw;
    if (m.st) { g.fillStyle = bgc[m.st]; g.fillRect(x0, 0, mw, H); }
    g.textBaseline = "alphabetic"; g.font = "700 12px " + F; g.fillStyle = ink; g.fillText(m.label, x0 + 6, 18); let tx = x0 + 6 + g.measureText(m.label).width + 8;
    if (m.st) { const t = ST_ICON[m.st] + " " + (m.score ?? ""); g.fillStyle = head[m.st]; g.fillText(t, tx, 18); tx += g.measureText(t).width + 8; }
    if (m.pts) { g.fillStyle = cssv("--accent"); g.font = "600 12px " + F; g.fillText(m.pts, tx, 18); } });
  g.strokeStyle = cssv("--muted"); g.lineWidth = 0.8; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(4, Yd(30 + k * 2) + .5); g.lineTo(W - 6, Yd(30 + k * 2) + .5); g.stroke(); }
  g.strokeStyle = ink; g.lineWidth = 1; for (let i = 0; i <= M.length; i++) { const x = Math.round(lx + i * mw) - .5; g.beginPath(); g.moveTo(x, Yd(38)); g.lineTo(x, Yd(30)); g.stroke(); }
  g.fillStyle = ink; g.font = "15px " + F; g.textAlign = "center"; KEY_AT[kind].slice(0, nk).forEach((d, j) => g.fillText(key < 0 ? "♭" : "♯", 10 + j * 9, Yd(d) + 5));
  M.forEach((m, i) => { const x0 = lx + i * mw, beats = m.beats || 4;
    if (!m.notes.length) { g.fillStyle = cssv("--muted"); g.font = "12px " + F; g.fillText("쉼", x0 + mw / 2, Yd(34) + 4); return; }
    m.notes.forEach(n => { const p = spell(n.midi, key), x = x0 + 16 + (n.beat / beats) * (mw - 28), y = Yd(p.d), col = n.st ? stc[n.st] : ink, up = p.d < 34, dur = n.dur || 1;
      g.strokeStyle = cssv("--muted"); g.lineWidth = 1;
      for (let l = 28; l >= p.d; l -= 2) { g.beginPath(); g.moveTo(x - 9, Yd(l)); g.lineTo(x + 9, Yd(l)); g.stroke(); }
      for (let l = 42; l <= p.d; l += 2) { g.beginPath(); g.moveTo(x - 9, Yd(l)); g.lineTo(x + 9, Yd(l)); g.stroke(); }
      const want = kAcc[p.L] || 0; if (p.acc !== want) { g.fillStyle = col; g.font = "14px " + F; g.fillText(p.acc > 0 ? "♯" : p.acc < 0 ? "♭" : "♮", x - 14, y + 5); }
      g.save(); g.translate(x, y); g.rotate(-0.35); g.beginPath(); g.ellipse(0, 0, 5.6, 4, 0, 0, 7);
      if (dur >= 2) { g.strokeStyle = col; g.lineWidth = 1.8; g.stroke(); } else { g.fillStyle = col; g.fill(); } g.restore();
      if (dur < 4) { const sx = up ? x + 5 : x - 5, sy = up ? y - 28 : y + 28; g.strokeStyle = col; g.lineWidth = 1.3; g.beginPath(); g.moveTo(sx, y); g.lineTo(sx, sy); g.stroke();
        if (dur <= 0.5) { g.lineWidth = 1.5; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + 8, sy + (up ? 8 : -8), sx + 6, sy + (up ? 16 : -16)); g.stroke(); } }
      if ([0.75, 1.5, 3].includes(dur)) { g.fillStyle = col; g.beginPath(); g.arc(x + 10, y - 1, 1.6, 0, 7); g.fill(); }
      if ((n.marks || []).includes("stacc")) { g.fillStyle = col; g.beginPath(); g.arc(x, up ? y + 9 : y - 9, 1.7, 0, 7); g.fill(); }
      if (n.ask) { g.strokeStyle = cssv("--warn"); g.lineWidth = 1.6; g.setLineDash([3, 2]); g.beginPath(); g.arc(x, y, 12, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = cssv("--warn"); g.font = "700 13px " + F; g.fillText("?", x + 14, y - 10); }
      if (n.lyric) { g.fillStyle = col; g.font = (n.st && n.st !== "ok" ? "700 " : "") + "12px " + F; g.fillText(String(n.lyric).slice(0, 4), x, H - 12); } }); });
  g.textAlign = "start";
}

/* 마디 칸 하나 — 위: 번호(+판정) · 가운데: 포인트 · 아래: 가사(두 줄까지). 번호는 .n 의 첫 글이다(시험이 읽음) */
const mtCell = (tag, cls, attrs, label, right, pts, ly) => `<${tag} class="mt${cls ? " " + cls : ""}" ${attrs}><span class="n">${label}${right ? `<span class="s">${right}</span>` : ""}</span>${pts ? `<span class="p">${pts}</span>` : ""}${ly ? `<span class="l">${ly}</span>` : ""}</${tag}>`;
/* 녹음에서 제일 약한 곳 — 소절 이름(없으면 마디) */
function weakOf(s, t){ const v = t && viewOf(t), ms = ((v && v.res && v.res.measures) || []).filter(m => !m.empty && Number.isFinite(m.score) && m.st !== "ok"); if (!ms.length) return null;
  const w = ms.slice().sort((a, b) => a.score - b.score)[0], ph = (s.phrases || []).find(p => w.pos >= p.from && w.pos <= p.to);
  return { st: w.st, name: ph ? ph.name : w.label + "마디", m: w }; }

/* ── 오늘 — 첫 카드 하나(오늘 한 가지) · 내 곡 · 이번 주 ── */
VIEWS.today = () => {
  head({ title: "보컬 코치", sub: QERR ? "! " + QERR : (db ? (LIVE.song ? "✓ 저장됨" : "기록 불러오는 중…") : "연결 전 — 이 기기에만 저장") });
  const S = songList(), T = Object.values(TAKES).filter(t => t && !t.gone && t.res && !t.res.silent).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const current = T.filter(t => primarySong(t.song)?.id === t.song);
  const L = current.find(t => t.fb && t.fb.state === "done" && t.fb.data && t.fb.data.change) || current[0], ls = L && songOf(L.song);
  let one; const F = S.length ? habitFocus() : null;
  if (F) one = habitFocusCard(F);
  else if (!S.length) one = `<section class="card hero stack"><p class="sub">처음이에요</p><p class="lead">곡을 하나 넣어요</p><p class="small">악보 사진과 MR 을 넣으면 맥 Claude 가 음표 초안을 만들어요. 예시 곡으로 먼저 흐름을 해 봐도 돼요.</p>
    <a class="btn pri big full" href="#add">${IC.plus} 곡 넣기</a><button class="btn full" data-act="add-sample">예시 곡으로 해 보기</button></section>`;
  else if (L && ls) { const sc = takeScope(ls, L), ch = L.fb && L.fb.data && L.fb.data.change, reps = L.scope === "all" || sc.idx ? 1 : prefOf().reps, LR = viewOf(L).res;
    const cm = ch && ch.m ? (LR.measures || []).find(m => m.pos === +ch.m && !m.empty) : null;
    let mins = 0; try { const tl = tlOf(ls), sp = VCSONG.span(tl, sc.kind === "all" ? sc.first : sc.from, sc.to, sc.kind === "all" ? "all" : 0); mins = Math.max(1, Math.round(((sp.endMs - sp.startMs) * reps * 2 + 60000) / 60000)); } catch (e) {}
    one = `<section class="card hero stack"><p class="sub">오늘 한 가지${mins ? ` · 약 ${mins}분` : ""}</p><p class="lead">${coverArt(ls)}${esc(ls.title)} · ${esc(sc.label)}</p>
      ${ch ? `<div class="mark sm"><b>지난번 바꿀 한 가지</b><p>${esc(ch.text || "")}</p></div>` : ""}
      <p class="small num">${cm ? `<span class="muted">지난번</span> <b>${esc(cm.label)}마디 ${cm.score ?? "—"}점</b> <span class="muted">→ 목표 85점 이상</span>` : `<span class="muted">지난번 ${md(L.at)}</span> <b>${LR.total ?? "—"}점</b> <span class="muted">· 음정 ${LR.pitch ?? "—"} · 박자 ${LR.timing == null ? "—" : LR.timing}</span>`}</p>
      <a class="btn pri big full" href="#song/${esc(ls.id)}/sing/${esc(L.scope)}">${esc(sc.label)} 부르기${reps > 1 ? ` · ${reps}번 반복` : ""}</a>
      ${L.scope !== "all" ? `<a class="btn full" href="#song/${esc(ls.id)}/sing/all">전체 한 번 부르기</a>` : ""}</section>`; }
  else if (S[0].mediaRev && S[0].phrases?.length) {
    const s = S[0], p = s.phrases[0], href = "#song/" + esc(s.id);
    one = `<section class="card hero stack"><p class="sub">첫 소절 · ${posLabel(s,p.from)}~${posLabel(s,p.to)}마디</p>
      <p class="lead">${esc(s.title)}</p><p class="small">${esc(p.name)}</p>
      <a class="btn pri big full" href="${href}/sing/p1">${IC.play} 첫 소절 연습</a>
      <div class="btns eq"><a class="btn" href="${href}/sing/all">전체 부르기</a><a class="btn" href="${href}">마디 고르기</a><a class="btn" href="${href}/check/page1">원본 악보</a></div></section>`;
  }
  else one = `<section class="card hero stack"><p class="sub">오늘 한 가지</p><p class="lead">${esc(S[0].title)}</p><p class="small muted">아직 부른 적이 없어요 — 전체를 한 번 불러 보면 약한 소절을 찾아 줘요.</p>${hasNotes(S[0]) ? `<a class="btn pri big full" href="#song/${esc(S[0].id)}/sing/all">전체 한 번 부르기</a>` : `<a class="btn pri big full" href="#song/${esc(S[0].id)}">곡 열기</a>`}</section>`;
  const wk = T.filter(t => t.at >= weekAgo()), wa = wk.slice().reverse();
  const lat = prefOf().latencyMs;
  const mine = S.filter(s => s.star).concat(S.filter(s => !s.star)).slice(0, 6);
  return `${one}
    ${habitSetupCard()}
    ${S.length ? `<section><div class="sec-t"><span>${IC.star}내 곡</span><a class="btn ghost" href="#add">${IC.plus} 곡 넣기</a></div><div class="listgap">${mine.map(songRow).join("")}</div></section>` : ""}
    <section class="card flat stack tight"><div class="sec-t">이번 주</div><p class="small num">${wk.length ? `녹음 ${wk.length}번 · 소절 반복 ${wk.filter(t => t.scope !== "all").length}번 · 점수 ${viewOf(wa[0]).res.total ?? "—"}${wa.length > 1 ? ` → ${viewOf(wa[wa.length - 1]).res.total ?? "—"}` : ""}` : "아직 이번 주 녹음이 없어요"}</p></section>
    <a class="songrow" href="#settings">${IC.gear}<span class="t"><b>설정</b><span class="tiny muted">${lat == null ? "지연 아직 안 맞춤 — 한 번 맞추면 박자 판정이 정확해져요" : "지연 " + lat + "ms 맞춤"} · 앞 여유 ${preName(prefOf().preBars)} · 반주 ${Math.round(prefOf().mrVol * 100)}%</span></span>${icx("chev", "chev")}</a>`;
};
const preName = v => v === 0 ? "없음" : v === 1 || v === 2 ? v + "마디" : "자동";
function coverArt(s){
  return /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(s.cover || "") ?
    `<img class="cover" alt="" src="${s.cover}">` : "";
}
function songRow(s){
  const cover=coverArt(s) || `<span class="cover" aria-hidden="true">${IC.song || IC.starO}</span>`;
  loadVocalRef(s);
  const T = takeList(s.id).filter(t => t.res && !t.res.silent), l = T[0], p = T.find(t=>t!==l && t.scope===l.scope && t.res.version===l.res.version && !!viewOf(t).original===!!viewOf(l).original), sc = s.score || {}, wk = l && weakOf(s, l);
  const lt = l && viewOf(l).res.total, pt = p && viewOf(p).res.total;
  const st = sc.status === "reading" ? `<span class="st none">● 읽는 중</span>` : sc.status === "draft" ? `<span class="st none">악보 확인 ${((sc.unsure || []).length - (sc.done || []).length) || ""}</span>` : sc.status === "err" ? `<span class="st bad">✕ 못 읽음</span>`
    : wk ? `<span class="st ${wk.st}">${ST_ICON[wk.st]} ${esc(wk.name)}</span>` : l ? `<span class="st ok">✓ ${lt ?? "—"}</span>` : "";
  return `<a class="songrow song-track" href="#song/${esc(s.id)}">${cover}<span class="t"><b>${esc(s.title)}</b>${s.sample ? ` <span class="pill">예시</span>` : ""}<span class="tiny muted num">${T.length ? `녹음 ${T.length} · ${md(l.at)} · 판정 ${lt ?? "—"}${p && lt != null && pt != null ? (lt >= pt ? " ▲" : " ▼") + Math.abs(lt - pt) : ""}` : sc.status === "reading" ? "악보 읽는 중 · 맥 Claude" : previousTakes(s).length ? `이전 녹음 ${previousTakes(s).length}개 · 새 악보로 연습` : hasNotes(s) ? "아직 안 불렀어요" : "악보 없음"}</span></span>${st}</a>`;
}

/* ── 곡 목록 ── */
VIEWS.songs = () => {
  head({ title: "곡", sub: `${songList().length}곡` });
  const S = songList();
  return `<div class="row"><a class="btn pri" href="#add">${IC.plus} 곡 넣기</a><span class="sp"></span></div>
    ${S.length ? `<div class="listgap">${S.map(songRow).join("")}</div>` : `<div class="card stack center"><p class="lead">아직 곡이 없어요</p><p class="sub">악보 사진 · MR 을 넣거나 예시 곡으로 흐름을 먼저 해 봐요.</p><button class="btn" data-act="add-sample">예시 곡으로 해 보기</button></div>`}`;
};

/* ── 곡 지도 — 마디 칸(자리 차례) · 소절 · 연습 포인트 · 부르기 ── */
const SEL = { sid: "", a: 0, b: 0 };
VIEWS.song = r => {
  const s = songOf(r.sid); if (!s) return notFound();
  head({ title: s.title, sub: [s.artist, `♩=${s.bpm}`, (s.ts || [4, 4]).join("/")].filter(Boolean).join(" · "), back: ["#songs", "곡"] });
  if (SEL.sid !== s.id) Object.assign(SEL, { sid: s.id, a: 0, b: 0 });
  const sid = esc(s.id), sc = s.score || {}, tl = hasNotes(s) ? tlOf(s) : null, P = pointsOf(s), last = takeList(s.id).filter(t => t.res && !t.res.silent);
  const row = songLink;
  const stat = [];
  if (sc.status && sc.status !== "checked") stat.push(row("score", `#song/${sid}/check`, "악보 확인", { wait: "사진 있음 — 읽히기 전", reading: "맥 Claude 가 읽는 중", draft: "초안 — 헷갈린 음 확인하기", err: "못 읽음 — 다시 읽기 · 직접 적기", none: "악보 없음 — 직접 적기" }[sc.status] || "", sc.status === "draft" ? `<span class="st warn">! 확인</span>` : ""));
  const mrLine = !s.mr ? "없음 — 악보 음과 딸깍으로 불러요" : !have("mr:" + s.id) ? "이 기기에 파일 없음 — 다른 기기에서 넣었어요" : s.mr.set ? `1마디 ${(s.mr.offsetMs / 1000).toFixed(2)}초 · 맞춤` : `1마디 ${(s.mr.offsetMs / 1000).toFixed(2)}초(자동 짐작) — 귀로 확인해요`;
  stat.push(row("mr", `#song/${sid}/check/mr`, "MR", esc(mrLine), s.mr && !s.mr.set ? `<span class="st warn">! 확인</span>` : ""));
  /* 원곡 — 없으면 「원곡 없음」이라고 그대로 말하고 그 줄에서 바로 파일을 고른다(한 번 누름). 넣은 뒤엔 MR 줄처럼 맞추기로 */
  stat.push(!s.original ? `<div class="songrow addrow" id="orig-row">${IC.orig}<span class="t"><b>원곡 없음</b><span class="tiny muted">넣으면 소절 · 마디마다 원곡과 바꿔 들어요</span></span><label class="btn">${IC.plus} 원곡 넣기<input type="file" accept="audio/*" class="vh" aria-label="원곡 파일 고르기" data-change="al-file" data-sid="${sid}" data-k="orig"></label></div>`
    : row("orig", `#song/${sid}/check/orig`, "원곡", !have("orig:" + s.id) ? "이 기기에 파일 없음 — 다른 기기에서 넣었어요" : `1마디 ${(s.original.offsetMs / 1000).toFixed(2)}초${s.original.set ? " · 맞춤" : "(자동 짐작) — 귀로 확인해요"}`, have("orig:" + s.id) && !s.original.set ? `<span class="st warn">! 확인</span>` : ""));
  if (previousTakes(s).length) stat.push(previousRow(s));

  if (!tl) return `<div class="card stack"><p class="lead">아직 음표가 없어요</p><p class="sub">악보 사진을 맥 Claude 에게 읽히거나 마디를 직접 적어요.</p><a class="btn pri" href="#song/${sid}/check">악보 확인 · 직접 적기</a></div><div class="group">${stat.join("")}</div>`;
  /* 마디마다 마지막 판정 */
  const lastSt = {}; last.slice().reverse().forEach(t => (viewOf(t).res.measures || []).forEach(m => { if (!m.empty) lastSt[m.pos] = m; }));
  const inSel = pos => SEL.a && pos >= Math.min(SEL.a, SEL.b || SEL.a) && pos <= Math.max(SEL.a, SEL.b || SEL.a);
  const phOf = pos => (s.phrases || []).findIndex(p => pos >= p.from && pos <= p.to);
  let grid = "", curPh = -2;
  tl.occ.forEach(o => {
    const k = phOf(o.pos);
    if (k !== curPh) { curPh = k; const p = s.phrases[k]; if (k >= 0) grid += `<div class="part"><span>${esc(p.name || "소절 " + (k + 1))} · ${posLabel(s, p.from)}~${posLabel(s, p.to)}마디</span><a class="btn ghost" href="#song/${sid}/sing/${practiceKey(s,k+1)}">${IC.play} ${practiceKey(s,k+1).includes("-")?"두 소절":"한 소절"}</a></div>`; else if (grid) grid += `<div class="part">소절 밖</div>`; }
    const m = lastSt[o.pos], pts = (P[o.pos] || []).map(p => KIND[p.k] || p.k), ly = lyJoin(o.notes.filter(x => !x.tiedInto).map(x => x.lyric));
    grid += mtCell("button", `${!o.sing ? "rest" : ""}${m ? " " + m.st : ""}${inSel(o.pos) ? " pick" : ""}${SEL.a === o.pos && !SEL.b ? " sel" : ""}`,
      `data-act="m-sel" data-sid="${sid}" data-pos="${o.pos}" aria-label="${esc(o.label)}마디${pts.length ? " · " + esc(pts.join(" ")) : ""}${m ? " · " + (m.score ?? "—") + "점" : ""}"`,
      esc(o.label), m ? `${ST_ICON[m.st]} ${m.score ?? "—"}` : "", esc(pts.join(" · ")), !o.sing ? "안 부름" : esc(ly));
  });
  const nRec = takeList(s.id).filter(t => t.res).length;
  return `<div class="btns"><a class="btn${SEL.a ? "" : " pri"} big" href="#song/${sid}/sing/all">${IC.play} 전체 한 번 부르기</a>${(s.phrases || []).length ? `<a class="btn big" href="#song/${sid}/sing/${practiceKey(s,1)}">${practiceKey(s,1).includes("-")?"두 소절씩 연습":"한 소절 연습"}</a>` : ""}${nRec ? `<a class="btn big" href="#log/${sid}">${IC.log} 녹음 기록 ${nRec}</a>` : ""}</div>
    ${rangePicker(s)}
    ${s.mediaRev ? `<div class="btns"><a class="btn" href="#song/${sid}/check/page1">${IC.score} 원본 악보</a><a class="btn" href="#song/${sid}/check">음표 확인</a><a class="btn" href="#settings/habits">내 피드백 기준</a></div>` : ""}
    ${selPanel(s, tl)}
    <section><div class="sec-t">마디 — 부르는 차례</div><div class="mgrid">${grid}</div><p class="limit" style="margin-top:8px">눌러서 고르면 소절 · 포인트를 달아요 · ′ 는 도돌이로 다시 부르는 마디 · 색은 마지막 판정</p></section>
    <div class="group">${stat.join("")}</div>
    ${WT.slot("song-" + s.id, talkCfg(s))}
    <details class="fold"><summary>곡 관리<span class="sum">${s.star ? "★ 내 곡" : "☆ 내 곡 아님"}${habitSongSum(s) ? " · " + habitSongSum(s) : ""} · 악보 확인 · 가사 · 지우기</span></summary><div class="in">${habitSongRow(s)}<div class="btns">
      <button class="btn" data-act="song-star" data-sid="${sid}">${s.star ? "★ 내 곡에서 빼기" : "☆ 내 곡으로"}</button><a class="btn" href="#song/${sid}/check">악보 확인 · 고치기</a><a class="btn" href="#song/${sid}/check/lyrics">가사 붙이기</a><button class="btn" data-act="song-del" data-sid="${sid}">곡 지우기</button></div></div></details>`;
};
const vocalRange = (tl, a, b) => tl.notes.some(n => n.sing && !n.tiedInto && n.pos >= a && n.pos <= b);
const originalRange = (tl, a, b) => !tl.original || tl.original[b] > tl.original[a - 1];
function selPanel(s, tl){
  const sid = esc(s.id);
  if (!SEL.a) return "";
  const a = Math.min(SEL.a, SEL.b || SEL.a), b = Math.max(SEL.a, SEL.b || SEL.a), one = a === b, P = pointsOf(s)[a] || [];
  const o = tl.occ.find(x => x.pos === a), hasOrig = s.original && have("orig:" + s.id) && originalRange(tl, a, b);
  return `<section class="card stack"><div class="row"><b class="lead" style="font-size:16px">${one ? esc(posLabel(s, a)) + "마디" : esc(posLabel(s, a)) + "~" + esc(posLabel(s, b)) + "마디"}</b><span class="sp"></span><button class="iconbtn" data-act="m-unsel" aria-label="고르기 풀기">${IC.x}</button></div>
    ${!vocalRange(tl, a, b) ? `<p class="small">여기에는 새로 부를 음이 없어요. 노래가 있는 마디까지 골라 주세요.</p>` : ""}
    <div class="btns">${vocalRange(tl, a, b) ? `<a class="btn pri" href="#song/${sid}/sing/m${a}-${b}">${IC.play} 이 구간 부르기</a>` : ""}${have("mr:" + s.id) ? `<button class="btn" data-act="mr-range" data-sid="${sid}" data-a="${a}" data-b="${b}">반주</button>` : ""}${hasOrig ? `<button class="btn" data-act="orig-range" data-sid="${sid}" data-a="${a}" data-b="${b}">${IC.play} 원곡</button>` : ""}${vocalRange(tl, a, b) ? `<button class="btn" data-act="m-score" data-sid="${sid}" data-a="${a}" data-b="${b}">${IC.play} 악보 음</button>` : ""}</div>
    ${one ? `<div><div class="sec-t">연습 포인트 ${o && !o.sing ? "— 안 부르는 마디예요" : ""}</div><div class="chips">${Object.keys(KIND).map(k => `<button class="chip" data-act="pt-tog" data-k="${k}" data-sid="${sid}" data-pos="${a}" aria-pressed="${P.some(p => p.k === k)}">${KIND[k]}</button>`).join("")}</div>
      <input class="in" style="margin-top:8px" data-change="pt-text" data-sid="${sid}" data-pos="${a}" value="${esc((P.find(p => p.k === "free") || P[0] || {}).text || "")}" placeholder="메모 (예: ‘딱’마다 짧게)" aria-label="포인트 메모"></div>
      <p class="limit">스타카토 · 강약 · 숨 · 고음은 앱이 재요. 「직접」은 들어 보고 판단하는 메모예요.</p>`
      : `<div class="row"><input class="in" id="ph-name" style="flex:1 1 160px" placeholder="소절 이름 (예: 후렴)" value="소절 ${(s.phrases || []).length + 1}"><button class="btn" data-act="ph-add" data-sid="${sid}" data-a="${a}" data-b="${b}">소절로 저장</button></div>`}
    ${habitRangePanel(s, a, b)}
    ${(s.phrases || []).some(p => p.from === a && p.to === b) ? `<button class="btn" data-act="ph-del" data-sid="${sid}" data-a="${a}" data-b="${b}">이 소절 빼기</button>` : ""}</section>`;
}
ACT["m-sel"] = b => { const pos = +b.dataset.pos; if (!SEL.a || SEL.b) Object.assign(SEL, { a: pos, b: 0 }); else if (pos === SEL.a) SEL.b = pos; else SEL.b = pos; render(); };
ACT["m-unsel"] = () => { SEL.a = SEL.b = 0; render(); };
ACT["pt-tog"] = b => { const s = songOf(b.dataset.sid), pos = b.dataset.pos; s.points = s.points || {}; const P = (s.points[pos] || []).slice(), i = P.findIndex(p => p.k === b.dataset.k);
  if (i >= 0) P.splice(i, 1); else P.push({ k: b.dataset.k, text: "" }); if (P.length) s.points[pos] = P; else delete s.points[pos]; saveSong(s); render(); };
ACT["pt-text"] = b => { const s = songOf(b.dataset.sid), pos = b.dataset.pos; s.points = s.points || {}; const P = (s.points[pos] || []).slice(); let p = P.find(x => x.k === "free");
  if (!p && b.value.trim()) { p = P[0] || { k: "free", text: "" }; if (!P.includes(p)) P.push(p); } if (p) p.text = b.value.trim().slice(0, 80); if (P.length) s.points[pos] = P; saveSong(s); };
ACT["ph-add"] = b => { const s = songOf(b.dataset.sid), a = +b.dataset.a, z = +b.dataset.b, name = (document.getElementById("ph-name").value || "").trim().slice(0, 30);
  s.phrases = (s.phrases || []).filter(p => !(p.from === a && p.to === z)).concat([{ id: "ph" + uid(), name: name || "소절", from: a, to: z }]).sort((x, y) => x.from - y.from); SEL.a = SEL.b = 0; saveSong(s); render(); };
ACT["ph-del"] = b => { const s = songOf(b.dataset.sid); s.phrases = (s.phrases || []).filter(p => !(p.from === +b.dataset.a && p.to === +b.dataset.b)); SEL.a = SEL.b = 0; saveSong(s); render(); };
ACT["song-star"] = b => { const s = songOf(b.dataset.sid); s.star = !s.star; saveSong(s); render(); };
ACT["song-del"] = b => { const s = songOf(b.dataset.sid); if (!LIVE.song || !LIVE.take) { toast("서버 기록을 아직 못 읽었어요 — 연결된 뒤에 지울 수 있어요"); return; } if (!confirm(`「${s.title}」 곡과 녹음 기록 ${takeList(s.id).length}개를 지울까요?`)) return;
  takeList(s.id).forEach(t => { put("vc.take/" + t.id, null); delete TAKES[t.id]; VDB.del("rec:" + t.id); VDB.del("trk:" + t.id); }); put("vc.song/" + s.id, null); delete SONGS[s.id];
  ["mr:", "orig:", "pdf:"].forEach(k => VDB.del(k + s.id)); for (let i = 1; i <= 5; i++) VDB.del(`page:${s.id}:${i}`); go("#songs"); };
ACT["m-score"] = b => {
  const tl = tlOf(songOf(b.dataset.sid)), a = +b.dataset.a, z = +b.dataset.b;
  const sp = VCSONG.span(tl, a, z, 0);
  if (sp) VA.playNotes(sp.pickup.concat(VCSONG.sungNotes(tl, a, z)), sp.anchorMs);
};
const NO_ORIGINAL_BAR = "원곡에서 이 구간은 생략돼 있어요.";
async function playSrc(s, kind, a, z){
  const tl = tlOf(s), clock = VCSONG.sourceClock(s, tl, kind, a);
  if (clock.fileMs(tl.edges[z]) <= clock.fileMs(tl.edges[a - 1])) { toast(NO_ORIGINAL_BAR); return; }
  const [from, to] = cmpRange(s, a, z), pos = Math.max(0,Math.min(clock.fileMs(from), clock.fileMs(tl.edges[a - 1]) - 300));
  cmpOff();
  await VA.playFile(kind + ":" + s.id, pos, clock.fileMs(to), .9);

}
const playOrig = (s, a, z) => playSrc(s, "orig", a, z);
/* ── 같은 자리 바꿔 듣기 — 내 녹음 · 원곡 · 악보 음(· 예전 녹음). 원곡 시각과 MR 시각은 같은 마디 같은 박으로 맞춘다. ── */
const LISTEN_RATES = [0.5, 0.65, 0.75, 0.9, 1];
const CMP = { rate: 1, volume: 100, el: null, k: "", ms0: 0, t0: 0, to: 0, on: false, raf: 0, gen: 0 };
function cmpRange(s, a, z){
  const tl = tlOf(s), sp = VCSONG.span(tl, a, z, 0), oz = VCSONG.occAt(tl, z) || VCSONG.occAt(tl, a);
  return sp ? [sp.anchorMs - 300, oz.startMs + oz.lenMs + 300] : null;
}
/* 비교 위치는 반주 시간으로 저장한다. 원곡에서 생략된 마디는 재생할 때만 건너뛴다. */
function cmpCursor(el){
  if (CMP.on && CMP.el === el) return Math.min(cmpNow(), +el.dataset.to);
  return +(el.dataset.ms ?? el.dataset.from);
}
function cmpSeekBar(start, end, volume = false){
  const duration = Math.round(end) - Math.round(start);
  return `<div class="cmp-seek num"><span class="cmp-elapsed">0:00</span>
    <input type="range" class="cmp-range" min="0" max="${duration}" value="0" step="1" aria-label="재생 위치" aria-valuetext="0:00 / ${mmss(duration)}">
    <span class="cmp-total">${mmss(duration)}</span>
    <select class="cmp-rate" aria-label="듣기 속도" title="음높이 유지 · 녹음은 1배속">${LISTEN_RATES.map(r=>`<option value="${r}"${CMP.rate===r?" selected":""}>${r}×</option>`).join("")}</select>${volume ? `<button class="cmp-volume" data-act="cmp-volume" aria-expanded="false" aria-label="내 녹음 재생 음량">내 음량</button>` : ""}</div>
    ${volume ? `<label class="cmp-gain num" hidden>녹음 음량<input type="range" class="cmp-level" min="0" max="200" step="5" value="${CMP.volume}" aria-label="내 녹음 보정 후 음량"><output>${CMP.volume}%</output></label>` : ""}`;
}
function cmpProgress(el, ms){
  if (pgOwns(el)) pgSync();   /* 내 음정 그래프의 지금 줄 · 구간 따라가기 */
  const range = el.querySelector(".cmp-range"); if (!range) return;
  const elapsed = Math.max(0, Math.round(ms - +el.dataset.from)), t = mmss(elapsed);
  if (!range.dataset.drag) range.value = elapsed;
  const label = el.querySelector(".cmp-elapsed");
  if (label.textContent !== t) { label.textContent = t; range.setAttribute("aria-valuetext", t + " / " + mmss(+range.max)); }
  if (el.id === "sg-foot" && SING.st === "ready") {
    const s = songOf(el.dataset.sid), tl = tlOf(s), sp = { startMs: +el.dataset.from, endMs: +el.dataset.to, anchorMs: +el.dataset.from };
    const orig=(CMP.on && CMP.el===el ? CMP.k : el.dataset.k)==="orig";
    const clock=orig && SING.vocalClock;
    singPaint(s, tl, SING.span || sp, { songMs: ms, displayMs: clock ? clock(ms) : ms, voice: [] });
  }
}
/* 동기화·화면 회전으로 단추가 교체돼도 같은 곡, 구간과 소리만 이어 준다. */
function cmpMatch(old, key){
  if (old.isConnected) return old;
  return [...document.querySelectorAll(".cmp, #sg-foot")].find(e =>
    e.id === old.id && e.classList.contains("dock") === old.classList.contains("dock") &&
    ["sid", "from", "to"].every(k => e.dataset[k] === old.dataset[k]) &&
    (e.id === "sg-foot" ? e.querySelector(`[data-preview="${key}"]`) :
      [...e.querySelectorAll("[data-act=cmp]")].some(b => b.dataset.k === key)));
}
function restoreCursors(old){
  for (const prev of old) {
    const key = prev.dataset.k, el = cmpMatch(prev,key);
    if (!el || !el.querySelector(".cmp-range")) continue;
    el.dataset.ms = cmpCursor(prev); el.dataset.k = key;
    if (CMP.el === prev) CMP.el = el;
    cmpProgress(el, +el.dataset.ms);
    el.querySelectorAll("[data-act=cmp]").forEach(b => {
      b.classList.toggle("on", b.dataset.k === key);
      b.setAttribute("aria-pressed", b.dataset.k === key);
    });
    if (CMP.el === el) cmpPaint();
  }
}
async function cmpPlay(el, k, fromMs){
  const s = songOf(el.dataset.sid), a = +el.dataset.a; if (!s) return;
  let to=+el.dataset.to;
  const loop=el.id==="sg-foot" && SING.clip?.on ? SING.clip : null;
  if (loop) {
    to=loop.b;
    if (fromMs<loop.a || fromMs>=to) fromMs=loop.a;
  }
  if (fromMs >= to) fromMs = +el.dataset.from;
  cmpOff();
  const gen = CMP.gen, hash = location.hash, tl = tlOf(s);
  let clock, pos, player=null;
  if (k === "score") {
    const c = VA.ctx();
    if (c.state !== "running") await c.resume();
    if (gen !== CMP.gen || location.hash !== hash) return;
    el = cmpMatch(el,k); if (!el) return;
    const preview=el.id==="sg-foot";
    const source=preview ? visibleNotes(tl,SING.span,SING.scope,fromMs,to) : tl.notes.filter(x => x.sing && !x.tiedInto && x.startMs + x.durMs > fromMs && x.startMs < to);
    if (loop && !source.length && fromMs>loop.a) return cmpPlay(el,k,loop.a);
    if (preview && !loop) {
      if (!source.length) { delete el.dataset.ms; cmpProgress(el,+el.dataset.from); toast("이 뒤에는 악보 음이 없어요. 처음으로 돌아왔어요."); return; }
      // 처음 듣기는 긴 전주를 건너뛴다. 탐색·전환은 선택한 위치를 유지한다.
      if (fromMs===+el.dataset.from) fromMs=Math.max(fromMs,source[0].startMs-150);
      to=Math.min(to,Math.ceil(Math.max(...source.map(x=>x.startMs+x.durMs)))+150);
    }
    if (loop && !source.length) { toast("이 클립에는 악보 음이 없어요."); return; }
    const N = source.map(x => {
      const startMs = Math.max(x.startMs, fromMs);
      return { ...x, startMs, durMs: Math.min(x.startMs + x.durMs, to) - startMs };
    });
    const at=await VA.playNotes(N,fromMs,CMP.rate,loop ? .008 : .08); if (gen !== CMP.gen || at==null) return; CMP.t0=at;
  } else {
    const rec = k.startsWith("rec:"), t = rec && (reviewCache.get(k.slice(4)) || TAKES[k.slice(4)]);
    if (rec && !t?.rec) { toast(NO_REC); return; }
    if (rec && CMP.volume === 0) { toast("내 음량이 0%예요. 내 음량을 올려 주세요."); return; }
    /* 전체 녹음을 처음 열면 긴 전주 무음 대신 첫 보컬 직전부터. 직접 고른 위치는 유지한다. */
    if (rec && t.scope==="all" && fromMs===0 && el.dataset.ms==null) {
      const first = t.res?.notes?.find(n=>!n.missed && Number.isFinite(n.recMs));
      if (first) fromMs = Math.max(0,first.recMs - t.rec.at + t.rec.fromMs - 400);
    }
    clock = rec ? null : VCSONG.sourceClock(s, tl, k, a);
    if (k === "orig" && tl.original) {
      /* 원곡에 없는 전주를 건너뛸 때도 첫 소절 앞 여유를 선형으로 연결한다.
         눌러 이동하거나 일시 정지 후 이어 들어도 같은 파일 시각이어야 한다. */
      clock = previewClock(clock,+el.dataset.from,tl.edges[a-1]);
    }
    pos = Math.max(0,rec ? t.rec.at + fromMs - t.rec.fromMs : clock.fileMs(fromMs));
    const end = rec ? t.rec.at + to - t.rec.fromMs : clock.fileMs(to);
    if (end <= pos) { toast(k === "orig" ? NO_ORIGINAL_BAR : "이 위치에서 들을 소리가 없어요"); return; }
    const key = rec ? k : k + ":" + s.id;
    CMP.pending=gen;
    const button=el.querySelector(k==="orig" && el.id==="sg-foot" ? "[data-act=orig-first]" : k==="mr" ? "[data-act=preview-mr]" : "[data-act=cmp-go]");
    const html=button?.dataset.idleHtml || button?.innerHTML;
    if (button) { button.dataset.job=gen; button.dataset.idleHtml=html; button.setAttribute("aria-busy","true"); button.textContent="…"; }
    try {
      player = await VA.playFile(key,pos,end,k==="mr" ? prefOf().mrVol : 1,CMP.volume,CMP.rate);
    } finally {
      if (CMP.pending===gen) CMP.pending=0;
      if (button && button.dataset.job===String(gen)) {
        button.removeAttribute("aria-busy"); button.innerHTML=html; delete button.dataset.job; delete button.dataset.idleHtml;
      }
    }
    if (!player || gen !== CMP.gen || location.hash!==hash) return;
    // 파일을 불러오는 동안 선택이 바뀔 수 있다.
    if (player.playbackRate!==CMP.rate) player.playbackRate=CMP.rate;
    el = cmpMatch(el,k); if (!el) { VA.stopClip(); return; }
  }
  el.dataset.k = k; el.dataset.ms = fromMs;
  Object.assign(CMP, { el, k, player, playRate:CMP.rate, ms0: fromMs, to, on: true, hash: location.hash, clock, pos, sync: (CMP.sync || 0) + 1 }); cmpPaint(); CMP.raf = requestAnimationFrame(cmpTick);
  metroSync(true);
}
function previewClock(clock,from,beat){
  const fileBeat=clock.fileMs(beat), lead=beat-from;
  if (lead<=0 || lead>12000 || fileBeat<lead || clock.fileMs(from)<fileBeat-1) return clock;
  return {
    fileMs:ms=>ms<beat ? fileBeat + ms-beat : clock.fileMs(ms),
    songMs:ms=>ms<fileBeat ? beat + ms-fileBeat : clock.songMs(ms)
  };
}
function cmpNow(){
  if (CMP.player) {
    const ms = CMP.player.currentTime*1000;
    return Math.max(CMP.ms0,CMP.clock ? CMP.clock.songMs(ms) : CMP.ms0+ms-CMP.pos);
  }
  const elapsed = Math.max(0, VA.outputTime(VA.ctx()) - CMP.t0) * 1000 * CMP.playRate;
  return CMP.clock ? Math.max(CMP.ms0, CMP.clock.songMs(CMP.pos + elapsed)) : CMP.ms0 + elapsed;
}
function cmpOff(){
  if (CMP.on) CMP.el.dataset.ms = cmpCursor(CMP.el);
  CMP.gen++; CMP.on = false; CMP.player = null; cancelAnimationFrame(CMP.raf); VA.stopClip(); cmpPaint();
}
function cmpTick(){
  if (!CMP.on) return;
  if (location.hash !== CMP.hash) { cmpOff(); return; }
  if (CMP.player?.ended || cmpNow()>=CMP.to || (CMP.player?.paused && CMP.to-cmpNow()<40)) {
    const el=CMP.el;
    if (el.id==="sg-foot" && SING.clip.on && SING.st==="ready" && el.isConnected){
      const a=SING.clip.a, player=CMP.player;
      if (player && !player.paused && !player.ended){
        CMP.ms0=a; CMP.sync=(CMP.sync||0)+1; player.currentTime=CMP.clock.fileMs(a)/1000;
        VA.metroTick?.();   /* 메트로놈을 A 에서 바로 다시 맞춘다 — 다음 25ms 틱이 늦어도 A 의 첫 박을 버리지 않게 */
        cmpProgress(el,a); CMP.raf=requestAnimationFrame(cmpTick);
      } else cmpPlay(el,CMP.k,a).catch(err=>toast(err.message));
      return;
    }
    cmpOff();
    delete el.dataset.ms; cmpProgress(el,+el.dataset.from);
    return;
  }
  if (CMP.player?.paused) { cmpOff(); return; }
  /* 피드백 동기화로 같은 화면을 다시 그려도 재생 위치를 잃지 않는다. */
  if (!CMP.el.isConnected) {
    const el = cmpMatch(CMP.el, CMP.k);
    if (!el) { cmpOff(); return; }
    CMP.el = el; el.dataset.k = CMP.k; cmpPaint();
  } else cmpPaint(true);
  CMP.raf = requestAnimationFrame(cmpTick);
}
function cmpPaint(onlyNow){
  const el = CMP.el; if (!el?.isConnected) return; const s = songOf(el.dataset.sid), on = CMP.on;
  const ms = cmpCursor(el), o = on && s ? tlOf(s).occ.find(x => ms >= x.startMs && ms < x.startMs + x.lenMs) : null;
  cmpProgress(el, ms);
  const clock = on ? `${mmss(Math.max(0, ms - +el.dataset.from))} / ${mmss(+el.dataset.to - +el.dataset.from)}` : "";
  const nowEl = el.querySelector(".cmp-now"); if (nowEl) nowEl.textContent = o ? o.label + "마디" : el.dataset.idle || "";
  el.querySelectorAll(".cmp-t").forEach(e => { const t = on && e.parentNode.dataset.k === CMP.k ? clock : ""; if (e.textContent !== t) e.textContent = t; });
  document.querySelectorAll("#view .mgrid .mt[data-pos]").forEach(e => e.classList.toggle("now", !!o && el.classList.contains("dock") && +e.dataset.pos === o.pos));
  if (onlyNow) return;
  el.querySelectorAll("[data-act='cmp']").forEach(b => { const p = b.dataset.k === (on ? CMP.k : el.dataset.k); b.setAttribute("aria-pressed", p); b.classList.toggle("on", p); });
  const go = el.querySelector("[data-act='cmp-go']"); if (go) { go.innerHTML = on ? '<svg viewBox="0 0 24 24" class="ic" fill="currentColor" aria-hidden="true"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>' : IC.play; go.setAttribute("aria-label", on ? "일시 정지" : "듣기"); }
  el.querySelectorAll("[data-preview]").forEach(b=>{
    const active=on && CMP.k===b.dataset.preview;
    b.setAttribute("aria-pressed",String(active));
    b.innerHTML=(active?IC.stop:IC.play)+" "+b.dataset.title+(active?" 멈춤":" 듣기");
  });
}
/* ── 메트로놈 — 부르기 화면에서 켜고 끈다(기본 꺼짐 · 이 기기에 기억). 미리듣기는 지금 듣는 소리(원곡 · 반주 · 악보 음)의 실제 재생 위치와 배속을 따라가고,
   녹음은 반주 시간표대로 VA.run 이 예약한다. 박 자리는 VCSONG.beatGrid(부분 마디 · 박자 바뀜 포함), 첫 박은 높은 소리.
   fresh = 재생을 막 시작함 — 시작 자리(CMP.ms0)에서 맞춘다. 반복 A 로 돌아갈 때마다 CMP.sync 가 올라 그 자리에서 다시 맞춘다.
   재생 중 켜면(fresh 아님) 지금 자리 다음 박부터. ── */
const metroOn = () => lsGet("vc.metro", false) === true;
function metroSync(fresh){
  const el = CMP.el;
  if (!metroOn() || !CMP.on || el?.id !== "sg-foot" || CMP.k.startsWith("rec:")) { if (!VA.busy()) VA.metroOff(); return; }
  const s = songOf(el.dataset.sid); if (!s) return;
  const tl = tlOf(s), gen = CMP.gen, hash = CMP.hash, c = VA.ctx(), clock = CMP.clock;
  /* 원곡에 없는 마디(전주 · 간주 생략)는 파일 시각 길이가 0 — 그 박은 내지 않는다 */
  const beats = VCSONG.beatGrid(s, tl, +el.dataset.from, +el.dataset.to).filter(b => {
    if (!clock) return true;
    const o = VCSONG.occAt(tl, b.pos);
    return !o || clock.fileMs(o.startMs + o.lenMs) - clock.fileMs(o.startMs) > 1;
  });
  VA.metroFollow({ beats, syncId: fresh ? undefined : CMP.sync, map: () => {
    if (!CMP.on || CMP.gen !== gen || location.hash !== hash) return null;
    const p = CMP.player, sync = CMP.ms0, syncId = CMP.sync;
    if (!p) return { songMs: cmpNow(), rate: CMP.playRate, end: CMP.to, sync, syncId, toCtx: ms => CMP.t0 + (ms - CMP.ms0) / 1000 / CMP.playRate };
    if (p.paused) return null;
    const rate = p.playbackRate || 1, fileNow = p.currentTime * 1000, base = VA.outputTime(c);
    const file = ms => clock ? clock.fileMs(ms) : CMP.pos + ms - CMP.ms0;
    return { songMs: clock ? clock.songMs(fileNow) : CMP.ms0 + fileNow - CMP.pos, rate, end: CMP.to, sync, syncId, toCtx: ms => base + (file(ms) - fileNow) / 1000 / rate };
  } });
}
const metroBtn = () => { const on = metroOn();
  return `<button type="button" class="btn sg-metro-btn${on ? " on" : ""}" data-act="sg-metro" aria-pressed="${on}" title="메트로놈 ${on ? "켜짐" : "꺼짐"} · 첫 박은 높은 소리">${IC.metro}<span>메트로놈</span></button>`; };
ACT["sg-metro"] = () => {
  const on = !metroOn(); lsPut("vc.metro", on);
  if (on) VA.ctx();   /* 누른 순간 소리 시계를 깨운다(iOS는 누름 안에서만 열림) */
  document.querySelectorAll("[data-act=sg-metro]").forEach(b => { b.outerHTML = metroBtn(); });
  if (VA.busy()) VA.setMetro(on);
  else if (on) metroSync(); else VA.metroOff();
  toast(on ? "메트로놈 켬 — 첫 박은 높은 소리예요" : "메트로놈 끔");
};
ACT.cmp = b => {
  const el = b.closest("[data-from]"), k = b.dataset.k;
  CMP.pick = k.startsWith("rec:") ? "" : k; cmpHint(el, null);
  return cmpPlay(el, k, cmpCursor(el));
};
ACT["cmp-go"] = b => { const el = b.closest("[data-from]"); if (CMP.on && CMP.el === el) cmpOff(); else return cmpPlay(el, el.dataset.k, cmpCursor(el)); };
ACT["cmp-volume"] = b => {
  const row = b.closest(".cmp").querySelector(".cmp-gain");
  row.hidden = !row.hidden; b.setAttribute("aria-expanded", String(!row.hidden));
};
function updateRecVolume(){
  document.querySelectorAll(".cmp-gain").forEach(el => { el.querySelector("input").value = CMP.volume; el.querySelector("output").textContent = CMP.volume + "%"; });
}
const MR_PRESETS = [100, 150, 200, 250];
function volControls(o = {}){
  const P = prefOf(), mr = Math.round(P.mrVol * 100), gd = Math.round(P.guideVol * 100);
  return `<div class="vol-box${o.compact ? " compact" : ""}">
    <label class="vol-row num"><span>반주(MR)</span><input type="range" class="vol-range" data-vol="mrVol" min="0" max="300" step="10" value="${mr}" aria-label="녹음 반주 음량"><output data-vol-out="mrVol">${mr}%</output></label>
    <div class="chips vol-presets" role="group" aria-label="반주 음량 빠른 선택">${MR_PRESETS.map(v => `<button type="button" class="chip" data-act="vol-preset" data-v="${v}" aria-pressed="${mr === v}">${v}%</button>`).join("")}</div>
    <label class="vol-row num"><span>악보 음</span><input type="range" class="vol-range" data-vol="guideVol" min="0" max="200" step="10" value="${gd}" aria-label="악보 음 음량"><output data-vol-out="guideVol">${gd}%</output></label>
    ${o.note ? `<p class="limit">${esc(o.note)}</p>` : ""}</div>`;
}
function syncVolUI(){
  const P = prefOf(), mr = Math.round(P.mrVol * 100), gd = Math.round(P.guideVol * 100);
  document.querySelectorAll('input[data-vol="mrVol"]').forEach(el => { el.value = mr; });
  document.querySelectorAll('output[data-vol-out="mrVol"]').forEach(el => { el.textContent = mr + "%"; });
  document.querySelectorAll('input[data-vol="guideVol"]').forEach(el => { el.value = gd; });
  document.querySelectorAll('output[data-vol-out="guideVol"]').forEach(el => { el.textContent = gd + "%"; });
  document.querySelectorAll('[data-act="vol-preset"]').forEach(b => { b.setAttribute("aria-pressed", String(+b.dataset.v === mr)); });
  document.querySelectorAll('[data-act="sg-vol"]').forEach(b => { b.setAttribute("aria-label", `반주 음량 ${mr}% · 악보 음 ${gd}% 조절`); });
}
ACT["vol-preset"] = b => { setVol({ mrVol: +b.dataset.v / 100 }, true); syncVolUI(); };
ACT["sg-vol"] = b => {
  const p = document.getElementById("sg-vol-panel"); if (!p) return;
  p.hidden = !p.hidden; b.setAttribute("aria-expanded", String(!p.hidden));
  b.classList.toggle("on", !p.hidden);
};
document.addEventListener("change", e=>{
  if (e.target.matches?.(".vol-range")) {
    setVol({ [e.target.dataset.vol]: +e.target.value / 100 }, true); syncVolUI(); return;
  }
  if (e.target.matches?.(".cmp-rate")) {
    const rate=Number(e.target.value);
    if (!LISTEN_RATES.includes(rate) || CMP.rate===rate) return;
    CMP.rate=rate;
    document.querySelectorAll(".cmp-rate").forEach(select=>select.value=String(rate));
    if (!CMP.on) return;
    if (CMP.player) CMP.player.playbackRate=rate;
    else cmpPlay(CMP.el,CMP.k,cmpCursor(CMP.el)).catch(err=>toast(err.message));
    return;
  }
  if (e.target.matches?.(".cmp-level") && CMP.volume && CMP.on && CMP.k.startsWith("rec:"))
    cmpPlay(CMP.el,CMP.k,cmpCursor(CMP.el)).catch(err=>toast(err.message));
});
function cmpDrag(range){
  if (range.dataset.drag) return;
  const el = range.closest("[data-from]"), resume = CMP.on && CMP.el === el;
  range.dataset.drag = resume ? "play" : "pause";
  const ms = +el.dataset.from + +range.value;
  cmpOff(); el.dataset.ms = ms;
}
function cmpDrop(range){
  if (!range.dataset.drag) return;
  const el = range.closest("[data-from]"), resume = range.dataset.drag === "play";
  delete range.dataset.drag;
  const ms = +el.dataset.from + +range.value;
  el.dataset.ms = ms; cmpProgress(el, ms);
  if (resume && ms < +el.dataset.to) cmpPlay(el, el.dataset.k, ms).catch(() => toast("재생 위치를 옮기지 못했어요"));
}
document.addEventListener("input", e => {
  const r = e.target;
  if (r.matches?.(".vol-range")) {
    setVol({ [r.dataset.vol]: +r.value / 100 }, false); syncVolUI();
  } else if (r.matches?.(".cmp-level")) {
    CMP.volume = +r.value; updateRecVolume();
    if (CMP.player && CMP.k.startsWith("rec:")) CMP.player.muted = CMP.volume === 0;
  } else if (r.matches?.(".cmp-range")) {
    cmpDrag(r);
    const el = r.closest("[data-from]"), ms = +el.dataset.from + +r.value;
    el.dataset.ms = ms; cmpProgress(el, ms);
  }
});
document.addEventListener("keydown", e => {
  const r = e.target;
  if (!r.matches?.(".cmp-range") || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  e.preventDefault(); cmpDrag(r);
  r.value = +r.value + (e.key === "ArrowLeft" ? -1 : 1) * Math.min(5000, Math.round(+r.max / 10));
  cmpDrop(r);
});
["change", "pointerup", "pointercancel", "blur"].forEach(event => document.addEventListener(event, e => {
  if (e.target.matches?.(".cmp-range")) cmpDrop(e.target);
}, true));
/* 없는 칸을 누르면 — 왜 없는지 한 줄 + 갈 곳(원곡이면 곡의 원곡 칸). 다시 누르거나 다른 칸을 고르면 닫힌다. 다시 그리지 않는다(듣던 소리가 안 끊기게) */
function cmpHint(el, b){
  const h = el && el.querySelector(".cmp-hint"); if (!h) return;
  const open = !!b && !(!h.hidden && h.dataset.k === b.dataset.k);
  el.querySelectorAll("[data-act='cmp-miss']").forEach(x => x.setAttribute("aria-expanded", String(open && x === b)));
  h.hidden = !open; if (!open) return;
  h.dataset.k = b.dataset.k; h.innerHTML = `<span>${esc(b.dataset.msg)}</span>${b.dataset.href ? `<a class="btn" href="${esc(b.dataset.href)}">${esc(b.dataset.go)}</a>` : ""}`;
}
ACT["cmp-miss"] = b => cmpHint(b.closest(".cmp"), b);
/* 고르기 줄 — opts = [[키, 이름, 없을 때 안내]]. 「원곡」은 늘 한 칸: 없으면 그 칸이 「＋ 넣기」가 되고, 누르면 안내 + 곡의 원곡 칸으로(줄을 따로 두지 않는다).
   cls "dock"(판정 화면 아래 붙는 줄)은 제목 없이 탐색 줄과 소리 전환 단추만 둔다. */
function cmpBar(s, { a, z, opts, k, cls = "", title = "같은 자리 바꿔 듣기", from, to, note = "", whole = false }){
  const R = from != null ? [from, to] : cmpRange(s, a, z); if (!R) return ""; const sid = esc(s.id), dock = /(^| )dock( |$)/.test(cls);
  const takeKey = (dock || whole) && opts.find(([key]) => key.startsWith("rec:")), take = takeKey && TAKES[takeKey[0].slice(4)];
  if (take?.scope === "all") {
    R[0] = 0;
    R[1] = take.rec?.endMs ?? (take.stopped ? R[1] : tlOf(s).totalMs);
    a = 1;
  } else if (take?.rec?.endMs > R[0]) R[1] = Math.min(R[1], take.rec.endMs);
  const hasOrig = s.original && have("orig:" + s.id);
  const original = tlOf(s).original;
  const O = opts.map(([key, n, miss]) => key === "orig" && hasOrig && original && original[a - 1] === original[z]
    ? { key, n, miss: NO_ORIGINAL_BAR, tag: "생략" }
    : key !== "orig" || hasOrig ? { key, n, miss: miss || "", tag: "없음" }
    : !s.original ? { key, n, miss: "원곡이 아직 없어요 — 넣으면 같은 자리를 원곡과 바꿔 들어요.", href: `#song/${s.id}/check/orig`, go: "원곡 넣기", tag: "＋ 넣기" }
    : { key, n, miss: "원곡 파일이 이 기기에 없어요 — 원곡 칸에서 다시 넣으면 들을 수 있어요.", href: `#song/${s.id}/check/orig`, go: "원곡 다시 넣기", tag: "없음" });
  O.forEach(o=>{ if(o.miss && o.key.startsWith("rec:")){
    const t = TAKES[o.key.slice(4)];
    o.tag=t?.rec?.saveFailed ? "저장 실패" : t?.dev===DEV ? "파일 없음" : "다른 기기";
    if (t?.dev===DEV && !t.rec?.saveFailed) o.miss="녹음 파일을 이 브라우저에서 찾지 못했어요. 판정 기록은 남아 있어요.";
  }});
  const live = O.filter(o => !o.miss); if (!live.length) return "";
  const idle = `${live.length}가지`, sel = live.some(o => o.key === k) ? k : live[0].key;
  const btn = o => o.miss ? `<button class="miss" data-act="cmp-miss" data-k="${esc(o.key)}" data-msg="${esc(o.miss)}"${o.href ? ` data-href="${esc(o.href)}" data-go="${esc(o.go)}"` : ""} aria-expanded="false" aria-label="${esc(o.n)} — 없음 · 누르면 안내">${esc(o.n)}<span class="cmp-tag">${esc(o.tag)}</span></button>`
    : `<button data-act="cmp" data-k="${esc(o.key)}" aria-pressed="${o.key === sel}" class="${o.key === sel ? "on" : ""}">${esc(o.n)}<span class="cmp-t num vh"></span></button>`;
  return `<div class="cmp ${cls}" data-sid="${sid}" data-a="${a}" data-from="${Math.round(R[0])}" data-to="${Math.round(R[1])}" data-k="${esc(sel)}" data-idle="${esc(idle)}">
    ${dock ? "" : `<div class="cmp-h"><b>${esc(title)}</b><span class="tiny muted num cmp-now">${esc(idle)}</span></div>`}
    ${cmpSeekBar(R[0], R[1], live.some(o => o.key.startsWith("rec:")))}
    <div class="cmp-row"><div class="seg" role="group" aria-label="${esc(title)}">${O.map(btn).join("")}</div>
      <button class="iconbtn pri" data-act="cmp-go" aria-label="듣기">${IC.play}</button></div>
    ${O.some(o => o.miss) ? `<p class="cmp-hint" role="status" hidden></p>` : ""}${note ? `<p class="limit">${note}</p>` : ""}</div>`;
}
const NO_REC = "이곳에는 점수만 있어요. 녹음했던 기기에서 같은 앱이나 브라우저로 열어 주세요.";
ACT["orig-first"] = ACT["preview-mr"] = ACT["preview-score"] = b => {
  const el = document.getElementById("sg-foot"), k = b.dataset.preview;
  if (SING.starting || SING.st !== "ready") return;
  if (CMP.on && CMP.el === el && CMP.k === k) cmpOff(); else { if (metroOn()) VA.ctx(); return cmpPlay(el, k, cmpCursor(el)); }
};
ACT["mr-range"] = b => playSrc(songOf(b.dataset.sid), "mr", +b.dataset.a, +b.dataset.b);
ACT["orig-range"] = b => playOrig(songOf(b.dataset.sid), +b.dataset.a, +b.dataset.b);
ACT["orig-phrase"] = b => { const s = songOf(b.dataset.sid), p = s.phrases[+b.dataset.p - 1]; if (p) playSrc(s, b.dataset.k || "orig", p.from, p.to); };

/* ── 부르기 #song/<id>/sing/<범위> — 일하는 화면(탭 숨김). 시작 전 · 부르는 중 · 재는 중 ── */
const SING = { st: "ready", key: "", mode: "", guide: false, reps: 0 };
VIEWS.sing = r => {
  const s = songOf(r.sid); if (!s) return notFound();
  const sc = scopeOf(s, r.scope); if (!sc || !hasNotes(s)) { head({ title: "부르기", back: ["#song/" + r.sid, s.title] }); return `<div class="card stack"><p class="lead">이 구간을 못 찾았어요</p><a class="btn" href="#song/${esc(s.id)}">곡으로</a></div>`; }
  const P = prefOf(), sid = esc(s.id), hasMr = !!s.mr && have("mr:" + s.id), hasOrig = s.original && have("orig:" + s.id);
  const key = s.id + "|" + sc.key;
  if (SING.key !== key) Object.assign(SING, { key, clip:{on:false}, st: "ready", mode: hasMr ? "mr" : "guide", guide: false, manual: false, reps: sc.kind === "all" || sc.idx ? 1 : P.reps, rep: 0, log: [] });
  /* 링크로 바로 열면 파일 목록이 곡보다 늦게 온다. 직접 고른 반주 방식은 그대로 둔다. */
  if (SING.st === "ready" && !SING.manual) SING.mode = hasMr ? "mr" : "guide";
  if (!hasMr && SING.mode === "mr") { SING.mode = "guide"; SING.manual = false; }
  head({ title: sc.label, sub: `${SING.mode === "mr" ? "MR" : SING.mode === "guide" ? "악보 음 반주" : "딸깍만"} · 화면 자동 동기화 · ♩=${s.bpm}`, back: ["#song/" + s.id, s.title] });
  const tl = tlOf(s), sp = VCSONG.span(tl, sc.kind === "all" ? sc.first : sc.from, sc.to, sc.kind === "all" ? "all" : P.preBars);
  if (!vocalRange(tl, sc.from, sc.to)) return `<section class="card stack"><b>이 구간에는 새로 부를 음이 없어요</b><p>노래가 있는 마디까지 골라 주세요.</p><a class="btn pri" href="#song/${sid}">마디 고르기</a></section>`;
  const L = lastTake(s.id, sc.key), ch = L && L.fb && L.fb.data && L.fb.data.change, anyTake = takeList(s.id).some(t => t.res);
  const LV = L && viewOf(L), occ = tl.occ.filter(o => o.pos >= sc.from && o.pos <= sc.to), LM = {}; ((LV && LV.res && LV.res.measures) || []).forEach(m => { if (!m.empty) LM[m.pos] = m; });
  const P2 = pointsOf(s);
  loadStudy(s); loadVocalRef(s);
  SING.vocalClock=vocalClock(tl,vocalRefs.get(refKey(s)));
  if (SING.clip.a<Math.round(sp.startMs) || SING.clip.b>Math.round(sp.endMs)) SING.clip={on:false};
  SING.rests=practiceRests(tl,sc,sp); SING.span=sp; SING.scope=sc; SING.lines = singLines(s, tl, sp, sc); KARA.i = -2;
  const words=SING.lines.flatMap(l=>l.words.flat());
  SING.cues=words.length && words.every(n=>n.timed) ? words : null;
  if (SING.cues) {
    const first=words[0],last=words[words.length-1];
    for (const r of SING.rests) {
      if (r.label==="전주" || r.label==="준비") r.to=first.startMs;
      if (r.label==="후주" || r.label==="마무리") r.from=last.startMs+last.durMs;
    }
  }
  /* 넓은 화면 오른쪽 — 시작 전: 지난번 이 구간 마디 판정. 부르는 동안: 「지금까지 마디」(지나간 마디가 칠해지고, 판정 색은 한 번 끝날 때마다 — singPaint) */
  const lastGrid = `<div class="sg-last"><div class="sec-t"><span id="sg-last-t">${L ? "지난번 마디 판정" : "이 구간 마디"}</span><span class="tiny num" id="sg-last-d">${LV && LV.res && !LV.res.silent ? `${md(L.at)} ${hm(L.at)} · ${LV.res.total ?? "—"}점` : ""}</span></div>
    <div class="mgrid four" id="sg-grid">${occ.map(o => { const m = LM[o.pos], pts = (P2[o.pos] || []).map(p => KIND[p.k] || p.k).join(" · ");
      return mtCell("div", `${!o.sing ? "rest" : ""}${m ? " " + m.st : ""}`, `data-pos="${o.pos}" data-end="${Math.round(o.startMs + o.lenMs)}"`, esc(o.label), m ? `${ST_ICON[m.st]} ${m.score ?? "—"}` : " ", esc(pts), !o.sing ? "안 부름" : esc(lyJoin(o.notes.filter(x => !x.tiedInto).map(x => x.lyric)))); }).join("")}</div>
    <p class="limit" id="sg-last-n" style="margin-top:8px">${L ? "이번 판정은 멈춘 뒤에 나와요 — 마디마다 근거와 코치 피드백까지." : "판정은 멈춘 뒤에 나와요 — 마디마다 근거와 코치 피드백까지."}</p></div>`;
  const pre = sc.kind === "all" ? "" : `<details class="fold"><summary>앞 여유<span class="sum">${preName(P.preBars)} — 지금 ${sp.preBars}마디(${((sp.anchorMs - sp.startMs) / 1000).toFixed(1)}초)부터 반주${sp.pickup.length ? " · 못갖춘 음 ‘" + esc(sp.pickup.map(x => x.lyric).join(" ")) + "’ 포함" : ""} · 뒤 반 마디 더 녹음</span></summary><div class="in">
      <div class="chips">${["auto", 0, 1, 2].map(v => `<button class="chip" data-act="pre-set" data-v="${v}" aria-pressed="${P.preBars === v}">${preName(v)}</button>`).join("")}</div>
      <p class="limit">고른 구간보다 앞에서 반주와 녹음을 시작해요. 앞 여유에서 부른 건 판정에 안 넣어요. 자동 = 1마디 이상 · 4초 이상.</p></div></details>`;
  return `<div class="singgrid"><div class="sing-main stack">
      ${phraseChoices(s,sc)}
      <div class="sg-top"><div class="row tiny muted num"><span id="sg-pos">${esc(posLabel(s, sc.from))}~${esc(posLabel(s, sc.to))}마디 · ${occ.length}마디</span><span class="sp"></span><span id="sg-time">0:00 / ${mmss(sp.endMs - sp.startMs)}</span></div>
        <div class="mstrip" id="sg-strip" aria-label="마디 진행">${occ.map(o => `<i data-pos="${o.pos}"></i>`).join("")}</div></div>
      <div class="lane-box"><canvas class="lane" id="sg-lane" aria-label="음정 길 — 악보 음 막대와 내 목소리 선"></canvas><div id="sg-rest" hidden></div><p class="wait" id="sg-count" aria-live="polite"></p><div class="cue" id="sg-cue" hidden></div></div>
      <div class="sg-clips" ${SING.st==="ready"?"":"hidden"}><div id="sg-clip" role="group" aria-label="반복 클립">${clipControls()}</div><div class="tiny muted">음표를 밀어 이동하고 A와 B를 찍어 반복하세요</div></div>
      <div class="kara" id="sg-kara" aria-live="off"><p class="now"></p><p class="next"></p></div>
      <details id="sg-study" hidden></details>
    </div><aside class="sing-side stack">
      ${ch ? `<div class="mark sm" id="sg-mark"><b>이번에 바꿀 한 가지</b><p>${esc(ch.text || "")}</p></div>` : ""}
      ${habitSingLine(s)}
      ${lastGrid}
      <div id="sg-opts" class="stack">
        ${s.mediaRev || anyTake ? `<div class="btns">${s.mediaRev ? `<a class="btn" href="#song/${sid}/check/page${s.measures[tl.occ[sc.from-1]?.i]?.box?.[0] || 1}">원본 악보</a>` : ""}${anyTake ? `<a class="btn" href="#log/${sid}${L ? "/t/" + esc(L.id) : ""}">${IC.log} 녹음 기록 · 음정 그래프</a>` : ""}</div>` : ""}
        <div><div class="sec-t">반주</div><div class="chips">
          ${hasMr ? `<button class="chip" data-act="sg-mode" data-v="mr" aria-pressed="${SING.mode === "mr"}">MR</button>` : ""}
          <button class="chip" data-act="sg-mode" data-v="guide" aria-pressed="${SING.mode === "guide"}">악보 음</button>
          <button class="chip" data-act="sg-mode" data-v="none" aria-pressed="${SING.mode === "none"}">딸깍만</button>
          ${hasMr ? `<button class="chip" data-act="sg-guide" aria-pressed="${SING.guide}">+ 악보 음 작게</button>` : ""}</div>
          ${!s.mr ? `<p class="limit" style="margin-top:6px">MR 이 없어요 — <a href="#song/${sid}/check/mr">MR 넣기</a></p>` : !hasMr ? `<p class="limit" style="margin-top:6px">MR 은 넣은 기기에만 있어요(2단계에서 기기 사이 옮김).</p>` : !s.mr.set ? `<p class="limit" style="margin-top:6px">MR 1마디 자리를 아직 귀로 확인 안 했어요 — <a href="#song/${sid}/check/mr">맞추기</a></p>` : ""}</div>
        <div><div class="sec-t">반주 · 음량</div>${volControls({ note: "녹음할 때 반주가 작으면 150~250%로 올려 보세요. 녹음 중에도 아래 🔊 단추로 바로 조절돼요." })}</div>
        ${sc.kind !== "all" ? `<div><div class="sec-t">반복</div><div class="chips">${[1, 3, 5].map(n => `<button class="chip" data-act="sg-reps" data-v="${n}" aria-pressed="${SING.reps === n}">${n}번</button>`).join("")}</div></div>` : ""}
        ${pre}
        <div class="legend"><span><i class="t"></i>악보 음</span><span><i class="v"></i>내 목소리</span><span>파란 칸 = 연습 포인트 · 한 마디 앞에서 알려 줘요</span></div>
        <p class="limit">헤드폰을 쓰면 MR 이 녹음에 안 섞여 판정이 정확해요.</p>
      </div>
    </aside></div>`;
};
SHEET.sing = r => { const s = songOf(r.sid), sc = s && scopeOf(s, r.scope); if (!sc || !hasNotes(s)) return "";
  /* 원곡 먼저 듣기 — 부르기와 같은 앞 여유 · 같은 끝으로. 부르는 중엔 단추 줄이 바뀌어 숨는다 */
  if (!vocalRange(tlOf(s), sc.from, sc.to)) return "";
  if (mediaPending(s) && (!mediaErrors.has(s.id) || (s.mr?.source?.type === "private" && !have("mr:" + s.id)))) return "";
  const tl = tlOf(s), sp = VCSONG.span(tl, sc.kind === "all" ? sc.first : sc.from, sc.to, sc.kind === "all" ? "all" : prefOf().preBars), hasOrig = s.original && have("orig:" + s.id) && originalRange(tl, sc.from, sc.to), ready = SING.st === "ready";
  const hasMr = s.mr && have("mr:" + s.id);
  const listen=(k,act,title)=>`<button class="btn" data-act="${act}" data-preview="${k}" data-title="${title}" aria-pressed="false">${IC.play} ${title} 듣기</button>`;
  return `<div class="foot" id="sg-foot" data-sid="${esc(s.id)}" data-a="${sc.kind === "all" ? sc.first : sc.from}" data-from="${Math.round(sp.startMs)}" data-to="${Math.round(sp.endMs)}" data-k="${hasMr ? "mr" : hasOrig ? "orig" : "score"}">
    ${ready ? `<div class="sg-preview" role="group" aria-label="녹음 전 미리 듣기">${hasOrig?listen("orig","orig-first","원곡"):""}${hasMr?listen("mr","preview-mr","반주"):""}${listen("score","preview-score","악보 음만")}</div>` : ""}
    <div class="sg-vol-panel" id="sg-vol-panel" hidden>${volControls({ compact: true, note: "녹음 중에도 바로 조절돼요 · 100% 넘겨도 찢어짐 방지" })}</div>
    <div class="row" id="sg-status"${ready && (hasMr || hasOrig) && (hasOrig || !originalRange(tl, sc.from, sc.to)) ? " hidden" : ""}><span id="sg-rec" class="tiny muted">${ready ? "시작하면 녹음해요" : ""}</span><span class="sp"></span>${ready && !hasOrig && originalRange(tl, sc.from, sc.to) ? `<a class="tiny" href="#song/${esc(s.id)}/check/orig">${s.original ? "원곡 다시 넣기" : "원곡 넣기"}</a>` : ""}<span id="sg-rep" class="tiny muted num"></span></div>
    <div class="btns" id="sg-btns">${ready ? `${cmpSeekBar(sp.startMs,sp.endMs)}${metroBtn()}<button type="button" class="iconbtn sg-vol-btn" data-act="sg-vol" aria-expanded="false" aria-label="반주 음량 ${Math.round(prefOf().mrVol * 100)}% · 악보 음 ${Math.round(prefOf().guideVol * 100)}% 조절">${IC.vol}</button><button class="btn pri big" data-act="sg-start" data-sid="${esc(s.id)}" data-scope="${esc(sc.key)}"><span class="rec-dot" aria-hidden="true"></span> 녹음 시작${SING.reps > 1 ? " · " + SING.reps + "번" : ""}</button>` : ""}</div></div>`; };
/* 음정 길 높이 — 화면 높이에 맞춰 한 화면에. 넓은 화면은 가사까지 차도록 크게(320~620), 폰은 300 안팎(160~300 · 키 작은 폰은 120까지 줄여 가사가 바닥 단추에 덜 가리게)으로 두고
   그 아래 가사 두 줄 + 노란 「바꿀 한 가지」까지 시작 단추 위에 보이게 (전엔 폰 375px 에 거의 빈 칸 — 노란 칸이 화면 밖) */
function fitLane(){ const cv = document.getElementById("sg-lane"); if (!cv) return; const wide = window.innerWidth >= 1024;
  const foot = document.getElementById("sg-foot"), end = document.querySelector("#sg-study:not([hidden])") || (!wide && document.getElementById("sg-mark")) || document.getElementById("sg-kara");
  const top = cv.getBoundingClientRect().top + window.scrollY, below = end ? end.getBoundingClientRect().bottom - cv.getBoundingClientRect().bottom : 120;
  const h = window.innerHeight - top - (foot ? foot.offsetHeight : 0) - below - (wide ? 20 : 12);
  /* 좁은 화면에선 탐색줄이 한 줄을 따로 차지한다 — 아래 여백도 바닥 단추 높이만큼 두어 가사가 가려지지 않게 */
  if (foot) document.documentElement.style.setProperty("--sg-foot-h", foot.offsetHeight + "px");
  SING.laneH = Math.round(Math.max(wide ? 320 : window.innerHeight <= 600 ? 84 : window.innerHeight <= 740 ? 120 : 160, Math.min(wide ? 620 : window.innerWidth >= 700 ? 420 : 300, h))); }
AFTER.sing = r => { const s = songOf(r.sid), sc = s && scopeOf(s, r.scope); if (!sc || !hasNotes(s)) return; const tl = tlOf(s), sp = VCSONG.span(tl, sc.kind === "all" ? sc.first : sc.from, sc.to, sc.kind === "all" ? "all" : prefOf().preBars);
  karaFit(); singPaint(s, tl, sp, { songMs: sp.startMs, voice: [] }); fitLane(); singPaint(s, tl, sp, { songMs: sp.startMs, voice: [] }); };

/* ── 노래방 가사 — 지금 부를 줄 하나를 통째로 크게(부른 음절부터 색이 찬다) + 다음 줄 흐리게 ──
   줄 = 소절(4마디를 넘으면 고르게 나눔) · 소절 밖은 두 마디씩. 낱말 = 한 마디(마디 사이만 띄어 그 자리에서 줄이 바뀐다). 가사 없는 줄은 뺀다 */
function karaLines(s, tl){
  const limit = window.innerWidth < 700 ? 42 : 76;
  const key = limit + JSON.stringify((s.phrases || []).map(p => [p.from, p.to])); if (tl.kara && tl.karaKey === key) return tl.kara;
  const O = tl.occ, G = []; let run = [];
  const flush = () => { for (let j = 0; j < run.length; j += 2) G.push(run.slice(j, j + 2)); run = []; };
  for (let i = 0; i < O.length;) { const ph = (s.phrases || []).find(p => O[i].pos >= p.from && O[i].pos <= p.to);
    if (!ph) { run.push(O[i++]); continue; }
    flush(); const g = O.filter(o => o.pos >= O[i].pos && o.pos <= ph.to), per = Math.ceil(g.length / Math.ceil(g.length / 4));
    for (let j = 0; j < g.length; j += per) G.push(g.slice(j, j + per)); i += g.length; }
  flush();
  /* 영어로 긴 소절은 마디 단위로 넘겨 화면 안에 지금 줄과 다음 줄을 함께 둔다. */
  const groups = G.flatMap(g => g.length > 1 && lyJoin(g.flatMap(o => o.notes.filter(x => x.sing && !x.tiedInto).map(x => x.lyric))).length > limit ? g.map(o => [o]) : [g]);
  tl.karaKey = key; tl.kara = groups.map(g => ({ startMs: g[0].startMs, endMs: g[g.length - 1].startMs + g[g.length - 1].lenMs,
    words: g.map(o => o.notes.filter(x => x.sing && x.lyric && !x.tiedInto)).filter(w => w.length) })).filter(l => l.words.length);
  return tl.kara;
}
/* 이번에 부를 구간의 줄만 — 못갖춘 음은 첫 줄 앞에 붙인다 */
function singLines(s, tl, sp, sc){
  const oz = tl.occ.find(o => o.pos === sc.to), end = oz ? oz.startMs + oz.lenMs : sp.endMs;
  const lessonsForSong=lessons.get(refKey(s));
  if (lessonsForSong?.length) {
    const lines=studyLines(tl,lessonsForSong,sp,sc,window.innerWidth<700?40:68);
    if (lines) return lines;
  }
  const L = karaLines(s, tl).filter(l => l.endMs > sp.fromMs && l.startMs < end)
    .map(l => ({ ...l, words: l.words.filter(w => w[0].startMs >= sp.fromMs && w[0].startMs < end) })).filter(l => l.words.length);
  if (L.length && sp.pickup && sp.pickup.some(x => x.lyric)) L[0] = Object.assign({}, L[0], { words: [sp.pickup.filter(x => x.lyric)].concat(L[0].words) });
  return L;
}
const KARA = { i: -2, sp: [], nt: [] };
const karaHtml = l => l ? l.words.map(w => {
  const sep = /[가-힣]/.test(w.map(x => x.lyric).join("")) ? "" : " ";
  return w.map((x, i) => (i && !w[i - 1].lyric.endsWith("-") ? sep : "") + `<span>${esc(x.lyric.replace(/-$/, ""))}</span>`).join("");
}).join(" ") : "";
/* 줄이 바뀔 때만 글을 다시 쓰고, 프레임마다는 음절 색만 바꾼다. 구간 시작 전(앞 여유)에는 부를 첫 줄을 미리 보인다 */
function karaPaint(now,rest){
  const k = document.getElementById("sg-kara"), L = SING.lines || []; if (!k) return;
  let i = L.findIndex(l => now < l.endMs); if (i < 0) i = L.length - 1;
  const el = k.querySelector(".now");
  paintStudy(rest ? (rest.label==="후주" || rest.label==="마무리" ? null : L.find(l=>l.words.flat().some(n=>n.startMs>=rest.to-1))) : L[i]);
  if (rest) {
    if (KARA.i!==rest) {
      KARA.i=rest;
      el.textContent=rest.label;
      const next=L.find(l=>l.words.flat().some(n=>n.startMs>=rest.to-1));
      k.querySelector(".next").textContent = next ? next.words.map(w=>lyJoin(w.map(x=>x.lyric))).join(" ") : "";
    }
    return;
  }
  if (KARA.i !== i || !el.firstChild) { KARA.i = i; el.innerHTML = karaHtml(L[i]) || "&nbsp;"; k.querySelector(".next").textContent = L[i + 1] ? L[i + 1].words.map(w => lyJoin(w.map(x => x.lyric))).join(" ") : "";
    KARA.sp = [...el.querySelectorAll("span")]; KARA.nt = L[i] ? [].concat(...L[i].words) : []; }
  KARA.sp.forEach((e, j) => { const x = KARA.nt[j], c = !x ? "" : x.startMs + x.durMs <= now ? "done" : x.startMs <= now ? "cur" : ""; if (e.className !== c) e.className = c; });
}
/* 가사 칸 높이 — 이 구간에서 제일 긴 줄(지금 줄 + 다음 줄)만큼 미리 잡아, 부르는 동안 아래 칸이 오르내리지 않게 */
function karaFit(){
  const k = document.getElementById("sg-kara"), L = SING.lines || []; if (!k) return; const a = k.querySelector(".now"), b = k.querySelector(".next");
  k.style.minHeight = ""; let h = 0;
  L.forEach((l, i) => { a.innerHTML = karaHtml(l); b.textContent = L[i + 1] ? L[i + 1].words.map(w => lyJoin(w.map(x => x.lyric))).join(" ") : ""; h = Math.max(h, k.offsetHeight); });
  a.innerHTML = ""; b.textContent = ""; KARA.i = -2; if (h) k.style.minHeight = h + "px";
}
window.addEventListener("resize", () => { clearTimeout(fitLane.t); fitLane.t = setTimeout(() => { if (route().v === "sing" && SING.st === "ready") safeRender(); }, 150); });
ACT["sg-mode"] = b => { SING.manual = true; SING.mode = b.dataset.v; render(); };
ACT["sg-guide"] = () => { SING.guide = !SING.guide; render(); };
ACT["sg-reps"] = b => { SING.reps = +b.dataset.v; render(); };
ACT["pre-set"] = b => { const v = b.dataset.v === "auto" ? "auto" : +b.dataset.v; savePref({ preBars: v }).then(() => render()); render(); };

/* 부르는 중 화면 — 매 프레임 필요한 칸만 고친다 */
// 클립은 선택한 연습 범위의 반주 시각으로 보관한다.
function clipControls(){
  const c=SING.clip, base=Math.round(SING.span.startMs);
  const time=t=>t==null?"":mmss(Math.floor((t-base)/1000)*1000)+"."+Math.floor((t-base)%1000/100);
  return `<button data-act="clip-a">시작 ${time(c.a)||"A"}</button>
    <button data-act="clip-b" ${c.a==null?"disabled":""}>끝 ${time(c.b)||"B"}</button>
    <button data-act="clip-loop" aria-pressed="${c.on}" ${c.b==null?"disabled":""}>↻ ${c.on?"반복 중":"반복"}</button>
    ${c.a!=null?'<button data-act="clip-clear" aria-label="클립 지우기">×</button>':""}`;
}
function clipChange(action){
  const el=document.getElementById("sg-foot"), c=SING.clip;
  if (!el || SING.st!=="ready" || SING.starting) return;
  const ms=Math.round(cmpCursor(el)), playing=CMP.on && CMP.el===el;
  if (action==="a"){
    if (+el.dataset.to-ms<200) return toast("끝에서 0.2초 이상 앞으로 옮겨 주세요.");
    c.a=ms;
    if (c.b!=null && c.b-ms<200) { c.b=null; c.on=false; }
  } else if (action==="b"){
    if (c.a==null || ms-c.a<200) return toast("시작보다 0.2초 이상 뒤에서 끝을 찍어 주세요.");
    c.b=ms; c.on=true;
  } else if (action==="loop") c.on=!c.on;
  else Object.assign(c,{a:null,b:null,on:false});
  document.getElementById("sg-clip").innerHTML=clipControls();
  const pos=c.on?c.a:ms;
  if (playing || CMP.pending) cmpOff();
  el.dataset.ms=pos; cmpProgress(el,pos);
  if (playing || c.on) return cmpPlay(el,el.dataset.k,pos);
}
for (const action of ["a","b","loop","clear"]) ACT["clip-"+action]=()=>clipChange(action);

function bindLane(cv){
  let drag;
  cv.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0 || SING.st!=="ready" || SING.starting) return;
    const el=document.getElementById("sg-foot"), rect=cv.getBoundingClientRect();
    drag={el,x:e.clientX,y:e.clientY,origin:rect.left+rect.width*.3,scale:cv.spanMs/rect.width,id:e.pointerId};
    cv.setPointerCapture(e.pointerId);
  };
  function move(e,release){
    const d=drag;
    if (!d || e.pointerId!==d.id) return;
    if (SING.st!=="ready" || SING.starting || !d.el.isConnected) {drag=null;return;}
    const dx=e.clientX-d.x, dy=e.clientY-d.y;
    if (!d.active){
      if (Math.abs(dy)>6 && Math.abs(dy)>Math.abs(dx)) {drag=null;return;}
      if (!release && Math.abs(dx)<4) return;
      d.active=true; d.resume=CMP.on && CMP.el===d.el;
      d.start=cmpCursor(d.el); cmpOff();
    }
    const delta=release && !d.moved && Math.abs(dx)<4 ? e.clientX-d.origin : -dx;
    d.moved=true;
    const c=SING.clip, el=d.el;
    const ms=Math.max(c.on?c.a:+el.dataset.from,Math.min(c.on?c.b-1:+el.dataset.to,Math.round(d.start+delta*d.scale)));
    el.dataset.ms=ms; cmpProgress(el,ms);
  }
  cv.onpointermove=e=>move(e,false);
  cv.onpointerup=e=>{move(e,true);finish(e);};
  cv.onpointercancel=cv.onlostpointercapture=finish;
  function finish(e){
    if (!drag || e.pointerId!==drag.id) return;
    const {resume,el}=drag; drag=null;
    if (resume && el.isConnected && SING.st==="ready" && !SING.starting)
      cmpPlay(el,el.dataset.k,cmpCursor(el)).catch(err=>toast(err.message));
  }
}

function singPaint(s, tl, sp, st){
  const cv = document.getElementById("sg-lane"); if (!cv) return;
  const now = Math.max(sp.startMs,Math.min(sp.endMs,st.displayMs ?? st.songMs)), occ = tl.occ.find(o => now >= o.startMs && now < o.startMs + o.lenMs) || tl.occ.find(o => o.startMs >= sp.startMs) || tl.occ[0];
  const wide = window.innerWidth >= 1024, span = (s.score?.laneMs || (occ ? occ.lenMs : 2000)) * (wide ? 4 : 2), from = now - span * 0.3, to = from + span;
  const N = visibleNotes(tl,sp,SING.scope,from,to);
  const P = pointsOf(s), zones = tl.occ.filter(o => P[o.pos] && o.startMs < to && o.startMs + o.lenMs > from).map(o => ({ startMs: o.startMs, lenMs: o.lenMs, label: P[o.pos].map(p => KIND[p.k]).join(" · ") }));
  drawLane(cv, { notes: N, cues:SING.cues, voice: st.voice, live: !!st.done, from, to, now, zones, bars: tl.occ.filter(o => o.startMs > from && o.startMs < to).map(o => o.startMs), h: SING.laneH || (wide ? 420 : 280) });
  if (SING.st==="ready"){
    if (!cv.onpointerdown) bindLane(cv);
    cv.spanMs=span;
    const clip=SING.clip, g=cv.getContext("2d"), w=cv.clientWidth;
    const map=t=>((document.getElementById("sg-foot")?.dataset.k==="orig" && SING.vocalClock ? SING.vocalClock(t) : t)-from)*w/span;
    if (clip.a!=null){
      g.save(); g.fillStyle=cssv("--accent");
      if (clip.b!=null) {g.globalAlpha=.10;g.fillRect(map(clip.a),0,map(clip.b)-map(clip.a),cv.clientHeight);g.globalAlpha=1;}
      for (const [label,t] of [["A",clip.a],["B",clip.b]]) if (t!=null){
        const x=map(t);g.fillStyle=cssv("--accent");g.fillRect(x-1,0,2,cv.clientHeight);g.fillRect(x-9,0,18,20);
        g.fillStyle=cssv("--surface");g.font="bold 13px sans-serif";g.textAlign="center";g.fillText(label,x,15);
      }
      g.restore();
    }
  }
  const pre = now < sp.anchorMs, q = 60000 / (occ ? occ.bpm : s.bpm), left = Math.ceil((sp.anchorMs - now) / q);
  const cnt = document.getElementById("sg-count"); if (cnt) cnt.textContent = SING.st === "run" && pre && left<=4 ? `곧 시작 — ${Math.max(1, left)}박` : SING.st === "measure" ? "재는 중…" : "";
  const rest=paintRest(now);
  const preview=SING.cues && rest && (rest.label==="준비" || rest.label==="전주") && rest.to-now<900;
  karaPaint(now,preview?null:rest);
  /* 1마디 앞 포인트 알림 — 포인트가 올 때(다음 마디) · 그 마디를 부르는 동안만 음정 길 위에 뜬다. 없을 땐 자리도 안 잡는다(전엔 점선 안내 칸이 늘 맨 위에 있었다) */
  const cue = document.getElementById("sg-cue");
  if (cue && occ) { const nx = tl.occ.find(o => o.pos === occ.pos + 1), p = nx && P[nx.pos] && P[nx.pos].length ? P[nx.pos] : null, c = !p && P[occ.pos] && P[occ.pos].length ? P[occ.pos] : null, key = p ? "n" + nx.pos : c ? "c" + occ.pos : "";
    if (cue.dataset.k !== key) { cue.dataset.k = key; cue.hidden = !key;
      cue.innerHTML = key ? `<span class="pt">${p ? "다음 · " + esc(nx.label) : "지금 · " + esc(occ.label)}마디</span><span>${esc((p || c).map(x => x.k === "free" && x.text ? x.text : KIND[x.k] + (x.text ? " " + x.text : "")).join(" · "))}</span>` : ""; } }
  const live = SING.st !== "ready", done = st.done || {};
  const strip = document.querySelectorAll("#sg-strip i"); let ci = -1;
  strip.forEach((i, j) => { const pos = +i.dataset.pos, o = tl.occ.find(x => x.pos === pos), on = o && now >= o.startMs && now < o.startMs + o.lenMs; if (on) ci = j; const c = done[pos] || (on ? "cur" : live && o && now >= o.startMs + o.lenMs ? "past" : ""); if (i.className !== c) i.className = c; });
  /* 넓은 화면 오른쪽 마디 칸 — 시작하면 「지금까지 마디」: 지난번 색을 걷고, 지나간 마디를 칠하고, 한 번 끝나 판정이 나온 마디는 그 색으로 */
  const grid = document.getElementById("sg-grid");
  if (grid) { if (live && !grid.dataset.live) { grid.dataset.live = "1"; const T = { "sg-last-t": "지금까지 마디", "sg-last-d": "", "sg-last-n": "지나간 마디가 칠해져요. 판정 색(✓ ! ✕)은 한 번 끝날 때마다 나와요." }; Object.keys(T).forEach(id => { const e = document.getElementById(id); if (e) e.textContent = T[id]; });
      grid.querySelectorAll(".mt").forEach(e => { e.classList.remove("ok", "warn", "bad"); const sc = e.querySelector(".n .s"); if (sc) sc.textContent = ""; }); }
    grid.querySelectorAll(".mt").forEach(e => { const pos = +e.dataset.pos, d = live && done[pos];
      e.classList.toggle("sel", live && !!occ && pos === occ.pos); e.classList.toggle("past", live && !d && now >= +e.dataset.end);
      if (d && !e.classList.contains(d)) { e.classList.remove("ok", "warn", "bad"); e.classList.add(d); const sc = e.querySelector(".n .s"); if (sc) sc.textContent = ST_ICON[d]; } }); }
  const ps = document.getElementById("sg-pos"); if (ps) {
    const sc=SING.scope;
    const idx=sc?.idx && s.phrases.findIndex(p=>p.from<=occ.pos && occ.pos<=p.to)+1;
    const line=rest ? rest.label+" · "+occ.label+"마디" : sc?.idx ? ((idx?idx+"소절 · ":"")+occ.label+"마디") : `${Math.max(1,ci+1)} / ${strip.length}마디 · 지금 ${occ.label}마디`;
    if (ps.textContent!==line) ps.textContent=line;
  }
  const tm = document.getElementById("sg-time"); if (tm) tm.textContent = `${mmss(Math.max(0, st.songMs - sp.startMs))} / ${mmss(sp.endMs - sp.startMs)}`;
}

ACT["sg-start"] = async b => {
  if (SING.starting || SING.st !== "ready") return;
  SING.starting = true;
  b.disabled=true; b.textContent="마이크 준비 중…";
  const choice=document.querySelector(".practice-choice");
  if (choice) { choice.inert=true; choice.style.visibility="hidden"; }
  try { await recordGroup(b); }
  catch (e) { VA.stopAll(); SING.st = "ready"; render(); toast(e.message || "녹음하지 못했어요"); }
  finally { VA.releaseMic(); SING.starting = false; if (b.isConnected) render(); }
};
async function recordGroup(b){
  const s = songOf(b.dataset.sid), sc = scopeOf(s, b.dataset.scope); if (!s || !sc) return;
  const tl = tlOf(s), P = prefOf(), from = sc.kind === "all" ? sc.first : sc.from, sp = VCSONG.span(tl, from, sc.to, sc.kind === "all" ? "all" : P.preBars);
  const group = "g" + uid(), reps = sc.kind === "all" ? 1 : SING.reps, takes = [];
  let det;
  cmpOff();
  const startHash = location.hash;
  VA.ctx(); await VA.mic(); det = await VA.detector(); if (location.hash !== startHash) return;
  const btns = document.getElementById("sg-btns"), rec = document.getElementById("sg-rec"), repEl = document.getElementById("sg-rep"), opts = document.getElementById("sg-opts");
  if (opts) opts.hidden = true;
  const choice=document.querySelector(".practice-choice"); if (choice) choice.hidden=true;
  const study=document.getElementById("sg-study"); if (study) study.open=false;
  document.querySelector(".sg-clips")?.setAttribute("hidden","");
  const preview = document.querySelector(".sg-preview"); if (preview) preview.hidden = true;
  const status = document.getElementById("sg-status"); if (status) { status.hidden = false; status.querySelector("a")?.remove(); }
  SING.st = "run"; SING.stopAsked = false;
  for (let rep = 1; rep <= reps && !SING.stopAsked; rep++) {
    const volOpen = document.getElementById("sg-vol-panel") && !document.getElementById("sg-vol-panel").hidden;
    if (btns) btns.innerHTML = `${metroBtn()}<button type="button" class="iconbtn sg-vol-btn${volOpen ? " on" : ""}" data-act="sg-vol" aria-expanded="${volOpen}" aria-label="반주 음량 ${Math.round(prefOf().mrVol * 100)}% · 악보 음 ${Math.round(prefOf().guideVol * 100)}% 조절">${IC.vol}</button><button class="btn big" data-act="sg-again">${IC.again} 처음부터 다시</button><button class="btn pri big grow" data-act="sg-stop">${IC.stop} 멈추고 판정</button>`;
    if (repEl) repEl.textContent = reps > 1 ? `${rep} / ${reps}번째` : "";
    const voice = [], done = {};
    singPaint(s, tl, sp, {songMs:sp.startMs,voice,done});
    if (rec) { rec.className = "rec num"; rec.textContent = "마이크 연결 중…"; }
    SING.again = false;
    const out = await VA.run({ song: s, tl, span: sp, mode: SING.mode, guide: SING.guide, metro: metroOn(), latencyMs: P.latencyMs || 0,
      onRetry: ()=>{ if (rec) rec.textContent="마이크 다시 연결 중…"; },
      onFrame: f => {
        const msg = f.micHint ? "녹음 중 · " + f.micHint : "녹음 중";
        if (rec && rec.textContent !== msg) rec.textContent = msg;
        if (f.midi != null || voice.length && voice[voice.length - 1].midi != null) voice.push({ t: f.songMs, midi: f.midi }); if (voice.length > 4000) voice.splice(0, 1000); singPaint(s, tl, sp, { songMs: f.songMs, voice, done }); } });
    if (location.hash !== startHash) { SING.st = "ready"; SING.key = ""; return; }
    if (SING.again) { rep--; continue; }   /* ⟲ — 이번 회는 버리고 같은 회를 다시 */
    if (!out.samples.length || out.stopMs<=sp.startMs) { SING.st="ready"; render(); return; }
    if (out.interrupted) toast("마이크 연결이 끊겨 녹음된 부분까지만 채점해요.");
    SING.st = "measure"; if (btns) btns.innerHTML=""; const vp = document.getElementById("sg-vol-panel"); if (vp) vp.hidden = true; if (rec) { rec.className = "tiny muted"; rec.textContent = "재는 중…"; } singPaint(s, tl, sp, { songMs: out.stopMs, voice, done });
    await new Promise(r0 => setTimeout(r0, 30));
    const t = await measureTake(s, tl, sc, sp, out, det, { group, rep, reps, mode: SING.mode, retryOf:b.dataset.retryOf });
    takes.push(t);
    if (location.hash!==startHash) { SING.st="ready"; SING.key=""; return; }
    if (rep<reps && !out.stopped && repEl) {
      const r=viewOf(t).res;
      repEl.textContent=r.silent ? "측정 부족" : `${rep}회 ${r.total??"—"}점 · 음정 ${r.pitch??"—"} · 박자 ${r.timing??"—"}`;
      if (rec) rec.textContent="채점 완료";
      await new Promise(resolve=>setTimeout(resolve,1400));
      if (location.hash!==startHash) { SING.st="ready"; SING.key=""; return; }
    }
    if (t.res && !t.res.silent) (t.res.measures || []).forEach(m => { if (!m.empty) done[m.pos] = m.st; });
    if (out.stopped && !SING.again) break;
    SING.st = "run";
  }
  SING.st = "ready"; SING.key = "";
  const last = takes[takes.length - 1];
  if (!last) { render(); return; }
  askFeedback(last, takes);
  go(`#song/${s.id}/take/${last.id}`);
};
ACT["sg-stop"] = () => { SING.stopAsked = true; VA.stopNow(); };
ACT["sg-again"] = () => { SING.again = true; VA.stopNow(); };

/* 녹음 한 번 → 재기 → 저장 (숫자는 서버 · 소리는 이 기기) */
async function measureTake(s, tl, sc, sp, out, det, g){
  const from = sc.kind === "all" ? sc.first : sc.from;
  let mrOpt = null;
  if (g.mode === "mr" && s.mr && have("mr:" + s.id)) {
    try {
      const mrBuf = await VA.buffer("mr:" + s.id);
      if (mrBuf) {
        const recOfFrom = out.songToRec(sp.fromMs) - (prefOf().latencyMs || 0);
        const mrFrom = VCSONG.sourceClock(s, tl, "mr", from).fileMs(sp.fromMs);
        mrOpt = VCA.mrRef(mrBuf, mrFrom - recOfFrom, out.samples.length / out.sr * 1000);
      }
    } catch {}
  }
  const T = VCA.track(out.samples, out.sr, det.batch, mrOpt ? { mr: mrOpt } : undefined);
  const P = VCA.place(tl, from, sc.to, out.songToRec(sp.fromMs), sp.fromMs);
  const res = VCA.judge(T, P.notes, P.occ, pointsOf(s), { upto: out.songToRec(out.stopMs) });
  const hb = habitTake(s, res);   /* 내 기준 — 부를 때의 기준으로 (slim 전에: 이음 곡선이 필요) */
  const id = "t" + uid(), t = { id, song: s.id, at: nowIso(), scope: sc.key, scopeLabel: sc.label, from, to: sc.to, group: g.group, rep: g.rep, reps: g.reps, mode: g.mode,
    latencyMs: prefOf().latencyMs, stopped: out.stopped, dev: DEV, rec: { at: out.songToRec(sp.fromMs), fromMs: sp.fromMs, endMs: out.stopMs, durMs: Math.round(T.durMs), level: VA.level(out.samples,out.sr), ...(T.mrCancel ? { mrCancel: T.mrCancel } : {}) }, res: slim(res), fb: { state: "none" } };
  if (hb) t.habits = hb;
  /* 판정 화면이 열릴 때 바꿔 듣기 버튼이 바로 활성화되도록 저장이 끝날 때까지 기다린다. */
  const parts = [["rec:", VA.wav(T.down, T.sr)], ["trk:", VCA.compact(T)]];
  await Promise.all(parts.map(async ([prefix, data]) => {
    const key = prefix + id;
    try { await VDB.put(key, data); HAVE.add(key); }
    catch { if (prefix === "rec:") t.rec.saveFailed = true; }
  }));
  if (g.retryOf) t.retryOf=g.retryOf;
  saveTake(t);
  const s1 = songOf(s.id); if (s1) { s1.lastAt = t.at; saveSong(s1); }
  return t;
}
/* 서버엔 필요한 숫자만 — 음마다 · 마디마다 */
function slim(r){
  if (r.silent) return { silent: true, voicedMs: r.voicedMs, ...(r.totalVoicedMs != null ? { totalVoicedMs: r.totalVoicedMs } : {}) };
  const keep = ["pos", "k", "midi", "lyric", "cents", "onsetMs", "ratio", "gapMs", "dbRel", "scoop", "tailCents", "missed", "legato", "pSt", "tSt", "sSt", "pickup", "recMs", "spanMs"];
  return { silent: false, version: 2, total: r.total, pitch: r.pitch, timing: r.timing, pointsOk: r.pointsOk, pointsN: r.pointsN, missed: r.missed, octave: r.octave,
    notes: r.notes.map(n => { const o = {}; keep.forEach(k => { if (n[k] != null && n[k] !== false) o[k] = typeof n[k] === "number" ? Math.round(n[k] * 100) / 100 : n[k]; }); return o; }),
    measures: r.measures.map(m => ({ pos: m.pos, n: m.n, label: m.label, empty: m.empty || undefined, score: m.score, st: m.st, pitch: m.pitch, timing: m.timing, dbRel: m.dbRel, points: m.points, strain: m.strain, notes: m.notes })) };
}

/* ── 판정 #song/<id>/take/<녹음>[/m/<자리>] — 점수 하나 + 셋 · 마디 칸(소절로 묶음) · 악보 위 판정 색(접어서 2마디) · 코치(넓은 화면은 오른쪽) ── */
const STF = { tid: "", i: -1, open: false };
VIEWS.take = r => {
  const s = songOf(r.sid), t = reviewTake(s,TAKES[r.tid]);
  if (!s || !t) { head({ title: "녹음 판정", back: r.sid ? ["#song/" + r.sid, "곡"] : ["#songs", "곡"] }); return `<div class="card stack center"><p class="lead">이 녹음을 못 찾았어요</p><p class="sub">${LIVE.take ? "지워졌거나 주소가 바뀌었어요." : "기록을 불러오는 중이에요…"}</p></div>`; }
  loadVocalRef(s);
  const sc = takeScope(s, t), sid = esc(s.id), R = t.res || {};
  head({ title: "녹음 판정", sub: `${md(t.at)} ${hm(t.at)} · ${sc.label}${t.reps > 1 ? ` · ${t.rep}/${t.reps}번째` : ""}`, back: ["#song/" + s.id, s.title] });
  if (R.silent) {
    const mismatch = R.totalVoicedMs && R.totalVoicedMs >= 4000 && R.totalVoicedMs > (R.voicedMs || 0) * 1.5;
    return `<section class="card stack"><p class="lead">판정할 목소리가 부족해요</p><p class="small">${mismatch
      ? `목소리 자체는 ${(R.totalVoicedMs / 1000).toFixed(1)}초 들렸지만 악보 박자와 맞춘 구간이 ${((R.voicedMs || 0) / 1000).toFixed(1)}초밖에 안 잡혀서 점수를 만들지 않았어요.`
      : `목소리로 구분한 소리가 ${((R.voicedMs || 0) / 1000).toFixed(1)}초밖에 안 잡혀서 점수를 만들지 않았어요.`}</p>
    ${t.rec?.mrCancel?.applied ? '<p class="small">반주가 마이크에 함께 녹음됐어요. 이어폰을 끼거나 반주 음량을 낮추면 목소리가 더 잘 잡혀요.</p>' : ""}
    ${t.rec?.level?.clipped ? '<p class="small">입력이 너무 커요. 마이크를 조금 더 멀리 두세요.</p>' : t.rec?.level?.quiet ? '<p class="small">녹음 소리가 작아요. 마이크에 조금 더 가까이 불러 보세요.</p>' : ""}
    ${have("rec:"+t.id) && t.rec?.endMs > 0 ? cmpBar(s,{a:t.from,z:t.to,from:t.rec.fromMs-t.rec.at,to:t.rec.endMs,k:"rec:"+t.id,title:"녹음 확인",opts:[["rec:"+t.id,"내 녹음"]]}) : ""}
    <ul class="small" style="margin:0;padding-left:20px"><li>마이크 허락 · 맞는 마이크인지</li><li>마이크와 입 사이 거리</li><li>MR 소리가 너무 크지 않은지(헤드폰 권장)</li></ul>
    <div class="btns">${have("rec:"+t.id) ? '<button class="btn" data-act="judge-again">녹음 다시 분석</button>' : ""}<a class="btn pri" href="#song/${sid}/sing/${esc(t.scope)}">다시 부르기</a></div></section>`;
  }
  const issue = timingIssue(s,t);
  /* 지난번 — 같은 구간 · 같은 판정판 · 지금 보는 기준(원곡/악보 · 채점 단계)으로 다시 매긴 점수끼리만 */
  const prev = takeList(s.id).find(x => x.scope === t.scope && x.at < t.at && x.res?.version === 2 && !x.res.silent && x.res.notes?.length===R.notes?.length), PV = prev && viewOf(prev);
  const d = prev && PV.original === !!t.original && R.total != null && PV.res.total != null && !t.retryOf && !issue && !t.reanalyzed && R.version === 2 ? R.total - PV.res.total : null;
  const grp = t.group ? takeList(s.id).filter(x => x.group === t.group).sort((a, b) => a.rep - b.rep).map(x => ({ x, v: viewOf(x) })) : [];
  const ms = (R.measures || []).filter(m => !m.empty);
  /* 마디 칸 — 소절 이름으로 묶어 악보 한 줄처럼 */
  const phOf = pos => (s.phrases || []).findIndex(p => pos >= p.from && pos <= p.to);
  let grid = "", cur = -2;
  ms.forEach(m => { const k = phOf(m.pos); if (k !== cur && (s.phrases || []).length) { cur = k; grid += `<div class="part">${k >= 0 ? esc(s.phrases[k].name || "소절 " + (k + 1)) : "소절 밖"}</div>`; }
    const pts = t.original ? "" : (m.points || []).map(p => `<i class="${p.ok === true ? "ok" : p.ok === false ? "bad" : ""}">${p.ok === true ? "✓" : p.ok === false ? "✕" : "·"}${esc(KIND[p.k] || p.k)}</i>`).join("") + habitMarks(t, m.pos);
    grid += mtCell("a", `${m.st}${r.m === m.pos ? " sel" : ""}`, `href="#song/${sid}/take/${esc(t.id)}/m/${m.pos}" data-pos="${m.pos}" aria-label="${esc(m.label)}마디 ${m.score ?? "—"}점 ${ST_WORD[m.st]}"`, esc(m.label), `${ST_ICON[m.st]} ${m.score ?? "—"}`, pts, esc(noteLyrics(R, m))); });
  /* 악보로 보기 — 바꿀 한 가지가 가리킨 마디(없으면 제일 낮은 마디)부터 2마디 */
  if (STF.tid !== t.id) { const fb = !t.original && !t.reanalyzed && R.version === 2 && t.fb && t.fb.data, cm = fb && fb.change && ms.findIndex(m => m.pos === +fb.change.m); const lo = ms.reduce((b0, m, i) => (m.score ?? 101) < (ms[b0].score ?? 101) ? i : b0, 0);
    Object.assign(STF, { tid: t.id, i: cm != null && cm >= 0 ? cm : lo }); }
  const si = Math.max(0, Math.min(STF.i, ms.length - 2)), pair = ms.slice(si, si + 2);
  const staff = ms.length ? `<details class="fold" id="tk-staff-f"${STF.open ? " open" : ""}><summary>악보로 보기<span class="sum">판정 색이 칠해진 오선 · ${pair.map(m => esc(m.label)).join("~")}마디</span></summary><div class="in">
      <div class="staff-box"><canvas class="staff" id="tk-staff" aria-label="${pair.map(m => esc(m.label)).join("~")}마디 악보 — 음표 색이 판정"></canvas></div>
      <div class="row"><div class="legend"><span><i class="okc"></i>✓ 맞음</span><span><i class="warnc"></i>괜찮음</span><span><i class="badc"></i>✕ 어긋남</span></div><span class="sp"></span>
        ${si > 0 ? `<button class="btn" data-act="stf-mv" data-d="-2" aria-label="앞 2마디">‹ 앞</button>` : ""}${si + 2 < ms.length ? `<button class="btn" data-act="stf-mv" data-d="2" aria-label="뒤 2마디">뒤 ›</button>` : ""}</div></div></details>` : "";
  return `<div class="takegrid"><div class="stack">
      <div class="score" aria-live="polite"><div class="score-label"><strong>내 녹음 · ${t.original?"원곡 보컬":"악보"} 기준 · ${esc(VCA.LEVELS[t.level]?.name || "")}</strong><span>${issue || R.notes.filter(n=>Number.isFinite(n.cents)).length<R.notes.length/2?"참고 점수 · ":""}100점 만점</span></div>
        <div class="tot"><span class="tiny muted">종합</span>${R.total == null ? `<b>측정 부족</b>` : `<b>${R.total}<small> / 100</small></b>`}</div>
        <div class="three num"><span><span class="tiny muted">음정</span><b>${R.pitch ?? "—"}</b></span><span><span class="tiny muted">박자</span><b>${R.timing == null ? "—" : R.timing}</b></span>${t.original ? "" : `<span><span class="tiny muted">포인트</span><b>${ptsTxt(t)}</b></span>`}</div>
        <span class="sp"></span>${d != null ? `<span class="st ${d >= 0 ? "ok" : "warn"}">${d === 0 ? "＝" : d > 0 ? "▲" : "▼"}${d===0?"지난번과 같음":Math.abs(d)+"점 · 지난번 대비"}</span>` : ""}</div>
      <div id="judge-basis">${basisTabs(s,t)}</div>
      ${t.original?referenceInfo(R.notes):""}
      ${retryResult(s,t)}
      ${partScores(s,t,sc)}
      ${takeActions(s,t,sc)}
      ${pgHtml(s,t)}
      ${pitchGuide(s,t,issue)}
      ${judgeInfo(s,t)}
      ${R.octave ? `<p class="limit">한 옥타브 ${R.octave < 0 ? "아래" : "위"}로 불러서 옥타브는 맞춰 견줬어요.</p>` : ""}
      ${t.stopped ? `<p class="limit">중간에 멈춰서 멈춘 곳까지만 판정했어요.</p>` : ""}
      <section><div class="sec-t"><span>마디</span><span class="tiny">누르면 근거 · 그 마디만 바꿔 듣기</span></div><div class="mgrid four">${grid}</div></section>
      ${t.original ? "" : staff}
      ${t.original ? "" : habitBlock(s,t)}
      ${!t.reanalyzed && R.version === 2 && grp.length > 1 ? `<div class="row small num"><span class="muted">같이 부른 ${grp.length}번</span>${grp.map(({ x, v }) => { const sc2 = !x.res || x.res.silent ? "소리 없음" : v.original !== !!t.original ? "기준 다름" : v.res.total ?? "측정 부족"; return x.id === t.id ? `<b class="pt">${x.rep}번 ${sc2}</b>` : `<a href="#song/${sid}/take/${esc(x.id)}">${x.rep}번 ${sc2}</a>`; }).join(" · ")}</div>` : ""}
    </div><aside class="stack">
      ${ms.length ? cmpBar(s, { a: ms[0].pos, z: ms[ms.length - 1].pos, cls: "dock", title: `바꿔 듣기 · ${sc.label}`, k: CMP.pick || "rec:" + t.id,
        opts: [["rec:" + t.id, "내 녹음", have("rec:" + t.id) ? "" : t.rec?.saveFailed ? "이 기기에 녹음 파일을 저장하지 못했어요. 저장 공간을 확인해 주세요." : NO_REC], ["orig", "원곡"], ["score", "악보 음"]] }) : ""}
      ${issue ? "" : t.original || t.reanalyzed || R.version !== 2 ? measuredTip(s,t) : fbCard(s,t)}
      <div class="btns"><a class="btn pri big" href="#song/${sid}/sing/${esc(t.scope)}">연습 범위 설정</a><a class="btn big" href="#log/${sid}/t/${esc(t.id)}">${IC.log} 녹음 기록</a>${prev ? `<a class="btn big" href="#log/${sid}/vs/${esc(prev.id)}-${esc(t.id)}">${IC.vs} 지난번과 비교</a>` : ""}</div>
    </aside></div>`;
};
ACT["stf-mv"] = b => { STF.i = Math.max(0, STF.i + +b.dataset.d); STF.open = true; render(); };
document.addEventListener("toggle", e => { if (e.target && e.target.id === "tk-staff-f") { STF.open = e.target.open; if (STF.open) { const r = route(); if (r.v === "take") paintTakeStaff(r); } } }, true);
function paintTakeStaff(r){
  const cv = document.getElementById("tk-staff"), s = songOf(r.sid), t = reviewTake(s,TAKES[r.tid]); if (!cv || !s || !t || !t.res || !cv.clientWidth) return;
  const tl = tlOf(s), R = t.res, P = pointsOf(s), ms = (R.measures || []).filter(m => !m.empty), si = Math.max(0, Math.min(STF.i, ms.length - 2));
  drawStaff(cv, ms.slice(si, si + 2).map(m => { const o = tl.occ.find(x => x.pos === m.pos) || { notes: [], beats: 4 };
    return { label: m.label, beats: o.beats, st: m.st, score: m.score, pts: (P[m.pos] || []).map(p => KIND[p.k] || p.k).join(" · "),
      notes: o.notes.filter(x => x.sing).map(x => { const n = R.notes.find(y => y.pos === x.pos && y.k === x.k && !y.pickup); return Object.assign({}, x, { st: x.tiedInto ? "" : n ? (n.pSt) : "" }); }) }; }), s.key);
}
const noteLyrics = (R, m) => lyJoin((m.notes || []).map(i => R.notes[i] && R.notes[i].lyric));
SHEET.take = r => {
  const s = songOf(r.sid), t = reviewTake(s,TAKES[r.tid]); if (!s || !t || !r.m || !t.res || t.res.silent) return "";
  const m = (t.res.measures || []).find(x => x.pos === r.m); if (!m) return "";
  const R = t.res, N = (m.notes || []).map(i => R.notes[i]).filter(Boolean), sid = esc(s.id), fb = !t.original && !t.reanalyzed && !timingIssue(s,t) && R.version === 2 && t.fb && t.fb.data, ch = fb && fb.change && +fb.change.m === m.pos ? fb.change : null;
  const ev = [];
  N.forEach(n => { const nm = `${n.lyric ? "‘" + esc(n.lyric) + "’ " : ""}${esc(VCSONG.midiName(n.midi, s.key))}${n.pickup ? " (못갖춘 음)" : ""}`;
    if (n.sSt) ev.push(`<span class="k">음 길이 · ${nm}</span><span class="v">${Math.round(n.ratio * 100)}%</span><span class="st ${n.sSt}">${ST_ICON[n.sSt]}</span>`); });
  (m.points || []).forEach(p => ev.push(`<span class="k">${esc(KIND[p.k] || p.k)}</span><span class="v">${esc(p.val || "")}</span><span class="st ${p.ok === true ? "ok" : p.ok === false ? "bad" : "none"}">${p.ok === true ? "✓" : p.ok === false ? "✕" : "—"}</span>${p.goal ? `<span class="goal">목표 ${esc(p.goal)}</span>` : ""}`));
  (m.strain || []).forEach(x => ev.push(`<span class="k">힘 들어감 단서</span><span class="v">${esc(x)}</span><span class="st guess">추정</span>`));
  const hasRec = have("rec:" + t.id), hbs = habitSheet(s, t, m);
  return `<div class="scrim" data-act="sheet-close" data-href="#song/${sid}/take/${esc(t.id)}"></div><div class="sheet" role="dialog" aria-label="${esc(m.label)}마디 근거">
    <div class="grab"></div>
    <div class="row"><span class="sh-t">${esc(m.label)}마디 · ${esc(noteLyrics(R, m))}</span><span class="st ${m.st}">${ST_WORD[m.st]} · ${m.score ?? "—"} / 100</span><a class="iconbtn" href="#song/${sid}/take/${esc(t.id)}" aria-label="닫기">${IC.x}</a></div>
    ${retryBar(s,t,m,N)}
    <div class="lane-box"><canvas class="lane" id="tk-lane" aria-label="${esc(m.label)}마디 ${t.original?"원곡 보컬":"악보 음"}과 내 목소리"></canvas></div>
    ${cmpBar(s, { a: m.pos, z: m.pos, cls: "inline", title: `${m.label}마디 바꿔 듣기`, k: CMP.pick || "rec:" + t.id,
      opts: [["rec:" + t.id, "내 녹음", hasRec ? "" : NO_REC], ["orig", "원곡"], ["score", "악보 음"]] })}
    ${t.original?referenceInfo(N):""}
    ${pitchGuide(s,t,timingIssue(s,t),N)}
    ${verdictTable(s,t,N)}
    ${t.original ? "" : hbs}<div class="ev">${t.original ? "" : ev.join("")}</div>
    ${ch ? `<div class="mark"><b>바꿀 한 가지 · Claude${ch.habit && hbName(ch.habit) ? ` · 내 기준 「${esc(hbName(ch.habit))}」` : ""}</b><p data-learnpick data-learntitle="보컬 코치 피드백">${esc(ch.text)}</p></div>` : ""}
    <p class="limit">AI는 소리를 직접 듣지 않았어요. 앱이 잰 숫자로 판단해요. 「힘 들어감」은 소리 크기 · 높이 변화로 짐작한 거예요(점수에 안 넣음).</p></div>`;
};
AFTER.take = r => {
  pgMount();
  if (STF.open) paintTakeStaff(r);
  const s = songOf(r.sid), t = reviewTake(s,TAKES[r.tid]), cv = document.getElementById("tk-lane"); if (!s || !t || !cv || !t.res) return;
  const tl = tlOf(s), o = tl.occ.find(x => x.pos === r.m); if (!o) return;
  const R = t.res, N = tl.notes.filter(x => x.pos === o.pos && x.sing && !x.tiedInto).map(x => { const n = R.notes.find(y => y.pos === x.pos && y.k === x.k && !y.pickup); return {...x, midi:x.midi+(n?.target || 0)/100, startMs:x.startMs+(n?.offset || 0), st:n?.pSt, excluded:t.original && n?.target == null}; }).filter(x=>!x.excluded);
  const toSong = ms => ms - t.rec.at + t.rec.fromMs;
  const dots = R.notes.filter(n => n.pos === o.pos && !n.missed && (n.actual ?? n.cents) != null).map(n => ({ t: toSong(n.recMs) + (n.attack ?? n.onsetMs ?? 0) + 30, midi: n.midi + (n.actual ?? n.cents) / 100, st: n.pSt }));
  const lane = voice => drawLane(cv, { notes: N, voice, dots: voice ? null : dots, from: o.startMs - o.lenMs * 0.1, to: o.startMs + o.lenMs * 1.1, h: 150 });
  lane(null);
  VDB.get("trk:" + t.id).then(k => { if (!k) return; const off = (R.octave || 0); lane(k.v.map((v, i) => ({ t: toSong(k.t0 + i * k.step), midi: v == null ? null : v / 10 - off }))); }, () => {});
};
ACT["sheet-close"] = b => go(b.dataset.href);
ACT.why = b => toast(b.dataset.why);

/* ── 기록 #log · #log/<곡> · #log/<곡>/vs/<a>-<b> — 흐름 선 · 녹음마다 마디 막대 줄 · 나란히 듣기 ── */
const LOGV = { metric: "total" };
const whenOf = (t, o) => md(t.at) === md(o.at) ? hm(t.at) : md(t.at);   /* 같은 날 둘이면 시각으로 가른다 */
const songLink = (ic, href, t, sub, end) => `<a class="songrow" href="${href}">${IC[ic]}<span class="t"><b>${t}</b><span class="tiny muted">${sub}</span></span>${end || icx("chev", "chev")}</a>`;
function previousRow(s){
  return songLink("log", "#log/" + esc(s.previousSongId), "이전 녹음 " + previousTakes(s).length + "개", "마디가 달라 녹음 당시 기준으로 표시해요");
}
VIEWS.log = r => {
  if (!r.sid) { head({ title: "기록", sub: `녹음 ${Object.values(TAKES).filter(t => t && t.res && !t.res.silent).length}번` });
    const S = songList().filter(s => takeList(s.id).length || previousTakes(s).length);
    return S.length ? `<div class="listgap">${S.map(s => { const T = takeList(s.id).filter(t => t.res && !t.res.silent).map(viewOf).filter(v => v.res.total != null), same = T.filter(v => v.res.version === T[0].res.version && v.original === T[0].original && v.scope === T[0].scope), d = same.length > 1 ? same[0].res.total - same[same.length - 1].res.total : null;
        return `<a class="songrow" href="#log/${esc(s.id)}">${IC.log}<span class="t"><b>${esc(s.title)}</b><span class="tiny muted num">녹음 ${takeList(s.id).filter(t => t.res && !t.res.silent).length + previousTakes(s).length}번 · ${same.length ? same.slice().reverse().map(v => v.res.total).slice(-8).join(" → ") : "—"}</span></span>${d != null ? `<span class="st ${d >= 0 ? "ok" : "warn"}">${d === 0 ? "＝" : d > 0 ? "▲" : "▼"}${Math.abs(d)}</span>` : ""}${icx("chev", "chev")}</a>`; }).join("")}</div>`
      : `<div class="card stack center"><p class="lead">아직 녹음이 없어요</p><p class="sub">곡에서 한 번 부르면 여기에 점수 흐름과 마디 막대가 쌓여요.</p><a class="btn pri" href="#songs">곡에서 부르기</a></div>`; }
  const s = songOf(r.sid); if (!s) return notFound();
  loadVocalRef(s);
  const ALL = takeList(s.id).filter(t => t.res), sid = esc(s.id);
  const main = primarySong(s.id), oldCount = previousTakes(s).length;
  head({ title: (main.id === s.id ? "녹음 기록 · " : "이전 녹음 · ") + main.title,
    sub: oldCount ? `전체 ${ALL.length + oldCount}개 · 새 악보 ${ALL.length}개` : `녹음 ${ALL.length}개${ALL.length ? " · " + md(ALL[ALL.length - 1].at) + "부터" : ""}`,
    back: ["#song/" + main.id, main.title] });
  if (r.vs) return vsView(s, r.vs);
  const archive = previousTakes(s).length ? previousRow(s) : "";
  if (!ALL.length && archive) return archive;
  if (!ALL.length) return `<div class="card stack center"><p class="lead">아직 녹음이 없어요</p><a class="btn pri" href="#song/${sid}/sing/all">전체 한 번 부르기</a></div>`;
  /* 고른 녹음 — 주소의 /t/<녹음> · 없으면 보이는 목록의 가장 최근 */
  const stars = takeStars(), scopes = [...new Map(ALL.map(t => [t.scope, t.scopeLabel || takeScope(s, t).label])).entries()];
  const F = { star: !!LOGF.star, scope: scopes.some(([k]) => k === LOGF.scope) ? LOGF.scope : "" };
  const shown = ALL.filter(t => (!F.star || stars.has(t.id)) && (!F.scope || t.scope === F.scope));
  const pick = TAKES[r.tid] && TAKES[r.tid].song === s.id && TAKES[r.tid].res ? TAKES[r.tid] : shown[0] || ALL[0], V = viewOf(pick);
  const T = ALL.filter(t => !t.res.silent), VT = T.map(viewOf);
  const tl = tlOf(s), POS = tl.occ.filter(o => o.sing).map(o => o.pos);
  const tag = v => !v.res || v.res.silent ? "측정 부족" : `${v.original ? "원곡" : "악보"} · ${VCA.LEVELS[v.level]?.name || ""}`;
  const totalTxt = v => !v.res || v.res.silent || v.res.total == null ? "측정 부족" : v.res.total + "점";
  /* 고른 녹음 요약 + 내 음정 그래프(녹음 전체를 마디 구간으로 넘기며 듣기) */
  const R = V.res, sc = takeScope(s, pick), on = stars.has(pick.id);
  const bar = !R.silent || have("rec:" + pick.id) ? cmpBar(s, { a: pick.from, z: pick.to, whole: true, cls: "inline", title: `${sc.label} 전체 듣기 · 그래프가 따라가요`, k: CMP.pick || "rec:" + pick.id,
    opts: [["rec:" + pick.id, "내 녹음", have("rec:" + pick.id) ? "" : NO_REC], ["orig", "원곡"], ["score", "악보 음"]] }) : "";
  const selCard = `<section class="card stack lg-pick" id="lg-pick" aria-label="고른 녹음">
      <div class="row"><span class="t"><b>${md(pick.at)} ${hm(pick.at)} · ${esc(sc.label)}</b><span class="tiny muted">${R.silent ? "판정할 목소리가 부족했던 녹음" : esc(tag(V)) + " 기준"}${pick.reps > 1 ? ` · ${pick.rep}/${pick.reps}번째` : ""}</span></span><span class="sp"></span>
        <b class="lg-total num">${totalTxt(V)}</b>${starBtn(pick, on)}</div>
      ${R.silent ? "" : `<div class="three num"><span><span class="tiny muted">음정</span><b>${R.pitch ?? "—"}</b></span><span><span class="tiny muted">박자</span><b>${R.timing ?? "—"}</b></span><span><span class="tiny muted">틀린 음</span><b>${(R.notes || []).filter(n => !n.missed && (n.pSt === "bad" || n.tSt === "bad")).length}</b></span></div>`}
      <div class="btns"><a class="btn" href="#song/${sid}/take/${esc(pick.id)}">판정 자세히</a><a class="btn" href="#song/${sid}/sing/${esc(pick.scope)}">${IC.play} 이 구간 다시</a></div>
      ${R.silent ? "" : `<details class="fold" id="lg-basis-f"${LOGF.basisOpen ? " open" : ""}><summary>채점 기준<span class="sum">${esc(tag(V))} — 바꾸면 모든 기록을 같은 기준으로 다시 매겨요</span></summary><div class="in"><div id="judge-basis">${basisTabs(s, V)}</div></div></details>`}
    </section>`;
  /* 녹음 목록 — 전체 · ★ · 구간. 줄 = 고르기(그래프) + ★ */
  const rows = shown.map(t => { const v = viewOf(t), M = {}; ((v.res && v.res.measures) || []).forEach(m => { if (!m.empty) M[m.pos] = m.st; }); const sel = t.id === pick.id;
    return `<div class="hrow${sel ? " on" : ""}${t.res.silent ? " silent" : ""}"><a class="hsel" href="#log/${sid}/t/${esc(t.id)}" data-act="log-pick" data-tid="${esc(t.id)}"${sel ? ' aria-current="true"' : ""} aria-label="${md(t.at)} ${hm(t.at)} ${esc(t.scopeLabel || "")} ${totalTxt(v)} — 음정 그래프 보기"><span class="hd8 num">${md(t.at)} ${hm(t.at)}<br><span class="muted">${esc(t.scopeLabel || "")}${t.res.silent ? "" : t.res.version === 2 ? "" : " · 이전"}</span></span><span class="cells">${t.res.silent ? `<span class="tiny muted">측정 부족</span>` : POS.map(p => `<i class="${M[p] || "na"}"></i>`).join("")}</span><span class="hs num">${t.res.silent || v.res.total == null ? "—" : v.res.total}</span></a>${starBtn(t, stars.has(t.id))}</div>`; }).join("");
  const nStar = ALL.filter(t => stars.has(t.id)).length;
  const list = `<section class="stack tight" id="lg-list"><div class="sec-t"><span>녹음 목록</span><span class="tiny">${shown.length}개 · 누르면 위 그래프로</span></div>
      <div class="lg-filter"><div class="seg" role="group" aria-label="녹음 거르기"><button data-act="log-f" data-k="star" data-v="" aria-pressed="${!F.star}" class="${F.star ? "" : "on"}">전체 ${ALL.length}</button><button data-act="log-f" data-k="star" data-v="1" aria-pressed="${F.star}" class="${F.star ? "on" : ""}">★ 즐겨찾기 ${nStar}</button></div>
        ${scopes.length > 1 ? `<select class="in lg-scope" data-change="log-scope" aria-label="구간으로 거르기"><option value="">모든 구간</option>${scopes.map(([k, l]) => `<option value="${esc(k)}"${F.scope === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>` : ""}</div>
      ${shown.length ? `<div class="heat">${rows}</div>` : `<p class="small">${F.star ? "즐겨찾기한 녹음이 없어요 — 줄 끝 ☆ 을 눌러 넣어요." : "이 구간 녹음이 없어요."}</p>`}
      <p class="limit">막대 = 마디 판정(높은 ✓ · 중간 ! · 낮은 ✕). 점수는 지금 고른 기준(${esc(tag(V))})으로 다시 매긴 값이에요. 「이전」은 예전 판정판 기록이에요.</p></section>`;
  /* 흐름 — 최신 녹음과 같은 판정판 · 같은 기준(원곡/악보)으로 매긴 것만 잇는다 */
  const base = VT.find(v => v.res.total != null), asc = base ? VT.filter(v => v.res.version === base.res.version && v.original === base.original && v.res.total != null).reverse() : [];
  const vals = asc.map(v => LOGV.metric === "pitch" ? v.res.pitch : LOGV.metric === "timing" ? v.res.timing : v.res.total), oneDay = asc.length && md(asc[0].at) === md(asc[asc.length - 1].at), labs = asc.map(v => oneDay ? hm(v.at) : md(v.at));
  const byScope = {}; VT.forEach(v => { if (v.res.total == null) return; const k = v.scope + "@" + (v.res.version || 1) + "@" + (v.original ? "o" : "s"); (byScope[k] = byScope[k] || []).push(v); });
  const pairs = Object.keys(byScope).filter(k => byScope[k].length >= 2).map(k => { const L = byScope[k]; return [L[L.length - 1], L[0], L[0].scopeLabel || L[0].scope]; });
  const W0 = Math.min(1180, window.innerWidth) - (window.innerWidth < 900 ? 26 : 50);
  /* 나란히 듣기 — 같은 구간 처음 ↔ 마지막 중 가장 최근 것 하나를 여기서 바로 */
  let side = "";
  if (pairs.length) { const [pa, pb, pl] = pairs[0], MA = {}, MB = {}; (pa.res.measures || []).forEach(m => { if (!m.empty && m.score != null) MA[m.pos] = m; }); (pb.res.measures || []).forEach(m => { if (!m.empty && m.score != null) MB[m.pos] = m; });
    const both = Object.keys(MB).map(Number).filter(p => MA[p]), best = both.sort((x, y) => (MB[y].score - MA[y].score) - (MB[x].score - MA[x].score))[0];
    side = `<section class="card stack" data-vs="${esc(pa.id)}-${esc(pb.id)}" data-pos="${best || 0}"><div class="row"><b style="font-size:16px">나란히 듣기 · ${esc(pl)}</b><span class="sp"></span><span class="st ${pb.res.total >= pa.res.total ? "ok" : "warn"}">${pb.res.total >= pa.res.total ? "✓ 좋아짐" : "! 내려감"}</span></div>
      ${best ? `<div class="lane-box"><canvas class="lane" id="lg-vs" aria-label="${esc(posLabel(s, best))}마디 — 예전 점선 · 지금 실선"></canvas></div><div class="legend"><span><i class="o"></i>예전 ${whenOf(pa, pb)}</span><span><i class="v"></i>지금 ${whenOf(pb, pa)}</span><span><i class="t"></i>${pb.original ? "원곡 가수" : "악보"} 음 · ${esc(posLabel(s, best))}마디</span></div>` : ""}
      <div class="ev"><span class="k">전체</span><span class="v">${pa.res.total} → ${pb.res.total}점</span><span class="st ${pb.res.total >= pa.res.total ? "ok" : "warn"}">${pb.res.total >= pa.res.total ? "✓" : "!"}</span>
        ${best ? `<span class="k">${esc(posLabel(s, best))}마디</span><span class="v">${MA[best].score} → ${MB[best].score}점</span><span class="st ${MB[best].score >= MA[best].score ? "ok" : "warn"}">${MB[best].score >= MA[best].score ? "✓" : "!"}</span>` : ""}</div>
      ${best ? cmpBar(s, { a: best, z: best, cls: "inline", title: `${posLabel(s, best)}마디 바꿔 듣기`, k: CMP.pick || "rec:" + pb.id, opts: vsOpts(pa, pb) }) : ""}
      <a class="btn full" href="#log/${sid}/vs/${esc(pa.id)}-${esc(pb.id)}">${IC.vs} 다른 마디도 바꿔 듣기</a></section>`; }
  const trend = vals.length ? `<section class="stack tight"><div class="sec-t"><span>점수 흐름</span><span class="tiny">${base.original ? "원곡" : "악보"} 기준 · ${esc(VCA.LEVELS[base.level]?.name || "")}</span></div><div class="seg" role="group" aria-label="볼 숫자">${[["total", "전체 점수"], ["pitch", "음정"], ["timing", "박자"]].map(([k, n]) => `<button data-act="log-m" data-v="${k}" aria-pressed="${LOGV.metric === k}" class="${LOGV.metric === k ? "on" : ""}">${n}</button>`).join("")}</div>
    <div class="lane-box" id="lg-trend" data-v="${esc(JSON.stringify(vals))}" data-l="${esc(JSON.stringify(labs))}">${trendSvg(vals, labs, W0)}</div></section>` : "";
  return `${archive}<div class="takegrid lg-grid"><div class="stack">${selCard}${pgHtml(s, V, { bar })}</div><aside class="stack">${list}</aside></div>
    ${trend}
    ${side || `<p class="sub">같은 구간을 두 번 넘게 부르면 처음과 마지막을 나란히 견줘요.</p>`}
    ${pairs.length > 1 ? `<section class="stack tight"><div class="sec-t">다른 구간 처음 ↔ 마지막</div>${pairs.slice(1).map(([a, b, l]) => `<a class="songrow" href="#log/${sid}/vs/${esc(a.id)}-${esc(b.id)}">${IC.vs}<span class="t"><b>${esc(l)}</b><span class="tiny muted num">${md(a.at)} ${a.res.total}점 → ${md(b.at)} ${b.res.total}점</span></span><span class="st ${b.res.total >= a.res.total ? "ok" : "warn"}">${b.res.total >= a.res.total ? "▲" : "▼"}${Math.abs(b.res.total - a.res.total)}</span></a>`).join("")}</section>` : ""}`;
};
/* 녹음 목록 거르기 — 이 기기에 기억(전체/★ · 구간) */
const LOGF = Object.assign({ star: false, scope: "", basisOpen: false }, lsGet("vc.logf", {}) || {});
const saveLogf = () => lsPut("vc.logf", { star: LOGF.star, scope: LOGF.scope });
const starBtn = (t, on) => `<button class="iconbtn hstar${on ? " on" : ""}" data-act="take-star" data-tid="${esc(t.id)}" aria-pressed="${on}" aria-label="${md(t.at)} ${hm(t.at)} 녹음 ${on ? "즐겨찾기에서 빼기" : "즐겨찾기"}">${on ? IC.star : IC.starO}</button>`;
ACT["log-f"] = b => { LOGF.star = b.dataset.v === "1"; saveLogf(); cmpOff(); render(); };
ACT["log-scope"] = b => { LOGF.scope = b.value; saveLogf(); cmpOff(); render(); };
/* 녹음 고르기 — 주소만 바꿔(뒤로 가기 기록 · 맨 위로 튀기 없이) 그래프 칸을 새로 그리고, 폰에선 그래프로 올려 준다 */
ACT["log-pick"] = b => {
  const r = route(), h = "#log/" + encodeURIComponent(r.sid) + "/t/" + encodeURIComponent(b.dataset.tid);
  if (location.hash === h) return; cmpOff(); history.replaceState(null, "", h); render();
  const top = document.getElementById("lg-pick"); if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
};
document.addEventListener("toggle", e => { if (e.target && e.target.id === "lg-basis-f") LOGF.basisOpen = e.target.open; }, true);
ACT["log-m"] = b => { LOGV.metric = b.dataset.v; render(); };
/* 흐름 선 — 실제 칸 너비로 그려 글이 줄지 않게. 첫 값 · 마지막 값만 숫자, 날짜 셋 */
function trendSvg(vals, labs, W){
  W = Math.max(280, Math.round(W || 640)); const H = 140, n = vals.length, v = vals.map(x => x == null ? null : x), ok = v.filter(x => x != null);
  if (!ok.length) return `<p class="sub" style="padding:12px">숫자가 없어요</p>`;
  const lo = Math.max(0, Math.min(...ok) - 10), hi = Math.min(100, Math.max(...ok) + 5), X = i => n === 1 ? W / 2 : 28 + i * (W - 56) / (n - 1), Y = x => 18 + (1 - (x - lo) / Math.max(1, hi - lo)) * (H - 50);
  const pts = v.map((x, i) => x == null ? null : [X(i), Y(x), x, i]).filter(Boolean), f = pts[0], l = pts[pts.length - 1];
  const li = [...new Set([0, Math.floor((n - 1) / 2), n - 1])];
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="점수 ${ok[0]}에서 ${ok[ok.length - 1]}으로">
    <line x1="16" x2="${W - 16}" y1="${H - 26}" y2="${H - 26}" stroke="var(--line)"/>
    <polyline fill="none" stroke="var(--voice)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${pts.map(p => p[0] + "," + p[1]).join(" ")}"/>
    ${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${p === l ? 5 : 3}" fill="var(--voice)"/>`).join("")}
    ${pts.length > 1 ? `<text x="${f[0] + 8}" y="${f[1] - 9}" font-size="12" fill="var(--muted)">${f[2]}</text>` : ""}<text x="${l[0] - (pts.length > 1 ? 8 : 0)}" y="${l[1] - 10}" text-anchor="${pts.length > 1 ? "end" : "middle"}" font-size="12" font-weight="700" fill="var(--ink)">${l[2]}${LOGV.metric === "total" ? "점" : ""}</text>
    ${li.map(i => `<text x="${X(i)}" y="${H - 8}" text-anchor="${n > 1 && i === 0 ? "start" : n > 1 && i === n - 1 ? "end" : "middle"}" font-size="12" fill="var(--muted)">${esc(labs[i] || "")}</text>`).join("")}</svg>`;
}
/* 나란히 — 같은 자리 마디끼리 */
const VS = { pos: 0 };
function vsView(s, ids){
  const a0 = TAKES[ids[0]], b0 = TAKES[ids[1]], sid = esc(s.id);
  if (a0?.res && b0?.res && a0.res.version !== b0.res.version) return `<section class="card">판정 기준이 다른 기록끼리는 점수를 비교하지 않아요. <a href="#log/${sid}">기록으로</a></section>`;
  if (!a0 || !b0 || !a0.res || !b0.res || a0.res.silent || b0.res.silent) return `<div class="card stack"><p class="lead">비교할 녹음을 못 찾았어요</p><a class="btn" href="#log/${sid}">기록으로</a></div>`;
  /* 둘 다 지금 고른 기준(원곡/악보 · 채점 단계)으로 다시 매긴 사본 — 한쪽만 원곡과 맞으면 둘 다 악보로 견준다 */
  let a = viewOf(a0), b = viewOf(b0); const lv = levelOf();
  if (a.original !== b.original) { a = compareTake(s, reviewCache.get(a0.id) || a0, null, lv); b = compareTake(s, reviewCache.get(b0.id) || b0, null, lv); }
  if (a.res.total == null || b.res.total == null) return `<div class="card stack"><p class="lead">비교할 점수가 없어요</p><p class="small">한쪽 녹음에서 기준과 맞춰 볼 음이 부족했어요(측정 부족).</p><a class="btn" href="#log/${sid}">기록으로</a></div>`;
  const basisNote = `<p class="limit">${a.original ? "원곡 가수" : "악보"} 기준 · ${esc(VCA.LEVELS[a.level]?.name || "")} 단계로 둘 다 다시 매긴 점수예요.${viewOf(a0).original !== viewOf(b0).original ? " 한쪽만 원곡 자료와 맞아 둘 다 악보 기준으로 견줬어요." : ""}</p>`;
  const MA = {}, MB = {}; (a.res.measures || []).forEach(m => { if (!m.empty && m.score != null) MA[m.pos] = m; }); (b.res.measures || []).forEach(m => { if (!m.empty && m.score != null) MB[m.pos] = m; });
  const both = Object.keys(MB).map(Number).filter(p => MA[p]).sort((x, y) => x - y);
  if (!both.includes(VS.pos)) VS.pos = both.slice().sort((x, y) => (MB[y].score - MA[y].score) - (MB[x].score - MA[x].score))[0] || both[0] || 0;
  const avg = (R, k) => { const L = R.notes.filter(n => !n.missed && n[k] != null); return L.length ? Math.round(L.reduce((q, n) => q + Math.abs(n[k]), 0) / L.length) : null; };
  const st = (o, n, lowGood) => n == null || o == null ? "none" : (lowGood ? n <= o : n >= o) ? "ok" : "warn";
  const pa = avg(a.res, "cents"), pb = avg(b.res, "cents"), ta = avg(a.res, "onsetMs"), tb = avg(b.res, "onsetMs");
  const sa = a.res.notes.filter(n => n.sSt), sb = b.res.notes.filter(n => n.sSt), ra = sa.length ? Math.round(sa.reduce((q, n) => q + n.ratio, 0) / sa.length * 100) : null, rb = sb.length ? Math.round(sb.reduce((q, n) => q + n.ratio, 0) / sb.length * 100) : null;
  const wa = whenOf(a, b), wb = whenOf(b, a);
  return `<section class="card stack"><div class="row"><b style="font-size:16px">나란히 · ${esc(b.scopeLabel || "")}</b><span class="sp"></span><span class="st ${b.res.total >= a.res.total ? "ok" : "warn"}">${b.res.total >= a.res.total ? "✓ 좋아짐" : "! 내려감"}</span></div>
    <div class="ev"><span class="k">전체</span><span class="v">${a.res.total} → ${b.res.total}점</span><span class="st ${st(a.res.total, b.res.total)}">${ST_ICON[st(a.res.total, b.res.total)]}</span>
      <span class="k">음정 평균 어긋남</span><span class="v">${pa ?? "—"}¢ → ${pb ?? "—"}¢</span><span class="st ${st(pa, pb, 1)}">${ST_ICON[st(pa, pb, 1)]}</span>
      <span class="k">박자 평균 어긋남</span><span class="v">${ta == null ? "—" : ta + "ms"} → ${tb == null ? "—" : tb + "ms"}</span><span class="st ${st(ta, tb, 1)}">${ST_ICON[st(ta, tb, 1)]}</span>
      ${ra != null || rb != null ? `<span class="k">스타카토 음 길이</span><span class="v">${ra == null ? "—" : ra + "%"} → ${rb == null ? "—" : rb + "%"}</span><span class="st ${st(ra, rb, 1)}">${ST_ICON[st(ra, rb, 1)]}</span>` : ""}</div>
    <p class="tiny muted num">${md(a.at)} ${hm(a.at)} ↔ ${md(b.at)} ${hm(b.at)}</p>${basisNote}</section>
    <section><div class="sec-t">마디마다 — 눌러서 선 겹쳐 보기</div><div class="mgrid">${both.map(p => mtCell("button", `${MB[p].st}${VS.pos === p ? " sel" : ""}`, `data-act="vs-pos" data-pos="${p}"`, esc(MB[p].label), `${MA[p].score}→${MB[p].score}`, "", `${MB[p].score >= MA[p].score ? "▲" : "▼"}${Math.abs(MB[p].score - MA[p].score)}`)).join("")}</div></section>
    ${VS.pos ? `<section class="card stack"><b>${esc(posLabel(s, VS.pos))}마디</b><div class="lane-box"><canvas class="lane" id="vs-lane"></canvas></div><div class="legend"><span><i class="o"></i>예전 ${wa}</span><span><i class="v"></i>지금 ${wb}</span><span><i class="t"></i>악보 음</span></div>
      ${cmpBar(s, { a: VS.pos, z: VS.pos, cls: "inline", title: "같은 자리 바꿔 듣기", k: CMP.pick || "rec:" + b.id, opts: vsOpts(a, b),
        note: !have("rec:" + a.id) || !have("rec:" + b.id) ? "녹음 소리는 부른 기기에만 있어요 — 없는 쪽은 선 그림으로만 견줘요." : "" })}</section>` : ""}`;
}
ACT["vs-pos"] = b => { VS.pos = +b.dataset.pos; render(); };
/* 예전 · 지금 · 원곡 · 악보 음 — 이 기기에 소리가 있는 녹음만 */
const vsOpts = (a, b) => [...(have("rec:" + a.id) ? [["rec:" + a.id, "예전 녹음"]] : []), ...(have("rec:" + b.id) ? [["rec:" + b.id, "지금 녹음"]] : []), ["orig", "원곡"], ["score", "악보 음"]];
/* 두 녹음의 목소리 선을 한 마디 위에 겹쳐 그린다 */
async function vsLanes(cv, s, a, b, pos){
  const tl = tlOf(s), o = tl.occ.find(x => x.pos === pos); if (!o) return;
  const N = tl.notes.filter(x => x.pos === o.pos && x.sing && !x.tiedInto);
  /* 상세 선(trk)이 이 기기에 없으면 음마다 잰 높이만 점으로 — 있지 않은 선을 이어 그리지 않는다 */
  const toSong = (t, ms) => ms - t.rec.at + t.rec.fromMs;
  const line = async t => { if (!t.rec) return null; const k = have("trk:" + t.id) ? await VDB.get("trk:" + t.id).catch(() => null) : null, off = t.res.octave || 0;
    return k && k.v ? k.v.map((v, i) => ({ t: toSong(t, k.t0 + i * k.step), midi: v == null ? null : v / 10 - off })) : null; };
  const dots = t => !t.rec ? [] : t.res.notes.filter(n => n.pos === o.pos && !n.missed && Number.isFinite(n.actual ?? n.cents)).map(n => ({ t: toSong(t, n.recMs) + (n.attack ?? n.onsetMs ?? 0) + 30, midi: n.midi + (n.actual ?? n.cents) / 100, st: n.pSt }));
  const [la, lb] = await Promise.all([line(a), line(b)]);
  drawLane(cv, { notes: N, old: la, voice: lb, oldDots: la ? null : dots(a), dots: lb ? null : dots(b), from: o.startMs - o.lenMs * 0.1, to: o.startMs + o.lenMs * 1.1, h: 150 });
}
AFTER.log = async r => {
  pgMount();
  const tb = document.getElementById("lg-trend"); if (tb && tb.clientWidth) try { tb.innerHTML = trendSvg(JSON.parse(tb.dataset.v), JSON.parse(tb.dataset.l), tb.clientWidth - 2); } catch (e) {}
  const s = songOf(r.sid); if (!s) return;
  const lv = document.getElementById("lg-vs"), card = lv && lv.closest("[data-vs]");
  if (card) { const [ia, ib] = card.dataset.vs.split("-"); if (TAKES[ia] && TAKES[ib]) await vsLanes(lv, s, viewOf(TAKES[ia]), viewOf(TAKES[ib]), +card.dataset.pos); }
  if (!r.vs || !VS.pos) return; const cv = document.getElementById("vs-lane"); if (!cv) return;
  if (TAKES[r.vs[0]] && TAKES[r.vs[1]]) await vsLanes(cv, s, viewOf(TAKES[r.vs[0]]), viewOf(TAKES[r.vs[1]]), VS.pos);
};

/* ── 설정 #settings — 지연 맞추기 · 앞 여유 · 반복 ── */
const CAL = { st: "", msg: "" };
VIEWS.settings = () => {
  head({ title: "설정", back: ["#today", "오늘"] });
  const P = prefOf();
  return `${habitSettingsRow()}
    <section class="card stack"><div class="sec-t">지연 맞추기 — 한 번만</div>
      <p class="small">폰 · 컴퓨터는 소리를 내고 마이크로 듣는 데 시간이 조금 걸려요. 이 값을 알아야 박자를 정확히 재요.</p>
      <p class="small"><b>스피커</b>면 조용한 곳에서 그냥 두면 마이크가 딸깍을 들어요. <b>헤드폰</b>이면 딸깍 8번에 맞춰 손뼉을 쳐요.</p>
      <div class="row"><span class="small">지금 값</span><b class="num">${P.latencyMs == null ? "아직 안 맞춤" : P.latencyMs + "ms"}</b>${P.latencyAt ? `<span class="tiny muted">${md(P.latencyAt)}</span>` : ""}</div>
      <button class="btn pri" data-act="cal-go" ${CAL.st === "run" ? "disabled" : ""}>${CAL.st === "run" ? "듣는 중…" : IC.play + " 딸깍 8번으로 맞추기"}</button>
      <p class="small num" id="cal-msg" aria-live="polite">${esc(CAL.msg)}</p></section>
    <section class="card stack" id="judge-basis"><div class="sec-t">채점 단계</div>${levelTabs()}<p class="limit">녹음 원본과 저장된 점수는 그대로 두고, 판정 · 기록 · 비교 화면이 이 단계로 다시 매겨요.</p></section>
    <section class="card stack"><div class="sec-t">소리 · 음량</div>
      ${volControls({ note: "녹음할 때 반주가 작게 들리면 150~250%로 올려 보세요. 100%를 넘겨도 소리가 찢어지지 않게 자동 조절해요." })}</section>
    <section class="card stack"><div class="sec-t">소절 · 마디 연습</div>
      <div><span class="small">앞 여유</span><div class="chips">${["auto", 0, 1, 2].map(v => `<button class="chip" data-act="pre-set" data-v="${v}" aria-pressed="${P.preBars === v}">${preName(v)}</button>`).join("")}</div></div>
      <div><span class="small">마디 연습 반복 기본</span><div class="chips">${[1, 3, 5].map(n => `<button class="chip" data-act="reps-set" data-v="${n}" aria-pressed="${P.reps === n}">${n}번</button>`).join("")}</div></div>
      <p class="limit">자동 = 고른 구간 앞 1마디 이상 · 4초 이상부터 반주. 반주가 없으면 그동안 딸깍.</p></section>
    <section class="card flat stack tight"><div class="sec-t">이 기기 저장소</div><p class="small num">파일 ${HAVE.size}개 · 녹음과 직접 고른 파일은 이 기기에만 있어요. 맥에서 등록한 곡은 로그인한 기기에서 다시 받을 수 있어요.</p></section>`;
};
ACT["reps-set"] = b => { savePref({ reps: +b.dataset.v }).then(() => render()); };
ACT["cal-go"] = async () => {
  if (!LIVE.pref && db) { toast("설정을 아직 못 읽었어요 — 잠깐 뒤 다시 눌러 주세요"); return; }
  CAL.st = "run"; CAL.msg = "딸깍을 들어요…"; render();
  try { const r = await VA.calibrate(k => { const m = document.getElementById("cal-msg"); if (m) m.textContent = `딸깍 ${k}/8`; });
    CAL.st = ""; if (r.ms == null) CAL.msg = r.why + " — 볼륨을 올리거나 손뼉을 크게 쳐 주세요";
    else { CAL.msg = `${r.hits}/8번 들림 · 지연 ${r.ms}ms${r.spread > 60 ? ` (흔들림 ${r.spread}ms — 한 번 더 해 보면 좋아요)` : ""}`; await savePref({ latencyMs: r.ms, latencyAt: nowIso(), latencyHits: r.hits }); } }
  catch (e) { CAL.st = ""; CAL.msg = e.message || String(e); }
  finally { VA.releaseMic(); }
  render();
};
