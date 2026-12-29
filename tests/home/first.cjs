/* 홈 첫 화면 셈(src/home-first.js) — node tests/home/first.cjs */
const A = require("node:assert/strict"), H = require("../../src/home-first.js");
const S = (key, o) => Object.assign({ key, title: key + " 제목", state: "컨펌 대기", week: "2026-01-05" }, o);
const raw = [
  { id: "a", name: "가 채널", plan: { scripts: [S("옛", { week: "2025-12-29" }), S("새"), S("제작", { work: "w1" }), S("컨펌", { conf: "2026" }), S("초안", { state: "초안" }), S("다시", { state: "다시 컨펌 필요" }), { title: "열쇠 없음", state: "컨펌 대기" }] } },
  { id: "b", name: "나 채널", plan: { inactive: true, scripts: [S("쉼")] } },
  { id: "c", name: "다 채널", plan: { scripts: [S("하나")] } } ];
const B = raw.map(b => { const s = H.slim(b); return { id: b.id, name: b.name, inactive: s.inactive, scr: s.scripts }; });
const ids = l => l.map(x => x.id).join();
A.equal(ids(H.scripts(B, {})), "s:a|새,s:a|옛,s:c|하나", "준비된 대본만 · 새 주 먼저 · 비활성 채널 뺌");
A.equal(ids(H.scripts(B, { a: { confirm: { "새": { at: "x" } } } })), "s:a|컨펌,s:a|옛,s:c|하나", "설정을 읽었으면 그 컨펌이 정본");
A.equal(ids(H.scripts(B, { a: { gone: { "script:새": 1 }, scArch: { "옛": 1 }, confirm: { "컨펌": {} } }, b: { inactive: false }, c: { inactive: true } })), "s:b|쉼", "지움 · 보관 · 활성 바뀜");
const href = (b, k) => "https://x.test/content-plan/?b=" + b + "&sc=" + encodeURIComponent(k) + "#script";
A.deepEqual(H.planRef(href("a", "새 것")), { b: "a", sc: "새 것" }); A.equal(H.planRef("/cw/#b/a"), null);
const op = (id, o) => Object.assign({ id, title: id, ready: true }, o), scr = H.scripts(B, {});
/* 채널마다 하나 — 정한 대본(컨펌 · 아직 안 찍음)이 있으면 그 채널은 정할 것이 아니다 */
const none = { a: { confirm: {} } }, ch = (s) => H.chans(B, s || none);
A.equal(ids(ch()), "c:a,c:c", "채널마다 하나 · 비활성 뺌"); A.equal(ids(ch()[0].items), "s:a|새,s:a|컨펌,s:a|옛"); A.equal(ch()[0].pick, null, "적힌 추천이 없으면 추천 없음");
const pk = ch({ a: { confirm: {}, scriptRec: { key: "옛", why: "가상 까닭" } } })[0]; A.equal(ids(pk.items), "s:a|옛,s:a|새,s:a|컨펌", "추천이 맨 앞"); A.deepEqual(pk.pick, { key: "옛", why: "가상 까닭" });
A.equal(ch({ a: { confirm: {}, pick: { K1: 1 } } })[0].pick, null, "콘텐츠 기획의 키워드 고르기는 추천이 아님");
A.equal(ch({ a: { confirm: {}, scArch: { "옛": 1 }, scriptRec: { key: "옛", why: "x" } } })[0].pick, null, "보관한 대본은 추천이 아님");
const dn = H.chans(B, { a: { confirm: { "새": { at: "x" } } } }); A.equal(ids(dn[0].done), "s:a|새"); A.equal(ids(H.merge([], dn, B).list), "c:c", "정한 채널은 정할 것에서 빠짐"); A.equal(H.merge([], dn, B).chans.length, 2, "다음 편 후보는 남음");
let R = H.merge([op("t1", { script: true, href: href("c", "하나") }), op("t2")], ch(), B), L = R.list;
A.equal(ids(L), "c:c,o:t2,c:a", "업무 판과 같은 대본은 그 채널에 한 번만 · 멈춘 일 먼저"); A.equal(L[0].items[0].op, "t1");
A.equal(H.merge([op("t1", { script: true, href: href("a", "컨펌") })], dn, B).list.length, 1, "이제 안 기다리는 대본을 판이 아직 물어도 세지 않음");
A.equal(H.merge([op("t3", { ready: false })], [], []).list.length, 0, "준비 덜 된 결재는 안 셈");
A.equal(H.merge([op("t1", { script: true, href: href("c", "하나") })], [], null).list.length, 1, "관제를 못 읽어도 판의 결정은 보임");
A.deepEqual(H.cand({ summary: "- **한 줄:** 가를 해 본다\n- **왜 이 주제:** 가상 까닭", todo: "- [x] 끝난 것\n- [ ] 장소 정하기\n- [ ] 영어 제목 정하기" }), { one: "가를 해 본다", steps: [], prep: ["장소 정하기"], why: "가상 까닭", get: "" });
A.deepEqual(H.cand(null), { one: "", steps: [], prep: [], why: "", get: "" }, "없으면 비움");
A.equal(H.groups(L).reduce((n, g) => n + g.items.length, 0), L.length, "묶음 합 = 전체");
A.equal(H.at(L, null), 0); A.equal(H.at(L, { id: "o:t2", i: 0 }), 1); A.equal(H.at(L, { id: "없음", i: 9 }), 2); A.equal(H.at([], null), -1);
A.deepEqual(H.brief("- **한 줄:** 가를 해 본다\n- **흐름 (약 7분)**\n  1. 0:00 **시작** — 나\n- **얻는 것:** 다"), { one: "가를 해 본다", steps: ["0:00 시작 — 나"] });
A.deepEqual(H.brief("- 1. 훅: 시작 · 약 20초\n- 2. 가운데 · 약 45초"), { one: "", steps: ["시작", "가운데"] });
A.deepEqual(H.brief("한 문장 소개"), { one: "한 문장 소개", steps: [] });
/* 후보 밖으로 정함(scriptOut) — 그때 본 묶음만 닫고, 새 후보 · 되돌리기 · 꼴이 틀리면 다시 뜬다 (2026-12-29) */
const all3 = ["새", "컨펌", "옛"], OUT = (o) => H.chans(B, { a: { confirm: {}, scriptOut: o } });
let oc = OUT({ at: "t1", note: "가상 기존 콘텐츠", keys: all3 }); A.deepEqual(oc[0].out, { at: "t1", note: "가상 기존 콘텐츠", keys: all3 }); A.equal(ids(oc[0].items), "s:a|새,s:a|컨펌,s:a|옛", "후보는 지우지 않음");
A.equal(ids(H.merge([], oc, B).list), "c:c", "후보 밖으로 정한 채널은 정할 것에서 빠짐"); A.equal(H.merge([], oc, B).chans.length, 2, "다음 편 후보로 남음");
A.equal(OUT({ at: "t1", keys: ["새", "컨펌"] })[0].out, null, "묶음에 없는 새 후보가 오면 다시 물음");
A.equal(OUT({ at: "t1", keys: all3.concat("지난") })[0].out.at, "t1", "그때 후보가 줄기만 했으면 그대로");
A.equal(OUT(null)[0].out, null, "되돌리면(칸 없음) 다시 뜸"); A.equal(OUT({ at: "t1", keys: "새" })[0].out, null, "꼴이 틀리면 정한 것으로 치지 않음");
A.equal(H.chans(B, { a: { confirm: { "새": { at: "x" } }, scriptOut: { at: "t1", keys: all3 } } })[0].out, null, "후보 하나를 확정했으면 그쪽이 먼저");
A.equal(H.merge([op("t1", { script: true, href: href("a", "옛") })], oc, B).list.map(x => x.id).join(), "c:c", "업무 판이 같은 후보를 물어도 다시 세지 않음");
A.deepEqual(H.setOf({ inactive: true, confirm: { a: 1 }, scriptOut: { at: "t" }, pick: { K: 1 }, updatedAt: "2026-01-02T00:00:00Z" }), { inactive: true, confirm: { a: 1 }, gone: {}, scArch: {}, scriptRec: null, scriptOut: { at: "t" }, updatedAt: "2026-01-02T00:00:00Z" }, "설정은 쓰는 칸만");
/* 채널 설정을 아직 못 읽음(st 가 ok 아님) — 정했는지 모르니 정할 것에 올리지 않는다. 읽었으면(설정 있음 · 문서 없음 ok) 그대로 */
const U = (st, sets) => H.chans(B, sets || {}, st);
A.equal(U({ a: "load", c: "ok" })[0].unk, true, "읽는 중이면 모름"); A.equal(U({ a: "err", c: "ok" })[0].unk, true, "못 읽었으면 모름"); A.equal(U({ c: "ok" })[0].unk, true, "아직 안 읽었으면 모름");
A.equal(ids(H.merge([], U({ a: "load", c: "ok" }), B).list), "c:c", "모르는 채널은 정할 것에서 뺌(미결정으로 단정하지 않음)"); A.equal(H.merge([], U({ a: "load", c: "ok" }), B).chans.length, 2, "채널 목록에는 남김");
A.equal(ids(H.merge([op("t1", { script: true, href: href("a", "옛") })], U({ a: "err", c: "ok" }), B).list), "c:c", "업무 판이 물어도 모르는 채널 카드는 안 띄움");
A.equal(U({ a: "err", c: "ok" }, { a: { confirm: {} } })[0].unk, false, "예전에 읽은 설정이 있으면 그것으로"); A.equal(U({ a: "ok", c: "ok" })[0].unk, false, "문서 없음(ok)은 앎");
A.equal(H.chans(B, {})[0].unk, false, "st 를 안 주면(예전 부르기) 그대로");
/* 늦게 온 읽기 — 가진 판보다 옛것이면 버림 */
A.equal(H.staler({ updatedAt: "2026-01-01T00:00:00Z" }, { updatedAt: "2026-01-02T00:00:00Z" }), true); A.equal(H.staler({ updatedAt: "2026-01-03T00:00:00Z" }, { updatedAt: "2026-01-02T00:00:00Z" }), false);
A.equal(H.staler({}, { updatedAt: "2026-01-02T00:00:00Z" }), false, "시각이 없으면 견주지 않음"); A.equal(H.staler({ updatedAt: "2026-01-01T00:00:00Z" }, undefined), false);
console.log("✓ 홈 첫 화면 셈");
