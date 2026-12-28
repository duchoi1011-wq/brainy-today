#!/usr/bin/env node
/* 🛰 업무 판 계산(src/home-ops.js OPS) + 정적 연결 — 꾸민 자료만, 브라우저 · 바깥 연결 없음. 돌리기: node tests/home/ops.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const O = require(path.join(ROOT, "src", "home-ops.js"));
const src = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const unmk = (h) => String(h).replace(/<(span|a) class="ops-mk[^"]*"[^>]*>([^<]*)<\/\1>/g, "$2");   /* 핵심 밑줄을 걷은 글 — 예전 문구 비교용(밑줄 자체는 시험 23) */
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
const BASE = "https://example.test/brainy/home/index.html#today/ops";
// 화면만 따로 시험할 때는 업무판보다 새로 닫힌 태스크가 없는 상태로 둔다.
function opsTestContext(ctx) {
  return require("node:vm").createContext(Object.assign(ctx, { tasksAll: () => [], tkey: title => title, twLive: () => null }));
}
const NOW = 1767000000000;
/* 결재 한 장(ask) — 승인은 맥이 맥락을 확인해 올린 것(ok)만. 검토 항목의 기본 꾸밈 자료에 붙이고, 없는 경우 · 막힌 경우는 24번에서 따로 본다 */
const ASK_USE = { v: 1, kind: "use", ok: true, code: "", why: "", n: 1, of: 3, look: "가상 준비 자료", body: [], q: "이 자료를 그대로 쓰고 다음으로 넘어갈까요?", rec: "", then: "다음 단계를 준비해요", prev: null, made: null };
const it = (id, state, x) => Object.assign(state === "review" ? { ask: ASK_USE } : {}, { id, title: "가상 " + id, project: "가 프로젝트", kind: "task", state, step: "다음 단계 " + id, reason: "", href: "", rev: "r1", summary: "", text: "", updatedAt: NOW - 60000 }, x || {});
const DOC = { version: 1, updatedAt: NOW - 30000, paused: false, items: [
  it("a-run", "running", { updatedAt: NOW - 5000 }),
  it("b-rev", "review", { summary: "요약", text: "본문", rev: "r7", kind: "course", project: "나 실습" }),
  it("c-blk", "blocked", { reason: "자료 없음" }),
  it("d-acc", "accepted"),
  it("e-err", "error", { href: "../course/#c3" }),
  it("f-wait", "waiting", { project: "" }),
  it("g-ready", "ready", { href: "javascript:alert(1)" }),
  it("b-rev", "review"),                     // 같은 id 둘째 — 버림
  it("bad id!", "review"),                   // id 모양 틀림 — 버림
  it("h-x", "paused"),                       // 모르는 상태 — 버림
  null
], acks: { c1: { ok: true, message: "받음" }, "bad key!": { ok: true }, c2: { ok: false, message: "판이 바뀜" } } };

t("1 norm — 모르는 판 · 틀린 줄 버림 · 센 수 · 긴 글 자름 · acks", () => {
  eq(O.norm(null).why, "none", "빈 문서"); eq(O.norm({ version: 2, items: [] }).why, "version", "모르는 판"); ok(!O.norm({ items: [] }).ok, "판 번호 없음");
  const B = O.norm(DOC, BASE);
  ok(B.ok && B.updatedAt === NOW - 30000 && B.paused === false, "머리");
  eq(B.items.map(x => x.id), ["a-run", "b-rev", "c-blk", "d-acc", "e-err", "f-wait", "g-ready"], "줄");
  eq(B.dropped, 4, "버린 줄 수");
  eq(Object.keys(B.acks), ["c1", "c2"], "acks 키 거름"); ok(B.acks.c2.ok === false && B.acks.c2.message === "판이 바뀜", "ack 값");
  const big = O.norm({ version: 1, items: [it("z", "review", { title: "가\n나".repeat(200), text: "x".repeat(O.LIM.text + 5), kind: "weird", rev: 42 })] }).items[0];
  ok(big.title.length <= O.LIM.title && !/\n/.test(big.title), "제목 한 줄 · 길이"); ok(big.text.length === O.LIM.text && big.textCut, "본문 자름 표시");
  eq(big.kind, "task", "모르는 종류 → 태스크"); eq(big.rev, "42", "숫자 판 → 글");
  eq(O.norm({ version: 1, paused: "yes", items: [] }).paused, false, "paused 는 true 만");
});
t("2 safeHref — 홈 #해시 · 같은 사이트 상대 주소만, 그 밖은 버림", () => {
  eq(O.safeHref("#today/ops/a-1", BASE), { href: "#today/ops/a-1", where: "home" }, "홈 안");
  eq(O.safeHref("../course/#c3", BASE), { href: "/brainy/course/#c3", where: "app" }, "옆 앱");
  eq(O.safeHref("../ad/index.html?x=1#k", BASE).href, "/brainy/ad/index.html?x=1#k", "쿼리");
  ["javascript:alert(1)", "JAVASCRIPT:x", " javascript:x", "java\tscript:x", "data:text/html,x", "https://evil.example/", "//evil.example/x", "/\\evil.example", "\\\\evil", "/abs/path",
   "#a\"onmouseover=x", "#a'x", "#<b>", "# 공백", "../x/#a b", "http://example.test@evil.example/", "vbscript:x", "../../" + "x".repeat(600), "", null, 3, {}]
    .forEach(u => ok(O.safeHref(u, BASE) === null, "버려야 함: " + JSON.stringify(u)));
  const B = O.norm(DOC, BASE);
  ok(O.itemOf(B, "e-err").href === "/brainy/course/#c3" && O.itemOf(B, "g-ready").href === "" && O.itemOf(B, "g-ready").hrefBad, "norm 이 거름 · 버린 표시");
});
t("3 sort · counts · groups — 준비된 자료 → 보류 · 오류 → 진행 → 확정, 같은 칸은 최근 것 먼저", () => {
  const B = O.norm(DOC, BASE);
  eq(O.sort(B.items).map(x => x.id), ["b-rev", "c-blk", "e-err", "a-run", "g-ready", "f-wait", "d-acc"], "차례");
  eq(O.counts(B.items), { all: 7, decide: 1, stuck: 2, run: 3, done: 1, running: 1, wait: 2, blocked: 1, error: 1 }, "수 — 처리 중(running) · 대기(ready · waiting) · 보류 · 오류를 나눠 셈");
  eq(O.projects(B.items).map(p => p.name), ["가 프로젝트", "나 실습", ""], "프로젝트 — 많은 것 먼저 · 없음은 맨 뒤");
});
t("4 filter — 상태 · 프로젝트 · 찾기(띄어쓰기 · 대소문자 무시) · 빼기만", () => {
  const B = O.norm(DOC, BASE), L = O.sort(B.items);
  eq(O.filter(L, { st: "stuck" }).map(x => x.id), ["c-blk", "e-err"], "막힘");
  eq(O.filter(L, { proj: "나 실습" }).map(x => x.id), ["b-rev"], "프로젝트");
  eq(O.filter(L, { proj: "" }).map(x => x.id), ["f-wait"], "프로젝트 없음");
  eq(O.filter(L, { q: "자료없음" }).map(x => x.id), ["c-blk"], "이유에서 · 띄어쓰기 무시");
  eq(O.filter(L, { q: "실습" }).map(x => x.id), ["b-rev"], "종류 이름(실습)으로도");
  eq(O.filter(L, { st: "all", proj: "*", q: "" }).length, 7, "거르기 없음");
});
t("5 cmdState — 전송 확인 중 · 보냄 · 늦음 안내 · 맥 소식 없음 · 반영 · 거절 · 그 뒤 판 바뀜 · 오래돼 그만", () => {
  const B = O.norm(DOC, BASE);
  const c = (id, action, itemId, rev, at) => ({ id, action, itemId, rev, note: "", at });
  const S = (x, b = B, pend) => O.cmdState(x, b, NOW, pend);
  eq(S(c("c9", "accept", "b-rev", "r7", NOW - 10000)).phase, "sent", "방금");
  ok(/5분마다/.test(S(c("c9", "accept", "b-rev", "r7", NOW - 10000)).t), "맥 확인 간격 안내");
  eq(S(c("c9", "accept", "b-rev", "r7", NOW - 6 * 60000)).phase, "sent", "6분 — 아직 정상(맥은 5분마다 · 늦음 아님)");
  const sl = S(c("c9", "accept", "b-rev", "r7", NOW - 10 * 60000)); ok(sl.phase === "slow" && sl.open && sl.tone !== "warn", "10분 — 한 바퀴 도는 중일 수 있음(경고 아님)");
  const lt = S(c("c9", "accept", "b-rev", "r7", NOW - 25 * 60000)); ok(lt.phase === "late" && lt.open && lt.tone === "warn", "25분 — 맥 소식 없음 · 아직 막음");
  const lost = S(c("c9", "accept", "b-rev", "r7", NOW - 50 * 60000)); ok(lost.phase === "lost" && !lost.open && /한 번만/.test(lost.t), "50분 — 막지 않음 · 같은 판은 한 번만");
  const pd = S(c("c8", "accept", "b-rev", "r7", NOW - 1000), B, { c8: NOW - 1000 }); ok(pd.phase === "sending" && pd.open && /전송 확인 중/.test(pd.t), "서버 미확인 — 전송 확인 중");
  const pd2 = S(c("c8", "accept", "b-rev", "r7", NOW - 30000), B, { c8: NOW - 30000 }); ok(pd2.phase === "sending" && pd2.tone === "warn" && /다시 누르지 않아도/.test(pd2.t), "서버 응답 늦음 — 다시 보내지 않음 안내");
  eq(S(c("c1", "accept", "b-rev", "r7", NOW - 10000)).phase, "done", "ack ok = 반영(accepted 를 기다리지 않음)");
  eq(S(c("c1", "revise", "b-rev", "r6", NOW - 10000)).phase, "done", "지시 반영");
  eq(S(c("c1", "accept", "d-acc", "r1", NOW - 10000)).phase, "done", "확정됨 = 반영");
  const rj = S(c("c2", "accept", "b-rev", "r7", NOW - 10000)); ok(rj.phase === "rejected" && /판이 바뀜/.test(rj.t) && !rj.open, "거절 · 이유");
  const mv = S(c("c7", "accept", "b-rev", "r6", NOW - 10000)); ok(mv.phase === "moved" && !mv.open, "접수 기록 없이 판이 바뀜 — 막지 않음");
  eq(S(c("c7", "accept", "zz-gone", "r1", NOW - 10000)).phase, "moved", "항목이 빠짐");
  eq(S(c("c1", "pause", "", "", NOW - 1000)).phase, "done", "멈춤 ack ok = 반영");
  /* 멈춤 → 다시 돌리기 차례: 앞서 반영된 멈춤이 뒤 명령을 막지 않는다(옛 코드는 paused 값을 다시 봐서 영원히 「처리 중」이었다) */
  const B2 = O.norm(Object.assign({}, DOC, { paused: false, acks: { p1: { ok: true, message: "" }, p2: { ok: true, message: "" } } }), BASE);
  const L = O.cmdNorm([{ id: "p1", action: "pause", itemId: "", rev: "", at: NOW - 60000 }, { id: "p2", action: "resume", itemId: "", rev: "", at: NOW - 30000 }]);
  ok(O.can("pause", null, B2, L, NOW).ok, "멈춤 · 다시 돌리기 뒤 다시 멈춤 가능");
});
t("5b 확정 → 곧바로 다음 단계(실제 맥 흐름) — 반영 표시 · 옛 판 다시 쓰기 막음 · 새 판엔 다시 가능", () => {
  /* 맥: accept 받으면 rev 를 올리고 같은 바퀴에 다음 단계로(waiting 등) — ack 와 새 상태가 한 판에 같이 온다 */
  const before = O.norm(DOC, BASE), item = O.itemOf(before, "b-rev");
  const cmd = Object.assign({ id: "cA1" }, O.newCmd("accept", item, "", NOW - 60000));
  const after = O.norm(Object.assign({}, DOC, { acks: { cA1: { ok: true, message: "자료를 컨펌했어요" } },
    items: DOC.items.map(x => x && x.id === "b-rev" ? Object.assign({}, x, { state: "waiting", rev: "r8", summary: "" }) : x) }), BASE);
  const st = O.cmdState(cmd, after, NOW);
  ok(st.phase === "done" && /반영했어요/.test(st.t) && /다음 단계/.test(st.t) && /기다림/.test(st.t), "반영 · 다음 단계 표시: " + st.t);
  ok(!O.openCmd([cmd], after, "b-rev", NOW), "열린 명령 없음");
  /* 같은 판에 이미 반영된 명령이 있으면 막음(맥이 옛 판 판정을 다시 받지 않게) */
  const same = O.norm(Object.assign({}, DOC, { acks: { cA1: { ok: true, message: "" } } }), BASE);
  const r = O.can("revise", O.itemOf(same, "b-rev"), same, [cmd], NOW, "고쳐"); ok(!r.ok && /이미 명령을 보냈어요/.test(r.why), "같은 판 재사용 막음");
  /* 새 판(r9 review)이 오면 다시 결정 가능 */
  const next = O.norm(Object.assign({}, DOC, { acks: { cA1: { ok: true, message: "" } }, items: DOC.items.map(x => x && x.id === "b-rev" ? Object.assign({}, x, { state: "review", rev: "r9" }) : x) }), BASE);
  ok(O.can("accept", O.itemOf(next, "b-rev"), next, [cmd], NOW).ok, "새 판엔 확정 가능");
  /* 거절(ok:false)은 반영으로 치지 않는다 */
  const rej = O.norm(Object.assign({}, DOC, { acks: { cA1: { ok: false, message: "이미 새 판이 있어요" } } }), BASE);
  ok(O.cmdState(cmd, rej, NOW).phase === "rejected" && O.can("accept", O.itemOf(rej, "b-rev"), rej, [cmd], NOW).ok, "거절 뒤엔 사람이 다시 누를 수 있음");
});
t("6 can · newCmd — 상태별 단추 · 수정 지시는 글 필수 · 처리 중 명령이 있으면 막음(두 번 · 다른 기기)", () => {
  const B = O.norm(DOC, BASE), I = (id) => O.itemOf(B, id);
  ok(O.can("accept", I("b-rev"), B, [], NOW).ok, "검토 → 확정 가능"); ok(!O.can("accept", I("a-run"), B, [], NOW).ok, "처리 중 → 확정 안 됨");
  ok(O.can("retry", I("c-blk"), B, [], NOW).ok && O.can("retry", I("e-err"), B, [], NOW).ok && !O.can("retry", I("b-rev"), B, [], NOW).ok, "다시 시도는 막힘 · 오류만");
  ok(!O.can("revise", I("b-rev"), B, [], NOW, "  ").ok && O.can("revise", I("b-rev"), B, [], NOW, "짧게").ok && !O.can("revise", I("d-acc"), B, [], NOW, "x").ok, "수정 지시");
  ok(!O.can("revise", I("b-rev"), B, [], NOW, "x".repeat(O.LIM.note + 1)).ok, "너무 긴 지시");
  eq(O.LIM.note, 2000, "지시 상한 = 맥 validate_cmd 2000자"); ok(O.can("revise", I("b-rev"), B, [], NOW, "  " + "x".repeat(2000) + "  ").ok, "앞뒤 빈칸은 세지 않음(맥도 strip 뒤 자름)");
  eq(O.newCmd("revise", I("b-rev"), "x".repeat(2500), NOW).note.length, 2000, "보내는 지시도 2000자");
  ok(O.can("pause", null, B, [], NOW).ok && !O.can("resume", null, B, [], NOW).ok, "판 전체 멈춤");
  ok(!O.can("accept", null, B, [], NOW).ok && !O.can("accept", I("b-rev"), O.norm(null), [], NOW).ok && !O.can("delete", I("b-rev"), B, [], NOW).ok, "항목 · 판 · 모르는 일");
  const pend = O.cmdNorm([{ id: "c9", action: "revise", itemId: "b-rev", rev: "r7", note: "x", at: NOW - 30000 }]);
  const r = O.can("accept", I("b-rev"), B, pend, NOW); ok(!r.ok && /수정 지시/.test(r.why), "보낸 지시가 처리 중이면 확정 막음");
  ok(O.can("retry", I("c-blk"), B, pend, NOW).ok, "다른 항목은 그대로");
  ok(!O.can("accept", I("b-rev"), B, O.cmdNorm([{ id: "c9", action: "revise", itemId: "b-rev", rev: "r7", at: NOW - 20 * 60000 }]), NOW).ok, "20분 — 맥이 한 바퀴 도는 중일 수 있어 아직 막음");
  ok(O.can("accept", I("b-rev"), B, O.cmdNorm([{ id: "c9", action: "revise", itemId: "b-rev", rev: "r7", at: NOW - 50 * 60000 }]), NOW).ok, "오래된(45분+) 안 받은 명령은 막지 않음");
  const sending = O.can("accept", I("b-rev"), B, O.cmdNorm([{ id: "c9", action: "accept", itemId: "b-rev", rev: "r7", at: NOW - 500 }]), NOW, "", { c9: NOW - 500 });
  ok(!sending.ok && /전송을 확인하는 중/.test(sending.why), "전송 확인 중엔 두 번 못 보냄");
  ok(O.can("accept", I("b-rev"), B, O.cmdNorm([{ id: "c2", action: "accept", itemId: "b-rev", rev: "r7", at: NOW - 1000 }]), NOW).ok, "거절된 명령은 막지 않음");
  eq(O.newCmd("accept", I("b-rev"), "무시", NOW + 0.7), { action: "accept", itemId: "b-rev", rev: "r7", note: "", at: NOW }, "확정 명령 — 계약 모양");
  eq(O.newCmd("revise", I("c-blk"), "  자료 넣었어요  ", NOW), { action: "revise", itemId: "c-blk", rev: "r1", note: "자료 넣었어요", at: NOW }, "수정 지시");
  eq(O.newCmd("pause", I("b-rev"), "", NOW), { action: "pause", itemId: "", rev: "", note: "", at: NOW }, "멈춤은 판 전체");
  ok(O.newCmd("accept", null, "", NOW) === null && O.newCmd("drop", I("b-rev"), "", NOW) === null, "틀린 명령");
});
t("7 cmdId · cmdNorm — 영숫자만 · 겹치지 않음 · 틀린 문서 버림 · 최근 것 먼저", () => {
  const ids = new Set(); for (let i = 0; i < 2000; i++) { const x = O.cmdId(NOW + i); ok(O.ID_RE.test(x) && /^[a-z0-9]+$/.test(x), "모양 " + x); ids.add(x); }
  eq(ids.size, 2000, "겹침");
  const L = O.cmdNorm([{ id: "a1", action: "accept", itemId: "x", at: 5 }, { id: "a2", action: "retry", itemId: "x", at: 9 }, { id: "bad id", action: "accept", at: 1 }, { id: "a3", action: "nuke", at: 1 }, { id: "a4", action: "accept" }, null]);
  eq(L.map(c => c.id), ["a2", "a1"], "거름 · 차례");
});
t("8 glance · fresh — 한 줄 · 배지 · 먼저 볼 것 · 맥 소식 없음(만드는 중 오래 그대로 · 명령 안 받음만, 판이 같아 안 올린 건 정상)", () => {
  const B = O.norm(DOC, BASE), g = O.glance(B, [], NOW);
  ok(g.show && g.badge === 1 && g.first.id === "e-err" && g.latest.id === "b-rev" && !g.stale, "배지 = 오류만 · 첫 줄 = 오류 · 최근 자료 = 검토");
  ok(!O.glance(O.norm(Object.assign({}, DOC, { updatedAt: NOW - 11 * 60000 }), BASE), [], NOW).stale, "11분 — 맥은 바뀔 때만 올리니 아직 정상");
  const old = O.glance(O.norm(Object.assign({}, DOC, { updatedAt: NOW - 25 * 60000 }), BASE), [], NOW);
  ok(old.stale && old.staleWhy === "run", "만드는 중인데 25분 그대로 — 끊김");
  ok(!O.glance(O.norm(Object.assign({}, DOC, { updatedAt: NOW - 25 * 60000, paused: true }), BASE), [], NOW).stale, "멈춤이면 끊김 아님");
  const waitOnly = O.norm({ version: 1, updatedAt: NOW - 5 * 3600000, items: [it("w1", "waiting"), it("w2", "ready"), it("w3", "blocked")] }, BASE);
  ok(!O.glance(waitOnly, [], NOW).stale, "대기 · 시작 대기만 5시간 — 하루 상한 · 판정 대기일 수 있어 정상");
  const late = O.cmdNorm([{ id: "cL", action: "retry", itemId: "w3", rev: "r1", at: NOW - 25 * 60000 }]);
  const fl = O.fresh(waitOnly, NOW, late); ok(fl.stale && fl.why === "cmd" && Math.round(fl.cmdAge / 60000) === 25, "보낸 명령 25분 안 받음 — 끊김");
  ok(!O.fresh(waitOnly, NOW, O.cmdNorm([{ id: "cL", action: "retry", itemId: "w3", rev: "r1", at: NOW - 9 * 60000 }])).stale, "9분 — 아직 아님");
  ok(!O.glance(O.norm({ version: 1, items: [] }), [], NOW).show && O.glance(O.norm({ version: 1, paused: true, items: [] }), [], NOW).show, "빈 판 · 멈춤만");
  ok(!O.glance(O.norm(null), [], NOW).show, "판 없음");
  eq([O.ago(10000), O.ago(5 * 60000), O.ago(125 * 60000), O.ago(50 * 3600000)], ["방금", "5분 전", "2시간 5분 전", "2일 전"], "몇 분 전");
});
t("10 norm 새 칸 — goal · why · next · sources(글로만 · 5개 · 꼴 틀리면 버림) · 항목 id 는 맥 ITEM_ID 모양", () => {
  const x = O.norm({ version: 1, items: [it("n1", "review", { goal: "프로젝트 「가」 목표 — 가상\n목표", why: "가상 근거 · 업무 판정 배정", next: "가상 다음",
    sources: [{ label: "가상 노트", path: "가/나.md" }, { label: "", path: "x" }, { label: "y" }, null, "z", { label: "가상 노트", path: "가/나.md" }, { label: "<b>", path: "javascript:alert(1)" },
      { label: "a", path: "1" }, { label: "b", path: "2" }, { label: "c", path: "3" }, { label: "d", path: "4" }] })] }, BASE).items[0];
  eq(x.goal, "프로젝트 「가」 목표 — 가상 목표", "목표 한 줄"); eq(x.why, "가상 근거 · 업무 판정 배정", "근거"); eq(x.next, "가상 다음", "다음");
  eq(x.sources.length, 5, "근거 5개까지"); eq(x.sources[0], { label: "가상 노트", path: "가/나.md" }, "근거 모양");
  ok(x.sources.some(s => s.path === "javascript:alert(1)"), "경로는 글로만 남김(링크로 안 만듦 — 화면이 esc)");
  const y = O.norm({ version: 1, items: [it("n2", "waiting", { sources: "x", goal: 5 })] }, BASE).items[0];
  eq(y.sources, [], "배열 아님 → 빈 근거"); eq(y.goal, "5", "숫자 목표 → 글");
  eq(O.norm({ version: 1, items: [it("-lead", "review"), it("n3", "review")] }, BASE).items.map(z => z.id), ["n3"], "하이픈으로 시작하는 id 버림(맥 ITEM_ID)");
  ok(O.norm({ version: 1, items: [it("n4", "review", { goal: "x".repeat(900) })] }, BASE).items[0].goal.length <= O.LIM.goal, "목표 길이");
});
t("11 overview — 프로젝트 · 강의 · 독립 일 묶음 · 목표 · 결정 먼저 · 최근 결과는 실제 결과만", () => {
  const items = O.norm({ version: 1, items: [
    it("p1", "waiting", { project: "가상 A", goal: "프로젝트 「가상 A」 목표 — 가상 목표 A", summary: "가상 체크자료 요약", updatedAt: NOW - 1000 }),
    it("p2", "review", { project: "가상 A", goal: "프로젝트 「가상 A」 목표 — 가상 목표 A", summary: "가상 결과 A", updatedAt: NOW - 5000 }),
    it("p3", "accepted", { project: "가상 A", summary: "가상 옛 결과", updatedAt: NOW - 90000 }),
    it("q1", "waiting", { project: "가상 B", goal: "목표가 노트에 없어요 — 허브 개요나 태스크 「왜」를 채워 주세요", summary: "가상 체크자료" }),
    it("c1", "running", { kind: "course", project: "가상 강의", goal: "강의 목적 — 가상 목적" }),
    it("s1", "blocked", { project: "", goal: "태스크 목적 — 가상 독립 목적", reason: "가상 막힘" }),
    it("s2", "waiting", { project: "" })
  ] }, BASE).items;
  const G = O.overview(items);
  eq(G.map(g => g.key), ["project:가상 A", "solo", "project:가상 B", "course:가상 강의"], "결정 · 막힘 있는 묶음 먼저 → 그다음 프로젝트 · 강의 · 독립 차례");
  const A = G[0];
  ok(A.cat === "project" && A.proj === "가상 A" && A.n === 3 && A.c.decide === 1 && A.c.wait === 1 && A.c.done === 1, "A 수 " + JSON.stringify(A.c));
  eq(A.goal, { t: "가상 목표 A", missing: false, kind: "목표" }, "목표 앞머리 뗌");
  ok(A.decideItem.id === "p2" && A.latest.id === "p2", "결정할 것 · 최근 결과 = 검토 결과");
  ok(!G[2].latest && G[2].goal.missing, "B — 대기 체크자료는 결과 아님 · 목표 없음 표시");
  ok(G[1].cat === "solo" && G[1].proj === "" && G[1].name === "독립 일" && G[1].goal.kind === "목적" && G[1].decideItem.id === "s1", "독립 일 묶음");
  ok(G[3].cat === "course" && G[3].c.running === 1 && G[3].goal.t === "가상 목적", "강의 묶음");
  eq(O.filter(O.sort(items), { proj: G[1].proj }).map(x => x.id), ["s1", "s2"], "묶음 누르면 그 일로 거름(독립 일 = 프로젝트 없음)");
  eq(O.decideText(O.itemOf({ items }, "p1")), "", "대기에는 결정할 것 없음");
  eq(O.overview([]), [], "빈 판");
});
t("12 learn — ops.learn/main 읽기 · 노트 주소는 정한 모양만 · 낱말 → 단어장 주소 · 없거나 틀리면 일반으로 · 못 읽어도 멈추지 않음", () => {
  const L = O.learnNorm({ version: 1, updatedAt: NOW, items: {
    "n1": { noteHref: "../notes/#n/0123456789", terms: ["가상 말", "가상 말", " ", "A&B/?#", 7, "x".repeat(80)] },
    "n2": { noteHref: "javascript:alert(1)", terms: [] },
    "n3": { noteHref: "../notes/#n/ABCDEF0123", terms: ["가상"] },
    "n4": { noteHref: "../notes/#n/0123456789/../x" },
    "bad id!": { noteHref: "../notes/#n/0123456789", terms: ["x"] },
    "n5": "문자열", "n6": { terms: Array.from({ length: 30 }, (_, i) => "가상" + i) }
  } });
  ok(L.ok, "읽음"); eq(Object.keys(L.items).sort(), ["n1", "n3", "n6"], "꼴 맞는 것만(빈 것 · 틀린 id · 틀린 주소만 있는 것 버림)");
  const a = O.learnFor(L, "n1");
  ok(a.note === "../notes/#n/0123456789" && a.noteOwn && !a.general, "이 일 노트");
  eq(a.terms.map(t => t.t), ["가상 말", "A&B/?#", "7", "x".repeat(O.LIM.term)], "낱말 — 중복 · 빈 것 빼고 · 숫자는 글 · 길이 자름");
  eq(a.terms[0].href, "../vocab/#list?term=" + encodeURIComponent("가상 말"), "단어장 주소");
  eq(a.terms[1].href, "../vocab/#list?term=A%26B%2F%3F%23", "낱말 속 &/?# 은 인코딩");
  const c = O.learnFor(L, "n3"); ok(!c.noteOwn && c.note === "../notes/#n/".slice(0, 0) + O.LEARN_GENERAL.note && c.terms.length === 1, "대문자 노트 주소 → 일반 노트 · 낱말은 그대로");
  eq(O.learnFor(L, "n6").terms.length, O.LIM.terms, "낱말 수 상한");
  const g = O.learnFor(L, "nope"); ok(g.general && g.note === "../notes/#today" && g.vocab === "../vocab/#list?area=learn" && !g.terms.length, "없음 → 일반 학습 노트 · 단어장");
  [null, undefined, 5, "x", [], { version: 2, items: {} }, { version: 1, items: [] }, { version: 1 }].forEach(d => {
    const z = O.learnNorm(d); ok(!z.ok && O.learnFor(z, "n1").general, "틀린 판 → 일반: " + JSON.stringify(d));
  });
  const bomb = { version: 1, get items() { throw new Error("가상 읽기 실패"); } };
  ok(!O.learnNorm(bomb).ok, "읽다 오류 나도 던지지 않음");
  ok(O.learnFor(null, "n1").general && O.learnFor(undefined, "x").general, "판 없음");
  ok(!O.learnFor(O.learnNorm({ version: 1, items: { "__proto__": { noteHref: "../notes/#n/0123456789" } } }), "__proto__").noteOwn, "프로토 키 무시");
});
t("9 정적 — 홈이 판 · 명령을 받음 · 명령은 새 문서만 · 판은 안 씀 · 주소 · include · 위 탭", () => {
  const bh = src("src/brainy-home.html"), v = src("src/home-ops-view.js"), td = src("src/home-today.js"), b = src("build.py");
  ok(/"ops\.board", "ops\.cmd", "ops\.learn"/.test(b), "build.py 홈 colls 에 ops.board · ops.cmd · ops.learn");
  ok(/db\.doc\("ops\.learn\/main"\)\.onSnapshot\(function \(s\) \{ S\.opsLearnErr = ""; opsSetLearn\(/.test(bh) && !/ops\.learn[^\n]*\b(fetch|setInterval)\(/.test(bh + v), "학습 판 — 한 번 받기 · 실시간에 실림(따로 부르지 않음)");
  ok(!/ops\.learn[^\n]*\.(set|update|delete)\(/.test(v + bh), "학습 판은 읽기만");
  ok(/opsSetLearn\(raw\) \{ try \{/.test(v) && /function \(e\) \{ S\.opsLearn = null; S\.opsLearnErr = [^;]+; softRender\(\); \}/.test(bh), "학습 판 실패는 업무와 따로(S.opsErr 안 건드림 · 학습 칸에 까닭)");
  ok(/@include home-ops\.js/.test(bh) && /@include home-ops-view\.js/.test(bh) && /@include home-ops\.css/.test(bh), "include");
  ok(/db\.doc\("ops\.board\/main"\)\.onSnapshot/.test(bh) && /db\.collection\("ops\.cmd"\)/.test(bh), "받기");
  ok(/path = "ops\.cmd\/" \+ cid/.test(v) && /R\.put\(path, doc, null\)/.test(v) && !/ops\.cmd[^\n]*\.(update|set)\(/.test(v), "명령은 새 문서만(넣기 · at 없음)");
  ok(!/\.delete\(\)/.test(v) && !/\.(set|send)\(/.test(v.replace(/\/\*[\s\S]*?\*\//g, "")), "명령 문서를 지우거나 덮어 쓰지 않음(타임아웃 뒤 실제 저장된 명령을 지우던 일)");
  ok(!/doc\("ops\.board/.test(v.replace(/BRAINY\.fetch\("ops\.board\/main"\)/, "")) && !/ops\.board[^\n]*\.(set|update)\(/.test(v + bh), "판은 읽기만");
  ok(/opsFromHash\(\)/.test(bh) && /opsAfterRender\(\)/.test(bh) && /opsAct\(act, t, ev\)/.test(bh) && /data-opsn/.test(bh), "그리기 · 누름 · 쓰는 중 연결");
  ok(/viewOpsBoard\(\)/.test(td) && /opsStrip\(\)/.test(td) && /opsTabInfo\(\)/.test(td), "오늘 탭 연결");
  ok(/발송 · 집행 · 태스크 완료/.test(v), "확정 ≠ 발송 · 집행 · 완료 안내");
  ok(!/confirm\(/.test(v.replace(/\/\*[\s\S]*?\*\//g, "")), "따로 묻는 창 없음(승인 양산 금지)");
  const code = v + src("src/home-ops.js") + src("src/home-ops.css");
  ok(!/#n\/[0-9a-f]{10}/.test(code), "학습 노트 id 를 코드에 박지 않음");
  ok(!/\.then\([^)]*opsSend|setTimeout\(\s*function\s*\(\)\s*\{\s*opsSend|retry\s*\+\+/.test(v), "자동 다시 보내기 없음");
  ok(/st: "sending"/.test(v) && /R\.read\("ops\.cmd\/" \+ e\.cid\)/.test(v) && !/opsPend/.test(v), "전송 확인 중 표시 — 응답이 끊기면 같은 id 만 읽어 확인");
  ok(/data-act="opsgrp"/.test(v) && /act === "opsgrp"/.test(v), "개관 묶음 → 거르기");
  ok(/opsLearnHtml\(x\)/.test(v) && /opsMetaFold\(x\)/.test(v), "자세히 — 학습 · 근거 접기");
});
t("13 화면 글 조립(home-ops-view.js) — 가짜 받침으로 함수만 돌려 오류 · 넘침 · 꾸밈 글 · 학습 · 개관 확인", () => {
  const vm = require("vm");
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ctx = { OPS: O, OPSL: require(path.join(ROOT, "src", "home-ops-lane.js")), OPLN: require(path.join(ROOT, "src", "home-ops-learn.js")), S: { tab: "today", db: {}, readOnly: false, thOpen: {} }, esc, console, Date, Math, JSON, String, Object, Array, encodeURIComponent, decodeURIComponent,
    lsGet: () => null, lsPut: () => {}, tdCur: () => "ops", render() {}, softRender() {}, grow() {}, lastHash: "",
    foldHtml: (k, h, b, o) => '<div class="fold' + ((o && o.open) ? " open" : "") + '"><button class="fhead">' + h + "</button><div class=\"fbody\">" + b + "</div></div>",
    location: { href: BASE, hash: "#today/ops", pathname: "/brainy/home/index.html", search: "" }, history: { replaceState() {} },
    navigator: { onLine: true }, setInterval() {}, setTimeout() {}, clearTimeout() {},
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" },
    window: { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }, matchMedia: () => ({ matches: false, addEventListener() {} }) };
  opsTestContext(ctx);
  vm.runInContext(src("src/home-ops-view.js") + "\n" + src("src/home-ops-board.js") + "\n" + src("src/home-ops-learn-view.js") + "\n;this.__v = { viewOpsBoard, opsStrip, opsDetail, opsSetBoard, opsSetLearn };", ctx);
  const V = ctx.__v, S = ctx.S;
  const doc = JSON.parse(JSON.stringify(DOC)); doc.items = doc.items.filter(Boolean).map(x => Object.assign(x, { goal: "프로젝트 「가 프로젝트」 목표 — 가상 <b>목표</b>", why: "가상 근거", next: "가상 다음", sources: [{ label: "가상 노트", path: "가/<script>.md" }] }));
  V.opsSetBoard(doc); S.opsRead = true; S.opsCmdRead = true;
  V.opsSetLearn({ version: 1, items: { "b-rev": { noteHref: "../notes/#n/0123456789", terms: ["가상 말", "A&B"] } } });
  const h = V.viewOpsBoard();
  ok(/🧭 업무별 목표/.test(h) && /data-act="opsgrp" data-v="가 프로젝트"/.test(h) && /data-act="opsgrp" data-v=""/.test(h), "개관 묶음(프로젝트 · 독립 일)");
  ok(/<b>목표<\/b> 가상 &lt;b&gt;목표&lt;\/b&gt;/.test(h) && !/가상 <b>/.test(h), "목표 글은 글로만(앞머리 뗌 · 꾸밈 글 무력)");
  const d = V.opsDetail(O.itemOf(S.ops, "b-rev"), NOW);
  ok(/href="..\/notes\/#n\/0123456789"/.test(d) && /href="..\/vocab\/#list\?term=A%26B"/.test(d) && /결정할 것/.test(d) && /가상 다음/.test(d), "자세히 — 학습 · 결정 · 다음");
  ok(!/<script>/.test(d) && /가\/&lt;script&gt;\.md/.test(d) && /근거 · 판 정보/.test(d), "근거 경로 글로만 · 접는 칸");
  const w = V.opsDetail(O.itemOf(S.ops, "f-wait"), NOW);
  ok(/href="..\/notes\/#today"/.test(w) && /href="..\/vocab\/#list\?area=learn"/.test(w) && !/결정할 것/.test(w), "학습 없음 → 일반 · 대기엔 결정 없음");
  const st0 = V.opsStrip();
  ok(/처리 중 1/.test(st0) && /대기 2/.test(st0) && /보류 1/.test(st0) && />오류 1</.test(st0) && !/>내 결정 \d|막힘/.test(st0) && /내 결정 0개/.test(st0), "첫 화면 한 줄 — 네 칸과 같은 셈 · 결정 0이면 결정 알약 없음: " + st0);
  ok((st0.match(/t-warn/g) || []).every(() => true) && !/t-warn">(?:직접|AI 준비|대기|보류|처리 중)/.test(st0), "경고색은 오류 · 멈춤 · 맥 소식 없음만");
  ok(/id="ops-s-latest" href="#today\/ops\/b-rev"/.test(st0), "오류가 첫 줄이어도 최근 자료 링크는 남김");
  const lc = (id) => (new RegExp('data-v="' + id + '"[^>]*aria-label="([^"]*)"').exec(h) || [])[1] || "";   /* 네 칸(home-ops-board.js) — 결재로 몰지 않음: 실습 · 보류 · 오류 · 진행은 내 결정 아님 */
  ok(/^내 결정 0개/.test(lc("decide")) && /^직접 할 일 3개 — 오류 1 · 밖에서 할 일 1 · 실습 1/.test(lc("do")) && /^AI가 처리한 일 4개 — 확정 1 · 진행 중 1 · 대기 2/.test(lc("ai")) && /^참고자료 0개/.test(lc("ref")), "업무 화면 — 네 칸 개수 · 작은 묶음: " + [lc("decide"), lc("do"), lc("ai"), lc("ref")].join(" | "));
  ok(/다른 업무는 계속 진행할 수 있어요/.test(h) && /오류 1<\/b> · 밖에서 할 일 남음 1/.test(h) && h.indexOf('id="ops-lane-do"') < h.indexOf('id="ops-lane-ai"') && !/id="ops-lane-decide"/.test(h), "업무 화면 — 누락 막는 한 줄 · 칸 차례 · 빈 칸은 안 그림");
  ok(/class="ops-ov-r" href="#today\/ops\/b-rev" data-act="opsopen"/.test(h) && /자료 나온 일 1 \/ /.test(h), "개관 — 준비 수 · 최근 자료 바로 열기(거르기 단추 밖 링크)");
  V.opsSetLearn({ version: 1, get items() { throw new Error("x"); } }); ok(/notes\/#today/.test(V.opsDetail(O.itemOf(S.ops, "b-rev"), NOW)), "학습 판이 깨져도 자세히는 그대로");
  S.opsErr = "unavailable"; ok(/이전 자료/.test(V.viewOpsBoard()), "서버 실패 — 이전 자료로 표시"); S.opsErr = "";
});
t("19 미리 만든 다음 초안(prepared) — 단계 · 요약 · 자동 검수만, 경로는 버림 · 화면에 「아직 확정 · 완료 아님」 · 자동 준비 · 승인 상태", () => {
  const SECRET = "/Users/someone/Library/Application Support/x/results/t-1/2-abc.md";
  const B = O.norm({ version: 1, updatedAt: NOW, items: [it("pp", "review", { summary: "가상 초안", text: "## 초안\n가", prepared: [
    { step: "가-2 표로 옮기기", summary: "표 초안", path: SECRET, verified: true },
    { step: "가-3 문구 다듬기", summary: "", path: "results/x.md", verified: "yes" },
    null, "깨짐", { path: "results/y.md" }, [1], { step: "넷", verified: true }, { step: "다섯" }, { step: "여섯" }, { step: "일곱" }] }),
    it("p0", "review", { prepared: "깨짐" })] }, BASE);
  const P = O.itemOf(B, "pp").prepared;
  eq(JSON.parse(JSON.stringify(P.slice(0, 2))), [{ step: "가-2 표로 옮기기", summary: "표 초안", verified: true }, { step: "가-3 문구 다듬기", summary: "", verified: false }], "단계 · 요약 · 검수(참만 참) · 경로 없음");
  ok(P.length === O.LIM.prepN && !JSON.stringify(B).includes("results/") && !JSON.stringify(B).includes("Application Support"), "최대 " + O.LIM.prepN + "개 · 경로는 판 어디에도 안 남음");
  eq(O.itemOf(B, "p0").prepared, [], "꼴이 틀리면 빈 목록");
  const vm = require("vm");
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ctx = { OPS: O, OPSL: require(path.join(ROOT, "src", "home-ops-lane.js")), OPLN: require(path.join(ROOT, "src", "home-ops-learn.js")), S: { tab: "today", db: {}, readOnly: false, thOpen: {} }, esc, console, Date, Math, JSON, String, Object, Array, encodeURIComponent, decodeURIComponent,
    lsGet: () => null, lsPut: () => {}, tdCur: () => "ops", render() {}, softRender() {}, grow() {}, lastHash: "",
    foldHtml: (k, h, b) => '<div class="fold"><button class="fhead">' + h + '</button><div class="fbody">' + b + "</div></div>",
    location: { href: BASE, hash: "#today/ops", pathname: "/brainy/home/index.html", search: "" }, history: { replaceState() {} },
    navigator: { onLine: true }, setInterval() {}, setTimeout() {}, clearTimeout() {},
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" },
    window: { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }, matchMedia: () => ({ matches: false, addEventListener() {} }) };
  opsTestContext(ctx);
  vm.runInContext(src("src/home-ops-view.js") + "\n;this.__v = { opsDetail, opsSetBoard };", ctx);
  const raw = { version: 1, updatedAt: NOW, items: [it("pp", "review", { summary: "가상 초안", text: "## 초안\n가", prepared: [{ step: "가-2 표로 옮기기", summary: "표 초안", path: SECRET, verified: true }, { step: "가-3 문구", summary: "", path: "results/z.md", verified: false }] })] };
  ctx.__v.opsSetBoard(raw); ctx.S.opsRead = true; ctx.S.opsCmdRead = true;
  const d = ctx.__v.opsDetail(O.itemOf(ctx.S.ops, "pp"), NOW), first = unmk(d.split("</section>")[0]);
  ok(/<dt>미리 만든 다음 초안<\/dt>/.test(first) && /아직 자료 확정 · 완료 아님/.test(first) && /자동 검수 통과 1\/2/.test(first) && /가-2 표로 옮기기/.test(first) && /가-3 문구/.test(first), "결재 칸 — 다음 초안 · 확정 전 · 자동 검수 수");
  ok(/<dt>자동 준비 · 승인<\/dt><dd class="ops-auto">이 단계 초안 준비됨 · 다음 2단계 초안도 미리 만듦\(자동 검수 통과 1\) · 승인 · 자료 확정 아직 — 업무 완료 아님<\/dd>/.test(first), "자동 준비 · 승인 상태 한 줄");
  ok(!/results\/|Application Support|\/Users\//.test(d), "맥 · 서버 경로는 화면 어디에도 없음");
  ok(/data-a="accept"/.test(first) && /data-act="opsfix"/.test(first), "확정 · 고칠 점(회신) 그대로");
});
t("17 결재서(자세히) — 목적 · 안건 · 진행/준비/직접 · 준비 vs 실행 결과 · 판단 이유 · 확정하면/고치려면 · 그 앱 열기 · 반복 안내 한 번 · 원문은 펼쳐 보기", () => {
  const vm = require("vm");
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const apps = [{ key: "course", name: "가상 강의앱", url: "../course/" }, { key: "pw", name: "가상 작업실", url: "#work/pw" }, { key: "ad", name: "가상 광고앱", url: "../ad/" }];
  const ctx = { OPS: O, OPSL: require(path.join(ROOT, "src", "home-ops-lane.js")), OPLN: require(path.join(ROOT, "src", "home-ops-learn.js")), S: { tab: "today", db: {}, readOnly: false, thOpen: {} }, esc, console, Date, Math, JSON, String, Object, Array, encodeURIComponent, decodeURIComponent,
    lsGet: () => null, lsPut: () => {}, tdCur: () => "ops", render() {}, softRender() {}, grow() {}, lastHash: "",
    foldHtml: (k, h, b, o) => '<div class="fold' + ((o && o.open) ? " open" : "") + '" data-k="' + k + '"><button class="fhead">' + h + "</button><div class=\"fbody\">" + b + "</div></div>",
    location: { href: BASE, hash: "#today/ops", pathname: "/brainy/home/index.html", search: "" }, history: { replaceState() {} },
    navigator: { onLine: true }, setInterval() {}, setTimeout() {}, clearTimeout() {},
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" },
    window: { BRAINY_APP: { apps }, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }, matchMedia: () => ({ matches: false, addEventListener() {} }) };
  opsTestContext(ctx);
  vm.runInContext(src("src/home-ops-view.js") + "\n;this.__v = { opsDetail, opsSetBoard, E: OPS_EASY };", ctx);
  const V = ctx.__v, S = ctx.S, E = V.E;
  /* 순수 다듬기 — 떼거나 나누기만 */
  eq(E.purpose("강의 목적 — 가상학원 「가 강의」 · 볼트 raw 「가 노트」 · 쓰는 프로젝트 「가」: 배운 것을 일에 쓴다 (2026-01-02 가상). 시간을 줄인다. 셋째 문장."), "배운 것을 일에 쓴다. 시간을 줄인다.", "목적 — 출처 묶음 · 날짜 뗌 · 두 문장");
  eq(E.purpose("프로젝트 「가」 목표 — 가상 목표 한 줄"), "가상 목표 한 줄", "짧은 목표 그대로");
  eq(E.purpose(""), "", "목표 없음");
  eq(JSON.parse(JSON.stringify(E.step("가-1 가상 단계 — ⏳ 둘 됨, 하나 남음 · 📎 가상 자료 2건 · 🔑 가상 로그인"))), { head: "가-1 가상 단계", now: ["둘 됨, 하나 남음"], ready: ["가상 자료 2건"], me: ["가상 로그인"] }, "단계 — 진행 · 준비 · 직접 나눔");
  eq(E.step("가상 단계 — 표시 없는 꼬리").head, "가상 단계 — 표시 없는 꼬리", "표시 없으면 통째로");
  eq(E.why("열린 태스크 · 완료 기준 0/2 끝 · 왜: 가상 목표 한 줄 · 업무 판정 배정 · 담당 사람 · 기준판 abc123", "프로젝트 「가」 목표 — 가상 목표 한 줄"), "열린 태스크 · 완료 기준 0/2 끝", "판단 이유 — 기술 조각 · 목표 되풀이 뺌");
  eq(E.why("왜: 다른 이유 · 기준판 x", "프로젝트 「가」 목표 — 가상 목표"), "왜: 다른 이유", "목표와 다른 왜는 둠");
  const nx = E.next("초안 검토 → 컨펌 뒤 다음 단계: 가-2 다음 일 — ⏳ 준비 중 · 고칠 점은 의견으로(단계당 3번)");
  ok(nx.after === "가-2 다음 일" && nx.limit === "단계당 3번", "다음 — 확정 뒤 단계 · 고치기 횟수: " + JSON.stringify(nx));
  ok(E.next("가상 다음 행동").after === "" && E.next("가상 다음 행동").raw === "가상 다음 행동", "꼴이 다르면 원문 그대로");
  eq(E.appLabel({ href: "/brainy/course/#c3", hrefWhere: "app" }, apps, "/brainy/home/index.html"), "가상 강의앱 열기", "앱 이름 — 강의");
  eq(E.appLabel({ href: "/brainy/pw/#t/x", hrefWhere: "app" }, apps, "/brainy/home/index.html"), "가상 작업실 열기", "앱 이름 — 작업실(key)");
  eq(E.appLabel({ href: "/brainy/zz/#a", hrefWhere: "app" }, apps, "/brainy/home/index.html"), "원래 앱에서 열기", "모르는 앱");
  eq(E.appLabel({ href: "#today/ops/x", hrefWhere: "home" }, apps, "/brainy/home/index.html"), "홈에서 열기", "홈 안");
  /* 화면 — 반복 안내(3장 넘게 같은 reason)는 검토 카드에서 「왜 지금」(상태 말)으로 바꾸고 원문은 펼쳐 보기에 */
  const RV = "가상 공통 안내 — 모든 검토 카드에 붙는 말";
  const BL = "가상 바깥 단계 — 직접 하실 일이라 준비자료만 만들어요";
  const g = "강의 목적 — 가상학원 「가」 · 볼트 raw 「가」: 배운 것을 일에 쓴다 (2026-01-02 가상). 시간을 줄인다.";
  const doc = { version: 1, updatedAt: NOW, items: [
    it("r1", "review", { kind: "course", href: "../course/#c3", reason: RV, goal: g, step: "가-1 가상 단계 — ⏳ 하나 남음 · 📎 가상 자료 · 🔑 가상 로그인", summary: "가상 자료 요약", text: "가상 원문 <b>", why: "완료 기준 0/2 · 업무 판정 배정 · 기준판 abc", next: "초안 검토 → 컨펌 뒤 다음 단계: 가-2 다음 일 · 고칠 점은 의견으로(단계당 3번)" }),
    it("r2", "review", { reason: RV }), it("r3", "review", { reason: RV }),
    it("b1", "blocked", { href: "../ad/#book/G1", reason: BL, summary: "가상 준비 절차", text: "가상 절차 원문" }), it("b2", "blocked", { reason: BL }), it("b3", "blocked", { reason: BL }),
    it("w1", "waiting", { reason: "가상 차례 대기 — 앞에 3개", next: "가상 차례 대기 — 그동안 체크자료", summary: "가상 체크" }),
    it("x1", "review", { href: "javascript:alert(1)" })
  ] };
  V.opsSetBoard(doc); S.opsRead = true; S.opsCmdRead = true;
  const d = V.opsDetail(O.itemOf(S.ops, "r1"), NOW), first = unmk(d.split('</section>')[0]);
  ok(/aria-label="결재서"/.test(first) && /결정할 것/.test(first), "결재 칸 · 결정할 것");
  ok(/<dt>왜 시작했나<\/dt><dd class="ops-goal"><span class="ops-tag t-none">목표<\/span> 배운 것을 일에 쓴다\. 시간을 줄인다\./.test(unmk(first)) && /시작 이유가 따로 적혀 있지 않아/.test(first) && !/<dt>목적<\/dt>/.test(first) && !/가상학원/.test(first), "맥락 첫 줄 — 시작 이유 기록이 없으면 목표(쉬운 한두 문장 · 출처 묶음 없음)로 대신한다고 밝힘");
  const rest = d.slice(first.length);
  ok(/<dt>안건<\/dt><dd>가-1 가상 단계<\/dd>/.test(first) && /<dt>직접 할 일<\/dt><dd class="ops-me">가상 로그인/.test(first), "첫 칸 — 안건 · 직접 할 일(확인할 점이 없을 때)");
  ok(/<dt>진행 상황<\/dt>.*하나 남음/.test(rest) && /<dt>준비된 것<\/dt><dd>가상 자료/.test(rest) && !/<dt>진행 상황/.test(first), "자세한 진행 상황 · 준비된 것은 「자세히 더 보기」에");
  ok(/<dt>그동안 한 일<\/dt><dd><ul class="ops-story-l"><li><span class="ops-tag t-good">만든 자료<\/span> 가상 자료 요약<\/li>/.test(unmk(first)) && !/<dt>준비된 자료<\/dt>/.test(first) && first.split("가상 자료 요약").length === 2, "만든 자료 요약은 「그동안 한 일」 맨 앞에 한 번만(아래 표에 되풀이 없음) · 원문 줄 수 말 없음");
  ok(!first.includes(RV) && !/<dt>왜 지금/.test(first), "반복 안내 · 상투적 「왜 지금」은 첫 칸에 없음");
  ok(/<dt>판단 이유<\/dt><dd>완료 기준 0\/2<\/dd>/.test(rest) && !/판단 이유/.test(first), "판단 이유(배정 근거) — 기술 조각 뺌 · 더 보기에");
  ok(/<dt>확정하면<\/dt><dd class="ops-ok">이 자료가 맞다고 정해요 → 다음 단계 「가-2 다음 일」 시작 — 발송/.test(first) && /<dt>확정 전에도<\/dt><dd>자료는 지금 바로 써도 되고, 다른 업무는 계속 진행돼요/.test(first), "확정하면 · 확정 범위(확정 전에도)");
  ok(/<dt>고치려면<\/dt><dd>.*수정 지시.*\(고치기는 단계당 3번까지\)/.test(rest) && /data-act="opsfix" data-id="r1"[^>]*>✎ 고칠 점 적기/.test(first), "고치는 법은 더 보기 · 수정 칸으로 가는 단추는 첫 칸");
  ok(/class="ops-ctx-go ops-app" href="\/brainy\/course\/#c3"><span aria-hidden="true">↗<\/span> 가상 강의앱에서 이어 하기/.test(first) && first.indexOf("ops-app") < first.indexOf('class="ops-dl ops-doc-t"') && (first.match(/href="\/brainy\/course\/#c3"/g) || []).length === 1, "그 앱 열기 — 첫 칸 맨 위 · 세부 주소 유지 · 같은 주소 바로가기는 단추 하나(두 클래스)");
  ok(first.indexOf('data-a="accept"') > 0, "확정 단추는 결재 칸 안");
  ok(/data-k="opsText:r1"/.test(rest) && /가상 원문 &lt;b&gt;/.test(rest) && !/class="fold open" data-k="opsText:r1"/.test(rest), "원문은 접힌 펼쳐 보기 · 꾸밈 글 무력");
  ok(/data-k="opsBg:r1"/.test(rest) && rest.includes(RV) && /가상학원/.test(rest) && /컨펌 뒤 다음 단계/.test(rest), "배경 원문(목적 · 다음 · 반복 안내)은 펼쳐 보기에");
  ok(/판정 원문/.test(rest) && /기준판 abc/.test(rest), "판정 원문은 근거 접기에");
  ok((d.match(/발송 · 집행 · 태스크 완료/g) || []).length === 1, "확정 ≠ 발송 안내는 한 번만");
  const b = V.opsDetail(O.itemOf(S.ops, "b1"), NOW), bf = unmk(b.split("</section>")[0]);
  ok(/<span class="ops-tag t-none">준비만 함<\/span> 가상 준비 절차<span class="small muted"> — 실행은 안 했어요/.test(bf) && !/<dt>준비한 절차<\/dt>/.test(bf.split("</section>")[0]), "보류 — 준비한 절차는 맥락 맨 앞에 한 번(준비만 · 실행 안 함)");
  ok(/<dt>보류 이유<\/dt><dd>가상 바깥 단계<\/dd>/.test(bf) && !bf.includes(BL) && b.includes(BL), "반복되는 보류 이유는 첫 마디만 · 원문은 펼쳐 보기");
  ok(/가상 광고앱(?: 열기|에서 이어 하기)/.test(bf) && /data-a="retry"/.test(bf) && !/확정하면/.test(bf) && /data-act="opsfix"/.test(bf) && /고치려면/.test(b), "보류 — 앱 열기 · 다시 시도 · 확정 없음 · 고치는 법은 더 보기");
  ok(!/class="ops-warn"/.test(bf), "보류는 경고색 아님");
  const w = V.opsDetail(O.itemOf(S.ops, "w1"), NOW), wf = unmk(w.split("</section>")[0]);
  ok(/지금 상태/.test(wf) && /<dt>기다리는 것<\/dt><dd>가상 차례 대기 — 앞에 3개/.test(wf) && !/다음 행동/.test(w) && /<span class="ops-tag t-none">준비<\/span> 가상 체크<span class="small muted"> — 실행 전 준비/.test(wf) && !/확정하면/.test(wf), "대기 — 상태 · 기다리는 것 · 같은 말 다음 행동은 안 겹침 · 실행 전 딱지");
  const xb = V.opsDetail(O.itemOf(S.ops, "x1"), NOW);
  ok(!/javascript:/.test(xb) && /안전하지 않아 링크를 뺐어요/.test(xb), "위험한 주소 — 링크 없음");
  const nb = V.opsDetail(O.itemOf(S.ops, "r2"), NOW);
  ok(!/ops-app/.test(nb) && /원래 앱에서 확인해 주세요/.test(nb), "주소 · 본문 없는 검토 — 안내만");
});
t("18 결재서 — 최신 판 꼴: 확인할 점(본문 「확인·결정할 것」 · 「남은 결정·실행」 첫 1~2개) · 꾸밈 문법 · 배정 건수 뗌 · 「컨펌 → 다음 단계」 · 목적은 출처만 떼고 기한 남김 · 원문 보존 · 이름 박지 않음", () => {
  const vm = require("vm");
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ctx = { OPS: O, OPSL: require(path.join(ROOT, "src", "home-ops-lane.js")), OPLN: require(path.join(ROOT, "src", "home-ops-learn.js")), S: { tab: "today", db: {}, readOnly: false, thOpen: {} }, esc, console, Date, Math, JSON, String, Object, Array, encodeURIComponent, decodeURIComponent,
    lsGet: () => null, lsPut: () => {}, tdCur: () => "ops", render() {}, softRender() {}, grow() {}, lastHash: "",
    foldHtml: (k, h, b, o) => '<div class="fold' + ((o && o.open) ? " open" : "") + '" data-k="' + k + '"><button class="fhead">' + h + "</button><div class=\"fbody\">" + b + "</div></div>",
    location: { href: BASE, hash: "#today/ops", pathname: "/brainy/home/index.html", search: "" }, history: { replaceState() {} },
    navigator: { onLine: true }, setInterval() {}, setTimeout() {}, clearTimeout() {},
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" },
    window: { BRAINY_APP: { apps: [{ key: "pw", name: "가상 작업실", url: "#work/pw" }] }, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }, matchMedia: () => ({ matches: false, addEventListener() {} }) };
  opsTestContext(ctx);
  vm.runInContext(src("src/home-ops-view.js") + "\n;this.__v = { opsDetail, opsSetBoard, E: OPS_EASY, RX: [EASY_SRC, EASY_BY, EASY_DUE, EASY_CHECK] };", ctx);
  const V = ctx.__v, S = ctx.S, E = V.E;
  /* 이름 · 사례를 박지 않는다 — 꼴(절 제목 · 「몫은」 · 「결정:」 · 「직접(…):」)만 본다: 아래 시험은 모두 가상의 다른 이름으로 돌린다 */
  ok(V.RX.length === 4 && V.RX.every(r => r instanceof RegExp || Object.prototype.toString.call(r) === "[object RegExp]"), "다듬기 정규식");
  eq(E.plain("**굵게** `코드` [이름](https://x.test/a) [[노트|별칭]] __밑__"), "굵게 코드 이름 별칭 밑", "꾸밈 문법 뗌");
  const TEXT = ["> 가상 초안 · 12-25", "", "## 지금 단계", "가-1 녹음 정리", "", "## 초안", "### 1. 순서", "- 초안 안의 목록은 확인할 점이 아님", "",
    "## 남은 결정·실행 (가상)", "- 결정: 회의록으로 만들 **녹음 1건**을 고르고 전사가 맞는지 확인해 주세요.", "- 확인: 녹음에 나온 사람에게 기록 [동의](https://x.test/c)를 받았는지 확인해 주세요.", "- 실행(바깥 일): `표 양식`에 붙여 넣기", "",
    "## 근거로 쓴 자료", "- 가상 노트", "## 출처", "- 가상"].join("\n");
  eq(JSON.parse(JSON.stringify(E.checks(TEXT))), [
    { k: "결정", t: "회의록으로 만들 녹음 1건을 고르고 전사가 맞는지 확인해 주세요." },
    { k: "확인", t: "녹음에 나온 사람에게 기록 동의를 받았는지 확인해 주세요." },
    { k: "실행 · 바깥 일", t: "표 양식에 붙여 넣기" }], "확인할 점 — 그 절 항목만 · 머리는 딱지 · 꾸밈 뗌");
  eq(E.checks("## 다른이가 확인·결정할 것\n1. 첫째 확인\n2. 둘째 확인\n## 다음 절\n- 아님").map(c => c.t), ["첫째 확인", "둘째 확인"], "누구의 「확인·결정할 것」이든 · 번호 목록");
  eq(E.checks("## 초안\n- 가\n"), [], "절이 없으면 없음(지어내지 않음)");
  const RS = "후속 1단계까지 미리 준비 · 내부 준비자료라 자료 자체는 따로 확정할 필요 없어요 — 가상 몫은 「남은 결정·실행」 3건 · 컨펌은 다음 단계로 넘길 때만";
  eq(JSON.parse(JSON.stringify(E.reason(RS))), { ahead: 1, useNow: true, decide: false, text: "" }, "안내 — 미리 준비 · 바로 써도 됨 · 배정 건수 뗌");
  const rd = E.reason("가상 결정이 걸린 단계 — 초안의 「남은 결정·실행」 2건만 보고 정해 주세요 · 컨펌하면 다음 단계, 고칠 점은 의견으로");
  ok(rd.decide && rd.text === "" && !rd.useNow, "안내 — 결정이 걸린 단계 · 상투어 뗌 " + JSON.stringify(rd));
  eq(E.reason("같은 결과 자리(잠금)를 쓰는 일이 먼저 돌아요 — 다음 차례").text, "같은 결과 자리(잠금)를 쓰는 일이 먼저 돌아요 — 다음 차례", "모르는 꼴은 원문 그대로");
  const NX = "초안은 바로 써도 돼요 — 다음 단계로 넘길 때 컨펌 → 다음 단계: 가-2 표로 옮기기 — ⏳ 양식만 있음 · 고칠 점은 의견으로(단계당 3번)";
  const n1 = E.next(NX); ok(n1.after === "가-2 표로 옮기기" && n1.limit === "단계당 3번" && n1.useNow && !n1.decide, "「컨펌 → 다음 단계:」 꼴 " + JSON.stringify(n1));
  const n2 = E.next("가상 결정: 가-1 고르기 → 컨펌 뒤 다음 단계: 가-2 옮기기 · 고칠 점은 의견으로(단계당 3번)"); ok(n2.decide === "가-1 고르기" && n2.after === "가-2 옮기기", "「누구 결정: … → 컨펌 뒤」 꼴 " + JSON.stringify(n2));
  const n3 = E.next("가상이 직접(판·대상 확인 뒤): 가상 집행 시작 · 준비자료 컨펌 뒤 이 일의 남은 단계 없음 — 노트에서 완료 체크"); ok(n3.direct === "가상 집행 시작" && n3.end === "이 일의 남은 단계 없음 — 노트에서 완료 체크" && !n3.after, "「직접(…): … · 준비자료 컨펌 뒤 남은 단계 없음」 꼴 " + JSON.stringify(n3));
  /* 목적 — 출처 묶음만 떼고 기한 · 본문 속 「」 · 날짜만 있는 괄호는 남김 */
  eq(E.purpose("프로젝트 목표 — 가상 공연을 한 번 한다. 크게 벌리지 않는다. 3월 31일까지 마친다. 넷째 문장."), "가상 공연을 한 번 한다. 크게 벌리지 않는다. 3월 31일까지 마친다.", "셋째 문장 뒤라도 기한은 남김");
  eq(E.purpose("프로젝트 「가」 목표 — 「가 상품」을 낸다: 함량 확인 포함 (2026-12-31까지)."), "「가 상품」을 낸다: 함량 확인 포함 (2026-12-31까지).", "본문 속 「」: 는 출처가 아님 · 기한 괄호 남김");
  eq(E.purpose("태스크 목적 — 가상 일을 끝낸다 (2026-01-02 가상 결정). 둘째 (2026-02-03)."), "가상 일을 끝낸다. 둘째 (2026-02-03).", "기록 꼬리(날짜 누구)만 뗌 · 날짜만 있는 괄호는 둠");
  eq(E.purpose("강의 목적 — https://x.test/v · 쓰는 프로젝트 「가」: 배운 것을 쓴다. 결과는 남긴다. · 결과물: 가상"), "배운 것을 쓴다. 결과는 남긴다.", "주소 출처 · 결과물 꼬리 뗌");
  /* 화면 — 첫 칸 차례(2026-12-27 동욱 「우선 지금 할 일 … 이유 · 경과는 필요시 펼침」): 결정할 것 → 안건 → 확인할 점(2개) → 확정하면 → 확정 전에도 → 확정 · 고칠 점 적기 → 접힌 맥락(왜 시작했나 → 그동안 한 일 → 지금 필요한 것) */
  const doc = { version: 1, updatedAt: NOW, items: [it("q1", "review", { href: "../pw/#t/x", step: "가-1 녹음 정리 — 🔑 가상 계정 로그인", reason: RS, next: NX, text: TEXT, summary: "녹음 1건을 표 회의록으로 만드는 순서 초안",
    goal: "태스크 목적 — 가상 회의록을 1월 10일까지 표로 남긴다. 둘째 문장. 셋째 문장.", why: "열린 태스크 · 완료 기준 0/2 · 업무 판정 배정 · 기준판 abc" })] };
  V.opsSetBoard(doc); S.opsRead = true; S.opsCmdRead = true;
  const d = V.opsDetail(O.itemOf(S.ops, "q1"), NOW), first = unmk(d.split("</section>")[0]), rest = d.slice(first.length);
  const at = (re) => { const m = re.exec(first); return m ? m.index : -1; };
  const order = [/ops-doc-k">결정할 것</, /<dt>안건<\/dt>/, /<dt>내가 정할 것<\/dt>/, /<dt>확인할 점<\/dt>/, /<dt>확정하면<\/dt>/, /<dt>확정 전에도<\/dt>/, /data-a="accept"/, /data-act="opsfix"/, /data-k="opsCtx:q1"/, /<dt>왜 시작했나<\/dt>/, /<dt>그동안 한 일<\/dt>/, /<dt>지금 필요한 것<\/dt>/].map(at);
  ok(order.every((v, i) => v > 0 && (!i || v > order[i - 1])), "첫 칸 차례 " + JSON.stringify(order));
  ok(/<dt>내가 정할 것<\/dt><dd class="ops-chk"><ol class="ops-chk"><li>회의록으로 만들 녹음 1건을 고르고 전사가 맞는지 확인해 주세요<\/li><\/ol>/.test(unmk(first)), "내 결정 먼저 — 결정 줄은 「내가 정할 것」으로(확인할 점과 겹치지 않게)");
  ok(/<dt>확인할 점<\/dt><dd class="ops-chk"><ol class="ops-chk"><li><span class="ops-tag t-none">확인<\/span> 녹음에 나온 사람에게 기록 동의를 받았는지 확인해 주세요\.<\/li><li><span class="ops-tag t-none">실행 · 바깥 일<\/span> 표 양식에 붙여 넣기<\/li><\/ol>/.test(unmk(first)) && !/<dt>확인할 점 \(나머지\)/.test(rest), "확인할 점 — 결정 줄을 뺀 나머지 둘");
  ok(!/\*\*|\]\(https|`/.test(first) && !/3건|「남은 결정·실행」|기준판|업무 판정/.test(first), "첫 칸에 꾸밈 문법 · 배정 건수 · 기술 조각 없음");
  ok(/<dt>왜 시작했나<\/dt><dd class="ops-goal"><span class="ops-tag t-none">목표<\/span> 가상 회의록을 1월 10일까지 표로 남긴다\. 둘째 문장\./.test(first), "목적(시작 이유 대신) — 기한 그대로");
  ok(/이 자료가 맞다고 정해요 → 다음 단계 「가-2 표로 옮기기」 시작/.test(first) && /<dt>확정 전에도<\/dt><dd>자료는 지금 바로 써도 되고, 다른 업무는 계속 진행돼요 — 확정은 자료만 정하는 일이에요/.test(first), "확정하면(다음 단계) · 확정 범위(바로 써도 · 다른 업무 계속 · 자료만)");
  ok(/가상 작업실(?: 열기|에서 이어 하기)/.test(first) && first.indexOf("ops-app") < first.indexOf('class="ops-dl ops-doc-t"'), "그 앱 열기 — 맨 위");
  ok(/<dt>미리 준비<\/dt><dd>다음 1단계까지/.test(rest) && /<dt>직접 할 일<\/dt><dd class="ops-me">가상 계정 로그인/.test(rest) && /<dt>판단 이유<\/dt><dd>열린 태스크 · 완료 기준 0\/2<\/dd>/.test(rest) && /\(고치기는 단계당 3번까지\)/.test(rest), "더 보기 — 미리 준비 · 직접 할 일 · 배정 근거 · 고치는 법");
  ok(rest.includes(esc(RS)) && rest.includes(esc(NX)) && rest.includes("**녹음 1건**"), "원문 보존 — 안내 · 다음 단계 · 본문 그대로(더 보기 · 자료 원문)");
  ok(!/class="fold open" data-k="opsText:q1"/.test(rest) && /전체 자료/.test(rest), "자료 원문은 접힌 「전체 자료」");
});
t("14 보내기 상자(순수) — 같은 명령 · 목록 합치기 · 목록에 오면 뺌 · 모름 = 막음 · 이전 판 지시 · 보낸 글만 비움", () => {
  const B = O.norm(DOC, BASE), I = (id) => O.itemOf(B, id);
  const doc = O.newCmd("revise", I("b-rev"), " 고쳐 ", NOW);
  ok(O.sameCmd(doc, Object.assign({}, doc, { at: NOW + 5 })) && !O.sameCmd(doc, Object.assign({}, doc, { note: "다른 글" })) && !O.sameCmd(doc, Object.assign({}, doc, { rev: "r8" })), "같은 명령 = 일 · 항목 · 판 · 글");
  const out = { cS: { cid: "cS", key: "b-rev", doc, at: NOW, st: "sending" }, cF: { cid: "cF", key: "c-blk", doc: O.newCmd("retry", I("c-blk"), "", NOW), at: NOW, st: "failed" } };
  const M = O.outMerge([], out); eq(M.map(c => c.id), ["cS"], "실패 확인된 것은 목록에 안 끼움");
  const st = O.cmdState(M[0], B, NOW, out); ok(st.phase === "sending" && st.open, "보내는 중 = 막음");
  ok(!O.can("accept", I("b-rev"), B, M, NOW, "", out).ok && O.can("retry", I("c-blk"), B, M, NOW, "", out).ok, "보내는 중 항목만 막음 · 실패 확인된 항목은 다시 누를 수 있음");
  const unk = { cU: { cid: "cU", key: "b-rev", doc, at: NOW - 3600000, st: "unknown" } }, MU = O.outMerge([], unk);
  const su = O.cmdState(MU[0], B, NOW, unk); ok(su.phase === "unknown" && su.open && /저장 확인/.test(su.t), "모름 — 오래돼도 막음 · 저장 확인 안내");
  const ru = O.can("accept", I("b-rev"), B, MU, NOW, "", unk); ok(!ru.ok && /저장됐는지 아직 몰라요/.test(ru.why), "모름이면 새 명령 막음");
  ok(O.cmdState(MU[0], B, NOW, { cU: { st: "checking", at: NOW } }).phase === "sending", "확인 중 = 보내는 중으로 막음");
  ok(O.cmdState(MU[0], B, NOW, { cU: { st: "saved", at: NOW } }).phase === "sent", "저장 확인 = 보냄(맥 기다림)");
  const srv = O.cmdNorm([Object.assign({ id: "cS" }, doc)]);
  const r = O.outSync(out, srv); ok(!r.out.cS && r.out.cF && r.landed.length === 1 && r.landed[0].cid === "cS", "서버 목록에 오면 상자에서 뺌");
  eq(O.outMerge(srv, out).map(c => c.id), ["cS"], "서버 목록과 겹치면 한 번만");
  ok(O.outSync({ cF: out.cF }, O.cmdNorm([Object.assign({ id: "cF" }, out.cF.doc)])).landed.length === 1, "실패로 봤던 것도 목록에 오면 저장된 것");
  eq([O.afterPut(null), O.afterPut({ code: "unavailable" }), O.afterPut({ code: "conflict" })], ["saved", "check", "check"], "보내기 결과 — 실패는 늘 읽어서 확인");
  eq([O.afterRead(null, { data: {}, at: "x" }), O.afterRead(null, { data: null, at: null }), O.afterRead(new Error("x"))], ["saved", "failed", "unknown"], "읽기 결과");
  ok(O.draftOld({ t: "글", rev: "r1" }, I("b-rev")) && !O.draftOld({ t: "글", rev: "r7" }, I("b-rev")) && !O.draftOld({ t: "", rev: "r1" }, I("b-rev")) && !O.draftOld({ t: "글", rev: "" }, I("b-rev")), "이전 판 지시 판정");
  ok(O.draftSent({ t: "  고쳐 " }, doc) && !O.draftSent({ t: "고쳐 더" }, doc) && !O.draftSent(null, doc), "보낸 글 그대로일 때만 비움");
});

t("16 자료가 쌓여도 — 배지 · 첫 화면은 「내 결정 N건」으로 부풀리지 않음 · 최근 자료가 맨 위 · 보류 · 겹친 항목 숨기지 않음", () => {
  const items = [];
  for (let i = 0; i < 40; i++) items.push(it("r" + i, "review", { summary: "가상 초안 " + i, updatedAt: NOW - (i + 1) * 3600000, project: i % 2 ? "가상 A" : "가상 B" }));
  items.push(it("new1", "review", { summary: "가상 새 자료", updatedAt: NOW - 1000, project: "가상 C" }));
  items.push(it("b1", "blocked", { reason: "가상 승인 필요", updatedAt: NOW - 2000, project: "가상 A" }));
  items.push(it("w1", "running", { project: "가상 A" }), it("w2", "waiting", { project: "가상 B" }), it("w3", "ready", { project: "가상 C" }));
  const B = O.norm({ version: 1, updatedAt: NOW - 1000, items }, BASE), g = O.glance(B, [], NOW);
  ok(g.badge === 0 && g.first.id === "new1" && g.latest.id === "new1", "오류 없음 → 경고 배지 0 · 첫 줄 = 가장 최근 자료(옛 초안 아님)");
  const ti = O.tabInfo(g);
  ok(ti.badge === "" && ti.tone === "" && /내 결정 0개/.test(ti.aria) && /AI 준비 자료 41개\(승인 · 완료 아님\)/.test(ti.aria) && /처리 중 1개/.test(ti.aria) && /대기 2개/.test(ti.aria) && /밖에서 할 일 남음 1개/.test(ti.aria) && /계속 진행/.test(ti.aria), "탭 — 준비 자료는 결정으로 안 셈(배지 없음) · 읽어 주는 글에 따로: " + JSON.stringify(ti));
  /* 동욱만 정할 결정이 있으면 — 배지는 내 결정 수(조용한 숫자) · 첫 줄은 그 결정 · 최근 자료는 따로 남김 */
  const dd = "## 초안\n가상 표\n\n## 남은 결정·실행 (동욱)\n- 결정: 다음 주 예산 비중\n";
  const gd = O.glance(O.norm({ version: 1, updatedAt: NOW - 1000, items: items.concat([it("dec1", "review", { summary: "가상 결정 자료", text: dd, updatedAt: NOW - 5000 })]) }, BASE), [], NOW);
  const td = O.tabInfo(gd);
  ok(td.badge === "1" && td.tone === "" && /^내 결정 1개/.test(td.aria) && gd.first.id === "dec1" && gd.latest.id === "new1", "결정 있음 → 배지 1(경고 아님) · 첫 줄 = 결정 · 최근 자료 따로: " + JSON.stringify([td, gd.first.id, gd.latest.id]));
  const te = O.tabInfo(O.glance(O.norm({ version: 1, items: items.concat([it("e1", "error", { updatedAt: NOW - 500 })]) }, BASE), [], NOW));
  ok(te.badge === "1" && te.tone === "warn" && /^오류 1개/.test(te.aria), "오류만 경고 숫자");
  ok(O.tabInfo(O.glance(O.norm({ version: 1, paused: true, items }, BASE), [], NOW)).badge === "⏸", "멈춤");
  eq(O.tabInfo({ show: false }), { badge: "", tone: "", aria: "" }, "판 없음");
  eq(O.sort(B.items).slice(0, 2).map(x => x.id), ["new1", "r0"], "목록 — 자료는 최근 것부터");
  ok(O.sort(B.items).length === items.length && O.filter(O.sort(B.items), { st: "stuck" }).map(x => x.id).join() === "b1", "보류 · 모든 항목 그대로(숨기지 않음)");
  const G = O.overview(B.items);
  ok(G[0].key === "project:가상 C" && G[0].latest.id === "new1", "개관 — 최근에 움직인 묶음 먼저 · 최근 자료: " + G.map(x => x.key));
  const A = G.filter(x => x.key === "project:가상 A")[0];
  ok(A.c.blocked === 1 && A.c.decide === 20 && A.c.running === 1 && A.latest.id === "r1", "묶음 수 · 최근 자료 = 그 묶음 가장 최근");
  ok(O.STATES.review.label === "준비된 자료" && O.STATES.blocked.label === "밖에서 할 일 남음" && /계속 진행/.test(O.STATES.review.help) && /계속 진행/.test(O.STATES.blocked.help), "상태 이름 · 안내");
  ok(/기다리지 않아요/.test(O.decideText({ state: "review" })) && O.decideText({ state: "waiting" }) === "", "결정할 것 — 강요하지 않음");
  ok(O.STATES.accepted.help.indexOf("완료는 아니에요") >= 0, "확정 ≠ 완료(자동 컨펌인 척 안 함)");
});

/* ---------- 15 실제 보내기 흐름 — home-ops-view.js opsSend 를 가짜 저장소(BRAINY.put · read 계약 그대로)로 돌린다 ---------- */
/* ---------- 🤝 일 다 맡기기 (2026-12-25) ---------- */
const DLG = () => {
  const d = JSON.parse(JSON.stringify(DOC)); d.items = d.items.filter(Boolean);
  d.caps = ["delegate", "itemPause", "context", "refresh", "모르는칸"];
  d.delegate = { on: true, id: "c9", startedAt: NOW - 20 * 60000, resumeAt: NOW + 10 * 60000, end: "", status: "가상 상태", made: 3, prepped: 2, refreshed: 1, failed: 0, rounds: 2, handedBy: { decide: 1, me: 1, 가짜: 5 } };
  const at = (id) => d.items.find(x => x.id === id);
  Object.assign(at("b-rev"), { context: { why: "가상 왜", before: ["가상 앞 태스크 (12/20 끝) — 가상 기록", "", 3], done: ["가상 끝낸 것"], log: ["가상 기록"], accepted: [] }, delegate: { did: "초안 새 판 만듦", kind: "decide", handoff: "내가 정할 것 — 가상" } });
  Object.assign(at("c-blk"), { paused: true, context: { why: "", before: [] }, delegate: { did: "", kind: "me", handoff: "바깥 단계 — 가상" } });
  Object.assign(at("a-run"), { delegate: { did: "다음 단계 미리 준비", kind: "nope", handoff: "버릴 글" } });
  return d;
};
t("20 자동 진행(옛 일 다 맡기기 · 순수) — caps · 요약 · 항목 맥락 · 단추 규칙 · 명령 모양 · 옛 판 호환", () => {
  const B = O.norm(DLG(), BASE);
  eq(Object.keys(B.caps), ["delegate", "itemPause", "context", "refresh"], "아는 caps 만");
  ok(B.delegate.on && B.delegate.made === 3 && B.delegate.handedBy.decide === 1 && !("가짜" in B.delegate.handedBy), "요약 — 모르는 갈래 버림");
  const b = O.itemOf(B, "b-rev"), c = O.itemOf(B, "c-blk"), a = O.itemOf(B, "a-run");
  eq(b.context.before, ["가상 앞 태스크 (12/20 끝) — 가상 기록"], "이전 태스크 — 빈 줄 · 글 아닌 것 버림");
  ok(b.context.why === "가상 왜" && c.context === null, "빈 맥락은 null");
  ok(c.paused === true && b.paused === false, "개별 멈춤");
  ok(a.deleg.did && a.deleg.kind === "" && a.deleg.handoff === "", "모르는 갈래 — 넘긴 까닭 비움");
  /* 옛 실행기 판 — caps · delegate 없음 */
  const old = O.norm(Object.assign(JSON.parse(JSON.stringify(DOC)), { items: DOC.items.filter(Boolean) }), BASE);
  ok(old.delegate === null && !old.caps.delegate && O.itemOf(old, "b-rev").context === null, "옛 판 — 새 칸 없음");
  ok(/옛 판/.test(O.can("delegate", null, old, [], NOW).why) && /옛 판/.test(O.can("pauseOne", O.itemOf(old, "b-rev"), old, [], NOW).why), "옛 실행기 — 자동 진행 · 이 일 스위치 꺼짐");
  /* 단추 규칙 */
  ok(/이미 자동 진행 중/.test(O.can("delegate", null, B, [], NOW).why) && O.can("undelegate", null, B, [], NOW).ok, "켜져 있으면 멈추기만");
  const off = O.norm(Object.assign(DLG(), { delegate: { on: false, end: "done" } }), BASE);
  ok(O.can("delegate", null, off, [], NOW).ok && /자동 진행 중이 아니에요/.test(O.can("undelegate", null, off, [], NOW).why), "끝났으면 다시 맡길 수 있음");
  ok(/전체 일시정지/.test(O.can("delegate", null, O.norm(Object.assign(DLG(), { paused: true, delegate: null }), BASE), [], NOW).why), "전체 일시정지 중엔 시작 안 함");
  const open = O.cmdNorm([{ id: "c1x", action: "delegate", itemId: "", rev: "", at: NOW - 1000 }]);
  ok(/처리하는 중/.test(O.can("delegate", null, off, open, NOW).why) && /처리하는 중/.test(O.can("pause", null, off, open, NOW).why), "보낸 맡기기를 처리하는 동안 판 전체 명령 막음(두 번 방지)");
  ok(O.can("pauseOne", b, B, [], NOW).ok && /이미 꺼져/.test(O.can("pauseOne", c, B, [], NOW).why) && O.can("resumeOne", c, B, [], NOW).ok, "이 일만 멈춤 · 다시");
  /* 명령 모양 — 판 전체 pause 계약은 그대로 */
  eq(O.newCmd("delegate", b, "무시", NOW), { action: "delegate", itemId: "", rev: "", note: "", at: NOW }, "맡기기는 판 전체");
  eq(O.newCmd("undelegate", null, "", NOW), { action: "undelegate", itemId: "", rev: "", note: "", at: NOW }, "멈추기도 판 전체");
  eq(O.newCmd("pauseOne", c, "", NOW), { action: "pause", itemId: "c-blk", rev: "", note: "", at: NOW }, "이 일만 멈춤 → pause + itemId");
  ok(O.newCmd("pauseOne", null, "", NOW) === null, "항목 없이 이 일만 멈춤 없음");
  eq(O.newCmd("pause", b, "", NOW), { action: "pause", itemId: "", rev: "", note: "", at: NOW }, "pause 는 늘 판 전체(옛 계약)");
  ok(O.actLabel({ action: "pause", itemId: "c-blk" }) === "이 일 자동 진행 끔" && O.actLabel({ action: "pause", itemId: "" }) === "전체 일시정지" && O.actLabel({ action: "delegate" }) === "자동 진행 시작" && O.actLabel({ action: "undelegate" }) === "자동 진행 종료", "명령 이름");
  /* 접수 글 · 화면 값 */
  ok(/자동 진행을 시작했어요/.test(O.cmdState({ id: "k", action: "delegate", itemId: "", rev: "", at: NOW }, Object.assign({}, B, { acks: { k: { ok: true } } }), NOW).t), "맡기기 접수 글");
  const V = O.delegateView(B, NOW);
  eq(V.handed.map(x => x.id), ["b-rev", "c-blk"], "넘긴 일 — 내가 정할 것 먼저");
  ok(V.did.length === 2 && /초안 3/.test(V.tally) && /새 판 1/.test(V.tally) && /넘긴 일 2/.test(V.tally) && /10분 뒤/.test(V.wait) && /20분 전/.test(V.since), "셈 · 다음 진행: " + JSON.stringify([V.tally, V.wait, V.since]));
  ok(O.delegateView(old, NOW) === null, "맡긴 적 없으면 칸 값 없음");
  ok(O.glance(B, [], NOW).delegating === true, "첫 화면 — 맡겨 진행 중");
});
t("21 자동 진행 화면 — 위 단추 · 진행 칸 · 넘긴 일 링크 · 왜/이전 태스크 · 이 일만 멈춤 · 옛 실행기면 꺼짐", () => {
  const vm = require("vm");
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ctx = { OPS: O, OPSL: require(path.join(ROOT, "src", "home-ops-lane.js")), OPLN: require(path.join(ROOT, "src", "home-ops-learn.js")), S: { tab: "today", db: {}, readOnly: false, thOpen: {} }, esc, console, Date, Math, JSON, String, Object, Array, encodeURIComponent, decodeURIComponent,
    lsGet: () => null, lsPut: () => {}, tdCur: () => "ops", render() {}, softRender() {}, grow() {}, lastHash: "",
    foldHtml: (k, h, b, o) => '<div class="fold' + ((o && o.open) ? " open" : "") + '" data-k="' + k + '"><button class="fhead">' + h + "</button><div class=\"fbody\">" + b + "</div></div>",
    location: { href: BASE, hash: "#today/ops", pathname: "/brainy/home/index.html", search: "" }, history: { replaceState() {} },
    navigator: { onLine: true }, setInterval() {}, setTimeout() {}, clearTimeout() {},
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" },
    window: { BRAINY: { put() {}, read() {} }, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }, matchMedia: () => ({ matches: false, addEventListener() {} }) };
  opsTestContext(ctx);
  vm.runInContext(src("src/home-ops-view.js") + "\n" + src("src/home-ops-board.js") + "\n;this.__v = { viewOpsBoard, opsStrip, opsDetail, opsSetBoard };", ctx);
  const V = ctx.__v, S = ctx.S;
  V.opsSetBoard(DLG()); S.opsRead = true; S.opsCmdRead = true; S.opsCmds = [];
  const h = V.viewOpsBoard();
  ok(/data-a="undelegate"[^>]*>■ 자동 진행 종료</.test(h) && !/data-a="undelegate"[^>]*disabled/.test(h), "켜짐 — 멈춤 단추 켜짐");
  ok(/자동 진행 중/.test(h) && /초안 3 · 새 판 1 · 미리 준비 2 · 넘긴 일 2/.test(h) && /가상 상태/.test(h), "진행 칸 — 셈 · 상태");
  ok(/class="ops-dg-a" href="#today\/ops\/b-rev" data-act="opsopen"/.test(h) && /내가 정할 것 — 가상/.test(h) && /바깥 단계 — 가상/.test(h), "넘긴 일 — 까닭 · 바로 열기");
  ok(h.indexOf("그때 정하라고 넘긴 것 1") >= 0 && h.indexOf("직접 할 일 · 바깥 일 1") >= 0, "넘긴 일 갈래 수");
  ok(/▶ 자동 진행 중/.test(V.opsStrip()), "첫 화면 한 줄 알약");
  const d = V.opsDetail(O.itemOf(S.ops, "b-rev"), NOW);
  const dTop = d.split("</section>")[0], dMore = d.slice(dTop.length);
  ok(/<dt>왜 시작했나<\/dt><dd[^>]*>가상 왜<\/dd>/.test(dTop) && dTop.indexOf("왜 시작했나") > dTop.indexOf("ops-doc-k") && dTop.indexOf("왜 시작했나") > dTop.indexOf('data-act="opschat"'), "맥락 — 왜 시작했나(맥이 올린 이유 그대로)는 지금 할 일 · 결정 · 단추 아래 접기(2026-12-27)");
  ok(!/<dt>이전 태스크<\/dt>/.test(d) && /<dt>연결 태스크<\/dt>/.test(dMore) && /가상 앞 태스크/.test(dMore) && !/가상 앞 태스크/.test(dTop), "과목 칸의 before 는 「연결 태스크」로 자세히 쪽에(맥락 위에는 안 올림)");
  ok(/<dt>그동안 한 일<\/dt>/.test(dTop) && /자동 진행<\/span> 초안 새 판 만듦/.test(dTop) && /끝냄<\/span> 가상 끝낸 것/.test(dTop) && /기록<\/span> 가상 기록/.test(dTop) && !/원문 \d+줄/.test(dTop) && ["만든 자료</span> 요약", "자동 진행</span>", "기록</span> 가상 기록", "끝냄</span>"].map(k => dTop.indexOf(k)).every((v, i, a) => v > 0 && (!i || v > a[i - 1])), "맥락 — 실제 요약 먼저 · 이어서 진행 기록(최근 것 먼저) · 원문 줄 수 말 없음");
  ok(/<dt>지금 필요한 것<\/dt>/.test(dTop) && /내가 정할 것 — 가상/.test(dTop), "맥락 — 지금 필요한 것 + 맥이 넘긴 까닭");
  ok(/role="switch" aria-checked="true" data-act="opscmd" data-a="pauseOne" data-id="b-rev"/.test(d) && /이 일 자동 진행 <b>켬<\/b>/.test(d), "이 일 스위치(켬)");
  const c = V.opsDetail(O.itemOf(S.ops, "c-blk"), NOW);
  ok(/aria-checked="false" data-act="opscmd" data-a="resumeOne"/.test(c) && /⏸ 이 일 꺼 둠/.test(c) && /자동 진행에서 빠짐 — 이 일 꺼 둠/.test(c) && /<dt>왜 시작했나<\/dt><dd[^>]*><span class="muted">맥이 시작 이유를 올리지 않았어요\(기록 없음\)/.test(c) && !/손대지 않았어요/.test(c) && /준비만 함<\/span> 다음 단계 c-blk/.test(c) && /실행 보류<\/span> 바깥 단계는 맥이 실행하지 않았어요/.test(c), "멈춘 일 — 다시 단추 · 빈 맥락은 「기록 없음」(지어내지 않음) · 실행 보류는 준비만 · 「손대지 않았다」 단정 없음");
  /* 끝난 판 · 옛 실행기 */
  V.opsSetBoard(Object.assign(DLG(), { delegate: { on: false, end: "done", made: 4 } }));
  const h2 = V.viewOpsBoard();
  ok(/data-a="delegate"[^>]*>▶ 자동 진행 시작</.test(h2) && /할 수 있는 일을 다 진행하고 끝났어요/.test(h2), "끝남 — 다시 맡길 수 있음 · 끝난 까닭");
  const old = JSON.parse(JSON.stringify(DOC)); old.items = old.items.filter(Boolean); V.opsSetBoard(old);
  const h3 = V.viewOpsBoard(), d3 = V.opsDetail(O.itemOf(S.ops, "b-rev"), NOW);
  ok(/data-a="delegate"[^>]*disabled/.test(h3) && /맥 실행기를 새 판으로/.test(h3), "옛 실행기 — 단추 꺼짐 · 까닭");
  ok(!/pauseOne|resumeOne/.test(d3) && !/자동 진행<\/span>|<dt>최근 끝낸 다른 태스크/.test(d3) && /<dt>왜 시작했나<\/dt>/.test(d3) && !/끝냄<\/span>|기록<\/span>/.test(d3), "옛 판 — 새 줄 없음 · 맥락 칸은 있되 없는 기록(끝냄 · 기록)은 지어내지 않음");
  ok(!/맡기기|맡긴 뒤|맡겨 진행|전체 멈춤|다시 돌리기/.test(h + h2 + h3 + d + c + d3 + V.opsStrip()), "옛 이름(일 다 맡기기 · 전체 멈춤) 화면에 없음");
});
t("22 맥락 줄 — 요약 먼저 · 단정 없음 · 칸(OPSL.lane)대로 지금 할 것 · 원본 주의 · 연결 태스크", () => {
  const vm = require("vm");
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ctx = { OPS: O, OPSL: require(path.join(ROOT, "src", "home-ops-lane.js")), OPLN: require(path.join(ROOT, "src", "home-ops-learn.js")), S: { tab: "today", db: {}, readOnly: false, thOpen: {} }, esc, console, Date, Math, JSON, String, Object, Array, encodeURIComponent, decodeURIComponent,
    lsGet: () => null, lsPut: () => {}, tdCur: () => "ops", render() {}, softRender() {}, grow() {}, lastHash: "",
    foldHtml: (k, h, b, o) => '<div class="fold' + ((o && o.open) ? " open" : "") + '" data-k="' + k + '"><button class="fhead">' + h + "</button><div class=\"fbody\">" + b + "</div></div>",
    location: { href: BASE, hash: "#today/ops", pathname: "/brainy/home/index.html", search: "" }, history: { replaceState() {} },
    navigator: { onLine: true }, setInterval() {}, setTimeout() {}, clearTimeout() {},
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" },
    window: { BRAINY: { put() {}, read() {} }, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }, matchMedia: () => ({ matches: false, addEventListener() {} }) };
  opsTestContext(ctx);
  vm.runInContext(src("src/home-ops-view.js") + "\n" + src("src/home-ops-board.js") + "\n;this.__v = { viewOpsBoard, opsStrip, opsDetail, opsSetBoard };", ctx);
  const V = ctx.__v, S = ctx.S;
  const STORY = (id, st, x, v) => { V.opsSetBoard({ version: 1, updatedAt: NOW, items: [it(id, st, x)] }); S.opsRead = true; S.opsCmdRead = true; const d = V.opsDetail(O.itemOf(S.ops, id), NOW); const top = unmk(d.split("</section>")[0]); const m = /<dt>지금 필요한 것<\/dt><dd[^>]*>(.*?)<\/dd>/.exec(top); return { top, need: m ? m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ") : "", d }; };
  /* 그동안 한 일 */
  const a = STORY("s1", "review", { summary: "가상 요약 문장", text: "줄1\n줄2", step: "가-1 가상 단계", kind: "course", href: "../course/#c1" });
  ok(/<li><span class="ops-tag t-good">만든 자료<\/span> 가상 요약 문장<\/li>/.test(a.top) && !/원문 \d+줄|손대지 않았|단계 s1/.test(a.top) && a.top.split("가상 요약 문장").length === 2, "요약이 맨 앞 · 단계명 · 원문 줄 수 · 손대지 않음 단정 없음 · 아래 표에 되풀이 없음");
  const b = STORY("s2", "review", { step: "가-2 요약 없는 단계" });
  ok(/지금 단계<\/span> 가-2 요약 없는 단계/.test(b.top) && b.top.split("가-2 요약 없는 단계").length === 2, "요약이 없을 때만 단계 · 안건에 되풀이 없음");
  const c = STORY("s3", "review", { summary: "가상 요약" });
  ok(!/손대지 않았/.test(c.d) && /맥이 올린 진행 기록이 없어요|만든 자료/.test(c.top), "자동 진행 기록이 비어도 손대지 않았다는 말 없음");
  /* 지금 필요한 것 — 칸별 */
  const TXT = (l) => "## 초안\n가상\n\n## 남은 결정·실행\n" + l;
  ok(/실습에서 정할 것 1개 회의 장소를 고르세요/.test(STORY("p1", "review", { kind: "course", summary: "가상", text: TXT("- 결정: 회의 장소를 고르세요.") }).need) && !/결정 1개|결정 없음/.test(STORY("p1", "review", { kind: "course", summary: "가상", text: TXT("- 결정: 회의 장소를 고르세요.") }).need), "실습은 결정으로 안 보이고 「실습에서 정할 것」");
  ok(/실습.*직접 해 볼 단계/.test(STORY("p2", "review", { kind: "course", summary: "가상" }).need), "실습 — 직접 해 볼 단계");
  const dc = STORY("d1", "review", { summary: "가상 안을 권합니다.", step: "가-3 선택" }).need;
  ok(/결정/.test(dc) && !/결정 없음/.test(dc), "결정 칸 — 고를 항목이 없어도 「결정 없음」 오표기 없음: " + dc);
  ok(/현장 확인.*가-4 방문 일정 확인/.test(STORY("f1", "review", { summary: "가상 안내", step: "가-4 방문 일정 확인" }).need), "현장 — 할 행동");
  ok(/실측 · 대조.*가-5 수치 대조/.test(STORY("k1", "review", { summary: "가상 안내", step: "가-5 수치 대조" }).need), "실측 — 할 행동");
  ok(/자료 필요.*원문 자료가 없어/.test(STORY("m1", "review", { summary: "원문 자료가 없어 못 만들었어요" }).need), "자료 필요 — 없는 것");
  ok(/마무리.*동욱이 직접 마무리/.test(STORY("e1", "ready", { reason: "동욱이 직접 마무리" }).need), "마무리 — 할 행동(대기 중에도)");
  /* ⚠ 원본 주의 · 연결 태스크 · 경과 순서 */
  ok(/원본 주의.*원본 메모가 달라졌어요/.test(STORY("w1", "review", { summary: "가상", reason: "⚠ 원본 메모가 달라졌어요" }).need), "⚠ 이유 — stale 과 별개로 주의");
  const r = STORY("r1", "blocked", { summary: "가상 절차" });
  ok(/준비만 함<\/span> 가상 절차/.test(r.top) && /실행은 안 했어요/.test(r.top), "실행 보류 — 준비만");
  /* 맥이 올린 흐름(x.flow) — 있으면 칸 추정보다 먼저 · 대기하는 실습이 결재처럼 안 보임 · 없으면 위 기존 의뢰 그대로 */
  const FL = (kind, flow, st, x) => { V.opsSetBoard({ version: 1, updatedAt: NOW, items: [it("fl", st || "review", Object.assign({ kind: "course", summary: "가상", text: TXT("- 결정: 회의 장소를 고르세요."), flow: Object.assign({ kind }, flow) }, x))] }); S.opsRead = true; S.opsCmdRead = true; const x0 = O.itemOf(S.ops, "fl"); const t = V.opsDetail(x0, NOW).split("</section>")[0]; const m = /<dt>지금 필요한 것<\/dt><dd[^>]*>(.*?)<\/dd>/.exec(t); return m ? m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ") : ""; };
  const w = FL("wait", { why: "앞 실습이 안 끝났어요", next: "앞 실습을 확정하면 시작", needs: ["가상 선행 실습"] });
  ok(/대기 막힌 이유: 앞 실습이 안 끝났어요 · 먼저 필요한 것: 가상 선행 실습 · 다시 시작: 앞 실습을 확정하면 시작.*결재할 것은 아니에요/.test(w) && !/실습에서 정할 것|결정 1개/.test(w), "wait — 막힌 이유 · 재개 조건 · 결재 아님(결정 줄 없음): " + w);
  const SW = "⚠ 이 판 뒤에 원본이 바뀌었어요 — 컨펌하면 확정하지 않고 새 판을 만들어요 · ⏸ 선행 결과 대기";
  const sw = FL("wait", { why: "선행 가상 실습이 안 끝났어요", next: "앞 실습 확정 뒤", needs: ["가상 실습", "동욱 로그인"] }, "review", { reason: SW });
  ok(/원본이 바뀌어 이전 자료는 참고용이에요\./.test(sw) && !/컨펌하면|새 판을 만들어요/.test(sw) && /⏸ 선행 결과 대기/.test(sw), "flow 있으면 원본 변경 경고만 짧게 · 컨펌 안내 없음 · 다른 경고는 유지: " + sw);
  const DD = (kind, flow, st, x) => { V.opsSetBoard({ version: 1, updatedAt: NOW, items: [it("fl", st || "review", Object.assign({ kind: "course", summary: "가상", text: TXT("- 결정: 회의 장소를 고르세요."), flow: Object.assign({ kind }, flow) }, x))] }); S.opsRead = true; S.opsCmdRead = true; return V.opsDetail(O.itemOf(S.ops, "fl"), NOW).split("</section>")[0]; };
  const dd = DD("done", { why: "발송 준비" }, "review"), dh = /<p class="ops-doc-h">(.*?)<\/p>/.exec(dd);
  ok(dh && /자료 준비를 마쳤어요\. 실제 실행과 태스크 완료는 따로 확인해요\./.test(dh[1]) && !/이 일은 끝났어요/.test(dh[1]), "done + review 결재서 윗줄은 끝났다고 하지 않음: " + (dh && dh[1]));
  ok(/이 일은 끝났어요/.test(/<p class="ops-doc-h">(.*?)<\/p>/.exec(DD("done", { why: "발송 끝" }, "accepted"))[1]), "done + accepted 는 기존 문구 유지");
  const SW2 = "⚠ 이 판 뒤에 원본이 바뀌었어요 — 컨펌하면 확정하지 않고 새 판을 만들어요 · ⏸ 선행 결과가 아직 없어요 — 앞 실습 확정 뒤";
  const sw2 = FL("wait", { why: "선행 결과가 아직 없어요 — 앞 실습 확정 뒤", next: "앞 실습 확정 뒤" }, "review", { reason: SW2 });
  ok(/원본이 바뀌어 이전 자료는 참고용이에요\./.test(sw2) && (sw2.match(/선행 결과가 아직 없어요/g) || []).length === 1, "wait 원본 주의 뒤 ⏸ 경고는 flow.why 와 같아 한 번만: " + sw2);
  ok(/먼저 필요한 것: 동욱 로그인/.test(sw) && !/먼저 필요한 것: 가상 실습/.test(sw), "why 에 이미 있는 선행 이름은 먼저 필요한 것에서 생략: " + sw);
  const sn = STORY("sn", "review", { summary: "가상", reason: SW }).need;
  ok(/컨펌하면 확정하지 않고 새 판을 만들어요/.test(sn), "flow 없으면 옛 원본 경고 그대로: " + sn);
  ok(/준비 마침 .*발송 준비/.test(FL("done", { why: "발송 준비" }, "review")) && !/끝남/.test(FL("done", { why: "발송 준비" }, "review")), "review 의 done 은 준비 마침(태스크 완료 아님)");
  ok(/보안 판단 .*키 노출/.test(FL("security", { why: "키 노출 여부 확인", next: "공개해도 되는지 정하기" })) && /방향 판단 .*A안/.test(FL("direction", { why: "A안과 B안 중 선택", next: "방향 정하기" })), "security · direction — 판단");
  ok(/직접 할 일 .*현장 방문하기/.test(FL("human", { next: "현장 방문하기" })) && /내부 진행 .*맥이 이어서 정리/.test(FL("ready", { next: "맥이 이어서 정리" })) && /끝남 .*발송 끝/.test(FL("done", { why: "발송 끝" }, "accepted")), "human · ready · done");
  /* 결재 칸 전체(opsDetail · opsActs) — 흐름별로 결정 · 확정 유도가 앞의 설명과 모순되지 않게 */
  const DT = (kind, flow, st, x, ctx) => { V.opsSetBoard({ version: 1, updatedAt: NOW, items: [it("fd", st || "review", Object.assign({ kind: "course", summary: "가상 요약", text: TXT("- 결정: 회의 장소를 고르세요."), href: "../course/#c3" }, kind ? { flow: Object.assign({ kind }, flow) } : {}, x))] }); S.opsRead = true; S.opsCmdRead = true; const x0 = O.itemOf(S.ops, "fd"); if (ctx) Object.assign(x0, ctx); return V.opsDetail(x0, NOW); };
  const sect = (h) => h.split("</section>")[0];
  const wd = DT("wait", { why: "앞 실습", next: "앞 실습 확정 뒤" });
  ok(/지금 상태/.test(sect(wd)) && !/결정할 것/.test(sect(wd)) && !/<dt>확정하면<\/dt>|<dt>확정 전에도<\/dt>|data-a="accept"|data-a="retry"|<dt>내가 정할 것<\/dt>|<dt>실습에서 정할 것<\/dt>/.test(sect(wd)), "wait — 결정할 것 · 확정하면 · 확정 · 다시 시도 · 정할 것 없음");
  ok(/가상 요약/.test(sect(wd)) && /ops-app/.test(sect(wd)) && /data-act="opsfix"/.test(sect(wd)) && /<textarea/.test(wd), "wait — 준비된 자료 · 원래 앱 · 수정 지시는 그대로");
  ok(/뒤에 정할 것/.test(wd) && /회의 장소를 고르세요/.test(wd.slice(wd.indexOf("뒤에 정할 것"))) && !/그때 다시 결재/.test(wd), "wait — 정할 것은 더 보기(뒤에 정할 것) 안 · 재결재 말 없음");
  ok(!/data-a="retry"/.test(sect(DT("wait", { next: "앞일 뒤" }, "blocked", { reason: "자료 없음" }))), "wait 이고 보류여도 다시 시도 유도 없음");
  for (const k of ["ready", "human", "done"]) { const d = sect(DT(k, { next: "다음" })); ok((k === "human" ? /ops-doc-k">지금 할 일<\/span><b class="ops-now">다음 단계 fd<\/b>/ : /지금 상태/).test(d) && !/결정할 것/.test(d) && !/<dt>확정하면<\/dt>|<dt>확정 전에도<\/dt>/.test(d) && /<dt>자료 확정<\/dt><dd>선택이에요/.test(d) && /data-a="accept"/.test(d) && !/btn primary ops-btn" data-act="opscmd" data-a="accept"/.test(d) && /보안 허가 · 발송 · 집행/.test(d) && /ops-app/.test(d), k + " — 재결재 없음 · 확정은 선택(부차 단추) · 자료만"); }
  /* 검수 보완 — 보류(blocked)여도 앞 일 기다림 · 보안/방향 결정 · 맥 내부 진행이면 「지금 할 일」로 행동을 시키지 않는다. 사람 몫(human) · 흐름 없는 보류만 */
  for (const k of ["wait", "security", "direction", "ready", "done"]) { const d = sect(DT(k, { why: "가상", next: "다음" }, "blocked", { step: "가상 단계" })); ok(!/ops-doc-k">지금 할 일/.test(d) && !/ops-now/.test(d), k + " + 보류 — 지금 할 일 아님: " + (/<p class="ops-doc-h">(.*?)<\/p>/.exec(d) || [])[1]); }
  ok(/ops-doc-k">지금 할 일<\/span><b class="ops-now">가상 단계<\/b>/.test(sect(DT("human", { next: "다음" }, "blocked", { step: "가상 단계" }))) && /ops-doc-k">지금 할 일<\/span><b class="ops-now">가상 단계<\/b>/.test(sect(DT(null, null, "blocked", { step: "가상 단계" }))), "human + 보류 · 흐름 없는 보류 — 지금 할 일 그대로");
  ok(!/ops-now/.test(sect(DT("human", { next: "다음" }, "running", { step: "가상 단계" }))), "처리 중(running)은 사람 몫이어도 지금 할 일 아님");
  for (const [k, w2] of [["security", "보안"], ["direction", "방향"]]) { const d = sect(DT(k, { why: "가상" })); ok(/결정할 것<\/span><b class="ops-dec">/.test(d) && new RegExp(w2).test(d) && /<dt>확정하면<\/dt><dd>이 자료만 맞다고 정해요/.test(d) && /아니에요/.test(d) && /이 자료만 확정/.test(d) && !/btn primary ops-btn" data-act="opscmd" data-a="accept"/.test(d), k + " — 실제 결정 요청 · 확정은 자료만"); }
  const ef = sect(DT("wait", { why: "x" }, "error", { reason: "오류" })); ok(/data-a="retry"/.test(ef) && /결정할 것|다시 시도할지/.test(ef), "오류 — 흐름이 있어도 기존 그대로");
  const nf0 = sect(DT(null, null)); ok(/ops-doc-k">결정할 것/.test(nf0) && /<dt>확정하면<\/dt>/.test(nf0) && /btn primary ops-btn" data-act="opscmd" data-a="accept"/.test(nf0), "흐름 없으면 기존 그대로");
  /* 지금 필요한 것에 flow.next/why 가 있으면 DG.handoff 생략 · 없으면 유지 */
  const hd = { deleg: { did: "", kind: "decide", handoff: "가상 넘김문구" } };
  ok(!/가상 넘김문구/.test(sect(DT("wait", { next: "앞일 뒤" }, "review", null, hd))) && !/가상 넘김문구/.test(sect(DT("ready", { why: "이유" }, "review", null, hd))) && /가상 넘김문구/.test(sect(DT(null, null, "review", null, hd))) && /가상 넘김문구/.test(sect(DT("wait", {}, "review", null, hd))), "넘김문구 — flow.next/why 있으면 생략 · 없으면 유지");
  /* 맥 기록은 과거 → 최근 — 맨 뒤를 대표로 · 앞은 더 보기 · 140자 넘는 요약 뒷부분 보존 */
  const cx = sect(DT(null, null, "review", { summary: "가".repeat(139) + "나다라" }, { context: { why: "왜", before: [], log: ["옛 기록", "중간 기록", "최근 기록"], accepted: ["옛 확정", "최근 확정"], done: ["옛 끝냄", "최근 끝냄"] } }));
  const cxAll = DT(null, null, "review", { summary: "가".repeat(139) + "나다라" }, { context: { why: "왜", before: [], log: ["옛 기록", "중간 기록", "최근 기록"], accepted: ["옛 확정", "최근 확정"], done: ["옛 끝냄", "최근 끝냄"] } });
  ok(/기록<\/span> 최근 기록/.test(cx) && !/옛 기록|중간 기록/.test(cx) && /확정<\/span> 최근 확정/.test(cx) && /끝냄<\/span> 최근 끝냄/.test(cx), "대표는 맨 뒤(최근)");
  ok(/<dt>최근 기록 \(나머지\)<\/dt><dd>옛 기록 · 중간 기록<\/dd>/.test(cxAll) && /옛 확정/.test(cxAll) && /옛 끝냄/.test(cxAll) && /<dt>요약 \(나머지\)<\/dt><dd>나다라<\/dd>/.test(cxAll) && !/나다라/.test(cx), "앞 기록 · 요약 뒷부분은 자세히 더 보기에 보존");
  ok(/실습에서 정할 것 1개/.test(STORY("nf", "review", { kind: "course", summary: "가상", text: TXT("- 결정: 회의 장소를 고르세요.") }).need), "flow 없으면 기존대로");
  const doc = DLG(); doc.items.forEach(x => { if (x.id === "b-rev") x.kind = "task"; }); V.opsSetBoard(doc);
  ok(/<dt>최근 끝낸 다른 태스크<\/dt>/.test(V.opsDetail(O.itemOf(S.ops, "b-rev"), NOW)) && !/<dt>연결 태스크<\/dt>/.test(V.opsDetail(O.itemOf(S.ops, "b-rev"), NOW)), "과목이 아닌 칸은 「최근 끝낸 다른 태스크」");
});
function sendRig() {
  const vm = require("vm");
  const DB = {}, log = [], timers = [];
  let putPlan = [], readPlan = [];
  const pend = [];
  const store = {
    put(path, data, at) {
      log.push(["put", path, at]);
      const how = putPlan.shift() || "ok";
      if (at !== null && at !== undefined) return Promise.reject(Object.assign(new Error("must insert"), { code: "test" }));
      if (how === "hang") return new Promise((res, rej) => pend.push({ path, data, res, rej }));
      if (DB[path]) return Promise.reject(Object.assign(new Error("dup"), { code: "conflict" }));
      if (how === "reject") return Promise.reject(Object.assign(new Error("net"), { code: "unavailable" }));
      DB[path] = JSON.parse(JSON.stringify(data));
      if (how === "lost") return Promise.reject(Object.assign(new Error("net"), { code: "unavailable" }));
      return Promise.resolve("t1");
    },
    read(path) {
      log.push(["read", path]);
      const how = readPlan.shift() || "ok";
      if (how === "fail") return Promise.reject(Object.assign(new Error("net"), { code: "unavailable" }));
      return Promise.resolve(DB[path] ? { data: DB[path], at: "t1" } : { data: null, at: null });
    },
    fetch() { return Promise.resolve(null); }
  };
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ctx = { OPS: O, OPSL: require(path.join(ROOT, "src", "home-ops-lane.js")), OPLN: require(path.join(ROOT, "src", "home-ops-learn.js")), S: { tab: "today", db: {}, readOnly: false, thOpen: {} }, esc, console, Date, Math, JSON, String, Object, Array, Promise, encodeURIComponent, decodeURIComponent,
    lsGet: () => null, lsPut: () => {}, tdCur: () => "ops", render() {}, softRender() {}, grow() {}, lastHash: "",
    foldHtml: (k, h, b) => '<div class="fold">' + h + b + "</div>",
    location: { href: BASE, hash: "#today/ops", pathname: "/brainy/home/index.html", search: "" }, history: { replaceState() {} },
    navigator: { onLine: true }, setInterval() {}, setTimeout(fn) { timers.push(fn); return timers.length; }, clearTimeout(i) { timers[i - 1] = null; },
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" },
    window: { BRAINY: store, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }, matchMedia: () => ({ matches: false, addEventListener() {} }) };
  opsTestContext(ctx);
  vm.runInContext(src("src/home-ops-view.js") + "\n" + src("src/home-ops-board.js") + "\n;this.__v = { opsSend, opsAct, opsDetail, opsCmdsAll, opsCan, opsSetBoard, opsDraftPut };", ctx);
  const V = ctx.__v, S = ctx.S;
  const doc = JSON.parse(JSON.stringify(DOC)); doc.items = doc.items.filter(Boolean);
  V.opsSetBoard(doc); S.opsRead = true; S.opsCmdRead = true; S.opsCmds = [];
  const flush = async () => { for (let i = 0; i < 8; i++) await new Promise(r => setImmediate(r)); };
  const cmdsInDb = () => Object.keys(DB).filter(k => k.indexOf("ops.cmd/") === 0);
  const live = () => { S.opsCmds = O.cmdNorm(cmdsInDb().map(k => Object.assign({ id: k.slice(8) }, DB[k]))); };   /* 실시간 목록 도착 흉내 */
  const el = (a) => ({ getAttribute: (k) => a[k] == null ? null : a[k] });
  const item = (id) => O.itemOf(S.ops, id);
  return { V, S, DB, log, timers, pend, flush, cmdsInDb, live, el, item, plan(p, r) { putPlan = p || []; readPlan = r || []; } };
}
const AQ = [];
const ta = (name, fn) => AQ.push([name, fn]);
ta("15a 성공 — 넣기 한 번 · 목록에 오기 전에도 두 번 못 보냄 · 지우기 없음", async () => {
  const R = sendRig(); R.S.opsShown["b-rev"] = "r7";
  R.V.opsSend("accept", "b-rev"); R.V.opsSend("accept", "b-rev"); await R.flush();
  ok(R.log.filter(x => x[0] === "put").length === 1 && R.log[0][2] === null, "넣기 한 번 · 새 문서만 " + JSON.stringify(R.log));
  ok(R.cmdsInDb().length === 1, "서버에 하나");
  const c = R.V.opsCan("accept", R.item("b-rev"), ""); ok(!c.ok, "실시간 목록 전에도 막음");
  R.V.opsSend("accept", "b-rev"); await R.flush(); ok(R.log.filter(x => x[0] === "put").length === 1, "다시 눌러도 안 보냄");
  R.live(); R.V.opsCmdsAll(); ok(!Object.keys(R.S.opsOut).length, "목록에 오면 상자 비움");
  const m = R.S.opsMsg["b-rev"]; ok(!R.S.opsBusy["b-rev"] && (!m || !/못 보냈어요|확인하지 못했어요/.test(m.t)), "보내는 중 풂 · 실패 표시 없음(세 번째 누름엔 막은 이유만)");
});
ta("15b 응답 유실(서버엔 저장됨) — 같은 id 만 읽어 저장 확인 · 다시 보내지 않음 · 서버 문서 그대로 · 지시 칸 비움", async () => {
  const R = sendRig(); R.S.opsShown["c-blk"] = "r1"; R.V.opsDraftPut("c-blk", "가상 자료 넣었어요", "r1");
  R.plan(["lost"]); R.V.opsSend("revise", "c-blk"); await R.flush();
  const puts = R.log.filter(x => x[0] === "put"), reads = R.log.filter(x => x[0] === "read");
  ok(puts.length === 1 && reads.length === 1 && reads[0][1] === puts[0][1], "넣기 한 번 · 같은 id 읽기 한 번 " + JSON.stringify(R.log));
  ok(R.cmdsInDb().length === 1 && R.DB[puts[0][1]].note === "가상 자료 넣었어요", "서버 명령 그대로(지우지 않음)");
  ok(!R.S.opsDraft["c-blk"], "저장 확인 뒤 지시 칸 비움");
  ok(!R.V.opsCan("retry", R.item("c-blk"), "").ok && !R.S.opsMsg["c-blk"], "저장됨 — 새 명령 막음 · 오류 표시 없음");
  for (const f of R.timers) if (f) f(); await R.flush();
  ok(R.log.filter(x => x[0] === "put").length === 1, "시간이 지나도 자동 재전송 없음");
});
ta("15c 서버에 없음 확인 — 못 보냈어요 · 글 그대로 · 다시 누르면 같은 id 한 번 · 늦게 들어간 앞 것이 있어도 하나", async () => {
  const R = sendRig(); R.S.opsShown["c-blk"] = "r1"; R.V.opsDraftPut("c-blk", "가상 지시", "r1");
  R.plan(["reject"]); R.V.opsSend("revise", "c-blk"); await R.flush();
  ok(/못 보냈어요/.test(R.S.opsMsg["c-blk"].t) && R.S.opsDraft["c-blk"].t === "가상 지시" && R.cmdsInDb().length === 0, "실패 — 글 그대로 · 서버에 없음");
  ok(R.V.opsCan("revise", R.item("c-blk"), "가상 지시").ok && !R.S.opsBusy["c-blk"], "사람이 다시 누를 수 있음");
  const first = R.log.filter(x => x[0] === "put")[0][1];
  R.DB[first] = { action: "revise", itemId: "c-blk", rev: "r1", note: "가상 지시", at: NOW };   /* 앞 넣기가 늦게 들어감 */
  R.V.opsSend("revise", "c-blk"); await R.flush();
  const puts = R.log.filter(x => x[0] === "put");
  ok(puts.length === 2 && puts[1][1] === first, "다시 보내기는 같은 id " + JSON.stringify(puts));
  ok(R.cmdsInDb().length === 1 && !R.S.opsDraft["c-blk"] && !(R.S.opsMsg["c-blk"] && R.S.opsMsg["c-blk"].err), "중복 없이 하나 · 저장 확인(같은 id 가 이미 있음)");
});
ta("15d 저장 여부 모름(읽기도 실패) — 글 그대로 · 새 명령 막음 · 자동 재전송 · 삭제 없음 · 「저장 확인」은 읽기만", async () => {
  const R = sendRig(); R.S.opsShown["c-blk"] = "r1"; R.V.opsDraftPut("c-blk", "가상 지시", "r1");
  R.plan(["lost"], ["fail"]); R.V.opsSend("revise", "c-blk"); await R.flush();
  const st = Object.values(R.S.opsOut)[0];
  ok(st && st.st === "unknown" && /확인하지 못했어요/.test(R.S.opsMsg["c-blk"].t) && R.S.opsDraft["c-blk"].t === "가상 지시", "모름 · 글 그대로");
  const ck = R.V.opsCan("retry", R.item("c-blk"), ""); ok(!ck.ok && /저장 확인/.test(ck.why), "새 명령 막음: " + ck.why);
  ok(/data-act="opscheck"/.test(R.V.opsDetail(R.item("c-blk"), NOW)), "자세히에 「저장 확인」 단추");
  for (const f of R.timers) if (f) f(); await R.flush();
  ok(R.log.filter(x => x[0] === "put").length === 1 && R.cmdsInDb().length === 1, "자동 재전송 · 삭제 없음");
  R.V.opsAct("opscheck", R.el({ "data-c": st.cid })); await R.flush();
  ok(R.log.filter(x => x[0] === "put").length === 1 && R.log.filter(x => x[0] === "read").length === 2, "저장 확인 = 읽기만");
  ok(st.st === "saved" && !R.S.opsDraft["c-blk"] && !R.S.opsMsg["c-blk"], "저장돼 있었음 → 보냄 · 칸 비움");
  /* 모름 → 확인해 보니 없음 → 다시 누를 수 있음 */
  const R2 = sendRig(); R2.S.opsShown["c-blk"] = "r1"; R2.V.opsDraftPut("c-blk", "가상 지시", "r1");
  R2.plan(["reject"], ["fail"]); R2.V.opsSend("revise", "c-blk"); await R2.flush();
  const e2 = Object.values(R2.S.opsOut)[0]; ok(e2.st === "unknown", "모름");
  R2.V.opsAct("opscheck", R2.el({ "data-c": e2.cid })); await R2.flush();
  ok(e2.st === "failed" && /못 보냈어요/.test(R2.S.opsMsg["c-blk"].t) && R2.V.opsCan("revise", R2.item("c-blk"), "가상 지시").ok && R2.S.opsDraft["c-blk"].t === "가상 지시", "없음 확인 → 글 그대로 · 다시 누를 수 있음");
  /* 모름인 채 실시간 목록에 오면 저장된 것 */
  const R3 = sendRig(); R3.S.opsShown["b-rev"] = "r7";
  R3.plan(["lost"], ["fail"]); R3.V.opsSend("accept", "b-rev"); await R3.flush();
  R3.live(); R3.V.opsCmdsAll(); ok(!Object.keys(R3.S.opsOut).length && !R3.S.opsMsg["b-rev"] && !R3.S.opsBusy["b-rev"], "목록에 오면 모름 풂");
});
ta("15e 보내는 사이 고친 글 — 저장 확인 뒤에도 남김(보낸 글만 비움)", async () => {
  const R = sendRig(); R.S.opsShown["c-blk"] = "r1"; R.V.opsDraftPut("c-blk", "처음 글", "r1");
  R.plan(["hang"]); R.V.opsSend("revise", "c-blk"); await R.flush();
  R.V.opsDraftPut("c-blk", "처음 글 — 더 고침", "r1");
  const p = R.pend[0]; R.DB[p.path] = p.data; R.live(); R.V.opsCmdsAll();   /* 실시간 목록이 먼저 옴 */
  p.res("t1"); await R.flush();
  ok(R.S.opsDraft["c-blk"] && R.S.opsDraft["c-blk"].t === "처음 글 — 더 고침", "고친 글 남음");
  ok(R.DB[p.path].note === "처음 글" && !R.S.opsBusy["c-blk"] && /고친 지시는 칸에 그대로/.test(R.S.opsMsg["c-blk"].t), "보낸 건 처음 글 · 안내");
  /* 응답이 늦어 같은 id 를 한 번 읽음(다시 보내지 않음) */
  const R2 = sendRig(); R2.S.opsShown["b-rev"] = "r7"; R2.plan(["hang"]); R2.V.opsSend("accept", "b-rev"); await R2.flush();
  for (const f of R2.timers) if (f) f(); await R2.flush();
  const e = Object.values(R2.S.opsOut)[0]; ok(e.st === "sending" && R2.log.filter(x => x[0] === "read").length === 1 && R2.log.filter(x => x[0] === "put").length === 1, "늦음 — 읽기 한 번 · 없으면 계속 기다림 · 재전송 없음");
  ok(!R2.V.opsCan("accept", R2.item("b-rev"), "").ok, "기다리는 동안 막음");
});
ta("15f 이전 판에서 쓴 지시 — 소리 없이 새 판에 보내지 않음 · 「지금 판에 쓰기」를 누른 뒤에만", async () => {
  const R = sendRig(); R.S.opsShown["b-rev"] = "r7"; R.V.opsDraftPut("b-rev", "옛 판 보고 쓴 지시", "r6");
  R.V.opsSend("revise", "b-rev"); await R.flush();
  ok(!R.log.length && /이전 판\(r6\)/.test(R.S.opsMsg["b-rev"].t), "막고 안내");
  const d = R.V.opsDetail(R.item("b-rev"), NOW);
  ok(/data-act="opsrebase"/.test(d) && /data-a="revise"[^>]*disabled/.test(d), "자세히 — 「지금 판에 쓰기」 · 보내기 꺼짐");
  R.V.opsAct("opsrebase", R.el({ "data-id": "b-rev" }));
  ok(R.S.opsDraft["b-rev"].rev === "r7" && R.S.opsDraft["b-rev"].t === "옛 판 보고 쓴 지시", "사람이 고르면 지금 판으로 · 글 그대로");
  R.V.opsSend("revise", "b-rev"); await R.flush();
  const k = R.cmdsInDb()[0]; ok(k && R.DB[k].rev === "r7", "그 뒤에만 보냄");
  /* 거절된 지시 다시 쓰기 — 쓰던 글을 덮지 않고, 쓰인 판을 그대로 단다 */
  const R2 = sendRig(); R2.S.opsCmds = O.cmdNorm([{ id: "cz1", action: "revise", itemId: "b-rev", rev: "r6", note: "옛 지시", at: NOW - 1000 }]);
  R2.V.opsDraftPut("b-rev", "새로 쓰던 글", "r7");
  R2.V.opsAct("opsredo", R2.el({ "data-c": "cz1" })); ok(R2.S.opsDraft["b-rev"].t === "새로 쓰던 글" && /덮지 않았어요/.test(R2.S.opsMsg["b-rev"].t), "쓰던 글 안 덮음");
  R2.V.opsDraftPut("b-rev", "", ""); R2.V.opsAct("opsredo", R2.el({ "data-c": "cz1" }));
  ok(R2.S.opsDraft["b-rev"].t === "옛 지시" && R2.S.opsDraft["b-rev"].rev === "r6" && O.draftOld(R2.S.opsDraft["b-rev"], R2.item("b-rev")), "옛 지시는 옛 판으로 — 보내려면 「지금 판에 쓰기」");
});

ta("15g 일 다 맡기기 보내기 — 판 전체 명령 넣기 한 번 · 두 번 눌러도 하나 · 처리 중엔 전체 멈춤도 막음 · 이 일만 멈춤은 그 항목으로", async () => {
  const R = sendRig(); R.V.opsSetBoard(Object.assign(DLG(), { delegate: { on: false, end: "idle" } }));
  R.V.opsSend("delegate", ""); R.V.opsSend("delegate", ""); await R.flush();
  const puts = R.log.filter(x => x[0] === "put");
  ok(puts.length === 1 && R.DB[puts[0][1]].action === "delegate" && R.DB[puts[0][1]].itemId === "" && puts[0][2] === null, "넣기 한 번 · 새 문서 " + JSON.stringify(R.log));
  R.live(); ok(!R.V.opsCan("delegate", null, "").ok && !R.V.opsCan("pause", null, "").ok, "맥이 받기 전 — 판 전체 명령 막음");
  R.V.opsSend("pauseOne", "b-rev"); await R.flush();
  const p2 = R.log.filter(x => x[0] === "put")[1];
  ok(p2 && R.DB[p2[1]].action === "pause" && R.DB[p2[1]].itemId === "b-rev", "이 일만 멈춤 — pause + itemId");
});
t("23 교과서식 핵심 밑줄 + 앱 바로가기 — 짧은 구절만 · 앱 주소 있을 때만 링크 · 홈 · 위험 · 없음은 링크 없음 · 링크 중첩 없음 · 탈출", () => {
  const vm = require("vm");
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const mk = (apps) => {
    const ctx = { OPS: O, OPSL: require(path.join(ROOT, "src", "home-ops-lane.js")), OPLN: require(path.join(ROOT, "src", "home-ops-learn.js")), S: { tab: "today", db: {}, readOnly: false, thOpen: {} }, esc, console, Date, Math, JSON, String, Object, Array, encodeURIComponent, decodeURIComponent,
      lsGet: () => null, lsPut: () => {}, tdCur: () => "ops", render() {}, softRender() {}, grow() {}, lastHash: "",
      foldHtml: (k, h, b) => '<div class="fold"><button class="fhead">' + h + '</button><div class="fbody">' + b + "</div></div>",
      location: { href: BASE, hash: "#today/ops", pathname: "/brainy/home/index.html", search: "" }, history: { replaceState() {} },
      navigator: { onLine: true }, setInterval() {}, setTimeout() {}, clearTimeout() {},
      document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" },
      window: { BRAINY: { put() {}, read() {} }, BRAINY_APP: apps ? { apps } : undefined, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }, matchMedia: () => ({ matches: false, addEventListener() {} }) };
    opsTestContext(ctx);
    vm.runInContext(src("src/home-ops-view.js") + "\n;this.__v = { opsDetail, opsSetBoard, M: OPS_MARK, opsMk, E: OPS_EASY };", ctx);
    return ctx;
  };
  const C = mk([{ key: "course", name: "강의 실습", url: "../course/" }, { key: "home", name: "홈", url: "../home/" }]), V = C.__v, M = V.M;
  const cut = (x) => { const p = M.pick(x); return p ? x.slice(p[0], p[1]) : null; };
  eq([cut("A와 B 중 하나를 고르세요 — 이유는 아래"), cut("결정: 가상 방향을 정해 주세요"), cut("가-1 가상 단계, 그다음 가상 단계")], ["A와 B 중 하나를 고르세요", "가상 방향을 정해 주세요", "가-1 가상 단계"], "첫 짧은 절 · 「머리말:」은 건너뜀 · 쉼표 앞");
  const long = cut("이것은아주긴문장이라서 중간에서 끊겨야 하는 경우의 시험 문장입니다 정말로 길어요");
  ok(long && long.length <= M.MAX && long.length >= M.MIN && !/\s$/.test(long), "긴 글은 30자 안 · 낱말 끝에서 끊음: " + long);
  eq([M.pick(""), M.pick("   "), M.pick("가나"), M.pick(null), M.pick("— · ,")], [null, null, null, null, null], "짧거나 비면 밑줄 없음");
  eq(cut("「가상 안」 또는 「다른 안」 중에서"), "「가상 안」 또는 「다른 안」 중에서", "「」 안의 쉼표 · 구분점은 끊지 않음");
  const sec = { id: "m1", title: "가상 m1", state: "review", kind: "course", summary: "가상 안을 먼저 권해요. 둘째 문장", step: "가-1 단계", href: "../course/#c1/x?y=1", text: "## 남은 결정·실행\n- 결정: 방향 <b>A</b> 또는 B를 고르세요\n- 결정: 둘째 방향을 정해요" };
  C.__v.opsSetBoard({ version: 1, updatedAt: NOW, items: [it("m1", "review", sec), it("h1", "review", { kind: "task", summary: "가상 요약 문장이에요", href: "#today", text: "## 남은 결정·실행\n- 결정: 홈 안 방향을 고르세요" }),
    it("b1", "review", { summary: "가상 요약 문장이에요", href: "javascript:alert(1)" }), it("n1", "review", { summary: "가상 요약 문장이에요" }), it("s1", "review", { summary: "가상 요약 문장이에요", href: "../home/" }), it("x1", "review", { summary: "<img src=x onerror=1> 가상 요약", href: "../course/#c1" })] });
  C.S.opsRead = true; C.S.opsCmdRead = true;
  const D = (id) => V.opsDetail(O.itemOf(C.S.ops, id), NOW), cnt = (h, re) => (h.match(re) || []).length;
  const d1 = D("m1"), first1 = d1.split("</section>")[0];
  ok(/<a class="ops-ctx-go ops-app" href="\/brainy\/course\/#c1\/x\?y=1"><span aria-hidden="true">↗<\/span> 강의 실습에서 이어 하기<\/a>/.test(first1) && first1.indexOf("ops-ctx-go") < first1.indexOf("<dt>왜 시작했나") && (/<div class="ops-go">(.*?)<\/div>/.exec(first1)[1].match(/href="\/brainy\/course\/#c1\/x\?y=1"/g) || []).length === 1, "긴 맥락 위에 앱 이름 있는 바로가기: " + (/ops-ctx-go[^>]*>[^<]*<[^>]*>[^<]*<\/span>[^<]*/.exec(first1) || [""])[0]);
  ok(/<a class="ops-mk ops-mk-a" href="\/brainy\/course\/#c1\/x\?y=1" title="강의 실습에서 이어 하기" aria-label="가상 안을 먼저 권해요 — 강의 실습에서 이어 하기">가상 안을 먼저 권해요<\/a>\./.test(first1), "준비한 자료의 추천 — 짧은 구절만 밑줄 + 그 앱으로 링크");
  ok(/<dt>실습에서 정할 것<\/dt><dd class="ops-chk"><ol class="ops-chk"><li><a class="ops-mk ops-mk-a"[^>]*>방향 &lt;b&gt;A&lt;\/b&gt; 또는 B를 고르세요<\/a><\/li><li><a class="ops-mk ops-mk-a"/.test(first1) && !/<b>A<\/b>/.test(d1), "정할 것 — 선택 내용 구절 밑줄 · 꾸밈 글 무력(탈출)");
  ok(!/<a[^>]*>(?:(?!<\/a>).)*<a /.test(d1), "링크 안에 링크 없음");
  ok(/ops-app" href="\/brainy\/course\/#c1\/x\?y=1">/.test(d1) && !/↗ 강의 실습 열기/.test(d1) && /data-a="accept"/.test(d1) && /data-act="opsfix"/.test(d1), "같은 주소의 원래 앱 단추는 바로가기와 하나로(ops-app 클래스 유지) · 확정 · 고칠 점 그대로");
  /* 링크가 있으면 안 되는 경우 */
  for (const [id, why] of [["h1", "홈 안 주소(#…)"], ["b1", "위험한 주소"], ["n1", "주소 없음"], ["s1", "홈 자기 자신"]]) {
    const d = D(id);
    ok(!/ops-ctx-go|ops-mk-a/.test(d) && /<span class="ops-mk">/.test(d.split("</section>")[0]), why + " — 앱 링크 없이 밑줄만(앱으로 오인 안 함)");
  }
  ok(/원래 앱 주소가 안전하지 않아/.test(D("b1")) && !/href="javascript:/.test(D("b1")), "위험 주소는 기존 안내 · 링크 없음");
  ok(/홈에서 열기/.test(D("h1")) && !/이어 하기/.test(D("h1")), "홈 주소는 「홈에서 열기」만 — 앱 이름 안 붙임");
  const x1 = D("x1"); ok(!/<img/.test(x1) && /&lt;img src=x onerror=1&gt;/.test(x1), "맥이 올린 글의 태그는 글로만");
  /* 앱 목록을 모르면 이름 없이 — 지어내지 않음 */
  const C2 = mk(null); C2.__v.opsSetBoard({ version: 1, updatedAt: NOW, items: [it("m1", "review", sec)] }); C2.S.opsRead = true; C2.S.opsCmdRead = true;
  ok(/원래 앱에서 이어 하기/.test(C2.__v.opsDetail(O.itemOf(C2.S.ops, "m1"), NOW)), "앱 이름을 모르면 「원래 앱에서」 — 이름을 지어내지 않음");
});
t("24 방향 결정 핵심 강조 + 대본 직접 주소 — 선택지 · 추천(A안) · 이유 절만 · 상투 머리말 안 긋음 · 접힘은 형광펜(링크 아님) · 펼침은 링크 + 가까운 이동 · 원래 작업실 단추 그대로", () => {
  const vm = require("vm");
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fnSrc = (code, name) => { const i = code.indexOf("function " + name + "("); let d = 0, q = ""; for (let k = code.indexOf("{", i); k < code.length; k++) { const c = code[k]; if (q) { if (c === "\\") k++; else if (c === q) q = ""; continue; } if (c === '"' || c === "'") { q = c; continue; } if (c === "{") d++; else if (c === "}" && --d === 0) return code.slice(i, k + 1); } throw new Error(name); };
  const mk = (work) => {
    const ctx = { OPS: O, OPSL: require(path.join(ROOT, "src", "home-ops-lane.js")), OPLN: require(path.join(ROOT, "src", "home-ops-learn.js")), S: { tab: "today", db: {}, readOnly: false, thOpen: {} }, esc, console, Date, Math, JSON, String, Object, Array, encodeURIComponent, decodeURIComponent,
      lsGet: () => null, lsPut: () => {}, tdCur: () => "ops", render() {}, softRender() {}, grow() {}, lastHash: "",
      foldHtml: (k, h, b) => '<div class="fold"><button class="fhead">' + h + '</button><div class="fbody">' + b + "</div></div>",
      location: { href: BASE, hash: "#today/ops", pathname: "/brainy/home/index.html", search: "" }, history: { replaceState() {} }, navigator: { onLine: true }, setInterval() {}, setTimeout() {}, clearTimeout() {},
      document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, visibilityState: "visible" },
      window: { BRAINY: { put() {}, read() {} }, BRAINY_APP: { apps: [{ key: "pw", name: "프로젝트 작업실", url: "../pw/" }, { key: "home", name: "홈", url: "../home/" }] }, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }, matchMedia: () => ({ matches: false, addEventListener() {} }) };
    if (work !== undefined) ctx.opsWorkTarget = work;
    opsTestContext(ctx);
    vm.runInContext(src("src/home-ops-view.js") + "\n" + ["opsFlowLb", "opsFlowCommon", "opsFlowHtml"].map((n) => fnSrc(src("src/home-ops-board.js"), n)).join("\n") + "\n;this.__v = { opsDetail, opsSetBoard, K: OPS_KEY, opsMk, opsFlowHtml };", ctx);
    return ctx;
  };
  const WHY = "동욱만 정할 방향이 걸린 단계 — 동료와 첫날·마지막 날에 3분씩 대화하고 녹음을 함께 들을지, 혼자 찍을지 정한다. · 추천과 이유는 초안에";
  const NEXT = "동료 대화 방식(A안)을 권하며, 먼저 첫날 대화 일정을 잡는다";
  const CXW = "녹음을 먼저 들어야 말투의 습관을 바로잡을 수 있다. 그래서 이번 주에 시작한다";
  const C0 = mk(undefined), K = C0.__v.K, cut = (t, o) => { const p = K.pick(t, o); return p ? t.slice(p[0], p[1]) : null; };
  eq([cut(WHY, ["choice"]), cut(NEXT, ["rec"]), cut(CXW, ["why"])], ["함께 들을지, 혼자 찍을지", "동료 대화 방식(A안)을 권하며", "녹음을 먼저 들어야 말투의 습관을 바로잡을 수 있다"], "선택지 둘 · (A안) 포함 추천 · 이유 절");
  eq([cut("동욱만 정할 방향이 걸린 단계 — 준비가 끝났어요", ["choice", "rec", "why"]), cut("", ["choice"]), cut("가나다 라마바", ["choice", "rec", "why"])], [null, null, null], "핵심이 없으면 밑줄 없음(첫 구절을 억지로 긋지 않음)");
  const WORK = { href: "/content-plan/?b=zz&sc=%EA%B0%80#script", label: "콘텐츠 기획 · 대본 열기" }, WH = esc(WORK.href);
  const board = (C) => { C.__v.opsSetBoard({ version: 1, updatedAt: NOW, items: [it("dr", "review", { kind: "task", summary: "가상 요약 문장이에요", href: "../pw/#t/%EA%B0%80", text: "## 남은 결정·실행\n- 결정: 가상 방향을 정해 주세요", context: { why: CXW }, flow: { kind: "direction", why: WHY, next: NEXT } }),
    it("wt", "waiting", { kind: "task", href: "../pw/#t/%EB%82%98", flow: { kind: "wait", why: "선행 결과가 있어야 시작할 수 있다", next: "앞일 뒤" } })] }); C.S.opsRead = true; C.S.opsCmdRead = true; return C; };
  const C1 = board(mk((x) => x && x.id === "dr" ? WORK : null)), V = C1.__v, X = O.itemOf(C1.S.ops, "dr"), d = V.opsDetail(X, NOW), first = d.split("</section>")[0];
  ok(new RegExp('<a class="ops-ctx-go" href="' + WH.replace(/[?]/g, "\\?") + '"><span aria-hidden="true">↗</span> 콘텐츠 기획 · 대본 열기</a>').test(first), "맥락 바로가기가 대본 주소: " + (/ops-ctx-go[^>]*>/.exec(first) || [""])[0]);
  const links = (first.match(/<a class="ops-mk ops-mk-a" href="[^"]*"/g) || []);
  ok(links.length >= 3 && links.every((h) => h.indexOf(WH) > 0), "모든 밑줄 링크가 대본 주소(" + links.length + "개)");
  ok(/>함께 들을지, 혼자 찍을지<\/a>/.test(first) && />동료 대화 방식\(A안\)을 권하며<\/a>/.test(first) && />녹음을 먼저 들어야 말투의 습관을 바로잡을 수 있다<\/a>/.test(first), "펼침 — 선택지 · 추천(A안 포함) · 시작 이유 절이 터치 링크");
  ok(!/>동욱만 정할 방향이 걸린 단계<\/a>/.test(first), "상투적 머리말은 긋지 않음");
  ok(!/<a[^>]*>(?:(?!<\/a>).)*<a /.test(d) && /ops-app" href="\/brainy\/pw\/#t\/%EA%B0%80">↗ 프로젝트 작업실 열기/.test(d), "링크 중첩 없음 · 원래 작업실 단추 그대로: " + (/ops-app[^>]*>[^<]*/.exec(d) || [""])[0]);
  ok(/지금 필요한 것/.test(first) && /<dt>지금 필요한 것<\/dt><dd[^>]*>(?:(?!<\/dd>).)*함께 들을지, 혼자 찍을지<\/a>/.test(first.replace(/\n/g, " ")), "「지금 필요한 것」에 방향 핵심 강조");
  /* 작업 주소가 없거나 이상하면 이전 동작 */
  for (const [lbl, fn] of [["없음", undefined], ["null", () => null], ["던짐", () => { throw new Error("x"); }], ["위험", () => ({ href: "javascript:alert(1)", label: "x" })], ["다른 호스트", () => ({ href: "//evil.test/x", label: "x" })]]) {
    const dd = board(mk(fn)).__v.opsDetail(O.itemOf(board(mk(fn)).S.ops, "dr"), NOW);
    ok(!/javascript:|evil\.test|content-plan/.test(dd) && /ops-ctx-go ops-app" href="\/brainy\/pw\/#t\/%EA%B0%80"><span aria-hidden="true">↗<\/span> 프로젝트 작업실에서 이어 하기/.test(dd) && (/<div class="ops-go">(.*?)<\/div>/.exec(dd)[1].match(/href="\/brainy\/pw\/#t\/%EA%B0%80"/g) || []).length === 1, lbl + " — 이전 동작(원래 앱 주소) · 같은 주소라 단추 하나");
  }
  /* 접힌 카드 머리 — 형광펜만(링크 · 중첩 없음) · 결정 흐름만 · 같은 말 보존 */
  const L = (id) => O.itemOf(C1.S.ops, id), head = (id) => { const l = C1.OPSL.lane(L(id)); return C1.__v.opsFlowHtml(l); };
  const h = head("dr");
  ok(/<span class="ops-mk ops-hl">함께 들을지, 혼자 찍을지<\/span>/.test(h) && /<span class="ops-mk ops-hl">동료 대화 방식\(A안\)을 권하며<\/span>/.test(h) && !/<a /.test(h), "접힘 — 선택지 · 추천 형광펜 · 링크 아님: " + h.slice(0, 300));
  ok(unmk(h).replace(/<[^>]*>/g, "").indexOf("동욱만 정할 방향이 걸린 단계 — 동료와 첫날·마지막 날에 3분씩 대화하고 녹음을 함께 들을지, 혼자 찍을지 정한다. · 추천과 이유는 초안에") >= 0, "강조를 걷으면 원문 그대로");
  ok(!/ops-mk/.test(head("wt")), "기다림 흐름은 강조 없음");
});
(async () => {
  for (const [name, fn] of AQ) { try { await fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
  console.log(`\n${pass}/${pass + fail} 통과`);
  process.exit(fail ? 1 : 0);
})();
