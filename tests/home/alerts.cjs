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
  const s = A.split(DOC, {}); eq(s.fresh.map(x => x.id), ["launchd:c", "claude:b"], "새 결과 순서"); eq(s.quiet.map(x => x.id), ["launchd:a"], "잘 돈 것은 확인을 안 기다림"); eq(s.nBad, 2, "배지");
  eq(s.done.map(x => x.id).sort(), ["launchd:d", "x"], "확인할 것 없음");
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
  ok(/id="today-alerts"/.test(td) && /#today\/alerts/.test(td), "카드 · 주소");
  ok(/!S\.alReady/.test(td) && /S\.alMarks = prev/.test(td), "서버 읽기 전 쓰기 막음 · 실패 되돌림");
  ok(/marks\/alerts/.test(td) && /sync\/alerts/.test(bh) && /@include home-alerts\.js/.test(bh), "저장 · 받기 · include");
  ok(/맥에서 아직 안 올라왔어요/.test(td), "빈 안내");
});
console.log(`\n${pass}/${pass + fail} 통과`); process.exit(fail ? 1 : 0);
