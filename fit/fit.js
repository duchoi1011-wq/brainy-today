/* 운동 자세 · 테스터용 판 (2026-12-20 동욱 「시작」 — 플레이 스토어 비공개 테스트용).
   · 원래 운동 자세 앱(src/pose.html)과 따로 선다. 로그인 없음 · 서버 없음 — 기록은 이 기기(localStorage "fit.log")에만.
   · 영상은 기기 밖으로 나가지 않는다. 뼈대 인식은 브라우저 안 MediaPipe Pose(@mediapipe/tasks-vision).
   · 운동 설명과 기준 각도는 이 파일에 새로 쓴 일반 안내다 — 볼트·위키 내용은 쓰지 않는다(공개 저장소).
   · 반복 세기와 각도 재기는 src/pose-cam.js 와 같은 방식(굽었다 135° 밑 → 펴짐 155° 위 = 한 번, 그사이 가장 굽은 순간을 기준과 견준다). */
(() => {
  const CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
  const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
  const DOWN = 135, UP = 155, MINMS = 600, OK = 15, NEAR = 25;
  const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [11, 13], [13, 15], [12, 14], [14, 16]];

  /* 운동 — 이름 · 한 줄 · 어떻게 · 조심할 것 · 반복을 세는 관절(drive) · 맨 아래에서 견줄 각도(checks).
     check: { k: 잰 값 이름, lab: 보이는 이름, t: 기준 각도, hi: 기준보다 클 때 한마디, lo: 작을 때 한마디, oneSide: 한쪽만 볼 때 "max" 이하만 보면 되는 값 } */
  const EX = [
    { id: "squat", name: "스쿼트", line: "의자에 앉듯 엉덩이를 뒤로 빼며 앉았다 일어나요.", drive: "knee",
      how: ["발은 어깨너비, 발끝은 살짝 바깥으로 둬요.", "엉덩이를 뒤로 빼면서 허벅지가 바닥과 나란해질 때까지 앉아요.", "무릎은 발끝 방향과 같은 쪽을 보게 해요.", "발바닥 전체로 바닥을 밀며 일어나요."],
      care: "무릎이나 허리가 아프면 바로 멈춰요. 처음엔 얕게 앉아도 괜찮아요.",
      checks: [
        { k: "kn", lab: "무릎", t: 95, max: true, hi: "조금 더 앉아요" },
        { k: "tr", lab: "몸통 기울기", t: 35, max: true, hi: "가슴을 더 세워요" }
      ] },
    { id: "lunge", name: "런지", line: "한 발을 앞으로 내딛고 두 무릎을 함께 굽혀요.", drive: "knee",
      how: ["한 발을 크게 앞으로 내딛어요.", "몸통을 세운 채 두 무릎을 함께 굽혀 내려가요.", "앞무릎과 뒷무릎이 모두 직각에 가까워질 때까지 내려가요.", "앞발 뒤꿈치로 밀며 올라와요."],
      care: "균형이 흔들리면 벽이나 의자를 잡고 해요.",
      checks: [
        { k: "fk", lab: "앞무릎", t: 90, hi: "조금 더 내려가요", lo: "앞무릎을 덜 굽혀요" },
        { k: "rk", lab: "뒷무릎", t: 90, hi: "뒷무릎을 바닥 쪽으로 더 내려요", lo: "뒷무릎을 덜 굽혀요" },
        { k: "tr", lab: "몸통 기울기", t: 15, max: true, hi: "몸통을 세워요" }
      ] },
    { id: "pushup", name: "푸시업", line: "몸을 일자로 펴고 팔을 굽혔다 펴요.", drive: "elbow",
      how: ["손은 어깨보다 조금 넓게 짚어요.", "머리부터 발끝까지 일자가 되게 배에 힘을 줘요.", "팔꿈치를 굽혀 가슴을 바닥 가까이 내려요.", "바닥을 밀며 팔을 펴요. 무릎을 대고 해도 좋아요."],
      care: "손목이나 어깨가 아프면 멈춰요. 무릎을 대면 훨씬 쉬워요.",
      checks: [
        { k: "el", lab: "팔꿈치", t: 95, max: true, hi: "조금 더 내려가요" },
        { k: "hp", lab: "몸 일자", t: 175, min: true, lo: "엉덩이가 처지지 않게 일자로 펴요" }
      ] }
  ];
  const PRAISE = ["좋아요", "그대로!", "깔끔해요", "잘하고 있어요"];

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsPut = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const exOf = id => EX.find(e => e.id === id);

  /* 판정 — 맨 아래 장면의 각도를 기준과 견준다. 하나라도 「고칠 곳」이면 그 한마디, 아니면 가장 먼 것 */
  function judge(e, m){
    let worst = { lv: "ok", why: "", d: 0 };
    for (const c of e.checks) {
      const v = m[c.k]; if (v == null) continue;
      let d = v - c.t;
      if (c.max && d < 0) d = 0;   // 기준보다 작으면 괜찮은 값 (몸통을 더 세운 건 괜찮다)
      if (c.min && d > 0) d = 0;   // 기준보다 크면 괜찮은 값 (몸이 더 곧은 건 괜찮다)
      const ad = Math.abs(d); if (ad <= OK) continue;
      const lv = ad <= NEAR ? "near" : "bad", why = d > 0 ? (c.hi || "") : (c.lo || "");
      if ((lv === "bad" && worst.lv !== "bad") || (lv === worst.lv && ad > worst.d) || worst.lv === "ok") worst = { lv, why, d: ad };
    }
    return { lv: worst.lv, why: worst.why };
  }

  const ang = (a, b, c) => { const v1 = [a.x - b.x, a.y - b.y], v2 = [c.x - b.x, c.y - b.y];
    const d = Math.hypot(...v1) * Math.hypot(...v2); return d ? Math.round(Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / d))) * 180 / Math.PI) : null; };
  /* 옆모습에서 보이는 관절만 잰다 — 못 잰 값은 null */
  function measure(P, W, H){
    const p = i => ({ x: P[i].x * W, y: P[i].y * H, v: P[i].visibility == null ? 1 : P[i].visibility });
    const ok = (...I) => I.every(i => { const q = p(i); return q.v >= 0.3 && q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= H * 1.02; });
    const kL = ok(23, 25, 27) ? ang(p(23), p(25), p(27)) : null, kR = ok(24, 26, 28) ? ang(p(24), p(26), p(28)) : null;
    const eL = ok(11, 13, 15) ? ang(p(11), p(13), p(15)) : null, eR = ok(12, 14, 16) ? ang(p(12), p(14), p(16)) : null;
    const hL = ok(11, 23, 27) ? ang(p(11), p(23), p(27)) : null, hR = ok(12, 24, 28) ? ang(p(12), p(24), p(28)) : null;
    const lo = (a, b) => a == null ? b : b == null ? a : Math.min(a, b);
    const hi = (a, b) => a == null ? b : b == null ? a : Math.max(a, b);
    const both = kL != null && kR != null, leftFront = both && p(25).y < p(26).y;   // 위에 있는 무릎 = 앞다리
    const mid = (a, b) => ok(a) && ok(b) ? { x: (p(a).x + p(b).x) / 2, y: (p(a).y + p(b).y) / 2 } : ok(a) ? p(a) : ok(b) ? p(b) : null;
    const sh = mid(11, 12), hp = mid(23, 24);
    const tr = sh && hp ? Math.round(Math.atan2(Math.abs(sh.x - hp.x), Math.max(1, hp.y - sh.y)) * 180 / Math.PI) : null;
    return { fk: both ? (leftFront ? kL : kR) : null, rk: both ? (leftFront ? kR : kL) : null, kn: lo(kL, kR), el: lo(eL, eR), tr, hp: hi(hL, hR) };
  }

  /* 기록 — 이 기기에만 */
  const LOGK = "fit.log";
  const logs = () => lsGet(LOGK, []);
  function addLog(x){ const L = logs(); L.unshift(x); return lsPut(LOGK, L.slice(0, 500)); }

  /* 화면 */
  const route = () => { const h = location.hash.replace(/^#\/?/, ""); const [a, b] = h.split("/"); return { a: a || "home", b: decodeURIComponent(b || "") }; };
  let stream = null, raf = 0, lm = null, loading = null, wake = null, ac = null, lastT = -1, S = null;
  let face = lsGet("fit.face", "user"), snd = lsGet("fit.snd", true), voice = lsGet("fit.voice", true);

  function render(){
    const r = route(), main = $("main");
    document.querySelectorAll("[data-tab]").forEach(a => a.setAttribute("aria-current", a.dataset.tab === (r.a === "cam" || r.a === "ex" ? "home" : r.a) ? "page" : "false"));
    if (r.a !== "cam") stopCam();
    if (r.a === "ex" && exOf(r.b)) return exPage(main, exOf(r.b));
    if (r.a === "cam" && exOf(r.b)) return camPage(main, exOf(r.b));
    if (r.a === "log") return logPage(main);
    if (r.a === "about") return aboutPage(main);
    homePage(main);
  }

  function homePage(main){
    const first = !lsGet("fit.seen", false);
    main.innerHTML = `${first ? `<section class="card note"><h3>처음 오셨네요</h3><p class="small" style="margin-top:6px">폰을 옆에 세우고 몸 옆모습이 다 보이게 서면, 앱이 반복 횟수를 세고 가장 깊이 내려간 순간의 자세를 알려 줘요. 영상은 이 폰 밖으로 나가지 않아요.</p><div class="btns"><button type="button" class="btn" id="seen">알겠어요</button></div></section>` : ""}
      <section class="card"><h2>운동 고르기</h2><div class="list">${EX.map(e => `<div class="item"><div style="min-width:0"><h3>${esc(e.name)}</h3><p class="small muted">${esc(e.line)}</p></div><div class="btns" style="margin-top:0"><a class="btn" href="#ex/${e.id}">방법</a><a class="btn primary" href="#cam/${e.id}">카메라로</a></div></div>`).join("")}</div></section>
      <section class="card"><h2>오늘</h2>${todaySum()}</section>`;
    const s = $("seen"); if (s) s.onclick = () => { lsPut("fit.seen", true); render(); };
  }
  const dayKey = d => { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  function todaySum(){
    const t = dayKey(Date.now()), L = logs().filter(x => dayKey(x.at) === t);
    if (!L.length) return `<p class="small muted">아직 오늘 저장한 세트가 없어요.</p>`;
    const by = {}; L.forEach(x => { by[x.name] = by[x.name] || { sets: 0, n: 0 }; by[x.name].sets++; by[x.name].n += x.n; });
    return `<ul class="sum">${Object.entries(by).map(([k, v]) => `<li><b>${esc(k)}</b> ${v.sets}세트 · <span class="num">${v.n}</span>회</li>`).join("")}</ul>`;
  }

  function exPage(main, e){
    main.innerHTML = `<section class="card"><p class="small"><a href="#home">← 운동 고르기</a></p><h3 style="font-size:20px;margin-top:8px">${esc(e.name)}</h3><p class="muted" style="margin-top:4px">${esc(e.line)}</p>
      <ol class="how">${e.how.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
      <p class="small care">⚠ ${esc(e.care)}</p>
      <h2 style="margin-top:16px">가장 깊이 내려갔을 때 보는 것</h2><ul class="sum">${e.checks.map(c => `<li>${esc(c.lab)} 약 <span class="num">${c.t}°</span>${c.max ? " 이하" : c.min ? " 이상" : ""}</li>`).join("")}</ul>
      <div class="btns"><a class="btn primary" href="#cam/${e.id}">▶ 카메라로 하기</a></div></section>`;
  }

  function logPage(main){
    const L = logs();
    main.innerHTML = `<section class="card"><h2>기록 · 이 폰에만 저장돼요</h2>${L.length ? `<ul class="logs">${L.slice(0, 100).map(x => `<li><span class="num small muted">${esc(new Date(x.at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }))}</span> <b>${esc(x.name)}</b> <span class="num">${x.n}</span>회 · 맞음 <span class="num">${x.okN}</span></li>`).join("")}</ul>
      <div class="btns"><button type="button" class="btn" id="clr">기록 모두 지우기</button></div>` : `<p class="empty">아직 저장한 세트가 없어요.</p>`}</section>`;
    const c = $("clr"); if (c) c.onclick = () => { if (confirm("이 폰에 저장된 기록을 모두 지울까요? 되돌릴 수 없어요.")) { lsPut(LOGK, []); render(); } };
  }

  function aboutPage(main){
    main.innerHTML = `<section class="card"><h2>이 앱에 대해</h2>
      <p>운동 자세는 폰 카메라로 옆모습을 보고 반복 횟수를 세고, 가장 깊이 내려간 순간의 자세를 알려 주는 앱이에요.</p>
      <ul class="sum" style="margin-top:10px"><li>카메라 영상은 이 폰 안에서만 쓰고 저장하거나 보내지 않아요.</li><li>기록(운동 이름 · 횟수 · 각도)은 이 폰에만 저장돼요.</li><li>판정은 2D 사진으로 잰 값이라 10° 안팎 어긋날 수 있어요. 참고로만 써 주세요.</li><li>아프거나 어지러우면 바로 멈춰요.</li></ul>
      <div class="btns"><a class="btn" href="privacy.html">개인정보 처리방침</a></div>
      <p class="small muted" style="margin-top:12px">테스트 중인 판이에요. 불편한 점은 Google Play 테스트 페이지의 의견 보내기로 알려 주세요.</p></section>`;
  }

  /* 카메라 */
  function camPage(main, e){
    stopCam();
    S = { e, reps: [], st: "up", bottom: null, downAt: 0, sm: null, lastAt: 0 };
    main.innerHTML = `<section class="card"><div class="row"><p class="small" style="margin:0"><a href="#home">← 운동 고르기</a></p><span class="sp"></span><a class="small" href="#ex/${e.id}">방법 보기</a></div>
        <h3 style="font-size:18px;margin-top:6px">${esc(e.name)}</h3><p class="small muted">반복은 ${e.drive === "elbow" ? "팔꿈치가" : "무릎이"} 굽었다 펴질 때 세요.</p></section>
      <div class="cam" id="cam"><video id="cv" playsinline muted></video><canvas id="cc"></canvas>
        <div class="hud" id="hud" hidden><div class="box"><span class="big num" id="hn">0</span>회</div><div class="box num" id="ha" style="text-align:right"></div></div>
        <div class="say" id="say" hidden></div>
        <div class="start" id="cstart"><div><p style="font-size:16px;font-weight:700">폰을 옆에 세우고 몸 전체가 옆모습으로 보이게 서요</p>
          <p class="small" style="opacity:.85;margin-top:6px">영상은 이 폰 안에서만 봐요 · 저장하는 건 횟수와 각도뿐</p>
          <div class="btns" style="justify-content:center"><button type="button" class="btn primary" id="cgo">▶ 카메라 켜기</button></div></div></div></div>
      <section class="card"><div class="row"><button type="button" class="btn primary" id="csave" disabled>세트 끝 · 저장</button><button type="button" class="btn" id="cplus">＋1 직접</button><button type="button" class="btn" id="creset">처음부터</button></div>
        <div class="row" style="margin-top:10px"><button type="button" class="chip" id="cface">↺ ${face === "user" ? "앞 카메라" : "뒤 카메라"}</button><button type="button" class="chip" id="csnd" aria-pressed="${snd}">소리 ${snd ? "켬" : "끔"}</button><button type="button" class="chip" id="cvoice" aria-pressed="${voice}">말 ${voice ? "켬" : "끔"}</button></div>
        <div class="reps" id="creps"></div>
        <p class="small muted" style="margin-top:10px"><span class="ok-t">맞음 ±${OK}°</span> · <span class="near-t">거의 ±${NEAR}°</span> · <span class="bad-t">고칠 곳</span>. 2D로 재서 10° 안팎 어긋날 수 있어요.</p></section>`;
    paintReps();
    $("cgo").onclick = startCam;
    $("csave").onclick = save;
    $("cplus").onclick = () => { S.reps.push({ a: {}, lv: "ok", why: "", hand: true }); paintReps(); };
    $("creset").onclick = () => { if (S.reps.length && !confirm("이 세트의 반복 " + S.reps.length + "개를 지우고 처음부터 셀까요?")) return; S.reps = []; S.st = "up"; S.bottom = null; paintReps(); };
    $("cface").onclick = () => { face = face === "user" ? "environment" : "user"; lsPut("fit.face", face); $("cface").textContent = "↺ " + (face === "user" ? "앞 카메라" : "뒤 카메라"); if (stream) startCam(); };
    $("csnd").onclick = () => { snd = !snd; lsPut("fit.snd", snd); $("csnd").setAttribute("aria-pressed", snd); $("csnd").textContent = "소리 " + (snd ? "켬" : "끔"); };
    $("cvoice").onclick = () => { voice = !voice; lsPut("fit.voice", voice); $("cvoice").setAttribute("aria-pressed", voice); $("cvoice").textContent = "말 " + (voice ? "켬" : "끔"); };
  }
  function paintReps(){
    const el = $("creps"); if (!el || !S) return;
    el.innerHTML = S.reps.length ? S.reps.map((x, i) => `<span class="${x.lv || "ok"}">${i + 1}${x.why ? " " + esc(x.why) : x.lv === "ok" ? " ✓" : ""}</span>`).join("") : `<span class="small muted" style="border:0;padding:0">아직 센 반복이 없어요.</span>`;
    const sv = $("csave"); if (sv) sv.disabled = !S.reps.length;
    const hn = $("hn"); if (hn) hn.textContent = S.reps.length;
  }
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
  async function startCam(){
    const st = $("cstart"); if (st) st.innerHTML = `<div><p style="font-weight:700">카메라와 자세 인식을 여는 중이에요…</p><p class="small" style="opacity:.85;margin-top:6px">처음엔 10초쯤 걸려요</p></div>`;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {}
    if (voice && window.speechSynthesis) { try { speechSynthesis.speak(new SpeechSynthesisUtterance("")); } catch (e) {} }
    cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop());
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    } catch (e) {
      if (st) st.innerHTML = `<div><p style="font-weight:700">카메라를 열지 못했어요</p><p class="small" style="opacity:.85;margin-top:6px">${e && e.name === "NotAllowedError" ? "카메라 사용을 허용해 주세요." : e && (e.name === "NotFoundError" || e.name === "OverconstrainedError") ? "이 기기에서 카메라를 찾지 못했어요. 카메라가 있는 폰에서 열어 주세요." : "다른 앱이 카메라를 쓰고 있지 않은지 확인해 주세요."}</p><div class="btns" style="justify-content:center"><button type="button" class="btn primary" id="cgo2">다시</button></div></div>`;
      const b = $("cgo2"); if (b) b.onclick = startCam;
      return;
    }
    const v = $("cv"); if (!v) { stopCam(); return; }
    v.srcObject = stream; await v.play().catch(() => {});
    v.classList.toggle("mir", face === "user"); $("cc").classList.toggle("mir", face === "user");
    try { await model(); } catch (e) {
      if (st) st.innerHTML = `<div><p style="font-weight:700">자세 인식을 불러오지 못했어요</p><p class="small" style="opacity:.85;margin-top:6px">인터넷 연결을 확인하고 다시 눌러 주세요.</p><div class="btns" style="justify-content:center"><button type="button" class="btn primary" id="cgo2">다시</button></div></div>`;
      const b = $("cgo2"); if (b) b.onclick = startCam;
      return;
    }
    if (!$("cv")) { stopCam(); return; }
    const s2 = $("cstart"); if (s2) s2.remove(); $("hud").hidden = false; paintReps();
    try { wake = await navigator.wakeLock.request("screen"); } catch (e) {}
    loop();
  }
  function stopCam(){
    cancelAnimationFrame(raf); raf = 0;
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    if (wake) { wake.release().catch(() => {}); wake = null; }
  }
  const DK = { knee: "kn", elbow: "el" };
  function loop(){
    const v = $("cv"), c = $("cc");
    if (!v || !c || !stream || !S) { stopCam(); return; }
    raf = requestAnimationFrame(loop);
    if (v.readyState < 2 || v.currentTime === lastT) return;
    lastT = v.currentTime;
    const W = v.videoWidth, H = v.videoHeight; if (!W) return;
    if (c.width !== W) { c.width = W; c.height = H; const box = $("cam"); if (box) { box.style.aspectRatio = W + " / " + H; box.style.width = "min(100%, calc(72vh * " + (W / H).toFixed(3) + "))"; } }
    let res; try { res = lm.detectForVideo(v, performance.now()); } catch (e) { return; }
    const g = c.getContext("2d"); g.clearRect(0, 0, W, H);
    const P = res && res.landmarks && res.landmarks[0];
    if (!P) { say("몸 전체가 화면에 들어오게 서요", ""); return; }
    const m = measure(P, W, H);
    const last = S.reps[S.reps.length - 1], col = last && performance.now() - S.lastAt < 2500 ? ({ ok: "#3CC48C", near: "#F0B52A", bad: "#F07A6A" }[last.lv] || "#fff") : "#ffffff";
    g.lineWidth = Math.max(3, W / 220); g.strokeStyle = col; g.fillStyle = col;
    BONES.forEach(([a, b]) => { g.beginPath(); g.moveTo(P[a].x * W, P[a].y * H); g.lineTo(P[b].x * W, P[b].y * H); g.stroke(); });
    [11, 12, 23, 24, 25, 26, 27, 28].forEach(i => { g.beginPath(); g.arc(P[i].x * W, P[i].y * H, Math.max(4, W / 160), 0, 7); g.fill(); });
    const dv = DK[S.e.drive];
    if (m[dv] == null) { say(dv === "el" ? "어깨 · 팔꿈치 · 손목이 다 보이게 옆으로 서요" : "엉덩이 · 무릎 · 발목이 다 보이게 옆으로 서요", ""); return; }
    const a = 0.45, sm = S.sm || {}; S.sm = {};
    Object.keys(m).forEach(k => { S.sm[k] = m[k] == null ? null : sm[k] == null ? m[k] : sm[k] + a * (m[k] - sm[k]); });
    const s = {}; Object.keys(S.sm).forEach(k => { s[k] = S.sm[k] == null ? null : Math.round(S.sm[k]); });
    $("ha").innerHTML = S.e.checks.map(c2 => `${esc(c2.lab)} ${s[c2.k] == null ? "—" : s[c2.k] + "°"}`).join("<br>");
    const now = performance.now(), d = s[dv];
    if (S.st === "up" && d < DOWN) { S.st = "down"; S.bottom = null; S.downAt = now; }
    if (S.st === "down") {
      if (!S.bottom || d < S.bottom[dv]) S.bottom = s;
      if (d > UP) { S.st = "up"; if (now - S.downAt >= MINMS && S.bottom) rep(S.bottom); }
    }
    if (S.lastAt && now - S.lastAt < 2500) return;
    say(S.st === "down" ? "내려가는 중…" : S.reps.length ? "다음 반복" : "준비 — 내려가면 세요", "");
  }
  function rep(b){
    const j = judge(S.e, b), a = {};
    S.e.checks.forEach(c => { a[c.k] = b[c.k] == null ? null : b[c.k]; });
    S.reps.push({ a, lv: j.lv, why: j.why }); S.lastAt = performance.now();
    const n = S.reps.length, good = PRAISE[(n - 1) % PRAISE.length];
    const cue = j.lv === "ok" ? good : j.lv === "near" ? "거의 다 왔어요 — " + j.why : j.why;
    say(`${n} · ${cue}`, j.lv); beep(j.lv);
    speak(j.lv === "ok" ? (n % 3 === 0 ? `${n}. ${good}` : String(n)) : `${n}. ${cue}`);
    paintReps();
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
    if (!S || !S.reps.length) return;
    const okN = S.reps.filter(x => x.lv === "ok").length, n = S.reps.length;
    const ok = addLog({ at: new Date().toISOString(), ex: S.e.id, name: S.e.name, n, okN, reps: S.reps.map(x => ({ a: x.a, lv: x.lv, why: x.why || "" })) });
    toast(ok ? `${S.e.name} 세트 저장 — ${n}회 · 맞음 ${okN}` : "저장 공간이 부족해 저장하지 못했어요. 기록에서 오래된 것을 지워 주세요.");
    if (ok) { speak("저장했어요"); S.reps = []; S.st = "up"; S.bottom = null; paintReps(); }
  }
  function toast(t){ const el = $("toast"); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 3500); }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && stream) { stopCam(); const st = $("cam"); if (st && !$("cstart")) { const d = document.createElement("div"); d.className = "start"; d.id = "cstart"; d.innerHTML = `<div><p style="font-weight:700">화면을 벗어나 카메라를 껐어요</p><div class="btns" style="justify-content:center"><button type="button" class="btn primary" id="cgo">▶ 다시 켜기</button></div></div>`; st.appendChild(d); $("cgo").onclick = startCam; } }
  });
  window.addEventListener("hashchange", render);
  window.FIT = { EX, judge, measure, logs, addLog, render, _rep: b => rep(b), _state: () => S };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render); else render();
})();
