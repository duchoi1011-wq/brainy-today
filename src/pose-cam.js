/* ── 카메라 자세 확인 — 운동 자세 앱 (2026-12-05 동욱 「어떤 자세로 할지를 영상으로 피드백 받을 수 있는 어플」).
   · 브라우저 안 MediaPipe Pose(@mediapipe/tasks-vision)로 뼈대를 잡는다 — 영상은 기기 밖으로 나가지 않는다.
   · 옆모습 기준: 앞무릎(위에 있는 무릎) · 뒷무릎 · 몸통(어깨 가운데→엉덩이 가운데 선이 수직에서 숙인 각도)을 매 장면 잰다.
   · 무릎이 굽었다(135° 밑) 다시 펴지면(155° 위) 한 번 — 그사이 가장 굽은 장면이 「맨 아래 자세」. 그 값을 위키 기준(PS_APP.judge)과 견줘 색·소리·말로 알린다.
   · 세트 끝 → ps.log/<id> {at, ex, form, item, n, okN, reps:[{fk, rk, tr, lv, why}], status "올림"} (맥이 볼트에 적는다) + 오늘 칸의 세트 체크. */
window.CAM = (() => {
  const CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
  const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
  const DOWN = 135, UP = 155, MINMS = 600;
  const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [11, 13], [13, 15], [12, 14], [14, 16]];
  let lm = null, loading = null, stream = null, raf = 0, key = "", face = lsGet("ps.face", "user"), snd = lsGet("ps.snd", true), voice = lsGet("ps.voice", true);
  let S = null, wake = null, ac = null, lastT = -1;
  const A = () => window.PS_APP;
  const $ = id => document.getElementById(id);

  function target(r){
    const it = r.item ? A().itemOf(r.item) : null;
    const ex = it ? it.ex : r.ex, e = A().exOf(ex);
    return { it, ex, e, form: (S && S.key === keyOf(r) && S.form != null) ? S.form : it ? it.form : r.form };
  }
  const keyOf = r => r.item ? "i/" + r.item : r.ex ? "x/" + r.ex + "/" + r.form : "";

  /* 고르기 화면 (#cam 만) — 오늘 운동 · 위키 자세 */
  function pick(){
    const I = (A().plan() && A().plan().items) || [], E = (A().data() && A().data().ex) || [];
    return `<section class="card"><h2>무엇을 찍을까요</h2>${I.length ? `<p class="small muted" style="margin-bottom:8px">오늘 넣은 운동</p><div class="btns" style="margin-top:0">${I.map(it => `<a class="btn ${(it.done || []).length < it.sets ? "primary" : ""}" href="#cam/${it.id}">${esc(it.ex)}${it.form ? " · " + esc(it.form) : ""} <span class="num">${(it.done || []).length}/${it.sets}</span></a>`).join("")}</div>` : `<p class="small muted">오늘 넣은 운동이 없어요 — <a href="#today">오늘</a>에서 넣거나 아래 자세를 바로 골라요.</p>`}
      ${E.map(e => `<p class="small muted" style="margin:14px 0 6px">${esc(e.name)}</p><div class="btns" style="margin-top:0">${(e.forms || []).map(f => `<a class="btn sm" href="#cam/x/${encodeURIComponent(e.name)}/${encodeURIComponent(f["이름"])}">${esc(f["이름"])}</a>`).join("")}</div>`).join("")}</section>`;
  }

  function show(main, r){
    const k = keyOf(r);
    if (!k) {   // 카메라 탭 — 고르기 화면 없이 바로 카메라로: 오늘 남은 운동 → 지난번 자세 → 첫 운동 첫 자세 (2026-12-05 동욱 「촬영 버튼이 없는데?」)
      const go = defaultHash();
      if (go) { location.replace(go); return; }
      stop(); key = ""; main.innerHTML = pick(); return;
    }
    if (r.ex) lsPut("ps.lastcam", [r.ex, r.form || ""]);
    const t = target(r);
    if (!t.e) { stop(); key = ""; main.innerHTML = `<section class="card"><p class="empty">${A().data() ? "그 운동을 찾지 못했어요." : "불러오는 중이에요…"}</p><div class="btns"><a class="btn" href="#cam">← 고르기</a></div></section>`; return; }
    if (key === k && $("cam")) { head(); return; }
    stop(); key = k;
    S = { key: k, form: t.form || "", reps: [], st: "up", bottom: null, downAt: 0, sm: null, msg: null };
    main.innerHTML = `<section class="card" id="camhead"></section>
      <div class="cam" id="cam"><video id="cv" playsinline muted></video><canvas id="cc"></canvas>
        <div class="hud" id="hud" hidden><div class="box"><span class="big" id="hn">0</span><span id="hg"></span></div><div class="box num" id="ha" style="text-align:right"></div></div>
        <div class="say" id="say" hidden></div>
        <div class="start" id="cstart"><div><p style="font-size:17px;font-weight:700">폰을 옆에 세우고 몸 전체가 옆모습으로 보이게 서요</p>
          <p class="small" style="opacity:.8;margin-top:6px">영상은 이 기기 안에서만 봐요 · 저장하는 건 각도 숫자뿐</p>
          <div class="btns" style="justify-content:center"><button type="button" class="btn primary" id="cgo">▶ 카메라 켜기</button></div></div></div></div>
      <section class="card" id="camctl"><div class="row"><button type="button" class="btn primary" id="csave" disabled>세트 끝 · 저장</button><button type="button" class="btn" id="creset">처음부터</button><span class="sp"></span>
          <button type="button" class="chip" id="cface">↺ ${face === "user" ? "앞 카메라" : "뒤 카메라"}</button><button type="button" class="chip" id="csnd" aria-pressed="${snd}">소리 ${snd ? "켬" : "끔"}</button><button type="button" class="chip" id="cvoice" aria-pressed="${voice}">말 ${voice ? "켬" : "끔"}</button></div>
        <div class="reps" id="creps"></div>
        <p class="small muted" style="margin-top:10px">반복마다 가장 깊이 내려간 순간을 기준과 견줘요 — <span class="ok-t">맞음 ±${15}°</span> · <span class="near-t">거의 ±25°</span> · <span class="bad-t">고칠 곳</span>. 2D로 재서 ±10° 어긋날 수 있어요.</p></section>`;
    head(); paintReps();
    $("cgo").onclick = start;
    $("csave").onclick = save;
    $("creset").onclick = () => { if (S.reps.length && !confirm("이 세트의 반복 " + S.reps.length + "개를 지우고 처음부터 셀까요?")) return; S.reps = []; S.st = "up"; S.bottom = null; paintReps(); head(); };
    $("cface").onclick = () => { face = face === "user" ? "environment" : "user"; lsPut("ps.face", face); $("cface").textContent = "↺ " + (face === "user" ? "앞 카메라" : "뒤 카메라"); if (stream) start(); };
    $("csnd").onclick = () => { snd = !snd; lsPut("ps.snd", snd); $("csnd").setAttribute("aria-pressed", snd); $("csnd").textContent = "소리 " + (snd ? "켬" : "끔"); };
    $("cvoice").onclick = () => { voice = !voice; lsPut("ps.voice", voice); $("cvoice").setAttribute("aria-pressed", voice); $("cvoice").textContent = "말 " + (voice ? "켬" : "끔"); };
  }
  function defaultHash(){
    const P = A().plan(), E = (A().data() && A().data().ex) || [];
    const it = ((P && P.items) || []).find(x => (x.done || []).length < x.sets);
    if (it) return "#cam/" + it.id;
    const L = lsGet("ps.lastcam", null), e = L && A().exOf(L[0]);
    if (e) return "#cam/x/" + encodeURIComponent(e.name) + "/" + encodeURIComponent(L[1] || "");
    const e0 = E[0]; if (!e0) return "";
    return "#cam/x/" + encodeURIComponent(e0.name) + "/" + encodeURIComponent(((e0.forms || [])[0] || {})["이름"] || "");
  }
  function refresh(){ if (key && $("camhead")) head(); else if (!key) A().render(); }

  function head(){
    const r = A().route(), t = target(r), el = $("camhead"); if (!el || !t.e) return;
    const f = A().formOf(t.e, S.form), it = t.it, n = it ? (it.done || []).length + 1 : 0;
    const last = S.reps[S.reps.length - 1];
    el.innerHTML = `<div class="row"><p class="small" style="margin:0"><a href="${it ? "#today" : "#ex/" + encodeURIComponent(t.e.name)}">← ${it ? "오늘" : esc(t.e.name)}</a></p><span class="sp"></span>${it ? `<span class="small muted num">${n > it.sets ? "세트 다 끝 · 더 하기" : n + "/" + it.sets + " 세트"} · 목표 ${it.reps}회</span>` : ""}</div>
      <div class="row" style="margin-top:6px"><select id="cex" aria-label="운동" style="font:inherit;font-size:17px;font-weight:700;border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--surface-2);color:var(--ink)">${((A().data() && A().data().ex) || []).map(x => `<option ${x.name === t.e.name ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
        <select id="cform" aria-label="기준 자세" style="font:inherit;font-size:14px;border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--surface-2);color:var(--ink)">${(t.e.forms || []).map(x => `<option ${x["이름"] === S.form ? "selected" : ""}>${esc(x["이름"])}</option>`).join("")}<option value="" ${!S.form ? "selected" : ""}>기준 없이 횟수만</option></select></div>
      ${f ? A().tgtHtml(f, last ? last.m : null) : `<p class="small muted" style="margin-top:8px">기준 자세를 고르면 맨 아래 자세를 견줘요. 지금은 횟수만 세요.</p>`}
      ${f && f["사진"] && A().imgOf(f["사진"]) ? `<details style="margin-top:8px"><summary class="small muted" style="cursor:pointer">시범 사진 보기</summary><img src="${esc(A().imgOf(f["사진"]))}" alt="${esc(f["이름"])} 시범" style="border-radius:10px;margin-top:6px" data-zoom></details>` : ""}`;
    $("cform").onchange = ev => { S.form = ev.target.value; head(); };
    $("cex").onchange = ev => { const e = A().exOf(ev.target.value); if (!e || e.name === t.e.name) return;   // 다른 운동 — 그 운동 첫 자세로 (오늘 칸에서 왔으면 칸 밖으로)
      if (S.reps.length && !confirm("이 세트의 반복 " + S.reps.length + "개는 저장하지 않고 바꿀까요?")) { ev.target.value = t.e.name; return; }
      location.hash = "cam/x/" + encodeURIComponent(e.name) + "/" + encodeURIComponent(((e.forms || [])[0] || {})["이름"] || ""); };
  }
  function paintReps(){
    const el = $("creps"); if (!el) return;
    el.innerHTML = S.reps.length ? S.reps.map((x, i) => `<span class="${x.lv || "ok"}" title="${["fk", "rk", "tr"].map((s, j) => ["앞무릎", "뒷무릎", "몸통"][j] + " " + (x.m[s] == null ? "—" : x.m[s] + "°")).join(" · ")}">${i + 1}${x.why ? " " + esc(x.why) : x.lv === "ok" ? " ✓" : ""}</span>`).join("") : `<span class="small muted" style="border:0;padding:0">아직 센 반복이 없어요.</span>`;
    const sv = $("csave"); if (sv) sv.disabled = !S.reps.length;
    const hn = $("hn"); if (hn) hn.textContent = S.reps.length;
    const t = target(A().route()), hg = $("hg"); if (hg) hg.textContent = t.it ? " / " + t.it.reps + "회" : "회";
  }

  /* 뼈대 모델 — 처음 한 번만 (약 10MB) */
  function model(){
    if (lm) return Promise.resolve(lm);
    if (loading) return loading;
    loading = (async () => {
      const v = await import(CDN + "/vision_bundle.mjs");
      const fs = await v.FilesetResolver.forVisionTasks(CDN + "/wasm");
      const opt = d => ({ baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: "VIDEO", numPoses: 1 });
      try { lm = await v.PoseLandmarker.createFromOptions(fs, opt("GPU")); } catch (e) { lm = await v.PoseLandmarker.createFromOptions(fs, opt("CPU")); }
      return lm;
    })();
    loading.catch(() => { loading = null; });
    return loading;
  }

  async function start(){
    const st = $("cstart"); if (st) st.innerHTML = `<div><p style="font-weight:700">카메라와 뼈대 모델을 여는 중이에요…</p><p class="small" style="opacity:.8;margin-top:6px">처음엔 모델을 받느라 10초쯤 걸려요</p></div>`;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {}
    if (voice && window.speechSynthesis) { try { speechSynthesis.speak(new SpeechSynthesisUtterance("")); } catch (e) {} }   // 폰은 누른 순간에 한 번 열어 둬야 말한다
    cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop());
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    } catch (e) {
      if (st) st.innerHTML = `<div><p style="font-weight:700">카메라를 열지 못했어요</p><p class="small" style="opacity:.8;margin-top:6px">${e && e.name === "NotAllowedError" ? "브라우저 주소창 옆에서 카메라 허용을 켜 주세요." : esc(e && e.message || e)}</p><div class="btns" style="justify-content:center"><button type="button" class="btn primary" onclick="CAM.start()">다시</button></div></div>`;
      return;
    }
    const v = $("cv"); if (!v) { stop(); return; }
    v.srcObject = stream; await v.play().catch(() => {});
    v.classList.toggle("mir", face === "user"); $("cc").classList.toggle("mir", face === "user");
    try { await model(); } catch (e) {
      if (st) st.innerHTML = `<div><p style="font-weight:700">뼈대 모델을 받지 못했어요</p><p class="small" style="opacity:.8;margin-top:6px">인터넷 연결을 확인하고 다시 눌러 주세요.</p><div class="btns" style="justify-content:center"><button type="button" class="btn primary" onclick="CAM.start()">다시</button></div></div>`;
      return;
    }
    if (!$("cv")) { stop(); return; }
    if (st) st.remove(); $("hud").hidden = false; paintReps();
    try { wake = await navigator.wakeLock.request("screen"); } catch (e) {}
    loop();
  }
  function stop(){
    cancelAnimationFrame(raf); raf = 0;
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    if (wake) { wake.release().catch(() => {}); wake = null; }
    key = "";
  }

  const ang = (a, b, c) => { const v1 = [a.x - b.x, a.y - b.y], v2 = [c.x - b.x, c.y - b.y];
    const d = Math.hypot(...v1) * Math.hypot(...v2); return d ? Math.round(Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / d))) * 180 / Math.PI) : null; };
  function measure(P, W, H){
    const p = i => ({ x: P[i].x * W, y: P[i].y * H, v: P[i].visibility == null ? 1 : P[i].visibility });
    const need = [23, 24, 25, 26, 27, 28, 11, 12].map(p);
    if (need.some(q => q.v < 0.3 || q.x < 0 || q.x > W || q.y < 0 || q.y > H * 1.02)) return null;
    const kL = ang(p(23), p(25), p(27)), kR = ang(p(24), p(26), p(28));
    const leftFront = p(25).y < p(26).y;   // 위에 있는 무릎 = 앞다리 (뒷무릎은 바닥 쪽으로 내려간다)
    const sh = { x: (p(11).x + p(12).x) / 2, y: (p(11).y + p(12).y) / 2 }, hp = { x: (p(23).x + p(24).x) / 2, y: (p(23).y + p(24).y) / 2 };
    const tr = Math.round(Math.atan2(Math.abs(sh.x - hp.x), Math.max(1, hp.y - sh.y)) * 180 / Math.PI);
    return { fk: leftFront ? kL : kR, rk: leftFront ? kR : kL, tr, kmin: Math.min(kL, kR) };
  }

  function loop(){
    const v = $("cv"), c = $("cc");
    if (!v || !c || !stream) { stop(); return; }
    raf = requestAnimationFrame(loop);
    if (v.readyState < 2 || v.currentTime === lastT) return;
    lastT = v.currentTime;
    const W = v.videoWidth, H = v.videoHeight; if (!W) return;
    if (c.width !== W) { c.width = W; c.height = H; const box = $("cam"); if (box) { box.style.aspectRatio = W + " / " + H; box.style.width = "min(100%, calc(72vh * " + (W / H).toFixed(3) + "))"; } }   // 칸을 카메라 비율에 맞춘다 (폰 세로 · 컴퓨터 가로)
    let res; try { res = lm.detectForVideo(v, performance.now()); } catch (e) { return; }
    const g = c.getContext("2d"); g.clearRect(0, 0, W, H);
    const P = res && res.landmarks && res.landmarks[0];
    if (!P) { say("몸 전체가 화면에 들어오게 서요", ""); return; }
    const m = measure(P, W, H);
    const last = S.reps[S.reps.length - 1], col = last && performance.now() - S.lastAt < 2500 ? ({ ok: "#3CC48C", near: "#F0B52A", bad: "#F07A6A" }[last.lv] || "#fff") : "#ffffff";
    g.lineWidth = Math.max(3, W / 220); g.strokeStyle = col; g.fillStyle = col;
    BONES.forEach(([a, b]) => { g.beginPath(); g.moveTo(P[a].x * W, P[a].y * H); g.lineTo(P[b].x * W, P[b].y * H); g.stroke(); });
    [11, 12, 23, 24, 25, 26, 27, 28].forEach(i => { g.beginPath(); g.arc(P[i].x * W, P[i].y * H, Math.max(4, W / 160), 0, 7); g.fill(); });
    if (!m) { say("엉덩이·무릎·발목이 다 보이게 옆으로 서요", ""); return; }
    const a = 0.45; S.sm = S.sm ? { fk: S.sm.fk + a * (m.fk - S.sm.fk), rk: S.sm.rk + a * (m.rk - S.sm.rk), tr: S.sm.tr + a * (m.tr - S.sm.tr), kmin: S.sm.kmin + a * (m.kmin - S.sm.kmin) } : m;
    const s = { fk: Math.round(S.sm.fk), rk: Math.round(S.sm.rk), tr: Math.round(S.sm.tr), kmin: S.sm.kmin };
    $("ha").innerHTML = `앞무릎 ${s.fk}°<br>뒷무릎 ${s.rk}°<br>몸통 ${s.tr}°`;
    const now = performance.now();
    if (S.st === "up" && s.kmin < DOWN) { S.st = "down"; S.bottom = null; S.downAt = now; }
    if (S.st === "down") {
      if (!S.bottom || s.kmin < S.bottom.kmin) S.bottom = s;
      if (s.kmin > UP) { S.st = "up"; if (now - S.downAt >= MINMS && S.bottom) rep(S.bottom); }
    }
    if (S.lastAt && now - S.lastAt < 2500) return;   // 방금 판정을 잠깐 보여 둔다
    say(S.st === "down" ? "내려가는 중…" : S.reps.length ? "다음 반복" : "준비 — 내려가면 세요", "");
  }

  function rep(b){
    const t = target(A().route()), f = A().formOf(t.e, S.form);
    const m = { fk: b.fk, rk: b.rk, tr: b.tr }, j = f ? A().judge(f, m) : { lv: "", why: "" };
    S.reps.push({ m, lv: j.lv || "ok", why: j.why }); S.lastAt = performance.now();
    const n = S.reps.length, goal = t.it ? t.it.reps : 0;
    say(j.lv === "ok" || !j.lv ? `${n} · 좋아요` : `${n} · ${j.why}`, j.lv || "ok");
    beep(j.lv || "ok");
    speak(goal && n === goal ? `${n}. 목표 횟수 끝. 세트 저장을 눌러요` : j.lv === "ok" || !j.lv ? String(n) : `${n}. ${j.why}`);
    paintReps(); head();
  }
  function say(text, lv){ const el = $("say"); if (!el) return; el.hidden = false; el.textContent = text; el.className = "say " + (lv || ""); }
  function beep(lv){
    if (!snd || !ac) return;
    const tone = (hz, t0, d) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(0.18, ac.currentTime + t0); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t0 + d); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t0); o.stop(ac.currentTime + t0 + d); };
    if (lv === "ok") tone(988, 0, 0.15); else if (lv === "near") tone(660, 0, 0.2); else { tone(330, 0, 0.18); tone(330, 0.22, 0.18); }
  }
  function speak(text){
    if (!voice || !window.speechSynthesis) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = "ko-KR"; u.rate = 1.1; speechSynthesis.speak(u); } catch (e) {}
  }

  function save(){
    const r = A().route(), t = target(r), db = A().db();
    if (!S.reps.length) return;
    if (!db) { toast("로그인하지 않아 저장할 수 없어요."); return; }
    const okN = S.reps.filter(x => x.lv === "ok").length, f = A().formOf(t.e, S.form), id = A().uid();
    const doc = { at: new Date().toISOString(), ex: t.e.name, form: S.form || "", item: t.it ? t.it.id : "", n: S.reps.length, okN,
      reps: S.reps.map(x => ({ fk: x.m.fk, rk: x.m.rk, tr: x.m.tr, lv: x.lv, why: x.why || "" })),
      target: f ? { 앞무릎: f["앞무릎"], 뒷무릎: f["뒷무릎"], 몸통: f["몸통"] } : null, status: "올림" };
    db.doc("ps.log/" + id).set(doc).then(() => {
      if (t.it) A().setDone(t.it, doc.n, okN, id);
      toast(`${t.e.name} 세트 저장 — ${doc.n}회 · 통과 ${okN}`); speak("저장했어요");
      S.reps = []; S.st = "up"; S.bottom = null; paintReps(); head();
    }, () => toast("못 저장했어요. 연결을 확인해 주세요."));
  }

  document.addEventListener("visibilitychange", () => { if (document.hidden && stream) { const k = key; stop(); key = k; const st = $("cam"); if (st && !$("cstart")) { const d = document.createElement("div"); d.className = "start"; d.id = "cstart"; d.innerHTML = `<div><p style="font-weight:700">화면을 벗어나 카메라를 껐어요</p><div class="btns" style="justify-content:center"><button type="button" class="btn primary" onclick="CAM.start()">▶ 다시 켜기</button></div></div>`; st.appendChild(d); } } });
  return { show, stop, refresh, start, _measure: measure, _rep: b => rep(b), _state: () => S };
})();
