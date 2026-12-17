  /* ---------- 식단 사진 (2026-12-18 동욱 「식단은 직접 쓰거나 사진을 찍거나 바로 붙이고, 나중에 다시 보기」) ----------
     · 찍기(카메라) · 앨범에서 고르기 → 이 기기에서 긴 변 1280px JPEG 로 줄여(넘치면 더 줄임, 최대 약 450KB) 보낸다. 원본 그대로는 안 보낸다.
     · 원본(줄인 것)은 비공개 문서 meal.pic/<id> { img, day, meal, w, h, bytes, at } — db.send(이 기기 저장 공간엔 안 남김), 다른 앱은 안 받는다(앱마다 받을 것만).
       끼니 줄에는 작은 그림(긴 변 160px)과 사진 번호만 { pic: { id, thumb, w, h, bytes, up } }. 볼트(건강 노트 표)에는 글만 간다 — 사진은 볼트에 안 들어감.
     · 올리기가 실패하면 그 줄에 「사진 다시 올리기」(이 창에 들고 있는 동안) · 「사진 다시 붙이기」(새로 고친 뒤)를 띄운다. 끼니 글 저장은 따로 — 실제로 닿았을 때만 「저장됨」.
     · 사진 보기: 작은 그림을 누르면 원본을 그때 받아 크게. 못 받으면 까닭을 그 자리에.
     · 지우기(끼니 지우기 · 사진 빼기, 2026-12-18 검수): 체크 문서 저장이 성공한 뒤에만 원본 meal.pic/<id> 를 지운다. 실패하면 화면을 되돌리고 알린다(원본도 그대로).
       올리는 중에 지웠으면 올리기가 끝난 뒤 원본을 지운다(고아 원본을 남기지 않게).
     · 붙여 둔(아직 끼니로 안 넣은) 사진은 그 날짜에만 — 날짜를 바꾸면 버린다. */
  var MP_EDGE = 1280, MP_MAX = 450 * 1024, MP_RAW_MAX = 40 * 1024 * 1024, MP_THUMB = 160;
  S.mealPic = null; S.mealPend = {}; S.mealPicFor = null; S.mealView = null; S.mealPicMsg = "";
  S.mealGone = {};   /* 지우기가 저장된 사진 — 올리기가 끝나면 원본을 지운다 */
  S.mealUpDone = {};   /* 끼니가 화면에서 빠진 뒤 올리기가 끝난 사진 (지우기 저장이 실패해 되돌릴 때 「올림」을 다시 켠다) */
  S.mealSave = {};   /* 끼니 id → "busy" | "ok" | "err" — 끼니 글이 서버에 닿았나 */
  function mpPicDel(picId) {
    return S.db.doc("meal.pic/" + picId).delete().catch(function () { S.mealPicMsg = "끼니에서 사진은 뺐지만 서버의 사진 원본은 못 지웠어요 — 화면엔 안 보여요"; softRender(); });
  }
  /* 지우기 저장이 성공한 사진의 원본 정리 — 올리는 중이면 끝난 뒤로 미룬다 */
  function mpGone(picId) {
    var pd = S.mealPend[picId];
    if (pd && pd.state === "busy") { S.mealGone[picId] = true; return; }
    delete S.mealPend[picId]; delete S.mealUpDone[picId];
    mpPicDel(picId);
  }
  /* 끼니 지우기(whole) · 사진만 빼기 — 체크 저장 성공 뒤에만 원본 정리, 실패면 되돌림 */
  function mealDrop(mealId, whole) {
    var dk = dayKey(), day = curDay(dk), idx = -1, m = null;
    day.meals.forEach(function (x, i) { if (x.id === mealId) { idx = i; m = x; } });
    if (!m) return;
    var picId = m.pic && m.pic.id, keep = JSON.parse(JSON.stringify(m));
    var p = saveDay(function (b) {
      if (whole) { b.meals = b.meals.filter(function (x) { return x.id !== mealId; }); delete b.est; if (!b.meals.length) delete b.items.meal; }
      else b.meals.forEach(function (x) { if (x.id === mealId) delete x.pic; });
    }, false, dk);
    if (!p) return;
    p.then(function () { if (picId) mpGone(picId); }, function (e) {
      /* 되돌리기 — 화면 사본에만(새 시각을 달아 받침 사본의 실패한 값이 다시 덮지 않게). 원본은 지우지 않았다 */
      var c = S.checks[dk] ? JSON.parse(JSON.stringify(S.checks[dk])) : curDay(dk); c.meals = c.meals || []; c.items = c.items || {};
      if (picId && S.mealUpDone[picId] && keep.pic) { keep.pic.up = true; delete S.mealUpDone[picId]; }
      if (whole) { if (!c.meals.some(function (x) { return x.id === mealId; })) c.meals.splice(Math.min(idx, c.meals.length), 0, keep); c.items.meal = true; }
      else c.meals.forEach(function (x) { if (x.id === mealId && !x.pic) x.pic = keep.pic; });
      c.updatedAt = new Date().toISOString(); S.checks[dk] = c;
      S.mealPicMsg = (whole ? "끼니를 지우지 못해 되돌렸어요" : "사진을 빼지 못해 되돌렸어요") + " (" + ((e && e.code) || "연결") + ") — 사진 원본도 그대로예요. 잠시 뒤 다시 눌러 주세요";
      render();
    });
  }
  function mpLoad(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { res({ img: img, url: url }); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("이 사진을 열 수 없어요 (HEIC 같은 형식이면 카메라 설정에서 「호환성 우선」으로 찍거나 스크린샷으로 붙여 주세요)")); };
      img.src = url;
    });
  }
  function mpDraw(img, edge, q) {
    var w = img.naturalWidth, h = img.naturalHeight, s = Math.min(1, edge / Math.max(w, h)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    var d = c.toDataURL("image/jpeg", q);
    return { data: d, w: c.width, h: c.height, bytes: Math.round((d.length - d.indexOf(",") - 1) * 3 / 4) };
  }
  function mpPrep(file) {
    if (!file) return Promise.reject(new Error("사진을 고르지 않았어요"));
    if (file.type && !/^image\//.test(file.type)) return Promise.reject(new Error("사진 파일만 붙일 수 있어요"));
    if (file.size > MP_RAW_MAX) return Promise.reject(new Error("사진이 너무 커요 (" + Math.round(file.size / 1048576) + "MB) — 40MB 아래로 찍거나 스크린샷으로 붙여 주세요"));
    return mpLoad(file).then(function (o) {
      try {
        var tries = [[MP_EDGE, 0.75], [MP_EDGE, 0.6], [1024, 0.6], [800, 0.55]], full = null;
        for (var i = 0; i < tries.length; i++) { full = mpDraw(o.img, tries[i][0], tries[i][1]); if (full.bytes <= MP_MAX) break; }
        if (!full || full.bytes > MP_MAX) throw new Error("사진을 충분히 줄이지 못했어요 — 다른 사진으로 해 주세요");
        var th = mpDraw(o.img, MP_THUMB, 0.6);
        return { full: full.data, thumb: th.data, w: full.w, h: full.h, bytes: full.bytes };
      } finally { URL.revokeObjectURL(o.url); }
    });
  }
  function mpKb(b) { return b >= 1024 * 1024 ? (Math.round(b / 104857.6) / 10) + "MB" : Math.max(1, Math.round(b / 1024)) + "KB"; }
  /* 사진 하나 올리기 — 끝나면 그 끼니의 pic.up 을 켠다. 실패하면 원본을 이 창(S.mealPend)에 들고 다시 올리기를 띄운다 */
  function mpUpload(dk, mealId, picId, p) {
    S.mealPend[picId] = { p: p, state: "busy", msg: "", dk: dk }; softRender();
    return S.db.send("meal.pic/" + picId, { img: p.full, day: dk, meal: mealId, w: p.w, h: p.h, bytes: p.bytes, at: new Date().toISOString() }).then(function () {
      delete S.mealPend[picId];
      if (S.mealGone[picId]) { delete S.mealGone[picId]; mpPicDel(picId); softRender(); return; }   /* 올리는 사이 지웠다 — 원본도 지운다 */
      var has = curDay(dk).meals.some(function (m) { return m.id === mealId && m.pic && m.pic.id === picId; });
      if (!has) { S.mealUpDone[picId] = true; softRender(); return; }   /* 지우기를 저장하는 중 — 그 결과가 정리한다 */
      var sp = saveDay(function (b) { b.meals.forEach(function (m) { if (m.id === mealId && m.pic && m.pic.id === picId) m.pic.up = true; }); }, true, dk);
      if (sp) sp.catch(function () { S.mealPicMsg = "사진은 올렸지만 끼니에 「올림」 표시를 저장하지 못했어요 — 연결되면 다시 열어 주세요"; softRender(); });
      softRender();
    }, function (e) {
      S.mealPend[picId] = { p: p, state: "err", dk: dk, msg: (e && e.code === "permission_denied") ? "이 계정으로는 사진을 올릴 수 없어요" : "사진을 못 올렸어요 (연결)" };
      if (S.mealGone[picId]) { delete S.mealGone[picId]; delete S.mealPend[picId]; }   /* 이미 지운 끼니 — 다시 올릴 것도 없다 */
      softRender();
    });
  }
  function mealPicChosen(file) {
    if (!S.db || S.readOnly) return;
    var forId = S.mealPicFor, dk = dayKey(); S.mealPicFor = null;
    S.mealPic = { state: "busy" }; S.mealPicMsg = ""; render();
    mpPrep(file).then(function (p) {
      if (forId) {   /* 이미 있는 끼니에 붙이기 · 다시 붙이기 */
        var picId = uid();
        var old = null;
        saveDay(function (b) { b.meals.forEach(function (m) { if (m.id === forId) { if (m.pic && m.pic.id) old = m.pic.id; m.pic = { id: picId, thumb: p.thumb, w: p.w, h: p.h, bytes: p.bytes, up: false }; } }); }, true, dk);
        if (old && old !== picId) mpGone(old);   /* 다시 붙이기 — 앞 원본(있으면)은 정리 */
        S.mealPic = null; mpUpload(dk, forId, picId, p); render(); return;
      }
      if (dk !== dayKey()) { S.mealPic = null; S.mealPicMsg = "고르는 사이 날짜가 바뀌어 사진을 붙이지 않았어요 — 이 날짜에 다시 골라 주세요"; render(); return; }
      S.mealPic = { state: "ready", p: p, dk: dk }; render();
    }, function (e) { S.mealPic = null; S.mealPicMsg = (e && e.message) || "사진을 열지 못했어요"; render(); });
  }
  /* 끼니 추가(사진이 있으면 같이) — 글이 비어도 사진만으로 끼니가 된다(볼트 표에는 「📷 사진」으로) */
  function mealPicReady() { var mp = S.mealPic; if (mp && mp.state === "ready" && mp.dk !== dayKey()) { S.mealPic = null; S.mealPicMsg = "날짜가 바뀌어 붙여 둔 사진을 뺐어요 — 이 날짜에 넣을 사진이면 다시 골라 주세요"; return null; } return mp; }
  function addMealWithPic() {
    var rp = mealPicReady(), food = String((document.getElementById("f-m-food") || {}).value || "").trim(), mp = rp && rp.state === "ready" ? rp.p : null;
    if (!food && !mp) { S.mealPicMsg = "음식을 쓰거나 사진을 붙여 주세요"; render(); return; }
    var when = (document.getElementById("f-m-when") || {}).value || "식사", dk = dayKey(), mealId = uid(), picId = mp ? uid() : null;
    S.mealSave[mealId] = "busy";
    var sp = saveDay(function (b) {
      var m = { id: mealId, when: when, food: food || "📷 사진" };
      if (mp) m.pic = { id: picId, thumb: mp.thumb, w: mp.w, h: mp.h, bytes: mp.bytes, up: false };
      b.meals.push(m); b.items.meal = true; delete b.est;
    });
    if (sp) sp.then(function () { delete S.mealSave[mealId]; softRender(); }, function () { S.mealSave[mealId] = "err"; softRender(); });
    clearFd(["f-m-food"]); S.mealPic = null; S.mealPicMsg = "";
    if (mp) mpUpload(dk, mealId, picId, mp);
    render();
    if (!mp) { var el = document.getElementById("f-m-food"); if (el) el.focus(); }   /* 사진을 붙였으면 입력칸에 머물지 않는다 — 올리기 결과(실패 · 다시 올리기)가 바로 보이게 */
  }
  function mealSaveNote(m) { var st = S.mealSave[m.id]; return st === "busy" ? '<span class="small muted"> 저장 중…</span>' : st === "err" ? '<span class="small mp-err"> 끼니 글을 서버에 저장하지 못했어요 — 연결되면 다시 써 주세요</span>' : ""; }
  function mealPicRow(m, w) {
    var pc = m.pic; if (!pc) return mealSaveNote(m) + (w ? '<button class="btn quiet mp-add" data-act="mealpicadd" data-id="' + esc(m.id) + '">📷 사진 붙이기</button>' : "");
    var pd = S.mealPend[pc.id], h = mealSaveNote(m) + '<span class="mp-ent">' + (pc.thumb ? '<button class="mp-th" data-act="mealpicview" data-id="' + esc(m.id) + '" aria-label="' + esc(m.when + " 사진 크게 보기") + '"><img src="' + esc(pc.thumb) + '" alt=""></button>' : "");
    if (pd && pd.state === "busy") h += '<span class="small muted">사진 올리는 중…</span>';
    else if (pd && pd.state === "err") h += '<span class="small mp-err">' + esc(pd.msg) + '</span><button class="btn" data-act="mealpicretry" data-id="' + esc(pc.id) + '" data-meal="' + esc(m.id) + '"' + (w ? "" : " disabled") + ">사진 다시 올리기</button>";
    else if (!pc.up) h += '<span class="small mp-err">사진 원본이 서버에 없어요</span>' + (w ? '<button class="btn" data-act="mealpicadd" data-id="' + esc(m.id) + '">사진 다시 붙이기</button>' : "");
    return h + "</span>";
  }
  function mealPicForm(w) {
    var dis = w ? "" : " disabled", mp = mealPicReady(), h = '<div class="mp-row"><button class="btn" data-act="mealcam"' + dis + '>📷 찍기</button><button class="btn" data-act="mealpick"' + dis + ">🖼 사진 고르기</button>";
    if (mp && mp.state === "busy") h += '<span class="small muted" role="status">사진 줄이는 중…</span>';
    if (mp && mp.state === "ready") h += '<span class="mp-pre"><img src="' + esc(mp.p.thumb) + '" alt="붙인 사진 미리보기"><span class="small muted">' + mp.p.w + "×" + mp.p.h + " · " + mpKb(mp.p.bytes) + '</span><button class="x" data-act="mealpicx" aria-label="붙인 사진 빼기">✕</button></span>';
    h += '<input type="file" id="f-m-cam" class="mp-file" accept="image/*" capture="environment" tabindex="-1" aria-hidden="true"><input type="file" id="f-m-pick" class="mp-file" accept="image/*" tabindex="-1" aria-hidden="true"></div>';
    if (S.mealPicMsg) h += '<p class="small mp-err" role="status">' + esc(S.mealPicMsg) + "</p>";
    return h + '<p class="small muted">사진은 이 기기에서 줄여(최대 약 450KB) 내 계정에만 저장돼요 · 볼트 노트에는 글만 들어가요</p>';
  }
  function mealView() {
    var v = S.mealView; if (!v) return "";
    var body = v.state === "busy" ? '<p class="muted">사진을 받는 중…</p>' : v.state === "err" ? '<p class="mp-err">' + esc(v.msg) + "</p>" : '<img class="mp-big" src="' + esc(v.img) + '" alt="' + esc(v.title) + '">';
    return '<div class="mp-dlg" role="dialog" aria-modal="true" aria-label="' + esc(v.title) + '"><div class="mp-box"><div class="progress-row"><b>' + esc(v.title) + '</b><button class="btn" id="mp-close" data-act="mealpicclose">닫기</button></div>' + body +
      (v.state !== "busy" && S.db && !S.readOnly ? '<div class="row end"><button class="btn quiet" data-act="mealpicrm" data-id="' + esc(v.meal) + '">이 끼니에서 사진 빼기</button></div>' : "") + "</div></div>";
  }
  function mealPicOpen(mealId) {
    var day = curDay(), m = (day.meals || []).filter(function (x) { return x.id === mealId; })[0]; if (!m || !m.pic) return;
    var title = m.when + " · " + m.food, pd = S.mealPend[m.pic.id];
    S.mealView = { meal: mealId, title: title, state: "busy" };
    var focus = function () { var c = document.querySelector('.mp-dlg [data-act="mealpicclose"]'); if (c) c.focus(); };
    if (pd && pd.p) { S.mealView.state = "ok"; S.mealView.img = pd.p.full; render(); focus(); return; }
    render(); focus();
    var id = m.pic.id; S.mealCache = S.mealCache || {};
    (S.mealCache[id] ? Promise.resolve(S.mealCache[id]) : window.BRAINY.fetch("meal.pic/" + id)).then(function (d) {
      if (!S.mealView || S.mealView.meal !== mealId) return;
      if (!d || !d.img) { S.mealView.state = "err"; S.mealView.msg = "서버에 사진 원본이 없어요 — 올리기가 끝나지 않았을 수 있어요. 끼니 줄의 「사진 다시 붙이기」로 다시 붙여 주세요"; }
      else { S.mealCache[id] = d; S.mealView.state = "ok"; S.mealView.img = d.img; }
      render();
    }, function () { if (!S.mealView || S.mealView.meal !== mealId) return; S.mealView.state = "err"; S.mealView.msg = "사진을 받지 못했어요 (연결) — 잠시 뒤 다시 눌러 주세요"; render(); });
  }
  function mealPicAct(act, t) {
    if (act === "mealcam" || act === "mealpick") { S.mealPicFor = null; var f = document.getElementById(act === "mealcam" ? "f-m-cam" : "f-m-pick"); if (f) f.click(); return true; }
    if (act === "mealpicadd") { S.mealPicFor = t.getAttribute("data-id"); var f2 = document.getElementById("f-m-pick"); if (f2) f2.click(); else S.mealPicFor = null; return true; }
    if (act === "mealpicx") { S.mealPic = null; render(); return true; }
    if (act === "mealpicretry") { var pid = t.getAttribute("data-id"), pd = S.mealPend[pid]; if (pd && pd.p) mpUpload(pd.dk || dayKey(), t.getAttribute("data-meal"), pid, pd.p); return true; }
    if (act === "mealpicview") { mealPicOpen(t.getAttribute("data-id")); return true; }
    if (act === "mealpicclose") { S.mealView = null; render(); return true; }
    if (act === "mealpicrm") { S.mealView = null; mealDrop(t.getAttribute("data-id"), false); return true; }
    if (act === "mealdel") { mealDrop(t.getAttribute("data-id"), true); return true; }
    return false;
  }
  document.addEventListener("change", function (ev) { var el = ev.target; if (el && (el.id === "f-m-cam" || el.id === "f-m-pick")) { var f = el.files && el.files[0]; el.value = ""; if (f) mealPicChosen(f); else S.mealPicFor = null; } });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && S.mealView) { S.mealView = null; render(); } });
