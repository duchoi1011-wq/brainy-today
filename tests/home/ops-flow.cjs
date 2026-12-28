#!/usr/bin/env node
/* 업무 판 flow(맥이 정한 다음 걸음) 받기 · 칸 나누기 · 접힌 카드 표시 단위 시험 — 꾸민 자료만, 브라우저 · 바깥 연결 · 돈 드는 호출 없음.
   flow = { kind: ready|wait|security|direction|human|done, why, next, needs[] } — 선택 칸. 없거나 틀리면 옛 셈 그대로.
   1 받기(OPS.norm) — 꼴 맞으면 읽고 길이 자름 · 틀린 kind · 배열 · 글자 아님은 null · 없으면 null · 판 읽기는 안 깨짐 · 검색에 사유가 걸림
   2 칸 — 보안 · 방향만 내 결정 · 사람 몫은 직접 할 일 · 조건 대기는 참고자료 앞 일 기다림(직접 할 일 아님) · 내부 진행은 AI 가능한 일 · 끝난 일
   3 상태 구분 유지 — 오류 · 처리 중 · 확정됨은 flow 가 있어도 자리 그대로 · 보류는 보류로(보안 · 방향이면 내 결정 · 대기면 앞 일 기다림, 보류 수는 그대로 셈)
   4 옛 판 — flow 없는 항목 · 틀린 flow 는 flow 를 뺀 같은 항목과 결과가 똑같음 · 글에서 읽은 동욱 몫은 칸이 바뀌어도 「뒤에 정할 것」으로 남음(누락 없음)
   5 카드에 보이는 조건 — 사유 · 재개 조건 · 선행 태스크(판 안 이름이면 상태 붙임) · 칸 줄을 대신하는 일과 상태가 먼저인 일 · 접힌 카드 줄(opsRow)에 글만(단추 없음)
   돌리기: node tests/home/ops-flow.cjs */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..", "src");
const OPS = require(path.join(SRC, "home-ops.js")), OPSL = require(path.join(SRC, "home-ops-lane.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));

const raw = (id, state, x) => Object.assign({ id, title: "가상 " + id, project: "가상", kind: "task", state, step: "다음 단계", reason: "", summary: "", text: "", updatedAt: 1000, rev: "r1" }, x || {});
const F = (kind, x) => Object.assign({ kind, why: "이유 " + kind, next: "다음 " + kind, needs: ["선행 가", "선행 나"] }, x || {});
const board = (items) => OPS.norm({ version: 1, updatedAt: 5000, items }, "https://x.test/home/");
const at = (x) => { const r = OPSL.lane(x); return r.lane + ":" + r.sub; };
const D = { review: "review", ready: "ready", waiting: "waiting", blocked: "blocked", error: "error", running: "running", accepted: "accepted" };

t("1 받기 — 맞는 꼴은 읽고 자르고, 틀린 꼴은 null, 판 읽기는 그대로", () => {
  const long = "가".repeat(400);
  const b = board([
    raw("a", "review", { flow: { kind: "wait", why: "  앞 일\n끝나야 해요  ", next: long, needs: ["선행 가", "선행 가", "", 7, null, "선행 나", "3", "4", "5", "6", "7", long] } }),
    raw("b", "ready", { flow: { kind: "viral", why: "x" } }),
    raw("c", "ready", { flow: ["wait"] }),
    raw("d", "ready", { flow: "wait" }),
    raw("e", "ready", { flow: { kind: "human" } }),
    raw("f", "ready"),
    raw("g", "ready", { flow: { kind: ["wait"], why: "x" } })
  ]);
  ok(b.ok && b.items.length === 7 && b.dropped === 0, "판은 그대로 읽힘 " + b.items.length);
  const a = OPS.itemOf(b, "a").flow;
  eq(a.kind, "wait", "kind"); eq(a.why, "앞 일 끝나야 해요", "한 줄로 다듬음");
  ok(a.next.length === 240, "재개 조건 길이 240 " + a.next.length);
  eq(a.needs.slice(0, 5), ["선행 가", "선행 나", "3", "4", "5"], "needs 중복 · 빈 값 · 글자 아님 뺌"); ok(a.needs.length === 6, "needs 6개까지 " + a.needs.length);
  eq(["b", "c", "d", "f", "g"].map((i) => OPS.itemOf(b, i).flow), [null, null, null, null, null], "틀리거나 없으면 null");
  eq(OPS.itemOf(b, "e").flow, { kind: "human", why: "", next: "", needs: [] }, "kind 만 있어도 읽음");
  eq(OPS.filter(b.items, { q: "끝나야" }).map((x) => x.id), ["a"], "사유가 찾기에 걸림");
  eq(OPS.filter(b.items, { q: "선행 나" }).map((x) => x.id), ["a"], "선행 이름도 찾기에 걸림");
});

t("2-1 실습 — ready 는 맥이 내부에서 준비하는 중이라 실습이어도 직접 칸이 아님, human 일 때만 직접", () => {
  const pr = (st, kind, x) => at(Object.assign(raw("p" + st + kind, st, { title: "가상 실습 과제", kind: "course" }), { flow: F(kind) }, x || {}));
  eq(pr("review", "ready"), "ai:prep", "실습 + review + ready = AI 준비(do:learn 아님)");
  eq(pr("ready", "ready"), "ai:can", "실습 + 시작 대기 + ready = 내부 진행");
  eq(pr("waiting", "ready"), "ai:can", "실습 + 기다림 + ready = 내부 진행");
  eq(at(raw("pt", "review", { title: "가상 복습 정리", flow: F("ready") })), "ai:prep", "제목이 실습 꼴이어도 ready 는 AI 준비");
  eq(at(raw("ps", "review", { step: "CH3 따라 하기", flow: F("ready") })), "ai:prep", "단계가 실습 꼴이어도 ready 는 AI 준비");
  eq(pr("review", "human"), "do:learn", "실습은 human 일 때만 직접 해 보는 일");
  eq(at(raw("pn", "review", { title: "가상 복습 정리" })), "do:learn", "flow 없는 실습은 옛 동작 그대로(do:learn)");
  eq(at(raw("pn2", "review", { title: "가상 일반 일", flow: F("ready") })), "ai:prep", "실습 아닌 ready 는 그대로");
});

t("2 칸 — 보안 · 방향만 내 결정, 나머지는 결정으로 올리지 않음", () => {
  const e = (kind, st) => at(Object.assign(raw(kind + st, st), { flow: F(kind) }));
  eq(e("security", "review"), "decide:security", "보안"); eq(e("direction", "review"), "decide:direction", "방향");
  eq(e("security", "ready"), "decide:security", "대기 중이어도 보안은 내 결정"); eq(e("direction", "waiting"), "decide:direction", "기다림이어도 방향은 내 결정");
  eq(e("human", "review"), "do:hand", "사람 몫은 직접 할 일"); eq(e("human", "ready"), "do:hand", "시작 대기여도 사람 몫");
  eq(e("wait", "review"), "ref:wait", "조건 대기는 참고자료 앞 일 기다림"); eq(e("wait", "waiting"), "ref:wait", "기다림 · 조건 대기"); eq(e("wait", "ready"), "ref:wait", "시작 대기 · 조건 대기");
  eq(e("ready", "review"), "ai:prep", "검토 자료 + 내부 진행 = AI 준비"); eq(e("ready", "ready"), "ai:can", "내부에서 진행 가능"); eq(e("ready", "waiting"), "ai:can", "대기여도 내부 진행 가능");
  eq(e("done", "review"), "ai:prep", "끝난 일로 표시된 확정 전 자료는 AI 준비(승인 · 완료 아님)");
  for (const k of ["human", "wait", "ready", "done"]) for (const st of ["review", "ready", "waiting"]) ok(OPSL.lane(Object.assign(raw("z", st), { flow: F(k) })).lane !== "decide", k + "/" + st + " 는 내 결정이 아님");
  /* 글에 「결정:」 이 있어도 flow 가 ready · wait 면 결정으로 안 올림 */
  const txt = "요약: 가상\n\n## 초안\n가\n\n## 남은 결정·실행 (동욱)\n- 결정: 장소, 비용\n";
  eq(at(raw("t", "review", { text: txt })), "decide:pick", "flow 없으면 글대로 내 결정");
  eq(at(raw("t", "review", { text: txt, flow: F("ready") })), "ai:prep", "flow ready 면 AI 준비");
  eq(at(raw("t", "review", { text: txt, flow: F("wait") })), "ref:wait", "flow wait 면 앞 일 기다림");
  eq(at(raw("t", "review", { text: txt, flow: F("human") })), "do:hand", "flow human 이면 직접");
});

t("2b 줄 · 이유 — 사유가 칸 줄에 · 사유 없으면 옛 줄", () => {
  const r = OPSL.lane(raw("s", "review", { flow: F("security", { why: "키를 새로 발급할지" }), summary: "요약" }));
  eq([r.line, r.flowLane, r.picks], ["보안: 키를 새로 발급할지", true, ["키를 새로 발급할지"]], "보안 줄 · 결정 조각");
  ok(/키를 새로 발급할지/.test(r.why), "알약 설명에 사유");
  const n = OPSL.lane(raw("n", "review", { flow: F("direction", { why: "" }), summary: "옛 요약" }));
  eq([n.line, n.flowLane, n.picks.length], ["옛 요약", false, 1], "사유 없으면 옛 줄 · 결정 조각은 이름이라도 남김");
  eq(OPSL.lane(raw("w", "waiting", { flow: F("wait", { why: "앞 일 대기" }) })).line, "대기: 앞 일 대기", "대기 줄");
  eq(OPSL.lane(raw("h", "ready", { flow: F("human", { why: "로그인 해 주세요" }) })).line, "직접: 로그인 해 주세요", "직접 줄");
});

t("3 상태 구분 — 오류 · 처리 중 · 확정됨은 그대로, 보류는 보류로(보안 · 방향 · 대기만 옮김)", () => {
  for (const k of ["security", "direction", "human", "wait", "ready", "done"]) {
    eq(at(raw("e", "error", { flow: F(k) })), "do:error", k + " + 오류는 오류");
    eq(at(raw("r", "running", { flow: F(k) })), "ai:run", k + " + 처리 중은 처리 중");
    eq(at(raw("a", "accepted", { flow: F(k) })), "ai:done", k + " + 확정됨은 확정");
  }
  eq(at(raw("b", "blocked", { flow: F("human") })), "do:ext", "보류 + 사람 몫 = 밖에서 할 일 남음 그대로");
  eq(at(raw("b", "blocked", { flow: F("ready") })), "do:ext", "보류 + 내부 진행 = 보류 그대로(보류는 내부에서 못 푼다)");
  eq(at(raw("b", "blocked", { flow: F("done") })), "do:ext", "보류 + 끝난 일 = 보류 그대로");
  eq(at(raw("b", "blocked", { flow: F("security") })), "decide:security", "보류 + 보안 = 내 결정");
  eq(at(raw("b", "blocked", { flow: F("wait") })), "ref:wait", "보류 + 조건 대기 = 앞 일 기다림");
  /* 세는 법 — 보류 · 오류 수는 칸이 바뀌어도 그대로 */
  const LB = OPSL.board([raw("b1", "blocked", { flow: F("security") }), raw("b2", "blocked", { flow: F("wait") }), raw("b3", "blocked"), raw("e1", "error", { flow: F("wait") })]);
  eq([LB.ext, LB.err, LB.n.decide, LB.n.ref, LB.n.do], [3, 1, 1, 1, 2], "보류 3 · 오류 1 — 칸은 결정 1 · 참고 1 · 직접 2");
});

t("4 옛 판 · 누락 없음 — flow 없음 · 틀린 flow 는 결과 같음, 읽은 동욱 몫은 뒤에 정할 것으로", () => {
  const txt = "요약: 가상\n\n## 초안\n가\n\n## 남은 결정·실행 (동욱)\n- 결정: 장소, 비용\n- 실행(바깥 일): 문구 보내기\n";
  const bases = [raw("a", "review", { text: txt, reason: "후속 1단계까지 미리 준비" }), raw("b", "waiting", { reason: "AI 초안 차례 대기 — 앞에 3개" }), raw("c", "blocked", { step: "로그인", summary: "준비 체크자료" }),
    raw("d", "error", { reason: "AI 초안 실패" }), raw("e", "accepted", { summary: "확정" }), raw("f", "running"), raw("g", "review", { kind: "course", step: "CH01" })];
  for (const x of bases) for (const bad of [undefined, null, "wait", ["wait"], {}, { kind: "nope" }, { kind: 3 }]) {
    const a = OPSL.lane(x), b = OPSL.lane(Object.assign({}, x, { flow: bad }));
    eq(Object.assign({}, b, { flow: null }), Object.assign({}, a, { flow: null }), x.id + " 틀린 flow(" + JSON.stringify(bad) + ") = flow 없음");
    ok(b.flow === null && b.flowLane === false, "flow 없음 표시");
  }
  const L = OPSL.lane(Object.assign({}, bases[0], { flow: F("ready") }));
  eq(L.lane + ":" + L.sub, "ai:prep", "flow ready 로 옮겨도");
  eq([L.later.slice(0, 2), L.picks, L.tags.some((g) => /뒤에 정할 것 2/.test(g.t))], [["장소", "비용"], [], true], "동욱 몫 「장소 · 비용」은 뒤에 정할 것으로 남고 딱지로 보임");
  const S = OPSL.lane(Object.assign({}, bases[0], { flow: F("security", { why: "비용 승인" }) }));
  eq([S.lane + ":" + S.sub, S.picks], ["decide:security", ["장소", "비용"]], "보안이면 글에서 읽은 결정 조각이 그대로 보임");
});

t("4b 차례 — 내 결정 안 보안 → 방향 → 글로 읽은 결정 · 앞 일 기다림는 참고 뒤 · 가능한 일은 AI 준비 다음", () => {
  const LB = OPSL.board([raw("d", "review", { flow: F("direction"), updatedAt: 9000 }), raw("p", "review", { updatedAt: 9500, reason: "동욱 결정이 걸린 단계", step: "정하기", text: "## 남은 결정·실행 (동욱)\n- 결정: 계속 할지\n" }), raw("s", "review", { flow: F("security"), updatedAt: 1 }),
    raw("w", "waiting", { flow: F("wait"), updatedAt: 9999 }), raw("n", "review", { text: "요약: 가", summary: "참고", step: "현황 요약", updatedAt: 1 }), raw("c", "ready", { flow: F("ready"), updatedAt: 3 }), raw("m", "review", { flow: F("ready"), updatedAt: 2 }), raw("q", "waiting", { reason: "AI 초안 차례 대기", updatedAt: 8 })]);
  eq(LB.by.decide.map((x) => x.id), ["s", "d", "p"], "결정 칸 차례 — 보안 · 방향 · 글");
  eq(LB.by.ref.map((x) => x.id), ["n", "w"], "참고 칸 — 참고 먼저 · 앞 일 기다림 뒤");
  eq(LB.by.ai.map((x) => x.id), ["m", "c", "q"], "AI 칸 — AI 준비 · 가능한 일 · 대기");
  eq(OPSL.subsOf(LB, "decide").map((s) => s.label + s.n), ["보안1", "방향1", "결정1"], "결정 칸 묶음 이름");
  eq(OPSL.subsOf(LB, "ref").map((s) => s.label + s.n), ["참고1", "앞 일 기다림1"], "참고 칸 묶음 이름");
  eq(OPSL.SUB_LABEL["ai:can"], "가능한 일", "AI 가능한 일 이름");
});

t("5 카드에 보이는 조건 — 사유 · 재개 조건 · 선행(판 안 이름이면 상태)", () => {
  const rows = OPSL.flowRows(OPSL.flowOf(F("wait", { why: "앞 일 대기", next: "선행 가 확정되면 시작", needs: ["선행 가", "가상 other", "밖의 일"] })),
    [{ id: "x1", title: "선행 가", state: "review" }, { id: "other", title: "가상 other", state: "accepted" }], true, { review: "준비된 자료", accepted: "확정됨" });
  eq(rows.map((r) => r.lb), ["대기 이유", "재개 조건", "선행 태스크", "필요한 것"], "대기 줄 이름 — 판 밖 이름은 「필요한 것」");
  eq(rows[2].t, "선행 가 (준비된 자료) · 가상 other (확정됨)", "판 안 제목이 같으면 상태를 붙임");
  eq(rows[3].t, "밖의 일", "판 안 태스크가 아니면 선행 태스크로 부르지 않음");
  eq(OPSL.flowRows(OPSL.flowOf(F("wait", { needs: ["동욱 로그인", "자료"] })), []).map((r) => r.lb + ":" + r.t), ["대기 이유:이유 wait", "재개 조건:다음 wait", "필요한 것:동욱 로그인 · 자료"], "태스크 아닌 선행만 있으면 필요한 것만");
  const nw = OPSL.flowRows(OPSL.flowOf(F("wait", { needs: ["선행 가", "선행 나"] })), [{ id: "p1", title: "선행 가", state: "review", flow: { kind: "wait", why: "더 앞 일" } }, { id: "p2", title: "선행 나", state: "review" }], true, { review: "준비된 자료" });
  eq(nw[2].t, "선행 가 (앞 일 기다림) · 선행 나 (준비된 자료)", "그 태스크도 flow wait 면 (앞 일 기다림)");
  eq(OPSL.flowRows(Object.assign(OPSL.flowOf(F("done")), { prep: true }), [], true)[0].lb, "준비 마침", "review 자료 준비 끝은 「끝난 일」 이름표가 아님");
  eq(OPSL.lane(raw("dn", "review", { flow: F("done") })).why.indexOf("끝난 일"), -1, "칸 사유에 끝난 일 말 없음");
  eq(OPSL.flowRows(OPSL.flowOf(F("wait", { needs: ["x1"] })), [{ id: "x1", title: "다른 이름", state: "review" }], true, { review: "준비된 자료" })[2].t, "x1 (준비된 자료)", "id 가 같아도 붙음");
  eq(OPSL.flowRows(OPSL.flowOf(F("direction")), [], true).map((r) => r.lb + ":" + r.tone), ["방향 결정:accent", "이어갈 행동:", "필요한 것:"], "방향은 이어갈 행동");
  eq(OPSL.flowRows(OPSL.flowOf(F("security")), [], false).map((r) => r.kind), ["next", "needs"], "withWhy=false 면 사유 줄 뺌");
  eq(OPSL.flowRows(null, []), [], "flow 없음 = 줄 없음"); eq(OPSL.flowRows(OPSL.flowOf({ kind: "done" }), []), [], "내용 없으면 줄 없음");
  eq(OPSL.flowRows(OPSL.flowOf(F("wait", { why: "", next: "", needs: [] })), []), [], "비어 있으면 줄 없음");
});

/* 접힌 카드 줄 — opsFlowHtml · opsLanePill · opsLaneTags(home-ops-board.js) · opsRow(home-ops-view.js)를 글에서 떼어 가짜 화면 도구와 함께 돌린다 */
function fnSrc(src, name) {
  const i = src.indexOf("function " + name + "("); if (i < 0) throw new Error(name + " 없음");
  let d = 0, j = src.indexOf("{", i), q = "";
  for (let k = j; k < src.length; k++) {
    const c = src[k];
    if (q) { if (c === "\\") k++; else if (c === q) q = ""; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === "{") d++; else if (c === "}" && --d === 0) return src.slice(i, k + 1);
  }
  throw new Error(name + " 끝을 못 찾음");
}
const BOARD_JS = fs.readFileSync(path.join(SRC, "home-ops-board.js"), "utf8"), VIEW_JS = fs.readFileSync(path.join(SRC, "home-ops-view.js"), "utf8");
function renderRow(items, id, o) {
  o = o || {};
  const B = board(items), esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const LB = OPSL.board(B.items), x = LB.by[OPSL.lane(OPS.itemOf(B, id)).lane].filter((y) => y.id === id)[0];
  const ctx = { S: { ops: B, opsOpen: o.open || "", opsShown: {}, opsOut: {} }, OPS, OPSL, esc, opsCmdsAll: () => [], opsHref: (i) => "#ops/" + i, opsPathHtml: (y) => "<b>" + esc(y.title) + "</b>", opsDetail: () => "<!--detail-->", OPS_SUB_TONE: {} };
  vm.createContext(ctx);
  vm.runInContext(["opsFlowLb", "opsFlowCommon", "opsFlowHtml", "opsLanePill", "opsLaneTags"].map((n) => fnSrc(BOARD_JS, n)).join("\n") + "\n" + fnSrc(VIEW_JS, "opsRow") + "\nvar OPS_SUB_TONE = {};", ctx);
  const C = o.group ? vm.runInContext("opsFlowCommon", ctx)(LB.by[x.lane.lane].filter((y) => y.lane.sub === x.lane.sub)) : undefined;
  return vm.runInContext("opsRow", ctx)(x, false, 6000, C);
}
t("5b 접힌 카드 줄 — 앞 일 기다림는 사유 · 재개 조건 · 선행이 다 보이고 단추가 없음", () => {
  const html = renderRow([raw("w1", "waiting", { title: "참고 일", flow: F("wait", { why: "앞 일이 끝나야 해요", next: "앞 일을 확정하면 시작", needs: ["가상 pre"] }) }), raw("pre", "review", { title: "가상 pre" })], "w1");
  ok(/class="ops-row[^"]* l-ref ls-wait"/.test(html), "참고 칸 · 앞 일 기다림 묶음 클래스");
  ok(/ops-lp[^>]*>앞 일 기다림</.test(html), "알약 이름 앞 일 기다림");
  ok(/대기 이유<\/span><span class="ops-fv">앞 일이 끝나야 해요/.test(html) && /재개 조건<\/span><span class="ops-fv">앞 일을 확정하면 시작/.test(html), "사유 · 재개 조건");
  ok(/선행 태스크<\/span><span class="ops-fv">가상 pre \(준비된 자료\)/.test(html), "선행 태스크와 지금 상태");
  ok(!/ops-l2/.test(html), "사유가 칸 줄을 대신함(말줄임 없이)");
  ok(!/<button|data-act="ops(?:cmd|accept|retry)/.test(html), "단추 · 명령 없음 — " + html.slice(0, 80));
  ok(/class="ops-head" href="#ops\/w1" data-act="opsopen" data-id="w1"/.test(html), "열기 링크 그대로");
});
t("5c 접힌 카드 줄 — 보안은 내 결정 · 상태가 먼저인 일(오류)은 칸 줄을 두고 사유를 붙임 · flow 없으면 옛 줄", () => {
  const sec = renderRow([raw("s1", "review", { flow: F("security", { why: "키 교체 승인", needs: [] }) })], "s1");
  ok(/l-decide ls-security/.test(sec) && />보안</.test(sec) && /보안 결정<\/span><span class="ops-fv">키 교체 승인/.test(sec) && /이어갈 행동/.test(sec) && !/ops-l2/.test(sec), "보안 카드");
  const err = renderRow([raw("e1", "error", { reason: "AI 초안 실패: 시간 초과", flow: F("wait", { why: "앞 일 대기", next: "재시도", needs: [] }) })], "e1");
  ok(/l-do ls-error/.test(err) && /class="small ops-l2">AI 초안 실패: 시간 초과/.test(err) && /대기 이유<\/span><span class="ops-fv">앞 일 대기/.test(err), "오류는 오류 줄 그대로 + 사유");
  const old = renderRow([raw("o1", "waiting", { reason: "AI 초안 차례 대기 — 앞에 3개" })], "o1");
  ok(/ops-l2">AI 초안 차례 대기/.test(old) && !/ops-fl/.test(old), "flow 없으면 옛 줄만");
  const xs = renderRow([raw("x1", "waiting", { flow: F("wait", { why: "<img onerror=1>", next: "", needs: [] }) })], "x1");
  ok(!/<img/.test(xs) && /&lt;img/.test(xs), "글은 이스케이프");
});

t("5c2 접힌 카드 — 묶음 카드 전부에 같은 흐름 안내만 묶음에 한 번(범위 표시) · 일부만 같으면 카드에 그대로 · 직접 할 일은 단계 이름 (2026-12-27 · 검수 보완)", () => {
  const SAME = { why: "바깥 일 — 지시 뒤 직접", next: "실행하고 완료 기준을 체크하면 다음 단계", needs: ["직접 실행"] };
  const four = ["h1", "h2", "h3", "h4"].map((id, i) => raw(id, "blocked", { title: "가상 " + id, step: "영상 " + (i + 1) + "개 집행 — 🔑 직접", summary: "준비 체크자료", flow: F("human", SAME) }));
  const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const shared = (items) => { const B = board(items), LB = OPSL.board(B.items), ctx = { S: { ops: B }, OPS, OPSL, esc }; vm.createContext(ctx); vm.runInContext(["opsFlowLb", "opsFlowCommon", "opsFlowShared"].map((n) => fnSrc(BOARD_JS, n)).join("\n"), ctx); return vm.runInContext("opsFlowShared", ctx)(LB.by.do); };
  /* ① 묶음 카드 전부가 같은 안내 — 머리에 한 번 · 몇 개에 걸리는지 · 카드엔 단계 이름만 */
  const h1 = renderRow(four, "h1", { group: true }).replace(/ title="[^"]*"/g, "");
  ok(/class="small ops-nx">영상 1개 집행<\/span>/.test(h1) && !/바깥 일 — 지시 뒤 직접|실행하고 완료 기준|직접 실행/.test(h1) && !/ops-fl/.test(h1), "묶음 전부 같은 안내 → 카드엔 단계 이름만: " + h1.slice(0, 300));
  const sh = shared(four);
  ok(/이 묶음 4개 공통/.test(sh) && sh.split("바깥 일 — 지시 뒤 직접").length === 2 && sh.split("실행하고 완료 기준").length === 2 && /직접 실행/.test(sh), "묶음 공통 안내는 한 번씩 · 범위(4개) 표시: " + sh);
  /* ② 같은 묶음에 다른 안내 카드가 섞이면(판 전체로는 4번 나와도) 공통이라 하지 않고 각 카드에 그대로 */
  const mixed = four.concat([raw("u1", "blocked", { title: "가상 u1", step: "현장 확인", summary: "체크", flow: F("human", { why: "이 일만의 사정", next: "", needs: [] }) })]);
  ok(shared(mixed) === "", "일부 카드만 같은 안내 — 「이 묶음 공통」 없음: " + shared(mixed));
  const m1 = renderRow(mixed, "h1", { group: true }), u1 = renderRow(mixed, "u1", { group: true });
  ok(/바깥 일 — 지시 뒤 직접/.test(m1) && /직접 실행/.test(m1), "그 안내는 해당 카드에 그대로");
  ok(/ops-nx">현장 확인</.test(u1) && /이 일만의 사정/.test(u1) && !/바깥 일 — 지시 뒤 직접/.test(u1), "다른 카드엔 그 카드 안내만");
  /* ③ 카드 하나뿐인 묶음은 공통으로 올리지 않음 */
  ok(shared(four.slice(0, 1)) === "" && /바깥 일 — 지시 뒤 직접/.test(renderRow(four.slice(0, 1), "h1", { group: true })), "한 장짜리 묶음 — 카드에 그대로");
});
t("5d 네 칸 단추 — 결정 칸에 보안 · 방향 수가 보이고 앞 일 기다림 수가 따로 셈(누락 없음)", () => {
  const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const grid = (items) => { const ctx = { OPS, OPSL, esc }; vm.createContext(ctx); vm.runInContext(fnSrc(BOARD_JS, "opsLaneGrid"), ctx); return vm.runInContext("opsLaneGrid", ctx)(OPSL.board(board(items).items), "all"); };
  const g = grid([raw("s", "review", { flow: F("security") }), raw("d", "review", { flow: F("direction") }), raw("w", "waiting", { flow: F("wait") }), raw("b", "blocked", { flow: F("wait") })]);
  ok(/보안 1 · 방향 1/.test(g), "결정 칸 묶음 수");
  ok(/앞 일 기다림 2/.test(g) && /밖에서 할 일 남음 1/.test(g), "앞 일 기다림 2 · 보류 1 따로 셈");
  const old = grid([raw("p", "review", { reason: "동욱 결정이 걸린 단계", step: "정하기", text: "## 남은 결정·실행 (동욱)\n- 결정: 계속 할지\n" })]);
  ok(/사업 방향 · 정책 · 지출 · 바깥 관문/.test(old) && !/앞 일 기다림/.test(old), "flow 없는 판은 옛 글 그대로");
});

console.log("\n" + pass + "/" + (pass + fail) + " 통과"); process.exit(fail ? 1 : 0);
