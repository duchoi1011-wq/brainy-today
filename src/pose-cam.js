/* ── 카메라 자세 확인 — 운동 자세 앱 (2026-12-05 동욱 「어떤 자세로 할지를 영상으로 피드백 받을 수 있는 어플」).
   · 브라우저 안 MediaPipe Pose(@mediapipe/tasks-vision)로 뼈대를 잡는다 — 영상은 기기 밖으로 나가지 않는다.
   · 옆모습 기준: 앞무릎(위에 있는 무릎) · 뒷무릎 · 무릎(더 굽은 쪽) · 몸통(어깨 가운데→엉덩이 가운데 선이 수직에서 숙인 각도) · 팔꿈치(더 굽은 쪽)를 매 장면 잰다.
   · 반복 세기: 그 자세 기준에 무릎이 있으면 무릎, 팔꿈치만 있으면 팔꿈치(PS_APP.driver). 굽었다(135° 밑) 다시 펴지면(155° 위) 한 번 — 그사이 가장 굽은 장면을 위키 기준(PS_APP.judge)과 견줘 색·소리·말로 알린다.
   · 세트 끝 → Brainy 홈 오늘 운동 기록(checks/<날짜>.notes.workout, 아래 toBrainy) 한 세트 + ps.log/<id> {at, ex, form, item, row, n, okN, kg, reps:[{a:{관절: 각도}, fk, rk, tr, lv, why}], status "올림"} (맥이 볼트에 적는다).
     홈 기록 이름(row)은 자세를 고르면 「운동 · 자세」 — 같은 운동의 다른 자세가 따로 세지고 홈 · 건강 노트에도 자세가 보인다 (운동 이름만 있는 루틴 줄이면 그 줄).
     오늘 루틴의 몇 세트째인지는 그 기록을 세어 본다(PS_APP.todayRow — 홈 checks/<날짜>.woPlan 과 같은 루틴).
   · 「카운팅」 탭(#go)에서 연 카메라(#go/cam)는 그 세션의 지금 운동 · 세트에 붙는다 — 센 횟수가 바로 세션 횟수가 되고(손으로 센 것에 이어),
     「세트 완료」는 카메라가 따로 저장하지 않고 세션 완료(PS_APP.goDone — 같은 한 번 쓰기)로 넘긴다. */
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
    if (r.go) { const g = A().goCur(), e = g && A().exOf(g.ex);   /* 카운팅 세션의 지금 운동 */
      return { it: null, rt: null, go: g, ex: e ? e.name : "", e, form: (S && S.key === keyOf(r) && S.form != null) ? S.form : (g ? g.form : "") }; }
    const it = r.item ? A().itemOf(r.item) : null;
    const rt = r.rt ? A().rtOf(r.rt) : null;
    const ex = it ? it.ex : rt ? (rt.poseEx || ((A().vexs()[0] || {}).name || "")) : r.ex;
    const e = A().exOf(ex) || (rt ? A().vexs()[0] : null);
    const defForm = e && rt ? ((A().camForm(e) || {})["이름"] || "") : it ? it.form : r.form;
    return { it, rt, ex: e ? e.name : ex, e, form: (S && S.key === keyOf(r) && S.form != null) ? S.form : defForm };
  }
  /* 세트를 넣을 홈 이름 — 자세를 고르면 「운동 · 자세」(오늘 루틴의 그 줄), 운동 이름만 있는 루틴 줄(홈 단독 · 예전)이면 그 줄 (PS_APP.camRowName) */
  const rowName = t => t.go ? t.go.key : A().camRowName(t.e.name, (S && S.form) || (t.it ? t.it.form : "") || "");
  const keyOf = r => r.go ? (g => g ? "go/" + g.id + "/" + g.setNo : "")(A().goCur()) : r.rt ? "rt/" + r.rt : r.item ? "i/" + r.item : r.ex ? "x/" + r.ex + "/" + r.form : "";
  const goal = t => t.go ? t.go.reps : t.it ? t.it.reps : 0, goal_ = goal;
  const base = () => (S && S.base) || 0;   /* 카운팅 세션 — 카메라를 켜기 전에 손으로 센 횟수 */
  function sync(){ if (S && A().route().go) A().goCamSet(base() + S.reps.length, S.reps.map(x => ({ a: x.a, m: { fk: x.m.fk, rk: x.m.rk, tr: x.m.tr }, lv: x.lv, why: x.why || "" }))); }

  /* 고르기 화면 (#cam 만) — 오늘 운동 · 위키 자세 */
  function pick(){
    const I = A().todayRows().filter(r => r.href), E = A().vexs();
    return `<section class="card"><h2>무엇을 찍을까요</h2>${I.length ? `<p class="small muted" style="margin-bottom:8px">오늘 운동 루틴</p><div class="btns" style="margin-top:0">${I.map(r => `<a class="btn ${r.full ? "" : "primary"}" href="${esc(r.href)}">${esc(r.ex)} <span class="num">${r.done}/${r.sets}</span></a>`).join("")}</div>` : `<p class="small muted">오늘 넣은 운동이 없어요 — <a href="#today">오늘</a>에서 넣거나 아래 자세를 바로 골라요.</p>`}
      ${E.map(e => `<p class="small muted" style="margin:14px 0 6px">${esc(e.name)} · ${esc(A().partLab(e))}</p><div class="btns" style="margin-top:0">${A().vforms(e).map(f => `<a class="btn sm" href="#cam/x/${encodeURIComponent(e.name)}/${encodeURIComponent(f["이름"])}">${A().isFF(e.name, f["이름"]) ? "★ " : ""}${esc(A().fnm(f))}</a>`).join("")}</div>`).join("")}</section>`;
  }

  function show(main, r){
    const k = keyOf(r);
    if (r.go && !k) { stop(); key = ""; location.replace("#go"); return; }   /* 세는 중인 세트가 없으면 카운팅 화면으로 */
    if (!k) {   // 카메라 탭 — 고르기 화면 없이 바로 카메라로: 오늘 남은 운동 → 지난번 자세 → 첫 운동 첫 자세 (2026-12-05 동욱 「촬영 버튼이 없는데?」)
      const go = defaultHash();
      if (go) { location.replace(go); return; }
      stop(); key = ""; main.innerHTML = pick(); return;
    }
    if (r.ex) lsPut("ps.lastcam", [r.ex, r.form || ""]);
    if (r.rt && !A().rtReady()) { stop(); key = ""; main.innerHTML = `<section class="card"><p class="empty">습관 루틴을 불러오는 중이에요…</p></section>`; return; }
    const t = target(r);
    if (!t.e) { stop(); key = ""; main.innerHTML = `<section class="card"><p class="empty">${A().data() ? "그 운동을 찾지 못했어요." : "불러오는 중이에요…"}</p><div class="btns"><a class="btn" href="#cam">← 고르기</a></div></section>`; return; }
    if (key === k && $("cam")) { head(); paintRt(); return; }
    stop(); key = k;
    const autoRt = t.rt ? t.rt.id : (RTN.matchPose(A().rtList(), t.e.name)[0] || {}).id || "";
    S = { key: k, form: t.form || "", rtId: autoRt, rtManual: !!t.rt, reps: [], st: "up", bottom: null, downAt: 0, sm: null, msg: null, base: 0 };
    if (t.go) { const g0 = A().goCam(); S.reps = g0.reps.map(x => ({ m: x.m || {}, a: x.a || {}, lv: x.lv || "ok", why: x.why || "" })); S.base = Math.max(0, g0.count - S.reps.length); }
    main.innerHTML = `<section class="card" id="camhead"></section>
      <div class="cam" id="cam"><video id="cv" playsinline muted></video><canvas id="cc"></canvas>
        <div class="hud" id="hud" hidden><div class="box"><span class="big" id="hn">0</span><span id="hg"></span></div><div class="box num" id="ha" style="text-align:right"></div></div>
        <div class="say" id="say" hidden></div>
        <div class="start" id="cstart"><div><p style="font-size:16px;font-weight:700">폰을 옆에 세우고 몸 전체가 옆모습으로 보이게 서요</p>
          <p class="small" style="opacity:.8;margin-top:6px">영상은 이 기기 안에서만 봐요 · 저장하는 건 각도 숫자뿐</p>
          <div class="btns" style="justify-content:center"><button type="button" class="btn primary" id="cgo">▶ 카메라 켜기</button></div></div></div></div>
      <section class="card" id="camctl"><div class="row"><button type="button" class="btn primary" id="csave" disabled>${t.go ? "✓ 세트 완료" : "세트 끝 · 저장"}</button><button type="button" class="btn" id="cplus">＋1 직접</button><button type="button" class="btn" id="creset">처음부터</button><span class="sp"></span>
          <button type="button" class="chip" id="cface">↺ ${face === "user" ? "앞 카메라" : "뒤 카메라"}</button><button type="button" class="chip" id="csnd" aria-pressed="${snd}">소리 ${snd ? "켬" : "끔"}</button><button type="button" class="chip" id="cvoice" aria-pressed="${voice}">말 ${voice ? "켬" : "끔"}</button></div>
        <div class="row" style="margin-top:10px;align-items:center;gap:8px"><label for="ckg" class="small">무게</label>
          <input id="ckg" type="number" inputmode="decimal" min="0" max="500" step="0.5" value="${t.go ? (t.go.kg || "") : kgOf(rowName(t)) || kgOf(t.e.name) || ""}" placeholder="맨몸" aria-label="무게 kg (맨몸이면 비워 둠)" style="font:inherit;font-size:16px;width:88px;min-height:44px;border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--surface-2);color:var(--ink)"><span class="small">kg</span>
          <span class="small muted" style="flex:1 1 180px">${t.go ? "「세트 완료」를 누르면 센 횟수가 한 세트로 Brainy 홈 오늘 운동 기록(연결된 습관 루틴 포함)에 한 번 들어가고 쉬는 시간으로 가요" : "「세트 끝」을 누르면 센 횟수가 Brainy 홈 오늘 운동 기록과 아래 습관 루틴에 바로 들어가요"}</span></div>
        <div class="row" id="camrt" style="margin-top:10px;align-items:center;gap:8px"></div>
        <div class="reps" id="creps"></div>
        <p class="small muted" style="margin-top:10px">반복마다 가장 많이 굽힌 순간을 기준과 견줘요 — <span class="ok-t">맞음 ±${15}°</span> · <span class="near-t">거의 ±25°</span> · <span class="bad-t">고칠 곳</span>. 2D로 재서 ±10° 어긋날 수 있어요.</p></section>
      <section class="card" id="camdesc"></section>`;
    head(); paintRt(); paintReps();
    $("cgo").onclick = start;
    $("csave").onclick = save;
    $("cplus").onclick = () => { S.reps.push({ m: {}, a: {}, lv: "ok", why: "" }); sync(); paintReps(); head(); };
    $("creset").onclick = () => { const n = base() + S.reps.length; if (n && !confirm("이 세트의 반복 " + n + "개를 지우고 처음부터 셀까요?")) return; S.reps = []; S.base = 0; S.st = "up"; S.bottom = null; sync(); paintReps(); head(); };
    if (t.go) $("ckg").oninput = ev => A().goKg(ev.target.value);
    $("cface").onclick = () => { face = face === "user" ? "environment" : "user"; lsPut("ps.face", face); $("cface").textContent = "↺ " + (face === "user" ? "앞 카메라" : "뒤 카메라"); if (stream) start(); };
    $("csnd").onclick = () => { snd = !snd; lsPut("ps.snd", snd); $("csnd").setAttribute("aria-pressed", snd); $("csnd").textContent = "소리 " + (snd ? "켬" : "끔"); };
    $("cvoice").onclick = () => { voice = !voice; lsPut("ps.voice", voice); $("cvoice").setAttribute("aria-pressed", voice); $("cvoice").textContent = "말 " + (voice ? "켬" : "끔"); };
  }
  function defaultHash(){
    const E = A().vexs();   // 즐겨찾기가 앞에 온다 · 숨긴 운동은 빠진다
    const row = A().todayRows().find(r => r.href && !r.full);   // 오늘 루틴에서 세트가 남은 첫 운동
    if (row) return row.href;
    const L = lsGet("ps.lastcam", null), e = L && A().exOf(L[0]);
    if (e) return "#cam/x/" + encodeURIComponent(e.name) + "/" + encodeURIComponent(L[1] || "");
    const e0 = E[0]; if (!e0) return "";
    return "#cam/x/" + encodeURIComponent(e0.name) + "/" + encodeURIComponent((A().camForm(e0) || {})["이름"] || "");
  }
  function refresh(){ if (key && $("camhead")) { if (A().route().go && keyOf(A().route()) !== key) { A().render(); return; } head(); paintRt(); } else if (!key) A().render(); }

  /* 카메라 화면 「🔁 습관 루틴」 연결 선택 — 루틴이 늦게 로드되면 자동 매칭을 채우고, 카운트할 때마다 미리보기를 갱신 */
  function paintRt(){
    const el = $("camrt"); if (!el || !S) return;
    const r = A().route(), t = target(r), all = A().rtCustom();
    if (t.go) { const m = A().goHabit(t.go), n = base() + S.reps.length;   /* 세션은 완료 때 그 운동에 연결된 습관 루틴 하나에만 한 번 더한다 — 고르기 칸 없음 */
      el.innerHTML = m ? `<span class="small muted">🔁 연결된 습관 루틴 「${esc(m.title)}」 — 세트 완료 때 ${n ? RTN.poseDelta(m, n) : 0}${esc(m.unit || "회")} 한 번 더해요</span>` : ""; return; }
    if (!S.rtManual && !S.rtId && t.e) {
      const m = t.rt || RTN.matchPose(A().rtList(), t.e.name)[0];
      if (m) S.rtId = m.id;
    }
    const sel = S.rtId || "", matched = t.e ? RTN.matchPose(A().rtList(), t.e.name) : [];
    const sorted = matched.concat(all.filter(x => !matched.includes(x)));
    const cur = A().rtOf(sel), cnt = cur ? A().rtCountOf(cur.id) : 0, add = cur && S.reps.length ? RTN.poseDelta(cur, S.reps.length) : 0;
    const u = (cur && cur.unit) || "회";
    const wl = cur ? RTN.whenLabel(cur) : "";
    const stat = !cur ? "" : (wl ? `${wl} · ` : "") + (cur.goal > 0
      ? (add ? `지금 ${cnt}/${cur.goal}${u} → 저장하면 ${cnt + add}/${cur.goal}${u}${cnt + add >= cur.goal ? " ✓ 완료!" : ""}` : `지금 ${cnt}/${cur.goal}${u}`)
      : (add ? `지금 ${cnt}${u} → 저장하면 ${cnt + add}${u}` : cnt ? `지금 ${cnt}${u}` : "저장하면 오늘 체크"));
    el.innerHTML = `<label for="crt" class="small">🔁 습관 루틴</label>
      <select id="crt" aria-label="카운팅할 Brainy 홈 습관 루틴" style="font:inherit;font-size:16px;min-height:44px;border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--surface-2);color:var(--ink);max-width:100%"><option value="">습관 루틴 연결 안 함</option>${sorted.map(x => `<option value="${esc(x.id)}" ${x.id === sel ? "selected" : ""}>${matched.includes(x) ? "★ " : ""}${esc(x.title)}${RTN.whenLabel(x) ? " (" + esc(RTN.whenLabel(x)) + ")" : ""}${x.goal > 0 ? " · " + x.goal + esc(x.unit || "회") : ""}</option>`).join("")}</select>
      ${stat ? `<span class="small muted num" id="crt-stat">${esc(stat)}</span>` : ""}${cur && cur.what ? `<p class="small muted" style="flex:1 1 100%;margin:0;white-space:pre-line">📋 ${esc(cur.what)}</p>` : ""}`;
    $("crt").onchange = ev => { S.rtId = ev.target.value; S.rtManual = true; paintRt(); };
  }

  function head(){
    const r = A().route(), t = target(r), el = $("camhead"); if (!el || !t.e) return;
    const f = A().formOf(t.e, S.form), it = t.it, nm = rowName(t), row = A().todayRow(t.e.name, (S && S.form) || (it ? it.form : "")), n = row ? row.done + 1 : 0;
    const last = S.reps[S.reps.length - 1];
    const g = t.go;
    el.innerHTML = `<div class="row"><p class="small" style="margin:0"><a href="${g ? "#go" : it || t.rt || row ? "#today" : "#ex/" + encodeURIComponent(t.e.name)}">← ${g ? "카운팅" : it || t.rt || row ? "오늘" : esc(t.e.name)}</a></p><span class="sp"></span>${g ? `<span class="small muted num" title="${esc(nm)}">${g.setNo > g.sets ? "목표 세트 끝 · 더 하기 " + g.setNo + "세트" : g.setNo + "/" + g.sets + " 세트"} · ${g.reps ? "목표 " + g.reps + "회" : "자유 카운트"}</span>` : row ? `<span class="small muted num" title="${esc(nm)}">${n > row.sets ? "세트 다 끝 · 더 하기" : n + "/" + row.sets + " 세트"}${it && it.reps ? " · 목표 " + it.reps + "회" : ""}</span>` : t.rt ? `<span class="small muted">🔁 ${esc(t.rt.title)}${t.rt.goal > 0 ? ` · ${A().rtCountOf(t.rt.id)}/${t.rt.goal}${esc(t.rt.unit || "회")}` : ""}</span>` : ""}</div>
      <div class="row" style="margin-top:6px">${g ? `<b>${esc(t.e.name)}</b>` : ""}<select id="cex" aria-label="운동"${g ? " hidden" : ""} style="font:inherit;font-size:16px;font-weight:700;border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--surface-2);color:var(--ink)">${A().exOptions(t.e.name, t.e)}</select>
        <select id="cform" aria-label="기준 자세" style="font:inherit;font-size:16px;border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--surface-2);color:var(--ink)">${(t.e.forms || []).filter(x => x["이름"] === S.form || A().vforms(t.e).includes(x)).map(x => `<option value="${esc(x["이름"])}" ${x["이름"] === S.form ? "selected" : ""}>${esc(A().fnm(x))}</option>`).join("")}<option value="" ${!S.form ? "selected" : ""}>기준 없이 횟수만</option></select></div>
      ${f ? A().tgtHtml(f, last ? last.m : null) : `<p class="small muted" style="margin-top:8px">기준 자세를 고르면 가장 굽힌 순간을 견줘요. 지금은 횟수만 세요.</p>`}
      <p class="small muted" style="margin-top:6px">반복은 ${A().driver(t.e, f) === "elbow" ? "팔꿈치가" : "무릎이"} 굽었다 펴질 때 세요 · <a href="#" data-godesc>자세 설명 ↓</a></p>`;
    const dc = $("camdesc");   // 자세 설명은 카메라 아래 칸 — 위에 두면 폰에서 「카메라 켜기」가 첫 화면 밖으로 밀린다 (2026-12-05 「촬영 버튼이 없는데?」)
    if (dc) dc.innerHTML = `<h2>자세 설명 — ${esc(f ? f["이름"] : t.e.name)}</h2>${A().descHtml(t.e, f, true)}
      ${f && (A().imgOf(f["사진"]) || A().playOfForm(t.e, f)) ? `<details class="desc" open><summary class="small" style="cursor:pointer;font-weight:600">시범 ${A().imgOf(f["사진"]) ? "사진" : "영상"}</summary>${A().ppThumb("cam", t.e, f, null, A().imgOf(f["사진"])
        ? { cls: "pp-camimg", img: A().imgOf(f["사진"]), alt: `${A().fnm(f)} 시범`, lab: "▶ 시범 영상", lazy: false }
        : { cls: "pp-camimg pp-poster", none: `<div class="pp-ph" aria-hidden="true">사진 없음</div>`, lab: "▶ 시범 영상" })}</details>` : ""}
      ${t.e.measure ? `<p class="small muted desc">기준 장면: ${esc(t.e.measure)}</p>` : ""}
      <p class="small desc"><a href="#ex/${encodeURIComponent(t.e.name)}">${esc(t.e.name)} 위키 전체 보기 →</a></p>`;
    el.querySelector("[data-godesc]").onclick = ev => { ev.preventDefault(); const d = $("camdesc"); if (d) d.scrollIntoView({ behavior: "smooth", block: "start" }); };
    $("cform").onchange = ev => { S.form = ev.target.value; S.sm = null;
      if (g) { head(); return; }   /* 카운팅 세션 — 판정 기준만 바꾼다(기록 이름은 목록 줄 그대로) */
      if (!t.it) { history.replaceState(null, "", "#cam/x/" + encodeURIComponent(t.e.name) + "/" + encodeURIComponent(S.form)); key = S.key = keyOf(A().route()); lsPut("ps.lastcam", [t.e.name, S.form]); }   // 바꾼 자세가 새로고침·탭 오가기에도 남게 (카메라는 끄지 않는다)
      head(); };
    $("cex").onchange = ev => { const e = A().exOf(ev.target.value); if (!e || e.name === t.e.name) return;   // 다른 운동 — 그 운동 첫 자세로 (오늘 칸에서 왔으면 칸 밖으로)
      if (S.reps.length && !confirm("이 세트의 반복 " + S.reps.length + "개는 저장하지 않고 바꿀까요?")) { ev.target.value = t.e.name; return; }
      location.hash = "cam/x/" + encodeURIComponent(e.name) + "/" + encodeURIComponent((A().camForm(e) || {})["이름"] || ""); };
  }
  function paintReps(){
    const el = $("creps"); if (!el) return;
    const b0 = base();
    el.innerHTML = (b0 ? `<span class="small muted" style="border-style:dashed">손으로 ${b0}회</span>` : "") + (S.reps.length ? S.reps.map((x, i) => `<span class="${x.lv || "ok"}" title="${Object.entries(x.a || {}).map(([k, v]) => k + " " + (v == null ? "—" : v + "°")).join(" · ")}">${b0 + i + 1}${x.why ? " " + esc(x.why) : x.lv === "ok" ? " ✓" : ""}</span>`).join("") : b0 ? "" : `<span class="small muted" style="border:0;padding:0">아직 센 반복이 없어요.</span>`);
    const sv = $("csave"); if (sv) sv.disabled = !(b0 + S.reps.length) || (A().route().go && A().goBusy());
    const hn = $("hn"); if (hn) hn.textContent = b0 + S.reps.length;
    const t = target(A().route()), gl = goal(t), hg = $("hg"); if (hg) hg.textContent = gl ? " / " + gl + "회" : "회";
    paintRt();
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
    /* 보이는 관절만 잰다 — 한쪽이 가려지면(옆모습) 보이는 쪽으로. 못 잰 값은 null */
    const p = i => ({ x: P[i].x * W, y: P[i].y * H, v: P[i].visibility == null ? 1 : P[i].visibility });
    const ok = (...I) => I.every(i => { const q = p(i); return q.v >= 0.3 && q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= H * 1.02; });
    const kL = ok(23, 25, 27) ? ang(p(23), p(25), p(27)) : null, kR = ok(24, 26, 28) ? ang(p(24), p(26), p(28)) : null;
    const eL = ok(11, 13, 15) ? ang(p(11), p(13), p(15)) : null, eR = ok(12, 14, 16) ? ang(p(12), p(14), p(16)) : null;
    const lo = (a, b) => a == null ? b : b == null ? a : Math.min(a, b);
    const both = kL != null && kR != null, leftFront = both && p(25).y < p(26).y;   // 위에 있는 무릎 = 앞다리 (뒷무릎은 바닥 쪽으로 내려간다)
    const mid = (a, b) => ok(a) && ok(b) ? { x: (p(a).x + p(b).x) / 2, y: (p(a).y + p(b).y) / 2 } : ok(a) ? p(a) : ok(b) ? p(b) : null;
    const sh = mid(11, 12), hp = mid(23, 24);
    const tr = sh && hp ? Math.round(Math.atan2(Math.abs(sh.x - hp.x), Math.max(1, hp.y - sh.y)) * 180 / Math.PI) : null;
    return { fk: both ? (leftFront ? kL : kR) : null, rk: both ? (leftFront ? kR : kL) : null, kn: lo(kL, kR), tr, el: lo(eL, eR), kmin: lo(kL, kR), emin: lo(eL, eR) };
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
    const t = target(A().route()), f = A().formOf(t.e, S.form), dv = A().driver(t.e, f) === "elbow" ? "emin" : "kmin";
    if (m[dv] == null) { say(dv === "emin" ? "어깨·팔꿈치·손목이 다 보이게 옆으로 서요" : "엉덩이·무릎·발목이 다 보이게 옆으로 서요", ""); return; }
    const a = 0.45, sm = S.sm || {}; S.sm = {};
    Object.keys(m).forEach(k => { S.sm[k] = m[k] == null ? null : sm[k] == null ? m[k] : sm[k] + a * (m[k] - sm[k]); });   // 흔들림 줄이기
    const s = {}; Object.keys(S.sm).forEach(k => { s[k] = S.sm[k] == null ? null : Math.round(S.sm[k]); });
    const K = A().camKeys(f), CK = A().CAMK, show = K.length ? K : dv === "emin" ? ["팔꿈치", "몸통"] : ["앞무릎", "뒷무릎", "몸통"];
    $("ha").innerHTML = show.map(k => `${k} ${s[CK[k]] == null ? "—" : s[CK[k]] + "°"}`).join("<br>");
    const now = performance.now(), d = s[dv];
    if (S.st === "up" && d < DOWN) { S.st = "down"; S.bottom = null; S.downAt = now; }
    if (S.st === "down") {
      if (!S.bottom || d < S.bottom[dv]) S.bottom = s;
      if (d > UP) { S.st = "up"; if (now - S.downAt >= MINMS && S.bottom) rep(S.bottom); }
    }
    if (S.lastAt && now - S.lastAt < 2500) return;   // 방금 판정을 잠깐 보여 둔다
    say(S.st === "down" ? "내려가는 중…" : S.reps.length ? "다음 반복" : "준비 — 내려가면 세요", "");
  }

  function rep(b){
    const t = target(A().route()), f = A().formOf(t.e, S.form);
    const m = b, j = f ? A().judge(f, m) : { lv: "", why: "" }, CK = A().CAMK;
    const K = A().camKeys(f), aK = K.length ? K : A().driver(t.e, f) === "elbow" ? ["팔꿈치", "몸통"] : ["앞무릎", "뒷무릎", "몸통"];
    const aa = {}; aK.forEach(k => { aa[k] = m[CK[k]] == null ? null : m[CK[k]]; });
    S.reps.push({ m, a: aa, lv: j.lv || "ok", why: j.why }); S.lastAt = performance.now(); sync();
    const n = base() + S.reps.length, goal = goal_(t);
    /* 트레이너 말투 — 맞으면 칭찬을 돌려 가며, 거의면 「거의 다 왔어요」, 아니면 고칠 것 하나만 (2026-12-05 「좀 트레이너답게」) */
    const PR = A().PRAISE || ["좋아요"], good = PR[(n - 1) % PR.length], left = goal ? goal - n : 0;
    const cue = j.lv === "ok" || !j.lv ? good : j.lv === "near" ? "거의 다 왔어요 — " + j.why : j.why;
    say(`${n} · ${cue}`, j.lv || "ok");
    beep(j.lv || "ok");
    speak(goal && n === goal ? `${n}. 끝! 수고했어요. 세트 저장을 눌러요` : left > 0 && left <= 2 ? `${n}. ${j.lv === "ok" || !j.lv ? "" : j.why + ". "}${left === 1 ? "마지막 하나!" : "두 개 남았어요"}`
      : j.lv === "ok" || !j.lv ? (n % 3 === 0 ? `${n}. ${good}` : String(n)) : `${n}. ${cue}`);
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

  /* Brainy 홈 운동 기록 — 카메라가 센 세트를 홈 「운동」 칸과 같은 모양으로 checks/<오늘>.notes.workout 에 한 세트 붙인다
     (읽기·쓰기는 src/workout-log.js WOLOG — 홈과 같은 코드). 마지막 무게는 운동마다 이 기기(ps.kg)와 홈의 marks/workout.kg 에.
     (2026-12-11 동욱 「브레이니에 운동 추가 할수 있느거를 이 앱에서 운동갯수 세고 업로딩되게」) */
  const kgOf = ex => +(lsGet("ps.kg", {})[ex]) || 0;
  function kgPut(ex, kg){ const m = lsGet("ps.kg", {}); m[ex] = kg; lsPut("ps.kg", m); }
  /* 이 앱은 자기 문서만 받아 둔다 — 홈 문서는 서버에서 바로 읽는다 (홈이 방금 쓴 세트를 덮지 않게) */
  async function fresh(db, path){
    if (window.BRAINY && BRAINY.fetch) return BRAINY.fetch(path);
    const sn = await db.doc(path).get(); return sn && sn.exists ? sn.data() : null;
  }
  /* sid(카운팅 세션의 세트 번호표)를 주면 같은 세트는 한 번만 들어간다 — 날짜 문서 psGo 표에 이미 있으면 쓰지 않고 dup 으로 돌려준다
     (저장 중 앱이 꺼지거나 응답을 못 받아 다시 눌러도 홈 운동 기록 · 습관 카운트가 두 번 오르지 않게, 2026-12-24) */
  async function toBrainy(db, ex, kg, rep, rtId, sid){
    try {
      const day = A().dayKey(), now = new Date(), at = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
      const ref = db.doc("checks/" + day), b = (await fresh(db, "checks/" + day)) || {};
      if (sid && Array.isArray(b.psGo) && b.psGo.some(x => x && x.sid === sid)) { if (A().setRtDay) A().setRtDay(b); return { ok: true, dup: true }; }
      b.date = day; b.items = b.items || {}; b.answers = b.answers || {}; b.notes = b.notes || {}; b.meals = b.meals || []; b.spend = b.spend || [];
      b.notes.workout = WOLOG.append(b.notes.workout, Object.assign({ ex: WOLOG.name(ex), kg, rep, at }, sid ? { sid } : {}));
      b.items.workout = true;
      let rtRes = null;
      if (rtId && window.RTN) {
        const rDoc = await fresh(db, "marks/routines").catch(() => null);
        const list = rDoc ? RTN.norm(rDoc) : A().rtList();
        const r = list.find(x => x.id === rtId);
        if (r && !r.rec) {
          const delta = RTN.poseDelta(r, rep), cRes = RTN.addCount(b, r, delta, now.toISOString());
          b.routine = cRes.routine; b.routineCount = cRes.routineCount;
          rtRes = { rtTitle: r.title, count: cRes.count, goal: r.goal, unit: r.unit || "회", done: cRes.done };
          /* 이 세트로 올린 카운트 표 — 「세트 빼기」가 같은 세트를 찾아 카운트를 같이 내린다 (오래된 것부터 버림, 최대 100) */
          b.psRt = (Array.isArray(b.psRt) ? b.psRt : []).concat([Object.assign({ ex: WOLOG.name(ex), kg: +kg || 0, rep: +rep, at, rt: r.id, d: delta }, sid ? { sid } : {})]).slice(-100);
        }
      }
      if (sid) b.psGo = (Array.isArray(b.psGo) ? b.psGo : []).concat([{ sid, ex: WOLOG.name(ex), kg: +kg || 0, rep: +rep, at }]).slice(-100);
      b.updatedAt = now.toISOString();
      await ref.set(b);
      if (A().setRtDay) A().setRtDay(b);
      try {   // 홈 「운동 고르기」 목록·무게 기본값에도 — 못 써도 세트 기록은 이미 들어갔다
        const mr = db.doc("marks/workout"), m = (await fresh(db, "marks/workout")) || {};
        m.ex = m.ex || []; m.kg = m.kg || {}; if (!m.ex.includes(ex)) m.ex.push(ex); m.kg[ex] = kg; m.updatedAt = now.toISOString();
        await mr.set(m);
      } catch (e) {}
      return Object.assign({ ok: true }, rtRes || {});
    } catch (e) { return { ok: false }; }
  }

  function save(){
    const r = A().route(), t = target(r), db = A().db();
    if (t.go) { sync(); A().goDone(S.form || ""); return; }   /* 카운팅 세션 — 세션 완료 한 길로(기록 · 습관 · 판정 기록 한 번) */
    if (!S.reps.length) return;
    if (!db) { toast("로그인하지 않아 저장할 수 없어요."); return; }
    const okN = S.reps.filter(x => x.lv === "ok").length, f = A().formOf(t.e, S.form), id = A().uid();
    const doc = { at: new Date().toISOString(), ex: t.e.name, form: S.form || "", item: t.it ? t.it.id : "", n: S.reps.length, okN,
      reps: S.reps.map(x => ({ a: x.a, fk: x.m.fk, rk: x.m.rk, tr: x.m.tr, lv: x.lv, why: x.why || "" })),
      target: f ? Object.fromEntries(A().camKeys(f).map(k => [k, f[k]])) : null, status: "올림" };
    const kg = Math.max(0, Math.round((+(($("ckg") || {}).value) || 0) * 10) / 10);
    const rtId = ($("crt") && $("crt").value) || S.rtId || "";
    const nm = rowName(t);   // 홈 운동 기록 이름 (「운동 · 자세」 또는 운동)
    doc.kg = kg; doc.row = nm;
    db.doc("ps.log/" + id).set(doc).then(() => {
      kgPut(nm, kg);
      toBrainy(db, nm, kg, doc.n, rtId).then(res => {
        const rtMsg = res && res.rtTitle ? ` · 습관 루틴 「${res.rtTitle}」 ${res.count}${res.goal ? "/" + res.goal : ""}${res.unit}${res.done ? " ✓" : ""}` : "";
        toast(`${nm} 세트 저장 — ${doc.n}회 · 통과 ${okN}${res && res.ok ? " · Brainy 운동 기록 반영" + rtMsg : " · Brainy 기록엔 못 넣었어요(다시 누르지 말고 홈에서 확인)"}`);
        paintRt(); head();
      });
      speak("저장했어요");
      S.reps = []; S.st = "up"; S.bottom = null; paintReps(); head();
    }, () => toast("못 저장했어요. 연결을 확인해 주세요."));
  }

  document.addEventListener("visibilitychange", () => { if (document.hidden && stream) { const k = key; stop(); key = k; const st = $("cam"); if (st && !$("cstart")) { const d = document.createElement("div"); d.className = "start"; d.id = "cstart"; d.innerHTML = `<div><p style="font-weight:700">화면을 벗어나 카메라를 껐어요</p><div class="btns" style="justify-content:center"><button type="button" class="btn primary" onclick="CAM.start()">▶ 다시 켜기</button></div></div>`; st.appendChild(d); } } });
  return { show, stop, refresh, start, toBrainy, _measure: measure, _rep: b => rep(b), _state: () => S };
})();
