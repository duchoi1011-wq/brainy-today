/* ── 보컬 코치: 곡 넣기 · 악보 사진 읽기 · 확인 · 가사 · 반주(원곡) 맞추기 ──
   악보는 사진 · PDF 만(1단계). PDF 는 브라우저 안에서 pdf.js(4.10.38 고정판)로 쪽 그림을 만든다(5쪽까지).
   쪽 그림은 이 기기 IndexedDB(page:<곡>:<쪽>) — 확인 화면의 마디 오려 보기에 쓴다. 맥 Claude 가 그림을 보고 JSON 초안을 준다(shim sample · 사진 붙여 보내기).
   초안은 VCSONG.parseDraft 가 거르고, 자신 없는 음만 「맞아요 · 반음 위 · 아래 · 듣기」로 묻는다. 모든 마디는 직접 고칠 수도 있다.
   반주(MR) · 원곡 파일도 이 기기에만. 곡 문서엔 mr / original = {name, durMs, source:{type:"file"}, offsetMs 1마디 자리, auto 자동 짐작, nudge 소절마다 밀기}.
   (유튜브 링크 → 맥 yt-dlp → Storage 자동 넣기는 2단계 — source.type "youtube" 자리만 있다. 1단계 화면엔 링크 칸을 두지 않는다.) */
const PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs", PDFJS_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
const READ = {};   /* 곡마다 읽는 중 {ctl, t0, rid} */

async function pdfPages(file, max, first=1){
  const lib = await import(PDFJS); lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise, out = [];
  try {
    for (let p = first; p <= Math.min(first+max-1, doc.numPages); p++) {
      const pg = await doc.getPage(p), v0 = pg.getViewport({ scale: 1 }), sc = Math.min(3, 1568 / Math.max(v0.width, v0.height) * 1.0);
      const v = pg.getViewport({ scale: sc }), cv = document.createElement("canvas"); cv.width = Math.round(v.width); cv.height = Math.round(v.height);
      const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
      await pg.render({ canvasContext: g, viewport: v }).promise;
      out.push(await new Promise(r => cv.toBlob(r, "image/jpeg", 0.88)));
    }
    return { pages: out, total: doc.numPages };
  } finally { await doc.destroy(); }
}
async function audioInfo(file){ try { const b = await VA.ctx().decodeAudioData(await file.arrayBuffer()); return { durMs: Math.round(b.duration * 1000), buf: b }; } catch (e) { throw new Error("이 소리 파일을 못 열었어요 — mp3 · m4a · wav 를 써 주세요"); } }

/* ── 곡 넣기 화면 ── */
VIEWS.add = () => {
  head({ title: "곡 넣기", sub: "악보 사진 · MR 을 넣으면 맥 Claude 가 음표 초안을 만들어요", back: ["#songs", "곡"] });
  return `<section class="card stack">
    <div><label class="lb" for="ad-t">곡 이름</label><input class="in" id="ad-t" maxlength="80" placeholder="예: 연습곡 2" autocomplete="off"></div>
    <div><label class="lb" for="ad-a">부른 사람 (적지 않아도 돼요)</label><input class="in" id="ad-a" maxlength="60" autocomplete="off"></div>
    <div class="drop"><b>악보 · 사진 또는 PDF</b><span class="sub">리드 시트(멜로디 + 가사) 한 장씩 · 5쪽까지. 맥 Claude 가 읽어 초안을 만들고, 헷갈린 음만 물어요.</span>
      <input type="file" id="ad-s" accept="image/*,application/pdf" multiple class="in"></div>
    <div class="drop"><b>MR (반주) 파일</b><span class="sub">mp3 · m4a · wav. 이 기기에만 저장돼요(다른 기기에선 판정 숫자만 보여요).</span>
      <input type="file" id="ad-m" accept="audio/*" class="in"></div>
    <div class="drop"><b>원곡 파일</b><span class="sub">mp3 · m4a · wav. 넣으면 소절 · 마디마다 원곡과 바꿔 들어요. 없어도 곡은 넣을 수 있어요.</span>
      <input type="file" id="ad-o" accept="audio/*" class="in"></div>
    <button class="btn pri big full" data-act="add-go">곡 넣기</button>
    <p class="limit">악보가 없으면 곡 이름만 넣고 「직접 적기」로 마디를 만들 수 있어요.</p>
  </section>
  <section class="card stack"><div class="sec-t">처음이라면</div>
    <p class="small">꾸며 만든 짧은 곡 「연습곡 1」(8마디 · 도돌이 · 스타카토 · 고음)로 부르기 → 판정 → 피드백을 먼저 해 볼 수 있어요. 반주 파일 없이 악보 음과 딸깍으로 불러요.</p>
    <button class="btn full" data-act="add-sample">예시 곡으로 해 보기</button></section>
  ${habitSetupCard()}`;
};
ACT["add-sample"] = () => {
  if (!LIVE.song && db) { toast("곡 목록을 아직 못 읽었어요 — 잠깐 뒤 다시 눌러 주세요"); return; }
  const ex = songList().find(s => s.sample); if (ex) { go("#song/" + ex.id); return; }
  const S = JSON.parse(JSON.stringify(VCSAMPLE.song)), id = "s" + uid();
  Object.assign(S, { id, createdAt: nowIso(), phrases: VCSAMPLE.phrases, points: VCSAMPLE.points, score: { status: "checked", at: nowIso() }, mr: null, original: null });
  saveSong(S); go("#song/" + id);
};
ACT["add-go"] = async b => {
  const t = document.getElementById("ad-t").value.trim(), fs = [...document.getElementById("ad-s").files], fm = document.getElementById("ad-m").files[0], fo = document.getElementById("ad-o").files[0];
  if (!t) { toast("곡 이름을 적어 주세요"); document.getElementById("ad-t").focus(); return; }
  if (db && !LIVE.song) { toast("곡 목록을 아직 못 읽었어요 — 잠깐 뒤 다시 눌러 주세요"); return; }
  b.disabled = true; b.textContent = "넣는 중…";
  try {
    const id = "s" + uid(), S = { id, title: t, artist: document.getElementById("ad-a").value.trim(), createdAt: nowIso(), bpm: 80, ts: [4, 4], key: 0, measures: [], phrases: [], points: {}, score: { status: "none" }, mr: null, original: null };
    let pages = [];
    for (const f of fs) { if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) { const r = await pdfPages(f, 5 - pages.length); pages = pages.concat(r.pages); if (r.total > 5) toast(`PDF ${r.total}쪽 중 앞 5쪽만 읽어요`); } else if (/^image\//.test(f.type)) pages.push(f); if (pages.length >= 5) break; }
    pages = pages.slice(0, 5);
    for (let i = 0; i < pages.length; i++) await VDB.put(`page:${id}:${i + 1}`, pages[i]);
    if (pages.length) S.score = { status: "wait", pages: pages.length, at: nowIso() };
    if (fm) { const a = await audioInfo(fm); await VDB.put("mr:" + id, fm); VA.forget("mr:" + id); const g = VA.guessStart(a.buf, null); S.mr = { name: fm.name, durMs: a.durMs, source: { type: "file" }, offsetMs: g.startMs, auto: { startMs: g.startMs, skipMs: g.skipMs }, nudge: {}, set: false }; }
    if (fo) { const a = await audioInfo(fo); await VDB.put("orig:" + id, fo); VA.forget("orig:" + id); const g = VA.guessStart(a.buf, null); S.original = { name: fo.name, durMs: a.durMs, source: { type: "file" }, offsetMs: g.startMs, auto: { startMs: g.startMs, skipMs: g.skipMs }, nudge: {}, set: false }; }
    await saveSong(S); await refreshHave();
    if (pages.length) readScore(S);
    go(pages.length ? "#song/" + id + "/check" : "#song/" + id);
  } catch (e) { toast(e.message || String(e)); b.disabled = false; b.textContent = "곡 넣기"; }
};

/* ── 악보 읽기 — 맥 Claude 에 쪽 그림을 보내 JSON 초안을 받는다. 같은 곡을 동시에 두 번 보내지 않는다 ── */
const READ_PROMPT = `[악보 읽기 — 보컬 코치 앱] 붙인 그림은 노래 악보(리드 시트) 쪽들이다(차례대로 1쪽, 2쪽 …). 노래하는 멜로디만 JSON 으로 옮긴다. 답은 JSON 하나만, 설명 글 없이.
형식: {"title":"", "bpm":숫자, "ts":[4,4], "key":조표(♯ 개수, ♭ 은 음수 — 예 G♭장조 -6),
 "measures":[{"n":마디 번호, "box":[쪽(1부터), x0, y0, x1, y1](그 쪽에서 이 마디 자리, 0~1 비율), "sing":false(전주 · 간주처럼 부를 음이 없는 마디만 — 끝 박에 못갖춘 음 하나라도 있으면 true),
   "ts":[2,4](박자가 바뀌는 마디만), "key":바뀌는 마디만, "bpm":바뀌는 마디만, "len":박 수(못갖춘마디만),
   "repeatStart":true(도돌이 시작), "repeatEnd":2(도돌이 끝 — 되풀이 횟수), "volta":[1](1번 괄호) 또는 [2],
   "chords":"G♭ E♭m7"(코드 이름 — 글로만),
   "notes":[{"midi":실제 나는 음(가온 다 C4=60, 조표 · 임시표 · 8va 반영), "beat":마디 안 시작 박(4분음표=1, 0부터), "dur":길이 박,
     "lyric":"글자" 또는 ["1절 글자","2절 글자"](가사 줄이 둘이면 위 줄이 1절), "tie":true(다음 음과 붙임줄), "marks":["stacc","accent","breath","fermata"], "dyn":"pp|p|mp|mf|f|ff|cresc|dim", "conf":0~1}]}],
 "unsure":[{"n":마디, "i":그 마디 음 차례(0부터), "why":"흐림 · 임시표 헷갈림 등 짧게"}]}
규칙: 쉼표는 notes 에 넣지 않는다(빈 박으로 둔다). 셋잇단 8분음표는 dur 0.3333, 여섯잇단 16분은 0.1667 처럼 박을 나눠 적는다. 붙임줄로 이어진 음은 각각 적고 앞 음에 tie.
조표는 그 글자의 모든 음(모든 옥타브)에 붙는다 — ♭ 차례 B E A D G C F(♭6 이면 C 도 C♭ = 반음 아래 B: 3간 C5 자리는 midi 71), ♯ 차례 F C G D A E B. 제자리표(♮)가 있을 때만 뺀다.
워터마크 · 쪽 머리 · 코드 이름은 음이 아니다. 모든 마디에 box 를 꼭 적는다. 못 읽은 음은 짐작해 넣되 conf 를 0.5 아래로 하고 unsure 에 넣는다. 마디 번호는 악보에 적힌 번호를 따른다.`;
async function readScore(S){
  if (READ[S.id]) return;
  if (!sampleApi) { toast("맥 연결을 기다리는 중이에요 — 연결되면 「다시 읽기」를 눌러 주세요"); return; }
  const n = (S.score && S.score.pages) || 0, imgs = [];
  for (let i = 1; i <= n; i++) { const b = await VDB.get(`page:${S.id}:${i}`); if (b) imgs.push(b); }
  if (!imgs.length) { toast("이 기기에 악보 사진이 없어요 — 사진을 넣은 기기에서 읽어 주세요"); return; }   /* 대상 0개면 부르지 않는다(앱 규칙 29) */
  const ctl = new AbortController(), R = READ[S.id] = { ctl, t0: Date.now() };
  const s0 = songOf(S.id) || S; s0.score = Object.assign({}, s0.score, { status: "reading", at: nowIso(), err: "" }); saveSong(s0); safeRender();
  try {
    const raw = await sampleApi.json(READ_PROMPT + `\n(곡: ${S.title || "제목 없음"} · ${imgs.length}쪽 · 요청 ${new Date().toISOString().slice(0, 16)})`,
      { images: imgs, model: "sonnet", pin: { engine: "claude", model: "sonnet" }, long: true, signal: ctl.signal, onId: id => { R.rid = id; const s1 = songOf(S.id); if (s1) { s1.score = Object.assign({}, s1.score, { rid: id }); saveSong(s1); } } });
    applyDraft(S.id, raw);
  } catch (e) {
    const s1 = songOf(S.id); if (s1) { s1.score = Object.assign({}, s1.score, { status: "err", err: String(e && e.message || e).slice(0, 200), tries: ((s1.score && s1.score.tries) || 0) + 1 }); saveSong(s1); }
  } finally { delete READ[S.id]; safeRender(); }
}
function applyDraft(id, raw){
  const s = songOf(id); if (!s) return;
  const r = VCSONG.parseDraft(raw);
  if (!r.song) { s.score = Object.assign({}, s.score, { status: "err", err: r.errors.join(" · ") || "초안을 못 읽었어요", tries: ((s.score && s.score.tries) || 0) + 1 }); saveSong(s); return; }
  Object.assign(s, { bpm: r.song.bpm, ts: r.song.ts, key: r.song.key, measures: r.song.measures });
  if (!s.title && r.song.title) s.title = r.song.title;
  s.score = Object.assign({}, s.score, { status: "draft", unsure: r.song.unsure, done: [], errors: r.errors, keyFix: r.song.keyFix || null, at: nowIso(), err: "" });
  saveSong(s);
}
ACT["key-fix"] = b => { const s = songOf(b.dataset.sid); if (!s) return; const n = VCSONG.applyKeyFix(s, s.score.keyFix); s.score = Object.assign({}, s.score, { keyFix: null, keyFixed: n }); saveSong(s); toast(`조표대로 ${n}개 고쳤어요`); render(); };
ACT["key-keep"] = b => { const s = songOf(b.dataset.sid); if (!s) return; s.score = Object.assign({}, s.score, { keyFix: null }); saveSong(s); render(); };
ACT["score-read"] = b => { const s = songOf(b.dataset.sid); if (!s) return; if (((s.score && s.score.tries) || 0) >= 3) { toast("세 번 실패했어요 — 사진을 바꾸거나 「직접 적기」로 넣어 주세요"); return; } readScore(s); };
ACT["score-stop"] = b => { const R = READ[b.dataset.sid]; if (R) R.ctl.abort(); };

/* ── 마디 오려 보기 — 쪽 그림에서 box 자리 ── */
const PAGE_URL = new Map();
async function drawCrop(cv){
  const s = songOf(cv.dataset.sid); if (!s) return;
  const m = s.measures.find(x => x.n === +cv.dataset.n); if (!m || !m.box) { cv.replaceWith(Object.assign(document.createElement("span"), { className: "tiny muted", textContent: "사진 자리를 몰라요" })); return; }
  const key = `page:${s.id}:${m.box[0] || 1}`;
  if (!PAGE_URL.has(key)) { const b = await paperPage(s, m.box[0] || 1); if (!b) { cv.replaceWith(Object.assign(document.createElement("span"), { className: "tiny muted", textContent: "이 기기에 악보 사진이 없어요" })); return; } PAGE_URL.set(key, createImageBitmap(b)); }
  const im = await PAGE_URL.get(key), [, x0, y0, x1, y1] = m.box, pad = 0.02;
  const sx = Math.max(0, (x0 - pad) * im.width), sy = Math.max(0, (y0 - pad * 2) * im.height), sw = Math.min(im.width - sx, (x1 - x0 + pad * 2) * im.width), sh = Math.min(im.height - sy, (y1 - y0 + pad * 4) * im.height);
  cv.width = Math.max(1, Math.round(sw)); cv.height = Math.max(1, Math.round(sh)); const g = cv.getContext("2d"); g.drawImage(im, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
  if (cv.dataset.b0) { const beats = VCSONG.beatsOf((VCSONG.effective(s)[s.measures.indexOf(m)] || {}).ts), fx = f => ((x0 + (x1 - x0) * f) * im.width - sx);   /* 묻는 음 자리 — 박으로 짐작한 곳(점선) */
    const a = fx(Math.max(0, +cv.dataset.b0 / beats - 0.04)), b = fx(Math.min(1, +cv.dataset.b1 / beats + 0.04)), lw = Math.max(2, cv.width / 300);
    g.strokeStyle = cssv("--warn"); g.lineWidth = lw; g.setLineDash([lw * 3, lw * 2]); g.strokeRect(a, lw, Math.max(lw * 6, b - a), cv.height - lw * 2); }
}
const cropHtml = (s, n, nt) => `<div class="crop"><canvas data-crop data-sid="${esc(s.id)}" data-n="${n}"${nt ? ` data-b0="${nt.beat || 0}" data-b1="${(nt.beat || 0) + (nt.dur || 1)}"` : ""} aria-label="${n}마디 악보 사진${nt ? " — 점선이 묻는 음 자리(짐작)" : ""}"></canvas></div>`;
const paintCrops = () => document.querySelectorAll("canvas[data-crop]").forEach(c => drawCrop(c).catch(() => {}));

/* ── 악보 확인 · 고치기 화면 #song/<id>/check[/n|lyrics|mr|orig] ── */
VIEWS.check = r => {
  const s = songOf(r.sid);
  if (!s) return notFound();
  if (r.sub === "mr" || r.sub === "orig") return alignView(s, r.sub);
  if (/^page[1-9][0-9]*$/.test(r.sub) && s.score?.pages) return paperView(s, +r.sub.slice(4));
  if (r.sub === "lyrics") return lyricsView(s);
  if (/^\d+(?:-2)?$/.test(r.sub)) return measureView(s, parseInt(r.sub, 10));
  const sc = s.score || {}, U = (sc.unsure || []).filter(u => !(sc.done || []).includes(u.n + ":" + u.i)), R = READ[s.id], sid = esc(s.id);
  head({ title: "악보 확인", sub: `마디 ${s.measures.length}개${(sc.unsure || []).length ? ` · 확인할 곳 ${U.length}` : ""}`, back: ["#song/" + s.id, s.title] });
  let top = "";
  if (sc.status === "reading" || R) top = `<section class="card stack"><p class="lead">맥 Claude 가 악보를 읽는 중이에요</p><p class="sub">${sc.pages || ""}쪽 · ${R ? Math.round((Date.now() - R.t0) / 1000) + "초째" : ago(sc.at) + " 시작"} · 보통 1~3분</p>${R ? `<button class="btn" data-act="score-stop" data-sid="${sid}">그만 읽기</button>` : `<p class="limit">다른 화면에서 보낸 요청이에요 — 끝나면 여기 저절로 떠요.</p>`}</section>`;
  else if (sc.status === "err") top = `<div class="errbox"><b>악보를 못 읽었어요</b><span>${esc(sc.err || "")}</span><div class="btns"><button class="btn" data-act="score-read" data-sid="${sid}">다시 읽기 (${(sc.tries || 0)}/3)</button><a class="btn" href="#song/${sid}/check/1">직접 적기</a></div></div>`;
  else if (sc.status === "wait") top = `<section class="card stack"><p class="lead">악보 사진 ${sc.pages}쪽이 있어요</p><p class="sub">맥 Claude 가 음표 초안을 만들고, 자신 없는 음만 물어요.</p><button class="btn pri big" data-act="score-read" data-sid="${sid}">맥 Claude 에게 읽히기</button></section>`;
  const LT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"], fixName = pc => s.key <= -6 && pc === 11 ? "C♭" : LT[pc];
  const kfix = sc.keyFix && sc.keyFix.length ? `<section class="card stack"><p class="lead">조표를 빠뜨린 것 같아요</p>
    <p class="sub">조표 ${esc(keyName(s.key))}대로면 ${sc.keyFix.map(f => `${LT[f.from]} → ${fixName(f.to)}`).join(", ")}인데, 초안에 ${sc.keyFix.map(f => `${LT[f.from]} 로 적힌 음이 ${f.n}개`).join(" · ")} 있어요. 사진에 제자리표(♮)가 없으면 조표대로 고쳐요.</p>
    <div class="btns"><button class="btn pri" data-act="key-fix" data-sid="${sid}">조표대로 고치기 (${sc.keyFix.reduce((a, f) => a + f.n, 0)}개)</button><button class="btn" data-act="key-keep" data-sid="${sid}">그대로 둘래요</button></div></section>` : "";
  const total = (sc.unsure || []).length, doneN = total - U.length, pri = !top && !kfix;
  const ask = U.length ? `<section class="stack"><div class="sec-t"><span>확인할 곳 ${doneN + 1} / ${total}</span><span class="tiny">헷갈린 음만 물어요 — 나머지는 초안대로</span></div>${U.slice(0, 6).map((u, k) => askCard(s, u, k === 0, pri && k === 0)).join("")}${U.length > 6 ? `<p class="sub">나머지 ${U.length - 6}개는 위 것을 끝내면 이어서 나와요.</p>` : ""}</section>`
    : sc.status === "draft" ? `<section class="card stack"><p class="lead">헷갈린 음을 다 봤어요</p><p class="sub">마디 칸을 눌러 더 고치거나, 다 됐으면 확인을 끝내요.</p><button class="btn${pri ? " pri" : ""} big" data-act="score-done" data-sid="${sid}">악보 확인 끝</button></section>` : "";
  const tl = hasNotes(s) ? tlOf(s) : null;
  /* 곡 정보 묶음 — 접힌 빠르기 · 박자 · 조(지금 값 한 줄) · 가사 붙이기 · 초안에서 고친 것 */
  const info = `<div class="group">
    <details class="fold"><summary>빠르기 · 박자 · 조<span class="sum num">♩=${s.bpm} · ${(s.ts || [4, 4]).join("/")} · ${keyName(s.key)} · 마디 ${s.measures.length}개${tl ? " · 펼치면 " + tl.occ.length + "자리 · " + mmss(tl.totalMs) : ""}</span></summary><div class="in">
      <div class="row"><span class="small">빠르기 ♩</span>${stepper("bpm", s.bpm, s.id)}</div>
      <p class="limit">도돌이 · 1·2번 괄호 · 박자 바뀜 · 부르지 않는 마디는 마디 칸을 눌러 고쳐요.</p></div></details>
    <a class="songrow" href="#song/${sid}/check/lyrics">${IC.lyric}<span class="t"><b>가사 붙이기</b><span class="tiny muted">${s.measures.some(m => (m.notes || []).some(x => lyr(x.lyric))) ? "붙은 가사가 있어요 — 다시 붙이면 덮어써요" : "아직 가사가 없어요 — 붙여 넣으면 음마다 한 글자씩"}</span></span>${icx("chev", "chev")}</a>
    ${(sc.errors || []).length ? `<details class="fold"><summary>초안에서 고치거나 뺀 것<span class="sum">${sc.errors.length}개 — 맥 Claude 초안을 앱이 거른 기록</span></summary><div class="in"><ul class="small" style="margin:0;padding-left:20px">${sc.errors.map(e => `<li>${esc(e)}</li>`).join("")}</ul></div></details>` : ""}</div>`;
  return `${top}${kfix}${ask}
    <section><div class="sec-t"><span>마디 (악보 차례)</span><span class="tiny">눌러서 음 · 가사 고치기</span></div>
      <div class="mgrid">${s.measures.map(m => mtCell("a", m.sing === false ? "rest" : "", `href="#song/${sid}/check/${m.n}"`, `${m.n}${m.repeatStart ? " 𝄆" : ""}${m.repeatEnd ? " 𝄇" : ""}${m.volta ? " [" + m.volta.join(",") + "]" : ""}`, `${(m.notes || []).length}음`, (sc.unsure || []).some(u => u.n === m.n && !(sc.done || []).includes(u.n + ":" + u.i)) ? `<i class="bad">? 확인</i>` : "", m.sing === false ? "안 부름" : esc(lyJoin((m.notes || []).map(x => lyr(x.lyric)))))).join("")}
      <button class="mt add" data-act="m-add" data-sid="${sid}"><span class="n">+ 마디</span><span class="l">끝에 더하기</span></button></div></section>
    ${info}`;
};
const keyName = k => k ? (k > 0 ? "♯" + k : "♭" + -k) : "조표 없음";
const lyr = l => Array.isArray(l) ? l.filter(Boolean).join("/") : l || "";
function askCard(s, u, first, pri){
  const m = s.measures.find(x => x.n === u.n), nt = m && m.notes[u.i]; if (!nt) return "";
  const sid = esc(s.id), d = `data-sid="${sid}" data-n="${u.n}" data-i="${u.i}"`, ly = lyr(nt.lyric), nm = x => esc(VCSONG.midiName(x, s.key));
  const q = `<div class="q"><span class="tiny muted">${u.n}마디 · ${u.i + 1}번째 음${ly ? " · ‘" + esc(ly) + "’" : ""}${u.why ? " · " + esc(u.why) : ""}</span><p class="lead">${nm(nt.midi)}로 읽었어요. 맞나요?</p></div>`;
  const btns = `<div class="btns"><button class="btn${pri ? " pri" : ""}${first ? " big" : ""} full" data-act="u-ok" ${d}>맞아요</button></div>
    <div class="btns eq"><button class="btn" data-act="u-shift" data-d="-1" ${d} aria-label="반음 아래 ${nm(nt.midi - 1)}">↓ ${nm(nt.midi - 1)}</button><button class="btn" data-act="u-shift" data-d="1" ${d} aria-label="반음 위 ${nm(nt.midi + 1)}">↑ ${nm(nt.midi + 1)}</button></div>
    <div class="btns eq"><button class="btn" data-act="n-play" ${d}>${IC.play} 듣기</button><a class="btn" href="#song/${sid}/check/${u.n}">직접 고치기</a></div>`;
  if (!first) return `<article class="card ask next stack">${q}${btns}</article>`;
  return `<article class="card ask stack">${cropHtml(s, u.n, nt)}
    <div class="staff-box"><canvas class="staff" data-dstaff data-sid="${sid}" data-n="${u.n}" data-i="${u.i}" aria-label="${u.n}마디 Claude 초안 — 점선 동그라미가 묻는 음"></canvas></div>
    <div class="legend"><span>위 · 사진 조각(점선 = 묻는 음 자리 짐작)</span><span>아래 · Claude 초안</span></div>${q}${btns}</article>`;
}
/* 초안 오선 — 그 마디(+다음 마디) · 묻는 음에 점선 동그라미 */
function paintDraftStaff(){ document.querySelectorAll("canvas[data-dstaff]").forEach(cv => { const s = songOf(cv.dataset.sid); if (!s) return; const i = s.measures.findIndex(m => m.n === +cv.dataset.n); if (i < 0) return;
  const E = VCSONG.effective(s), ask = cv.dataset.i != null ? +cv.dataset.i : -1;
  drawStaff(cv, s.measures.slice(i, i + (cv.dataset.one ? 1 : 2)).map((m, k) => ({ label: String(m.n), beats: (E[i + k] || {}).beats || 4,
    notes: (editMeasure(m).notes || []).map((x, j) => x && typeof x.midi === "number" ? { midi: x.midi, beat: x.beat || 0, dur: x.dur || 1, lyric: lyr(x.lyric).split("/")[0], marks: x.marks, ask: k === 0 && j === ask } : null).filter(Boolean) })), s.key); }); }
ACT["u-ok"] = b => { const s = songOf(b.dataset.sid); s.score.done = (s.score.done || []).concat(b.dataset.n + ":" + b.dataset.i); saveSong(s); render(); };
ACT["u-shift"] = b => { const s = songOf(b.dataset.sid), m = s.measures.find(x => x.n === +b.dataset.n), nt = m.notes[+b.dataset.i]; nt.midi += +b.dataset.d; nt.conf = 1; saveSong(s); playOne(nt, s); render(); };
ACT["n-play"] = b => { const s = songOf(b.dataset.sid), m = editMeasure(s.measures.find(x => x.n === +b.dataset.n)), nt = m && m.notes[+b.dataset.i]; if (nt) playOne(nt, s); };
const playOne = (nt, s) => VA.playNotes([{ midi: nt.midi, startMs: 0, durMs: Math.min(1500, nt.dur * 60000 / (s.bpm || 80)) }], 0);
ACT["score-done"] = b => { const s = songOf(b.dataset.sid); s.score = Object.assign({}, s.score, { status: "checked", checkedAt: nowIso() }); saveSong(s); go("#song/" + s.id); };
ACT["m-add"] = b => { const s = songOf(b.dataset.sid), n = s.measures.length ? Math.max(...s.measures.map(m => m.n)) + 1 : 1; s.measures.push({ n, notes: [] }); saveSong(s); go(`#song/${s.id}/check/${n}`); };
function stepper(field, v, sid, extra){ return `<span class="stepper"><button class="btn" data-act="step" data-f="${field}" data-d="-1" data-sid="${esc(sid)}"${extra || ""} aria-label="줄이기">−</button><output>${esc(v)}</output><button class="btn" data-act="step" data-f="${field}" data-d="1" data-sid="${esc(sid)}"${extra || ""} aria-label="늘리기">＋</button></span>`; }
ACT.step = b => { const s = songOf(b.dataset.sid), d = +b.dataset.d;
  if (b.dataset.f === "bpm") s.bpm = Math.max(20, Math.min(300, (s.bpm || 80) + d));
  saveSong(s); render(); };

/* 마디 하나 고치기 #song/<id>/check/<n> */
function editMeasure(m){
  return m?.notes2 && route().sub?.endsWith("-2") ? { ...m, notes:m.notes2 } : m;
}
function measureView(s, n){
  const i = s.measures.findIndex(m => m.n === n), m = editMeasure(s.measures[i]);
  head({ title: n + "마디 고치기", sub: s.title, back: ["#song/" + s.id + "/check", "악보 확인"] });
  if (!m) return `<div class="card stack"><p class="lead">${n}마디가 없어요</p><a class="btn" href="#song/${esc(s.id)}/check">악보 확인으로</a></div>`;
  const E = VCSONG.effective(s)[i], prev = s.measures[i - 1], next = s.measures[i + 1], sid = esc(s.id);
  const nrow = (nt, k) => `<div class="nrow"><div class="stack tight"><div class="nh"><span class="nm">${esc(VCSONG.midiName(nt.midi, E.key))}</span><span class="tiny muted">${nt.beat + 1}박부터 · ${nt.dur}박${nt.tie ? " · 붙임줄" : ""}${(nt.marks || []).length ? " · " + nt.marks.map(x => ({ stacc: "스타카토", accent: "악센트", breath: "숨", fermata: "늘임" }[x])).join(" ") : ""}</span></div>
    <input class="in" data-change="n-lyr" data-sid="${sid}" data-n="${n}" data-i="${k}" value="${esc(lyr(nt.lyric))}" aria-label="${k + 1}번째 음 가사 (2절은 / 로 나눔)" placeholder="가사 (1절/2절)"></div>
    <div class="ctl"><button class="btn" data-act="n-ed" data-op="down" data-sid="${sid}" data-n="${n}" data-i="${k}" aria-label="반음 아래">↓ 반음</button><button class="btn" data-act="n-ed" data-op="up" data-sid="${sid}" data-n="${n}" data-i="${k}" aria-label="반음 위">↑ 반음</button>
      <button class="btn" data-act="n-ed" data-op="short" data-sid="${sid}" data-n="${n}" data-i="${k}" aria-label="반 박 짧게">짧게</button><button class="btn" data-act="n-ed" data-op="long" data-sid="${sid}" data-n="${n}" data-i="${k}" aria-label="반 박 길게">길게</button>
      <button class="btn" data-act="n-ed" data-op="stacc" data-sid="${sid}" data-n="${n}" data-i="${k}" aria-pressed="${(nt.marks || []).includes("stacc")}">스타카토</button><button class="btn" data-act="n-ed" data-op="tie" data-sid="${sid}" data-n="${n}" data-i="${k}" aria-pressed="${!!nt.tie}">붙임줄</button>
      <button class="btn" data-act="n-play" data-sid="${sid}" data-n="${n}" data-i="${k}" aria-label="듣기">${IC.play}</button><button class="btn" data-act="n-ed" data-op="del" data-sid="${sid}" data-n="${n}" data-i="${k}" aria-label="지우기">${IC.x}</button></div></div>`;
  return `${m.notes2 ? `<div class="chips"><a class="chip" aria-pressed="${m.notes !== m.notes2}" href="#song/${sid}/check/${n}">1절</a><a class="chip" aria-pressed="${m.notes === m.notes2}" href="#song/${sid}/check/${n}-2">2절</a></div>` : ""}${cropHtml(s, n)}
    ${m.notes.length ? `<div class="staff-box"><canvas class="staff" data-dstaff data-one="1" data-sid="${sid}" data-n="${n}" aria-label="${n}마디 초안 오선"></canvas></div>` : ""}
    <section class="card stack"><div class="row"><b>${n}마디</b><span class="tiny muted">${E.ts.join("/")} · ♩=${E.bpm} · ${E.beats}박 · ${keyName(E.key)}</span><span class="sp"></span><button class="btn" data-act="m-play" data-sid="${sid}" data-n="${n}">${IC.play} 이 마디 듣기</button></div>
      <div class="notes">${m.notes.length ? m.notes.map(nrow).join("") : `<p class="sub">음이 없어요 — 쉬는 마디거나 아직 안 적었어요.</p>`}</div>
      <div class="row"><span class="small">음 더하기</span><input class="in" id="nn-midi" style="max-width:110px" inputmode="numeric" value="${m.notes.length ? m.notes[m.notes.length - 1].midi : 60}" aria-label="음 높이 (가온 도 60)"><input class="in" id="nn-beat" style="max-width:90px" inputmode="decimal" value="${m.notes.length ? Math.min(E.beats - 1, m.notes[m.notes.length - 1].beat + m.notes[m.notes.length - 1].dur) + 1 : 1}" aria-label="몇 박부터"><input class="in" id="nn-dur" style="max-width:90px" inputmode="decimal" value="1" aria-label="몇 박"><button class="btn" data-act="n-add" data-sid="${sid}" data-n="${n}">${IC.plus} 음</button></div>
      <p class="limit">음 높이는 가온 도(C4) = 60, 반음마다 1. 박은 1박부터 세요(4분음표 = 1박).</p></section>
    <section class="card stack"><div class="sec-t">이 마디</div>
      <div class="chips">
        <button class="chip" data-act="m-flag" data-f="sing" data-sid="${sid}" data-n="${n}" aria-pressed="${m.sing === false}">안 부름 (전주 · 간주)</button>
        <button class="chip" data-act="m-flag" data-f="repeatStart" data-sid="${sid}" data-n="${n}" aria-pressed="${!!m.repeatStart}">𝄆 도돌이 시작</button>
        <button class="chip" data-act="m-flag" data-f="repeatEnd" data-sid="${sid}" data-n="${n}" aria-pressed="${!!m.repeatEnd}">𝄇 도돌이 끝</button>
        <button class="chip" data-act="m-flag" data-f="v1" data-sid="${sid}" data-n="${n}" aria-pressed="${!!(m.volta && m.volta.includes(1))}">1번 괄호</button>
        <button class="chip" data-act="m-flag" data-f="v2" data-sid="${sid}" data-n="${n}" aria-pressed="${!!(m.volta && m.volta.includes(2))}">2번 괄호</button>
        <button class="chip" data-act="m-flag" data-f="ts24" data-sid="${sid}" data-n="${n}" aria-pressed="${!!(m.ts && m.ts.join("/") === "2/4")}">여기서 2/4</button>
        <button class="chip" data-act="m-flag" data-f="ts44" data-sid="${sid}" data-n="${n}" aria-pressed="${!!(m.ts && m.ts.join("/") === "4/4")}">여기서 4/4</button>
      </div>${m.chords ? `<p class="tiny muted">코드: ${esc(m.chords)}</p>` : ""}</section>
    <div class="btns">${prev ? `<a class="btn" href="#song/${sid}/check/${prev.n}">← ${prev.n}마디</a>` : ""}${next ? `<a class="btn" href="#song/${sid}/check/${next.n}">${next.n}마디 →</a>` : `<button class="btn" data-act="m-add" data-sid="${sid}">+ 마디 더하기</button>`}</div>`;
}
const mOf = b => { const s = songOf(b.dataset.sid); const m = s && s.measures.find(m => m.n === +b.dataset.n); return [s, b.dataset.act === "m-flag" ? m : editMeasure(m)]; };
ACT["n-ed"] = b => { const [s, m] = mOf(b), k = +b.dataset.i, nt = m && m.notes[k]; if (!nt) return;
  const op = b.dataset.op;
  if (op === "up") nt.midi++; else if (op === "down") nt.midi--; else if (op === "long") nt.dur = Math.round((nt.dur + 0.5) * 1000) / 1000; else if (op === "short") nt.dur = Math.max(0.125, Math.round((nt.dur - 0.5) * 1000) / 1000);
  else if (op === "stacc") { const M = new Set(nt.marks || []); M.has("stacc") ? M.delete("stacc") : M.add("stacc"); nt.marks = [...M]; }
  else if (op === "tie") nt.tie = !nt.tie; else if (op === "del") m.notes.splice(k, 1);
  if (op === "up" || op === "down") playOne(nt, s);
  saveSong(s); render(); };
ACT["n-lyr"] = b => { const [s, m] = mOf(b), nt = m && m.notes[+b.dataset.i]; if (!nt) return; const v = b.value.split("/").map(x => x.trim()); nt.lyric = v.length > 1 ? v : v[0]; saveSong(s); };
ACT["n-add"] = b => { const [s, m] = mOf(b); const midi = Math.round(+document.getElementById("nn-midi").value), beat = +document.getElementById("nn-beat").value - 1, dur = +document.getElementById("nn-dur").value;
  if (!(midi >= 33 && midi <= 96) || !(beat >= 0) || !(dur > 0)) { toast("음 높이 33~96 · 박 1부터 · 길이를 숫자로 적어 주세요"); return; }
  m.notes.push({ midi, beat, dur }); m.notes.sort((a, c) => a.beat - c.beat); saveSong(s); render(); };
ACT["m-flag"] = b => { const [s, m] = mOf(b); const f = b.dataset.f;
  if (f === "sing") { if (m.sing === false) delete m.sing; else m.sing = false; }
  else if (f === "repeatStart") m.repeatStart = !m.repeatStart || undefined;
  else if (f === "repeatEnd") m.repeatEnd = m.repeatEnd ? undefined : 2;
  else if (f === "v1" || f === "v2") { const k = +f[1], V = new Set(m.volta || []); V.has(k) ? V.delete(k) : V.add(k); m.volta = V.size ? [...V].sort() : undefined; }
  else if (f === "ts24") m.ts = m.ts && m.ts.join("/") === "2/4" ? undefined : [2, 4];
  else if (f === "ts44") m.ts = m.ts && m.ts.join("/") === "4/4" ? undefined : [4, 4];
  Object.keys(m).forEach(k => m[k] === undefined && delete m[k]);
  saveSong(s); render(); };
ACT["m-play"] = b => { const s = songOf(b.dataset.sid), tl = tlOf(s), o = tl.occ.find(x => x.n === +b.dataset.n && (!route().sub?.endsWith("-2") || x.pass === 2)); if (!o) return; VA.playNotes(tl.notes.filter(x => x.pos === o.pos && !x.tiedInto), o.startMs); };
AFTER.check = () => { paintCrops(); paintDraftStaff(); };

/* 가사 붙이기 #song/<id>/check/lyrics */
function lyricsView(s){
  head({ title: "가사 붙이기", sub: s.title, back: ["#song/" + s.id + "/check", "악보 확인"] });
  const first = (s.measures.find(m => m.sing !== false && (m.notes || []).length) || {}).n || 1, rep = (s.measures.find(m => m.repeatStart) || {}).n || first;
  return `<section class="card stack"><p class="sub">가사를 붙여 넣으면 부르는 음에 차례로 붙어요. 한글은 글자 하나가 한 음, 영어는 낱말 하나(gon-na 처럼 붙임표로 나눈 조각)가 한 음이에요. 붙임줄 뒤 음은 건너뛰어요.</p>
    <div><label class="lb" for="ly-1">1절 (첫 줄)</label><textarea class="in" id="ly-1" placeholder="가사를 붙여 넣어요"></textarea></div>
    <div class="row"><label class="small" for="ly-1n">몇 마디부터</label><input class="in" id="ly-1n" style="max-width:96px" inputmode="numeric" value="${first}"></div>
    <div><label class="lb" for="ly-2">2절 (도돌이로 다시 부를 때)</label><textarea class="in" id="ly-2" placeholder="없으면 비워 둬요"></textarea></div>
    <div class="row"><label class="small" for="ly-2n">몇 마디부터</label><input class="in" id="ly-2n" style="max-width:96px" inputmode="numeric" value="${rep}"></div>
    <button class="btn pri" data-act="ly-go" data-sid="${esc(s.id)}">가사 붙이기</button></section>`;
}
ACT["ly-go"] = b => { const s = songOf(b.dataset.sid), out = [];
  [1, 2].forEach(k => { const t = document.getElementById("ly-" + k).value.trim(); if (!t) return; const r = VCSONG.attachLyrics(s, t, k, +document.getElementById("ly-" + k + "n").value || 0); out.push(`${k}절 ${r.used}/${r.total}조각`); });
  if (!out.length) { toast("붙일 가사가 없어요"); return; }
  saveSong(s); toast("붙였어요 — " + out.join(" · ")); go("#song/" + s.id + "/check"); };

/* ── 반주 · 원곡 맞추기 #song/<id>/check/mr|orig — 「1마디 첫 박이 파일 몇 초인가」 + 빠르기. 자동 짐작 → 귀로 확인 → 탭 · 밀기 ── */
const ALIGN = { tap: [], playing: null };
function alignView(s, kind){
  const isMr = kind === "mr", A = isMr ? s.mr : s.original, key = (isMr ? "mr:" : "orig:") + s.id, sid = esc(s.id), nm = isMr ? "MR (반주)" : "원곡";
  head({ title: nm + " 맞추기", sub: s.title, back: ["#song/" + s.id, s.title] });
  const fileBox = `<div class="drop"><b>${nm} 파일${A ? " 바꾸기" : ""}</b>${A ? `<span class="sub">${esc(A.name || "")} · ${mmss(A.durMs || 0)}${have(key) ? "" : " · 이 기기에 없음"}</span>` : ""}<input type="file" accept="audio/*" class="in" data-change="al-file" data-sid="${sid}" data-k="${kind}"></div>`;
  if (!A) return `<section class="card stack">${fileBox}<p class="limit">${isMr ? "MR 이 없으면 악보 음과 딸깍으로 불러요." : "원곡은 비교해 듣기에만 써요 — 판정에는 안 써요."}</p></section>`;
  const tl = hasNotes(s) ? tlOf(s) : null, ph = s.phrases || [];
  return `<section class="card stack">
      <p class="sub">${nm}에서 <b>1마디 첫 박</b>이 몇 초인지 맞춰요. ${A.auto ? `자동 짐작: 음악 시작 ${(A.auto.startMs / 1000).toFixed(2)}초${A.auto.skipMs != null ? ` (그 앞 ${(A.auto.skipMs / 1000).toFixed(1)}초의 짧은 소리는 건너뜀)` : ""}${A.auto.bpm ? " · 빠르기 ♩≈" + A.auto.bpm : ""} — 전주가 바로 시작하면 음악 시작과 1마디가 같아요. 「1마디부터 딸깍과 같이 듣기」로 확인해요.` : ""}</p>
      <div class="row"><span class="small">1마디 자리</span><b class="big-num num" id="al-off">${(A.offsetMs / 1000).toFixed(2)}초</b>${A.set ? `<span class="st ok">✓ 맞춤</span>` : `<span class="st none">아직 확인 안 함</span>`}</div>
      <div class="btns">${[-500, -50, -10, 10, 50, 500].map(d => `<button class="btn" data-act="al-nudge" data-d="${d}" data-sid="${sid}" data-k="${kind}">${d > 0 ? "+" : "−"}${Math.abs(d) >= 500 ? Math.abs(d) / 1000 + "초" : Math.abs(d) + "ms"}</button>`).join("")}</div>
      <div class="row"><span class="small">악보 빠르기 ♩</span>${stepper("bpm", s.bpm, s.id)}</div>
      <div class="btns"><button class="btn pri" data-act="al-play" data-sid="${sid}" data-k="${kind}">${IC.play} 1마디부터 딸깍과 같이 듣기</button><button class="btn" data-act="al-stop">${IC.stop} 멈춤</button></div>
      <p class="limit">딸깍이 ${nm}의 박과 같이 들리면 맞은 거예요. 늦게 들리면 − , 빠르면 + 로 밀어요.</p></section>
    <section class="card stack"><div class="sec-t">탭으로 맞추기</div>
      <p class="sub">「탭 시작」을 누르면 1마디 2초 앞부터 ${nm}이 나와요. 박에 맞춰 아래 큰 단추를 8번 넘게 눌러요 — 1마디 자리와 빠르기를 계산해요.</p>
      <div class="btns"><button class="btn" data-act="al-tapgo" data-sid="${sid}" data-k="${kind}">탭 시작</button><button class="btn big" data-act="al-tap" style="flex:2 1 auto;min-height:64px">탭 · 박마다</button></div>
      <p class="small num" id="al-tapout">${esc(ALIGN.msg || "")}</p></section>
    ${tl && ph.length ? `<section class="card stack"><div class="sec-t">소절마다 밀기 <span class="tiny muted">${isMr ? "반주의 전주 · 간주 길이가 악보와 다를 때" : "원곡이 MR · 악보와 구성이 다를 때"}</span></div>${ph.map((p, k) => { const v = (A.nudge || {})[p.id] || 0; return `<div class="row"><span class="small" style="flex:1 1 140px">${esc(p.name || "소절 " + (k + 1))} · <b class="num">${v > 0 ? "+" : ""}${(v / 1000).toFixed(2)}초</b></span>${[-1000, -100, 100, 1000].map(d => `<button class="btn" data-act="al-pn" data-d="${d}" data-p="${esc(p.id)}" data-sid="${sid}" data-k="${kind}">${d > 0 ? "+" : "−"}${Math.abs(d) >= 1000 ? "1초" : "0.1초"}</button>`).join("")}<button class="btn" data-act="orig-phrase" data-sid="${sid}" data-k="${kind}" data-p="${k + 1}">${IC.play} 듣기</button></div>`; }).join("")}</section>` : ""}
    <section class="card stack">${fileBox}<div class="btns"><button class="btn" data-act="al-done" data-sid="${sid}" data-k="${kind}">맞췄어요</button>${A ? `<button class="btn" data-act="al-del" data-sid="${sid}" data-k="${kind}">${nm} 빼기</button>` : ""}</div></section>`;
}
const alignOf = (b) => { const s = songOf(b.dataset.sid), isMr = b.dataset.k === "mr"; return [s, isMr ? s.mr : s.original, (isMr ? "mr:" : "orig:") + s.id]; };
ACT["al-file"] = async b => { const s = songOf(b.dataset.sid), f = b.files && b.files[0]; if (!f) return; const isMr = b.dataset.k === "mr", key = (isMr ? "mr:" : "orig:") + s.id;
  try { const a = await audioInfo(f); await VDB.put(key, f); VA.forget(key); const g = VA.guessStart(a.buf, s.bpm);
    const o = { name: f.name, durMs: a.durMs, source: { type: "file" }, offsetMs: g.startMs, auto: { startMs: g.startMs, bpm: g.bpm, skipMs: g.skipMs }, nudge: {}, set: false };
    if (s.map) delete s.map[isMr ? "mr" : "original"];
    if (isMr) s.mr = o; else s.original = o; await saveSong(s); await refreshHave(); render(); } catch (e) { toast(e.message || String(e)); } };
ACT["al-nudge"] = b => { const [s, A] = alignOf(b); A.offsetMs = Math.max(-5000, Math.round(A.offsetMs + +b.dataset.d)); saveSong(s); const o = document.getElementById("al-off"); if (o) o.textContent = (A.offsetMs / 1000).toFixed(2) + "초"; };
ACT["al-pn"] = b => { const [s, A] = alignOf(b); A.nudge = A.nudge || {}; A.nudge[b.dataset.p] = (A.nudge[b.dataset.p] || 0) + +b.dataset.d; saveSong(s); render(); };
ACT["al-done"] = b => { const [s, A] = alignOf(b); A.set = true; A.setAt = nowIso(); saveSong(s); go("#song/" + s.id); };
ACT["al-del"] = async b => { const [s, , key] = alignOf(b); if (!confirm("이 소리 파일을 곡에서 뺄까요? (이 기기 저장소에서도 지워요)")) return; if (s.map) delete s.map[b.dataset.k === "mr" ? "mr" : "original"]; if (b.dataset.k === "mr") s.mr = null; else s.original = null; await VDB.del(key); VA.forget(key); await saveSong(s); await refreshHave(); render(); };
ACT["al-stop"] = () => { VA.stopClip(); clearInterval(ALIGN.ti); };
ACT["al-play"] = async b => { const [s, A, key] = alignOf(b), buf = await VA.buffer(key); if (!buf) { toast("이 기기에 파일이 없어요"); return; }
  const c = VA.ctx(), q = 60000 / s.bpm, from = A.offsetMs / 1000 - 1; await VA.playBuf(buf, from, 14, 0.9);
  const t1 = c.currentTime + 0.05 + 1;   /* 1마디 첫 박 = 파일 offsetMs 자리(1초 앞부터 틀었으니 1초 뒤) */
  for (let k = 0; k < 16; k++) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = k % 4 === 0 ? 1500 : 1000; g.gain.setValueAtTime(0.3, t1 + k * q / 1000); g.gain.exponentialRampToValueAtTime(0.001, t1 + k * q / 1000 + 0.05); o.connect(g); g.connect(c.destination); o.start(t1 + k * q / 1000); o.stop(t1 + k * q / 1000 + 0.06); }
};
ACT["al-tapgo"] = async b => { const [s, A, key] = alignOf(b), buf = await VA.buffer(key); if (!buf) { toast("이 기기에 파일이 없어요"); return; }
  const c = VA.ctx(), from = Math.max(0, A.offsetMs / 1000 - 2); await VA.playBuf(buf, from, 20, 0.9);
  ALIGN.tap = []; ALIGN.k = b.dataset.k; ALIGN.sid = s.id; ALIGN.zero = c.currentTime + 0.05 - from; ALIGN.msg = "박마다 눌러요…"; const o = document.getElementById("al-tapout"); if (o) o.textContent = ALIGN.msg; };
ACT["al-tap"] = () => { if (ALIGN.zero == null) { toast("먼저 「탭 시작」을 눌러요"); return; }
  const c = VA.ctx(), s = songOf(ALIGN.sid), A = ALIGN.k === "mr" ? s.mr : s.original, L = prefOf().latencyMs || 0;
  ALIGN.tap.push((c.currentTime - ALIGN.zero) * 1000 - L / 2);   /* 파일 안 ms — 손이 듣고 누르는 늦음은 지연의 반쯤으로 */
  const T = ALIGN.tap, o = document.getElementById("al-tapout");
  if (T.length < 8) { ALIGN.msg = `${T.length}번 — ${8 - T.length}번 더`; if (o) o.textContent = ALIGN.msg; return; }
  const d = []; for (let i = 1; i < T.length; i++) d.push(T[i] - T[i - 1]);
  const per = VCA.median(d), q = 60000 / s.bpm, res = T.map(t => { let r = (t - A.offsetMs) % q; if (r > q / 2) r -= q; if (r < -q / 2) r += q; return r; });
  const shift = Math.round(VCA.median(res)), bpmTap = Math.round(60000 / per);
  A.offsetMs = Math.round(A.offsetMs + shift); A.tapBpm = bpmTap; saveSong(s);
  ALIGN.msg = `탭 ${T.length}번 — 1마디 자리를 ${shift >= 0 ? "+" : ""}${shift}ms 옮겼어요 · 탭 빠르기 ♩≈${bpmTap} (악보 ♩=${s.bpm})`;
  if (o) o.textContent = ALIGN.msg; const off = document.getElementById("al-off"); if (off) off.textContent = (A.offsetMs / 1000).toFixed(2) + "초"; };
