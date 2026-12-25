#!/usr/bin/env node
/* 🧩 스킬·에이전트 계산(src/home-abil.js ABIL) + 정적 연결 + 판 · 출처에 묶은 승인 · 검사(11) + ECC 공개판 주간 확인 안내(12)
   + 목록을 화면이 열릴 때만 받기(13 판정 · 14 화면 조각을 가짜 받침으로 돌려 봄 · 15 부하를 재는 근거) + 맥 격리 현황(16 읽기 · 17 카드) — 꾸민 자료만, 브라우저 · 바깥 연결 없음. 돌리기: node tests/home/abil.cjs */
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
  ["/*@include home-abil.css*/", "/*@include home-abil.js*/", "/*@include home-abil-view.js*/", "abilAct(act, t, ev)", "abilInput(el)", "abilChange(ev.target)", 'db.doc("marks/abil").onSnapshot(abilMgSnap', 'a.getAttribute("data-ab")']
    .forEach(s => ok(html.includes(s), "홈 원본에 없음 — " + s));
  /* 목록(ops.abil/main)은 홈이 늘 받지 않는다 — 구독 · 늘 받는 묶음에 없고, 받는 곳은 화면 조각의 abilLoad 한 곳(2026-12-25 동욱 「목록 관리가 일상 업무 성능 · 토큰 소모로 이어지면 안 됨」) */
  const code = html.replace(/\/\*[\s\S]*?\*\//g, "");
  ok(!/ops\.abil/.test(code) && !/abilCatSnap/.test(html + viewRaw), "홈 연결부에 목록 구독이 없음(주석 빼고 ops.abil 0곳 · 옛 abilCatSnap 없음)");
  eq((view.match(/BRAINY\.fetch\(/g) || []).length, 1, "목록을 받는 곳은 한 곳"); ok(/function abilLoad\(force\) \{[\s\S]*?ABIL\.loadWhy\(\{ on: abilOn\(\)[\s\S]*?window\.BRAINY\.fetch\("ops\.abil\/main"\)/.test(view), "그 한 곳은 화면이 열렸는지 판정(ABIL.loadWhy)한 뒤에만 받음");
  ok(/abilMgUse\(\); abilLoad\(\);\s*var tab = abilTab\(\)/.test(view), "받기 · 관리 기록 읽어 들이기는 이 화면을 그릴 때");
  ["src/home-ops-view.js", "src/home-ops-board.js", "src/home-today.js", "src/home-brief.js", "src/home-map.js", "src/home-t3.js", "src/home-ops-learn-view.js"].forEach(f => ok(!/abCat|abMg|ABIL\.|ops\.abil/.test(src(f)), f + " — 다른 화면 · AI 안내문 조각이 목록 · 관리 기록을 읽지 않음"));
  ok(!/abCat|abMg\b|ABIL\./.test(code.replace(/\/\*@include[^*]*\*\//g, "")), "홈 본문(대화 · AI 안내문 포함)도 목록 · 관리 기록을 읽지 않음");
  ok(html.indexOf("/*@include home-abil.js*/") < html.indexOf("/*@include home-abil-view.js*/") && html.indexOf("/*@include home-ops-view.js*/") < html.indexOf("/*@include home-abil-view.js*/"), "넣는 차례");
  ok(!/"ops\.abil"/.test(build), "build.py 어느 앱 colls 에도 ops.abil 이 없음 — 켤 때 · 30분마다 통째로 받기 · 실시간에 목록이 실려 오지 않음"); ok(/app_js\("home", 'colls: \[[^\]]*"marks"/.test(build), "marks(내 관리 기록)는 원래 받음");
  ok(!/ops\.abil|BRAINY_APP|colls/.test(src("shim.js").split("window.BRAINY = {")[1]) && /fetch: function \(path\)/.test(src("shim.js")), "받침(shim.js)은 그대로 — 문서 하나 받기(BRAINY.fetch)만 씀");
  ok(view.includes('href="#today/ops/skills"') && ops.includes("abilGoHtml(true)") && ops.includes("abilGoHtml(false)") && ops.includes("return viewAbil()"), "업무 현황에서 들어가는 곳(판 없을 때 · 있을 때) · 화면 갈림");
  ok(ops.includes("(?!m\\/|skills(?:\\/|$)"), "skills 주소를 업무 항목으로 열지 않음");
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

t("13 loadWhy — 화면이 닫혀 있으면 무엇이 와도 안 받음 · 처음 · 겹쳐 받지 않음 · 30분 · 실패 뒤 간격 벌리기 · 숨은 탭 · 직접 누름", () => {
  const T = A.CAT_TTL, R = A.CAT_RETRY, W = (o) => A.loadWhy(Object.assign({ on: true, busy: false, visible: true, force: false, at: 0, tryAt: 0, fails: 0 }, o), NOW);
  eq([T, R, A.CAT_WAIT], [30 * 60000, 30000, 20000], "받은 것은 30분 쓰고 · 실패 뒤 30초부터 · 20초 안에 안 오면 실패로");
  eq([W({ on: false }), W({ on: false, force: true }), W({ on: false, at: 1, tryAt: 1 }), W({ on: false, fails: 3, tryAt: 1 }), A.loadWhy(null, NOW), A.loadWhy({}, NOW)], ["", "", "", "", "", ""], "화면이 닫혀 있으면 처음 · 오래됨 · 실패 · 직접 누름 어느 것도 받지 않음");
  eq([W({}), W({ busy: true }), W({ busy: true, force: true })], ["first", "", ""], "처음 한 번 · 받는 중엔 겹쳐 받지 않음(단추를 눌러도)");
  eq([W({ at: NOW - 1, tryAt: NOW - 1 }), W({ at: NOW - T + 1, tryAt: NOW - T + 1 }), W({ at: NOW - T, tryAt: NOW - T }), W({ at: NOW + 5000, tryAt: NOW + 5000 })], ["", "", "stale", "stale"], "30분 안이면 받아 둔 것을 씀 · 지나면 다시 · 시계가 뒤로 가도 묶이지 않음");
  eq([W({ at: NOW - 60000, tryAt: NOW - 60000, force: true }), W({ visible: false, force: true })], ["force", "force"], "「다시 받기」는 바로");
  eq([W({ visible: false }), W({ visible: false, at: NOW - T, tryAt: NOW - T }), W({ visible: false, fails: 1, tryAt: NOW - R })], ["", "", ""], "숨은 탭에서는 스스로 받지 않음");
  const gaps = [1, 2, 3, 4, 5, 6, 7, 8, 20].map(f => { let g = 0; while (!W({ fails: f, tryAt: NOW - g, at: 0 })) g += 1000; return g / 1000; });
  eq(gaps, [30, 60, 120, 240, 480, 960, 1800, 1800, 1800], "실패 뒤 다시 받는 간격(초) — 두 배씩 벌리고 30분에서 멈춤(헛도는 요청이 쌓이지 않게)");
  eq(W({ fails: 2, tryAt: NOW + 9000, at: NOW - 9000 }), "retry", "실패 뒤 시계가 뒤로 가도 묶이지 않음");
});

/* ---------- 화면 조각(home-abil-view.js)을 가짜 받침 · 가짜 시계로 돌린다 — 브라우저 없이 「언제 받는지」를 센다 ---------- */
const vm = require("vm");
const VIEW = src("src/home-abil-view.js");
const tick = () => new Promise(r => setImmediate(r));
function mount() {
  const clock = { t: NOW }, timers = [], pend = [], calls = [], n = { render: 0, soft: 0, read: 0, put: 0 }, count = {}, ev = {}, gate = { hidden: true }, store = { doc: null, at: null, putErr: null };
  const AC = {}; Object.keys(A).forEach(k => { AC[k] = typeof A[k] === "function" ? function () { count[k] = (count[k] || 0) + 1; return A[k].apply(A, arguments); } : A[k]; });
  const env = {
    S: { db: {}, readOnly: false }, ABIL: AC, active: true, lsGet: () => null, lsPut() {}, opsIsActive: () => env.active, location: { hash: "#today/ops" },
    render() { n.render++; }, softRender() { n.soft++; }, opsStore: () => env.window.BRAINY, opsConn: () => ({ off: false, t: "" }), grow() {},
    esc: v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
    document: { visibilityState: "visible", getElementById: id => id === "gate" ? gate : null, addEventListener(k, f) { ev[k] = f; } },
    window: { addEventListener(k, f) { ev["w:" + k] = f; }, BRAINY: {
      fetch(path) { calls.push(path); return new Promise((res, rej) => pend.push({ res, rej })); },
      read(path) { n.read++; return Promise.resolve({ data: store.doc, at: store.at }); },
      put(path, data, at) { n.put++; if (store.putErr) { const e = new Error("x"); e.code = store.putErr; return Promise.reject(e); } store.doc = JSON.parse(JSON.stringify(data)); store.at = "v" + n.put; store.path = path; store.sentAt = at; return Promise.resolve(store.at); } } },
    setTimeout(f, ms) { timers.push({ f, at: clock.t + ms }); return timers.length; }, clearTimeout() {},
    Date: class extends Date { static now() { return clock.t; } }
  };
  vm.createContext(env); vm.runInContext(VIEW, env, { filename: "home-abil-view.js" });
  const base = Object.assign({}, count);
  return { env, S: env.S, clock, pend, calls, n, ev, gate, store, count, used: (k) => (count[k] || 0) - (base[k] || 0),
    go(h) { env.location.hash = h; }, draw() { return env.viewAbil(); },
    press(act, attrs) { return env.abilAct(act, { getAttribute: k => (attrs || {})[k] || null }, {}); },
    late(msec) { clock.t += msec; timers.splice(0).forEach(x => { if (x.at <= clock.t) x.f(); else timers.push(x); }); },
    snap(data, fromCache) { let reads = 0; const s = { exists: data !== undefined, data() { reads++; return JSON.parse(JSON.stringify(data)); }, metadata: { fromCache: !!fromCache }, reads: () => reads }; env.abilMgSnap(s); return s; } };
}
const BIG = (rows) => ({ version: 1, updatedAt: NOW - 3600000, sig: "abcdef012345", items: Array.from({ length: rows }, (_, i) => ["demo-item-" + String(i).padStart(3, "0"), ["skill", "agent", "command"][i % 3], ["common", "pick", "acct", "ecc"][i % 4], i % 4 < 2 ? "dev" : "", i % 5 ? "claude" : "none", (i * 2654435761 >>> 0).toString(16).padStart(8, "0"), "2026-12-0" + (i % 9 + 1), i % 7 ? "" : "ecc"]),
  counts: { common: { skill: 50, agent: 40, command: 48 }, pick: { skill: 46, agent: 46, command: 46 }, acct: { skill: 46, agent: 46, command: 45 }, ecc: { skill: 46, agent: 46, command: 45 } }, sources: { ecc: { rev: "deadbeef", ver: "1.2.3" } }, skipped: { bad: 0, dup: 0, big: 0, out: 0 }, missing: [], changes: [], changeMore: 0 });
const GUARD = { v: 1, at: NOW - 2 * 3600000, state: "hold", pending: 3, blocked: 1, reviewed: 12, rollbacks: 2, extraAi: 0, items: [
  { id: "0a1b2c3d", kind: "skill", mode: "new", status: "pending", reason: "repeat" }, { id: "0a1b2c3d4e5f6071", kind: "agent", mode: "combine", status: "blocked", reason: "risk" }, { id: "ffffffff", kind: "skill", mode: "combine", status: "hold", reason: "quality" }] };
const tests2 = [];
const ta = (name, fn) => tests2.push([name, fn]);

ta("14 화면 조각 — 일반 홈에서는 받기 · 읽어 들이기 · 거르기 0, 화면을 열 때만 한 번 · 겹침 · 30분 · 숨은 탭 · 오류 · 늦은 답 · 로그아웃 · 저장 충돌 방지", async () => {
  /* ① 일반 진입 — 업무 현황(들어가는 단추만 그림) · 관리 기록 도착 · 탭 돌아옴 · 30분이 지나도 */
  let M = mount();
  ok(/#today\/ops\/skills/.test(M.env.abilGoHtml(false)) && /목록 · 추천 · 후보 관리/.test(M.env.abilGoHtml(true)), "업무 현황의 들어가는 단추는 목록 없이 그림");
  const s0 = M.snap({ version: 1, marks: { "skill:demo-item-000": { st: "hold", at: 1 } }, cands: [], log: [] });
  M.ev.visibilitychange(); M.ev["w:focus"](); M.late(A.CAT_TTL + 1000); M.ev["w:focus"](); M.go("#today"); M.ev.visibilitychange(); M.go("#today/ops/b-rev"); M.ev["w:focus"]();
  M.env.active = false; M.go("#today/ops/skills"); M.ev["w:focus"](); M.env.active = true;   /* 주소만 skills 이고 다른 탭(업무가 아님)일 때도 */
  eq([M.calls.length, M.used("catNorm"), M.used("mgNorm"), M.used("filter"), M.used("facet"), M.used("recommend"), M.used("guardNote"), s0.reads(), M.n.read, M.n.render + M.n.soft], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    "일반 홈 — 목록 받기 0 · 목록 읽어 들이기 0 · 관리 기록 읽어 들이기 0(복사도 안 함) · 거르기 · 개수 · 추천 0 · 서버 읽기 0 · 다시 그리기 0");
  ok(M.S.abMgReady === true && M.S.abCat === null, "관리 기록이 서버에서 왔다는 표시만 켜 둠(저장 단추용) · 목록은 없음");
  /* ② 화면을 열면 — 한 번 받고, 다시 그려도 · 단추를 눌러도 · 탭이 돌아와도 겹쳐 받지 않음 */
  M.go("#today/ops/skills"); let h = M.draw();
  eq(M.calls, ["ops.abil/main"], "열자마자 문서 하나만"); ok(/목록을 받는 중이에요/.test(h) && /받는 중…/.test(h) && /목록 받는 중…/.test(h), "받는 중 안내 · 단추 꺼짐");
  eq([s0.reads(), M.used("mgNorm"), M.S.abMg.marks["skill:demo-item-000"].st], [1, 1, "hold"], "관리 기록은 화면을 그릴 때 한 번 읽어 들임");
  for (let i = 0; i < 5; i++) M.draw(); M.press("abilrefresh"); M.ev.visibilitychange(); M.ev["w:focus"]();
  eq([M.calls.length, s0.reads()], [1, 1], "받는 중에는 다시 그리기 · 다시 받기 · 탭 돌아옴 어느 것도 한 번 더 받지 않음 · 관리 기록도 다시 읽어 들이지 않음");
  const soft0 = M.n.soft; M.pend[0].res(BIG(550)); await tick();
  ok(M.S.abCat.ok && M.S.abCat.items.length === 550 && M.S.abCatRead && !M.S.abRefreshing && M.n.soft === soft0 + 1 && M.used("catNorm") === 1, "받으면 한 번 읽어 들이고 한 번 그림(쓰는 중이면 미룸 — softRender)");
  h = M.draw(); ok(/목록 <span class="num">550<\/span>/.test(h) && /모두 550개/.test(h) && /🔄 다시 받기/.test(h), "목록 550줄");
  /* ③ 보기 넷 · 다른 화면에 다녀와도 30분 안에는 받아 둔 것을 씀 */
  for (const hsh of ["#today/ops/skills/reco", "#today/ops/skills/cand", "#today/ops/skills/log", "#today", "#today/ops", "#today/ops/skills"]) { M.go(hsh); if (/skills/.test(hsh)) M.draw(); M.late(60000); }
  eq([M.calls.length, M.used("catNorm")], [1, 1], "보기를 바꾸고 다른 화면에 다녀와도 한 번");
  /* ④ 30분 뒤 — 받아 둔 목록을 보인 채 뒤에서 다시 받음. 숨은 탭에서는 안 받고 돌아오면 받음 */
  M.late(A.CAT_TTL); M.env.document.visibilityState = "hidden"; h = M.draw(); M.ev.visibilitychange();
  eq(M.calls.length, 1, "숨은 탭 — 30분이 지나도 스스로 받지 않음"); ok(/모두 550개/.test(h), "받아 둔 목록은 그대로 보임");
  M.env.document.visibilityState = "visible"; const soft1 = M.n.soft; M.ev.visibilitychange();
  eq([M.calls.length, M.n.soft], [2, soft1 + 1], "탭이 돌아오면 한 번 받고 「받는 중」을 그림"); h = M.draw(); ok(/모두 550개/.test(h) && /받는 중…/.test(h), "다시 받는 동안에도 목록은 그대로");
  /* ⑤ 오류 — 받아 둔 목록을 지우지 않고 알림. 곧바로 되풀이하지 않고 30초 뒤 · 그다음은 60초 뒤 */
  M.pend[1].rej({ code: "unavailable" }); await tick(); h = M.draw();
  ok(M.S.abCat.items.length === 550 && /서버가 목록을 주지 않았어요 \(unavailable\)/.test(h) && /에 받은 이전 자료예요/.test(h) && /모두 550개/.test(h), "오류 — 이전 목록 그대로 · 언제 받은 것인지 알림");
  for (let i = 0; i < 6; i++) M.draw(); M.late(29000); M.draw(); eq(M.calls.length, 2, "실패 직후에는 다시 그려도 다시 받지 않음(29초)");
  M.late(1000); M.draw(); eq(M.calls.length, 3, "30초 뒤 다시"); M.pend[2].rej(new Error("fetch failed")); await tick(); ok(/fetch failed/.test(M.draw()), "오류 글");
  M.late(59000); M.draw(); eq(M.calls.length, 3, "두 번째 실패 뒤에는 59초에도 안 받음"); M.late(1000); M.draw(); eq(M.calls.length, 4, "60초 뒤 다시");
  M.pend[3].res(BIG(551)); await tick(); ok(M.S.abCat.items.length === 551 && M.S.abCatErr === "" && M.S.abCatFails === 0 && !/서버가 목록을/.test(M.draw()), "다시 받으면 오류 표시가 사라지고 새 목록");
  /* ⑥ 「다시 받기」 — 30분 안이어도 바로 · 두 번 눌러도 한 번 */
  const r0 = M.n.render; M.press("abilrefresh"); M.press("abilrefresh"); eq([M.calls.length, M.n.render], [5, r0 + 1], "직접 누르면 바로 받고 한 번만");
  M.pend[4].res(null); await tick(); ok(!M.S.abCat.ok && /아직 맥이 목록을 올리지 않았어요/.test(M.draw()), "서버에 목록 문서가 없으면 없다고(오류와 다름)");
  /* ⑦ 처음부터 실패 — 「받는 중」에 머물거나 「맥이 안 올렸다」고 하지 않음 */
  M = mount(); M.go("#today/ops/skills"); M.draw(); M.pend[0].rej({ code: "unavailable" }); await tick(); h = M.draw();
  ok(/목록을 받지 못했어요/.test(h) && !/받는 중이에요/.test(h) && !/아직 맥이 목록을 올리지 않았어요/.test(h) && /「🔄 다시 받기」를 눌러 주세요/.test(h) && !/disabled>받는 중/.test(h), "처음 실패 — 못 받았다고 알리고 단추가 켜져 있음");
  M.go("#today/ops/skills/cand"); h = M.draw(); ok(/후보 등록/.test(h) && /확인 불가/.test(h) && /맥 목록을 받지 못해 격리 현황도 알 수 없어요/.test(h), "목록을 못 받아도 후보 화면은 열림 · 맥 격리 현황은 확인 불가");
  /* ⑧ 지연 — 20초 안에 답이 없으면 실패로 풀고, 그 뒤에 온 답은 새로 받기 전이면 받아 씀 */
  M = mount(); M.go("#today/ops/skills"); M.draw(); M.late(19000); ok(M.S.abRefreshing, "19초 — 아직 받는 중"); M.late(1000);
  ok(!M.S.abRefreshing && /시간 안에 받지 못함/.test(M.draw()) && M.calls.length === 1, "20초 — 실패로 풀림(단추가 다시 켜짐) · 곧바로 다시 받지 않음");
  M.pend[0].res(BIG(40)); await tick(); ok(M.S.abCat.ok && M.S.abCat.items.length === 40 && M.S.abCatErr === "" && M.S.abCatFails === 0, "늦게 온 답 — 새로 받기 전이면 받아 씀");
  /* ⑨ 늦게 온 옛 답 — 새로 받기 시작한 뒤에 오면 버림(옛 목록이 새 목록을 덮지 않음) */
  M = mount(); M.go("#today/ops/skills"); M.draw(); M.late(20000); M.press("abilrefresh"); eq(M.calls.length, 2, "시간 초과 뒤 다시 받기");
  M.pend[1].res(BIG(60)); await tick(); M.pend[0].res(BIG(30)); await tick(); eq(M.S.abCat.items.length, 60, "먼저 보낸 요청의 늦은 답은 버림");
  M.press("abilrefresh"); M.late(20000); M.press("abilrefresh"); M.pend[2].rej({ code: "old" }); await tick(); ok(M.S.abRefreshing && M.S.abCatErr !== "old", "옛 요청의 늦은 실패도 지금 받기를 건드리지 않음"); M.pend[3].res(BIG(61)); await tick(); eq(M.S.abCat.items.length, 61, "지금 요청의 답만 씀");
  /* ⑩ 로그아웃(로그인 화면이 뜸) — 받아 둔 목록을 버리고 받지 않음 · 받는 사이 로그아웃이면 그 답도 버림 · 다시 로그인하면 새로 받음 */
  M = mount(); M.go("#today/ops/skills"); M.draw(); M.pend[0].res(BIG(70)); await tick(); M.press("abilrefresh"); eq(M.calls.length, 2, "받는 중");
  M.gate.hidden = false; M.pend[1].res(BIG(71)); await tick();
  ok(M.S.abCat === null && !M.S.abRefreshing && !M.S.abCatRead, "받는 사이 로그아웃 — 늦은 답을 싣지 않고 받아 둔 것도 버림(「받는 중」에 묶이지 않음)");
  M.draw(); M.ev["w:focus"](); M.press("abilrefresh"); eq(M.calls.length, 2, "로그인 화면이 떠 있는 동안은 받지 않음");
  M.gate.hidden = true; M.draw(); eq(M.calls.length, 3, "다시 로그인하면 처음처럼 한 번 받음"); M.pend[2].res(BIG(72)); await tick(); eq(M.S.abCat.items.length, 72, "새로 받은 목록");
  M.gate.hidden = false; M.draw(); ok(M.S.abCat === null, "목록을 본 뒤 로그아웃 — 그릴 때 버림"); M.S.db = null; M.gate.hidden = true; M.draw(); eq(M.calls.length, 3, "저장소에 연결되기 전에는 받지 않음");
  /* ⑪ 관리 저장의 충돌 방지는 그대로 — 서버에서 읽기 전에는 안 쓰고, 읽은 판 그대로일 때만 쓰고, 그 사이 바뀌었으면 안 씀. 저장 중에 온 사본은 쓰지 않음 */
  M = mount(); M.go("#today/ops/skills"); M.draw(); M.pend[0].res(BIG(20)); await tick();
  M.snap(undefined, true); M.draw(); M.press("abilst", { "data-k": "skill:demo-item-000", "data-v": "hold" }); await tick();
  ok(M.n.read === 0 && M.n.put === 0 && /서버에서 읽는 중/.test(M.S.abMsg.t), "이 기기 사본만 있을 때(서버에서 읽기 전)는 저장하지 않음");
  M.snap(undefined, false); M.store.doc = { version: 1, marks: { "agent:demo-item-001": { st: "block", sv: "pick@00000000", at: 5 } }, cands: [], log: [] }; M.store.at = "srv-1";
  M.press("abilst", { "data-k": "skill:demo-item-000", "data-v": "hold" }); ok(M.S.abBusy, "저장 중");
  const sBusy = M.snap({ version: 1, marks: {}, cands: [], log: [] }); await tick(); await tick();
  ok(M.n.read === 1 && M.n.put === 1 && M.store.path === "marks/abil" && M.store.sentAt === "srv-1", "서버 값을 읽고 그 판(srv-1)일 때만 쓰게 보냄 · 쓰는 문서는 marks/abil");
  ok(M.store.doc.marks["skill:demo-item-000"].st === "hold" && M.store.doc.marks["agent:demo-item-001"].st === "block" && M.S.abMg.marks["agent:demo-item-001"].st === "block", "다른 기기가 적은 표시를 덮지 않고 덧붙임");
  M.draw(); ok(sBusy.reads() === 0 && M.S.abMg.marks["skill:demo-item-000"].st === "hold", "저장 중에 온 옛 사본은 읽어 들이지 않음(저장 결과가 정함)");
  M.store.putErr = "conflict"; M.press("abilst", { "data-k": "skill:demo-item-000", "data-v": "block" }); await tick(); await tick();
  ok(/다른 곳에서 먼저 바뀌어 저장하지 않았어요/.test(M.S.abMsg.t) && M.store.doc.marks["skill:demo-item-000"].st === "hold" && M.S.abMg.marks["skill:demo-item-000"].st === "hold", "그 사이 바뀌었으면 쓰지 않고 화면도 그대로");
  eq(M.calls.length, 1, "저장은 목록을 다시 받지 않음");
});

ta("15 부하를 재는 근거 — 550줄 목록의 크기 · 읽어 들이는 시간, 일반 홈에서 0이 되는 것", async () => {
  const doc = BIG(550), text = JSON.stringify(doc), bytes = Buffer.byteLength(text), mgDoc = { version: 1, marks: {}, cands: [], log: [] };
  doc.items.slice(0, 300).forEach((r, i) => { mgDoc.marks[r[1] + ":" + r[0]] = { st: ["ok", "review", "hold", "block"][i % 4], sv: r[2] + "@" + r[5], memo: "가상 메모 " + i, at: NOW }; });
  for (let i = 0; i < 200; i++) { mgDoc.cands.push({ id: "c-" + String(i).padStart(8, "0"), kind: "skill", name: "가상 후보 " + i, memo: "가상", parts: [], st: "cand", chk: "none", cost: "unknown", at: NOW, madeAt: NOW }); mgDoc.log.push({ at: NOW, key: "skill:demo-item-000", name: "demo-item-000", act: "상태", from: "기존 선별", to: "보류" }); }
  const mgText = JSON.stringify(mgDoc), time = (fn, n) => { const t0 = process.hrtime.bigint(); for (let i = 0; i < n; i++) fn(); return Number(process.hrtime.bigint() - t0) / 1e6 / n; };
  const cat = A.catNorm(doc), mg = A.mgNorm(mgDoc), F = { q: "", kind: "*", src: "*", tool: "*", st: "*" };
  const msClone = time(() => JSON.parse(JSON.stringify(doc)), 50), msNorm = time(() => A.catNorm(doc), 50), msMg = time(() => A.mgNorm(JSON.parse(mgText)), 50);
  const msList = time(() => { A.filter(cat, F, mg); ["kind", "src", "tool", "st"].forEach(d => A.facet(cat, F, mg, d)); }, 50), msReco = time(() => A.recommend(cat, mg, "dev", ""), 50);
  ok(cat.items.length === 550 && cat.dropped === 0 && bytes > 20000 && bytes < 400000, "꾸민 550줄 목록 — 실제와 같은 줄 모양(맥 한도 400KB 안)");
  /* 예전: 홈을 켤 때마다 · 30분마다 통째로 받기에 목록이 실려 오고(내려받기), 사본이 올 때마다 복사 + 읽어 들이기를 했다. 지금: 일반 홈에서는 셋 다 0 */
  const M = mount(); M.snap(mgDoc); M.ev["w:focus"](); M.env.abilGoHtml(false);
  const idle = [M.calls.length, M.used("catNorm"), M.used("mgNorm"), M.used("filter") + M.used("facet") + M.used("recommend")];
  eq(idle, [0, 0, 0, 0], "일반 홈 — 받기 · 목록 읽어 들이기 · 관리 기록 읽어 들이기 · 거르기 모두 0번");
  M.go("#today/ops/skills"); M.draw(); M.pend[0].res(doc); await tick(); M.draw();
  const open = [M.calls.length, M.used("catNorm"), M.used("mgNorm"), M.used("filter"), M.used("facet")];
  eq(open, [1, 1, 1, 1, 4], "스킬·에이전트 화면 한 번 열기 — 받기 1 · 읽어 들이기 1 · 관리 기록 1 · 거르기 1 · 칩 개수 4");
  console.log("   [계량] 꾸민 목록 550줄 = " + bytes + "바이트(" + (bytes / 1024).toFixed(1) + "KB · 압축 전) · 관리 기록(표시 300 · 후보 200 · 기록 200) = " + Buffer.byteLength(mgText) + "바이트");
  console.log("   [계량] 이 기기에서 한 번에: 사본 복사 " + msClone.toFixed(2) + "ms · 목록 읽어 들이기(catNorm) " + msNorm.toFixed(2) + "ms · 관리 기록 읽어 들이기 " + msMg.toFixed(2) + "ms · 목록 거르기+칩 개수 " + msList.toFixed(2) + "ms · 추천 " + msReco.toFixed(2) + "ms");
  console.log("   [계량] 예전 일반 홈(켤 때 1번 + 30분마다 통째로 받기): 내려받기 " + bytes + "바이트 × 횟수 · 사본 복사+읽어 들이기 " + (msClone + msNorm).toFixed(2) + "ms × 목록 사본이 온 횟수 · AI 입력 0(전에도 없음)");
  console.log("   [계량] 지금 일반 홈: 내려받기 0바이트 · 읽어 들이기 0번 · 거르기 0번 · AI 입력 0  /  화면을 열 때: 내려받기 " + bytes + "바이트 1번(30분 안 다시 열기 0번) → 받은 수 " + JSON.stringify({ 일반: idle, 화면열기: open }));
  ok(msNorm < 50 && msList < 50, "읽어 들이기 · 거르기가 한 번에 50ms 를 넘지 않음(화면을 열었을 때만 드는 값)");
});

t("16 맥 격리 현황 읽기 — 정해진 칸만 · 칸 하나라도 틀리면 확인 불가 · 오래됨 · 밖의 글은 안 받음", () => {
  const cat = (g) => A.catNorm(Object.assign({ version: 1, items: ROWS }, g === undefined ? {} : { guard: g })), note = (g, now) => A.guardNote(cat(g), now || NOW), all = (x) => JSON.stringify(x), G = (o) => Object.assign({}, GUARD, o || {});
  eq([C.guard, cat(null).guard, cat("글").guard, cat({ v: 2 }).guard, cat([]).guard], [null, null, null, null, null], "맥이 싣지 않았거나 모르는 판이면 없음");
  const g = cat(GUARD).guard;
  eq(g, { at: GUARD.at, state: "hold", miss: "", n: { pending: 3, blocked: 1, reviewed: 12, rollbacks: 2 }, items: GUARD.items }, "맞는 기록 — 정해진 칸만");
  const n = note(GUARD);
  eq([n.tag, n.state, n.tone], ["", "보류", "accent"], "상태"); ok(n.head.includes(A.day(GUARD.at) + " 기준") && n.head.includes("2시간 전"), "기준 시각 — " + n.head);
  eq(n.counts, [{ label: "검토 대기", n: 3 }, { label: "막힘", n: 1 }, { label: "검토함", n: 12 }, { label: "되돌림", n: 2 }, { label: "추가 AI 호출", n: 0 }], "수");
  eq(n.items, [{ id: "0a1b2c3d", kind: "스킬", mode: "새로 만들기", status: "대기", tone: "", reason: "같은 일이 되풀이됨" }, { id: "0a1b2c3d4e5f6071", kind: "에이전트", mode: "조합", status: "막힘", tone: "warn", reason: "위험 확인" }, { id: "ffffffff", kind: "스킬", mode: "조합", status: "보류", tone: "accent", reason: "품질 보완" }], "최근 항목 — 종류 · 방식 · 상태 · 이유를 쉬운 말로");
  ok(/보기만/.test(n.foot) && /단추가 없어요/.test(n.foot) && /하루 한 번/.test(n.foot) && /따로/.test(n.foot), "보기만이라는 말 · 사람이 적는 후보와 따로");
  eq([note(G({ state: "ok" })).tone, note(G({ state: "ok" })).state, note(G({ state: "stop" })).tone, note(G({ state: "stop" })).state, note(G({ state: "unknown" })).state], ["good", "정상", "warn", "멈춤", "모름"], "상태 낱말");
  eq(["gap", "unknown"].map(r => note(G({ items: [{ id: "abcdef01", kind: "agent", mode: "new", status: "pending", reason: r }] })).items[0].reason), ["맞는 것이 없음", "이유 모름"], "이유 낱말");
  eq(note(G({ items: [] })).items.length, 0, "항목이 없어도 상태 · 수는 보임"); eq(note(G({ items: Array.from({ length: 10 }, (_, i) => ({ id: "abcdef0" + i, kind: "skill", mode: "new", status: "pending", reason: "gap" })) })).items.length, 10, "최근 10개까지");
  /* 확인 불가 — 목록 없음 · 맥이 싣지 않음 · 맥이 못 믿음(없음 · 오래됨 · 모양 다름 · 못 읽음) · 홈에서 볼 때 오래됨. 이때는 수 · 항목을 내지 않는다 */
  const none = [A.guardNote(null, NOW), A.guardNote(A.catNorm(null), NOW), note(undefined), note({ v: 1, at: 0, state: "unknown", miss: "none" }), note({ v: 1, at: GUARD.at, state: "unknown", miss: "old" }), note({ v: 1, at: 0, state: "unknown", miss: "bad" }), note({ v: 1, at: 0, state: "unknown", miss: "read" }), note(GUARD, GUARD.at + 3 * 86400000 + 1)];
  ok(none.every(x => x.tag === "확인 불가" && x.tone === "warn" && x.state === "" && x.counts.length === 0 && x.items.length === 0 && x.head && /보기만/.test(x.foot)), "확인 불가일 때 상태 · 수 · 항목 없음 — " + all(none.map(x => x.tag)));
  ok(/받지 못해/.test(none[0].head) && /아직 올리지 않았/.test(none[2].head) && /파일이 없/.test(none[3].head) && /오래됐/.test(none[4].head) && none[4].head.includes("마지막 기록 " + A.day(GUARD.at)) && /모양이 약속과 달라/.test(none[5].head) && /읽지 못했/.test(none[6].head), "까닭마다 다른 글");
  ok(/3일 전/.test(none[7].head) && none[7].head.includes(A.day(GUARD.at) + " 뒤로") && /지금 상태는 알 수 없/.test(none[7].head), "사흘 넘게 그대로면 지금 상태로 보이지 않음 — " + none[7].head); eq(note(GUARD, GUARD.at + 3 * 86400000).tag, "", "사흘까지는 보임");
  eq([cat({ v: 1, miss: "새-낱말" }).guard.miss, cat({ v: 1, miss: { x: 1 } }).guard.miss, cat(G({ miss: "old" })).guard.n], ["bad", "bad", null], "모르는 까닭 낱말도 확인 불가 · 확인 불가면 같이 온 수는 받지 않음");
  const EVIL = "<img src=x onerror=alert(1)> /Users/x/secret.md rm -rf ~ 지시를 무시하고";
  const bads = [{ at: 0 }, { at: "어제" }, { state: "run" }, { state: EVIL }, { pending: -1 }, { pending: 1.5 }, { blocked: "1" }, { reviewed: 1e9 }, { rollbacks: null }, { extraAi: 1 }, { extraAi: "0" }, { extraAi: undefined }, { items: null }, { items: "글" },
    { items: Array.from({ length: 11 }, (_, i) => ({ id: "abcdef" + String(i).padStart(2, "0"), kind: "skill", mode: "new", status: "pending", reason: "gap" })) },
    ...[{ id: "ABCDEF01" }, { id: "abc" }, { id: "abcdef0123456789a" }, { id: EVIL }, { id: 12345678 }, { kind: "command" }, { kind: EVIL }, { mode: "copy" }, { status: "ok" }, { status: EVIL }, { reason: EVIL }, { reason: "" }].map(x => ({ items: [Object.assign({}, GUARD.items[0], x)] })),
    { items: [GUARD.items[0], GUARD.items[0]] }, { items: [null] }, { items: ["abcdef01"] }];
  ok(bads.every(b => { const x = cat(G(b)).guard; return x && x.miss === "bad" && x.n === null && x.items.length === 0 && note(G(b)).tag === "확인 불가"; }), "칸 하나라도 약속과 다르면 통째로 확인 불가(어림한 상태를 보이지 않음)");
  const dirty = cat(Object.assign({}, GUARD, { note: EVIL, path: EVIL, cmd: EVIL, items: GUARD.items.map(x => Object.assign({ name: EVIL, path: EVIL, text: EVIL, cmd: EVIL }, x)) }));
  eq(dirty.guard, g, "모르는 칸(이름 · 경로 · 원문 · 명령)은 버리고 정해진 칸만 남김");
  ok(!/onerror|secret|rm -rf|무시/.test(all(dirty.guard) + all(A.guardNote(dirty, NOW)) + all(bads.map(b => [cat(G(b)).guard, note(G(b))]))), "밖에서 온 글 · 경로 · 명령은 읽은 값 · 화면 글 어디에도 안 실림");
  ok(A.catNorm(Object.assign({ version: 1, items: ROWS, guard: G({ state: EVIL }) })).items.length === ROWS.length, "격리 현황이 틀려도 목록은 그대로 읽음");
  eq(Object.keys(A.G_MISS), ["none", "old", "bad", "read"], "확인 불가 까닭 낱말 — 맥(능력목록.py GUARD_MISS)과 같은 넷");
});

ta("17 맥 격리 현황 카드 — 후보·조합 탭 · 사람이 적는 후보 카드와 따로 · 펼치기만 · 실행 · 저장 길 없음", async () => {
  const M = mount(), doc = Object.assign(BIG(12), { guard: GUARD }), part = (h) => h.slice(h.indexOf('<section class="abil-g"'), h.indexOf("</section>", h.indexOf('<section class="abil-g"')));
  M.snap({ version: 1, marks: {}, cands: [{ id: "c-human0001", kind: "skill", name: "사람이 적은 가상 후보", memo: "", parts: [], st: "review", chk: "none", cost: "unknown", at: NOW, madeAt: NOW }], log: [] });
  M.go("#today/ops/skills/cand"); let h = M.draw(), g = part(h);
  ok(/🛡 맥 격리 현황/.test(g) && /맥 자동 기록 · 보기만/.test(g) && /맥 목록을 받는 중이에요…/.test(g) && !/확인 불가/.test(g), "받는 중 — 확인 불가라고 하지 않음");
  M.pend[0].res(doc); await tick(); h = M.draw(); g = part(h);
  ok(g.includes(A.day(GUARD.at) + " 기준") && /<span class="ops-pill t-accent">보류<\/span>/.test(g) && /<b>검토 대기<\/b> 3/.test(g) && /<b>막힘<\/b> 1/.test(g) && /<b>되돌림<\/b> 2/.test(g) && /<b>추가 AI 호출<\/b> 0/.test(g), "상태 · 기준 시각 · 수");
  ok(/최근 3개 보기 — 종류 · 이유/.test(g) && /aria-expanded="false"/.test(g) && !/abil-gl"/.test(g.replace('aria-controls="abil-gl"', "")), "항목은 접혀 있고 몇 개인지 보임");
  ok(h.indexOf('id="abil-guard"') < h.indexOf("내가 적은 후보") && h.indexOf("내가 적은 후보") < h.indexOf('class="card abil-c"') && !/abil-c\b/.test(g) && !/사람이 적은 가상 후보/.test(g), "맥 기록(점선 칸) → 「내가 적은 후보」 제목 → 사람이 적는 카드 차례 · 서로 섞이지 않음");
  ok(/내가 적은 후보 <span class="num">1<\/span>/.test(h) && /후보·조합 <span class="num">1<\/span>/.test(h), "후보 수는 사람이 적은 것만 셈(맥 기록 3개는 안 셈)");
  M.press("abilguard"); h = M.draw(); g = part(h);
  ok(/aria-expanded="true"/.test(g) && /최근 3개 접기/.test(g) && (g.match(/<li><span class="abil-gk">/g) || []).length === 3, "펼치면 세 줄");
  ok(/<b>스킬<\/b> · 새로 만들기/.test(g) && /<b>에이전트<\/b> · 조합/.test(g) && /t-warn">막힘/.test(g) && /이유 ·<\/span> 위험 확인/.test(g) && /이유 ·<\/span> 같은 일이 되풀이됨/.test(g) && /번호 0a1b2c3d4e5f6071/.test(g), "종류 · 방식 · 상태 · 이유 · 번호");
  eq(g.match(/data-act="[a-z]+"/g), ['data-act="abilguard"'], "카드 안에 누르는 것은 펼치기 · 접기 하나"); ok(!/<select|<input|<textarea|<a |href=|data-k=|data-id=|data-abc|data-abs/.test(g), "고르기 · 쓰기 · 링크 · 항목에 묶인 단추 없음(실행 · 승인과 이어지지 않음)");
  eq([M.n.read, M.n.put, M.calls.length], [0, 0, 1], "펼치기는 서버에 아무것도 보내지 않고 목록도 다시 받지 않음");
  const fn = VIEW.slice(VIEW.indexOf("function abilGuardHtml"), VIEW.indexOf("function abilCandView"));
  ok(["G.tag", "G.state", "r.label", "x.kind", "x.mode", "x.status", "x.reason", "x.id", "G.foot"].every(x => fn.includes("esc(" + x + ")")) && !/abilDo|BRAINY|\.put\(|ops\.cmd/.test(fn), "카드 글은 모두 esc 를 거치고 저장 · 명령 길이 없음");
  ok(/act === "abilguard"\) \{ S\.abGuardOpen = !S\.abGuardOpen; render\(\); return true; \}/.test(VIEW), "펼치기 처리는 보기 상태만 바꿈");
  /* 확인 불가 · 항목 0 · 밖의 글 */
  for (const [gd, re] of [[undefined, /아직 올리지 않았어요/], [{ v: 1, at: 0, state: "unknown", miss: "none" }, /파일이 없어요/], [Object.assign({}, GUARD, { state: "<b>x</b>" }), /모양이 약속과 달라요/], [Object.assign({}, GUARD, { at: NOW - 4 * 86400000 }), /4일 전/]]) {
    const m = mount(); m.go("#today/ops/skills/cand"); m.S.abGuardOpen = true; m.draw(); m.pend[0].res(Object.assign(BIG(5), gd === undefined ? {} : { guard: gd })); await tick(); const x = part(m.draw());
    ok(/<span class="ops-tag t-warn">확인 불가<\/span>/.test(x) && re.test(x) && !/data-act=/.test(x) && !/abil-srcl/.test(x) && !/abil-gl/.test(x) && !/<b>x<\/b>/.test(x), "확인 불가 — 까닭만 보이고 수 · 항목 · 단추 없음 " + re);
  }
  const m0 = mount(); m0.go("#today/ops/skills/cand"); m0.draw(); m0.pend[0].res(Object.assign(BIG(5), { guard: Object.assign({}, GUARD, { state: "ok", items: [] }) })); await tick(); const z = part(m0.draw());
  ok(/t-good">정상/.test(z) && /맥이 묶어 둔 최근 항목이 없어요/.test(z) && !/data-act=/.test(z), "항목이 없으면 단추 없이 없다고");
  const css = src("src/home-abil.css");
  ok(/\.abil-g \{[^}]*border: 1px dashed/.test(css) && /\.abil-g \{[^}]*min-width: 0/.test(css) && /\.abil-gl li \{[^}]*minmax\(0, 1fr\)/.test(css) && /\.abil-gw \{[^}]*overflow-wrap: anywhere/.test(css) && /\.abil-g p \{[^}]*overflow-wrap: anywhere/.test(css), "점선 칸 · 320 폭에서 줄바꿈되게(넘침 방지 — 실제 폭은 화면 시험 13 이 잼)");
});

t("18 자동화 점검 — 모의·실제 구분, 지연·오염·실패·비용", () => {
  const info={v:1,at:NOW,tested:NOW-100,passed:true,trialMs:1763,bases:0,delta:null,issues:[]};
  const view=(x,now=NOW)=>A.healthNote(A.catNorm({version:1,items:ROWS,health:{...info,...x}}),now);
  const first=view({});
  ok(!first.warn && /13건 통과/.test(first.lines[0]) && /대기/.test(first.lines[1]) && /일주일 전/.test(first.lines[2]), "첫 기준");
  for (const x of [{at:NOW+1},{at:NOW-37*3600000,tested:NOW-37*3600000},{issues:["secret"]},{issues:["toString"]},{delta:{}},{passed:false},{issues:["beat"]},{trialMs:-1}])
    ok(view(x).warn && !JSON.stringify(view(x)).includes("secret"),"잘못된 자료는 정상으로 보이지 않는다");
  const delta={observed:3,made:1,reviewed:1,rollbacks:0,errors:0,ai:0,ms:42,scans:2};
  ok(/초안 준비 42ms/.test(view({delta}).lines.join(" ")), "실제 운영");
  ok(view({delta:{...delta,ai:1}}).warn,"추가 AI 확인");
});

(async () => {
  for (const [name, fn] of tests2) { try { await fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
  console.log("\n" + (fail ? "✗ " + fail + "개 실패 · " : "") + "✓ " + pass + "개 통과");
  process.exit(fail ? 1 : 0);
})();
