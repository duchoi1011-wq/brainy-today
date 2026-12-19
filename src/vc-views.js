/* ── 보컬 코치: 화면 — 오늘 · 곡 · 곡 지도(소절 · 포인트) · 부르기 · 판정 · 기록 · 설정 ── */
const notFound = () => `<div class="card stack center"><p class="lead">이 곡을 못 찾았어요</p><p class="sub">${LIVE.song ? "지워졌거나 주소가 바뀌었어요." : "곡 목록을 불러오는 중이에요…"}</p><a class="btn" href="#songs">곡 목록</a></div>`;
const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || "#888";
const stOf = s => s >= 85 ? "ok" : s >= 70 ? "warn" : "bad";
const sgn = (v, u) => v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + (u || "");
const takeScope = (s, t) => scopeOf(s, t.scope) || { label: t.scopeLabel || "구간", from: t.from, to: t.to };
const lastTake = (sid, scope) => takeList(sid).find(t => !scope || t.scope === scope);
const weekAgo = () => new Date(Date.now() - 7 * 86400000).toISOString();

/* ── 음정 길 그리기 (canvas) — 악보 음 막대 + 내 목소리 선(+ 지난번 점선) · 지금 줄 · 포인트 구역 ── */
function drawLane(cv, o){
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || cv.parentNode.clientWidth || 360, H = o.h || 200;
  cv.style.height = H + "px"; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const N = o.notes || [], ms = N.map(x => x.midi).concat((o.voice || []).filter(p => p.midi != null).map(p => p.midi));
  let lo = Math.min(...N.map(x => x.midi), 127) - 3, hi = Math.max(...N.map(x => x.midi), 0) + 3; if (!isFinite(lo) || hi - lo < 8) { const c = N.length ? (lo + hi) / 2 : (ms.length ? VCA.median(ms) : 64); lo = c - 6; hi = c + 6; }
  const X = t => (t - o.from) / (o.to - o.from) * W, Y = m => H - 14 - (m - lo) / (hi - lo) * (H - 28);
  (o.zones || []).forEach(z => { g.fillStyle = cssv("--zone"); g.fillRect(X(z.startMs), 0, X(z.startMs + z.lenMs) - X(z.startMs), H); g.fillStyle = cssv("--accent"); g.font = "600 11px " + cssv("--g-font"); g.fillText(z.label, X(z.startMs) + 4, 13); });
  (o.bars || []).forEach(t => { g.strokeStyle = cssv("--line"); g.lineWidth = 1; g.beginPath(); g.moveTo(X(t) + .5, 0); g.lineTo(X(t) + .5, H); g.stroke(); });
  const stc = { ok: cssv("--ok"), warn: cssv("--warn"), bad: cssv("--bad") };
  N.forEach(x => { const x0 = X(x.startMs), x1 = X(x.startMs + x.durMs), y = Y(x.midi); if (x1 < 0 || x0 > W) return;
    g.fillStyle = x.st ? stc[x.st] + "33" : cssv("--target"); g.strokeStyle = x.st ? stc[x.st] : cssv("--target-line"); g.lineWidth = 1;
    g.beginPath(); g.roundRect ? g.roundRect(x0, y - 5, Math.max(3, x1 - x0 - 2), 10, 3) : g.rect(x0, y - 5, Math.max(3, x1 - x0 - 2), 10); g.fill(); g.stroke();
    if (x.lyric && x1 - x0 > 14) { g.fillStyle = cssv("--muted"); g.font = "12px " + cssv("--g-font"); g.fillText(String(x.lyric).slice(0, 6), x0 + 2, y + 18 > H ? y - 8 : y + 18); } });
  const line = (P, col, dash, w) => { if (!P || !P.length) return; g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); let on = false, pt = null;
    P.forEach(p => { if (p.midi == null || p.t < o.from - 200 || p.t > o.to + 200 || (pt != null && p.t - pt > 120)) { on = false; } if (p.midi == null) { pt = null; return; } const x = X(p.t), y = Y(Math.max(lo - 1, Math.min(hi + 1, p.midi))); if (on) g.lineTo(x, y); else g.moveTo(x, y); on = true; pt = p.t; }); g.stroke(); g.setLineDash([]); };
  line(o.old, cssv("--voice-old"), [5, 4], 2);
  line(o.voice, cssv("--voice"), null, 3);
  if (o.dots) o.dots.forEach(d => { g.fillStyle = stc[d.st] || cssv("--voice"); g.beginPath(); g.arc(X(d.t), Y(d.midi), 4, 0, 7); g.fill(); });
  if (o.now != null) { g.strokeStyle = cssv("--now"); g.lineWidth = 2; g.beginPath(); g.moveTo(X(o.now), 0); g.lineTo(X(o.now), H); g.stroke(); }
}

/* ── 오늘 ── */
VIEWS.today = () => {
  head({ title: "보컬 코치", sub: QERR ? "! " + QERR : (db ? (LIVE.song ? "✓ 저장됨" : "기록 불러오는 중…") : "연결 전 — 이 기기에만 저장") });
  const S = songList(), T = Object.values(TAKES).filter(t => t && !t.gone && t.res && !t.res.silent).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const L = T.find(t => t.fb && t.fb.state === "done" && t.fb.data && t.fb.data.change) || T[0], ls = L && songOf(L.song);
  let one;
  if (!S.length) one = `<section class="card stack"><p class="sub">처음이에요</p><p class="lead">곡을 하나 넣어요</p><p class="small">악보 사진과 MR 을 넣으면 맥 Claude 가 음표 초안을 만들어요. 예시 곡으로 먼저 흐름을 해 봐도 돼요.</p>
    <a class="btn pri big full" href="#add">+ 곡 넣기</a><button class="btn full" data-act="add-sample">예시 곡으로 해 보기</button></section>`;
  else if (L && ls) { const sc = takeScope(ls, L), ch = L.fb && L.fb.data && L.fb.data.change;
    one = `<section class="card stack"><p class="sub">오늘 한 가지</p><p class="lead">${esc(ls.title)} · ${esc(sc.label)}</p>
      ${ch ? `<div class="mark"><b>지난번 바꿀 한 가지</b><p>${esc(ch.text || "")}</p></div>` : ""}
      <p class="small num"><span class="muted">지난번 ${md(L.at)}</span> <b>${L.res.total}점</b> · 음정 ${L.res.pitch} · 박자 ${L.res.timing == null ? "—" : L.res.timing}</p>
      <a class="btn pri big full" href="#song/${esc(ls.id)}/sing/${esc(L.scope)}">${esc(sc.label)} 다시 부르기</a>
      ${L.scope !== "all" ? `<a class="btn full" href="#song/${esc(ls.id)}/sing/all">전체 한 번 부르기</a>` : ""}</section>`; }
  else one = `<section class="card stack"><p class="sub">오늘 한 가지</p><p class="lead">${esc(S[0].title)}</p><a class="btn pri big full" href="#song/${esc(S[0].id)}">곡 열기</a></section>`;
  const wk = T.filter(t => t.at >= weekAgo());
  const lat = prefOf().latencyMs;
  return `${one}
    ${S.length ? `<section><div class="sec-t">★ 내 곡 <a class="btn ghost" href="#add">+ 곡 넣기</a></div><div class="listgap">${S.slice(0, 6).map(songRow).join("")}</div></section>` : ""}
    <section class="card flat stack tight"><div class="sec-t">이번 주</div><p class="small num">${wk.length ? `녹음 ${wk.length}번 · 곡 ${new Set(wk.map(t => t.song)).size}개 · 평균 ${Math.round(wk.reduce((a, t) => a + t.res.total, 0) / wk.length)}점` : "아직 이번 주 녹음이 없어요"}</p></section>
    <a class="songrow" href="#settings"><span aria-hidden="true">⚙</span><span class="t"><b>설정</b><br><span class="tiny muted">${lat == null ? "지연 아직 안 맞춤 — 한 번 맞추면 박자 판정이 정확해져요" : "지연 " + lat + "ms 맞춤"} · 앞 여유 ${preName(prefOf().preBars)}</span></span><span aria-hidden="true">›</span></a>`;
};
const preName = v => v === 0 ? "없음" : v === 1 || v === 2 ? v + "마디" : "자동";
function songRow(s){
  const T = takeList(s.id).filter(t => t.res && !t.res.silent), l = T[0], p = T[1], sc = s.score || {};
  const st = sc.status === "reading" ? `<span class="st none">● 읽는 중</span>` : sc.status === "draft" ? `<span class="st none">악보 확인 ${((sc.unsure || []).length - (sc.done || []).length) || ""}</span>` : sc.status === "err" ? `<span class="st bad">✕ 못 읽음</span>` : l ? `<span class="st ${stOf(l.res.total)}">${ST_ICON[stOf(l.res.total)]} ${l.res.total}</span>` : "";
  return `<a class="songrow" href="#song/${esc(s.id)}"><span aria-hidden="true">${s.star ? "★" : "☆"}</span><span class="t"><b>${esc(s.title)}</b>${s.sample ? ` <span class="pill">예시</span>` : ""}<br><span class="tiny muted num">${T.length ? `녹음 ${T.length} · ${md(l.at)} · 판정 ${l.res.total}${p ? (l.res.total >= p.res.total ? " ▲" : " ▼") + Math.abs(l.res.total - p.res.total) : ""}` : hasNotes(s) ? "아직 안 불렀어요" : "악보 없음"}</span></span>${st}</a>`;
}

/* ── 곡 목록 ── */
VIEWS.songs = () => {
  head({ title: "곡", sub: `${songList().length}곡` });
  const S = songList();
  return `<div class="row"><a class="btn pri" href="#add">+ 곡 넣기</a><span class="sp"></span></div>
    ${S.length ? `<div class="listgap">${S.map(songRow).join("")}</div>` : `<div class="card stack center"><p class="lead">아직 곡이 없어요</p><button class="btn" data-act="add-sample">예시 곡으로 해 보기</button></div>`}`;
};

/* ── 곡 지도 — 마디 칸(자리 차례) · 소절 · 연습 포인트 · 부르기 ── */
const SEL = { sid: "", a: 0, b: 0 };
VIEWS.song = r => {
  const s = songOf(r.sid); if (!s) return notFound();
  head({ title: s.title, sub: [s.artist, `♩=${s.bpm}`, (s.ts || [4, 4]).join("/")].filter(Boolean).join(" · "), back: ["#songs", "곡"] });
  if (SEL.sid !== s.id) Object.assign(SEL, { sid: s.id, a: 0, b: 0 });
  const sid = esc(s.id), sc = s.score || {}, tl = hasNotes(s) ? tlOf(s) : null, P = pointsOf(s), last = takeList(s.id).filter(t => t.res && !t.res.silent);
  const stat = [];
  if (sc.status && sc.status !== "checked") stat.push(`<a class="songrow" href="#song/${sid}/check"><span aria-hidden="true">♪</span><span class="t"><b>악보 확인</b><br><span class="tiny muted">${{ wait: "사진 있음 — 읽히기 전", reading: "맥 Claude 가 읽는 중", draft: "초안 — 헷갈린 음 확인하기", err: "못 읽음 — 다시 읽기 · 직접 적기", none: "악보 없음 — 직접 적기" }[sc.status] || ""}</span></span><span aria-hidden="true">›</span></a>`);
  const mrLine = !s.mr ? "없음 — 악보 음과 딸깍으로 불러요" : !have("mr:" + s.id) ? "이 기기에 파일 없음 — 다른 기기에서 넣었어요" : s.mr.set ? `1마디 ${(s.mr.offsetMs / 1000).toFixed(2)}초 · 맞춤` : `1마디 ${(s.mr.offsetMs / 1000).toFixed(2)}초(자동 짐작) — 귀로 확인해요`;
  stat.push(`<a class="songrow" href="#song/${sid}/check/mr"><span aria-hidden="true">♫</span><span class="t"><b>MR</b><br><span class="tiny muted">${esc(mrLine)}</span></span>${s.mr && !s.mr.set ? `<span class="st warn">! 확인</span>` : ""}</a>`);
  stat.push(`<a class="songrow" href="#song/${sid}/check/orig"><span aria-hidden="true">◉</span><span class="t"><b>원곡</b><br><span class="tiny muted">${!s.original ? "없음 — 넣으면 마디마다 원곡과 바꿔 들어요" : !have("orig:" + s.id) ? "이 기기에 파일 없음" : `1마디 ${(s.original.offsetMs / 1000).toFixed(2)}초${s.original.set ? " · 맞춤" : " (자동 짐작)"}`}</span></span><span aria-hidden="true">›</span></a>`);
  if (!tl) return `<div class="listgap">${stat.join("")}</div><div class="card stack"><p class="lead">아직 음표가 없어요</p><a class="btn pri" href="#song/${sid}/check">악보 확인 · 직접 적기</a></div>`;
  /* 마디마다 마지막 판정 */
  const lastSt = {}; last.slice().reverse().forEach(t => (t.res.measures || []).forEach(m => { if (!m.empty) lastSt[m.pos] = m; }));
  const inSel = pos => SEL.a && pos >= Math.min(SEL.a, SEL.b || SEL.a) && pos <= Math.max(SEL.a, SEL.b || SEL.a);
  const phOf = pos => (s.phrases || []).findIndex(p => pos >= p.from && pos <= p.to);
  let grid = "", curPh = -2;
  tl.occ.forEach(o => {
    const k = phOf(o.pos);
    if (k !== curPh) { curPh = k; const p = s.phrases[k]; grid += `<div class="part">${k >= 0 ? `${esc(p.name || "소절 " + (k + 1))} · ${posLabel(s, p.from)}~${posLabel(s, p.to)}마디 <a class="btn ghost" href="#song/${sid}/sing/p${k + 1}">▶ 부르기</a>` : ""}</div>`; }
    const m = lastSt[o.pos], pts = (P[o.pos] || []).map(p => KIND[p.k] || p.k), ly = o.notes.filter(x => !x.tiedInto).map(x => x.lyric).filter(Boolean).join(" ");
    grid += `<button class="mt${!o.sing ? " rest" : ""}${m ? " " + m.st : ""}${inSel(o.pos) ? " pick" : ""}${SEL.a === o.pos && !SEL.b ? " sel" : ""}" data-act="m-sel" data-sid="${sid}" data-pos="${o.pos}" aria-label="${esc(o.label)}마디${pts.length ? " · " + esc(pts.join(" ")) : ""}${m ? " · " + m.score + "점" : ""}"><span class="n">${esc(o.label)}${m ? `<span class="s">${ST_ICON[m.st]} ${m.score}</span>` : ""}</span><span class="l">${pts.length ? `<span class="ptt">${esc(pts.join("·"))}</span>` : ""}${!o.sing ? "안 부름" : esc(ly)}</span></button>`;
  });
  return `<div class="btns"><a class="btn pri big" href="#song/${sid}/sing/all">▶ 전체 한 번 부르기</a>${(s.phrases || []).length ? `<a class="btn big" href="#song/${sid}/sing/p1">소절 1 반복</a>` : ""}</div>
    ${selPanel(s, tl)}
    <section><div class="sec-t">마디 — 부르는 차례 <span class="tiny">눌러서 고르면 소절 · 포인트를 달아요 · ′ 는 도돌이로 다시 부르는 마디</span></div><div class="mgrid">${grid}</div></section>
    <div class="listgap">${stat.join("")}</div>
    ${last.length ? `<a class="songrow" href="#log/${sid}"><span aria-hidden="true">↗</span><span class="t"><b>기록 · 변화</b><br><span class="tiny muted">녹음 ${last.length}번 · 마지막 ${md(last[0].at)} ${last[0].res.total}점</span></span><span aria-hidden="true">›</span></a>` : ""}
    ${WT.slot("song-" + s.id, talkCfg(s))}
    <details class="fold"><summary>곡 관리 <span class="sum">${s.star ? "★ 내 곡" : "☆"} · 악보 확인 · 가사</span></summary><div class="in"><div class="btns">
      <button class="btn" data-act="song-star" data-sid="${sid}">${s.star ? "★ 내 곡에서 빼기" : "☆ 내 곡으로"}</button><a class="btn" href="#song/${sid}/check">악보 확인 · 고치기</a><a class="btn" href="#song/${sid}/check/lyrics">가사 붙이기</a><button class="btn" data-act="song-del" data-sid="${sid}">곡 지우기</button></div></div></details>`;
};
function selPanel(s, tl){
  const sid = esc(s.id);
  if (!SEL.a) return `<p class="sub">마디를 하나 누르면 그 마디 포인트를, 두 번째 마디를 누르면 그 사이를 소절로 만들 수 있어요.</p>`;
  const a = Math.min(SEL.a, SEL.b || SEL.a), b = Math.max(SEL.a, SEL.b || SEL.a), one = a === b, P = pointsOf(s)[a] || [];
  const o = tl.occ.find(x => x.pos === a), hasOrig = s.original && have("orig:" + s.id);
  return `<section class="card stack"><div class="row"><b>${one ? esc(posLabel(s, a)) + "마디" : esc(posLabel(s, a)) + "~" + esc(posLabel(s, b)) + "마디"}</b><span class="sp"></span><button class="btn" data-act="m-unsel" aria-label="고르기 풀기">✕</button></div>
    <div class="btns"><a class="btn pri" href="#song/${sid}/sing/m${a}-${b}">▶ 이 구간 부르기</a>${hasOrig ? `<button class="btn" data-act="orig-range" data-sid="${sid}" data-a="${a}" data-b="${b}">▶ 원곡</button>` : ""}<button class="btn" data-act="m-score" data-sid="${sid}" data-a="${a}" data-b="${b}">▶ 악보 음</button></div>
    ${one ? `<div><div class="sec-t">연습 포인트 ${o && !o.sing ? "— 안 부르는 마디예요" : ""}</div><div class="chips">${Object.keys(KIND).map(k => `<button class="chip" data-act="pt-tog" data-k="${k}" data-sid="${sid}" data-pos="${a}" aria-pressed="${P.some(p => p.k === k)}">${KIND[k]}</button>`).join("")}</div>
      <input class="in" style="margin-top:8px" data-change="pt-text" data-sid="${sid}" data-pos="${a}" value="${esc((P.find(p => p.k === "free") || P[0] || {}).text || "")}" placeholder="메모 (예: ‘딱’마다 짧게)" aria-label="포인트 메모"></div>
      <p class="limit">스타카토 · 강약 · 숨 · 고음은 앱이 재요. 「직접」은 들어 보고 판단하는 메모예요.</p>`
      : `<div class="row"><input class="in" id="ph-name" style="flex:1 1 160px" placeholder="소절 이름 (예: 후렴)" value="소절 ${(s.phrases || []).length + 1}"><button class="btn" data-act="ph-add" data-sid="${sid}" data-a="${a}" data-b="${b}">소절로 저장</button></div>`}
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
  ["mr:", "orig:"].forEach(k => VDB.del(k + s.id)); for (let i = 1; i <= 5; i++) VDB.del(`page:${s.id}:${i}`); go("#songs"); };
ACT["m-score"] = b => { const s = songOf(b.dataset.sid), tl = tlOf(s), a = +b.dataset.a, z = +b.dataset.b, o = tl.occ.find(x => x.pos === a); VA.playNotes(VCSONG.sungNotes(tl, a, z), o.startMs); };
/* 원곡 · MR — 소절이면 그 소절 밀기 값을 더한다(노래방 반주는 전주 · 간주 길이가 원곡과 다를 때가 있다 — 2026-12-19 실제 반주: 전주 5마디 · 뒤에 2마디 더 김) */
function srcMs(s, kind, pos){ const tl = tlOf(s), o = tl.occ.find(x => x.pos === pos), O = (kind === "mr" ? s.mr : s.original) || {}; const ph = (s.phrases || []).find(p => pos >= p.from && pos <= p.to); return (O.offsetMs || 0) + (o ? o.startMs : 0) + (ph && O.nudge ? O.nudge[ph.id] || 0 : 0); }
async function playSrc(s, kind, a, z){ const b = await VA.buffer((kind === "mr" ? "mr:" : "orig:") + s.id); if (!b) { toast(`이 기기에 ${kind === "mr" ? "MR" : "원곡"} 파일이 없어요`); return; } const tl = tlOf(s), oa = tl.occ.find(x => x.pos === a), oz = tl.occ.find(x => x.pos === z); const from = srcMs(s, kind, a) - 300; await VA.playBuf(b, from / 1000, (oz.startMs + oz.lenMs - oa.startMs + 600) / 1000, 0.9); }
const playOrig = (s, a, z) => playSrc(s, "orig", a, z);
ACT["orig-range"] = b => playOrig(songOf(b.dataset.sid), +b.dataset.a, +b.dataset.b);
ACT["orig-phrase"] = b => { const s = songOf(b.dataset.sid), p = s.phrases[+b.dataset.p - 1]; if (p) playSrc(s, b.dataset.k || "orig", p.from, p.to); };

/* ── 부르기 #song/<id>/sing/<범위> — 일하는 화면(탭 숨김). 시작 전 · 부르는 중 · 재는 중 ── */
const SING = { st: "ready", key: "", mode: "", guide: false, reps: 0 };
VIEWS.sing = r => {
  const s = songOf(r.sid); if (!s) return notFound();
  const sc = scopeOf(s, r.scope); if (!sc || !hasNotes(s)) { head({ title: "부르기", back: ["#song/" + r.sid, s.title] }); return `<div class="card stack"><p class="lead">이 구간을 못 찾았어요</p><a class="btn" href="#song/${esc(s.id)}">곡으로</a></div>`; }
  const key = s.id + "|" + sc.key; if (SING.key !== key) Object.assign(SING, { key, st: "ready", mode: s.mr && have("mr:" + s.id) ? "mr" : "guide", guide: false, reps: sc.kind === "all" ? 1 : prefOf().reps, rep: 0, log: [] });
  const P = prefOf(), lat = P.latencyMs, sid = esc(s.id), hasMr = s.mr && have("mr:" + s.id), hasOrig = s.original && have("orig:" + s.id);
  head({ title: sc.label, sub: `${hasMr ? "MR" : SING.mode === "guide" ? "악보 음 반주" : "딸깍만"} · ${lat == null ? "지연 안 맞춤" : "지연 " + lat + "ms 맞춤"} · ♩=${s.bpm}`, back: ["#song/" + s.id, s.title] });
  const tl = tlOf(s), sp = VCSONG.span(tl, sc.kind === "all" ? sc.first : sc.from, sc.to, sc.kind === "all" ? 0 : P.preBars);
  const L = lastTake(s.id, sc.key), ch = L && L.fb && L.fb.data && L.fb.data.change;
  const pre = sc.kind === "all" ? "" : `<details class="fold"><summary>앞 여유 <span class="sum">${preName(P.preBars)} — 지금 ${sp.preBars}마디(${((sp.anchorMs - sp.startMs) / 1000).toFixed(1)}초)부터 반주${sp.pickup.length ? " · 못갖춘 음 ‘" + esc(sp.pickup.map(x => x.lyric).join(" ")) + "’ 포함" : ""} · 뒤 반 마디 더 녹음</span></summary><div class="in">
      <div class="chips">${["auto", 0, 1, 2].map(v => `<button class="chip" data-act="pre-set" data-v="${v}" aria-pressed="${P.preBars === v}">${preName(v)}</button>`).join("")}</div>
      <p class="limit">고른 구간보다 앞에서 반주와 녹음을 시작해요. 앞 여유에서 부른 건 판정에 안 넣어요. 자동 = 1마디 이상 · 4초 이상.</p></div></details>`;
  return `<div class="singgrid"><div class="stack">
      <div><div class="row tiny muted num" style="margin-bottom:4px"><span id="sg-pos">${esc(posLabel(s, sc.from))}~${esc(posLabel(s, sc.to))}마디</span><span class="sp"></span><span id="sg-time">0:00 / ${mmss(sp.endMs - sp.startMs)}</span></div>
        <div class="mstrip" id="sg-strip" aria-label="마디 진행">${tl.occ.filter(o => o.pos >= sc.from && o.pos <= sc.to).map(o => `<i data-pos="${o.pos}"></i>`).join("")}</div></div>
      <div class="lane-box"><canvas class="lane" id="sg-lane" aria-label="음정 길 — 악보 음 막대와 내 목소리 선"></canvas><p class="wait" id="sg-count" aria-live="polite"></p></div>
      <div class="legend"><span><i class="t"></i>악보 음</span><span><i class="v"></i>내 목소리</span></div>
      <div class="kara" id="sg-kara" aria-live="off"><p class="now"></p><p class="next"></p></div>
    </div><aside class="stack">
      <div class="cue empty" id="sg-cue">연습 포인트는 1마디 앞에서 알려 줘요</div>
      ${ch ? `<div class="mark"><b>이번에 바꿀 한 가지</b><p>${esc(ch.text || "")}</p></div>` : ""}
      <div id="sg-opts" class="stack">
        <div><div class="sec-t">반주</div><div class="chips">
          ${hasMr ? `<button class="chip" data-act="sg-mode" data-v="mr" aria-pressed="${SING.mode === "mr"}">MR</button>` : ""}
          <button class="chip" data-act="sg-mode" data-v="guide" aria-pressed="${SING.mode === "guide"}">악보 음</button>
          <button class="chip" data-act="sg-mode" data-v="none" aria-pressed="${SING.mode === "none"}">딸깍만</button>
          ${hasMr ? `<button class="chip" data-act="sg-guide" aria-pressed="${SING.guide}">+ 악보 음 작게</button>` : ""}</div>
          ${!s.mr ? `<p class="limit">MR 이 없어요 — <a href="#song/${sid}/check/mr">MR 넣기</a></p>` : !hasMr ? `<p class="limit">MR 은 넣은 기기에만 있어요(2단계에서 기기 사이 옮김).</p>` : !s.mr.set ? `<p class="limit">MR 1마디 자리를 아직 귀로 확인 안 했어요 — <a href="#song/${sid}/check/mr">맞추기</a></p>` : ""}</div>
        ${sc.kind !== "all" ? `<div><div class="sec-t">반복</div><div class="chips">${[1, 3, 5].map(n => `<button class="chip" data-act="sg-reps" data-v="${n}" aria-pressed="${SING.reps === n}">${n}번</button>`).join("")}</div></div>` : ""}
        ${hasOrig && sc.kind !== "all" ? `<button class="btn" data-act="orig-range" data-sid="${sid}" data-a="${sc.from}" data-b="${sc.to}">▶ 원곡 이 소절 듣기</button>` : ""}
        ${pre}
        ${lat == null ? `<p class="limit">지연을 아직 안 맞췄어요 — 박자 판정이 조금 늦게 나올 수 있어요. <a href="#settings">한 번 맞추기</a></p>` : ""}
        <p class="limit">헤드폰을 쓰면 MR 이 녹음에 안 섞여 판정이 정확해요.</p>
      </div>
    </aside></div>`;
};
SHEET.sing = r => { const s = songOf(r.sid), sc = s && scopeOf(s, r.scope); if (!sc || !hasNotes(s)) return "";
  return `<div class="foot" id="sg-foot"><div class="row"><span id="sg-rec" class="tiny muted">${SING.st === "ready" ? "준비 — 시작을 누르면 반주가 나와요" : ""}</span><span class="sp"></span><span id="sg-rep" class="tiny muted num"></span></div>
    <div class="btns" id="sg-btns">${SING.st === "ready" ? `<button class="btn pri big full" data-act="sg-start" data-sid="${esc(s.id)}" data-scope="${esc(sc.key)}">▶ 시작${SING.reps > 1 ? " · " + SING.reps + "번 반복" : ""}</button>` : ""}</div></div>`; };
AFTER.sing = r => { const s = songOf(r.sid), sc = s && scopeOf(s, r.scope); if (!sc || !hasNotes(s)) return; const tl = tlOf(s), sp = VCSONG.span(tl, sc.kind === "all" ? sc.first : sc.from, sc.to, sc.kind === "all" ? 0 : prefOf().preBars); singPaint(s, tl, sp, { songMs: sp.startMs, voice: [] }); };
ACT["sg-mode"] = b => { SING.mode = b.dataset.v; render(); };
ACT["sg-guide"] = () => { SING.guide = !SING.guide; render(); };
ACT["sg-reps"] = b => { SING.reps = +b.dataset.v; render(); };
ACT["pre-set"] = b => { const v = b.dataset.v === "auto" ? "auto" : +b.dataset.v; savePref({ preBars: v }).then(() => render()); render(); };

/* 부르는 중 화면 — 매 프레임 필요한 칸만 고친다 */
function singPaint(s, tl, sp, st){
  const cv = document.getElementById("sg-lane"); if (!cv) return;
  const now = st.songMs, occ = tl.occ.find(o => now >= o.startMs && now < o.startMs + o.lenMs) || tl.occ.find(o => o.startMs >= sp.startMs) || tl.occ[0];
  const wide = window.innerWidth >= 1024, span = (occ ? occ.lenMs : 2000) * (wide ? 4 : 2), from = now - span * 0.3, to = from + span;
  const N = tl.notes.filter(x => x.sing && !x.tiedInto && x.startMs + x.durMs > from && x.startMs < to);
  const P = pointsOf(s), zones = tl.occ.filter(o => P[o.pos] && o.startMs < to && o.startMs + o.lenMs > from).map(o => ({ startMs: o.startMs, lenMs: o.lenMs, label: P[o.pos].map(p => KIND[p.k]).join(" · ") }));
  drawLane(cv, { notes: N, voice: st.voice, from, to, now, zones, bars: tl.occ.filter(o => o.startMs > from && o.startMs < to).map(o => o.startMs), h: wide ? 360 : 260 });
  const pre = now < sp.anchorMs, q = 60000 / (occ ? occ.bpm : s.bpm), left = Math.ceil((sp.anchorMs - now) / q);
  const cnt = document.getElementById("sg-count"); if (cnt) cnt.textContent = SING.st === "run" && pre ? `곧 시작 — ${Math.max(1, left)}박` : SING.st === "measure" ? "재는 중…" : "";
  /* 노래방 가사 — 지금 소절(마디)과 다음 마디 */
  const k = document.getElementById("sg-kara");
  if (k && occ) { const cur = tl.notes.filter(x => x.pos === occ.pos && x.lyric && !x.tiedInto), nx = tl.occ.find(o => o.pos === occ.pos + 1), nn = nx ? tl.notes.filter(x => x.pos === nx.pos && x.lyric && !x.tiedInto) : [];
    const sep = t => /[가-힣]/.test(t) ? "" : " ";
    k.querySelector(".now").innerHTML = cur.map(x => `<span class="${x.startMs + x.durMs <= now ? "done" : x.startMs <= now ? "cur" : ""}">${esc(x.lyric)}</span>`).join(sep(cur.map(x => x.lyric).join(""))) || "&nbsp;";
    k.querySelector(".next").textContent = nn.map(x => x.lyric).join(sep(nn.map(x => x.lyric).join(""))); }
  /* 1마디 앞 포인트 알림 */
  const cue = document.getElementById("sg-cue");
  if (cue && occ) { const nx = tl.occ.find(o => o.pos === occ.pos + 1), p = nx && P[nx.pos];
    if (p && p.length) { cue.className = "cue"; cue.innerHTML = `<span class="pt">다음 · ${esc(nx.label)}마디</span><span>${esc(p.map(x => KIND[x.k] + (x.text ? " " + x.text : "")).join(" · "))}</span>`; }
    else if (P[occ.pos] && P[occ.pos].length) { cue.className = "cue"; cue.innerHTML = `<span class="pt">지금 · ${esc(occ.label)}마디</span><span>${esc(P[occ.pos].map(x => KIND[x.k] + (x.text ? " " + x.text : "")).join(" · "))}</span>`; }
    else { cue.className = "cue empty"; cue.textContent = "연습 포인트는 1마디 앞에서 알려 줘요"; } }
  document.querySelectorAll("#sg-strip i").forEach(i => { const pos = +i.dataset.pos, o = tl.occ.find(x => x.pos === pos); i.className = (st.done || {})[pos] || (o && now >= o.startMs && now < o.startMs + o.lenMs ? "cur" : ""); });
  const tm = document.getElementById("sg-time"); if (tm) tm.textContent = `${mmss(Math.max(0, now - sp.startMs))} / ${mmss(sp.endMs - sp.startMs)}`;
}

ACT["sg-start"] = async b => {
  const s = songOf(b.dataset.sid), sc = scopeOf(s, b.dataset.scope); if (!s || !sc) return;
  const tl = tlOf(s), P = prefOf(), from = sc.kind === "all" ? sc.first : sc.from, sp = VCSONG.span(tl, from, sc.to, sc.kind === "all" ? 0 : P.preBars);
  const group = "g" + uid(), reps = sc.kind === "all" ? 1 : SING.reps, takes = [];
  let det;
  try { VA.ctx(); await VA.mic(); det = await VA.detector(); }
  catch (e) { toast(e.message || String(e)); return; }
  const btns = document.getElementById("sg-btns"), rec = document.getElementById("sg-rec"), repEl = document.getElementById("sg-rep"), opts = document.getElementById("sg-opts");
  if (opts) opts.hidden = true;
  SING.st = "run"; SING.stopAsked = false;
  for (let rep = 1; rep <= reps && !SING.stopAsked; rep++) {
    if (btns) btns.innerHTML = `<button class="btn big" data-act="sg-again">⟲ 처음부터 다시</button><button class="btn pri big" data-act="sg-stop" style="flex:2 1 auto">■ 멈추고 판정</button>`;
    if (repEl) repEl.textContent = reps > 1 ? `${rep} / ${reps}번째` : "";
    const voice = [], done = {};
    if (rec) { rec.className = "rec num"; rec.textContent = "녹음 중"; }
    SING.again = false;
    const out = await VA.run({ song: s, tl, span: sp, mode: SING.mode, guide: SING.guide, latencyMs: P.latencyMs || 0,
      onFrame: f => { if (f.midi != null || voice.length && voice[voice.length - 1].midi != null) voice.push({ t: f.songMs, midi: f.midi }); if (voice.length > 4000) voice.splice(0, 1000); singPaint(s, tl, sp, { songMs: f.songMs, voice, done }); } });
    if (SING.again) { rep--; continue; }   /* ⟲ — 이번 회는 버리고 같은 회를 다시 */
    SING.st = "measure"; if (rec) { rec.className = "tiny muted"; rec.textContent = "재는 중…"; } singPaint(s, tl, sp, { songMs: out.stopMs, voice, done });
    await new Promise(r0 => setTimeout(r0, 30));
    const t = measureTake(s, tl, sc, sp, out, det, { group, rep, reps, mode: SING.mode });
    takes.push(t);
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
function measureTake(s, tl, sc, sp, out, det, g){
  const T = VCA.track(out.samples, out.sr, det.batch), from = sc.kind === "all" ? sc.first : sc.from;
  const P = VCA.place(tl, from, sc.to, out.songToRec(sp.fromMs), sp.fromMs);
  const res = VCA.judge(T, P.notes, P.occ, pointsOf(s), { upto: out.songToRec(out.stopMs) });
  const id = "t" + uid(), t = { id, song: s.id, at: nowIso(), scope: sc.key, scopeLabel: sc.label, from, to: sc.to, group: g.group, rep: g.rep, reps: g.reps, mode: g.mode,
    latencyMs: prefOf().latencyMs, stopped: out.stopped, dev: DEV, rec: { at: out.songToRec(sp.fromMs), fromMs: sp.fromMs }, res: slim(res), fb: { state: "none" } };
  VDB.put("rec:" + id, VA.wav(T.down, T.sr)).then(() => HAVE.add("rec:" + id), () => {});
  VDB.put("trk:" + id, VCA.compact(T)).then(() => HAVE.add("trk:" + id), () => {});
  saveTake(t);
  const s1 = songOf(s.id); if (s1) { s1.lastAt = t.at; saveSong(s1); }
  return t;
}
/* 서버엔 필요한 숫자만 — 음마다 · 마디마다 */
function slim(r){
  if (r.silent) return { silent: true, voicedMs: r.voicedMs };
  const keep = ["pos", "k", "midi", "lyric", "cents", "onsetMs", "ratio", "gapMs", "dbRel", "scoop", "missed", "legato", "pSt", "tSt", "sSt", "pickup", "recMs", "spanMs"];
  return { silent: false, total: r.total, pitch: r.pitch, timing: r.timing, pointsOk: r.pointsOk, pointsN: r.pointsN, missed: r.missed, octave: r.octave,
    notes: r.notes.map(n => { const o = {}; keep.forEach(k => { if (n[k] != null && n[k] !== false) o[k] = typeof n[k] === "number" ? Math.round(n[k] * 100) / 100 : n[k]; }); return o; }),
    measures: r.measures.map(m => ({ pos: m.pos, n: m.n, label: m.label, empty: m.empty || undefined, score: m.score, st: m.st, pitch: m.pitch, timing: m.timing, dbRel: m.dbRel, points: m.points, strain: m.strain, notes: m.notes })) };
}

/* ── 판정 #song/<id>/take/<녹음>[/m/<자리>] ── */
VIEWS.take = r => {
  const s = songOf(r.sid), t = TAKES[r.tid];
  if (!s || !t) { head({ title: "녹음 판정", back: r.sid ? ["#song/" + r.sid, "곡"] : ["#songs", "곡"] }); return `<div class="card stack center"><p class="lead">이 녹음을 못 찾았어요</p><p class="sub">${LIVE.take ? "지워졌거나 주소가 바뀌었어요." : "기록을 불러오는 중이에요…"}</p></div>`; }
  const sc = takeScope(s, t), sid = esc(s.id), R = t.res || {};
  head({ title: "녹음 판정", sub: `${md(t.at)} ${hm(t.at)} · ${sc.label}${t.reps > 1 ? ` · ${t.rep}/${t.reps}번째` : ""}`, back: ["#song/" + s.id, s.title] });
  if (R.silent) return `<section class="card stack"><p class="lead">소리가 거의 안 들렸어요</p><p class="small">목소리가 ${((R.voicedMs || 0) / 1000).toFixed(1)}초밖에 안 잡혀서 점수를 만들지 않았어요.</p>
    <ul class="small"><li>마이크 허락 · 맞는 마이크인지</li><li>폰을 입에서 30cm 안으로</li><li>MR 소리가 너무 크지 않은지</li></ul><a class="btn pri" href="#song/${sid}/sing/${esc(t.scope)}">다시 부르기</a></section>`;
  const prev = takeList(s.id).find(x => x.scope === t.scope && x.at < t.at && x.res && !x.res.silent), d = prev ? R.total - prev.res.total : null;
  const grp = t.group ? takeList(s.id).filter(x => x.group === t.group).sort((a, b) => a.rep - b.rep) : [];
  const ms = (R.measures || []).filter(m => !m.empty);
  return `<div class="row" style="gap:16px;align-items:flex-end"><div><p class="tiny muted">전체</p><p class="big-num">${R.total}</p></div>
      <div class="num small"><span class="muted">음정</span> <b>${R.pitch}</b> · <span class="muted">박자</span> <b>${R.timing == null ? "—" : R.timing}</b> · <span class="muted">포인트</span> <b>${R.pointsN ? R.pointsOk + "/" + R.pointsN : "—"}</b></div><span class="sp"></span>${d != null ? `<span class="pill num">${d >= 0 ? "▲" : "▼"}${Math.abs(d)} 지난번보다</span>` : ""}</div>
    ${R.octave ? `<p class="limit">한 옥타브 ${R.octave < 0 ? "아래" : "위"}로 불러서 옥타브는 맞춰 견줬어요.</p>` : ""}
    ${t.stopped ? `<p class="limit">중간에 멈춰서 멈춘 곳까지만 판정했어요.</p>` : ""}
    <div class="mgrid">${ms.map(m => `<a class="mt ${m.st}${r.m === m.pos ? " sel" : ""}" href="#song/${sid}/take/${esc(t.id)}/m/${m.pos}" aria-label="${esc(m.label)}마디 ${m.score}점 ${ST_WORD[m.st]}"><span class="n">${esc(m.label)}<span class="s">${ST_ICON[m.st]} ${m.score}</span></span><span class="l">${(m.points || []).length ? `<span class="ptt">${(m.points || []).map(p => (p.ok === true ? "✓" : p.ok === false ? "✕" : "·") + (KIND[p.k] || p.k)).join(" ")}</span>` : ""}${esc(noteLyrics(R, m))}</span></a>`).join("")}</div>
    <p class="limit">마디를 누르면 근거(음정 ¢ · 박자 ms · 포인트)와 내 녹음 · 악보 음${s.original ? " · 원곡" : ""}을 바꿔 들어요.</p>
    ${grp.length > 1 ? `<div class="row small num"><span class="muted">같이 부른 ${grp.length}번:</span>${grp.map(x => `<a href="#song/${sid}/take/${esc(x.id)}">${x.rep}번 ${x.res && !x.res.silent ? x.res.total : "소리 없음"}</a>`).join(" · ")}</div>` : ""}
    ${fbCard(s, t)}
    <div class="btns"><a class="btn pri big" href="#song/${sid}/sing/${esc(t.scope)}">${esc(sc.label)} 다시</a>${prev ? `<a class="btn big" href="#log/${sid}/vs/${esc(prev.id)}-${esc(t.id)}">⇄ 지난번과 비교</a>` : `<a class="btn big" href="#log/${sid}">기록</a>`}</div>`;
};
const noteLyrics = (R, m) => (m.notes || []).map(i => R.notes[i] && R.notes[i].lyric).filter(Boolean).join(" ");
SHEET.take = r => {
  const s = songOf(r.sid), t = TAKES[r.tid]; if (!s || !t || !r.m || !t.res || t.res.silent) return "";
  const m = (t.res.measures || []).find(x => x.pos === r.m); if (!m) return "";
  const R = t.res, N = (m.notes || []).map(i => R.notes[i]).filter(Boolean), sid = esc(s.id), fb = t.fb && t.fb.data, ch = fb && fb.change && +fb.change.m === m.pos ? fb.change : null;
  const ev = [];
  N.forEach(n => { const nm = `${n.lyric ? "‘" + esc(n.lyric) + "’ " : ""}${esc(VCSONG.midiName(n.midi, s.key))}${n.pickup ? " (못갖춘 음)" : ""}`;
    if (n.missed) { ev.push(`<span class="k">${nm}</span><span class="v">소리 없음</span><span class="st bad">✕</span>`); return; }
    ev.push(`<span class="k">음정 · ${nm}</span><span class="v">${sgn(Math.round(n.cents), "¢")} ${n.cents > 15 ? "높음" : n.cents < -15 ? "낮음" : ""}</span><span class="st ${n.pSt}">${ST_ICON[n.pSt]}</span>`);
    if (n.tSt && n.tSt !== "none") ev.push(`<span class="k">박자 · ${nm}</span><span class="v">${sgn(Math.round(n.onsetMs), "ms")} ${n.onsetMs > 50 ? "늦음" : n.onsetMs < -50 ? "빠름" : ""}</span><span class="st ${n.tSt}">${ST_ICON[n.tSt]}</span>`);
    if (n.sSt) ev.push(`<span class="k">음 길이 · ${nm}</span><span class="v">${Math.round(n.ratio * 100)}%</span><span class="st ${n.sSt}">${ST_ICON[n.sSt]}</span>`); });
  (m.points || []).forEach(p => ev.push(`<span class="k">${esc(KIND[p.k] || p.k)}</span><span class="v">${esc(p.val || "")}</span><span class="st ${p.ok === true ? "ok" : p.ok === false ? "bad" : "none"}">${p.ok === true ? "✓" : p.ok === false ? "✕" : "—"}</span>${p.goal ? `<span class="goal">목표 ${esc(p.goal)}</span>` : ""}`));
  (m.strain || []).forEach(x => ev.push(`<span class="k">힘 들어감 단서</span><span class="v">${esc(x)}</span><span class="st guess">추정</span>`));
  const hasRec = have("rec:" + t.id), hasOrig = s.original && have("orig:" + s.id);
  return `<div class="scrim" data-act="sheet-close" data-href="#song/${sid}/take/${esc(t.id)}"></div><div class="sheet" role="dialog" aria-label="${esc(m.label)}마디 근거">
    <div class="grab"></div>
    <div class="row"><b style="font-size:16px">${esc(m.label)}마디 ${esc(noteLyrics(R, m))}</b><span class="st ${m.st}">${ST_WORD[m.st]}</span><span class="sp"></span><span class="num small">${m.score}점</span><a class="iconbtn" href="#song/${sid}/take/${esc(t.id)}" aria-label="닫기">✕</a></div>
    <div class="lane-box"><canvas class="lane" id="tk-lane" aria-label="${esc(m.label)}마디 악보 음과 내 목소리"></canvas></div>
    <div class="ev">${ev.join("")}</div>
    <div class="btns">${hasRec ? `<button class="btn" data-act="tk-rec" data-tid="${esc(t.id)}" data-pos="${m.pos}">▶ 내 녹음</button>` : `<button class="btn" data-act="why" data-why="이 녹음은 다른 기기에서 했어요 — 소리는 그 기기에만 있어요(2단계에서 옮겨요)">▶ 내 녹음 · 이 기기에 없음</button>`}
      <button class="btn" data-act="tk-score" data-sid="${sid}" data-pos="${m.pos}">▶ 악보 음</button>${hasOrig ? `<button class="btn" data-act="tk-orig" data-sid="${sid}" data-pos="${m.pos}">▶ 원곡</button>` : ""}</div>
    ${ch ? `<div class="mark"><b>바꿀 한 가지 · Claude</b><p data-learnpick data-learntitle="보컬 코치 피드백">${esc(ch.text)}</p></div>` : ""}
    <p class="limit">AI는 소리를 직접 듣지 않았어요. 앱이 잰 숫자로 판단해요. 「힘 들어감」은 소리 크기 · 높이 변화로 짐작한 거예요(점수에 안 넣음).</p></div>`;
};
AFTER.take = r => {
  const s = songOf(r.sid), t = TAKES[r.tid], cv = document.getElementById("tk-lane"); if (!s || !t || !cv || !t.res) return;
  const tl = tlOf(s), o = tl.occ.find(x => x.pos === r.m); if (!o) return;
  const R = t.res, N = tl.notes.filter(x => x.pos === o.pos && x.sing && !x.tiedInto).map(x => { const n = R.notes.find(y => y.pos === x.pos && y.k === x.k && !y.pickup); return Object.assign({}, x, { st: n && (n.missed ? "bad" : n.pSt) }); });
  const toSong = ms => ms - t.rec.at + t.rec.fromMs;
  const dots = R.notes.filter(n => n.pos === o.pos && !n.missed && n.cents != null).map(n => ({ t: toSong(n.recMs) + (n.onsetMs || 0) + 30, midi: n.midi + n.cents / 100, st: n.pSt }));
  const lane = voice => drawLane(cv, { notes: N, voice, dots: voice ? null : dots, from: o.startMs - o.lenMs * 0.1, to: o.startMs + o.lenMs * 1.1, h: 150 });
  lane(null);
  VDB.get("trk:" + t.id).then(k => { if (!k) return; const off = (R.octave || 0); lane(k.v.map((v, i) => ({ t: toSong(k.t0 + i * k.step), midi: v == null ? null : v / 10 - off }))); }, () => {});
};
ACT["sheet-close"] = b => go(b.dataset.href);
ACT.why = b => toast(b.dataset.why);
ACT["tk-rec"] = async b => { const t = TAKES[b.dataset.tid], s = songOf(t.song), o = tlOf(s).occ.find(x => x.pos === +b.dataset.pos), buf = await VA.recBuf(t.id); if (!buf || !o) { toast("이 기기에 녹음이 없어요"); return; }
  const at = t.rec.at + o.startMs - t.rec.fromMs; VA.playBuf(buf, (at - 300) / 1000, (o.lenMs + 600) / 1000, 1); };
ACT["tk-score"] = b => { const s = songOf(b.dataset.sid), tl = tlOf(s), o = tl.occ.find(x => x.pos === +b.dataset.pos); VA.playNotes(tl.notes.filter(x => x.pos === o.pos && x.sing && !x.tiedInto), o.startMs); };
ACT["tk-orig"] = b => { const p = +b.dataset.pos; playOrig(songOf(b.dataset.sid), p, p); };

/* ── 기록 #log · #log/<곡> · #log/<곡>/vs/<a>-<b> ── */
const LOGV = { metric: "total" };
VIEWS.log = r => {
  if (!r.sid) { head({ title: "기록", sub: `녹음 ${Object.values(TAKES).filter(t => t && t.res && !t.res.silent).length}번` });
    const S = songList().filter(s => takeList(s.id).length);
    return S.length ? `<div class="listgap">${S.map(s => { const T = takeList(s.id).filter(t => t.res && !t.res.silent); return `<a class="songrow" href="#log/${esc(s.id)}"><span class="t"><b>${esc(s.title)}</b><br><span class="tiny muted num">녹음 ${T.length}번 · ${T.length ? T.slice().reverse().map(t => t.res.total).slice(-8).join(" → ") : "—"}</span></span><span aria-hidden="true">›</span></a>`; }).join("")}</div>`
      : `<div class="card stack center"><p class="lead">아직 녹음이 없어요</p><a class="btn" href="#songs">곡에서 부르기</a></div>`; }
  const s = songOf(r.sid); if (!s) return notFound();
  const T = takeList(s.id).filter(t => t.res && !t.res.silent), sid = esc(s.id);
  head({ title: "기록 · " + s.title, sub: `녹음 ${T.length}번${T.length ? " · " + md(T[T.length - 1].at) + "부터" : ""}`, back: ["#song/" + s.id, s.title] });
  if (r.vs) return vsView(s, r.vs);
  if (!T.length) return `<div class="card stack center"><p class="lead">아직 판정한 녹음이 없어요</p><a class="btn pri" href="#song/${sid}/sing/all">전체 한 번 부르기</a></div>`;
  const asc = T.slice().reverse(), vals = asc.map(t => LOGV.metric === "pitch" ? t.res.pitch : LOGV.metric === "timing" ? t.res.timing : t.res.total);
  const tl = tlOf(s), POS = tl.occ.filter(o => o.sing).map(o => o.pos);
  const byScope = {}; T.forEach(t => { (byScope[t.scope] = byScope[t.scope] || []).push(t); });
  const pairs = Object.keys(byScope).filter(k => byScope[k].length >= 2).map(k => { const L = byScope[k]; return [L[L.length - 1], L[0], L[0].scopeLabel || k]; });
  return `<div class="seg" role="group" aria-label="볼 숫자">${[["total", "전체 점수"], ["pitch", "음정"], ["timing", "박자"]].map(([k, n]) => `<button data-act="log-m" data-v="${k}" aria-pressed="${LOGV.metric === k}" class="${LOGV.metric === k ? "on" : ""}">${n}</button>`).join("")}</div>
    <div class="lane-box" style="padding:8px 0">${trendSvg(vals, asc.map(t => md(t.at)))}</div>
    <section><div class="sec-t">녹음마다 마디 <span class="tiny">높은 막대 ✓ · 중간 ! · 낮은 ✕ · 줄을 누르면 그 판정</span></div>
      <div class="heat">${T.slice(0, 20).map(t => { const M = {}; (t.res.measures || []).forEach(m => { if (!m.empty) M[m.pos] = m.st; }); return `<a class="hrow" href="#song/${sid}/take/${esc(t.id)}"><span class="hd8 num">${md(t.at)} ${hm(t.at)}<br><span class="muted">${esc((t.scopeLabel || "").slice(0, 8))}</span></span><span class="cells">${POS.map(p => `<i class="${M[p] || "na"}"></i>`).join("")}</span><span class="hs num">${t.res.total}</span></a>`; }).join("")}</div></section>
    ${pairs.length ? `<section class="stack tight"><div class="sec-t">같은 구간 처음 ↔ 마지막</div>${pairs.map(([a, b, l]) => `<a class="songrow" href="#log/${sid}/vs/${esc(a.id)}-${esc(b.id)}"><span class="t"><b>${esc(l)}</b><br><span class="tiny muted num">${md(a.at)} ${a.res.total}점 → ${md(b.at)} ${b.res.total}점</span></span><span class="st ${b.res.total >= a.res.total ? "ok" : "warn"}">${b.res.total >= a.res.total ? "▲" : "▼"}${Math.abs(b.res.total - a.res.total)}</span></a>`).join("")}</section>` : `<p class="sub">같은 구간을 두 번 넘게 부르면 처음과 마지막을 나란히 견줘요.</p>`}`;
};
ACT["log-m"] = b => { LOGV.metric = b.dataset.v; render(); };
function trendSvg(vals, labs){
  const W = 640, H = 140, n = vals.length, v = vals.map(x => x == null ? null : x), ok = v.filter(x => x != null);
  if (!ok.length) return `<p class="sub" style="padding:12px">숫자가 없어요</p>`;
  const lo = Math.max(0, Math.min(...ok) - 10), hi = Math.min(100, Math.max(...ok) + 5), X = i => n === 1 ? W / 2 : 24 + i * (W - 48) / (n - 1), Y = x => H - 24 - (x - lo) / Math.max(1, hi - lo) * (H - 44);
  const pts = v.map((x, i) => x == null ? null : [X(i), Y(x)]).filter(Boolean);
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="점수 ${ok[0]}에서 ${ok[ok.length - 1]}으로"><polyline fill="none" stroke="var(--voice)" stroke-width="3" points="${pts.map(p => p.join(",")).join(" ")}"/>${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--voice)"/>`).join("")}
    ${v.map((x, i) => x == null ? "" : `<text x="${X(i)}" y="${Y(x) - 9}" text-anchor="middle" font-size="12" fill="var(--ink)">${x}</text>`).join("")}${labs.map((l, i) => n <= 8 || i % Math.ceil(n / 8) === 0 ? `<text x="${X(i)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--muted)">${esc(l)}</text>` : "").join("")}</svg>`;
}
/* 나란히 — 같은 자리 마디끼리 */
const VS = { pos: 0 };
function vsView(s, ids){
  const a = TAKES[ids[0]], b = TAKES[ids[1]], sid = esc(s.id);
  if (!a || !b || !a.res || !b.res || a.res.silent || b.res.silent) return `<div class="card stack"><p class="lead">비교할 녹음을 못 찾았어요</p><a class="btn" href="#log/${sid}">기록으로</a></div>`;
  const MA = {}, MB = {}; (a.res.measures || []).forEach(m => { if (!m.empty) MA[m.pos] = m; }); (b.res.measures || []).forEach(m => { if (!m.empty) MB[m.pos] = m; });
  const both = Object.keys(MB).map(Number).filter(p => MA[p]).sort((x, y) => x - y);
  if (!both.includes(VS.pos)) VS.pos = both.slice().sort((x, y) => (MB[y].score - MA[y].score) - (MB[x].score - MA[x].score))[0] || both[0] || 0;
  const avg = (R, k) => { const L = R.notes.filter(n => !n.missed && n[k] != null); return L.length ? Math.round(L.reduce((q, n) => q + Math.abs(n[k]), 0) / L.length) : null; };
  const st = (o, n, lowGood) => n == null || o == null ? "none" : (lowGood ? n <= o : n >= o) ? "ok" : "warn";
  const pa = avg(a.res, "cents"), pb = avg(b.res, "cents"), ta = avg(a.res, "onsetMs"), tb = avg(b.res, "onsetMs");
  const sa = a.res.notes.filter(n => n.sSt), sb = b.res.notes.filter(n => n.sSt), ra = sa.length ? Math.round(sa.reduce((q, n) => q + n.ratio, 0) / sa.length * 100) : null, rb = sb.length ? Math.round(sb.reduce((q, n) => q + n.ratio, 0) / sb.length * 100) : null;
  return `<section class="card stack"><div class="row"><b style="font-size:16px">나란히 · ${esc(b.scopeLabel || "")}</b><span class="sp"></span><span class="st ${b.res.total >= a.res.total ? "ok" : "warn"}">${b.res.total >= a.res.total ? "✓ 좋아짐" : "! 내려감"}</span></div>
    <div class="ev"><span class="k">전체</span><span class="v">${a.res.total} → ${b.res.total}점</span><span class="st ${st(a.res.total, b.res.total)}">${ST_ICON[st(a.res.total, b.res.total)]}</span>
      <span class="k">음정 평균 어긋남</span><span class="v">${pa}¢ → ${pb}¢</span><span class="st ${st(pa, pb, 1)}">${ST_ICON[st(pa, pb, 1)]}</span>
      <span class="k">박자 평균 어긋남</span><span class="v">${ta == null ? "—" : ta + "ms"} → ${tb == null ? "—" : tb + "ms"}</span><span class="st ${st(ta, tb, 1)}">${ST_ICON[st(ta, tb, 1)]}</span>
      ${ra != null || rb != null ? `<span class="k">스타카토 음 길이</span><span class="v">${ra == null ? "—" : ra + "%"} → ${rb == null ? "—" : rb + "%"}</span><span class="st ${st(ra, rb, 1)}">${ST_ICON[st(ra, rb, 1)]}</span>` : ""}</div>
    <p class="tiny muted num">${md(a.at)} ${hm(a.at)} ↔ ${md(b.at)} ${hm(b.at)}</p></section>
    <section><div class="sec-t">마디마다 — 눌러서 선 겹쳐 보기</div><div class="mgrid">${both.map(p => `<button class="mt ${MB[p].st}${VS.pos === p ? " sel" : ""}" data-act="vs-pos" data-pos="${p}"><span class="n">${esc(MB[p].label)}<span class="s">${MA[p].score}→${MB[p].score}</span></span><span class="l">${MB[p].score >= MA[p].score ? "▲" : "▼"}${Math.abs(MB[p].score - MA[p].score)}</span></button>`).join("")}</div></section>
    ${VS.pos ? `<section class="card stack"><b>${esc(posLabel(s, VS.pos))}마디</b><div class="lane-box"><canvas class="lane" id="vs-lane"></canvas></div><div class="legend"><span><i class="o"></i>${md(a.at)}</span><span><i class="v"></i>${md(b.at)}</span><span><i class="t"></i>악보 음</span></div>
      <div class="btns"><button class="btn" data-act="tk-rec" data-tid="${esc(a.id)}" data-pos="${VS.pos}">▶ ${md(a.at)}</button><button class="btn pri" data-act="tk-rec" data-tid="${esc(b.id)}" data-pos="${VS.pos}">▶ ${md(b.at)}</button><button class="btn" data-act="tk-score" data-sid="${sid}" data-pos="${VS.pos}">▶ 악보 음</button>${s.original && have("orig:" + s.id) ? `<button class="btn" data-act="tk-orig" data-sid="${sid}" data-pos="${VS.pos}">▶ 원곡</button>` : ""}</div>
      ${!have("rec:" + a.id) || !have("rec:" + b.id) ? `<p class="limit">녹음 소리는 부른 기기에만 있어요 — 없는 쪽은 음마다 점으로 보여요.</p>` : ""}</section>` : ""}`;
}
ACT["vs-pos"] = b => { VS.pos = +b.dataset.pos; render(); };
AFTER.log = async r => {
  if (!r.vs || !VS.pos) return; const s = songOf(r.sid), cv = document.getElementById("vs-lane"); if (!s || !cv) return;
  const tl = tlOf(s), o = tl.occ.find(x => x.pos === VS.pos), a = TAKES[r.vs[0]], b = TAKES[r.vs[1]];
  const N = tl.notes.filter(x => x.pos === o.pos && x.sing && !x.tiedInto);
  const line = async t => { const k = await VDB.get("trk:" + t.id).catch(() => null), off = t.res.octave || 0, toSong = ms => ms - t.rec.at + t.rec.fromMs;
    if (k) return k.v.map((v, i) => ({ t: toSong(k.t0 + i * k.step), midi: v == null ? null : v / 10 - off }));
    return t.res.notes.filter(n => n.pos === o.pos && !n.missed).flatMap(n => [{ t: toSong(n.recMs) + (n.onsetMs || 0), midi: n.midi + n.cents / 100 }, { t: toSong(n.recMs) + (n.onsetMs || 0) + n.spanMs * (n.ratio || .8), midi: n.midi + n.cents / 100 }, { t: toSong(n.recMs) + n.spanMs, midi: null }]); };
  const [la, lb] = await Promise.all([line(a), line(b)]);
  drawLane(cv, { notes: N, old: la, voice: lb, from: o.startMs - o.lenMs * 0.1, to: o.startMs + o.lenMs * 1.1, h: 150 });
};

/* ── 설정 #settings — 지연 맞추기 · 앞 여유 · 반복 ── */
const CAL = { st: "", msg: "" };
VIEWS.settings = () => {
  head({ title: "설정", back: ["#today", "오늘"] });
  const P = prefOf();
  return `<section class="card stack"><div class="sec-t">지연 맞추기 — 한 번만</div>
      <p class="small">폰 · 컴퓨터는 소리를 내고 마이크로 듣는 데 시간이 조금 걸려요. 이 값을 알아야 박자를 정확히 재요.</p>
      <p class="small"><b>스피커</b>면 조용한 곳에서 그냥 두면 마이크가 딸깍을 들어요. <b>헤드폰</b>이면 딸깍 8번에 맞춰 손뼉을 쳐요.</p>
      <div class="row"><span class="small">지금 값</span><b class="num">${P.latencyMs == null ? "아직 안 맞춤" : P.latencyMs + "ms"}</b>${P.latencyAt ? `<span class="tiny muted">${md(P.latencyAt)}</span>` : ""}</div>
      <button class="btn pri" data-act="cal-go" ${CAL.st === "run" ? "disabled" : ""}>${CAL.st === "run" ? "듣는 중…" : "▶ 딸깍 8번으로 맞추기"}</button>
      <p class="small num" id="cal-msg" aria-live="polite">${esc(CAL.msg)}</p></section>
    <section class="card stack"><div class="sec-t">소절 · 마디 연습</div>
      <div><span class="small">앞 여유</span><div class="chips">${["auto", 0, 1, 2].map(v => `<button class="chip" data-act="pre-set" data-v="${v}" aria-pressed="${P.preBars === v}">${preName(v)}</button>`).join("")}</div></div>
      <div><span class="small">반복 기본</span><div class="chips">${[1, 3, 5].map(n => `<button class="chip" data-act="reps-set" data-v="${n}" aria-pressed="${P.reps === n}">${n}번</button>`).join("")}</div></div>
      <p class="limit">자동 = 고른 구간 앞 1마디 이상 · 4초 이상부터 반주. 반주가 없으면 그동안 딸깍.</p></section>
    <section class="card flat stack tight"><div class="sec-t">이 기기 저장소</div><p class="small num">소리 · 사진 ${HAVE.size}개 — MR · 원곡 · 녹음은 이 기기에만 있어요(2단계에서 다른 기기로 옮겨요).</p></section>`;
};
ACT["reps-set"] = b => { savePref({ reps: +b.dataset.v }).then(() => render()); };
ACT["cal-go"] = async () => {
  if (!LIVE.pref && db) { toast("설정을 아직 못 읽었어요 — 잠깐 뒤 다시 눌러 주세요"); return; }
  CAL.st = "run"; CAL.msg = "딸깍을 들어요…"; render();
  try { const r = await VA.calibrate(k => { const m = document.getElementById("cal-msg"); if (m) m.textContent = `딸깍 ${k}/8`; });
    CAL.st = ""; if (r.ms == null) CAL.msg = r.why + " — 볼륨을 올리거나 손뼉을 크게 쳐 주세요";
    else { CAL.msg = `${r.hits}/8번 들림 · 지연 ${r.ms}ms${r.spread > 60 ? ` (흔들림 ${r.spread}ms — 한 번 더 해 보면 좋아요)` : ""}`; await savePref({ latencyMs: r.ms, latencyAt: nowIso(), latencyHits: r.hits }); } }
  catch (e) { CAL.st = ""; CAL.msg = e.message || String(e); }
  render();
};
