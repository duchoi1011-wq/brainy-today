/* 🎙 음성·협업으로 이어가기 (2026-12-29 — 같은 일을 듀엣 음성 · Slack에서 이어 일하기)
   태스크 방 안 접힌 칸 하나. 지금은 자동 수신 · 본문 동기화가 없다 — 이 칸은 「복사해 붙여 넣기」만 돕는다.
   · 말로 쓰기: 브라우저 · 기기 표준 받아쓰기(맥 🎤 키 · 휴대폰 키보드 마이크) 안내만. 녹음 · AI 호출 없음.
   · 인계 문장 칸은 늘 빈칸으로 시작한다 — 기존 WT 초안 · 본문을 자동으로 옮겨 오지 않는다.
   · 팀용: 요청/진행/결과 · 일 번호 · 내가 쓴 말만. URL · 로컬 경로 · 비밀 의심이면 복사를 거절. 사용자가 직접 붙여 넣는다.
   · 개인용 듀엣: 프로젝트 · 제목 · wk · 고른 자동화 스킬/범위 · 내가 쓴 말 + 「원래 일 대조, 실행 전 확인」 지시를 복사하고 듀엣 방 링크를 보여 준다(자동 전송 없음).
   · 듀엣 방 주소는 비공개 설정에서만: { rooms: { 논리키: "https://claude.ai/duet/방번호" }, byWork: { wk: { project, title, room: 논리키, byKind?: { 담당id: 논리키 } } } }
     담당을 바꾼 일은 byKind 의 그 담당 방만 — 없으면 원래 방이 아니라 목록. 팀용 「프로젝트·담당 포함」 · 「추천 분류」는 누를 때만(기본 꺼짐).
     등록이 없거나 프로젝트 · 제목이 지금 일과 안 맞으면 목록(https://claude.ai/duet)만 연다.
   · 적은 말은 이 페이지 메모리에만(일 번호별) — 저장소 · 서버에 남기지 않는다. 같은 일 다시 그리기 · 한글 조합 중 · 일 전환에서 지킨다.
   · Slack 원글 열기는 기존 부모 단추를 쓴다(여기엔 없음).
   · 한 줄 요약 기록(2026-12-30) — 듀엣 인계문에만, 그 일이 등록된 듀엣 방과 정확히 맞을 때(room().matched)만 절차를 붙인다(닷 · Slack · 팀용 · 목록에는 없음).
     듀엣이 public.docs 에 새 문서 taskwork/duet-sync-<소문자 UUID> 하나만 INSERT(기존 문서 수정 · 삭제 없음) → 맥 수신기가 노트에 넣고 synced · res 를 채운다.
     홈의 듀엣 설정(marks/talkSlack.duet)의 syncVersion 이 맥 수신기와 같은 1 일 때만 붙이고, 듀엣에게도 쓰기 전에 그 값을 다시 확인하게 한다.
     방은 논리키로만 적는다(방 주소 · 실제 값은 인계문 · 저장소에 넣지 않음). 홈은 taskwork 의 그 문서를 읽어 맥이 확인한 것(res.ok)만 성공 · 실패로 보인다(syncOf). */
(function (root) {
  "use strict";
  var DUET_LIST = "https://claude.ai/duet";
  var ROOM_RE = /^https:\/\/claude\.ai\/duet\/chan_[A-Za-z0-9]{8,64}$/;
  var KINDS = { req: "요청", prog: "진행", done: "결과" };
  var MAX = 1000;

  var URL_RE = /\bhttps?:\/\/|\bwww\.|\bfile:\/\/|\b[a-z0-9-]+\.(?:com|net|org|io|ai|kr|co|app|dev|me)\b/i;
  var PATH_RE = /(?:^|[\s"'(])(?:~\/|\/(?:Users|home|private|tmp|var|etc|Volumes|Library)\/|[A-Za-z]:\\|\\\\)/;
  var SECRET_RE = [
    /\b(?:sk|pk|rk)-[A-Za-z0-9_-]{12,}/, /\bxox[abprs]-[A-Za-z0-9-]{8,}/, /\bgh[pousr]_[A-Za-z0-9]{16,}/,
    /\bAKIA[0-9A-Z]{12,}/, /-----BEGIN [A-Z ]*KEY-----/, /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
    /(?:password|passwd|secret|token|api[_-]?key|비밀번호|비번|토큰|인증\s*키|인증번호)\s*[:=은는이가]?\s*[A-Za-z0-9!@#$%^&*_.+=-]{4,}/i,
    /\b[A-Za-z0-9+\/_-]{32,}={0,2}(?![A-Za-z0-9])/
  ];

  function clean(s) { return String(s == null ? "" : s).replace(/\r\n?/g, "\n").trim().slice(0, MAX); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function wkOf(work) { var w = work && work.wk; return w == null ? "" : String(w).trim(); }

  /* 막을 것 찾기 — [] 이면 통과 */
  function check(text) {
    var t = String(text || ""), r = [];
    if (URL_RE.test(t)) r.push("url");
    if (PATH_RE.test(t)) r.push("path");
    if (SECRET_RE.some(function (re) { return re.test(t); })) r.push("secret");
    return r;
  }
  var WHY = { url: "주소(URL)", path: "맥 · 로컬 경로", secret: "비밀번호 · 키로 보이는 글" };
  function whyText(r) { return r.map(function (k) { return WHY[k]; }).join(" · "); }

  /* 팀용 미리보기 — 요청/진행/결과 · 일 번호 · 내가 쓴 말만 */
  /* opt.ctx = 사용자가 「프로젝트·담당 포함」을 눌렀을 때만(기본 꺼짐) · opt.rec = 추천 분류명만(근거 · 본문 없음) */
  var REC = { once: "이번 수정", patch: "기존 스킬 보완", "new": "새 업무스킬 후보", thin: "근거 부족" };
  function teamText(kind, work, text, opt) {
    var t = clean(text), wk = wkOf(work); opt = opt || {};
    if (!t || !KINDS[kind]) return "";
    var head = "[" + KINDS[kind] + "]" + (wk ? " 일 " + wk : "");
    if (opt.ctx) { var pj = clean(work && work.project).slice(0, 60), who = clean(work && (work.kindLabel || work.kind)).slice(0, 30);
      var tm = clean(work && work.team).slice(0, 60);
      if (pj || who || tm) head += "\n" + [pj ? "프로젝트: " + pj : "", who ? "담당: " + who : "", tm ? "부서 · 팀: " + tm : ""].filter(Boolean).join(" · "); }
    if (opt.rec && REC[opt.rec]) head += "\n추천: " + REC[opt.rec];
    return head + "\n" + t;
  }

  /* 한 줄 요약 기록 절차 — 듀엣 인계문에만(pick.room = 정확히 맞은 방의 논리키일 때). 줄 하나하나가 듀엣이 지킬 규칙 */
  var SYNC_VER = 1, SYNC_MAX = 110, KEY_RE = /^[A-Za-z0-9_-]{1,60}$/;
  function syncLines(work, key) {
    var wk = wkOf(work);
    if (!wk || !KEY_RE.test(String(key || ""))) return [];
    return ["[한 줄 기록 절차 — 이 일의 듀엣 방에서만]",
      "쓰기 전에 public.docs 의 marks/talkSlack 문서에서 data.duet.syncVersion 이 " + SYNC_VER + " 인지 읽어 확인하세요 — 다르거나 없으면 쓰지 말고 「맥 수신기 버전이 달라 기록 안 함」이라고만 말하세요.",
      "이 일과 관련해 이번에 새로 정해진 결정 · 진행 · 결과가 있을 때만, 끝날 때 한 번 public.docs 에 새 문서 하나를 INSERT 하세요(기존 문서 수정 · 삭제 · 덮어쓰기 금지 · on conflict 갱신 없음).",
      "열: path = 'taskwork/duet-sync-<새 소문자 UUID>', coll = 'taskwork', id = 'duet-sync-<같은 UUID>', data = 아래 JSON 한 덩어리.",
      "data: {\"kind\":\"duet-sync\",\"wk\":" + JSON.stringify(wk) + ",\"project\":" + JSON.stringify(clean(work.project)) + ",\"task\":" + JSON.stringify(clean(work.title).replace(/^T-/, "")) + ",\"room\":" + JSON.stringify(String(key)) + ",\"text\":\"<결정·진행·결과·다음 행동 한 줄, " + SYNC_MAX + "자 이내>\",\"updatedAt\":\"<지금 ISO8601>\",\"synced\":false}",
      "text 에는 요약 한 줄만 — 대화 원문 · 주소 · 경로 · 비밀번호 · 키 · 개인 정보는 넣지 마세요. 같은 내용을 두 번 쓰지 말고, 승인 없이 상태(완료 · 보류)를 바꾸지 마세요.",
      "쓴 뒤 그 문서를 다시 읽어 synced 와 res.ok 를 확인하세요. synced:true · res.ok:true 일 때만 「기록 반영 확인」, res.ok:false 면 res.why 를 그대로, 확인이 안 되면 「기록 확인 못 함」이라고만 말하고 다시 쓰지 마세요."];
  }

  /* 홈이 보일 기록 상태 — taskwork 문서 중 이 일(wk)의 duet-sync 가장 새 것 하나. 맥이 답한 것(synced · res)만 성공 · 실패로 */
  function syncOf(docs, work) {
    var wk = wkOf(work), best = null;
    if (!wk || !docs || typeof docs !== "object") return null;
    Object.keys(docs).forEach(function (id) {
      var d = docs[id];
      if (!/^duet-sync-[0-9a-f-]{8,64}$/.test(id) || !d || d.kind !== "duet-sync" || String(d.wk == null ? "" : d.wk) !== wk) return;
      if (!best || String(d.updatedAt || "") > String(best.updatedAt || "")) best = d;
    });
    if (!best) return null;
    var res = best.res && typeof best.res === "object" ? best.res : null, at = String(best.updatedAt || "").slice(0, 16).replace("T", " ");
    var st = best.synced === true && res && res.ok === true ? "ok" : res && res.ok === false ? "fail" : "wait";
    return { st: st, at: at, text: clean(best.text).slice(0, SYNC_MAX), why: res && res.ok === false ? clean(res.why).slice(0, 120) : "" };
  }
  function syncHtml(sy) {
    if (!sy) return "";
    var head = sy.st === "ok" ? "✓ 듀엣 한 줄 기록 — 맥 반영 확인" : sy.st === "fail" ? "✗ 듀엣 한 줄 기록 — 맥이 넣지 않았어요" + (sy.why ? " (" + esc(sy.why) + ")" : "") : "듀엣 한 줄 기록 도착 — 맥 반영 확인 전";
    return '<p class="small relay-sync" data-relay-sync="' + sy.st + '">' + head + (sy.at ? ' <span class="muted num">' + esc(sy.at) + "</span>" : "") + (sy.text ? '<br><span class="muted">' + esc(sy.text) + "</span>" : "") + "</p>";
  }

  /* 개인용 듀엣 인계문 */
  function duetText(work, pick, text) {
    work = work || {}; pick = pick || {};
    var t = clean(text), lines = [];
    lines.push("프로젝트: " + (clean(work.project) || "(없음)"));
    lines.push("일: " + (clean(work.title) || "(제목 없음)") + (wkOf(work) ? " (" + wkOf(work) + ")" : ""));
    var skill = clean(pick.skill || work.skill || (work.skills || []).join(", "));
    if (work.kindFrom && work.kindTo && work.kindFrom !== work.kindTo) lines.push("지금 담당: " + clean(work.kindLabel || work.kindTo) + " (원래 방: " + clean(work.kindFromLabel || work.kindFrom) + " — 같은 일 · 같은 대화 · 원래 Slack 원글과 일 번호 그대로, 원래 초안 · 승인 유지)");
    else if (work.kind || work.kindLabel) lines.push("담당: " + clean(work.kindLabel || work.kind));
    if (work.team) lines.push("맡을 부서 · 팀: " + clean(work.team) + " (내가 고름 — 같은 일 번호 · 원래 대화 그대로, 이 부서 · 팀의 방식으로. 스킬 · 지침 변경은 제안만)");
    if (work.rec && REC[work.rec.cls]) lines.push("업무스킬 추천: " + REC[work.rec.cls] + (work.rec.why ? " — " + clean(work.rec.why).slice(0, 80) : "") + " (제안만 · 자동 적용 안 함)");
    if (skill) lines.push("자동화 스킬: " + skill);
    var scope = [work.level, work.mode, work.goal, pick.scope].filter(Boolean).map(clean).join(" · ");
    if (scope) lines.push("범위: " + scope);
    var state = {mine:"확인 필요",direct:"직접 할 일",doing:"진행 중",todo:"다음",wait:"기다림",hold:"보류",done:"끝"};
    if (state[work.status]) lines.push("홈에서 본 상태: " + state[work.status] + " · 최신 상태 우선");
    if (work.next) lines.push("다음 행동: " + clean(work.next));
    if (work.check) lines.push("검수: " + clean(work.check));
    lines.push("이 번호의 원래 태스크와 최신 기록, 진행 중인 실행을 대조해 중복 실행하지 마세요. 같은 번호로 진행 상황과 결과, 검수할 것만 알려 주세요.");
    lines.push("내가 쓴 말: " + (t || "(없음)"));
    lines.push("같은 일 번호 · 프로젝트 · 제목을 대조한 뒤 이번에 정해진 업무 변경만 기존 태스크에 바로 기록하고 반영 여부를 확인하세요. 단순 대화로 완료 처리하거나 새 일을 만들지 마세요. 방을 연 것만으로 동기화 · 실행된 것이 아니에요.");
    lines.push("원래 일과 대조하고, 실행하기 전에 승인된 범위를 확인하세요. 보류·완료·실행 중인 일은 다시 시작하지 마세요. 외부 발송과 계정 변경은 별도 확인이 필요해요.");
    if (pick.room) lines = lines.concat(syncLines(work, pick.room));
    return lines.join("\n");
  }

  /* 듀엣 방 고르기 — 등록 · 대조가 다 맞을 때만 그 방, 아니면 목록 */
  /* 담당을 바꾼 일(kindTo ≠ kindFrom)은 byKind[kindTo] 논리키만 — 없으면 원래 방을 열지 않고 목록 */
  function own(o, k) { return !!o && typeof o === "object" && typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k); }
  function room(cfg, work) {
    var wk = wkOf(work), b = cfg && own(cfg.byWork, wk) ? cfg.byWork[wk] : null;
    if (!b || typeof b !== "object") return { url: DUET_LIST, matched: false, why: "등록 없음" };
    if (clean(b.project).normalize("NFC") !== clean(work.project).normalize("NFC") || clean(b.title).normalize("NFC") !== clean(work.title).normalize("NFC")) return { url: DUET_LIST, matched: false, why: "프로젝트·제목이 지금 일과 다름" };
    var sw = work.kindTo && work.kindFrom && work.kindTo !== work.kindFrom, key = b.room;
    if (sw) { key = own(b.byKind, work.kindTo) ? b.byKind[work.kindTo] : ""; if (!key) return { url: DUET_LIST, matched: false, why: "바꾼 담당의 듀엣 방 등록 없음" }; }
    return roomKey(cfg, key);
  }
  /* 논리키 → 방 — 부서 · 팀 방(조직도 duetRoom)도 같은 검사. 키 모양 · 등록 · 주소 형식이 다 맞을 때만 그 방, 아니면 목록 */
  function roomKey(cfg, key) {
    if (typeof key !== "string" || !key || key.length > 60) return { url: DUET_LIST, matched: false, why: "방 키 없음" };
    var u = cfg && cfg.rooms && own(cfg.rooms, key) ? cfg.rooms[key] : "";
    if (typeof u !== "string" || !ROOM_RE.test(u)) return { url: DUET_LIST, matched: false, why: "방 주소 없음·형식 다름" };
    return { url: u, matched: true, why: "", key: key };
  }

  /* 메모리만 — 일 번호별 적은 말 · 고른 칸 · 열림 */
  var mem = {};
  function st(wk) { var k = "w:" + wk; return mem[k] || (mem[k] = { text: "", kind: "prog", skill: "", scope: "", open: false, ctx: false, rec: false }); }

  function html(work, opts) {
    opts = opts || {};
    var wk = wkOf(work), s = st(wk), skills = Array.isArray(opts.skills) ? opts.skills : [];
    var kinds = Object.keys(KINDS).map(function (k) {
      return '<label class="relay-k"><input type="radio" name="relay-kind-' + esc(wk) + '" value="' + k + '" data-relay-f="kind"' + (s.kind === k ? " checked" : "") + "> " + KINDS[k] + "</label>";
    }).join("");
    var sk = '<option value="">현재 담당의 스킬 사용</option>' + skills.map(function (n) {
      n = String(n); return '<option value="' + esc(n) + '"' + (s.skill === n ? " selected" : "") + ">" + esc(n) + "</option>";
    }).join("");
    return '<details class="fold relay" data-relay="' + esc(wk) + '"' + (s.open ? " open" : "") + ">" +
      '<summary class="fhead">🎙 음성·협업으로 이어가기</summary><div class="fbody"><div class="fin">' +
      '<p class="small muted">키보드 마이크로 말하거나 입력하세요. 팀용은 아래 미리보기만, 듀엣·닷은 업무명과 검수 기준까지 복사해요. 직접 붙여 넣고 보내세요.</p>' +
      '<textarea class="grow relay-t" data-ime="1" data-relay-f="text" rows="3" maxlength="' + MAX + '" aria-label="인계 문장" placeholder="이어갈 말을 적거나 받아쓰기로 말하세요">' + esc(s.text) + "</textarea>" +
      '<div class="relay-row" role="radiogroup" aria-label="팀에 알릴 종류">' + kinds + "</div>" +
      '<div class="relay-row"><select data-relay-f="skill" aria-label="자동화 스킬">' + sk + '</select>' +
      '<input type="text" data-ime="1" data-relay-f="scope" maxlength="200" aria-label="범위" placeholder="범위(선택)" value="' + esc(s.scope) + '"></div>' +
      '<div class="relay-row"><label class="relay-k"><input type="checkbox" data-relay-f="ctx"' + (s.ctx ? " checked" : "") + '> 프로젝트·담당 포함</label>' +
      (work.rec && REC[work.rec.cls] ? '<label class="relay-k"><input type="checkbox" data-relay-f="rec"' + (s.rec ? " checked" : "") + '> 추천 분류 포함</label>' : "") + "</div>" +
      '<div class="small muted">팀용 미리보기</div><pre class="relay-pv" data-relay-pv aria-live="polite">' + esc(teamText(s.kind, work, s.text, tOpt(s, work)) || "(적은 말이 없어요)") + "</pre>" +
      '<div class="relay-row"><button type="button" class="btn" data-relay-act="team">📋 팀용 복사</button>' +
      '<button type="button" class="btn" data-relay-act="duet">내 말 포함 듀엣 인계 글 복사</button><button type="button" class="btn" data-relay-act="dot">닷으로 이어가기</button></div>' +
      '<div class="small relay-msg" data-relay-msg role="status"></div>' + syncHtml(opts.sync) +
      "</div></div></details>";
  }

  function tOpt(s, work) { return { ctx: !!s.ctx, rec: s.rec && work && work.rec ? work.rec.cls : "" }; }
  /* 단추 동작 — io = { copy(text) → Promise, open(url) } (시험에서는 가짜) */
  function team(work, io) {
    var s = st(wkOf(work)), t = clean(s.text);
    if (!t) return Promise.resolve({ ok: false, msg: "먼저 이어갈 말을 적어 주세요." });
    var out = teamText(s.kind, work, t, tOpt(s, work)), r = check(out);
    if (r.length) return Promise.resolve({ ok: false, msg: "팀용 복사를 막았어요 — " + whyText(r) + "이(가) 들어 있어요. 빼고 다시 눌러 주세요." });
    return io.copy(out).then(function () { return { ok: true, msg: "복사했어요. Slack에 직접 붙여 넣어 주세요." }; },
      function () { return { ok: false, msg: "복사가 안 됐어요. 미리보기를 길게 눌러 직접 복사해 주세요." }; });
  }
  function duet(work, cfg, io, dot) {
    var s = st(wkOf(work)), t = clean(s.text);
    if (!t) return Promise.resolve({ ok: false, msg: "먼저 이어갈 말을 적어 주세요." });
    if (check(duetText(work, s, t)).indexOf("secret") >= 0) return Promise.resolve({ ok: false, msg: "비밀번호 · 키로 보이는 글이 있어 복사하지 않았어요." });
    var rm = dot ? {url:"https://chatgpt.com/", matched:true} : room(cfg, work);
    /* 한 줄 기록 절차는 듀엣 · 정확히 맞은 방일 때만(닷 · 목록에는 없음) */
    return io.copy(duetText(work, { skill: s.skill, scope: s.scope, room: !dot && rm.matched && cfg && cfg.syncVersion === SYNC_VER ? rm.key : "" }, t)).then(function () {
      if (dot) io.open(rm.url);
      return { ok: true, url: rm.url, msg: dot ? "닷에 붙여 넣어 주세요. 자동으로 보내지 않아요." : rm.matched ? "복사했어요. 듀엣 방에 붙여 넣고 직접 보내 주세요." : "복사했어요. 이 일의 듀엣 방이 확인되지 않아(" + rm.why + ") 듀엣 목록에서 방을 골라 붙여 넣어 주세요." };
    }, function () { return { ok: false, msg: "복사가 안 됐어요. 방은 열지 않았어요." }; });
  }

  function copyText(text) {
    if (root.navigator && navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, no) {
      try { var a = document.createElement("textarea"); a.value = text; a.setAttribute("readonly", ""); a.style.position = "fixed"; a.style.opacity = "0";
        document.body.appendChild(a); a.select(); var d = document.execCommand("copy"); a.remove(); d ? ok() : no(new Error("copy")); } catch (e) { no(e); }
    });
  }
  var IO = { copy: copyText, open: function (u) { root.open(u, "_blank", "noopener,noreferrer"); } };

  /* 한글 조합 중인지 — 부모가 다시 그리기 전에 물어본다 */
  var composing = false;
  function busy() { return composing; }

  /* 부모 상자에 한 번만 붙인다. getCtx() → { work: { wk, project, title }, cfg } */
  function bind(box, getCtx, io) {
    io = io || IO;
    function ctxOf(el) { var d = el.closest("[data-relay]"); if (!d) return null; var c = getCtx() || {}; return wkOf(c.work) === d.getAttribute("data-relay") ? { d: d, c: c } : null; }
    function upd(el) {
      var x = ctxOf(el); if (!x) return;
      var s = st(wkOf(x.c.work)), f = el.getAttribute("data-relay-f");
      if (f === "kind") { if (el.checked) s.kind = el.value; } else if (f === "ctx" || f === "rec") s[f] = !!el.checked; else if (f) s[f] = String(el.value || "").slice(0, f === "scope" ? 200 : MAX);
      var pv = x.d.querySelector("[data-relay-pv]"); if (pv) pv.textContent = teamText(s.kind, x.c.work, s.text, tOpt(s, x.c.work)) || "(적은 말이 없어요)";
    }
    box.addEventListener("compositionstart", function () { composing = true; });
    box.addEventListener("compositionend", function (e) { composing = false; upd(e.target); });
    box.addEventListener("input", function (e) { if (e.target.closest && e.target.closest("[data-relay]")) upd(e.target); });
    box.addEventListener("change", function (e) { if (e.target.closest && e.target.closest("[data-relay]")) upd(e.target); });
    box.addEventListener("toggle", function (e) { var d = e.target; if (d && d.matches && d.matches("details[data-relay]")) st(d.getAttribute("data-relay")).open = d.open; }, true);
    box.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-relay-act]"); if (!b) return;
      var x = ctxOf(b); if (!x) return;
      var a = b.getAttribute("data-relay-act"), m = x.d.querySelector("[data-relay-msg]");
      if (a === "team") {
        var s = st(x.c.work.wk), pv = x.d.querySelector("[data-relay-pv]");
        var next = teamText(s.kind, x.c.work, s.text, tOpt(s, x.c.work)) || "(적은 말이 없어요)";
        if (!pv || pv.textContent !== next) {
          if (pv) pv.textContent = next;
          if (m) m.textContent = "내용이 바뀌었어요. 미리보기를 확인하고 다시 눌러 주세요.";
          return;
        }
      }
      b.disabled = true;
      (a === "team" ? team(x.c.work, io) : duet(x.c.work, x.c.cfg, io, a === "dot")).then(function (r) { b.disabled = false; if (m) {
        m.textContent = r.msg;
        if (r.url) {
          var link = document.createElement("a"); link.href = r.url; link.target = "_blank"; link.rel = "noopener noreferrer"; link.className = "btn quiet";
          link.textContent = a === "dot" ? "닷 직접 열기" : r.url === DUET_LIST ? "듀엣 목록 열기 ↗" : "듀엣 방 열기 ↗";
          var other = document.querySelector("#th-way .th-wgo a");
          if (other && other.href === link.href && other.getClientRects().length) {
            m.appendChild(document.createTextNode(" 위의 「" + link.textContent + "」를 눌러 주세요."));
          } else m.appendChild(link);
        }
      } });
    });
  }

  var api = { REC: REC, check: check, syncOf: syncOf, syncLines: syncLines, SYNC_MAX: SYNC_MAX, SYNC_VER: SYNC_VER, teamText: teamText, duetText: duetText, room: room, roomKey: roomKey, html: html, team: team, duet: duet, bind: bind, busy: busy,
    _reset: function () { mem = {}; composing = false; }, _st: st, DUET_LIST: DUET_LIST, ROOM_RE: ROOM_RE };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.RELAY = api;
})(typeof window !== "undefined" ? window : globalThis);
