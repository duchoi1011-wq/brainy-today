#!/usr/bin/env node
/* 🔄 처리함(src/task-settle.js TSET) 회귀 — 꾸민 자료만, 브라우저 · 바깥 연결 없음.
   1 무엇을 맞출까: 기준 다 체크 → 완료 · 일부 체크 + 할일 → 진행 · 끝 · 기준 없음 · 남은 기준은 완료 아님
   2 막기: 보류 · 결재 대기(업무 판 review · running · ask) · 잠긴 광고 과 — 단추 없이 까닭만(진행은 업무 판이 막지 않음)
   3 보낼 문서 꼴 = 맥 task_sync.py 계약(kind settle · expect{status, crit} · steps 늘 비움(반영 전 체크를 베끼지 않음) · synced:false)
   4 화면 상태: 보내는 중 · 대조 중 · 3분 넘음(맥 소식 없음 / 있음) · 됨 · 이미 그 상태 · 멈춤(까닭) · 보내기 실패 · 옛 결과는 안 믿음
   5 다른 앱 반영 대기가 15분 넘으면 까닭(맥이 적은 「노트 없음」 먼저)
   6 조립한 홈에 TSET · 처리함 단추 · 맞출 일 칸이 들어 있음(정적 확인)
   7 (검수 뒤) 반영 전 체크 · 상태 → 기다림 · 보관 노트 막음 · 업무판 결재 대기(review · running · ask · flow 내 결정)와 못 읽음 — 이름 정확히
   8 (검수 뒤) 누른 동작과 다시 셈한 동작이 다르면 안 보냄(진행 → 완료 절대) · 맞춘 뒤 옛 사본이면 기다림 · 「방금 맞춤」은 같은 동작만
   돌리기: python3 build.py && node tests/home/settle-task.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const T = require(path.join(ROOT, "src", "task-settle.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
const NOW = Date.parse("2026-12-28T14:00:00Z"), iso = (msAgo) => new Date(NOW - msAgo).toISOString();

t("1 기준 다 체크 + 할일 → 완료, 일부 + 할일 → 진행, 일부 + 진행 · 끝 · 기준 없음 → 없음", () => {
  eq(T.plan({ st: "todo", raw: "할일", n: 3, N: 3 }).op, "완료", "3/3");
  ok(/3\/3 다 체크 · 상태는 아직 「할일」/.test(T.plan({ st: "todo", raw: "할일", n: 3, N: 3 }).why), "까닭 글");
  eq(T.plan({ st: "doing", raw: "진행", n: 2, N: 2 }).op, "완료", "진행 중 2/2");
  eq(T.plan({ st: "todo", raw: "할일", n: 1, N: 3 }).op, "진행", "1/3 할일");
  eq(T.plan({ st: "doing", raw: "진행", n: 1, N: 3 }).op, "", "1/3 진행 — 이미 맞음");
  eq(T.plan({ st: "done", raw: "완료", n: 3, N: 3 }).op, "", "끝");
  eq(T.plan({ st: "todo", raw: "할일", n: 0, N: 0 }).op, "", "기준 없음은 판단 안 함");
  eq(T.plan({ st: "todo", raw: "할일", n: 0, N: 2 }).op, "", "아무것도 안 함");
});

t("2 보류 · 결재 대기 · 잠긴 과 — 단추 없이 까닭(진행은 업무 판이 안 막음)", () => {
  const h = T.plan({ st: "hold", raw: "보류", n: 2, N: 2 });
  ok(!h.op && /보류/.test(h.stop), "보류 " + JSON.stringify(h));
  eq(T.plan({ st: "hold", raw: "보류", n: 0, N: 2 }), { op: "", why: "완료 기준 0/2 — 맞출 게 없어요", stop: "" }, "보류인데 맞출 것도 없으면 조용히");
  for (const ops of [{ state: "review" }, { state: "running" }, { state: "blocked", ask: { kind: "decide" } }]) {
    const r = T.plan({ st: "todo", raw: "할일", n: 2, N: 2, ops });
    ok(!r.op && /결재 대기/.test(r.stop), "업무 판 " + JSON.stringify(ops) + " → " + JSON.stringify(r));
  }
  eq(T.plan({ st: "todo", raw: "할일", n: 2, N: 2, ops: { state: "ready" } }).op, "완료", "시작 대기는 막지 않음");
  eq(T.plan({ st: "todo", raw: "할일", n: 1, N: 2, ops: { state: "review" } }).op, "진행", "진행은 막지 않음");
  const b = T.plan({ st: "todo", raw: "할일", n: 2, N: 2, block: "광고 과 잠김" });
  ok(!b.op && b.stop === "광고 과 잠김", "잠긴 과");
});

t("3 보낼 문서 꼴 — 맥 task_sync 계약", () => {
  const d = T.doc({ task: "모솔 편집", raw: "할일", op: "완료", N: 3, why: "완료 기준 3/3", steps: [0, "2"], at: "2026-12-28T14:00:00.000Z" });
  eq(Object.keys(d).sort(), ["expect", "from", "kind", "log", "status", "steps", "synced", "task", "updatedAt"], "칸");
  eq([d.task, d.kind, d.status, d.synced, d.updatedAt], ["모솔 편집", "settle", "완료", false, "2026-12-28T14:00:00.000Z"], "값");
  eq(d.expect, { status: "할일", crit: 3 }, "읽은 상태 + 칸 수");
  eq(d.steps, {}, "반영 전 체크는 넘겨도 안 실음");
  ok(/^처리함 — 완료 기준 3\/3 → 「완료」$/.test(d.log[0].text) && d.log[0].at === d.updatedAt, "로그 한 줄");
  eq(T.doc({ task: "a", raw: "할일", op: "진행", N: 3, why: "x" }).expect, { status: "할일", crit: 3 }, "진행도 칸 수 대조");
  eq(T.idOf("모솔 편집"), T.idOf("모솔 편집"), "같은 태스크 같은 문서");
  ok(T.idOf("a") !== T.idOf("b") && /^st[0-9a-z]+$/.test(T.idOf("a")), "문서 번호 꼴");
});

t("4 화면 상태", () => {
  const sent = { kind: "settle", status: "완료", synced: false, updatedAt: iso(30000) };
  eq(T.state(null, { state: "send", at: "" }, NOW, iso(60000)).k, "send", "보내는 중");
  eq(T.state(null, { state: "fail", err: "permission-denied" }, NOW).k, "fail", "보내기 실패");
  ok(T.state(null, { state: "fail", err: "permission-denied" }, NOW).retry, "실패는 다시");
  eq(T.state(sent, { state: "sent", at: sent.updatedAt }, NOW, iso(60000)).k, "wait", "대조 중");
  const late = T.state(Object.assign({}, sent, { updatedAt: iso(5 * 60000) }), null, NOW, iso(60000));
  ok(late.k === "late" && /맥은 돌고 있어요/.test(late.tx) && late.retry, "늦음 · 맥은 삶 " + late.tx);
  const dead = T.state(Object.assign({}, sent, { updatedAt: iso(5 * 60000) }), null, NOW, iso(45 * 60000));
  ok(/45분 넘게 소식이 없어요/.test(dead.tx), "늦음 · 맥 소식 없음 " + dead.tx);
  ok(/못 받았어요/.test(T.state(Object.assign({}, sent, { updatedAt: iso(5 * 60000) }), null, NOW, "").tx), "맥 소식 자체가 없음");
  const done = Object.assign({}, sent, { synced: true, res: { at: sent.updatedAt, ok: true, now: "완료" } });
  ok(T.state(done, null, NOW).k === "ok" && /「완료」로 넣었어요/.test(T.state(done, null, NOW).tx), "됨");
  eq(T.state(Object.assign({}, done, { res: { at: sent.updatedAt, ok: true, same: true, now: "완료" } }), null, NOW).k, "same", "이미 그 상태");
  ok(T.state(Object.assign({}, done, { res: { at: sent.updatedAt, ok: true, now: "완료", doneAt: iso(60000) } }), null, NOW).recent === true, "방금 맞춤 — 단추 다시 안 냄");
  ok(T.state(Object.assign({}, done, { res: { at: sent.updatedAt, ok: true, now: "완료", doneAt: iso(40 * 60000) } }), null, NOW).recent === false, "40분 지난 됨은 다시 셈");
  const stop = T.state(Object.assign({}, sent, { synced: true, res: { at: sent.updatedAt, ok: false, why: "노트에는 체크 안 된 완료 기준이 1개 남아 있어요" } }), null, NOW);
  ok(stop.k === "stop" && /1개 남아/.test(stop.tx) && stop.retry, "멈춤 까닭 " + stop.tx);
  eq(T.state(Object.assign({}, sent, { res: { at: "옛 시각", ok: true, now: "완료" } }), null, NOW, iso(60000)).k, "wait", "옛 결과는 안 믿음");
  eq(T.state(Object.assign({}, sent, { kind: "crit" }), null, NOW).k, "", "처리함 문서가 아니면 상태 없음");
  eq(T.state(sent, { state: "send", at: sent.updatedAt }, NOW, iso(60000)).k, "wait", "서버에 같은 시각 문서가 오면 보내는 중이 아님");
});

t("5 다른 앱 반영 대기 — 15분 넘으면 까닭", () => {
  const d = { task: "a", synced: false, updatedAt: iso(20 * 60000) };
  eq(T.lag(Object.assign({}, d, { updatedAt: iso(5 * 60000) }), NOW, iso(60000)), "", "5분은 아직");
  ok(/20분째 반영 대기 — 맥은 돌고 있는데/.test(T.lag(d, NOW, iso(60000))), "맥 삶");
  ok(/소식이 없어요/.test(T.lag(d, NOW, iso(3 * 3600000))), "맥 멈춤");
  ok(/맥이 못 넣었어요 — 노트를 못 찾/.test(T.lag(Object.assign({}, d, { res: { ok: false, wait: true, why: "노트를 못 찾았어요" } }), NOW, iso(60000))), "맥이 적은 까닭 먼저");
  eq(T.lag(Object.assign({}, d, { synced: true }), NOW, ""), "", "넣은 문서는 조용");
});

t("6 조립한 홈 — TSET · 처리함 단추 · 맞출 일 칸 · 업무진행 줄", () => {
  const f = path.join(ROOT, "_dev", "plain", "home", "index.html");
  ok(fs.existsSync(f), "home/index.html 없음 — python3 build.py 먼저");
  const h = fs.readFileSync(f, "utf8");
  ok(h.indexOf("root.TSET = api") > 0, "TSET 이 조립본에 없음");
  ok(h.indexOf('data-act="tksettle"') > 0 && h.indexOf('act === "tksettle"') > 0, "처리함 단추 · 누름 처리");
  ok(h.indexOf("노트와 맞출 일") > 0 && h.indexOf("olView(r) + stCard()") > 0, "맞출 일 칸");
  ok(h.indexOf("처리함 — 이 줄 끝") > 0 && h.indexOf("이 줄 처리함 대기") > 0, "업무진행 줄");
  ok(h.indexOf('collection("taskwork").doc(TSET.idOf(key)).set(doc)') > 0, "처리함 문서 쓰기");
  ok(h.indexOf("root.TSET = api") < h.indexOf("function stGo("), "TSET 이 쓰는 곳보다 먼저");
});

t("7 반영 전 · 보관 · 업무판 결재 대기 — 단추 없이 까닭", () => {
  const w = T.plan({ st: "todo", raw: "할일", n: 1, N: 2, pend: "앱에서 바꾼 완료 기준 1칸이 아직 노트에 반영 전이에요" });
  ok(!w.op && w.wait && /반영 전이에요 — 맥이 노트에 넣은 뒤 다시 셈해요/.test(w.stop), "반영 전 체크 " + JSON.stringify(w));
  const w2 = T.plan({ st: "todo", raw: "할일", n: 0, N: 2, pend: "x" });
  ok(!w2.op && w2.wait, "정본 셈으로는 맞출 게 없어도 반영 전이면 기다림 (화면이 정함)");
  const a = T.plan({ st: "doing", raw: "진행", n: 2, N: 2, arch: true });
  ok(!a.op && /보관된 노트/.test(a.stop), "보관 " + JSON.stringify(a));
  ok(!T.plan({ st: "hold", raw: "보류", n: 1, N: 2, pend: "x" }).wait, "보류가 기다림보다 먼저");
  for (const x of [{ state: "review" }, { state: "running" }, { state: "ready", ask: { kind: "decide" } }, { state: "ready", flow: { kind: "security" } }, { state: "waiting", flow: { kind: "direction" } }])
    ok(/^결재 대기 — /.test(T.opsWhy([{ kind: "task", title: "T-모솔  편집", state: "ready" }, Object.assign({ kind: "task", title: "모솔 편집" }, x)], "모솔 편집")), "업무판 " + JSON.stringify(x));
  eq(T.opsWhy([{ kind: "task", title: "모솔 편집 2", state: "review" }, { kind: "course", title: "모솔 편집", state: "review" }, { kind: "task", title: "모솔 편집", state: "ready", flow: { kind: "wait" } }], "모솔 편집"), "", "이름이 다르거나 태스크가 아니거나 막힘이 아니면 통과(부분 일치 없음)");
  ok(/다시 읽지 못해/.test(T.opsWhy(null, "모솔 편집")), "업무판을 못 읽으면 막음");
  eq(T.opsWhy([], "a"), "", "빈 판은 통과");
  ok(T.nameKey("T-모솔 편집".normalize("NFD")) === T.nameKey("모솔 편집"), "글자 조합만 다른 이름은 같음");
  eq(T.plan({ st: "todo", raw: "할일", n: 1, N: 2, ops: { state: "review" } }).op, "진행", "진행은 업무판이 안 막음");
});

t("8 누른 동작 다시 확인 · 옛 사본 · 같은 동작만 가림", () => {
  ok(/완료로 보내지 않아요/.test(T.recheck("진행", "완료")), "진행 → 완료 절대 안 보냄");
  ok(/「완료」에서 「없음」/.test(T.recheck("완료", "")), "맞출 게 사라짐");
  eq(T.recheck("완료", "완료"), "", "같으면 보냄");
  const d = { kind: "settle", updatedAt: "u1", synced: true, res: { at: "u1", ok: true, now: "진행", doneAt: iso(60000) } };
  ok(/아직 새로 올라오지 않았어요/.test(T.stale(d, iso(5 * 60000))), "맞춘 뒤 옛 사본");
  eq(T.stale(d, iso(1000)), "", "맞춘 뒤 새 사본");
  eq(T.stale(Object.assign({}, d, { res: Object.assign({}, d.res, { ok: false }) }), iso(5 * 60000)), "", "멈춘 결과는 기다리지 않음");
  const v = T.state(d, null, NOW);
  ok(v.recent && v.op === "진행", "됨 결과에 맞춘 동작 " + JSON.stringify(v));
});

console.log("\n" + pass + " 통과 · " + fail + " 실패");
process.exit(fail ? 1 : 0);
