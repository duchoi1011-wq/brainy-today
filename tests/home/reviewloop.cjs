/* 🔁 반복 검수 묶음 계산 시험 (2026-12-29 — src/review-loop.js) · node tests/home/reviewloop.cjs
   근거 셋(되풀이 말 + 검수 말 · 같은 일 결재 2건 이상 · 앞서 확정한 단계)만으로 묶는지 · 보류 · 끝 · 보관 빼기 · 같은 제목 다른 프로젝트 섞지 않기 ·
   같은 프로젝트 · 전문방 · 검수 종류끼리 한 묶음 · 지금 검수 먼저 · 카드 단추는 원래 대화 · 결재 한 장 열기뿐(만들기 · 보내기 · 승인 없음) · 업무판이 바뀌면 다시 셈 */
const path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, "..", "..");
const R = require(path.join(ROOT, "src", "review-loop.js")), H = require(path.join(ROOT, "src", "talk-hub.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓", name); } catch (e) { fail++; console.error("✗", name, "—", e.message); } }

/* 화면과 같은 꼴 — TALKHUB.build 를 거친 줄(state · kindId) + 같은 일 번호(wk = 프로젝트 + 제목) */
function rowsOf(list) {
  const raw = list.map(o => { const r = Object.assign({ key: o.title, group: o.proj || "단독 태스크", st: "todo", next: "", direct: false, src: "task", ops: [] }, o); r.wk = H.handKey(r); return r; });
  const B = H.build(raw), out = [];
  B.projects.forEach(P => P.kinds.forEach(K => K.rows.forEach(r => out.push(r))));
  return out;
}
const items = m => ({ item: id => m[id] || null });
const esc = x => String(x).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const HTMLH = { esc, noT: x => x, opsHref: id => "#today/ops/" + id, decideOf: r => ((r.ops || []).filter(o => o.lane === "decide")[0] || {}).id || "",
  rowBtn: r => '<button type="button" data-act="thsel" data-wk="' + r.wk + '">' + esc(r.title) + "</button>" };

t("1 되풀이 말 + 검수 말이 함께일 때만 — 「매주」만 · 「말 반복」은 아님", () => {
  const rows = rowsOf([
    { title: "매주 광고 소재 검수", proj: "가상 프로젝트 가" },
    { title: "매주 장보기", proj: "가상 프로젝트 가" },
    { title: "말 반복 구간 확인", proj: "가상다" },
    { title: "광고 소재 정리", proj: "가상 프로젝트 가", next: "다음 회차 결과 확인" }
  ]);
  const G = R.groups(rows, items({}));
  const titles = G.flatMap(g => g.members.map(m => m.r.title)).sort();
  assert.deepStrictEqual(titles, ["광고 소재 정리", "매주 광고 소재 검수"]);
  assert.ok(G[0].why.some(w => /매주|회차/.test(w)));
  assert.strictEqual(R.loopWord("말 반복 자르기"), "");
  assert.strictEqual(R.loopWord("단어 반복 확인"), "");
  assert.strictEqual(R.loopWord("반복 검수"), "반복");
  assert.strictEqual(R.loopWord("weekly review"), "weekly");
  assert.strictEqual(R.loopWord("Everyday"), "", "영문은 낱말 경계로");
});
t("2 되풀이 말 + 지금 검수 기다림(내 확인)도 근거 — 검수 말이 없어도", () => {
  const rows = rowsOf([{ title: "정기 리포트", proj: "운영", ops: [{ id: "o1", lane: "decide", state: "review", title: "정기 리포트" }] }]);
  const G = R.groups(rows, items({ o1: { id: "o1", state: "review", title: "정기 리포트", step: "", next: "" } }));
  assert.strictEqual(G.length, 1);
  assert.strictEqual(G[0].now, 1);
});
t("3 같은 일의 결재가 따로 2건 이상이면 근거 — 1건은 아님", () => {
  const two = rowsOf([{ title: "상세페이지 문구", proj: "가상 프로젝트 가", ops: [{ id: "a1", lane: "decide", state: "review" }, { id: "a2", lane: "decide", state: "review" }] }]);
  const one = rowsOf([{ title: "상세페이지 문구", proj: "가상 프로젝트 가", ops: [{ id: "a1", lane: "decide", state: "review" }] }]);
  const G2 = R.groups(two, items({})), G1 = R.groups(one, items({}));
  assert.strictEqual(G2.length, 1); assert.ok(G2[0].why.some(w => /결재 2건/.test(w)));
  assert.strictEqual(G1.length, 0);
  /* 같은 id 가 두 번 붙어도 한 건 */
  const dup = rowsOf([{ title: "상세페이지 문구", proj: "가상 프로젝트 가", ops: [{ id: "a1", lane: "decide" }, { id: "a1", lane: "decide" }] }]);
  assert.strictEqual(R.groups(dup, items({})).length, 0);
});
t("4 지난 검수 회차(앞서 확정한 단계 · 앞 단계 승인)면 근거", () => {
  const rows = rowsOf([{ title: "강의 2강 실습", proj: "강의", ops: [{ id: "c1", lane: "ref", state: "running" }] }, { title: "썸네일 시안", proj: "강의", ops: [{ id: "c2", lane: "ref", state: "ready" }] }]);
  const G = R.groups(rows, items({ c1: { id: "c1", state: "running", context: { accepted: ["1강 확정", "대본 확정"] } }, c2: { id: "c2", state: "ready", ask: { kind: "decide", prev: { how: "step", title: "시안 1" } } } }));
  const by = Object.fromEntries(G.flatMap(g => g.members.map(m => [m.r.title, m.ev])));
  assert.strictEqual(by["강의 2강 실습"].past, 2);
  assert.strictEqual(by["썸네일 시안"].past, 1);
  /* ask.prev 가 dep · checked 면 검수 회차가 아님 */
  const no = R.groups(rowsOf([{ title: "썸네일 시안", proj: "강의", ops: [{ id: "c3", lane: "ref" }] }]), items({ c3: { id: "c3", ask: { kind: "decide", prev: { how: "dep", title: "x" } } } }));
  assert.strictEqual(no.length, 0);
});
t("5 보류 · 끝 · 보관은 근거가 있어도 빼기", () => {
  const ops = [{ id: "h1", lane: "decide" }, { id: "h2", lane: "decide" }];
  const rows = rowsOf([
    { title: "매주 검수 A", proj: "P", st: "hold", ops },
    { title: "매주 검수 B", proj: "P", st: "done" },
    { title: "매주 검수 C", proj: "Q", arch: true },
    { title: "매주 검수 D", proj: "P" }
  ]);
  const G = R.groups(rows, items({}));
  assert.deepStrictEqual(G.flatMap(g => g.members.map(m => m.r.title)), ["매주 검수 D"]);
});
t("6 같은 제목 · 다른 프로젝트 — 묶음도 일 번호도 따로, 업무판 항목은 붙은 id 로만", () => {
  const rows = rowsOf([
    { title: "매주 콘텐츠 검수", proj: "가상 프로젝트 가", ops: [{ id: "e1", lane: "decide", state: "review" }] },
    { title: "매주 콘텐츠 검수", proj: "가상나 채널" }
  ]);
  const G = R.groups(rows, items({ e1: { id: "e1", state: "review", context: { accepted: ["1회차"] } } }));
  assert.strictEqual(G.length, 2);
  assert.notStrictEqual(G[0].lead.r.wk, G[1].lead.r.wk);
  const ev = Object.fromEntries(G.map(g => [g.proj, g.lead.ev]));
  assert.strictEqual(ev["가상 프로젝트 가"].past, 1); assert.strictEqual(ev["가상나 채널"].past, 0, "남의 업무판 회차가 섞이지 않음");
  assert.strictEqual(ev["가상 프로젝트 가"].mine, 1); assert.strictEqual(ev["가상나 채널"].mine, 0);
  assert.strictEqual(G[0].proj, "가상 프로젝트 가", "지금 검수가 있는 묶음 먼저");
});
t("7 같은 프로젝트 · 전문방 · 검수 종류면 한 묶음 — 검수 종류가 다르면 따로 · 지금 검수가 대표", () => {
  const rows = rowsOf([
    { title: "매주 광고 소재 검수 1", proj: "가상 프로젝트 가" },
    { title: "매주 광고 소재 검수 2", proj: "가상 프로젝트 가", ops: [{ id: "m1", lane: "decide", state: "review" }] },
    { title: "매주 광고 소재 검수 3", proj: "가상 프로젝트 가", st: "doing" }
  ]);
  const one = R.groups(rows, items({}));
  assert.strictEqual(one.length, 1);
  assert.deepStrictEqual(one[0].members.map(m => m.r.title), ["매주 광고 소재 검수 2", "매주 광고 소재 검수 3", "매주 광고 소재 검수 1"]);
  assert.strictEqual(one[0].lead.r.title, "매주 광고 소재 검수 2");
  const split = R.groups(rows, Object.assign(items({}), { review: r => /1$/.test(r.title) ? "광고 실습 · A1" : "광고 한눈에" }));
  assert.strictEqual(split.length, 2);
  /* 전문방이 다르면(대본 vs 광고) 따로 */
  const k2 = R.groups(rowsOf([{ title: "매주 대본 검수", proj: "가상 프로젝트 가" }, { title: "매주 광고 소재 검수", proj: "가상 프로젝트 가" }]), items({}));
  assert.strictEqual(k2.length, 2);
  assert.notStrictEqual(k2[0].kindId, k2[1].kindId);
});
t("8 검수 종류 차례 — 준 검수 자리 › 결재 종류 › 전문방 검수 자리", () => {
  const r = rowsOf([{ title: "매주 대본 검수", proj: "P", ops: [{ id: "s1", lane: "decide" }] }])[0];
  assert.strictEqual(R.reviewKind(r, { review: () => "콘텐츠 기획 대본", item: () => null }), "콘텐츠 기획 대본");
  assert.strictEqual(R.reviewKind(r, { item: id => ({ id, ask: { kind: "script" } }) }), "대본 확인");
  assert.strictEqual(R.reviewKind(r, items({})), H.kindInfo(r.kindId).review.label);
});
t("9 카드 — 원래 대화 단추(thsel) · 결재 한 장 링크뿐, 만들기 · 보내기 · 승인 단추 없음, 같은 대화에서 기준 다듬기 안내", () => {
  const rows = rowsOf([
    { title: "매주 광고 소재 검수 1", proj: "가상 프로젝트 가" },
    { title: "매주 광고 소재 검수 2", proj: "가상 프로젝트 가", ops: [{ id: "m1", lane: "decide", state: "review" }] }
  ]);
  const G = R.groups(rows, items({})), html = R.html(G, HTMLH);
  const acts = [...html.matchAll(/data-act="([^"]+)"/g)].map(m => m[1]);
  assert.ok(acts.length >= 2 && acts.every(a => a === "thsel"), acts.join(","));
  const wks = [...html.matchAll(/data-wk="([^"]+)"/g)].map(m => m[1]);
  assert.deepStrictEqual([...new Set(wks)].sort(), rows.map(r => r.wk).sort(), "묶음 안 일마다 원래 대화 하나");
  assert.ok(html.includes('href="#today/ops/m1"'), "지금 검수는 결재 한 장으로");
  assert.ok(/새 대화창은 만들지 않아요/.test(html) && /📏 프로젝트 기준 제안/.test(html) && /정하기 전엔 적용/.test(html));
  assert.ok(!/data-act="(thncopy|thlogcopy|ops|send|accept)/.test(html));
  assert.ok(!/<textarea|<input/.test(html), "쓰는 칸 없음 — 쓰던 글 · 대화 칸을 건드리지 않음");
  assert.strictEqual(R.html([], HTMLH), "", "묶음이 없으면 아무것도 안 그림");
});
t("10 업무판이 바뀌면 다시 셈 — 같은 입력이면 같은 결과(저장 없음)", () => {
  const base = { title: "상세페이지 문구", proj: "가상 프로젝트 가" };
  const before = R.groups(rowsOf([Object.assign({ ops: [{ id: "a1", lane: "decide" }] }, base)]), items({}));
  const after = R.groups(rowsOf([Object.assign({ ops: [{ id: "a1", lane: "decide" }, { id: "a2", lane: "decide" }] }, base)]), items({}));
  assert.strictEqual(before.length, 0); assert.strictEqual(after.length, 1);
  const again = R.groups(rowsOf([Object.assign({ ops: [{ id: "a1", lane: "decide" }, { id: "a2", lane: "decide" }] }, base)]), items({}));
  assert.deepStrictEqual(again.map(g => g.key), after.map(g => g.key));
  assert.strictEqual(R.groupOf(after, after[0].lead.r.wk), after[0]);
  assert.strictEqual(R.groupOf(after, "wk-00000000"), null);
});
t("11 여러 묶음 — 처음 둘만 펼치고 나머지는 접힘(fold 있으면)", () => {
  const rows = rowsOf(["A", "B", "C"].map(p => ({ title: "매주 검수", proj: p })));
  const G = R.groups(rows, items({}));
  assert.strictEqual(G.length, 3);
  let folded = null;
  const html = R.html(G, Object.assign({}, HTMLH, { fold: (k, h, b) => { folded = { k, h }; return "<fold>" + b + "</fold>"; } }));
  assert.ok(folded && folded.k === "th:loopmore" && /1$/.test(folded.h));
  assert.strictEqual((html.match(/<section class="th-lp/g) || []).length, 3);
});

console.log("\n" + pass + " 통과 · " + fail + " 실패");
process.exit(fail ? 1 : 0);
