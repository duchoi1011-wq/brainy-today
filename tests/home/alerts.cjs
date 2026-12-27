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
t("5 확인 탭(정적) — 오늘 상단 탭 · 주소 · 옛 주소 · 읽은 뒤 쓰기 · 되돌림 · 요청 새 문서 · include", () => {
  const cf = src("home-confirm.js"), td = src("home-today.js"), bh = src("brainy-home.html");
  ok(/id="tab-confirm"/.test(td) && /id="tab-work-n"/.test(bh) && /cfLegacyHash\(\)/.test(bh), "프로젝트·제안 칸 줄 확인 · 하단 배지 · 옛 주소 처리");
  ok(/#today\/alerts/.test(cf) && /#today\/confirm/.test(cf) && /#confirm/.test(cf), "옛 주소 → #today/confirm");
  ok(/!S\.alReady/.test(cf) && /S\.alMarks = prev/.test(cf), "서버 읽기 전 쓰기 막음 · 실패 되돌림");
  ok(/marks\/alerts/.test(cf) && /sync\/alerts"/.test(bh) && /sync\/alerts-info/.test(bh) && /collection\("al\.req"\)/.test(bh), "저장 · 받기");
  ok(/@include home-alerts\.js/.test(bh) && /@include home-confirm\.js/.test(bh) && /@include home-confirm\.css/.test(bh), "include");
  ok(/collection\("al\.req"\)\.doc\("r"/.test(cf) && !/al\.req[^\n]*\.update\(/.test(cf), "요청은 새 문서만");
  ok(/confirmLine/.test(td) && /viewConfirm\(\)/.test(td) && !/id="today-alerts"/.test(td), "오늘 탭 통합 · 한 줄 안내");
  ok(/맥에서 아직 안 올라왔어요/.test(cf), "빈 안내");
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
/* ---------- ✅ 확인 탭(2026-12-20) — 자세히 글 · 단추 요청 ---------- */
const INFO = { items: { "launchd:c": { what: "  가상 정산을 정리해요  ", reason: "  빠진 기록을 막으려고 해요  ", fix: "로그를 봐요", src: "가상.log", does: "한 번 돌려요", why: "" }, "launchd:a": { what: 3 } },
  settle: { what: "결산 대기", reason: "하루를 정리하려고 해요", when: "매일 밤", fix: "원장을 봐요", src: "결산 원장.md" } };
t("12 infoOf · settleInfo — 글자만 · 다듬기 · 돌리기 설명은 run 줄만 · 없으면 빈 칸", () => {
  const c = A.infoOf({ id: "launchd:c", run: true }, INFO); eq([c.what, c.reason, c.fix, c.src, c.does], ["가상 정산을 정리해요", "빠진 기록을 막으려고 해요", "로그를 봐요", "가상.log", "한 번 돌려요"], "글");
  eq(A.infoOf({ id: "launchd:c", run: false }, INFO).does, "", "run 아니면 does 없음");
  eq(A.infoOf({ id: "launchd:a" }, INFO).what, "", "글자 아닌 값 버림"); eq(A.infoOf({ id: "없음" }, null).what, "", "info 없음");
  ok(A.infoOf({ id: "launchd:c" }, { items: { "launchd:c": { what: "가".repeat(900) } } }).what.length === 400, "길이 한도");
  eq(A.settleInfo(INFO).src, "결산 원장.md", "결산"); eq(A.settleInfo(INFO).reason, "하루를 정리하려고 해요", "결산 왜 하나"); eq(A.settleInfo({ settle: "x" }).what, "", "모양 틀림");
});
const NOW = Date.parse("2026-12-20T10:00:00Z"), ago = m => new Date(NOW - m * 60000).toISOString();
t("13 reqNorm — 두 가지 action 만 · 모르는 상태는 대기 · 최근 순", () => {
  const R = A.reqNorm([{ id: "r1", action: "run", item: "launchd:c", at: ago(5), status: "끝" }, { id: "r2", action: "refresh", at: ago(1), status: "이상" }, { id: "r3", action: "rm -rf", at: ago(0) }, null, { action: "run" }]);
  eq(R.map(r => r.id), ["r2", "r1"], "거름 · 순서"); eq(R[0].status, "대기", "모르는 상태"); eq(A.reqNorm("x"), [], "배열 아님");
});
t("14 canRefresh · canRun — 대기 중 겹침 막음 · 허락 안 된 줄 · 도는 중 · 10분 안 다시 돌림 막음", () => {
  ok(A.canRefresh([], NOW).ok, "요청 없음");
  ok(!A.canRefresh(A.reqNorm([{ id: "a", action: "refresh", at: ago(0.5), status: "대기" }]), NOW).ok, "1분 안 대기");
  ok(A.canRefresh(A.reqNorm([{ id: "a", action: "refresh", at: ago(2), status: "대기" }]), NOW).ok, "1분 넘으면 다시");
  const x = { id: "launchd:c", run: true, ok: "실패" };
  ok(!A.canRun({ id: "launchd:a" }, [], NOW).ok && /바로 돌리지 않는/.test(A.canRun({ id: "launchd:a" }, [], NOW).why), "run 아님");
  ok(!A.canRun(Object.assign({}, x, { ok: "도는 중" }), [], NOW).ok, "도는 중");
  ok(A.canRun(x, [], NOW).ok, "돌릴 수 있음");
  ok(!A.canRun(x, A.reqNorm([{ id: "a", action: "run", item: "launchd:c", at: ago(3), status: "대기" }]), NOW).ok, "대기 중");
  ok(A.canRun(x, A.reqNorm([{ id: "a", action: "run", item: "launchd:c", at: ago(20), status: "대기" }]), NOW).ok, "15분 지난 대기는 맥이 버림 → 다시");
  ok(!A.canRun(x, A.reqNorm([{ id: "a", action: "run", item: "launchd:c", at: ago(5), status: "시작함" }]), NOW).ok, "10분 안 시작함");
  ok(A.canRun(x, A.reqNorm([{ id: "a", action: "run", item: "launchd:x", at: ago(1), status: "대기" }]), NOW).ok, "다른 줄 요청은 상관없음");
});
t("15 newReq · reqLine — 새 문서 모양 · 사람 말 · 3분 넘게 대기면 경고", () => {
  eq(A.newReq("run", "launchd:c", NOW), { action: "run", item: "launchd:c", at: new Date(NOW).toISOString(), status: "대기", from: "home" }, "run");
  eq(A.newReq("refresh", "무시", NOW).item, "", "refresh 는 item 없음"); ok(A.newReq("shell", "x", NOW) === null, "모르는 action");
  eq(A.reqLine({ action: "refresh", status: "대기", at: ago(1) }, NOW).tone, "wait", "방금");
  const late = A.reqLine({ action: "run", status: "대기", at: ago(4) }, NOW); ok(late.tone === "bad" && /아직 안 받았어요/.test(late.t), "늦음");
  const b = A.reqLine({ action: "run", status: "막힘", result: "허락 안 된 작업" }, NOW); ok(b.tone === "bad" && /안 했어요: 허락 안 된 작업/.test(b.t), "막힘");
  ok(/시작했어요/.test(A.reqLine({ action: "run", status: "시작함", result: "x" }, NOW).t), "시작함");
});
t("16 counts — 예약 · 후크 전체 수와 새 결과 수", () => { eq(A.counts(DOC2, {}), { sched: 5, hook: 2, schedFresh: 2, hookFresh: 1 }, "수"); eq(A.counts(null, null), { sched: 0, hook: 0, schedFresh: 0, hookFresh: 0 }, "빈"); });
t("17 T3 ask — 질문 · 그 줄 맥락은 앱 글에만 · 답만 하고 고치지 않음 · 웹 글엔 질문 없음 · 빈 질문은 안 엶", () => {
  const C = t3Box(); C.S.alInfo = INFO; C.S.cfQ = { "hook:edit": "가상 질문 왜 실패했어?", "launchd:c": "가상 질문 왜 있어야 돼?" };
  const it = C.t3ItemByKey("aq:hook:edit"); ok(it && it.kind === "ask", "열쇠");
  const P = C.t3Prompt(it); ["가상 질문 왜 실패했어?", "가 고친 파일 검사", "오류 한 줄"].forEach(w => ok(P.includes(w), "앱 글에 없음: " + w));
  const P2 = C.t3Prompt(C.t3ItemByKey("aq:launchd:c")); ok(P2.includes("- 왜 하는지: 빠진 기록을 막으려고 해요"), "질문 맥락에 왜 하는지 포함");
  ok(/질문에 답만 해요/.test(P) && /고치기 · 다시 돌리기 · 설정 바꾸기[^\n]*하지 않아요/.test(P), "답만 규칙");
  ok(/고치기 · 다시 돌리기[^\n]*하지 않아요/.test(C.t3Short(it, "0123456789")), "웹 글도 답만 규칙");
  const W = C.t3Short(it, "0123456789"); ["가상 질문", "가 고친 파일 검사", "동욱"].forEach(w => ok(!W.includes(w), "웹 글에 실림: " + w));
  const all = C.t3ItemByKey("aq:all"); C.S.cfQ.all = "가상 전체 질문"; ok(all && C.t3Prompt(all).includes("가상 전체 질문") && C.t3Prompt(all).includes("다 정산"), "전체 묻기 맥락");
  const st = C.t3ItemByKey("aq:settle"); C.S.cfQ.settle = "가상 결산 질문"; ok(st && C.t3Prompt(st).includes("가상 결산 항목 셋"), "결산 묻기 맥락");
});
t("18 상태 다시 받기 1분에 한 번 — 맥이 끝낸 요청도 1분 안이면 막고, 다시 누를 때(until)를 준다", () => {
  const done = A.canRefresh(A.reqNorm([{ id: "a", action: "refresh", at: ago(0.4), status: "끝", doneAt: ago(0.3) }]), NOW);
  ok(!done.ok && /1분에 한 번/.test(done.why) && done.until === NOW - 0.4 * 60000 + 60000, "끝난 뒤 1분 안: " + JSON.stringify(done));
  ok(!A.canRefresh(A.reqNorm([{ id: "a", action: "refresh", at: ago(0.2), status: "막힘" }]), NOW).ok, "맥이 막은 것도 1분 안이면 막음");
  ok(A.canRefresh(A.reqNorm([{ id: "a", action: "refresh", at: ago(1.1), status: "끝" }]), NOW).ok, "1분 지나면 다시");
  ok(A.canRefresh(A.reqNorm([{ id: "a", action: "refresh", at: new Date(NOW + 120000).toISOString(), status: "끝" }]), NOW).ok, "시계가 앞선 요청에 영영 막히지 않음");
});
t("19 시각 이름 — 맥 예약은 「로그 바뀐 시각」(옛 판 lastSrc 없어도) · 후크는 「마지막 오류」 · 그 밖은 「마지막 실행」 · 목록 · 자세히 · 질문 글 모두", () => {
  const L = A.norm({ items: [{ id: "launchd:a", kind: "launchd", last: "2026-12-19T23:30:00+09:00", lastSrc: "log" }, { id: "launchd:b", kind: "launchd", last: "2026-12-19T23:30:00+09:00" }, { id: "hook:h", kind: "hook" }, { id: "claude:c", kind: "claude" }, { id: "t3:d", kind: "t3", lastSrc: "이상" }] });
  eq(L.map(A.lastLabel), ["로그 바뀐 시각", "로그 바뀐 시각", "마지막 오류", "마지막 실행", "마지막 실행"], "이름");
  eq(L[0].lastSrc, "log", "lastSrc 유지"); eq(L[4].lastSrc, "", "모르는 값 버림");
  const C = t3Box(), it = C.t3ItemByKey("al:launchd:c"), P = C.t3Prompt(it);
  ok(/로그 바뀐 시각: 12\/19 17:41 \(한국 시각\) — 로그 파일이 바뀐 시각이라 실제 실행 시각과 다를 수 있어요/.test(P) && !/마지막 실행:/.test(P), "고치기 글: " + P.split("\n").filter(l => /시각|실행/.test(l)).join(" / "));
  C.S.cfQ = { "launchd:c": "가상 질문", all: "가상 전체" };
  const Q = C.t3Prompt(C.t3ItemByKey("aq:launchd:c")); ok(/- 로그 바뀐 시각: 12\/19 17:41/.test(Q) && !/마지막 실행/.test(Q), "질문 글");
  const W = C.t3Prompt(C.t3ItemByKey("aq:all")); ok(/다 정산 · 로그 바뀐 시각 12\/19 17:41/.test(W) && /나 아침 · 마지막 실행 12\/19 06:30/.test(W), "전체 질문 목록");
  const H = C.t3Prompt(C.t3ItemByKey("al:hook:edit")); ok(/마지막 오류: /.test(H) && !/마지막 실행:/.test(H), "후크는 마지막 오류");
  ok(/로그 바뀐 시각/.test(C.t3Sum(it)) && !/마지막 실행/.test(C.t3Sum(it)), "요약 칸");
});
t("20 질문 바뀜 — 확인한 글과 다르면 링크 · 글 복사 없음(t3Go 가 다시 확인만), 같은 글로 되돌려도 「바뀜」 표시면 다시 확인", () => {
  const C = t3Box(); C.S.cfQ = { "hook:edit": "가상 질문 하나" };
  const it = C.t3ItemByKey("aq:hook:edit"); C.S.t3Hash[it.k] = "a1b2c3d4e5"; C.t3Show(it); C.S.t3Hash[it.k] = "a1b2c3d4e5";
  ok(C.t3IsOk(it) && /t3code:/.test(C.t3Go(it)), "확인 뒤 링크");
  C.S.cfQ["hook:edit"] = "가상 질문 둘";
  const g = C.t3Go(it); ok(!C.t3IsOk(it) && !/href=/.test(g) && !/t3copyone/.test(g) && /바뀐 내용 확인/.test(g), "바뀐 뒤: " + g);
  C.S.t3Seen[it.k] = "\u0000질문이 바뀜"; C.S.cfQ["hook:edit"] = "가상 질문 하나";
  ok(!C.t3IsOk(it) && /바뀐 내용 확인/.test(C.t3Go(it)), "원래 글로 되돌려도 다시 확인 전엔 못 넘김");
  C.t3Show(it); ok(C.t3IsOk(it) && /t3code:/.test(C.t3Go(it)), "다시 확인하면 새 글로 링크");
});
t("21 ⏰ 훅·예약 판(2026-12-27) — 정상까지 전부 · 문제 → 모름 → 도는 중 → 성공 · 종류 차례 · 거르기 · 수", () => {
  const D = { items: [
    { id: "h1", kind: "hook", title: "후크 정상", ok: "성공" }, { id: "l1", kind: "launchd", title: "맥 정상", ok: "성공", when: "매일 07:00" },
    { id: "c1", kind: "claude", title: "클로드 실패", ok: "실패" }, { id: "t1", kind: "t3", title: "T3 모름" }, { id: "h2", kind: "hook", title: "후크 오류", ok: "실패" }, { id: "l2", kind: "launchd", title: "맥 도는 중", ok: "도는 중" } ] };
  const B = A.board(D, {});
  eq(B.list.map(x => x.id).join(), "c1,h2,t1,l2,l1,h1", "순서");
  eq(JSON.stringify(B.n), JSON.stringify({ all: 6, sched: 4, hook: 2, bad: 2, ok: 2, run: 1, unk: 1 }), "수");
  eq(A.board(D, { kind: "hook" }).list.map(x => x.id).join(), "h2,h1", "후크만");
  eq(A.board(D, { bad: true }).list.map(x => x.id).join(), "c1,h2", "문제만");
  eq(A.board(null, {}).list.length, 0, "빈 판");
  const cf = src("home-confirm.js"), td = src("home-today.js");
  ok(/function viewAuto\(\)/.test(cf) && /cfRow\(x, seen\)/.test(cf) && /tv === "auto"\) return h0 \+ viewAuto\(\)/.test(td), "훅·예약 칸이 확인 칸 줄(자세히 · 돌리기)을 그대로 씀");
  ok(/\(\?:confirm\|auto\)/.test(cf), "#today/auto/<줄> 펼침 주소");
});
console.log(`\n${pass}/${pass + fail} 통과`); process.exit(fail ? 1 : 0);
