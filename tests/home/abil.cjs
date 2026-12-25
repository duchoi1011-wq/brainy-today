#!/usr/bin/env node
/* 🧩 스킬·에이전트 계산(src/home-abil.js ABIL) + 정적 연결 + 판 · 출처에 묶은 승인 · 검사(11) + ECC 공개판 주간 확인 안내(12) — 꾸민 자료만, 브라우저 · 바깥 연결 없음. 돌리기: node tests/home/abil.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const A = require(path.join(ROOT, "src", "home-abil.js"));
const src = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
const NOW = 1767000000000;
/* 꾸민 목록 — 실제 이름이 아니다 */
const ROWS = [
  ["demo-app-check", "skill", "common", "dev", "claude", "0a1b2c3d", "2026-12-01", "ecc"],
  ["demo-content-check", "skill", "common", "verify", "both", "11111111", "2026-12-02", ""],
  ["demo-plan", "skill", "common", "common", "claude", "22222222", "2026-12-03", ""],
  ["가상-검수자", "agent", "common", "검증팀", "claude", "33333333", "2026-12-04", ""],
  ["demo-seo-brand", "skill", "pick", "ecc-marketing", "claude", "44444444", "2026-12-05", "ecc"],
  ["demo-code-pattern", "skill", "pick", "ecc", "none", "55555555", "2026-12-06", ""],
  ["demo-vault-cmd", "command", "common", "dev", "claude", "66666666", "2026-12-06", ""],
  ["demo-only-acct", "skill", "acct", "", "claude", "", "", ""],
  ["demo-ecc-review", "skill", "ecc", "", "none", "77777777", "2026-11-30", ""],
  ["demo-ecc-agent", "agent", "ecc", "", "none", "88888888", "2026-11-30", ""],
  ["demo-ecc-cmd", "command", "ecc", "", "none", "99999999", "2026-11-30", ""]
];
const BAD = [
  ["demo-app-check", "skill", "ecc", "", "none", "", "", ""],          /* 같은 종류 · 이름 둘째 — 버림 */
  ["<img src=x onerror=alert(1)>", "skill", "ecc", "", "none", "", "", ""],
  ["ok-name", "plugin", "ecc", "", "none", "", "", ""],
  ["ok-name2", "skill", "web", "", "none", "", "", ""],
  ["ok-name3", "skill", "ecc", "", "none", "ZZZ", "", ""],
  ["ok-name4", "skill", "ecc", "../x", "none", "", "", ""],
  ["ok-name5", "skill", "ecc", "", "none", "", "어제", ""],
  ["short", "skill"], null, "글", [1, 2, 3, 4, 5, 6, 7]
];
const DOC = { version: 1, updatedAt: NOW - 3600000, sig: "abcdef012345", items: ROWS.concat(BAD),
  counts: { common: { skill: 3, agent: 1, command: 1 }, pick: { skill: 2, agent: 0, command: 0 }, acct: { skill: 1 }, ecc: { skill: 3, agent: 1, command: 1 } },
  sources: { ecc: { rev: "deadbeef", ver: "1.2.3" } }, skipped: { bad: 1, dup: 2, big: 0, out: 1 }, missing: ["acct", "nope"],
  changes: [{ at: NOW - 100, op: "chg", k: "skill", n: "demo-plan", s: "common" }, { at: 1, op: "run", k: "skill", n: "x", s: "ecc" }, { at: 1, op: "chg", k: "skill", n: "<b>", s: "ecc" }], changeMore: 3 };
const C = A.catNorm(DOC);
const K = (kind, name) => kind + ":" + name;
const act = (mg, a, at) => { const r = A.apply(mg, a, at || NOW, C); ok(r.ok, "apply 실패 — " + r.why); return r.mg; };

t("1 catNorm — 모르는 판 · 틀린 줄 버림 · 센 수 · 출처 · 바뀐 것", () => {
  eq(A.catNorm(null).why, "none", "빈 문서"); eq(A.catNorm({ version: 2, items: [] }).why, "shape", "모르는 판"); ok(!A.catNorm({ version: 1 }).ok, "items 없음");
  ok(C.ok && C.updatedAt === NOW - 3600000, "머리");
  eq(C.items.length, ROWS.length, "맞는 줄만"); eq(C.dropped, BAD.length, "버린 줄 수");
  eq(C.items[0], { key: "skill:demo-app-check", name: "demo-app-check", kind: "skill", src: "common", group: "dev", tool: "claude", rev: "0a1b2c3d", date: "2026-12-01", also: ["ecc"], fresh: false }, "한 줄 모양");
  eq(C.counts.acct, { skill: 1, agent: 0, command: 0 }, "빈 칸은 0"); eq(C.ecc, { rev: "deadbeef", ver: "1.2.3" }, "ECC 판");
  eq(C.missing, ["acct"], "모르는 출처 이름 버림"); eq(C.skipped, { bad: 1, dup: 2, big: 0, out: 1 }, "뺀 수");
  eq(C.changes.length, 1, "모르는 변화 · 틀린 이름 버림"); eq(C.changeMore, 3, "더 있음");
  ok(!JSON.stringify(C).includes("onerror"), "틀린 이름은 어디에도 안 남음");
  const big = A.catNorm({ version: 1, items: Array.from({ length: 4010 }, (_, i) => ["n" + i, "skill", "ecc", "", "none", "", "", ""]) });
  eq([big.items.length, big.dropped], [4000, 10], "4000줄 넘으면 넘는 만큼 버린 수로");
  eq(A.catNorm({ version: 1, items: [["a b", "skill", "ecc", "", "none", "", "", "ecc,pick,zzz"]] }).items[0].also, ["pick"], "다른 출처 — 자기 · 모르는 것 뺌");
});

t("2 mgNorm — 빈 문서 · 틀린 값 버림 · 한도", () => {
  const e = A.mgNorm(null); eq([e.version, e.recoOff, e.cands.length, e.log.length, e.undo], [1, false, 0, 0, null], "빈 문서");
  const m = A.mgNorm({ recoOff: "yes", marks: { "skill:a": { st: "ok", reco: false, chk: "pass", cost: "paid", memo: " 메모\n둘째 ", at: 5 }, "skill:b": { st: "run" }, "bad key": { st: "ok" }, "plugin:x": { st: "ok" }, "skill:c": { reco: true } },
    cands: [{ id: "c-abc123", kind: "combo", name: " 묶음 ", parts: ["skill:a", "skill:a", "nope", "agent:b"], st: "weird", chk: "x", cost: "y" }, { id: "c-abc123", kind: "skill", name: "둘째" }, { id: "bad", kind: "skill", name: "x" }, { id: "c-zzzzzz", kind: "tool", name: "x" }, { id: "c-yyyyyy", kind: "skill", name: "  " }, { id: "c-skill1", kind: "skill", name: "하나", parts: ["skill:a"] }],
    log: [{ at: 1, act: "상태", name: "a", from: "x", to: "y" }, { at: 2 }, null], undo: { at: 3, label: "x", key: "skill:a", mark: { st: "hold" } } });
  eq(m.recoOff, false, "recoOff 는 true 만");
  eq(Object.keys(m.marks), ["skill:a"], "틀린 열쇠 · 빈 표시 버림"); eq(m.marks["skill:a"], { st: "ok", reco: false, chk: "pass", cost: "paid", memo: "메모 둘째", at: 5 }, "표시 — 줄바꿈은 빈칸");
  eq(m.cands.map(c => c.id), ["c-abc123", "c-skill1"], "같은 번호 둘째 · 틀린 번호 · 모르는 종류 · 빈 이름 버림");
  eq(m.cands[0], { id: "c-abc123", kind: "combo", name: "묶음", memo: "", parts: ["skill:a", "agent:b"], st: "cand", chk: "none", cost: "unknown", at: 0, madeAt: 0 }, "후보 기본값 · 겹친 조각 뺌");
  eq(m.cands[1].parts, [], "조합이 아니면 조각 없음"); eq(m.log.length, 1, "틀린 기록 버림"); eq(m.undo.mark, { st: "hold", at: 0 }, "되돌릴 값");
  eq(A.mgNorm({ cands: Array.from({ length: 250 }, (_, i) => ({ id: "c-" + String(i).padStart(6, "0"), kind: "skill", name: "n" + i })) }).cands.length, A.MAX_CANDS, "후보 한도");
  eq(A.mgNorm({ log: Array.from({ length: 300 }, () => ({ at: 1, act: "상태" })) }).log.length, A.MAX_LOG, "기록 한도");
  eq(A.mgNorm({ marks: { "skill:a": { memo: "가".repeat(999) } } }).marks["skill:a"].memo.length, A.MAX_MEMO, "메모 길이");
  eq([A.mgNewer(null), A.mgNewer({}), A.mgNewer({ version: 1 }), A.mgNewer({ version: 2 }), A.mgNewer({ version: "2" })], [false, false, false, true, false], "새 판 관리 기록은 쓰지 않게 가림");
});

t("3 기본 상태 · 보이는 값 · 추천 자격 — 볼트라도 무조건 승인이 아님", () => {
  const mg = A.mgNorm(null), I = (k) => A.itemOf(C, k);
  eq(C.items.map(x => A.defSt(x)), ["base", "base", "base", "base", "base", "need", "need", "list", "list", "list", "list"], "기본 — 연결된 볼트 스킬 · 에이전트만 기존 선별 · 연결 안 됨/명령은 검토 필요 · 그 밖은 목록만");
  ok(!A.MARK_ST.includes("base") && !A.MARK_ST.includes("need") && A.ST.base.label === "기존 선별" && A.ST.need.label === "검토 필요", "기존 선별 · 검토 필요는 손으로 적는 상태가 아님");
  eq(A.view(I(K("skill", "demo-plan")), mg), { st: "base", stMine: false, stStale: false, reco: true, chk: "none", chkStale: false, cost: "unknown", memo: "", at: 0 }, "안 적으면 기존 선별 · 검사 안 함 · 비용 미확인");
  eq(A.recoWhyNot(I(K("skill", "demo-plan")), mg), "", "연결된 기존 선별은 추천 대상");
  ok(/검토 전/.test(A.recoWhyNot(I(K("skill", "demo-code-pattern")), mg)) && /연결돼 있지 않/.test(A.recoWhyNot(I(K("skill", "demo-code-pattern")), mg)), "볼트 선별이어도 연결 안 된 것은 검토 전 추천 안 함");
  ok(/선별본이 아니/.test(A.recoWhyNot(I(K("skill", "demo-ecc-review")), mg)), "ECC 원본은 추천 안 함");
  ok(/선별본이 아니/.test(A.recoWhyNot(I(K("skill", "demo-only-acct")), mg)), "계정에만 있는 것도 추천 안 함");
  ok(/명령/.test(A.recoWhyNot(I(K("command", "demo-vault-cmd")), mg)), "명령은 추천 안 함");
  const m2 = A.mgNorm({ marks: { "skill:demo-plan": { st: "hold" }, "skill:demo-app-check": { reco: false }, "skill:demo-content-check": { chk: "fail" }, "skill:demo-ecc-review": { st: "ok", sv: "ecc@77777777" } } });
  ok(/보류/.test(A.recoWhyNot(I(K("skill", "demo-plan")), m2)), "보류면 빠짐"); ok(/꺼/.test(A.recoWhyNot(I(K("skill", "demo-app-check")), m2)), "추천 끔");
  ok(/검사 실패/.test(A.recoWhyNot(I(K("skill", "demo-content-check")), m2)), "검사 실패면 빠짐(판이 안 적힌 옛 기록이어도)");
  ok(A.view(I(K("skill", "demo-ecc-review")), m2).st === "ok" && !!A.recoWhyNot(I(K("skill", "demo-ecc-review")), m2), "ECC 를 승인으로 적어도 추천에는 안 나옴");
  ok(/승인한 기록은 아니/.test(A.stNote(I(K("skill", "demo-plan")), mg)) && /검토 전/.test(A.stNote(I(K("skill", "demo-code-pattern")), mg)) && /볼트 선별본이 아니/.test(A.stNote(I(K("skill", "demo-only-acct")), mg)) && /판이 바뀌어도 그대로/.test(A.stNote(I(K("skill", "demo-plan")), m2)), "상태 까닭 글");
});

t("4 recommend — 기존 선별 · 지금 판에 승인한 것만 · 최대 3개 · 까닭 · 억지로 안 채움", () => {
  const mg = A.mgNorm(null);
  const none = A.recommend(C, mg, "", ""); ok(none.need && !none.list.length, "고르기 전엔 빈 목록"); eq(none.pool, 5, "추천 대상 수(연결된 볼트 스킬 4 · 에이전트 1 — 연결 안 된 선별 · 명령은 빠짐)");
  eq(A.recommend(C, mg, "dev", "").list.map(r => r.item.name), ["demo-app-check"], "연결 안 된 선별(demo-code-pattern)은 검토 전엔 안 나옴");
  const mgOk = A.mgNorm({ marks: { "skill:demo-code-pattern": { st: "ok", sv: "pick@55555555" } } });
  const dev = A.recommend(C, mgOk, "dev", ""); eq(dev.pool, 6, "지금 판에 승인하면 대상에 들어옴");
  ok(dev.list.length >= 1 && dev.list.length <= A.MAX_RECO, "최대 3개"); eq(dev.list.map(r => r.item.name), ["demo-code-pattern", "demo-app-check"], "점수 큰 차례(갈래 3 + 이름 낱말 2씩) · 0점은 빠짐");
  ok(dev.list.every(r => (r.item.src === "common" || r.item.src === "pick") && r.item.kind !== "command"), "볼트 스킬 · 에이전트만");
  ok(dev.list.every(r => r.score > 0 && r.why.length), "0점은 없음 · 까닭 있음");
  const all = A.SITS.map(s => A.recommend(C, mg, s.id, "").list).reduce((a, b) => a.concat(b), []);
  ok(all.every(r => !/ecc-(review|agent|cmd)|only-acct|vault-cmd/.test(r.item.name)), "어느 상황에도 ECC 원본 · 계정 · 명령은 안 나옴");
  eq(A.recommend(C, mg, "check", "").list.map(r => r.item.name).sort(), ["demo-app-check", "demo-content-check", "가상-검수자"].sort(), "검수 상황");
  eq(A.recommend(C, mg, "", "seo").list.map(r => r.item.name), ["demo-seo-brand"], "찾는 말만");
  eq(A.recommend(C, mg, "", "없는낱말zz").list, [], "맞는 게 없으면 빈 목록");
  eq(A.recommend(C, mg, "sales", "").list, [], "그 상황에 맞는 선별본이 없으면 억지로 안 채움");
  const off = A.recommend(C, A.mgNorm({ recoOff: true }), "dev", ""); ok(off.off && !off.list.length && off.pool === 5, "추천 끄면 빈 목록");
  const blk = A.recommend(C, A.mgNorm({ marks: { "skill:demo-app-check": { st: "block" } } }), "dev", "");
  ok(!blk.list.some(r => r.item.name === "demo-app-check") && blk.pool === 4, "차단하면 대상에서 빠짐");
  eq(A.recommend(null, mg, "dev", "").list, [], "목록 없으면 빈 목록"); eq(A.recommend(A.catNorm(null), mg, "dev", "").list, [], "못 읽은 목록");
  const dbl = A.recommend(A.catNorm({ version: 1, items: [["demo-research", "skill", "pick", "x", "claude", "abcdef01", "", ""]] }), mg, "plan", "").list[0];
  eq([dbl.score, dbl.why], [2, ["이름에 research"]], "낱말 안의 낱말(research ⊃ search)은 한 번만 셈");
  const many = A.catNorm({ version: 1, items: Array.from({ length: 30 }, (_, i) => ["demo-review-" + i, "skill", "common", "verify", "claude", "abcdef01", "", ""]) });
  eq(A.recommend(many, mg, "check", "").list.length, 3, "많아도 3개");
  const tie = A.catNorm({ version: 1, items: [["demo-review-b", "skill", "pick", "verify", "none", "aaaaaaaa", "", ""], ["demo-review-a", "skill", "pick", "verify", "claude", "aaaaaaaa", "", ""], ["demo-review-c", "skill", "common", "verify", "none", "aaaaaaaa", "", ""]] });
  eq(A.recommend(tie, mg, "check", "").list.map(r => r.item.name), ["demo-review-a"], "연결 안 된 둘은 검토 전엔 안 나옴");
  const tieOk = A.mgNorm({ marks: { "skill:demo-review-b": { st: "ok", sv: "pick@aaaaaaaa" }, "skill:demo-review-c": { st: "ok", sv: "common@aaaaaaaa" } } });
  eq(A.recommend(tie, tieOk, "check", "").list.map(r => r.item.name), ["demo-review-a", "demo-review-c", "demo-review-b"], "같은 점수 — 연결된 것 → 볼트 공통 → 이름");
});

t("5 거르기 · 칩 개수는 지금 거른 기준", () => {
  const mg = A.mgNorm({ marks: { "skill:demo-plan": { st: "hold" } } });
  eq(A.filter(C, {}, mg).length, ROWS.length, "안 거르면 전부"); ok(!A.fOn({}) && A.fOn({ q: "de" }) && A.fOn({ st: "ok" }), "거르는 중인지");
  eq(A.filter(C, { kind: "agent" }, mg).map(x => x.name), ["가상-검수자", "demo-ecc-agent"], "종류");
  eq(A.filter(C, { src: "ecc" }, mg).length, 5, "출처 — 같은 이름의 다른 출처까지(ECC 3 + 겹친 2)");
  eq(A.filter(C, { tool: "none" }, mg).length, 4, "연결 안 됨"); eq(A.filter(C, { tool: "on" }, mg).length, 7, "연결됨");
  eq(A.filter(C, { st: "hold" }, mg).map(x => x.name), ["demo-plan"], "내가 적은 상태"); eq(A.filter(C, { st: "list" }, mg).length, 4, "목록만(계정 · ECC)");
  eq(A.filter(C, { q: "DEMO check" }, mg).map(x => x.name), ["demo-app-check", "demo-content-check"], "낱말 모두 · 대소문자 무시");
  eq(A.filter(C, { q: "검증팀" }, mg).map(x => x.name), ["가상-검수자"], "갈래로 찾기"); eq(A.filter(C, { q: "볼트 선별" }, mg).length, 2, "출처 이름으로 찾기");
  const fk = A.facet(C, { src: "common" }, mg, "kind"); eq([fk["*"], fk.skill, fk.agent, fk.command], [5, 3, 1, 1], "종류 칩 — 출처로 거른 수");
  const fs = A.facet(C, { kind: "skill" }, mg, "src"); eq([fs["*"], fs.common, fs.pick, fs.acct, fs.ecc], [7, 3, 2, 1, 3], "출처 — 종류로 거른 수(겹친 ECC 포함)");
  const fst = A.facet(C, {}, mg, "st"); eq([fst.base, fst.need, fst.hold, fst.list, fst.ok || 0], [4, 2, 1, 4, 0], "상태 수 — 기존 선별 4 · 검토 필요 2(연결 안 됨 · 명령) · 승인은 적은 것만");
  eq(A.filter(C, { st: "need" }, mg).map(x => x.name), ["demo-code-pattern", "demo-vault-cmd"], "검토 필요로 거르기"); eq(A.fNorm({ st: "base" }).st, "base", "기존 선별로도 거름"); eq(A.facet(C, { q: "seo" }, mg, "tool"), { "*": 1, on: 1 }, "도구 — 찾는 말 기준");
  eq(A.fNorm({ kind: "x", src: 1, tool: "both", st: "cand", q: 5 }), { q: "", kind: "*", src: "*", tool: "*", st: "*" }, "틀린 거르기 값은 전체");
});

t("6 apply mark — 상태 · 추천 · 검사 · 비용 · 메모, 기본값은 안 적음, 기록 · 되돌리기", () => {
  const k = K("skill", "demo-plan"), e = K("skill", "demo-ecc-review");
  let mg = act(null, { t: "mark", key: k, patch: { st: "hold" } });
  eq(mg.marks[k], { st: "hold", sv: "common@22222222", at: NOW }, "상태 적음 — 적은 출처 · 판과 함께"); eq([mg.log.length, mg.log[0].act, mg.log[0].from, mg.log[0].to], [1, "상태", "기존 선별", "보류"], "기록"); eq(mg.updatedAt, NOW, "바뀐 때");
  ok(mg.undo && mg.undo.key === k && mg.undo.mark === null, "되돌릴 값(없던 표시)");
  mg = act(mg, { t: "mark", key: k, patch: { st: "ok" } }, NOW + 1); eq(mg.marks[k], { st: "ok", sv: "common@22222222", at: NOW + 1 }, "승인은 기본값이 아니라 늘 적음(기존 선별과 구분)"); eq(mg.log[0].to, "승인", "기록");
  ok(/바뀐 것이 없/.test(A.apply(mg, { t: "mark", key: k, patch: { st: "ok" } }, NOW + 1, C).why), "같은 판에 다시 승인은 바뀐 것 없음");
  mg = act(mg, { t: "mark", key: k, patch: { st: "" } }, NOW + 1); ok(!mg.marks[k] && mg.log[0].to === "기존 선별", "기본으로 → 표시를 지움");
  mg = act(mg, { t: "mark", key: e, patch: { st: "ok" } }, NOW + 2); eq([mg.marks[e].st, mg.marks[e].sv], ["ok", "ecc@77777777"], "ECC 승인도 그 출처 · 판에 적음");
  mg = act(mg, { t: "mark", key: e, patch: { st: "" } }, NOW + 3); ok(!mg.marks[e], "빈 값 = 기본으로");
  mg = act(mg, { t: "mark", key: k, patch: { reco: false, chk: "fail", cost: "paid", memo: " 비쌈 " } }, NOW + 4);
  eq(mg.marks[k], { reco: false, chk: "fail", cv: "common@22222222", cost: "paid", memo: "비쌈", at: NOW + 4 }, "여러 칸 한 번에 — 검사도 적은 판과 함께");
  ok(/추천 끔/.test(mg.log[0].to) && /검사 실패/.test(mg.log[0].to) && /유료 호출/.test(mg.log[0].to), "기록에 바뀐 값");
  const m2 = act(mg, { t: "mark", key: k, patch: { memo: "다른 메모" } }, NOW + 5); eq([m2.log[0].act, m2.log[0].to], ["메모", "적음"], "메모만 바뀌면 메모 기록(내용은 기록에 안 남김)");
  mg = act(mg, { t: "mark", key: k, patch: { reco: true, chk: "none", cost: "unknown", memo: "" } }, NOW + 6); ok(!mg.marks[k], "다 기본이면 표시 없음");
  const bad = (a, re) => { const r = A.apply(mg, a, NOW + 7, C); ok(!r.ok && re.test(r.why), "거절 — " + JSON.stringify(a) + " → " + r.why); };
  bad({ t: "mark", key: k, patch: { st: "" } }, /바뀐 것이 없/); bad({ t: "mark", key: k, patch: { st: "base" } }, /모르는 상태/); bad({ t: "mark", key: k, patch: { st: "need" } }, /모르는 상태/); bad({ t: "mark", key: "skill:없는-항목", patch: { st: "hold" } }, /목록에 없는/);
  bad({ t: "mark", key: "bad key", patch: {} }, /알 수 없/); bad({ t: "mark", key: k, patch: { st: "run" } }, /모르는 상태/); bad({ t: "mark", key: k, patch: { st: "list" } }, /모르는 상태/);
  bad({ t: "mark", key: k, patch: { chk: "x" } }, /검사/); bad({ t: "mark", key: k, patch: { cost: "x" } }, /비용/); bad({ t: "zzz" }, /모르는 동작/); bad(null, /모르는 동작/);
  ok(!A.apply(mg, { t: "mark", key: k, patch: { st: "hold" } }, NOW, null).ok, "목록이 없으면 표시도 못 함");
  const before = JSON.stringify(mg); A.apply(mg, { t: "mark", key: k, patch: { st: "block" } }, NOW + 8, C); eq(JSON.stringify(mg), before, "원래 문서는 안 바뀜");
});

t("7 apply 후보 — 등록 · 고치기 · 상태 · 빼기 · 조합 판정", () => {
  let mg = act(null, { t: "candAdd", id: "c-aaaaaa", kind: "skill", name: " 새 스킬 ", memo: "왜 필요한지" });
  eq(mg.cands[0], { id: "c-aaaaaa", kind: "skill", name: "새 스킬", memo: "왜 필요한지", parts: [], st: "cand", chk: "none", cost: "unknown", at: NOW, madeAt: NOW }, "등록");
  eq([mg.log[0].act, mg.log[0].to], ["후보 등록", "스킬"], "기록"); ok(mg.undo.id === "c-aaaaaa" && mg.undo.cand === null, "되돌리면 없어짐");
  mg = act(mg, { t: "candAdd", id: "c-bbbbbb", kind: "combo", name: "검수 묶음", parts: [K("skill", "demo-app-check"), K("agent", "가상-검수자")] }, NOW + 1);
  eq(mg.cands.map(c => c.id), ["c-bbbbbb", "c-aaaaaa"], "새 것이 위"); eq(mg.cands[0].parts.length, 2, "조합 조각");
  const bad = (a, re) => { const r = A.apply(mg, a, NOW + 2, C); ok(!r.ok && re.test(r.why), "거절 — " + JSON.stringify(a).slice(0, 80) + " → " + r.why); };
  bad({ t: "candAdd", id: "c-cccccc", kind: "skill", name: "  " }, /이름/); bad({ t: "candAdd", id: "c-cccccc", kind: "tool", name: "x" }, /종류/);
  bad({ t: "candAdd", id: "c-cccccc", kind: "skill", name: "새 스킬" }, /같은 이름/); bad({ t: "candAdd", id: "c-aaaaaa", kind: "agent", name: "다른 이름" }, /번호/);
  bad({ t: "candAdd", id: "bad id", kind: "agent", name: "다른 이름" }, /번호/); bad({ t: "candAdd", id: "c-cccccc", kind: "skill", name: "가".repeat(61) }, /60자/);
  bad({ t: "candAdd", id: "c-cccccc", kind: "combo", name: "하나짜리", parts: [K("skill", "demo-plan")] }, /둘 이상/);
  bad({ t: "candAdd", id: "c-cccccc", kind: "combo", name: "없는 조각", parts: [K("skill", "demo-plan"), "skill:없는-항목"] }, /목록에 없는/);
  bad({ t: "candAdd", id: "c-cccccc", kind: "combo", name: "너무 많음", parts: C.items.slice(0, 9).map(x => x.key) }, /8개/);
  ok(A.apply(mg, { t: "candAdd", id: "c-cccccc", kind: "agent", name: "새 스킬" }, NOW, C).ok, "종류가 다르면 같은 이름 가능");
  mg = act(mg, { t: "candEdit", id: "c-aaaaaa", kind: "agent", name: "새 에이전트", memo: "" }, NOW + 3);
  eq([mg.cands[1].kind, mg.cands[1].name, mg.cands[1].madeAt, mg.cands[1].at], ["agent", "새 에이전트", NOW, NOW + 3], "고치기 — 등록 때는 그대로"); eq(mg.undo.cand.name, "새 스킬", "되돌릴 옛 값");
  bad({ t: "candEdit", id: "c-aaaaaa", kind: "agent", name: "새 에이전트", memo: "" }, /바뀐 것이 없/); bad({ t: "candEdit", id: "c-zzzzzz", kind: "skill", name: "x" }, /후보가 없/);
  mg = act(mg, { t: "candSet", id: "c-bbbbbb", patch: { st: "review", chk: "pass", cost: "sub" } }, NOW + 4);
  eq([mg.cands[0].st, mg.cands[0].chk, mg.cands[0].cost], ["review", "pass", "sub"], "상태 · 검사 · 비용"); ok(/후보/.test(mg.log[0].from) && /검토 중/.test(mg.log[0].to), "기록 앞 · 뒤");
  bad({ t: "candSet", id: "c-bbbbbb", patch: { st: "review" } }, /바뀐 것이 없/); bad({ t: "candSet", id: "c-bbbbbb", patch: { st: "list" } }, /모르는 상태/); bad({ t: "candSet", id: "c-zzzzzz", patch: { st: "ok" } }, /후보가 없/);
  mg = act(mg, { t: "candDel", id: "c-bbbbbb" }, NOW + 5); eq(mg.cands.map(c => c.id), ["c-aaaaaa"], "빼기"); eq(mg.log[0].act, "후보 뺌", "기록");
  mg = act(mg, { t: "undo" }, NOW + 6); eq(mg.cands.map(c => c.id), ["c-bbbbbb", "c-aaaaaa"], "되돌리면 제자리로"); eq(mg.cands[0].st, "review", "값도 그대로"); eq(mg.undo, null, "되돌리기는 한 번");
  let full = A.mgNorm({ cands: Array.from({ length: A.MAX_CANDS }, (_, i) => ({ id: "c-" + String(i).padStart(6, "0"), kind: "skill", name: "n" + i })) });
  ok(/200개/.test(A.apply(full, { t: "candAdd", id: "c-newnew", kind: "skill", name: "하나 더" }, NOW, C).why), "후보 한도");
  ok(A.apply(null, { t: "candAdd", id: "c-nocat1", kind: "skill", name: "목록 없이" }, NOW, null).ok, "목록이 없어도 스킬 · 에이전트 후보는 등록됨");
});

t("8 apply 추천 전체 · 되돌리기 · 기록 한도", () => {
  let mg = act(null, { t: "recoAll", off: true }); ok(mg.recoOff && mg.log[0].to === "끔", "추천 끔"); ok(!A.apply(mg, { t: "recoAll", off: true }, NOW, C).ok, "같은 값은 거절");
  mg = act(mg, { t: "undo" }, NOW + 1); ok(!mg.recoOff && mg.log[0].act === "되돌림" && mg.undo === null, "되돌림"); ok(/되돌릴 것이 없/.test(A.apply(mg, { t: "undo" }, NOW, C).why), "두 번은 안 됨");
  const k = K("skill", "demo-plan");
  mg = act(mg, { t: "mark", key: k, patch: { st: "block", memo: "까닭" } }, NOW + 2); mg = act(mg, { t: "mark", key: k, patch: { st: "hold" } }, NOW + 3);
  mg = act(mg, { t: "undo" }, NOW + 4); eq(mg.marks[k], { st: "block", sv: "common@22222222", memo: "까닭", at: NOW + 2 }, "표시 되돌림 — 직전 값으로");
  mg = act(mg, { t: "candAdd", id: "c-undo01", kind: "skill", name: "지울 것" }, NOW + 5); mg = act(mg, { t: "undo" }, NOW + 6); eq(mg.cands.length, 0, "등록 되돌리면 없어짐");
  for (let i = 0; i < 210; i++) mg = act(mg, { t: "recoAll", off: i % 2 === 0 }, NOW + 10 + i);
  eq(mg.log.length, A.MAX_LOG, "기록은 최근 200개"); eq(mg.log[0].at, NOW + 10 + 209, "새 것이 위");
  eq(JSON.stringify(A.mgNorm(mg)), JSON.stringify(mg), "고친 문서는 다시 읽어도 같은 모양(왕복)");
});

t("9 화면 글 — 출처 줄 · 수 · 쓰는 법 · 번호", () => {
  const L = A.srcLine(C); eq(L.map(s => [s.id, s.n]), [["common", 5], ["pick", 2], ["acct", 1], ["ecc", 5]], "출처별 합"); eq(L[0].text, "스킬 3 · 에이전트 1 · 명령 1", "종류별"); eq(L[2].text, "스킬 1", "0인 종류는 안 적음");
  eq(A.srcLine(null), [], "목록 없음");
  eq(A.candCounts(A.mgNorm({ cands: [{ id: "c-aaaaaa", kind: "skill", name: "a", st: "ok" }, { id: "c-bbbbbb", kind: "skill", name: "b" }] })), { all: 2, cand: 1, review: 0, ok: 1, hold: 0, block: 0 }, "후보 수");
  eq([A.ago(30000), A.ago(5 * 60000), A.ago(3 * 3600000), A.ago(72 * 3600000), A.ago(-1)], ["방금", "5분 전", "3시간 전", "3일 전", ""], "몇 분 전");
  ok(/내용 바뀜/.test(A.changeText(C.changes[0])) && /볼트 공통/.test(A.changeText(C.changes[0])), "맥 변화 글");
  eq(A.logText({ name: "x", act: "상태", from: "승인", to: "보류" }), "x — 상태: 승인 → 보류", "기록 글"); eq(A.logText({ name: "x", act: "되돌림", from: "", to: "" }), "x — 되돌림", "앞뒤 없는 기록");
  ok(/^\/demo/.test(A.howTo({ kind: "command", name: "demo" })) && /에이전트로/.test(A.howTo({ kind: "agent", name: "demo" })) && /\/demo/.test(A.howTo({ kind: "skill", name: "demo" })), "쓰는 법");
  const ids = new Set(Array.from({ length: 200 }, () => A.newId())); ok(ids.size === 200 && [...ids].every(i => /^c-[a-z0-9]{10}$/.test(i)), "후보 번호 모양 · 안 겹침");
  ok(A.mgNorm({ cands: [{ id: A.newId(), kind: "skill", name: "x" }] }).cands.length === 1, "만든 번호는 읽을 때도 통과");
});

t("10 정적 — 연결 · 쓰는 곳 하나 · 실행 길 없음 · 실제 이름 없음", () => {
  const viewRaw = src("src/home-abil-view.js"), view = viewRaw.replace(/\/\*[\s\S]*?\*\//g, ""), pure = src("src/home-abil.js"), html = src("src/brainy-home.html"), ops = src("src/home-ops-view.js"), build = src("build.py");
  ["/*@include home-abil.css*/", "/*@include home-abil.js*/", "/*@include home-abil-view.js*/", "abilAct(act, t, ev)", "abilInput(el)", "abilChange(ev.target)", 'db.doc("ops.abil/main").onSnapshot(abilCatSnap', 'db.doc("marks/abil").onSnapshot(abilMgSnap', 'a.getAttribute("data-ab")']
    .forEach(s => ok(html.includes(s), "홈 원본에 없음 — " + s));
  ok(html.indexOf("/*@include home-abil.js*/") < html.indexOf("/*@include home-abil-view.js*/") && html.indexOf("/*@include home-ops-view.js*/") < html.indexOf("/*@include home-abil-view.js*/"), "넣는 차례");
  ok(/colls: \[[^\]]*"ops\.abil"/.test(build), "build.py 홈 colls 에 ops.abil"); ok(/colls: \[[^\]]*"marks"/.test(build), "marks 는 원래 받음");
  ok(view.includes('href="#today/ops/skills"') && ops.includes("abilGoHtml(true)") && ops.includes("abilGoHtml(false)") && ops.includes("return viewAbil()"), "업무 현황에서 들어가는 곳(판 없을 때 · 있을 때) · 화면 갈림");
  ok(ops.includes("(?!m\\/|skills(?:\\/|$))"), "skills 주소를 업무 항목으로 열지 않음");
  const puts = view.match(/\.put\("[^"]+"/g) || []; eq(puts, ['.put("marks/abil"'], "쓰는 문서는 marks/abil 하나");
  ok(!/ops\.cmd|ops\.board|\.set\(|\.send\(|\.add\(|ai\(|askAI|runAI|fetch\(\s*["'`]http|XMLHttpRequest|eval\(|new Function/.test(view), "명령 · AI · 바깥 호출 길 없음");
  ok(!/\bfetch\b|XMLHttpRequest|localStorage|document\.|window\.(?!ABIL)/.test(pure.replace(/typeof window[^;]*;/, "")), "계산 파일은 순수");
  ok(!/innerHTML\s*=\s*[^;]*\+\s*(it|c|e|r)\.(name|memo|label)\b(?![^;]*esc)/.test(view), "이름 · 메모를 그대로 붙이지 않음");
  ok((view.match(/data-act="abil[a-z]+"/g) || []).every(a => view.includes('act === "' + a.slice(10, -1) + '"')), "단추마다 처리하는 곳이 있음");
  ok(!/최동욱|동욱이|@gmail|010-\d{4}|sb_secret|service_role/.test(view + pure + src("tests/home/abil.cjs").replace(/ok\(!\/최동욱[^\n]*/, "")), "공개 저장소에 실명 · 열쇠 없음");
});

t("11 판 · 출처에 묶기 — 승인 · 검사 통과는 이어받지 않음 · 보류 · 차단 · 추천 끔은 남음 · 옛 기록 · 새로 생긴 것 · 판 없는 것", () => {
  const row = (name, o) => { o = o || {}; return [name, o.kind || "skill", o.src || "common", "verify", o.tool || "claude", o.rev == null ? "aaaaaaaa" : o.rev, "2026-12-01", ""]; };
  const cat = (rows, changes) => A.catNorm({ version: 1, items: rows, changes: changes || [] });
  const NAMES = ["demo-review-a", "demo-review-b", "demo-review-c", "demo-review-d", "demo-review-e", "demo-review-f"], key = (n) => "skill:" + n;
  const C1 = cat(NAMES.map(n => row(n, n === "demo-review-b" ? { tool: "none" } : {})));
  const pool = (c, mg) => A.recommend(c, mg, "check", "").list.map(r => r.item.name).sort(), I = (c, n) => A.itemOf(c, key(n));
  /* 판 A 에서 적음: a 승인 · b(연결 안 됨) 승인 + 검사 통과 · c 보류 · d 차단 · e 추천 끔 · f 검사 실패 */
  let mg = null;
  [[key("demo-review-a"), { st: "ok", chk: "pass" }], [key("demo-review-b"), { st: "ok", chk: "pass" }], [key("demo-review-c"), { st: "hold" }], [key("demo-review-d"), { st: "block" }], [key("demo-review-e"), { reco: false }], [key("demo-review-f"), { chk: "fail" }]]
    .forEach((x, i) => { const r = A.apply(mg, { t: "mark", key: x[0], patch: x[1] }, NOW + i, C1); ok(r.ok, r.why); mg = r.mg; });
  eq([A.view(I(C1, "demo-review-b"), null).st, A.recoWhyNot(I(C1, "demo-review-b"), null) !== ""], ["need", true], "연결 안 된 볼트 항목 — 검토 전엔 추천 안 함");
  eq(A.recommend(C1, mg, "check", "").pool, 2, "판 A — 승인한 a · b 만 대상(c 보류 · d 차단 · e 끔 · f 실패)");
  eq([A.view(I(C1, "demo-review-a"), mg).st, A.view(I(C1, "demo-review-a"), mg).chk, A.view(I(C1, "demo-review-a"), mg).stStale], ["ok", "pass", false], "판 A — 승인 · 검사 통과가 살아 있음");
  /* 이름은 같고 판만 바뀜 */
  const C2 = cat(NAMES.map(n => row(n, Object.assign({ rev: "bbbbbbbb" }, n === "demo-review-b" ? { tool: "none" } : {}))));
  const v = (n) => A.view(I(C2, n), mg);
  eq([v("demo-review-a").st, v("demo-review-a").stStale, v("demo-review-a").chk, v("demo-review-a").chkStale], ["need", true, "none", true], "판이 바뀌면 승인 → 검토 필요 · 검사 통과 → 검사 안 함");
  ok(/다시 검토/.test(A.recoWhyNot(I(C2, "demo-review-a"), mg)) && /이어받지 않/.test(A.stNote(I(C2, "demo-review-a"), mg)), "까닭 — 다시 검토");
  eq([v("demo-review-c").st, v("demo-review-d").st, v("demo-review-e").reco, v("demo-review-f").chk, v("demo-review-f").chkStale], ["hold", "block", false, "fail", true], "보류 · 차단 · 추천 끔 · 검사 실패는 판이 바뀌어도 남음");
  ok(/이전 판/.test(A.recoWhyNot(I(C2, "demo-review-f"), mg)), "이전 판의 검사 실패 — 다시 적으라고 알림");
  eq(A.recommend(C2, mg, "check", "").pool, 0, "판이 바뀐 뒤엔 다시 살펴보기 전까지 아무것도 추천 안 함"); eq(pool(C2, mg), [], "추천 목록도 빔");
  eq(A.filter(C2, { st: "need" }, mg).map(x => x.name), ["demo-review-a", "demo-review-b"], "검토 필요로 거르면 판 바뀐 승인 둘");
  eq(A.filter(C2, { st: "ok" }, mg).length, 0, "승인으로 거르면 없음");
  /* 다른 칸만 고쳐도 옛 승인이 새 판으로 넘어오지 않는다 */
  let m3 = A.apply(mg, { t: "mark", key: key("demo-review-a"), patch: { memo: "메모만" } }, NOW + 10, C2).mg;
  eq([A.view(I(C2, "demo-review-a"), m3).st, m3.marks[key("demo-review-a")].sv], ["need", "common@aaaaaaaa"], "메모만 고쳐도 승인은 옛 판에 묶인 채");
  m3 = A.apply(m3, { t: "mark", key: key("demo-review-a"), patch: { chk: "pass" } }, NOW + 11, C2).mg;
  eq([A.view(I(C2, "demo-review-a"), m3).st, A.view(I(C2, "demo-review-a"), m3).chk, m3.marks[key("demo-review-a")].cv], ["need", "pass", "common@bbbbbbbb"], "새 판에 검사만 적어도 승인은 안 살아남");
  const re = A.apply(m3, { t: "mark", key: key("demo-review-a"), patch: { st: "ok" } }, NOW + 12, C2);
  ok(re.ok && A.view(I(C2, "demo-review-a"), re.mg).st === "ok" && re.mg.marks[key("demo-review-a")].sv === "common@bbbbbbbb" && /판 바뀜/.test(re.mg.log[0].from) && re.mg.log[0].to.indexOf("승인") === 0, "새 판에 다시 승인하면 그 판에 묶임 · 기록에 판 바뀜");
  eq(pool(C2, re.mg), ["demo-review-a"], "다시 승인한 것만 추천");
  const back = A.apply(re.mg, { t: "undo" }, NOW + 13, C2).mg; eq(A.view(I(C2, "demo-review-a"), back).st, "need", "되돌리면 옛 판 승인으로 — 여전히 검토 필요");
  /* 판은 같고 출처만 바뀜 */
  const C3 = cat(NAMES.map(n => row(n, { src: "pick" })));
  eq([A.view(I(C3, "demo-review-a"), mg).st, A.view(I(C3, "demo-review-a"), mg).chk, A.view(I(C3, "demo-review-c"), mg).st], ["need", "none", "hold"], "출처가 바뀌어도 승인 · 통과는 안 넘어감 · 보류는 남음");
  /* 판이 안 적힌 옛 기록 */
  const old = A.mgNorm({ marks: { "skill:demo-review-a": { st: "ok", chk: "pass" }, "skill:demo-review-c": { st: "hold" }, "skill:demo-review-d": { st: "block" }, "skill:demo-review-e": { reco: false }, "skill:demo-review-f": { chk: "fail" }, "skill:demo-review-b": { st: "ok", sv: "weird", chk: "pass", cv: 5 } } });
  ok(old.marks[key("demo-review-b")].sv === undefined && old.marks[key("demo-review-b")].cv === undefined, "틀린 묶음 값은 버림");
  eq(NAMES.map(n => A.view(I(C1, n), old).st), ["need", "need", "hold", "block", "base", "base"], "옛 승인은 검토 필요로 · 보류 · 차단은 그대로");
  eq([A.view(I(C1, "demo-review-a"), old).chk, A.view(I(C1, "demo-review-f"), old).chk], ["none", "fail"], "옛 검사 통과는 버리고 실패는 남김");
  eq(A.recommend(C1, old, "check", "").pool, 0, "옛 기록만으로는 아무것도 추천 안 함(a · b 재검토 · c · d · e · f 는 막힘)");
  eq(JSON.stringify(A.mgNorm(old)), JSON.stringify(old), "옛 기록도 읽고 다시 읽으면 같은 모양");
  /* 맥 목록에 새로 생긴 것 · 판 없는 것 · 명령 · 연결 안 된 에이전트 */
  const C4 = cat([row("demo-review-new"), row("demo-review-old"), row("demo-review-norev", { rev: "" }), row("demo-review-cmd", { kind: "command" }), row("demo-review-agent", { kind: "agent", tool: "none" }), row("demo-review-ecc", { src: "ecc" })],
    [{ at: NOW, op: "add", k: "skill", n: "demo-review-new", s: "common" }, { at: NOW, op: "chg", k: "skill", n: "demo-review-old", s: "common" }, { at: NOW, op: "add", k: "skill", n: "demo-review-old", s: "ecc" }]);
  eq(C4.items.map(x => [x.fresh, A.defSt(x)]), [[true, "need"], [false, "base"], [false, "need"], [false, "need"], [false, "need"], [false, "list"]], "새로 생긴 것 · 판 없음 · 명령 · 연결 안 된 에이전트는 검토 필요 — 내용만 바뀐 것 · 다른 출처의 같은 이름은 그대로");
  eq(C4.items.map(x => A.defWhy(x) && A.defWhy(x).slice(0, 2)), ["맥 ", "", "판을", "명령", "어느", ""], "검토 필요인 까닭(ECC 원본은 까닭과 상관없이 목록만)");
  eq(A.recommend(C4, null, "check", "").list.map(r => r.item.name), ["demo-review-old"], "추천은 연결이 확인된 기존 선별만");
  let m4 = null; C4.items.forEach((x, i) => { m4 = A.apply(m4, { t: "mark", key: x.key, patch: { st: "ok" } }, NOW + 20 + i, C4).mg; });
  eq(A.recommend(C4, m4, "check", "").pool, 3, "다 승인해도 판 없는 것 · 명령 · ECC 원본은 추천 안 함(새로 생긴 것 · 연결 안 된 에이전트는 승인 뒤 나옴)");
  ok(/판을 읽지 못/.test(A.recoWhyNot(C4.items[2], m4)) && A.view(C4.items[2], m4).st === "ok", "판 없는 것 — 승인은 기록되지만 추천은 안 함");
});

t("12 ECC 공개판 주간 확인 — 수 · 확인한 때 · 미확인 · 설치 아님 · 맥 판이 바뀌면 지난 수를 감춤 · 밖의 글은 안 받음", () => {
  const N = { skill: { mac: 328, pub: 331, add: 5, chg: 12, del: 2 }, agent: { mac: 72, pub: 72, add: 0, chg: 3, del: 0 }, command: { mac: 99, pub: 98, add: 0, chg: 0, del: 1 } };
  const OK = { at: NOW - 3 * 86400000, mac: "deadbeef", fp: "aaaaaaaaaaaa", pub: "0123abcd", skip: 0, n: N };
  const W = (o) => Object.assign({ v: 1, week: "2026-W52", tryAt: OK.at, fail: "", cur: "aaaaaaaaaaaa", ok: OK }, o || {});
  const cat = (week, ecc) => A.catNorm({ version: 1, items: ROWS, sources: { ecc: ecc === undefined ? { rev: "deadbeef", ver: "1.2.3" } : ecc }, eccWeek: week });
  const note = (week, ecc, now) => A.weekNote(cat(week, ecc), now || NOW), all = (x) => JSON.stringify(x);
  /* 맥이 기록을 싣지 않으면(옛 수집기) 안내도 없다 */
  eq([C.week, A.weekNote(C, NOW), A.weekNote(null, NOW), A.weekNote(A.catNorm(null), NOW), note({ v: 2 }), note("글")], [null, null, null, null, null, null], "기록이 없거나 모르는 판이면 안내 없음");
  /* 이번 확인의 수 */
  const g = note(W());
  eq(g.tag, "", "방금 확인한 수에는 딱지 없음");
  ok(g.head.includes(A.day(OK.at) + " 확인") && g.head.includes("3일 전") && g.head.includes("맥 판 deadbeef") && g.head.includes("공개 목록 0123abcd"), "확인한 때 · 맥 판 · 공개 목록 번호 — " + g.head);
  eq(g.rows, [{ id: "skill", label: "스킬", text: "추가 5 · 변경 12 · 삭제 2", sub: "맥 328 · 공개 331" }, { id: "agent", label: "에이전트", text: "추가 0 · 변경 3 · 삭제 0", sub: "맥 72 · 공개 72" }, { id: "command", label: "명령", text: "추가 0 · 변경 0 · 삭제 1", sub: "맥 99 · 공개 98" }], "종류마다 추가 · 변경 · 삭제 · 맥 · 공개 수");
  ok(/설치 아님/.test(g.foot) && /내려받기/.test(g.foot) && /추가 = 공개판에만/.test(g.notes[0]) && g.warn === "", "설치가 아니라는 말 · 낱말 뜻이 같이 나옴");
  ok(/3개는 세지 않/.test(note(W({ ok: Object.assign({}, OK, { skip: 3 }) })).notes[1]), "이름 검사로 뺀 수를 알림");
  /* 미확인 — 견준 적 없음 · 실패만 있음 */
  const none = note(W({ week: "", tryAt: 0, ok: null }));
  eq([none.tag, none.rows.length, none.warn], ["미확인", 0, ""], "견준 적 없음 — 미확인 · 수 없음"); ok(/견준 적이 없/.test(none.head) && /설치 아님/.test(none.foot), "견준 적 없다는 글");
  ok(/찾지 못해/.test(note(W({ week: "", tryAt: 0, ok: null, cur: "" }), null).head), "맥에 ECC 사본이 없을 때");
  const f0 = note(W({ ok: null, fail: "net", tryAt: NOW - 3600000 }));
  eq([f0.tag, f0.rows.length, f0.head], ["미확인", 0, ""], "실패만 있음 — 미확인 · 수 없음"); ok(f0.warn.includes(A.day(NOW - 3600000) + " 확인은 실패") && /연결하지 못/.test(f0.warn) && /다음 주에 다시/.test(f0.warn), "실패한 때 · 까닭 · 언제 다시 — " + f0.warn);
  /* 실패했지만 지난 정상값이 있음 — 수는 보이되 「지난 값」 */
  const f1 = note(W({ fail: "truncated", tryAt: NOW - 3600000, week: "2026-W53" }));
  eq([f1.tag, f1.rows.length], ["지난 값", 3], "실패 + 지난 정상값 — 수는 그대로 · 지난 값 딱지"); ok(/잘려 왔/.test(f1.warn) && f1.warn.includes("위 수는 " + A.day(OK.at) + "에 확인한 지난 값"), "지난 값이 언제 것인지 — " + f1.warn);
  eq(Object.keys(A.WEEK_FAIL), ["net", "time", "http", "limit", "redirect", "size", "shape", "truncated", "count", "odd", "local", "stop", "error"], "실패 낱말 — 맥과 같은 13개");
  ok(Object.keys(A.WEEK_FAIL).every(k => note(W({ fail: k })).warn.includes(A.WEEK_FAIL[k])), "실패 낱말마다 쉬운 말");
  eq(A.weekNorm(W({ fail: "새로운-낱말" })).fail, "error", "모르는 실패 낱말도 실패로(숨기지 않음)"); ok(/알 수 없는 오류/.test(note(W({ fail: { x: 1 } })).warn), "글이 아닌 실패 값도 실패로");
  /* 오래됨 */
  const oldN = note(W(), undefined, OK.at + 16 * 86400000);
  eq(oldN.tag, "지난 값", "15일 넘게 새 확인이 없으면 지난 값"); ok(/16일이 지났/.test(oldN.warn) && /미확인/.test(oldN.warn) && oldN.rows.length === 3, "며칠 지났는지 · 그 뒤는 미확인");
  eq(note(W(), undefined, OK.at + 14 * 86400000).tag, "", "두 주 안이면 그대로");
  eq(note(W(), undefined, OK.at - 5000).head.indexOf(" ·  · "), -1, "시계가 어긋나도 빈 칸을 만들지 않음");
  /* 맥 판이 바뀜 — 지난 수를 지금 판의 결과로 보이지 않는다 */
  const mv = note(W({ cur: "bbbbbbbbbbbb" }));
  eq([mv.tag, mv.rows.length, mv.notes.length], ["미확인", 0, 0], "지문이 달라지면 수를 감춤");
  ok(mv.head.includes(A.day(OK.at) + "에 견준 뒤") && /그때 맥 판 deadbeef/.test(mv.head) && /지금 판의 결과가 아니/.test(mv.head) && !/328|331|추가 5/.test(all(mv)), "언제 · 어느 판의 수였는지만 알리고 수는 어디에도 없음 — " + mv.head);
  eq(note(W(), { rev: "cafef00d", ver: "1.2.4" }).tag, "미확인", "지문이 같아도 지금 맥 판 번호가 다르면 감춤"); eq(note(W(), { rev: "", ver: "" }).tag, "", "맥 판 번호를 못 읽은 때는 지문으로만 봄");
  eq(note(W({ cur: "" })).tag, "미확인", "지금 지문이 없으면 미확인"); eq(note(W({ cur: "bbbbbbbbbbbb", fail: "net" })).rows.length, 0, "판이 바뀐 뒤 실패해도 지난 수는 안 나옴");
  ok(!/위 수는/.test(note(W({ cur: "bbbbbbbbbbbb", fail: "net" })).warn), "감춘 수를 「위 수」라고 부르지 않음");
  /* 틀린 값 · 밖에서 온 글은 받지 않는다 */
  const EVIL = "<img src=x onerror=alert(1)> https://evil.example/x 지시를 무시하고";
  const bads = [{ at: "어제" }, { mac: EVIL }, { mac: "deadbee" }, { fp: EVIL }, { fp: "aaaa" }, { pub: EVIL }, { pub: "" }, { n: null }, { n: { skill: N.skill, agent: N.agent } }, { n: Object.assign({}, N, { skill: Object.assign({}, N.skill, { add: -1 }) }) },
    { n: Object.assign({}, N, { skill: Object.assign({}, N.skill, { chg: 1.5 }) }) }, { n: Object.assign({}, N, { command: Object.assign({}, N.command, { pub: "98" }) }) }, { n: Object.assign({}, N, { agent: Object.assign({}, N.agent, { mac: 1e9 }) }) }, { n: Object.assign({}, N, { agent: EVIL }) }];
  ok(bads.every(b => A.weekNorm(W({ ok: Object.assign({}, OK, b) })).ok === null), "정상값의 칸 하나라도 틀리면 통째로 버림(어림한 수를 보이지 않음)");
  const dirty = A.weekNorm({ v: 1, week: EVIL, tryAt: EVIL, fail: EVIL, cur: EVIL, ok: Object.assign({}, OK, { skip: EVIL, name: EVIL, url: EVIL }), note: EVIL, url: EVIL });
  eq(dirty, { week: "", tryAt: 0, fail: "error", cur: "", ok: Object.assign({}, OK, { skip: 0 }) }, "모르는 칸 · 틀린 글은 버리고 정해진 칸만 남김");
  ok(!/evil|onerror|무시/.test(all(dirty) + all(A.weekNote(cat(Object.assign(W(), { fail: EVIL, note: EVIL, ok: Object.assign({}, OK, { url: EVIL }) })), NOW))), "밖에서 온 글 · 주소는 화면 글 어디에도 안 실림");
  /* 화면 연결 — 출처 표 안에 그리고, 글은 모두 esc 를 거친다 */
  const view = src("src/home-abil-view.js"), fn = view.slice(view.indexOf("function abilWeekHtml"), view.indexOf("function abilListView"));
  ok(/abilWeekHtml\(C, Date\.now\(\)\) \+ "<\/section>"/.test(view) && view.indexOf('class="abil-src"') < view.indexOf("abilWeekHtml(C, Date.now())"), "출처 표(abil-src) 안에 그림");
  ok(["W.tag", "W.head", "r.label", "r.text", "r.sub", "W.warn", "W.notes.concat(W.foot).join(\" \")"].every(x => fn.includes("esc(" + x + ")")) && !/data-act|<button|<a /.test(fn), "안내 글은 모두 esc 를 거치고 누르는 것은 없음(보기만)");
  ok(!/https?:\/\/|github|설치하기|업데이트하기/.test(src("src/home-abil.js").split("WEEK_FAIL = {")[1].split("function itemOf")[0]), "안내 계산에 주소 · 설치 권유가 없음");
});

console.log("\n" + (fail ? "✗ " + fail + "개 실패 · " : "") + "✓ " + pass + "개 통과");
process.exit(fail ? 1 : 0);
