#!/usr/bin/env node
/* 🔔 알림 · 예약 확인(src/home-alerts.js ALERTS) — 가상 예약 작업 이름만, 브라우저 · 바깥 연결 없음. 돌리기: node tests/home/alerts.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const A = require(path.join(ROOT, "src", "home-alerts.js"));
const src = (f) => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
const DOC = { items: [
  { id: "launchd:a", kind: "launchd", title: "가 백업", when: "매일 23:30", last: "2026-12-18T23:30:00+09:00", ok: "성공", note: "정상" },
  { id: "claude:b", kind: "claude", title: "나 아침", when: "매일 06:18", last: "2026-12-19T06:30:00+09:00", ok: "기다림", note: "답 기다림" },
  { id: "launchd:c", kind: "launchd", title: "다 정산", when: "매일 05:40", last: "2026-12-19T17:41:00+09:00", ok: "실패", note: "종료 코드 1" },
  { id: "launchd:d", kind: "launchd", title: "라 없음", when: "매일", last: "", ok: "모름", note: "" },
  { id: "launchd:c", title: "같은 id 둘째" }, null, { id: "", title: "id 없음" }, { id: "x", ok: "이상한 값" }
] };
t("1 norm — 틀린 줄 · 같은 id 버림 · 모르는 결과는 모름", () => {
  const L = A.norm(DOC); eq(L.map(x => x.id), ["launchd:a", "claude:b", "launchd:c", "launchd:d", "x"], "줄");
  eq(L[4].ok, "모름", "모르는 결과"); eq(A.norm(null), [], "빈 문서");
});
t("2 split — 실패 · 기다림이 위 · 실행 기록 없는 줄은 확인함 · 배지 수", () => {
  const s = A.split(DOC, {}); eq(s.fresh.map(x => x.id), ["launchd:c", "claude:b"], "새 결과 순서"); eq(s.quiet.map(x => x.id), ["x", "launchd:d", "launchd:a"], "확인을 기다리지 않는 줄"); eq(s.nBad, 2, "배지");
  eq(s.done.map(x => x.id).sort(), [], "아직 확인한 것 없음");
});
t("3 see — 그 실행 건만 확인 · 원래 문서 그대로 · 다음 실행이 오면 다시 새 결과", () => {
  const m0 = { seen: { "launchd:gone": "옛" } };
  const r = A.see(m0, DOC, ["launchd:c"]); ok(r.changed, "바뀜"); eq(r.doc.seen, { "launchd:c": "2026-12-19T17:41:00+09:00" }, "확인 · 없어진 줄 치움");
  eq(m0.seen, { "launchd:gone": "옛" }, "원래 문서가 바뀜");
  eq(A.split(DOC, r.doc).nBad, 1, "확인 뒤 배지");
  const next = { items: DOC.items.slice(0, 4).map(x => x.id === "launchd:c" ? Object.assign({}, x, { last: "2026-12-19T23:41:00+09:00" }) : x) };
  ok(A.split(next, r.doc).fresh.some(x => x.id === "launchd:c"), "다음 실행이 확인함으로 남음");
  ok(!A.see(r.doc, DOC, ["launchd:c"]).changed, "같은 것 다시 확인이 바뀜으로");
  ok(!A.see({}, DOC, ["모르는"]).changed, "모르는 id");
});
t("4 seeAll — 새 결과 전부 확인 → 새 결과 0", () => { const r = A.seeAll({}, DOC); eq(A.split(DOC, r.doc).fresh.length, 0, "남은 새 결과"); });
t("5 원본에 이어 붙인 자리(정적) — 카드 · 주소 · 읽은 뒤 쓰기 · 되돌림 · include", () => {
  const td = src("home-today.js"), bh = src("brainy-home.html");
  ok(/id="today-alerts"/.test(td) && /#today\/alerts/.test(td) && /#today\/confirm/.test(td), "카드 · 주소");
  ok(/!S\.alReady/.test(td) && /S\.alMarks = prev/.test(td), "서버 읽기 전 쓰기 막음 · 실패 되돌림");
  ok(/marks\/alerts/.test(td) && /sync\/alerts/.test(bh) && /@include home-alerts\.js/.test(bh), "저장 · 받기 · include");
  ok(/맥에서 아직 안 올라왔어요/.test(td), "빈 안내");
});

/* ---------- ✅ 확인 · 컨펌으로 넓힘(2026-12-19) — 바로가기 검사 · 묶음 · 한눈에 · T3 새 종류 글 ---------- */
t("6 safeGo — 홈 안 # · 같은 뿌리 / · 맥 로컬 127.0.0.1:포트만, 그 밖은 버림", () => {
  const g = (url, name) => A.safeGo({ name: name || "앱", url });
  eq(g("#notes/sug").href, "#notes/sug", "홈 안"); eq(g("#notes/sug").where, "home", "홈 안 종류");
  eq(g("/content-plan/?b=x#kw").href, "https://duchoi1011-wq.github.io/content-plan/?b=x#kw", "같은 뿌리");
  eq(g("http://127.0.0.1:4610/#templates").where, "mac", "맥 로컬"); ok(!!g("http://127.0.0.1:4610"), "포트만");
  ["javascript:alert(1)", "JavaScript:alert(1)", "https://evil.example/", "//evil.example/x", "/\\evil", "http://127.0.0.1.evil.example/", "http://127.0.0.1:80@evil.example/", "http://localhost:4610/", "data:text/html,x", "# a", "#a\"onmouseover=x", "/a b", "", "#a#b"]
    .forEach(u => ok(g(u) === null, "버려야 함: " + u));
  ok(A.safeGo(null) === null && A.safeGo({ url: 3 }) === null && A.safeGo("#x") === null, "모양 틀림");
  eq(A.safeGo({ url: "#x" }).name, "앱", "이름 없으면 앱"); ok(A.safeGo({ name: "가".repeat(80), url: "#x" }).name.length === 40, "이름 길이");
  const L = A.norm({ items: [{ id: "a", go: { name: "나쁜", url: "javascript:x" } }, { id: "b", go: { name: "좋은", url: "#notes/led" } }] });
  ok(L[0].go === null && L[1].go.href === "#notes/led", "norm 이 go 를 거름");
});
const DOC2 = { updatedAt: "2026-12-19T22:00:00+09:00", items: DOC.items.slice(0, 4).concat([
  { id: "hook:edit", kind: "hook", title: "가 고친 파일 검사", when: "파일을 고칠 때마다", last: "2026-12-19T20:00:00+09:00", ok: "실패", note: "오류 한 줄" },
  { id: "hook:cost", kind: "hook", title: "나 토큰 세기", when: "답을 끝낼 때마다", last: "", ok: "성공", note: "기록된 오류 없음" },
  { id: "t3:x", kind: "t3", title: "다 대화창 정리", when: "매일 23:20", last: "2026-12-19T23:20:00+09:00", ok: "성공", note: "" }
]) };
t("7 groups — 예약(launchd · claude · t3)과 후크(hook)로 나눔 · 묶음마다 새 결과 · 확인함", () => {
  const G = A.groups(DOC2, {});
  eq(G.sched.fresh.map(x => x.id), ["launchd:c", "claude:b"], "예약 새 결과");
  eq(G.sched.done.map(x => x.id), [], "예약 확인함"); eq(G.hook.fresh.map(x => x.id), ["hook:edit"], "후크 새 결과"); eq(G.hook.quiet.map(x => x.id), ["hook:cost"], "후크 확인함");
  eq(A.groupOf("hook"), "hook", "후크"); eq(A.groupOf("모르는"), "sched", "모르는 종류는 예약"); eq(A.kindLabel("hook"), "후크", "이름");
  const r = A.seeAll({}, DOC2, "hook"); eq(Object.keys(r.doc.seen), ["hook:edit"], "후크만 모두 확인");
  eq(A.groups(DOC2, r.doc).sched.fresh.length, 2, "예약은 그대로");
});
t("8 glance — 결산 대기 · 새 점검 · 예약 확인할 것 · 후크 오류 · 배지 = 실패 · 기다림 + 결산 대기 · 전부 0", () => {
  const g = A.glance(DOC2, {}, 2, 1);
  eq([g.ledger, g.reports, g.sched, g.hookErr, g.nBad, g.badge, g.zero], [2, 1, 2, 1, 3, 5, false], "수");
  const all = A.seeAll({}, DOC2), z = A.glance(DOC2, all.doc, 0, 0);
  eq([z.sched, z.hookErr, z.badge, z.zero], [0, 0, 0, true], "다 확인 · 결산 0 → 확인할 것 없음");
  eq(A.glance(null, null, -3, "x").zero, true, "빈 재료");
});
t("9 오래됨 — 맥이 본 시각 15분 · 결산 원장 30시간, 시각 없으면 경고 안 함", () => {
  const now = Date.parse("2026-12-19T22:00:00+09:00");
  ok(!A.staleMac("2026-12-19T21:50:00+09:00", now) && A.staleMac("2026-12-19T21:40:00+09:00", now), "맥 15분");
  ok(!A.staleLedger("2026-12-18T17:00:00+09:00", now) && A.staleLedger("2026-12-18T15:00:00+09:00", now), "원장 30시간");
  ok(!A.staleMac("", now) && !A.staleLedger(undefined, now) && A.ageMin("엉뚱", now) === null, "시각 없음");
});
/* home-t3.js 를 브라우저 없이 — 쓰는 도우미만 가짜로 두고 alert · settle 글을 만든다(태스크 쪽 함수는 안 부름) */
const vm = require("vm"), crypto = require("crypto");
function t3Box(extra) {
  const S = { prio: {}, alDoc: DOC2, ledger: { updatedAt: "2026-12-19T05:00:00+09:00", items: [{ n: 3, text: "가상 결산 항목 셋" }, { n: 4, text: "가상 결산 항목 넷" }] } };
  const ctx = vm.createContext(Object.assign({ S, ALERTS: A, esc: x => String(x), clip: (x, n) => String(x).length > n ? String(x).slice(0, n - 1) + "…" : String(x), noT: x => x, pad: n => String(n).padStart(2, "0"),
    ledgerOpen: () => S.ledger.items, repFresh: () => [{ kind: "daily", title: "가상 하루 결산 점검", date: "2026-12-19", status: "새로" }],
    navigator: { maxTouchPoints: 0, userAgent: "" }, matchMedia: () => ({ matches: false }), TextEncoder, crypto: { subtle: crypto.webcrypto.subtle } }, extra || {}));
  vm.runInContext(src("home-t3.js"), ctx);
  return ctx;
}
t("10 T3 alert — 이름 · 종류 · 주기 · 결과 · 할 일 · 볼 곳은 앱 글에만, 웹 글엔 id SHA-1 앞 10자와 찾는 방법만", () => {
  const C = t3Box(), it = C.t3ItemByKey("al:hook:edit"); ok(it && it.kind === "alert" && it.k === "al:hook:edit", "열쇠로 찾기");
  const P = C.t3Prompt(it);
  ["가 고친 파일 검사", "후크", "파일을 고칠 때마다", "실패", "오류 한 줄", "원인을 찾아 고치고", "settings.json", "hook-errors.log", "메모리.md", "alerts_app.py"].forEach(w => ok(P.includes(w), "앱 글에 없음: " + w));
  ok(!/태스크 노트\(status/.test(P), "태스크 노트 마무리 줄이 alert 에 남음");
  const key = crypto.createHash("sha1").update("hook:edit".normalize("NFC")).digest("hex").slice(0, 10), W = C.t3Short(it, key);
  ok(W.includes(key) && W.includes("alerts_app.py --find " + key), "찾기 번호 · 방법");
  ["가 고친 파일 검사", "hook:edit", "오류 한 줄", "동욱"].forEach(w => ok(!W.includes(w), "웹 글에 실림: " + w));
  const L = C.t3Prompt(C.t3ItemByKey("al:launchd:c")); ok(L.includes("LaunchAgents/c.plist") && L.includes("다 정산"), "launchd 볼 곳");
  ok(C.t3ItemByKey("al:없는것") === null, "없는 줄");
  eq(C.t3Label(it), "후크 · 가 고친 파일 검사", "이름표"); ok(/원인 찾아 고치고/.test(C.t3Sum(it)), "요약");
});
t("11 T3 settle — 결산 대기 목록 · 새 점검 · 원장 · 한 항목씩은 앱 글에만, 웹 글은 고정 문장", () => {
  const C = t3Box(), it = C.t3ItemByKey("st:ledger"); ok(it && it.kind === "settle", "열쇠");
  const P = C.t3Prompt(it);
  ["3번 가상 결산 항목 셋", "4번 가상 결산 항목 넷", "가상 하루 결산 점검", "결산 원장.md", "한 번에 한 항목씩", "동욱이 정한 것만"].forEach(w => ok(P.includes(w), "앱 글에 없음: " + w));
  const W = C.t3Short(it, "0123456789");
  ["가상 결산", "가상 하루", "동욱"].forEach(w => ok(!W.includes(w), "웹 글에 실림: " + w)); ok(W.includes("결산 원장.md") && W.includes("사용자가 정한 것만"), "고정 문장");
  eq(C.t3Label(it), "결산 정리", "이름표");
  /* 아주 긴 결산 대기 — 한도 안으로 줄이고 생략 수 · 규칙은 온전히 */
  C.S.ledger.items = Array.from({ length: 400 }, (_, i) => ({ n: i + 1, text: "가상 긴 결산 항목 " + "가".repeat(40) }));
  const Q = C.t3Prompt(it); ok(Q.length <= 7500 && /외 \d+개는 길이 한도로 생략 — 결산 원장 원문에서 확인해요/.test(Q) && Q.includes("동욱이 정한 것만"), "긴 목록 " + Q.length);
});
console.log(`\n${pass}/${pass + fail} 통과`); process.exit(fail ? 1 : 0);
