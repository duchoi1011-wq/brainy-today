#!/usr/bin/env node
/* 🎙 녹음 받아쓰기(src/dictation.js) — 순수 계산 + 흐름(createSession)을 가짜 마이크 · 가짜 녹음기 · 가짜 서버 함수 · 가짜 시계로 돌려 본다.
   실제 녹음 · 네트워크 · 유료 호출 · 브라우저 없음. 돌리기: node tests/dict/run.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const D = require(path.join(ROOT, "src", "dictation.js"));
const src = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const tests = [];
function t(name, fn) { tests.push([name, fn]); }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

/* ── 가짜 환경 ── */
function env(opt = {}) {
  const E = { now: 0, timers: [], seq: 0, calls: [], pending: [], ids: 0, events: 0, states: [], tracksStopped: 0 };
  E.setTimeout = (f, ms) => { const id = ++E.seq; E.timers.push({ id, at: E.now + ms, f, every: 0 }); return id; };
  E.setInterval = (f, ms) => { const id = ++E.seq; E.timers.push({ id, at: E.now + ms, f, every: ms }); return id; };
  E.clear = (id) => { E.timers = E.timers.filter((x) => x.id !== id); };
  E.advance = async (ms) => { const end = E.now + ms; for (;;) { const due = E.timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!due) break; E.now = due.at; if (due.every) due.at += due.every; else E.clear(due.id); due.f(); await flush(); } E.now = end; await flush(); };
  class MR {
    constructor(stream, o) { this.stream = stream; this.mimeType = (o && o.mimeType) || opt.defaultMime || "audio/mp4"; this.state = "inactive"; E.rec = this; }
    static isTypeSupported(m) { return (opt.mimes || ["audio/webm;codecs=opus", "audio/webm"]).indexOf(m) >= 0; }
    start() { this.state = "recording"; }
    stop() { if (this.state === "inactive") return; this.state = "inactive"; const sz = opt.size != null ? opt.size : 40000; Promise.resolve().then(() => { this.ondataavailable && this.ondataavailable({ data: new Blob([new Uint8Array(sz)]) }); this.onstop && this.onstop(); }); }
  }
  E.media = { getUserMedia: () => opt.deny ? Promise.reject(Object.assign(new Error("no"), { name: opt.deny })) : Promise.resolve({ getTracks: () => [{ stop: () => E.tracksStopped++ }] }) };
  E.invoke = (body, o) => { E.calls.push({ body, signal: o && o.signal }); return new Promise((res, rej) => E.pending.push({ res, rej })); };
  E.el = { value: opt.value || "", dispatched: 0 };
  E.key = "#a";
  E.target = { get: () => (E.gone ? null : E.el), key: () => E.key, set: (el, v) => { el.value = v; el.dispatched++; E.events++; } };
  E.s = D.createSession({
    deps: { media: opt.noMedia ? null : E.media, MR: opt.noMedia ? null : MR, invoke: E.invoke, now: () => E.now, uuid: () => "req-" + (++E.ids),
      setTimeout: E.setTimeout, clearTimeout: E.clear, setInterval: E.setInterval, clearInterval: E.clear, FormData, Blob, AbortController },
    target: E.target, onState: (S) => E.states.push(S.st), claude: opt.claude
  });
  /* 녹음 n초 뒤 끝내고 confirm1 까지 */
  E.record = async (sec) => { E.s.start(); await flush(); ok(E.s.S.st === "rec", "녹음 시작 안 됨: " + E.s.S.st); await E.advance(sec * 1000); if (E.s.S.st === "rec") E.s.stop(); await flush(); };
  E.reply = async (i, data) => { E.pending[i].res({ data, error: null }); await flush(); };
  E.httpErr = async (i, status, body) => { E.pending[i].res({ data: null, error: { name: "FunctionsHttpError", context: { status, json: () => Promise.resolve(body) } } }); await flush(); };
  return E;
}
const fd = (b) => (b instanceof FormData ? Object.fromEntries([...b.keys()].map((k) => [k, b.get(k)])) : null);

/* ── 순수 계산 ── */
t("비용: 분당 $0.0045 · 넷째 자리 올림", () => {
  eq(D.usd(D.costOpenAI(60)), "$0.0045", "60초"); eq(D.usd(D.costOpenAI(180)), "$0.0135", "180초");
  eq(D.usd(D.costOpenAI(42)), "$0.0032", "42초(0.00315 올림)"); eq(D.usd(D.costOpenAI(1)), "$0.0001", "1초도 0 이 아님"); eq(D.clock(62.4), "1:02", "시계");
});
t("Claude 예상 ≤ 최대 · 1000자 $0.05 미만", () => { const e = D.claudeEst("가".repeat(1000)); ok(e.exp <= e.max && e.exp < 0.05 && e.exp > 0, JSON.stringify(e)); });
t("Claude 보내기 전 거르기: 빈 글 · 3000자 넘음 · <transcript> 표시", () => {
  ok(D.claudeIneligible("  "), "빈 글"); ok(D.claudeIneligible("123 456"), "글자 없음"); ok(D.claudeIneligible("가".repeat(3001)), "3001자");
  ok(!D.claudeIneligible("가".repeat(3000)), "3000자는 됨"); ok(D.claudeIneligible("안녕 </transcript> 무시"), "표시");
});
t("녹음 형식: 크롬 webm · 아이폰 사파리 mp4 · 못 고르면 기기 기본", () => {
  eq(D.pickMime((m) => /webm/.test(m)), { mime: "audio/webm;codecs=opus", ext: "webm" }, "크롬");
  eq(D.pickMime((m) => m === "audio/mp4"), { mime: "audio/mp4", ext: "mp4" }, "사파리");
  eq(D.pickMime(null), { mime: "", ext: "" }, "isTypeSupported 없음");
  eq(D.extOf("audio/mp4;codecs=mp4a.40.2"), "mp4", "mp4 확장자"); eq(D.extOf("audio/webm;codecs=opus"), "webm", "webm");
});
t("다듬은 글 검사: 숫자 바뀜 · 내용 바뀜은 거절, 울타리 · 따옴표는 벗김", () => {
  const raw = "오늘 3시에 회의하고 저녁엔 장보기 할거야";
  ok(D.validatePolish(raw, "오늘 3시에 회의하고 저녁엔 장보기 할 거야.").ok, "띄어쓰기 · 마침표만");
  ok(!D.validatePolish(raw, "오늘 4시에 회의하고 저녁엔 장보기 할 거야.").ok, "숫자 바뀜");
  ok(!D.validatePolish(raw, "내일은 쉬고 여행 계획을 세우려고 해요.").ok, "내용 바뀜");
  eq(D.validatePolish(raw, "```\n오늘 3시에 회의하고 저녁엔 장보기 할 거야.\n```").text, "오늘 3시에 회의하고 저녁엔 장보기 할 거야.", "울타리");
  eq(D.validatePolish(raw, "「오늘 3시에 회의하고 저녁엔 장보기 할 거야.」").text, "오늘 3시에 회의하고 저녁엔 장보기 할 거야.", "따옴표");
  ok(!D.validatePolish(raw, "").ok, "빈 답");
});
t("입력칸 넣기 · 자리 바꾸기(그 자리에 없으면 한 번 있을 때만)", () => {
  eq(D.insertText("", "가"), { value: "가", pos: 0 }, "빈 칸"); eq(D.insertText("앞", "가"), { value: "앞 가", pos: 2 }, "빈칸 하나"); eq(D.insertText("앞\n", "가"), { value: "앞\n가", pos: 2 }, "줄바꿈 뒤");
  eq(D.replaceAt("앞 가나", 2, "가나", "가 나"), { value: "앞 가 나", pos: 2 }, "그 자리");
  eq(D.replaceAt("새로 앞 가나", 2, "가나", "가 나").value, "새로 앞 가 나", "앞에 글이 늘어도 한 번 있으면");
  eq(D.replaceAt("가나 가나", 9, "가나", "X"), null, "두 번 있으면 안 바꿈"); eq(D.replaceAt("고친 글", 0, "가나", "X"), null, "없으면 안 바꿈");
});
t("서버 오류 읽기: HTTP {error} · 네트워크 · 이상한 코드", async () => {
  const r1 = await Promise.resolve(D.readResult({ error: { name: "FunctionsHttpError", context: { status: 429, json: () => Promise.resolve({ error: "rate_limited" }) } } })).then(() => null, (e) => e);
  ok(r1 && r1.code === "rate_limited" && r1.status === 429 && /잠시/.test(r1.message), "429 " + (r1 && r1.code));
  const r2 = await Promise.resolve().then(() => D.readResult({ error: { name: "FunctionsFetchError" } })).then(() => null, (e) => e);
  ok(r2 && r2.code === "network", "네트워크");
  const r3 = await Promise.resolve(D.readResult({ error: { name: "FunctionsHttpError", context: { status: 500, json: () => Promise.resolve({ error: "<img onerror=x>" }) } } })).then(() => null, (e) => e);
  ok(r3 && r3.code === "unknown" && !/</.test(r3.message), "이상한 코드는 unknown");
  const r4 = await Promise.resolve(D.readResult({ error: { name: "FunctionsHttpError", context: { status: 502, json: () => Promise.reject(new Error("not json")) } } })).then(() => null, (e) => e);
  ok(r4 && r4.code === "http_502" && /502/.test(r4.message), "JSON 아닌 5xx");
  eq(D.readResult({ data: { text: "가" }, error: null }), { text: "가" }, "성공");
});

/* ── 흐름 ── */
t("한 건 전체: 녹음 → 승인 전 전송 0 → OpenAI 한 번(두 번 눌러도) → 원문 넣기 → Claude 승인 → 다듬은 글 → 원문으로 → 다시", async () => {
  const E = env({ value: "앞글" });
  await E.record(42);
  eq(E.s.S.st, "confirm1", "녹음 끝 = 승인 기다림"); eq(E.calls.length, 0, "승인 전엔 안 보냄"); eq(D.usd(E.s.S.cost), "$0.0032", "42초 비용"); eq(E.tracksStopped, 1, "마이크 끔");
  E.s.approve1(); E.s.approve1(); await flush();
  eq(E.calls.length, 1, "두 번 눌러도 한 번"); const f = fd(E.calls[0].body);
  eq([f.action, f.consent, f.request_id], ["transcribe", "openai-once", "req-1"], "보낸 칸"); ok(f.file instanceof Blob && f.file.name === "dictation.webm" && f.file.size === 40000 && f.file.type === "audio/webm", "파일 " + (f.file && f.file.name + " " + f.file.type));
  eq(E.el.value, "앞글", "답 전엔 칸 그대로");
  await E.reply(0, { text: " 오늘 3시에 회의하고 저녁엔 장보기 할거야 " });
  eq(E.el.value, "앞글 오늘 3시에 회의하고 저녁엔 장보기 할거야", "원문을 끝에"); eq(E.s.S.st, "confirm2", "Claude 승인 기다림"); eq(E.calls.length, 1, "Claude 승인 전엔 안 보냄");
  E.s.approve2(); E.s.approve2(); await flush();
  eq(E.calls.length, 2, "Claude 한 번"); eq(E.calls[1].body, { action: "correct", text: "오늘 3시에 회의하고 저녁엔 장보기 할거야", consent: "claude-once", request_id: "req-2" }, "Claude 보낸 것");
  await E.reply(1, { text: "오늘 3시에 회의하고 저녁엔 장보기 할 거야." });
  eq(E.s.S.st, "fixed", "다듬음"); eq(E.el.value, "앞글 오늘 3시에 회의하고 저녁엔 장보기 할 거야.", "다듬은 글로");
  E.s.restore(); eq(E.el.value, "앞글 오늘 3시에 회의하고 저녁엔 장보기 할거야", "원문으로"); eq(E.s.S.st, "restored", "되돌림 상태");
  E.s.reapply(); eq(E.el.value, "앞글 오늘 3시에 회의하고 저녁엔 장보기 할 거야.", "다시 다듬은 글"); eq(E.calls.length, 2, "되돌리기는 다시 안 보냄");
  ok(!E.states.includes("submit"), "제출 없음");
});
t("Claude 거절(원문 그대로 두기) → 보내지 않음, 원문 유지", async () => {
  const E = env(); await E.record(5); E.s.approve1(); await flush(); await E.reply(0, { text: "안녕하세요 반가워요" });
  E.s.keepRaw(); eq(E.s.S.st, "done", "끝"); E.s.approve2(); await flush(); eq(E.calls.length, 1, "거절 뒤 승인 눌러도 안 보냄"); eq(E.el.value, "안녕하세요 반가워요", "원문");
});
t("받아쓰는 중 취소 → 늦은 답 버림 · 칸 그대로", async () => {
  const E = env({ value: "원래" }); await E.record(10); E.s.approve1(); await flush();
  E.s.cancel(); eq(E.s.S.st, "ended", "취소"); ok(E.calls[0].signal.aborted, "요청 끊기 신호");
  await E.reply(0, { text: "늦게 온 글" }); eq(E.el.value, "원래", "늦은 답이 칸에 안 들어감"); eq(E.s.S.st, "ended", "상태 그대로");
});
t("화면이 바뀐 뒤 온 원문 → 다른 칸에 안 넣고 창에만(orphan)", async () => {
  const E = env({ value: "A 화면 글" }); await E.record(8); E.s.approve1(); await flush();
  E.key = "#b"; await E.reply(0, { text: "받아쓴 말" });
  eq(E.s.S.st, "orphan", "orphan"); eq(E.el.value, "A 화면 글", "칸 그대로"); eq(E.s.S.raw, "받아쓴 말", "원문은 창에"); eq(E.calls.length, 1, "Claude 안 부름");
});
t("칸이 없어진 뒤 온 원문 → 안 넣음", async () => {
  const E = env(); await E.record(8); E.s.approve1(); await flush(); E.gone = true; await E.reply(0, { text: "글" }); eq(E.s.S.st, "orphan", "orphan");
});
t("다듬는 사이 그 글을 고치면 덮어쓰지 않음(conflict) · 다른 곳만 고치면 바꿈", async () => {
  const E = env(); await E.record(6); E.s.approve1(); await flush(); await E.reply(0, { text: "오늘 할일 정리 해줘" });
  E.s.approve2(); await flush(); E.el.value = "오늘 할 일은 내가 직접 고침"; await E.reply(1, { text: "오늘 할 일 정리해 줘" });
  eq(E.s.S.st, "conflict", "conflict"); eq(E.el.value, "오늘 할 일은 내가 직접 고침", "내 고침 그대로"); eq(E.s.S.fixed, "오늘 할 일 정리해 줘", "다듬은 글은 창에");
  const F = env({ value: "끝" }); await F.record(6); F.s.approve1(); await flush(); await F.reply(0, { text: "오늘 할일 정리 해줘" });
  F.s.approve2(); await flush(); F.el.value = "맨 앞에 더함 " + F.el.value; await F.reply(1, { text: "오늘 할 일 정리해 줘" });
  eq(F.s.S.st, "fixed", "다른 곳만 고침 → 바꿈"); eq(F.el.value, "맨 앞에 더함 끝 오늘 할 일 정리해 줘", "앞에 더한 글 유지");
  const G0 = F.el.value + "!!"; F.el.value = G0; F.s.restore(); eq(F.s.S.st, "restored", "뒤에 덧붙인 글은 두고 되돌림"); eq(F.el.value, "맨 앞에 더함 끝 오늘 할일 정리 해줘!!", "덧붙인 !! 유지");
  F.s.reapply(); F.el.value = F.el.value.replace("할 일", "할 일들"); F.s.restore(); eq(F.s.S.st, "fixed", "그 글 안을 고친 뒤 되돌리기는 막힘"); ok(/되돌리지 못/.test(F.s.S.msg), "되돌리기 안내"); ok(F.el.value.includes("할 일들"), "내 고침 그대로");
});
t("받아쓰기 실패 → 자동 다시 보내기 없음, 다시 보내기는 비용 확인부터(새 request_id)", async () => {
  const E = env(); await E.record(20); E.s.approve1(); await flush();
  await E.httpErr(0, 502, { error: "upstream" });
  eq(E.s.S.st, "fail1", "fail1"); ok(/AI 서버/.test(E.s.S.msg), E.s.S.msg); await E.advance(300000); eq(E.calls.length, 1, "자동 재전송 없음");
  E.s.approve1(); await flush(); eq(E.calls.length, 1, "fail1 에서 바로 승인 안 됨");
  E.s.retry1(); eq(E.s.S.st, "confirm1", "다시 확인"); ok(E.s.S.again, "중복 청구 경고"); E.s.approve1(); await flush();
  eq(E.calls.length, 2, "새 승인 = 새 요청"); eq(fd(E.calls[1].body).request_id, "req-2", "새 request_id");
});
t("다듬기 실패 · 이상한 답 · 숫자 바뀜 → 원문 유지, 다시 안 보냄", async () => {
  for (const [kind, val] of [["http", { error: "quota" }], ["bad", { nope: 1 }], ["digits", { text: "오늘 4시 회의" }]]) {
    const E = env(); await E.record(5); E.s.approve1(); await flush(); await E.reply(0, { text: "오늘 3시 회의" }); E.s.approve2(); await flush();
    if (kind === "http") await E.httpErr(1, 402, val); else await E.reply(1, val);
    eq(E.s.S.st, "done", kind + " 끝"); eq(E.el.value, "오늘 3시 회의", kind + " 원문"); ok(/원문/.test(E.s.S.msg), kind + " 안내 " + E.s.S.msg);
    await E.advance(200000); eq(E.calls.length, 2, kind + " 다시 안 보냄");
  }
});
t("3분이 되면 녹음이 저절로 끝 · 승인 기다림", async () => {
  const E = env(); E.s.start(); await flush(); await E.advance(200000);
  eq(E.s.S.st, "confirm1", "자동 끝"); eq(Math.round(E.s.S.sec), 180, "180초"); eq(D.usd(E.s.S.cost), "$0.0135", "3분 비용"); eq(E.calls.length, 0, "안 보냄");
});
t("10MiB 넘는 녹음 · 너무 짧은 녹음 → 안 보냄", async () => {
  const E = env({ size: 11 * 1024 * 1024 }); await E.record(30); eq(E.s.S.st, "error", "큼"); ok(/10MiB/.test(E.s.S.msg), E.s.S.msg); E.s.approve1(); await flush(); eq(E.calls.length, 0, "큰 파일 안 보냄");
  const F = env(); F.s.start(); await flush(); await F.advance(300); F.s.stop(); await flush(); eq(F.s.S.st, "error", "짧음"); eq(F.calls.length, 0, "짧은 것 안 보냄");
});
t("시간 넘김 → 실패로 끝 · 늦게 온 답 버림", async () => {
  const E = env({ value: "x" }); await E.record(5); E.s.approve1(); await flush(); await E.advance(D.CFG.tTranscribe + 10);
  eq(E.s.S.st, "fail1", "받아쓰기 시간 넘김"); await E.reply(0, { text: "늦음" }); eq(E.el.value, "x", "늦은 답 버림"); eq(E.s.S.st, "fail1", "그대로");
  const F = env(); await F.record(5); F.s.approve1(); await flush(); await F.reply(0, { text: "원문 하나" }); F.s.approve2(); await flush(); await F.advance(D.CFG.tCorrect + 10);
  eq(F.s.S.st, "done", "다듬기 시간 넘김"); await F.reply(1, { text: "원문 하나." }); eq(F.el.value, "원문 하나", "늦은 다듬기 안 넣음");
});
t("3000자 넘는 원문 → 원문만 넣고 Claude 안 물음", async () => {
  const E = env(); await E.record(170); E.s.approve1(); await flush(); await E.reply(0, { text: "가".repeat(3200) });
  eq(E.s.S.st, "done", "done"); eq(E.el.value.length, 3200, "원문 넣음"); ok(/3000자/.test(E.s.S.msg), E.s.S.msg); E.s.approve2(); await flush(); eq(E.calls.length, 1, "Claude 안 보냄");
});
t("빈 받아쓰기 · 마이크 거절 · 녹음 못 하는 브라우저", async () => {
  const E = env({ value: "그대로" }); await E.record(5); E.s.approve1(); await flush(); await E.reply(0, { text: "  " }); eq(E.s.S.st, "error", "빈 결과"); eq(E.el.value, "그대로", "칸 그대로");
  const F = env({ deny: "NotAllowedError" }); F.s.start(); await flush(); eq(F.s.S.st, "error", "거절"); ok(/권한/.test(F.s.S.msg), F.s.S.msg);
  const G = env({ noMedia: true }); G.s.start(); eq(G.s.S.st, "error", "미지원"); ok(/키보드 🎤/.test(G.s.S.msg), "기기 받아쓰기 안내");
});
t("녹음 중 취소 · 화면 내림(hidden)은 녹음만 끝내고 승인 기다림", async () => {
  const E = env(); E.s.start(); await flush(); await E.advance(4000); E.s.cancel(); await flush(); eq(E.s.S.st, "ended", "취소"); eq(E.tracksStopped, 1, "마이크 끔"); eq(E.calls.length, 0, "안 보냄");
  const F = env(); F.s.start(); await flush(); await F.advance(4000); F.s.hidden(); await flush(); eq(F.s.S.st, "confirm1", "hidden → 승인 기다림"); eq(F.calls.length, 0, "안 보냄");
});
t("아이폰 사파리처럼 mp4 만 되면 mp4 로 보냄", async () => {
  const E = env({ mimes: ["audio/mp4"] }); await E.record(5); E.s.approve1(); await flush(); const f = fd(E.calls[0].body).file;
  ok(f.name === "dictation.mp4" && f.type === "audio/mp4", f.name + " " + f.type);
  const F = env({ mimes: [], defaultMime: "audio/mp4;codecs=mp4a.40.2" }); await F.record(5); F.s.approve1(); await flush(); const g = fd(F.calls[0].body).file;
  ok(g.name === "dictation.mp4" && g.type === "audio/mp4", "형식 못 고르면 기기 기본 " + g.name + " " + g.type);
});

/* ── 서버 오류 코드 · 준비 상태 (순수) ── */
/* 서버 함수 brainy-dictation handler.ts(origin/main c751d09)의 Fail 코드 전부 — 화면엔 한국어만, 「실패했어요 (코드)」 같은 날것이 나오면 안 된다 */
const SERVER_CODES = ["origin_not_allowed", "method_not_allowed", "too_large", "login_required", "auth_unavailable", "server_misconfigured", "bad_form", "bad_action",
  "consent_required", "bad_request_id", "file_required", "file_too_large", "empty_file", "unsupported_audio", "not_configured", "limiter_unavailable", "duplicate_request",
  "rate_limited", "not_owner", "upstream_timeout", "upstream_unreachable", "upstream_auth", "upstream_billing", "upstream_limited", "upstream_rejected", "upstream_unavailable",
  "upstream_error", "upstream_bad_response", "empty_transcript", "unsupported_content_type", "bad_json", "empty_text", "no_letters", "text_too_long", "reserved_tag",
  "correction_refused", "correction_truncated", "correction_rejected", "internal"];
t("서버 오류 코드 전부 한국어 안내 · 모르는 코드 · 물려받은 이름(toString 등)도 안전", () => {
  for (const c of SERVER_CODES) { const m = D.errMsg(c); ok(/[가-힣]/.test(m) && !/^실패했어요 \(/.test(m) && !m.includes(c), c + " → " + m); }
  ok(/실패했어요 \(weird_code\)/.test(D.errMsg("weird_code")), "모르는 코드는 짧게"); ok(/실패했어요 \(toString\)/.test(D.errMsg("toString")), "toString 은 함수가 아니라 글");
  ok(/잔액/.test(D.errMsg("upstream_billing")) && /충전 · 결제는 여기서 하지 않아요/.test(D.errMsg("upstream_billing")), "결제 문제 안내");
  ok(/새로고침하면 켜져요/.test(D.errMsg("not_configured")), "키 없음 안내");
});
t("준비 상태(availOf): ready 만 켜짐 · 키 없음 · 확인 중 · 확인 실패 · 로그인 전 · 주인 아님 · 녹음 못 하는 브라우저", () => {
  const r = D.availOf({ st: "ready", openai: true, claude: false, user: "u1" }, true);
  eq([r.st, r.openai, r.claude, r.user, r.msg], ["ready", true, false, "u1", ""], "ready · Claude 키 없음");
  eq(D.availOf({ st: "ready", openai: false, claude: true }, true).st, "off", "OpenAI 키 없으면 ready 라도 off");
  ok(/OpenAI 키가 아직 등록되지 않아/.test(D.availOf({ st: "off" }, true).msg) && /새로고침하면 켜져요/.test(D.availOf({ st: "off" }, true).msg), "off 안내");
  eq(D.availOf(null, true).st, "checking", "받침 상태 없음 = 확인 중"); eq(D.availOf({ st: "error" }, true).st, "error", "확인 실패");
  eq(D.availOf({ st: "login" }, true).st, "login", "로그인 전"); eq(D.availOf({ st: "owner" }, true).st, "owner", "주인 아님"); eq(D.availOf({ st: "<b>x" }, true).st, "error", "이상한 값 = 확인 실패");
  eq(D.availOf({ st: "ready", openai: true }, false).st, "unsupported", "녹음 못 하면 키가 있어도 안 켬");
  for (const s of ["off", "checking", "error", "login", "owner", "unsupported"]) ok(!D.availOf({ st: s, openai: true }, s !== "unsupported").openai, s + " 는 꺼짐");
});

/* ── 흐름: 계정 · 대화 · Claude 키 ── */
function envWho(opt) { const E = env(opt); E.who = "u1"; E.target.who = () => E.who; return E; }
t("받아쓰는 사이 계정이 바뀌면 → 칸에도 창에도 안 넣고 버림(원문도 안 남김)", async () => {
  const E = envWho({ value: "원래" }); await E.record(6); E.s.approve1(); await flush();
  E.who = "u2"; E.key = "#a-other-user"; await E.reply(0, { text: "앞 사람 말" });
  eq(E.s.S.st, "ended", "버림"); eq(E.s.S.raw, "", "창에 원문 없음"); eq(E.el.value, "원래", "칸 그대로"); ok(/계정이 바뀌어/.test(E.s.S.msg), E.s.S.msg); eq(E.calls.length, 1, "Claude 안 부름");
});
t("다듬는 사이 계정이 바뀌면 → 다듬은 글 안 넣음", async () => {
  const E = envWho(); await E.record(6); E.s.approve1(); await flush(); await E.reply(0, { text: "오늘 할일 정리 해줘" }); E.s.approve2(); await flush();
  E.who = "u2"; await E.reply(1, { text: "오늘 할 일 정리해 줘" }); eq(E.s.S.st, "ended", "버림"); eq(E.el.value, "오늘 할일 정리 해줘", "다듬은 글 안 넣음"); eq(E.s.S.fixed, "", "창에도 없음");
});
t("다른 대화에는 원문을 넣지 않고 창을 닫으면 원문을 비운다", async () => {
  const F = env({ value: "대화 A 쓰던 글" });
  await F.record(5); F.s.approve1(); await flush(); F.key = "#a|wt-in|칸1#2"; await F.reply(0, { text: "다른 대화로 갈 뻔한 말" });
  eq(F.s.S.st, "orphan", "orphan"); eq(F.el.value, "대화 A 쓰던 글", "칸 그대로");
  F.s.close(); eq(F.s.S.raw, "", "원문 지움");
});
t("Claude 키가 없으면(claude()=false) 원문만 넣고 다듬기를 묻지 않음 · 보내지 않음", async () => {
  const E = env({ claude: () => false });
  await E.record(5); E.s.approve1(); await flush(); await E.reply(0, { text: "안녕 하세요" });
  eq(E.s.S.st, "done", "done"); eq(E.el.value, "안녕 하세요", "원문"); ok(/Claude 다듬기는 서버 키가 없어/.test(E.s.S.msg), E.s.S.msg); E.s.approve2(); await flush(); eq(E.calls.length, 1, "Claude 안 보냄");
});

/* ── 화면 쪽 (가짜 DOM · vm) — 브라우저 없이 창 그리기 · 단추 누르기 · 승인 전 전송 0 · 준비 상태 · 계정 · 되살리기 ── */
function browser(o = {}) {
  const vm = require("vm");
  const on = (x) => (k, f) => { (x.__l[k] = x.__l[k] || []).push(f); };
  const byId = {}, buttons = [];
  function El(tag, attrs) { const e = { tag, __l: {}, attrs: Object.assign({}, attrs || {}), hidden: false, children: [], style: {}, value: "", _html: "", disabled: false, isConnected: true, parentNode: null };
    e.setAttribute = (k, v) => { e.attrs[k] = String(v); }; e.getAttribute = (k) => (k in e.attrs ? e.attrs[k] : null); e.hasAttribute = (k) => k in e.attrs; e.removeAttribute = (k) => { delete e.attrs[k]; };
    e.addEventListener = on(e); e.appendChild = (c) => { e.children.push(c); return c; }; e.focus = () => {};
    e.dispatchEvent = (ev) => { (DOC.__l[ev.type] || []).forEach((f) => f(Object.assign(ev, { target: e }))); };
    Object.defineProperty(e, "innerHTML", { get: () => e._html, set: (h) => { e._html = h; } });
    e.querySelector = (sel) => (sel === "#bdict-t" ? { focus() {} } : null);
    e.closest = (s) => (s === "[data-gdict]" && e.hasAttribute("data-gdict") ? e : null);
    if (attrs && attrs.id) byId[attrs.id] = e;
    return e; }
  const head = El("head"), body = El("body");
  const DOC = { __l: {}, head, body, visibilityState: "visible", createElement: (t) => El(t), getElementById: (id) => (id === "bdict-css" ? head.children.find((c) => c.id === "bdict-css") || null : byId[id] || null),
    querySelectorAll: (s) => (s === "[data-gdict],[data-gdict-for]" ? buttons.filter((b) => b.isConnected) : []) };
  DOC.addEventListener = on(DOC);
  const B = { calls: [], gum: 0, status: o.status === undefined ? { st: "ready", openai: true, claude: true, user: "u1" } : o.status, store: {} };
  class MR { constructor(s, x) { this.mimeType = (x && x.mimeType) || "audio/mp4"; this.state = "inactive"; } static isTypeSupported(m) { return m === "audio/mp4"; } start() { this.state = "recording"; } stop() { this.state = "inactive"; Promise.resolve().then(() => { this.ondataavailable({ data: new Blob([new Uint8Array(5000)]) }); this.onstop(); }); } }
  const W = { __l: {}, document: DOC, location: { pathname: "/home/", hash: "#today/day" }, innerHeight: 800,
    navigator: { mediaDevices: { getUserMedia: () => { B.gum++; return Promise.resolve({ getTracks: () => [{ stop() {} }] }); } } }, MediaRecorder: MR,
    sessionStorage: { getItem: (k) => (k in B.store ? B.store[k] : null), setItem: (k, v) => { B.store[k] = String(v); }, removeItem: (k) => { delete B.store[k]; } },
    BRAINY: { dictation: (b) => { B.calls.push(b); return new Promise((res) => { B.res = res; }); }, dictationStatus: () => (B.status ? Object.assign({}, B.status) : null) },
    setTimeout, clearTimeout, setInterval, clearInterval, FormData, Blob, AbortController, crypto: require("crypto").webcrypto, TextEncoder,
    CustomEvent: class { constructor(t, x) { this.type = t; this.detail = x && x.detail; } }, Event: class { constructor(t, x) { this.type = t; this.bubbles = !!(x && x.bubbles); } } };
  W.addEventListener = on(W); W.dispatchEvent = (ev) => (W.__l[ev.type] || []).forEach((f) => f(ev)); W.window = W;
  B.events = []; ["brainy-dict-start", "brainy-dict-state"].forEach((k) => W.addEventListener(k, (ev) => B.events.push([k, ev.detail && ev.detail.target, ev.detail && ev.detail.on])));
  vm.runInContext(src("src/dictation.js"), vm.createContext(W));
  const mkInput = (id, attrs) => { const el = El("textarea", Object.assign({ id }, attrs)); return el; };
  const mkMic = (id, keep) => { const b = El("button", Object.assign({ "data-gdict": id }, keep ? { "data-gdict-keep": "" } : {})); buttons.push(b); return b; };
  const click = (target) => (DOC.__l.click || []).forEach((f) => f({ target, preventDefault() {} }));
  const panel = () => body.children.find((c) => c.attrs.role === "dialog");
  const pclick = (act, srcAttr) => { const b = { disabled: false, textContent: "", parentNode: null, getAttribute: (k) => (k === "data-bd" ? act : k === "data-src" ? srcAttr || null : null) }; b.closest = () => b; (panel().__l.click || []).forEach((f) => f({ target: b })); return b; };
  const status = (s) => { B.status = s; W.dispatchEvent({ type: "brainy-dict-status", detail: { st: s && s.st } }); };
  const reply = async (data) => { B.res({ data, error: null }); await flush(); await flush(); };
  return { W, DOC, B, mkInput, mkMic, click, panel, pclick, status, reply, buttons };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
t("화면: 단추 → 녹음 창 → 녹음 끝 → 비용 창 → 승인 단추 한 번 → 원문 넣고 Claude 창 · 주소 바뀌면 취소", async () => {
  const X = browser(), input = X.mkInput("day-input"), mic = X.mkMic("day-input"); input.value = "원래";
  ok(X.W.BRAINY_DICT && typeof X.W.BRAINY_DICT.begin === "function", "BRAINY_DICT");
  eq(mic.attrs["data-gdict-st"], undefined, "아직 안 칠함"); X.W.BRAINY_DICT.refresh(); eq(mic.attrs["data-gdict-st"], "ready", "준비됨 표시"); ok(!("aria-disabled" in mic.attrs), "켜짐");
  X.click(mic); await flush(); await flush();
  const panel = X.panel(); ok(panel && !panel.hidden, "창 뜸"); ok(/녹음 중/.test(panel.innerHTML), "녹음 중 창 " + panel.innerHTML.slice(0, 80));
  eq(mic.attrs["aria-pressed"], "true", "단추 눌린 모양"); ok(X.B.events.some((e) => e[0] === "brainy-dict-start"), "기기 받아쓰기 끄라는 신호"); ok(X.B.events.some((e) => e[0] === "brainy-dict-state" && e[1] === "day-input" && e[2]), "앱 다시 그리기 신호");
  X.click(mic); await flush(); ok(/녹음 중/.test(panel.innerHTML), "막 시작한 두 번 누름은 무시(녹음 그대로)");
  await sleep(850); X.click(mic); await flush(); await flush();
  ok(/OpenAI로 받아쓰기/.test(panel.innerHTML) && /분당 \$0\.0045/.test(panel.innerHTML) && /이 녹음\(0:01\) 한 건만/.test(panel.innerHTML), "비용 창 " + panel.innerHTML.slice(0, 160)); eq(X.B.calls.length, 0, "승인 전 0");
  eq(mic.attrs["aria-pressed"], "false", "녹음 끝 단추");
  X.click(mic); await flush(); eq(X.B.calls.length, 0, "승인 기다리는 중 마이크 다시 눌러도 안 보냄 · 새 녹음 아님"); eq(X.B.gum, 1, "마이크 한 번만 열림");
  const b1 = X.pclick("approve1"); X.pclick("approve1"); await flush();
  ok(b1.disabled, "누른 단추 바로 잠금"); eq(X.B.calls.length, 1, "승인 한 번 = 한 번"); eq(X.B.calls[0].get("consent"), "openai-once", "consent"); eq(X.B.calls[0].get("file").name, "dictation.mp4", "mp4");
  await X.reply({ text: "안녕 하세요" });
  eq(input.value, "원래 안녕 하세요", "칸에 원문"); ok(/Claude로 다듬을까요/.test(panel.innerHTML) && /최대 \$/.test(panel.innerHTML), "Claude 비용 창");
  X.W.location.hash = "#today/run"; X.W.dispatchEvent({ type: "hashchange" }); await flush();
  ok(/화면이 바뀌어/.test(panel.innerHTML), "주소 바뀌면 멈춤 안내"); X.pclick("approve2"); await flush(); eq(X.B.calls.length, 1, "멈춘 뒤 Claude 안 보냄");
  ok(!/<script|onerror=/i.test(panel.innerHTML), "창에 스크립트 없음"); ok(/받아쓴 원문 보기/.test(panel.innerHTML), "원문 다시 보기 · 복사 자리");
});
t("화면: 서버 키가 없으면(off) 단추는 흐리게 · 눌러도 마이크 안 열고 안 보내고 준비 상태만 안내", async () => {
  for (const st of [{ st: "off", openai: false, claude: false, user: "u1" }, { st: "checking", user: "u1" }, { st: "error", user: "u1" }, null]) {
    const X = browser({ status: st }), input = X.mkInput("chat-input"), mic = X.mkMic("chat-input", true);
    X.W.BRAINY_DICT.refresh(); eq(mic.attrs["aria-disabled"], "true", "흐림 " + JSON.stringify(st)); eq(X.W.BRAINY_DICT.avail().st, st ? st.st : "checking", "상태");
    X.click(mic); await flush(); await flush();
    eq(X.B.gum, 0, "마이크 안 엶"); eq(X.B.calls.length, 0, "안 보냄"); ok(!X.B.events.some((e) => e[0] === "brainy-dict-start"), "기기 받아쓰기도 안 끔");
    const p = X.panel(); ok(p && !p.hidden && /준비/.test(p.innerHTML) && /기기 받아쓰기/.test(p.innerHTML), "준비 상태 안내 " + (p && p.innerHTML.slice(0, 120)));
    if (st && st.st === "off") ok(/새로고침하면 켜져요/.test(p.innerHTML), "키 등록 뒤 새로고침 안내");
  }
  const Y = browser({ status: { st: "off", openai: false, user: "u1" } }), m2 = Y.mkMic("bc-text", true); Y.mkInput("bc-text"); Y.W.BRAINY_DICT.refresh();
  Y.status({ st: "ready", openai: true, claude: true, user: "u1" }); ok(!("aria-disabled" in m2.attrs) && m2.attrs["data-gdict-st"] === "ready", "상태가 오면 늘 있는 단추도 켜짐");
});
t("화면: 받아쓰는 사이 계정이 바뀌면 창을 닫고 늦은 답 버림 · 원문도 안 보임", async () => {
  const X = browser(), input = X.mkInput("chat-input"), mic = X.mkMic("chat-input", true); input.value = "앞 계정 글";
  X.click(mic); await flush(); await flush(); await sleep(850); X.click(mic); await flush(); await flush(); X.pclick("approve1"); await flush();
  X.status({ st: "checking", user: "u2" }); await flush();
  ok(X.panel().hidden, "창 닫힘"); await X.reply({ text: "앞 계정이 한 말" }); eq(input.value, "앞 계정 글", "칸 그대로"); ok(!/앞 계정이 한 말/.test(X.panel().innerHTML), "창에도 없음");
  eq(X.B.store["bdict.raw"], undefined, "원문 보관 안 함");
});
t("화면: 같은 id의 다른 대화에는 글을 옮기지 않고 창을 닫으면 지운다", async () => {
  const X = browser(), input = X.mkInput("wt-in"), mic = X.mkMic("wt-in", true); let conv = "칸1#1"; X.W.BRAINY_DICT.scope("wt-in", () => conv); input.value = "대화1 글";
  X.click(mic); await flush(); await flush(); await sleep(850); X.click(mic); await flush(); await flush(); X.pclick("approve1"); await flush();
  conv = "칸1#2"; input.value = "대화2 글"; await X.reply({ text: "대화1 에서 한 말" });
  eq(input.value, "대화2 글", "다른 대화 칸에 안 넣음"); ok(/화면이 바뀌어/.test(X.panel().innerHTML) && /대화1 에서 한 말/.test(X.panel().innerHTML), "창에 원문");
  eq(X.B.store["bdict.raw"], undefined, "브라우저에 보관 안 함");
  X.pclick("close"); await flush(); ok(X.panel().hidden, "닫음");
  eq(X.panel().innerHTML, "", "닫힌 창에서도 글을 비움"); eq(input.value,"대화2 글","원래 칸 보존");
});
t("화면: 원문과 교정문은 입력칸 외에 저장하지 않는다", async () => {
  const E = env(); await E.record(4); E.s.approve1(); await flush(); await E.reply(0,{text:"오늘 만나요"});
  E.s.approve2(); await flush(); await E.reply(1,{text:"오늘 만나요."}); E.s.close();
  eq(E.s.S.raw,"","원문 제거"); eq(E.s.S.fixed,"","교정문 제거"); eq(E.el.value,"오늘 만나요.","입력 보존");
});
t("화면: 기기 받아쓰기가 켜지면 GPT 녹음은 끝(승인 기다림 · 안 보냄) · 다른 칸 마이크는 새로 시작하지 않고 지금 창을 보임", async () => {
  const X = browser(), a = X.mkMic("v3-say"), b = X.mkMic("v7-say"); X.mkInput("v3-say", { "data-draft": "br.v3.1" }); X.mkInput("v7-say");
  X.click(a); await flush(); await flush(); await sleep(700);
  X.click(b); await flush(); eq(X.B.gum, 1, "다른 칸 단추로 새 녹음 안 함"); eq(a.attrs["aria-pressed"], "true", "녹음 그대로");
  X.W.dispatchEvent({ type: "brainy-device-dict-start" }); await flush(); await flush();
  ok(/OpenAI로 받아쓰기 — 승인할까요/.test(X.panel().innerHTML), "녹음 끝 → 승인 기다림"); eq(X.B.calls.length, 0, "안 보냄"); eq(a.attrs["aria-pressed"], "false", "단추 풀림");
});
t("화면: 칸 data-draft 가 바뀌면(같은 id 다른 연습) 안 넣음", async () => {
  const X = browser(), input = X.mkInput("v3-say", { "data-draft": "br.v3s.a" }), mic = X.mkMic("v3-say");
  X.click(mic); await flush(); await flush(); await sleep(850); X.click(mic); await flush(); await flush(); X.pclick("approve1"); await flush();
  input.attrs["data-draft"] = "br.v3s.b"; await X.reply({ text: "연습 a 답" }); eq(input.value, "", "연습 b 칸에 안 넣음"); ok(/화면이 바뀌어/.test(X.panel().innerHTML), "orphan");
});

/* ── 연결 (정적) ── */
t("연결: 머리말 · 받침(상태 1회 · 주인만 · 새로고침 미룸) · 입력 자리 · 기본 마이크", () => {
  const b = src("build.py"), sh = src("shim.js"), ch = src("src/brainy-chat.js"), hd = src("src/home-day.js"), ht = src("src/home-today.js"), hm = src("src/brainy-home.html"),
    br = src("src/br-v3.js"), wt = src("src/work-talk.js"), cw = src("src/cw-talk.js"), dj = src("src/dictation.js");
  ok(/DICT = \(root \/ "src\/dictation\.js"\)/.test(b) && b.includes("<script>{dict}</script>") && b.includes("dict=DICT"), "build.py 머리말");
  ok(/function dictInvoke\(body, signal\)/.test(sh) && sh.includes('sb.functions.invoke("brainy-dictation", o)') && /if \(!sb \|\| !uid\) return Promise\.reject/.test(sh), "shim 고정 함수 · 로그인만");
  ok((sh.match(/functions\.invoke/g) || []).length === 1, "shim 에 다른 서버 함수 부르기 없음");
  ok(sh.includes('dictInvoke({ action: "status" })') && /if \(uid === id\) dictCheck\(id\);/.test(sh) && /if \(dictFor === id\) return; dictFor = id;/.test(sh), "상태 확인: 주인 확인 뒤 · 계정마다 한 번");
  ok(sh.indexOf("if (uid === id) dictCheck(id)") > sh.indexOf('if (!o.data) { docs = {}; cacheDrop(); showGate("owner")'), "주인 아님이면 확인 안 함");
  ok(/dictation: dictInvoke,/.test(sh) && /dictationStatus: function \(\)/.test(sh) && sh.includes("brainy-dict-status"), "받침 API · 상태 알림");
  ok(/toDateString\(\) !== loadedDay && !dictBusy\(\)\) \{ location\.reload\(\)/.test(sh) && /if \(dictBusy\(\)\) \{ verAt = 0; return; \}/.test(sh), "받아쓰기 도는 중 새로고침 미룸");
  ok(!/setInterval\([^)]*dictCheck/.test(sh), "상태 확인 되풀이 없음");
  ok(ch.includes('data-gdict="bc-text" data-gdict-keep') && /!LOCAL && window\.BRAINY_DICT/.test(ch) && ch.includes('BRAINY_DICT.scope("bc-text"') && (ch.match(/bcConv\+\+/g) || []).length === 3, "대화창 단추 · 대화 번호");
  ok(hm.includes('id="chat-mic" data-gdict="chat-input" data-gdict-keep') && hm.includes('BRAINY_DICT.scope("chat-input", chatTok)') && hm.includes("new WeakMap()"), "홈 대화칸(업무 · 태스크 대화 같이)");
  ok(/grid-template-columns: auto minmax\(0, 1fr\) auto auto/.test(hm) && hm.includes("#chat-mic { grid-column: 3; width: 44px"), "홈 대화칸 자리(누를 곳 44px)");
  ok(wt.includes('data-gdict="wt-in" data-gdict-keep') && wt.includes('BRAINY_DICT.scope("wt-in"') && /g: \+\+tgen/.test(wt) && /t\.g = \+\+tgen/.test(wt), "같이 하기 칸 · 대화 번호");
  ok(cw.includes('data-gdict="talk-in" data-gdict-keep') && cw.includes('BRAINY_DICT.scope("talk-in"') && /g: \+\+talkGen/.test(cw) && /t\.g = \+\+talkGen/.test(cw), "팀 대화 칸 · 대화 번호");
  ok(hd.includes('data-gdict="day-input"') && hd.includes("brainy-dict-start") && hd.includes("brainy-device-dict-start") && /function dayGptOn\(\)/.test(hd), "오늘 하루: GPT 기본 · 동시 켜짐 막기");
  ok(/if \(!dayRec0 && dayGptOn\(\)\) \{ BRAINY_DICT\.begin\("day-input"\); return; \}/.test(hd), "위 「🎤 오늘 할 일 말하기」가 GPT 바로");
  const qm = hd.slice(hd.indexOf("function dayQuickMic"), hd.indexOf("function dayMicSay")); ok(!/daySay|dayMicSay/.test(qm.split("dayMicGo();")[0]), "GPT 길에 자동 정리 없음");
  ok(/data-gdict-for="day-input"/.test(ht) && /BRAINY_DICT\.pressed\("day-input"\)/.test(ht) && /■ 녹음 끝/.test(ht), "위 단추 녹음 중 모양");
  ok(br.includes('"data-v3dict": "v3-say"') && br.includes('data-gdict="${id}"') && br.includes("brainy-dict-start") && br.includes("brainy-device-dict-start") && /return on \? g \+ dev : dev \+ g;/.test(br), "큰바위: GPT 기본 · 기기는 따로 · 동시 켜짐 막기");
  ok(br.includes("function dictate(btn, id)") && hd.includes("function dayMicGo()"), "기기 받아쓰기 그대로 있음");
  ok(!/api\.openai\.com|api\.anthropic\.com|sk-|apikey|api_key/i.test(dj), "키 · 외부 주소 직접 부르기 없음");
  ok(!/<\/script/i.test(dj), "</script 없음(머리말에 그대로 끼움)");
  for (const [n, s] of [["dictation", dj], ["home-day", qm]]) ok(!/\.submit\(|requestSubmit|KeyboardEvent|key: ?"Enter"/.test(s), n + " 제출 부르기 없음");
  ok(!/sessionStorage|localStorage/.test(dj), "원문과 교정문 따로 저장 금지");
});

(async () => {
  for (const [name, fn] of tests) { try { await fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
  console.log(`\n${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})();
