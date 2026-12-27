#!/usr/bin/env node
/* 🛰 결재 한 장(src/home-ops-ask.js + home-ops.js ask 칸) — 꾸민 자료만 · 바깥 연결 없음. 돌리기: node tests/home/ops-ask.cjs
   지키는 것: 맥락이 확인된 단계만 승인 · 대본 컨펌 전엔 뒤 단계의 물음/승인/수정 지시 없음 · 소속과 이어진 까닭이 물음보다 먼저 · 단추 둘 */
"use strict";
const path = require("path"), fs = require("fs"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), src = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), O = require(path.join(ROOT, "src", "home-ops.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
const NOW = 1767000000000, BASE = "https://example.test/brainy/home/index.html#today/ops";
const DECIDE = { v: 1, kind: "decide", ok: true, code: "", why: "", n: 2, of: 4, look: "가상 안내문 초안", body: ["첫 줄 내용", "둘째 줄 내용"], q: "이 안내문으로 정할까요?", rec: "이대로 — 가상 까닭", then: "다음 단계 「가상 인쇄 목록」을 준비해요",
  prev: { how: "step", title: "가상 문구 모으기" }, made: { date: "2026-01-05", text: "가상 회의에서 남은 일을 옮김" } };
const SCRIPT = { v: 1, kind: "script", ok: false, code: "script", why: "대본부터 정할 차례예요 — 「가상 대본」", n: 1, of: 3, look: "「가상 대본」 대본", body: ["가상 장면 하나 → 가상 장면 둘"], q: "이 대본대로 진행할까요?", rec: "", then: "그다음 단계를 대본에 맞춰 준비해요", prev: null, made: null, src: "가상 대본 원문 <b>줄</b>" };
const it = (id, state, x) => Object.assign({ id, title: "가상 일 " + id, project: "가상 프로젝트", mission: "가상 미션", kind: "task", state, step: "가상 지금 단계", reason: "", href: "", rev: "r1", summary: "", text: "", updatedAt: NOW - 60000, context: { why: "가상 이유 한 줄" } }, x || {});
const board = (items) => O.norm({ version: 1, updatedAt: NOW, caps: ["ask", "itemPause"], items }, BASE);
const can = (B, a, id, note) => O.can(a, O.itemOf(B, id), B, [], NOW, note);
function view(items) {
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const mm = () => ({ matches: false, addEventListener() {} }), puts = [];
  const ctx = vm.createContext({ OPS: O, OPSL: require(path.join(ROOT, "src/home-ops-lane.js")), OPLN: require(path.join(ROOT, "src/home-ops-learn.js")), OPSM: require(path.join(ROOT, "src/home-ops-mission.js")), S: { tab: "today", db: {}, readOnly: false, thOpen: {} }, esc, console, Date, Math, JSON, String, Object, Array, Number, URL, encodeURIComponent, decodeURIComponent,
    lsGet: () => null, lsPut() {}, tdCur: () => "ops", render() {}, softRender() {}, grow() {}, lastHash: "", tasksAll: () => [], tkey: s => s, twLive: () => null, opsWorkTarget: (x) => x.workHref ? { href: "/content-plan/?b=x&sc=y#script", label: "대본 바로 열기" } : null,
    foldHtml: (k, h, b, o) => '<div class="fold' + (o && o.open ? " open" : "") + '" data-k="' + k + '">' + h + b + "</div>", location: { href: BASE, hash: "#today/ops", pathname: "/brainy/home/index.html", search: "" }, history: { replaceState() {} }, navigator: { onLine: true }, setInterval() {}, setTimeout() {}, clearTimeout() {},
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" }, matchMedia: mm, window: { addEventListener() {}, matchMedia: mm, BRAINY: { put: (p, d) => { puts.push(d); return Promise.resolve(); }, read: () => Promise.resolve(null), fetch: () => Promise.resolve(null) } } });
  vm.runInContext(src("src/home-ops-ask.js") + "\n" + src("src/home-ops-view.js") + "\n;this.__v = { opsDetail, opsSetBoard, opsSend, opsReviseBox };", ctx);
  ctx.__v.opsSetBoard({ version: 1, updatedAt: NOW, caps: ["ask"], items }); ctx.S.opsRead = ctx.S.opsCmdRead = true; ctx.S.opsCmds = ctx.S.opsCmds || {};
  return { d: (id) => ctx.__v.opsDetail(O.itemOf(ctx.S.ops, id), NOW), send: (a, id) => ctx.__v.opsSend(a, id), box: (id, o) => ctx.__v.opsReviseBox(O.itemOf(ctx.S.ops, id), true, false, false, NOW, o), S: ctx.S, puts };
}
const order = (h, list) => { const at = list.map(s => h.indexOf(s)); ok(at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), "차례 " + JSON.stringify(list.map((s, i) => [s, at[i]]))); };

t("1 읽기 — 꼴이 틀리면 맥락 없음(null) · 빠진 칸이 있는 결정은 승인 불가 · 대본은 언제나 승인 불가", () => {
  for (const bad of [null, "x", [], {}, { v: 2, kind: "decide" }, { v: 1, kind: "constructor" }, { v: 1, kind: "모름" }]) eq(O.askNorm(bad), null, "버림");
  ok(O.askNorm(DECIDE).ok, "온전한 카드");
  for (const k of ["look", "q", "rec"]) { const a = O.askNorm(Object.assign({}, DECIDE, { [k]: "" })); ok(!a.ok && a.code === "card" && a.why, k + " 빠짐"); }
  ok(!O.askNorm(Object.assign({}, DECIDE, { body: [] })).ok, "내용 빠짐"); ok(!O.askNorm(Object.assign({}, DECIDE, { ok: "true" })).ok, "ok 는 참일 때만");
  ok(!O.askNorm(Object.assign({}, SCRIPT, { ok: true })).ok, "대본 카드는 ok 를 믿지 않음"); eq(O.askNorm(Object.assign({}, DECIDE, { src: "x" })).src, "", "원문은 대본 카드만");
  eq(O.askNorm(Object.assign({}, DECIDE, { body: ["1", "2", "3", "4"] })).body.length, 3, "내용 세 줄까지");
  ok(O.norm({ version: 1, caps: ["ask"], items: [] }).caps.ask, "판이 아는 동작");
});
t("2 승인 관문 — 맥락이 확인된 것만 · 없는 판 · 막힌 카드는 까닭과 함께 막음", () => {
  const B = board([it("good", "review", { ask: DECIDE }), it("none", "review"), it("stale", "review", { ask: Object.assign({}, DECIDE, { ok: false, code: "stale", why: "원본이 바뀌었어요" }) })]);
  ok(can(B, "accept", "good").ok, "승인 가능"); ok(!can(B, "accept", "none").ok && /맥락/.test(can(B, "accept", "none").why), "카드 없음"); eq(can(B, "accept", "stale"), { ok: false, why: "원본이 바뀌었어요" }, "까닭 그대로");
  const old = O.norm({ version: 1, updatedAt: NOW, items: [it("x", "review")] }, BASE); ok(!can(old, "accept", "x").ok && /옛 판/.test(can(old, "accept", "x").why), "옛 실행기");
  ok(can(B, "revise", "stale", "고쳐 주세요").ok && can(old, "revise", "x", "고쳐 주세요").ok, "고칠 점은 보낼 수 있음");
});
t("3 대본 컨펌 전 — 상태가 무엇이든 승인 · 수정 지시 · 다시 시도를 모두 막음", () => {
  for (const st of ["waiting", "review", "blocked", "error"]) { const B = board([it("s", st, { ask: SCRIPT })]); for (const a of ["accept", "revise", "retry"]) ok(!can(B, a, "s", "글").ok, st + " " + a); }
  const V = view([it("s", "review", { ask: SCRIPT })]); V.S.opsDraft = { s: { t: "뒤 단계 지시", rev: "r1" } }; for (const a of ["accept", "revise"]) V.send(a, "s"); eq(V.puts, [], "보낸 명령 없음"); ok(/대본부터/.test(V.S.opsMsg.s.t), "까닭");
  ok(!/<textarea|data-a="revise"/.test(V.box("s", { fid: "ops-cn-" })) && /그대로 있어요/.test(V.box("s", { fid: "ops-cn-" })), "대화창 넘기기 칸도 막고 쓰던 글은 남김");
});
t("4 화면 — 소속 → 왜 이어졌나 → 볼 것 · 내용 · 물음 · 추천 · 승인하면 → 단추 둘 → 실제 자료", () => {
  const h = view([it("a", "review", { ask: DECIDE, text: "가상 실제 자료 본문", summary: "요약" })]).d("a");
  order(h, ["<dt>프로젝트</dt>", "<dt>미션</dt>", "가상 일 a</b></dd>", "2 / 4", "왜 이어졌나요", "앞서 승인한 「가상 문구 모으기」", "1월 5일 · 가상 회의", "가상 이유 한 줄", "<dt>볼 것</dt>", "<dt>내용</dt>", "첫 줄 내용", "<dt>물음</dt>", "<dt>추천</dt>", "<dt>승인하면</dt>", "✓ 이 단계만 승인", "✎ 고칠 점 말하기", "태스크 완료는 아니에요", "가상 실제 자료 본문"]);
  eq((h.match(/data-a="accept"/g) || []).length, 1, "승인 하나"); ok(!/data-a="accept"[^>]*disabled/.test(h), "켜짐"); ok(/class="fold open" data-k="opsText:a"/.test(h), "자료는 펼쳐 둠"); eq((h.match(/data-act="opsfix"/g) || []).length, 1, "고칠 점 하나");
});
t("5 화면(대본) — 대본 여는 단추 하나 · 원문 · 뒤 단계 물음 · 승인 · 지시 칸 없음", () => {
  const V = view([it("s", "waiting", { ask: SCRIPT, workHref: "x", step: "친구와 찍을지 혼자 찍을지 정한다", text: "뒤 단계 옛 초안", flow: { kind: "direction", why: "대본부터" } }), it("n", "waiting", { ask: SCRIPT })]), h = V.d("s");
  order(h, ["<dt>프로젝트</dt>", "대본 정하기", "대본부터 정해 주세요", "<dt>볼 것</dt>", "이 대본대로 진행할까요?", "대본 열고 정하기", "가상 대본 원문 &lt;b&gt;"]);
  ok(/class="btn primary[^"]*" href="\/content-plan\/\?b=x&amp;sc=y#script"/.test(h), "대본 주소"); ok(!/data-a="(accept|revise|retry)"|data-act="opsfix"|<textarea|찍을지|옛 초안/.test(h), "뒤 단계 없음"); ok(/대본을 여는 주소가 없어요/.test(V.d("n")), "주소 없으면 말함");
});
t("6 화면 — 아직 결재가 아니면 까닭만 · 직접 할 일 · 앞일 대기는 예전 칸 · 카드 없는 검토는 승인 단추 없음", () => {
  const no = Object.assign({}, DECIDE, { ok: false, code: "stale", why: "가상 원본이 바뀌었어요", look: "", body: [], q: "", rec: "", then: "" }), use = Object.assign({}, DECIDE, { kind: "use", rec: "" });
  const V = view([it("no", "review", { ask: no, text: "초안", flow: { kind: "wait", why: "정리 중" } }), it("hu", "review", { ask: use, flow: { kind: "human", why: "직접" } }), it("dep", "review", { ask: Object.assign({}, use, { ok: false, code: "dep", why: "앞일" }), flow: { kind: "wait", why: "앞일" } }), it("old", "review", { text: "초안" }), it("nw", "review", { ask: Object.assign({}, use, { prev: null, made: null }), context: { why: "https://example.test/x" } })]);
  const h = V.d("no"); ok(/아직 결재로 올리지 않았어요/.test(h) && /가상 원본이 바뀌었어요/.test(h) && !/data-a="accept"|<dt>물음<\/dt>/.test(h), "까닭만");
  ok(/지금 할 일/.test(V.d("hu")) && /<dt>프로젝트<\/dt>/.test(V.d("hu")) && !/ops-ask-c/.test(V.d("hu")), "직접 할 일"); ok(!/data-a="accept"|ops-ask-c/.test(V.d("dep")), "앞일 대기");
  ok(!/data-a="accept"/.test(V.d("old")) && /승인 단추를 두지 않았어요/.test(V.d("old")), "카드 없음"); ok(/기록 없음/.test(V.d("nw")) && !/example\.test\/x<\/li>/.test(V.d("nw")), "주소뿐인 이유는 이유로 보지 않음");
});
t("7 칸 — 올리지 않은 결재는 「내 결정」에 없음 · 대본은 내 결정", () => {
  const L = require(path.join(ROOT, "src/home-ops-lane.js")), B = board([it("x", "review", { ask: Object.assign({}, DECIDE, { ok: false, code: "context", why: "이유 없음" }), reason: "후속 1단계까지 · 동욱 결정이 걸린 단계", step: "가상 방식을 정한다" }), it("s", "waiting", { ask: SCRIPT, flow: { kind: "direction", why: "대본부터" } }), it("d", "review", { ask: DECIDE, flow: { kind: "direction", why: "정하기" } })]);
  eq(["x", "s", "d"].map(i => L.lane(O.itemOf(B, i)).lane), ["ref", "decide", "decide"], "자리");
});
t("8 연결 — 조립 차례(ask 가 view 보다 먼저)", () => { const h = src("src/brainy-home.html"); ok(h.indexOf("/*@include home-ops-ask.js*/") > 0 && h.indexOf("/*@include home-ops-ask.js*/") < h.indexOf("/*@include home-ops-view.js*/"), "include"); });
console.log("\n" + pass + "/" + (pass + fail) + " 통과"); process.exit(fail ? 1 : 0);
