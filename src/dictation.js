/* 🎙 녹음 받아쓰기 — 모든 앱 공통 (window.BRAINY_DICT, 2026-12-25 동욱 「맥·아이폰에서 앱 마이크 눌러 GPT 한국어 전사 → Claude 교정 → 입력칸」)
   순서: 마이크 단추 → 녹음(최대 3분 · 10MiB) → 「OpenAI로 받아쓰기」 비용 확인 → 승인한 이 한 건만 서버 함수 brainy-dictation(action=transcribe)
         → 받아쓴 원문을 입력칸 끝에 넣음 → 「Claude로 다듬기」 비용 확인 → 승인하면 글만(action=correct) → 맞춤법·띄어쓰기·부호만 바뀌었으면 원문 자리를 바꿈.
   지키는 것 (맥 받아쓰기 main.swift 와 같은 기준):
   · 승인 없이 아무것도 보내지 않는다. 승인 한 번 = 요청 한 번(request_id 새로) · 자동 다시 보내기 없음 · 두 번 눌러도 한 번만.
   · 입력칸에 넣기만 하고 보내기(제출)는 하지 않는다.
   · 취소 · 화면 바뀜 · 시간 넘김 뒤에 늦게 온 답은 버린다(epoch). 다른 화면 칸에는 쓰지 않는다(열쇠 = 주소 # + 칸의 data-draft).
   · 다듬는 사이 동욱이 그 글을 고쳤으면 덮어쓰지 않는다. 실패하면 원문 그대로 · 다듬은 뒤에도 「원문으로 되돌리기」.
   · 키 · 인증은 만지지 않는다 — 로그인한 받침(shim.js)의 BRAINY.dictation 만 부른다(함수 이름은 받침에 고정).
   기기 받아쓰기(브라우저 음성 인식 · 키보드 🎤)는 그대로 두고 이 단추를 옆에 더한다.
   앱은 단추만 그린다: <button type="button" data-gdict="입력칸 id">🎙 녹음 받아쓰기</button> (data-gdict-keep 이 있으면 주소가 바뀌어도 이어 감 — 옆 대화창처럼 늘 있는 칸).
   Node 에서는 순수 부분 + 흐름(createSession)만 내보낸다 — tests/dict/run.cjs */
(function (root) {
  "use strict";
  var CFG = {
    maxSec: 180, maxBytes: 10 * 1024 * 1024, minSec: 0.6, minBytes: 800,
    usdPerMin: 0.0045,                                     // OpenAI 받아쓰기 분당
    claudeMaxChars: 3000, claudeInPerM: 2, claudeOutPerM: 10, sysTok: 430, thinkTok: 400, maxEditRatio: 0.15,
    tTranscribe: 150000, tCorrect: 90000
  };
  var MIMES = [["audio/webm;codecs=opus", "webm"], ["audio/webm", "webm"], ["audio/mp4", "mp4"], ["audio/mp4;codecs=mp4a.40.2", "mp4"], ["audio/ogg;codecs=opus", "ogg"]];

  /* ── 순수 계산 ── */
  function usd(x) { return "$" + (Math.ceil(Math.max(x || 0, 0) * 10000 - 1e-9) / 10000).toFixed(4); }   // 적게 보이지 않게 넷째 자리 올림
  function clock(s) { var t = Math.round(Math.max(s || 0, 0)); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2); }
  function costOpenAI(sec) { return Math.max(sec || 0, 0) / 60 * CFG.usdPerMin; }
  function bytes(s) { s = String(s || ""); try { return new TextEncoder().encode(s).length; } catch (e) { return unescape(encodeURIComponent(s)).length; } }
  function tokEst(s) { return Math.floor((bytes(s) + 1) / 2); }   // 한글 1자 ≈ 1.5토큰 — 넉넉히
  function claudeEst(text) {
    var t = tokEst(text), inUSD = (CFG.sysTok + t + 32) * CFG.claudeInPerM / 1e6;
    return { exp: inUSD + (t + CFG.thinkTok) * CFG.claudeOutPerM / 1e6, max: inUSD + Math.min(16000, t * 2 + 2048) * CFG.claudeOutPerM / 1e6 };
  }
  function claudeIneligible(text) {
    var t = String(text || "").trim();
    if (!t) return "다듬을 글이 없어요";
    if (!/[\p{L}]/u.test(t)) return "다듬을 글자가 없어요";
    if (Array.from(t).length > CFG.claudeMaxChars) return "글이 길어요(" + Array.from(t).length + "자 > " + CFG.claudeMaxChars + "자) — Claude로 보내지 않았어요";
    if (/<\/?transcript/i.test(t)) return "글 안에 다듬기에 못 쓰는 표시(<transcript>)가 있어 보내지 않았어요";
    return null;
  }
  function pickMime(isSup) {
    for (var i = 0; i < MIMES.length; i++) { try { if (isSup && isSup(MIMES[i][0])) return { mime: MIMES[i][0], ext: MIMES[i][1] }; } catch (e) {} }
    return { mime: "", ext: "" };   // 고를 수 없으면 기기 기본값 — 녹음 뒤 실제 형식에서 확장자
  }
  function extOf(type, fb) { var t = String(type || "").toLowerCase(); return /webm/.test(t) ? "webm" : /mp4|m4a|aac/.test(t) ? "mp4" : /ogg/.test(t) ? "ogg" : /wav/.test(t) ? "wav" : /mpeg|mp3/.test(t) ? "mp3" : fb || "webm"; }
  function baseType(type, ext) { var t = String(type || "").split(";")[0].trim(); return t || (ext === "mp4" ? "audio/mp4" : ext === "ogg" ? "audio/ogg" : "audio/webm"); }
  function core(s) { return Array.from(String(s || "")).filter(function (c) { return /[\p{L}\p{N}]/u.test(c); }); }
  function digits(s) { return String(s || "").replace(/[^0-9]/g, ""); }
  function editDistance(a, b) {
    if (!a.length) return b.length; if (!b.length) return a.length;
    var prev = [], cur = [], i, j; for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) { cur = [i]; for (j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] : 1 + Math.min(prev[j - 1], prev[j], cur[j - 1]); prev = cur; }
    return prev[b.length];
  }
  /* 다듬은 글이 맞춤법 · 띄어쓰기 · 부호만 바꿨는지 — 아니면 원문 유지 (main.swift validatePolish 와 같은 기준) */
  function validatePolish(input, output) {
    var o = String(output == null ? "" : output).trim(), inT = String(input || "").trim();
    if (/^```/.test(o)) { o = o.split("\n").slice(1).join("\n").replace(/```\s*$/, "").trim(); }
    var m = /^<transcript>([\s\S]*)<\/transcript>$/i.exec(o); if (m) o = m[1].trim();
    [["\"", "\""], ["“", "”"], ["「", "」"]].forEach(function (q) { if (o.length >= 2 && o.indexOf(q[0]) === 0 && o.slice(-q[1].length) === q[1] && inT.indexOf(q[0]) !== 0) o = o.slice(q[0].length, -q[1].length).trim(); });
    if (!o) return { ok: false, msg: "다듬은 글이 비어 있었어요" };
    if (/<transcript|<\//i.test(o)) return { ok: false, msg: "다듬은 글의 형식이 이상했어요" };
    if (digits(o) !== digits(inT)) return { ok: false, msg: "다듬은 글에서 숫자가 바뀌었어요" };
    var ci = core(inT), co = core(o), allowed = Math.max(2, Math.ceil(ci.length * CFG.maxEditRatio));
    if (editDistance(ci, co) > allowed) return { ok: false, msg: "맞춤법 말고 내용까지 바뀐 것 같았어요" };
    return { ok: true, text: o };
  }
  /* 입력칸 끝에 붙이기 — 앞 글이 있으면 빈칸 하나 */
  function insertText(value, add) { var v = String(value || ""), sep = v && !/\s$/.test(v) ? " " : ""; return { value: v + sep + add, pos: v.length + sep.length }; }
  /* pos 자리의 from 을 to 로 — 그 자리에 없으면 글 전체에 딱 한 번 있을 때만, 아니면 null(덮어쓰지 않음) */
  function replaceAt(value, pos, from, to) {
    var v = String(value || "");
    if (v.substr(pos, from.length) === from) return { value: v.slice(0, pos) + to + v.slice(pos + from.length), pos: pos };
    var i = v.indexOf(from);
    if (i < 0 || v.indexOf(from, i + 1) >= 0) return null;
    return { value: v.slice(0, i) + to + v.slice(i + from.length), pos: i };
  }
  var ERR = {
    login: "로그인 뒤에 쓸 수 있어요", network: "인터넷 연결이 끊겼거나 서버에 닿지 못했어요", relay: "서버 함수에 닿지 못했어요",
    timeout: "답이 너무 늦어 기다리기를 멈췄어요", bad_response: "서버 답의 모양이 달라요", empty: "말소리를 글로 못 옮겼어요(빈 결과) — 다시 녹음해 주세요",
    unauthorized: "로그인이 풀렸어요 — 새로고침 뒤 다시 해 주세요", forbidden: "이 계정으로는 쓸 수 없어요", too_large: "녹음 파일이 너무 커요(10MiB 넘음)",
    too_long: "녹음이나 글이 너무 길어요", unsupported_media: "이 녹음 형식을 서버가 받지 않았어요", consent_required: "승인 표시가 없어 서버가 받지 않았어요",
    rate_limited: "요청이 많아 잠시 막혔어요 — 조금 뒤 다시 해 주세요", quota: "사용 한도나 잔액이 부족할 수 있어요", upstream: "AI 서버가 답하지 않았어요",
    duplicate: "같은 요청이 이미 처리됐어요", disabled: "받아쓰기가 아직 꺼져 있어요(서버 준비 전)", http_404: "받아쓰기 서버 함수가 아직 없어요(배포 전)",
    /* 서버 함수 brainy-dictation 이 돌려주는 코드 (handler.ts 의 Fail) — 화면에는 이 한국어만, 코드는 괄호 안 짧게 */
    login_required: "로그인이 풀렸어요 — 새로고침 뒤 다시 로그인해 주세요", not_owner: "이 계정은 주인으로 등록되지 않아 쓸 수 없어요",
    auth_unavailable: "로그인 확인 서버가 잠시 답하지 않았어요 — 조금 뒤 다시 해 주세요", server_misconfigured: "서버 설정이 덜 됐어요 — 관리자 확인이 필요해요",
    origin_not_allowed: "이 주소에서는 받아쓰기를 쓸 수 없어요(정해진 앱 주소만)", method_not_allowed: "잘못된 방식으로 불러 서버가 받지 않았어요 — 앱을 새로고침해 주세요",
    file_too_large: "녹음 파일이 너무 커요(10MiB 넘음) — 짧게 나눠 다시 녹음해 주세요", empty_file: "녹음이 비어 있어요 — 다시 녹음해 주세요",
    bad_form: "요청 모양이 맞지 않아 서버가 받지 않았어요 — 앱을 새로고침해 주세요", bad_json: "요청 모양이 맞지 않아 서버가 받지 않았어요 — 앱을 새로고침해 주세요",
    bad_action: "요청 모양이 맞지 않아 서버가 받지 않았어요 — 앱을 새로고침해 주세요", bad_request_id: "요청 번호가 맞지 않아 서버가 받지 않았어요 — 앱을 새로고침해 주세요",
    file_required: "녹음 파일이 빠져 서버가 받지 않았어요 — 다시 녹음해 주세요", unsupported_content_type: "요청 형식을 서버가 받지 않았어요 — 앱을 새로고침해 주세요",
    unsupported_audio: "이 녹음 형식을 서버가 받지 않았어요 — 다른 브라우저나 키보드 🎤로 말해 주세요",
    not_configured: "서버에 AI 키가 아직 없어요 — 키를 등록한 뒤 새로고침하면 켜져요", limiter_unavailable: "사용 한도 확인이 안 돼 보내지 않았어요 — 조금 뒤 다시 해 주세요",
    duplicate_request: "같은 요청 번호가 이미 처리됐어요 — 다시 하려면 비용 확인부터 새로 해요",
    upstream_timeout: "AI 서버 답이 너무 늦어 멈췄어요", upstream_unreachable: "AI 서버에 닿지 못했어요 — 조금 뒤 다시 해 주세요",
    upstream_auth: "AI 서버가 서버 키를 받지 않았어요 — 키를 확인해야 해요", upstream_billing: "AI 계정의 잔액 · 결제에 문제가 있어요 — 충전 · 결제는 여기서 하지 않아요",
    upstream_limited: "AI 서버가 요청이 많다고 잠시 막았어요 — 조금 뒤 다시 해 주세요", upstream_rejected: "AI 서버가 이 요청을 받지 않았어요",
    upstream_unavailable: "AI 서버가 잠시 멈춰 있어요 — 조금 뒤 다시 해 주세요", upstream_error: "AI 서버 답이 이상했어요", upstream_bad_response: "AI 서버 답의 모양이 달라요",
    empty_transcript: "말소리를 글로 못 옮겼어요(빈 결과) — 다시 녹음해 주세요", empty_text: "다듬을 글이 없어요", no_letters: "다듬을 글자가 없어요",
    text_too_long: "글이 3000자를 넘어 다듬지 않았어요", reserved_tag: "글 안에 다듬기에 못 쓰는 표시(<transcript>)가 있어요",
    correction_refused: "Claude가 다듬기를 거절했어요", correction_truncated: "다듬은 글이 중간에 잘려 쓰지 않았어요",
    correction_rejected: "맞춤법 말고 내용까지 바뀐 답이라 쓰지 않았어요", internal: "서버 안에서 오류가 났어요",
    http_401: "로그인이 풀렸어요 — 새로고침 뒤 다시 해 주세요", http_403: "이 계정 · 주소로는 쓸 수 없어요", http_413: "녹음이나 글이 너무 커요", http_429: "요청이 많아 잠시 막혔어요 — 조금 뒤 다시 해 주세요"
  };
  function safeCode(c) { c = String(c == null ? "" : c); return /^[a-z0-9_.-]{1,40}$/i.test(c) ? c : "unknown"; }
  function errMsg(code) { var c = safeCode(code); return (Object.prototype.hasOwnProperty.call(ERR, c) && ERR[c]) || (/^http_5/.test(c) ? "서버 오류가 났어요 (" + c.slice(5) + ")" : "실패했어요 (" + c + ")"); }
  /* 서버 준비 상태(받침 BRAINY.dictationStatus — 로그인 주인만 1회 action=status, 과금 없음) → 단추를 켤지 · 누르면 무엇을 안내할지.
     st: ready(OpenAI 키 있음) · off(키 없음) · checking · error · login · unsupported(녹음 못 하는 브라우저) */
  var AVAIL_MSG = {
    login: "로그인한 뒤에 쓸 수 있어요 — 그동안은 기기 받아쓰기(키보드 🎤)를 쓰세요",
    owner: "이 계정은 주인으로 등록되지 않아 GPT 받아쓰기를 쓸 수 없어요 — 녹음 · 전송은 하지 않았어요",
    checking: "GPT 받아쓰기 준비 상태를 확인하는 중이에요 — 잠시 뒤 다시 눌러 주세요. 그동안은 기기 받아쓰기(🎤)를 쓰세요",
    off: "서버에 OpenAI 키가 아직 등록되지 않아 GPT 받아쓰기는 꺼져 있어요 — 녹음 · 전송은 하지 않았어요. 지금은 기기 받아쓰기(🎤)를 쓰고, 키를 등록한 뒤 새로고침하면 켜져요",
    error: "GPT 받아쓰기 준비 상태를 확인하지 못했어요 — 녹음 · 전송은 하지 않았어요. 새로고침해 주세요. 그동안은 기기 받아쓰기(🎤)를 쓰세요",
    unsupported: "이 브라우저는 녹음을 못 해요 — 키보드 🎤(기기 받아쓰기)로 말해 주세요"
  };
  function availOf(st, rec) {   // 순수: 받침 상태 + 녹음 가능 여부 → {st, openai, claude, msg}
    if (!rec) return { st: "unsupported", openai: false, claude: false, msg: AVAIL_MSG.unsupported };
    var s = st && typeof st === "object" ? st : null, k;
    if (!s) k = "checking"; else if (s.st === "ready" || (s.st !== "unsupported" && Object.prototype.hasOwnProperty.call(AVAIL_MSG, s.st))) k = s.st; else k = "error";
    if (k === "ready" && s.openai !== true) k = "off";
    return { st: k, openai: k === "ready", claude: k === "ready" && s.claude === true, user: s && s.user ? String(s.user) : "", msg: k === "ready" ? "" : AVAIL_MSG[k] };
  }
  /* 받침 BRAINY.dictation 이 돌려준 {data, error} → 성공이면 data, 실패면 code 있는 Error (supabase-js: HTTP 오류는 error.context = Response) */
  function readResult(r) {
    function fail(code, status) { var e = new Error(errMsg(code)); e.code = safeCode(code); e.status = status || 0; throw e; }
    if (!r) fail("bad_response");
    if (!r.error) return r.data;
    var er = r.error, ctx = er.context, st = ctx && typeof ctx.status === "number" ? ctx.status : 0;
    if (ctx && typeof ctx.json === "function") return Promise.resolve().then(function () { return ctx.json(); }).then(function (j) { fail(j && j.error ? j.error : "http_" + st, st); }, function () { fail("http_" + st, st); });
    fail(er.name === "FunctionsFetchError" ? "network" : er.name === "FunctionsRelayError" ? "relay" : er.code || "unknown", st);
  }
  function uuid() {
    var c = root.crypto;
    if (c && typeof c.randomUUID === "function") return c.randomUUID();
    var b = new Uint8Array(16); c.getRandomValues(b); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }

  /* ── 흐름 한 건 ──
     o.deps: { media(getUserMedia 가진 것) · MR(MediaRecorder) · invoke(body, {signal}) → Promise<{data,error}> · now() · uuid() · setTimeout · clearTimeout · setInterval · clearInterval · FormData · Blob · AbortController }
     o.target: { get() → 입력칸 · key() → 지금 화면 열쇠(계정 · 화면 · 칸 · 대화) · who() → 지금 계정 · set(el, value) }   o.onState(S)
     o.claude() → false 면 Claude 다듬기를 묻지 않음(서버 키 없음)
     상태 st: asking 마이크 허락 · rec 녹음 · stopping · confirm1 OpenAI 승인 기다림 · sending1 · fail1 · confirm2 Claude 승인 기다림 · sending2
             · fixed 다듬은 글 넣음 · restored 원문으로 되돌림 · conflict 칸이 바뀌어 안 바꿈 · orphan 화면이 바뀌어 원문을 못 넣음 · done · error · ended · closed */
  function createSession(o) {
    var d = o.deps, T = o.target, S = { st: "idle", sec: 0, msg: "", raw: "", fixed: "", again: false, sent: 0 };
    var epoch = 0, stream = null, rec = null, chunks = [], size = 0, t0 = 0, tick = 0, blob = null, ext = "", key0 = "", who0 = "", ctl = null, timer = 0, ins = null;
    function set(p) { for (var k in p) S[k] = p[k]; if (o.onState) o.onState(S); }
    function live(e) { return e === epoch && S.st !== "closed" && S.st !== "ended"; }
    function tracksOff() { if (stream) { try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} stream = null; } }
    function recOff() {
      if (tick) { d.clearInterval(tick); tick = 0; }
      if (rec) { rec.ondataavailable = null; rec.onstop = null; rec.onerror = null; try { if (rec.state !== "inactive") rec.stop(); } catch (e) {} rec = null; }
      tracksOff();
    }
    function reqOff() { if (timer) { d.clearTimeout(timer); timer = 0; } if (ctl) { try { ctl.abort(); } catch (e) {} ctl = null; } }
    function stillHere() { var el = T.get(); return el && (!T.key || T.key() === key0) ? el : null; }
    function sameUser() { return !T.who || T.who() === who0; }   // 계정이 바뀌었으면 받아쓴 글은 어디에도(창에도) 두지 않는다
    function lost() { epoch++; reqOff(); blob = null; ins = null; set({ st: "ended", raw: "", fixed: "", msg: "계정이 바뀌어 받아쓴 글을 버렸어요 — 어느 칸에도 넣지 않았어요" }); }
    function put(el, v) { if (T.set) T.set(el, v); else { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); } }

    function start() {
      if (S.st !== "idle") return;
      var md = d.media;
      if (!md || typeof md.getUserMedia !== "function" || !d.MR) { set({ st: "error", msg: "이 브라우저는 녹음을 못 해요 — 키보드 🎤(기기 받아쓰기)로 말해 주세요" }); return; }
      if (!T.get()) { set({ st: "error", msg: "받아 적을 칸을 못 찾았어요 — 화면을 다시 열어 주세요" }); return; }
      key0 = T.key ? T.key() : ""; who0 = T.who ? T.who() : "";
      var e = epoch; set({ st: "asking" });
      Promise.resolve().then(function () { return md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }).then(function (s) {
        if (!live(e) || S.st !== "asking") { try { s.getTracks().forEach(function (t) { t.stop(); }); } catch (x) {} return; }
        stream = s;
        var pk = pickMime(d.MR.isTypeSupported ? function (m) { return d.MR.isTypeSupported(m); } : null);
        try { rec = pk.mime ? new d.MR(s, { mimeType: pk.mime }) : new d.MR(s); } catch (x) { try { rec = new d.MR(s); } catch (y) { recOff(); set({ st: "error", msg: "녹음기를 열지 못했어요 — 키보드 🎤로 말해 주세요" }); return; } }
        ext = pk.ext; chunks = []; size = 0;
        rec.ondataavailable = function (ev) { if (!live(e) || !ev.data || !ev.data.size) return; chunks.push(ev.data); size += ev.data.size; if (size > CFG.maxBytes * 0.97 && S.st === "rec") stop(); };
        rec.onstop = function () { finish(e); };
        rec.onerror = function () { if (!live(e)) return; recOff(); set({ st: "error", msg: "녹음이 멈췄어요 — 다시 눌러 주세요" }); };
        try { rec.start(1000); } catch (x) { recOff(); set({ st: "error", msg: "녹음을 시작하지 못했어요 — 다시 눌러 주세요" }); return; }
        t0 = d.now();
        tick = d.setInterval(function () { if (!live(e) || S.st !== "rec") return; var sec = (d.now() - t0) / 1000; set({ sec: Math.min(sec, CFG.maxSec) }); if (sec >= CFG.maxSec) stop(); }, 250);
        set({ st: "rec", sec: 0, recAt: t0 });
      }, function (er) {
        if (!live(e)) return;
        var n = er && er.name;
        set({ st: "error", msg: n === "NotAllowedError" || n === "SecurityError" ? "마이크 권한이 막혀 있어요 — 허락한 뒤 다시 눌러 주세요(아이폰: 설정 › Safari › 마이크 · 맥: 시스템 설정 › 개인정보 보호 및 보안 › 마이크)" : n === "NotFoundError" ? "마이크를 못 찾았어요 — 연결을 봐 주세요" : "마이크를 열지 못했어요 — 다시 눌러 주세요" });
      });
    }
    function stop() {
      if (S.st !== "rec" || !rec) return;
      S.sec = Math.min((d.now() - t0) / 1000, CFG.maxSec);
      set({ st: "stopping" });
      try { if (rec.state !== "inactive") rec.stop(); else finish(epoch); } catch (x) { finish(epoch); }
    }
    function finish(e) {
      if (!live(e) || (S.st !== "stopping" && S.st !== "rec")) return;
      var sec = S.st === "rec" ? Math.min((d.now() - t0) / 1000, CFG.maxSec) : S.sec, type = rec && rec.mimeType;
      if (tick) { d.clearInterval(tick); tick = 0; }
      if (rec) { rec.ondataavailable = null; rec.onstop = null; rec.onerror = null; rec = null; }
      tracksOff();
      ext = extOf(type, ext);
      blob = new d.Blob(chunks, { type: baseType(type, ext) }); chunks = [];
      if (blob.size > CFG.maxBytes) { blob = null; set({ st: "error", msg: "녹음 파일이 10MiB를 넘어 보내지 않았어요 — 짧게 나눠 다시 녹음해 주세요" }); return; }
      if (sec < CFG.minSec || blob.size < CFG.minBytes) { blob = null; set({ st: "error", msg: "녹음이 너무 짧아요 — 다시 눌러 말해 주세요" }); return; }
      set({ st: "confirm1", sec: sec, cost: costOpenAI(sec), again: false });
    }
    /* 승인 한 번 = 요청 한 번. 상태가 confirm1 일 때만 — 두 번 눌러도 두 번째는 그냥 지나감 */
    function approve1() {
      if (S.st !== "confirm1" || !blob) return;
      var e = epoch, rid = d.uuid(), fd = new d.FormData();
      fd.append("action", "transcribe"); fd.append("file", blob, "dictation." + ext); fd.append("consent", "openai-once"); fd.append("request_id", rid);
      set({ st: "sending1", sent: S.sent + 1, rid1: rid });
      ctl = d.AbortController ? new d.AbortController() : null;
      timer = d.setTimeout(function () { if (!live(e) || S.st !== "sending1") return; epoch++; reqOff(); set({ st: "fail1", msg: errMsg("timeout") }); }, CFG.tTranscribe);
      Promise.resolve().then(function () { return d.invoke(fd, { signal: ctl && ctl.signal }); }).then(readResult).then(function (data) {
        if (!live(e) || S.st !== "sending1") return;
        reqOff();
        var t = data && typeof data.text === "string" ? data.text.trim() : null;
        if (t === null) { set({ st: "fail1", msg: errMsg("bad_response") }); return; }
        if (!t) { blob = null; set({ st: "error", msg: errMsg("empty") }); return; }
        blob = null; putRaw(t);
      }, function (er) {
        if (!live(e) || S.st !== "sending1") return;
        reqOff(); set({ st: "fail1", msg: (er && er.code ? errMsg(er.code) : errMsg("network")) });
      });
    }
    /* 실패 뒤 다시 보내기 — 자동이 아니라 비용 확인부터 다시(새 승인 · 새 request_id) */
    function retry1() { if (S.st !== "fail1" || !blob) return; set({ st: "confirm1", again: true }); }
    function putRaw(t) {
      if (!sameUser()) { lost(); return; }
      var el = stillHere();
      if (!el) { set({ st: "orphan", raw: t }); return; }
      var r = insertText(el.value, t); put(el, r.value); ins = { pos: r.pos, raw: t };
      var why = claudeIneligible(t);
      if (!why && o.claude && !o.claude()) why = "Claude 다듬기는 서버 키가 없어 묻지 않았어요(원문 그대로)";
      if (why) { set({ st: "done", raw: t, msg: "받아쓴 원문을 입력칸에 넣었어요 · " + why }); return; }
      set({ st: "confirm2", raw: t, est: claudeEst(t) });
    }
    function approve2() {
      if (S.st !== "confirm2" || !ins) return;
      var e = epoch, rid = d.uuid(), raw = ins.raw;
      set({ st: "sending2", sent: S.sent + 1, rid2: rid });
      ctl = d.AbortController ? new d.AbortController() : null;
      timer = d.setTimeout(function () { if (!live(e) || S.st !== "sending2") return; epoch++; reqOff(); set({ st: "done", msg: errMsg("timeout") + " — 원문은 입력칸에 그대로예요" }); }, CFG.tCorrect);
      Promise.resolve().then(function () { return d.invoke({ action: "correct", text: raw, consent: "claude-once", request_id: rid }, { signal: ctl && ctl.signal }); }).then(readResult).then(function (data) {
        if (!live(e) || S.st !== "sending2") return;
        reqOff();
        if (!data || typeof data.text !== "string") { set({ st: "done", msg: errMsg("bad_response") + " — 원문은 입력칸에 그대로예요" }); return; }
        var v = validatePolish(raw, data.text);
        if (!v.ok) { set({ st: "done", msg: v.msg + " — 원문 그대로 뒀어요" }); return; }
        if (v.text === raw) { set({ st: "done", msg: "고칠 곳이 없었어요 — 원문 그대로예요" }); return; }
        if (!sameUser()) { lost(); return; }
        var el = stillHere(), r = el && replaceAt(el.value, ins.pos, raw, v.text);
        if (!r) { set({ st: "conflict", fixed: v.text }); return; }
        put(el, r.value); ins.pos = r.pos; set({ st: "fixed", fixed: v.text });
      }, function (er) {
        if (!live(e) || S.st !== "sending2") return;
        reqOff(); set({ st: "done", msg: (er && er.code ? errMsg(er.code) : errMsg("network")) + " — 원문은 입력칸에 그대로예요" });
      });
    }
    function keepRaw() { if (S.st === "confirm2") set({ st: "done", msg: "원문 그대로 뒀어요 — 입력칸에서 고치고 직접 보내세요" }); }
    function swap(from, to, okSt, failMsg) {
      if (!sameUser()) { lost(); return; }
      var el = stillHere(), r = el && replaceAt(el.value, ins.pos, from, to);
      if (!r) { set({ msg: failMsg }); return; }
      put(el, r.value); ins.pos = r.pos; set({ st: okSt, msg: "" });
    }
    function restore() { if (S.st === "fixed" && ins) swap(S.fixed, ins.raw, "restored", "입력칸 글이 바뀌어 되돌리지 못했어요 — 칸에서 직접 고쳐 주세요"); }
    function reapply() { if (S.st === "restored" && ins) swap(ins.raw, S.fixed, "fixed", "입력칸 글이 바뀌어 다시 넣지 못했어요"); }
    function cancel(msg) {
      var was = S.st; if (was === "closed" || was === "ended") return;
      epoch++; recOff(); reqOff(); blob = null;
      set({ st: "ended", msg: msg != null ? msg : was === "sending1" ? "받아쓰기를 취소했어요 — 이미 보낸 요청은 서버에서 처리됐을 수 있어요" : was === "sending2" ? "다듬기를 취소했어요 — 원문은 입력칸에 그대로예요" : was === "rec" || was === "asking" || was === "stopping" ? "녹음을 취소했어요 — 아무것도 보내지 않았어요" : was === "confirm1" || was === "fail1" ? "녹음을 버렸어요 — 보내지 않았어요" : "" });
    }
    function close() { if (S.st === "closed") return; epoch++; recOff(); reqOff(); blob = ins = null; chunks = []; set({ st: "closed", raw: "", fixed: "", msg: "" }); }
    function hidden() { if (S.st === "rec") stop(); else if (S.st === "asking") cancel("화면을 벗어나 녹음을 시작하지 않았어요"); }   // 화면을 내리면 녹음만 끝내고 승인을 기다린다(보내지 않음)
    return { S: S, start: start, stop: stop, approve1: approve1, retry1: retry1, approve2: approve2, keepRaw: keepRaw, restore: restore, reapply: reapply, cancel: cancel, close: close, hidden: hidden, busy: function () { return /^(asking|rec|stopping|confirm1|sending1|fail1|confirm2|sending2)$/.test(S.st); } };
  }

  var API = { CFG: CFG, usd: usd, clock: clock, costOpenAI: costOpenAI, claudeEst: claudeEst, claudeIneligible: claudeIneligible, pickMime: pickMime, extOf: extOf,
    validatePolish: validatePolish, insertText: insertText, replaceAt: replaceAt, errMsg: errMsg, readResult: readResult, uuid: uuid, availOf: availOf, createSession: createSession };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }
  if (root.BRAINY_DICT) return;
  root.BRAINY_DICT = API;

  /* ── 화면 (브라우저만) — 위쪽 가운데 작은 창 하나. 앱이 화면을 다시 그려도 이 창은 그대로 ──
     · 준비 상태: 받침이 로그인 주인만 한 번 action=status 로 확인(과금 없음) → ready 일 때만 단추가 켜진다. 아니면 눌러도 마이크를 열지 않고 지금 상태만 알린다.
     · 열쇠: 계정 | (늘 있는 칸이 아니면 주소) | 칸 id | 칸의 data-draft | 앱이 알려 준 대화(BRAINY_DICT.scope) — 늦은 답이 같은 id 의 다른 칸 · 다른 대화 · 다른 계정에 들어가지 않게.
     · 받아쓴 원문의 별도 사본은 창이 열린 동안에만 메모리에 둔다. */
  var doc = root.document, cur = null, curUser = "", tgtId = "", keep = false, panel = null, lastSt = "", pressedOn = "", SCOPE = {};
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function supported() { return !!(root.navigator && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && root.MediaRecorder); }
  function bstat() { var B = root.BRAINY; try { return B && typeof B.dictationStatus === "function" ? B.dictationStatus() : null; } catch (e) { return null; } }
  function avail() { var B = root.BRAINY; return availOf(B && typeof B.dictation === "function" ? bstat() : { st: "login" }, supported()); }
  function who() { var s = bstat(); return s && s.user ? String(s.user) : ""; }
  function fire(name, detail) { try { root.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) {} }
  function getEl(id) { var el = doc.getElementById(id); return el && el.isConnected !== false ? el : null; }
  function keyOf(id) {
    var el = getEl(id), sc = "";
    try { sc = SCOPE[id] ? String(SCOPE[id]()) : ""; } catch (e) { sc = "?"; }
    return who() + "|" + (keep ? "" : location.pathname + location.hash) + "|" + id + "|" + (el ? el.getAttribute("data-draft") || "" : "") + "|" + sc;
  }
  function putIn(el, v) { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }   // 넣기만 — 보내기(Enter · submit)는 하지 않는다
  function css() {
    if (!doc || !doc.head || doc.getElementById("bdict-css")) return;
    var st = doc.createElement("style"); st.id = "bdict-css";
    st.textContent = "#bdict{position:fixed;z-index:1100;top:calc(56px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);width:min(440px,calc(100vw - 16px));max-height:calc(100vh - 72px - env(safe-area-inset-top,0px));max-height:calc(100dvh - 72px - env(safe-area-inset-top,0px));overflow:auto;overscroll-behavior:contain;box-sizing:border-box;background:var(--g-card,Canvas);color:var(--g-fg,CanvasText);border:1px solid var(--g-line,rgba(0,0,0,.15));border-radius:16px;box-shadow:0 14px 40px rgba(0,0,0,.25);padding:12px 14px;font:15px/1.55 var(--g-font,-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo',sans-serif);word-break:keep-all;overflow-wrap:anywhere}" +
      "#bdict[hidden]{display:none}#bdict h2{margin:0 0 6px;font-size:15.5px;outline:none}#bdict ul{margin:4px 0 8px;padding-left:18px;font-size:13.5px}#bdict p{margin:4px 0;font-size:13.5px}#bdict .bd-mut{color:var(--g-mut,#6b7280)}" +
      "#bdict .bd-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}#bdict button{font:inherit;font-size:14px;font-weight:700;min-height:40px;padding:6px 12px;border-radius:12px;border:1px solid var(--g-line,rgba(0,0,0,.15));background:var(--g-bg,Canvas);color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;max-width:100%;white-space:normal;text-align:left}" +
      "#bdict button.bd-go{background:var(--g-acc,#2f6f5e);border-color:transparent;color:var(--g-acc-ink,#fff)}#bdict button:disabled{opacity:.5;cursor:default}#bdict button:focus-visible{outline:2px solid var(--g-acc,#2f6f5e);outline-offset:2px}" +
      "#bdict textarea{width:100%;box-sizing:border-box;min-height:64px;max-height:140px;font:inherit;font-size:14px;border:1px solid var(--g-line,rgba(0,0,0,.15));border-radius:10px;padding:6px 8px;background:var(--g-bg,Canvas);color:inherit;resize:vertical}" +
      "#bdict details.bd-raw{margin-top:8px;font-size:13.5px}#bdict details.bd-raw summary{cursor:pointer;color:var(--g-mut,#6b7280);min-height:32px;display:flex;align-items:center}" +
      "#bdict .bd-dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#e0483e;margin-right:6px;animation:bd-p 1s infinite}@keyframes bd-p{50%{opacity:.3}}@media (prefers-reduced-motion:reduce){#bdict .bd-dot{animation:none}}" +
      "@media (pointer:coarse){#bdict button{min-height:44px}#bdict textarea{font-size:16px}}" +   /* 아이폰: 16px 아래 글칸은 누르면 화면이 확대된다 */
      "[data-gdict],[data-gdict-for]{touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}" +   /* 두 번 눌러 확대 · 길게 눌러 글 고르기 막기 */
      "[data-gdict][aria-disabled=true]{opacity:.55}[data-gdict][aria-pressed=true],[data-gdict-for][aria-pressed=true]{border-color:#e0483e!important;color:#e0483e}";
    doc.head.appendChild(st);
  }
  function btn(act, label, go, extra) { return '<button type="button" data-bd="' + act + '"' + (go ? ' class="bd-go"' : "") + (extra || "") + ">" + label + "</button>"; }
  function rawBox(S) { return S.raw ? '<details class="bd-raw"><summary>받아쓴 원문 보기 · 복사</summary><textarea readonly aria-label="받아쓴 원문">' + esc(S.raw) + "</textarea>" + '<div class="bd-row">' + btn("copy", "원문 복사", false, ' data-src="raw"') + "</div></details>" : ""; }
  function view(S) {
    var h = "", t = "";
    switch (S.st) {
      case "info": t = S.avail === "unsupported" ? "이 브라우저는 녹음을 못 해요" : S.avail === "checking" ? "GPT 받아쓰기 준비 확인 중" : "GPT 받아쓰기 준비 전"; h = "<p>" + esc(S.msg) + "</p><div class=bd-row>" + btn("close", "닫기", true) + "</div>"; break;
      case "asking": t = "🎙 마이크 허락을 기다려요"; h = "<p class=bd-mut>허락하면 바로 녹음을 시작해요.</p><div class=bd-row>" + btn("cancel", "취소") + "</div>"; break;
      case "rec": t = '<span class="bd-dot" aria-hidden="true"></span>녹음 중 ' + clock(S.sec) + " / " + clock(CFG.maxSec); h = "<p class=bd-mut>끝내면 보내기 전에 비용부터 물어봐요 — 승인하기 전엔 아무 데도 안 보내요. 마이크 단추를 다시 눌러도 녹음만 끝나요.</p><div class=bd-row>" + btn("stop", "■ 녹음 끝", true) + btn("cancel", "취소") + "</div>"; break;
      case "stopping": t = "녹음 정리 중…"; break;
      case "confirm1": t = "OpenAI로 받아쓰기 — 승인할까요?";
        h = "<ul><li>보낼 곳: OpenAI 받아쓰기(앱 서버 함수를 거쳐) — 이 녹음(" + clock(S.sec) + ") 한 건만. 다른 녹음 · 글은 안 보내요.</li><li>예상 비용: 약 " + usd(S.cost) + " (분당 $" + CFG.usdPerMin + " 기준, 넷째 자리 올림)</li><li>충전 · 결제는 하지 않아요. 이 승인은 이번 한 건에만 쓰여요.</li>" +
          (S.again ? "<li><b>⚠ 앞 요청이 서버에서 처리됐다면 한 번 더 청구될 수 있어요.</b></li>" : "") + "</ul><div class=bd-row>" + btn("approve1", "승인 · OpenAI로 보내기 (약 " + usd(S.cost) + ")", true) + btn("cancel", "녹음 버리기") + "</div>"; break;
      case "sending1": t = "OpenAI로 받아쓰는 중…"; h = "<p class=bd-mut>승인한 이 녹음 한 건만 보냈어요.</p><div class=bd-row>" + btn("cancel", "취소") + "</div>"; break;
      case "fail1": t = "받아쓰지 못했어요"; h = "<p>" + esc(S.msg) + "</p><p class=bd-mut>자동으로 다시 보내지 않았어요. 녹음은 아직 이 화면에만 있어요.</p><div class=bd-row>" + btn("retry1", "다시 보내기(비용 다시 확인)") + btn("cancel", "녹음 버리기") + "</div>"; break;
      case "confirm2": t = "Claude로 다듬을까요?";
        h = "<p>받아쓴 원문을 입력칸에 넣었어요.</p><ul><li>보낼 곳: Anthropic Claude(앱 서버 함수를 거쳐) — 받아쓴 글 " + Array.from(S.raw).length + "자만. 녹음은 안 보내요.</li><li>예상 비용: 약 " + usd(S.est.exp) + " (최대 " + usd(S.est.max) + " · 백만 토큰당 입력 $" + CFG.claudeInPerM + " / 출력 $" + CFG.claudeOutPerM + " 기준)</li><li>맞춤법 · 띄어쓰기 · 문장부호만 — 내용 · 숫자가 바뀌면 원문을 둬요. 이 승인은 이번 한 건에만.</li></ul>" +
          "<div class=bd-row>" + btn("approve2", "승인 · Claude로 다듬기 (약 " + usd(S.est.exp) + ")", true) + btn("keep", "원문 그대로 두기") + "</div>"; break;
      case "sending2": t = "Claude로 다듬는 중…"; h = "<p class=bd-mut>입력칸은 지금 고쳐도 돼요 — 고친 글은 덮어쓰지 않아요.</p><div class=bd-row>" + btn("cancel", "취소") + "</div>"; break;
      case "fixed": t = "다듬은 글로 바꿨어요"; h = "<p class=bd-mut>보내기는 직접 하세요." + (S.msg ? " " + esc(S.msg) : "") + "</p><div class=bd-row>" + btn("restore", "원문으로 되돌리기") + btn("close", "닫기", true) + "</div>" + rawBox(S); break;
      case "restored": t = "원문으로 되돌렸어요"; h = (S.msg ? "<p>" + esc(S.msg) + "</p>" : "") + "<div class=bd-row>" + btn("reapply", "다듬은 글로 다시") + btn("close", "닫기", true) + "</div>"; break;
      case "conflict": t = "입력칸 글이 바뀌어 덮어쓰지 않았어요"; h = "<p class=bd-mut>다듬은 글은 여기 있어요 — 필요하면 복사해 쓰세요.</p><textarea readonly aria-label=\"다듬은 글\">" + esc(S.fixed) + "</textarea><div class=bd-row>" + btn("copy", "다듬은 글 복사", false, ' data-src="fixed"') + btn("close", "닫기", true) + "</div>" + rawBox(S); break;
      case "orphan": t = "화면이 바뀌어 받아쓴 글을 넣지 않았어요"; h = "<p class=bd-mut>받아쓴 원문은 여기 있어요 — 복사해 원하는 칸에 넣으세요. 창을 닫으면 이 원문은 사라져요.</p><textarea readonly aria-label=\"받아쓴 원문\">" + esc(S.raw) + "</textarea><div class=bd-row>" + btn("copy", "원문 복사", false, ' data-src="raw"') + btn("close", "닫기", true) + "</div>"; break;
      case "done": case "error": case "ended": t = S.st === "error" ? "받아쓰기를 못 했어요" : "받아쓰기"; h = "<p>" + esc(S.msg) + "</p><div class=bd-row>" + btn("close", "닫기", true) + "</div>" + rawBox(S); break;
    }
    return { t: t, h: h };
  }
  function focusPanel() { if (panel) try { panel.querySelector("#bdict-t").focus({ preventScroll: true }); } catch (e) {} }
  /* 아이폰 화상 키보드가 올라오면 보이는 칸 안쪽 위에 — 키보드 · 주소 막대 뒤에 숨지 않게 */
  function place() {
    if (!panel || panel.hidden || !panel.style) return;
    var vv = root.visualViewport;
    if (vv && root.innerHeight - vv.height > 80) { panel.style.top = Math.round(vv.offsetTop + 8) + "px"; panel.style.maxHeight = Math.max(160, Math.round(vv.height - 16)) + "px"; }
    else { panel.style.top = ""; panel.style.maxHeight = ""; }
  }
  /* 단추 모양 — 준비 상태(data-gdict-st · aria-disabled) · 녹음 중인 칸(aria-pressed). 앱이 그리는 단추는 그릴 때 API.pressed/avail 로, 늘 있는 단추는 여기서 */
  function refresh() {
    if (!doc) return;
    var a = avail();
    [].forEach.call(doc.querySelectorAll("[data-gdict],[data-gdict-for]"), function (b) {
      var id = b.getAttribute("data-gdict") || b.getAttribute("data-gdict-for");
      b.setAttribute("aria-pressed", pressedOn && id === pressedOn ? "true" : "false");
      if (b.hasAttribute("data-gdict")) { b.setAttribute("data-gdict-st", a.st); if (a.st === "ready") b.removeAttribute("aria-disabled"); else b.setAttribute("aria-disabled", "true"); }
    });
  }
  function paint(S) {
    var show = S.st !== "closed" && S.st !== "idle" && !(S.st === "ended" && !S.msg);
    var on = show && /^(asking|rec|stopping)$/.test(S.st) ? tgtId : "";
    if (on !== pressedOn) { var was = pressedOn; pressedOn = on; refresh(); fire("brainy-dict-state", { target: on || was, on: !!on }); }   // 앱이 「■ 녹음 끝」 글자로 다시 그리게
    else refresh();
    if (!show) { if (panel) { panel.hidden = true; panel.innerHTML = ""; } lastSt = S.st; return; }
    css();
    if (!panel) { panel = doc.createElement("section"); panel.id = "bdict"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "false"); panel.setAttribute("aria-labelledby", "bdict-t"); doc.body.appendChild(panel); panel.addEventListener("click", onPanel); }
    var v = view(S);
    panel.innerHTML = '<h2 id="bdict-t" tabindex="-1" aria-live="polite">' + v.t + "</h2>" + v.h;
    panel.hidden = false; place();
    if (S.st !== lastSt && /^(confirm1|confirm2|fail1|conflict|orphan|error|info)$/.test(S.st)) focusPanel();
    lastSt = S.st;
  }
  function copyText(b, s) {
    var box = b.parentNode && b.parentNode.parentNode && b.parentNode.parentNode.querySelector ? b.parentNode.parentNode.querySelector("textarea") : null;
    function sel() { if (box) try { box.focus(); box.select(); } catch (e) {} }
    try { navigator.clipboard.writeText(s).then(function () { b.textContent = "복사했어요"; }, sel); } catch (x) { sel(); }
  }
  function onPanel(e) {
    var b = e.target.closest && e.target.closest("[data-bd]"); if (!b || !cur) return;
    var a = b.getAttribute("data-bd");
    if (/^(approve1|approve2|stop|retry1)$/.test(a)) { if (b.disabled) return; b.disabled = true; }   // 다시 그리기 전 두 번 누름도 막음
    if (a === "copy") { copyText(b, b.getAttribute("data-src") === "fixed" ? cur.S.fixed : cur.S.raw); return; }
    var f = { stop: cur.stop, cancel: function () { cur.cancel(); }, approve1: cur.approve1, retry1: cur.retry1, approve2: cur.approve2, keep: cur.keepRaw, restore: cur.restore, reapply: cur.reapply, close: cur.close }[a];
    if (f) f();
  }
  function invoke(body, o) {
    var B = root.BRAINY;
    if (!B || typeof B.dictation !== "function") return Promise.reject(Object.assign(new Error(errMsg("login")), { code: "login" }));
    return B.dictation(body, o && o.signal);
  }
  function mk(id) {
    return createSession({
      deps: { media: supported() ? navigator.mediaDevices : null, MR: root.MediaRecorder || null, invoke: invoke, now: function () { return Date.now(); }, uuid: uuid,
        setTimeout: root.setTimeout.bind(root), clearTimeout: root.clearTimeout.bind(root), setInterval: root.setInterval.bind(root), clearInterval: root.clearInterval.bind(root),
        FormData: root.FormData, Blob: root.Blob, AbortController: root.AbortController },
      target: { get: function () { return getEl(id); }, key: function () { return keyOf(id); }, who: who, set: putIn },
      onState: paint, claude: function () { return avail().claude; }
    });
  }
  function go() { fire("brainy-dict-start", { target: tgtId }); cur.start(); }   // 기기 받아쓰기가 듣고 있으면 앱이 끄게
  /* 단추 하나 — 같은 칸 단추는 녹음 중이면 「녹음 끝」만(취소 · 새 녹음 아님), 다른 일이 진행 중이면 그 창을 보여 줌 */
  function begin(id, keepHash) {
    if (!doc || !id) return;
    if (cur && cur.busy()) {
      if (id === tgtId && cur.S.st === "rec") { if (Date.now() - (cur.S.recAt || 0) >= 800) cur.stop(); return; }   // 막 시작한 두 번 누름은 무시
      if (id === tgtId && /^(asking|stopping)$/.test(cur.S.st)) return;
      paint(cur.S); focusPanel(); return;
    }
    if (cur) cur.close();
    tgtId = id; keep = !!keepHash; curUser = who();
    cur = mk(id);
    var a = avail();
    if (a.st !== "ready") { cur.S.st = "info"; cur.S.avail = a.st; cur.S.msg = a.msg; paint(cur.S); return; }   // 준비 전 — 마이크도 안 열고 아무것도 안 보냄
    go();
  }
  API.begin = begin; API.supported = supported; API.avail = avail; API.refresh = refresh;
  API.busy = function () { return !!(cur && cur.busy()); };
  API.pressed = function (id) { return !!(cur && id && id === tgtId && /^(asking|rec|stopping)$/.test(cur.S.st)); };
  API.scope = function (id, fn) { if (typeof fn === "function") SCOPE[id] = fn; else delete SCOPE[id]; };   // 앱이 「지금 어느 대화인가」를 알려 줌 — 바뀌면 늦은 답을 넣지 않는다
  if (!doc) return;
  css();
  doc.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest("[data-gdict]"); if (!b) return;
    e.preventDefault(); begin(b.getAttribute("data-gdict"), b.hasAttribute("data-gdict-keep"));
  });
  /* 화면 바뀜 — 다른 화면 칸에 쓰지 않게 진행 중인 건 취소(늦은 답은 버림). 늘 있는 칸(data-gdict-keep)은 이어 감(대화가 바뀌면 열쇠가 막는다) */
  root.addEventListener("hashchange", function () { if (cur && cur.busy() && !keep) cur.cancel("화면이 바뀌어 받아쓰기를 멈췄어요 — 입력칸에 이미 넣은 글은 그대로예요"); });
  doc.addEventListener("visibilitychange", function () { if (doc.visibilityState === "hidden" && cur) cur.hidden(); });
  root.addEventListener("pagehide", function () { if (cur) cur.close(); });
  /* 받침이 준비 상태를 알림(로그인 · 계정 바뀜 포함) — 계정이 바뀌면 하던 것은 닫고 버린다 */
  root.addEventListener("brainy-dict-status", function () {
    if (cur && curUser !== who()) { cur.close(); curUser = ""; }
    refresh();
  });
  /* 기기 받아쓰기(🎤)가 켜지면 GPT 녹음은 끈다 — 둘이 동시에 마이크를 쓰지 않게(녹음은 승인 기다림으로 · 보내지 않음) */
  root.addEventListener("brainy-device-dict-start", function () {
    if (!cur) return;
    if (cur.S.st === "asking") cur.cancel("기기 받아쓰기를 켜서 GPT 녹음은 시작하지 않았어요");
    else if (cur.S.st === "rec") cur.stop();
  });
  if (root.visualViewport && root.visualViewport.addEventListener) { root.visualViewport.addEventListener("resize", place); root.visualViewport.addEventListener("scroll", place); }
})(typeof window !== "undefined" ? window : globalThis);
