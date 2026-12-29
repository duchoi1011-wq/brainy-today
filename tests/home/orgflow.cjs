#!/usr/bin/env node
/* 🗂 조직도 채널 · 사업별 계산 시험 (src/org-flow.js) — 브라우저 없이 · 꾸민 이름 · 꾸민 번호만. 돌리기: node tests/home/orgflow.cjs */
const assert = require("node:assert/strict");
const F = require("../../src/org-flow.js");
let n = 0, bad = 0;
function t(name, f) { n++; try { f(); console.log("✓ " + name); } catch (e) { bad++; console.log("✗ " + name + "\n  " + (e.stack || e.message)); } }

const BODY = [
  "# 가상 채널 허브", "", "## 채널 점검표", "", "> 채널 하나에 한 줄 [[가짜|별칭]]", "",
  "| 채널 | 지금 | 이어진 태스크 | 카드 |", "|---|---|---|---|",
  "| 가나다 채널 (가채) | 설명 [[링크|이름]] | [[T-가 첫 편 정하기]] 보류 · [[T-가 끝난 일]] 완료 | — |",
  "| 마바 생활 | — | [[T-다른 프로젝트 일]] 보류 | — |",
  "| 없는 채널 | — | [[T-엉뚱한 일]] | — |",
  "", "## 태스크", "", "- [[T-가 첫 편 정하기]] — 보류", "- 끝난 것·보류 (보관):",
  "  - 마바 생활 — [[T-마 옛 일]] 완료", "  - 가채 — [[T-가 짧은 이름 일]] 완료", "", "## 로그", "- [[T-로그에만]]"
].join("\n");
const BRANDS = [
  { id: "ga", name: "가나다 채널", alias: "", works: [
    { key: "2026-01-02 가 첫 편", title: "가 첫 편", new: true, paused: false, finished: false, gates: [{ n: 1, s: "done" }, { n: 2, s: "me" }, { n: 3, s: "todo" }, { n: 4, s: "todo" }] },
    { key: "2026-01-03 가 둘째 편", title: "가 둘째 편", new: true, paused: true, finished: false, gates: [{ n: 1, s: "done" }, { n: 2, s: "review" }, { n: 3, s: "todo" }, { n: 4, s: "todo" }] },
    { key: "2026-01-01 가 옛 편", title: "가 옛 편", new: false, finished: false, gates: [{ n: 1, s: "legacy" }, { n: 2, s: "legacy" }, { n: 3, s: "legacy" }, { n: 4, s: "legacy" }] },
    { key: "2025-12-01 가 끝 편", title: "가 끝 편", new: false, finished: true, gates: [] }] },
  { id: "ma", name: "마바 생활", alias: "마바", works: null }
];
const row = (wk, title, st, proj) => ({ wk, title, key: title, src: "task", proj: proj || "콘텐츠", group: proj || "콘텐츠", state: { main: st } });

t("점검표 읽기 — 표의 이어진 태스크 칸 · 태스크 칸의 채널 줄, 링크 속 | 는 칸이 아님 · 로그는 안 읽음", () => {
  const c = F.checklist(BODY);
  assert.equal(c.content, true);
  assert.deepEqual(c.rows.map(r => r.label), ["가나다 채널 (가채)", "마바 생활", "없는 채널", "마바 생활", "가채"]);
  assert.deepEqual(c.rows[0].titles, ["가 첫 편 정하기", "가 끝난 일"]);
  assert.equal(F.checklist("# 허브\n## 태스크\n- [[T-x]] — 할일").content, false);
});
t("채널 이름 → 소속 방 — 방 이름 · 관제 채널 이름 · 괄호 별칭, 둘 이상 맞으면 안 고름", () => {
  const SP = [{ key: "ga", label: "가채 방" }, { key: "ma", label: "마바 생활" }];
  assert.equal(F.spaceOfLabel("가나다 채널 (가채)", SP, BRANDS), "ga");
  assert.equal(F.spaceOfLabel("마바 생활", SP, BRANDS), "ma");
  assert.equal(F.spaceOfLabel("없는 채널", SP, BRANDS), "");
  assert.equal(F.spaceOfLabel("가나다 채널", SP, []), "", "관제 이름 없이 방 이름만으로는 다른 이름");
  assert.equal(F.spaceOfLabel("마바 생활", [{ key: "a", label: "마바 생활" }, { key: "b", label: "마바생활" }], []), "");
});
t("관문 — 새 틀 편만 단계, 옛 틀 · 빈 칸은 미확인, 넷 다 통과면 게시", () => {
  assert.deepEqual(F.gateNow(BRANDS[0].works[0]).n, 2);
  assert.equal(F.gateNow(BRANDS[0].works[0]).s, "me");
  assert.equal(F.gateNow(BRANDS[0].works[1]).paused, true);
  assert.equal(F.gateNow(BRANDS[0].works[2]).legacy, true);
  assert.equal(F.gateNow({ new: true, gates: [1, 2, 3, 4].map(n => ({ n, s: "done" })) }).n, 5);
  assert.equal(F.gateNow({ new: true, gates: [{ n: 1, s: "fix" }] }).sub, F.SUB.fix);
});
t("태스크 노트 링크 → 관제 편 — 주소 인코딩된 열쇠도, 두 편이면 안 고름", () => {
  const body = "참고 [영상](https://x.example/?b=ga#watch/s/" + encodeURIComponent("2026-01-02 가 첫 편") + ")";
  assert.equal(F.workOfBody(body, BRANDS).w.key, "2026-01-02 가 첫 편");
  assert.equal(F.workOfBody("2026-01-02 가 첫 편 · 2026-01-03 가 둘째 편", BRANDS), null);
  assert.equal(F.workOfBody("가 첫 편", BRANDS), null, "날짜 없는 제목만으로는 안 잇는다");
  assert.equal(F.workOfBody("%E0%A4%A bad", BRANDS), null);
});

const SPACES = [{ key: "ga", label: "가채 방", href: "https://fake/ga" }, { key: "ma", label: "마바 생활", href: "" }, { key: "zz", label: "빈 채널" }];
function build(extra) {
  const rows = [
    row("wk-00000001", "가 첫 편 정하기", "hold"),           // 점검표 → ga (Slack 지정 없음) · 노트 링크로 편 이음
    row("wk-00000002", "가 끝난 일", "done"),                // 점검표 → ga
    row("wk-00000003", "슬랙 지정 일", "doing"),             // Slack → ma
    row("wk-00000004", "공통 일", "todo"),                   // Slack 기본방 + 관련 ga · ma
    row("wk-00000005", "근거 없는 일", "todo"),              // 미분류
    row("wk-00000006", "가 첫 편 촬영 준비하기", "doing"),    // 근거: 관제 편 제목(cwOf) → ga
    row("wk-00000007", "가 짧은 이름 일", "done"),            // 태스크 칸 「가채 —」 줄 → ga
    row("wk-00000008", "엉뚱한 일", "todo"),                 // 점검표의 없는 채널 → 미분류
    row("wk-00000009", "슬랙과 점검표가 다른 일", "doing")    // Slack ma 가 이김(점검표엔 없음 — 여기선 Slack 만)
  ];
  const others = [row("wk-0000000a", "다른 프로젝트 일", "hold", "딴 프로젝트")];
  const routes = { "wk-00000003": { space: "ma", related: [] }, "wk-00000004": { space: "", related: [{ project: "콘텐츠", space: "ga" }, { project: "콘텐츠", space: "ma" }] }, "wk-00000009": { space: "ma", related: [] } };
  const cw = { "wk-00000001": { b: BRANDS[0], w: BRANDS[0].works[1], why: "note" }, "wk-00000006": { b: BRANDS[0], w: BRANDS[0].works[0], why: "title" }, "wk-00000003": { b: BRANDS[0], w: BRANDS[0].works[2] } };
  return F.place(Object.assign({ project: "콘텐츠", spaces: SPACES, content: true, rows, others, check: F.checklist(BODY), brands: BRANDS,
    route: r => routes[r.wk] || null, cwOf: r => cw[r.wk] || null,
    relIn: [{ r: row("wk-0000000b", "광고 쪽 일", "todo", "광고"), from: "광고", spaces: ["ga"] }] }, extra || {}));
}
t("소속 — Slack 지정 › 점검표 › 관제 편, 근거 없으면 미분류 · 합계 = 프로젝트 일 수(관련은 안 셈)", () => {
  const P = build(), by = Object.fromEntries(P.spaces.map(s => [s.key, s]));
  assert.deepEqual(by.ga.rows.map(r => r.wk).sort(), ["wk-00000001", "wk-00000002", "wk-00000006", "wk-00000007"]);
  assert.deepEqual(by.ma.rows.map(r => r.wk).sort(), ["wk-00000003", "wk-00000009"]);
  assert.equal(by.zz.rows.length, 0, "빈 채널도 칸은 남는다");
  assert.deepEqual(P.common.set.map(r => r.wk), ["wk-00000004"]);
  assert.deepEqual(P.common.none.map(r => r.wk).sort(), ["wk-00000005", "wk-00000008"]);
  assert.equal(P.sum, P.n); assert.equal(P.n, 9);
  assert.equal(by.ga.why["wk-00000001"], "check"); assert.equal(by.ga.why["wk-00000006"], "cw"); assert.equal(by.ma.why["wk-00000003"], "slack");
});
t("관련 바로가기 — Slack 관련 방 · 다른 프로젝트 관련 지정 · 점검표가 가리킨 다른 프로젝트 일, 주 소속과 겹치지 않음", () => {
  const P = build(), by = Object.fromEntries(P.spaces.map(s => [s.key, s]));
  assert.deepEqual(by.ga.rel.map(x => x.r.wk).sort(), ["wk-00000004", "wk-0000000b"]);
  assert.deepEqual(by.ma.rel.map(x => x.r.wk).sort(), ["wk-00000004", "wk-0000000a"]);
  assert.equal(by.ma.rel.find(x => x.r.wk === "wk-0000000a").from, "딴 프로젝트");
});
t("검수 단계 — 열린 일 · 안 이어진 편을 관문 줄에, 보류 · 끝은 접힌 칸에(편이 다른 채널이면 잇지 않음)", () => {
  const P = build(), by = Object.fromEntries(P.spaces.map(s => [s.key, s]));
  const lane = (s, id) => s.lanes.find(l => l.id === id).items;
  assert.deepEqual(lane(by.ga, "g2").map(x => x.kind + ":" + (x.r ? x.r.wk : x.w.key)), ["task:wk-00000006"]);
  assert.deepEqual(lane(by.ga, "unknown").map(x => x.w.key), ["2026-01-01 가 옛 편"], "옛 틀 편은 단계 미확인 · 끝 편은 빼기");
  assert.deepEqual(by.ga.closed.map(x => x.r.wk).sort(), ["wk-00000001", "wk-00000002", "wk-00000007"]);
  assert.equal(by.ga.closed.find(x => x.r.wk === "wk-00000001").gate.s, "review", "보류 일에도 이어진 편 단계는 보임");
  assert.ok(!by.ga.works.some(x => x.w.key === "2026-01-03 가 둘째 편"), "이어진 편은 따로 줄을 세우지 않음(한 번만)");
  assert.equal(by.ma.open.find(x => x.r.wk === "wk-00000003").w, null, "다른 채널(ga) 편은 ma 칸 일에 잇지 않음");
  assert.deepEqual(by.ga.wait, { me: 1, fix: 0, review: 0, turn: 0 }, "멈춘 편 · 보류 일에 이어진 편은 확인 수에서 뺌");
  assert.equal(by.ga.lanes.length, 6);
});
t("일반 · 광고 — 관제 편 · 단계 없이 상태 줄만, 같은 키의 관제 채널과 섞지 않음", () => {
  const P = build({ content: false, project: "광고" });
  const ga = P.spaces.find(s => s.key === "ga");
  assert.deepEqual(P.spaces.flatMap(s => s.works), []);
  assert.ok(ga.open.every(x => !x.w && !x.gate));
  assert.deepEqual(ga.lanes.map(l => l.id), ["mine", "direct", "doing", "todo"]);
  assert.equal(ga.rows.some(r => r.wk === "wk-00000006"), false, "관제 편 근거는 콘텐츠 프로젝트만");
  assert.equal(F.spaceOfLabel("가나다 채널 (가채)", SPACES, []), "", "광고는 관제 이름으로 방을 고르지 않음");
});
t("같은 일 번호가 두 줄이면 한 번만", () => {
  const P = F.place({ project: "p", spaces: [{ key: "a", label: "A" }], rows: [row("wk-00000001", "x", "todo"), row("wk-00000001", "x", "todo")], route: () => ({ space: "a", related: [] }) });
  assert.equal(P.spaces[0].rows.length, 1); assert.equal(P.sum, 1);
});
t("콘텐츠 흐름 — 점검표가 있거나 Slack 전문방이 모두 제작 방일 때만(광고 · 실습 방이 섞이면 아님)", () => {
  assert.equal(F.isContent({ content: true }, []), true);
  assert.equal(F.isContent({ content: false }, ["script", "shoot", "subtitle", "voice", "shorts"]), true);
  assert.equal(F.isContent({ content: false }, ["ads", "practice"]), false);
  assert.equal(F.isContent({ content: false }, ["script", "ads"]), false);
  assert.equal(F.isContent({ content: false }, []), false);
});
/* 허브 채널 기록(orgChannels) — 이 프로젝트 일 · 예전 프로젝트에만 있는 일 · 앱에 없는 보관 기록 */
const HB = [
  { label: "가나다", tasks: [{ title: "T-가 첫 편 정하기", status: "보류", archived: false }, { title: "T-가 옛날 일", status: "완료", archived: true }, { title: "T-가 예전 프로젝트 일", status: "완료", archived: false }] },
  { label: "새로운 생활", tasks: [{ title: "T-새 보관 일", status: "완료", archived: true }, { title: "T-두 곳에 있는 일", status: "보류", archived: true }, { title: "", status: "완료" }] },
  { label: "없는 채널 이름", tasks: [{ title: "T-이름만 일", status: "완료", archived: true }] }
];
const BR2 = BRANDS.concat([{ id: "nw", name: "새로운 생활 채널", alias: "", works: [] }]);
t("허브 채널 기록 — 방 없는 채널은 칸을 더하고, 이 프로젝트 일 · 예전 프로젝트 대화(딱 하나) · 보관 기록(제목 · 상태만)", () => {
  const others = [row("wk-000000c1", "가 예전 프로젝트 일", "done", "예전 프로젝트"), row("wk-000000c2", "두 곳에 있는 일", "hold", "다른 하나"), row("wk-000000c3", "두 곳에 있는 일", "hold", "다른 둘")];
  const P = F.place({ project: "콘텐츠", spaces: [], content: true, brands: BR2, hub: HB, others,
    rows: [row("wk-00000001", "가 첫 편 정하기", "hold"), row("wk-00000005", "근거 없는 일", "todo")] });
  const by = Object.fromEntries(P.spaces.map(s => [s.key, s]));
  assert.deepEqual(P.spaces.map(s => s.key + "=" + s.label), ["ga=가나다 채널", "nw=새로운 생활 채널", "hub:없는채널이름=없는 채널 이름"], "관제 이름 · 별칭 · 짧은 이름이 한 채널에만 들어 있을 때 그 채널");
  assert.deepEqual(by.ga.rows.map(r => r.wk), ["wk-00000001"]); assert.equal(by.ga.why["wk-00000001"], "check");
  assert.deepEqual(by.ga.closed.map(x => x.r.wk).sort(), ["wk-00000001", "wk-000000c1"]);
  const old = by.ga.closed.find(x => x.r.wk === "wk-000000c1");
  assert.deepEqual(old.old, { from: "예전 프로젝트", status: "완료" }); assert.equal(old.why, "hub");
  assert.deepEqual(by.ga.arch.map(x => x.title + ":" + x.status), ["가 옛날 일:완료"]);
  assert.deepEqual(by.nw.arch.map(x => x.title + ":" + x.status + ":" + x.many), ["새 보관 일:완료:0", "두 곳에 있는 일:보류:2"], "같은 이름 대화가 둘이면 잇지 않음");
  assert.deepEqual([by.ga.n, by.nw.n, by["hub:없는채널이름"].n], [3, 2, 1]);
  assert.deepEqual(by.ga.hub, { n: 3, done: 2, hold: 1, label: "가나다" }); assert.deepEqual(by.nw.hub, { n: 2, done: 1, hold: 1, label: "새로운 생활" });
  assert.deepEqual(P.common.none.map(r => r.wk), ["wk-00000005"]);
  assert.equal(P.sum, P.n); assert.equal(P.n, 2 + 5, "예전 프로젝트 1 · 보관 기록 4");
  assert.ok(!by.ga.rel.some(x => x.r.wk === "wk-000000c1"), "예전 프로젝트 일은 관련 바로가기로 또 넣지 않음");
});
t("관제 로딩 중 허브 별칭과 실제 소속 지정이 일치할 때만 같은 방으로 유지", () => {
  const spaces = [{ key: "a", label: "해솔의 초록정원 일기" }, { key: "b", label: "나무 일기" }];
  const o = { content: true, project: "콘텐츠", spaces, rows: [row("wk-00000001", "첫 기록", "doing")],
    hub: [{ label: "식물 기르기 (초록정원)", tasks: [{ title: "첫 기록" }, { title: "예전 기록", archived: true }] }],
    route: () => ({ space: "a" }) };
  const p = F.place(o);
  assert.equal(p.spaces.length, 2); assert.equal(p.spaces[0].hub.n, 2); assert.equal(p.spaces[0].n, 2);
  assert.equal(F.place({...o, route: () => null}).spaces.length, 3);
  assert.equal(F.place({...o, route: () => ({ space: "b" })}).spaces.length, 3);
  assert.equal(F.place({...o, spaces: [...spaces, {key: "c", label: "초록정원 이야기"}]}).spaces.length, 4);
  assert.equal(F.place({...o, brands: [{id: "b", name: "식물 기르기"}]}).spaces[1].hub.n, 2);
});

t("허브 채널 → 관제 채널 — 같은 이름 · 별칭 · 짧은 이름이 한 채널에만 있을 때, 여럿이면 안 고름", () => {
  const B = [{ id: "mo", name: "큰바위 모 극복기" }, { id: "ev", name: "이벤트 연구소", alias: "이벤" }, { id: "k1", name: "키우는 생활" }, { id: "k2", name: "키우는 마음" }];
  assert.equal(F.brandOfLabel("모", B), null, "한 글자는 안 고름");
  assert.equal(F.brandOfLabel("모 극복기", B).id, "mo");
  assert.equal(F.brandOfLabel("이벤", B).id, "ev");
  assert.equal(F.brandOfLabel("큰바위 모 극복기 (별칭)", B).id, "mo");
  assert.equal(F.brandOfLabel("키우는", B), null);
  assert.equal(F.brandOfLabel("", B), null);
});
t("확인 수 — 멈춘 · 끝난 편, 보류 · 끝 일, 비활성 채널은 빼고 게시 남음 · 막힘은 「게시 차례」로 따로 · 대본 대기는 그대로 전달", () => {
  const W = (key, gates, x) => Object.assign({ key, title: key, new: true, finished: false, paused: false, gates: gates.map((s, i) => ({ n: i + 1, s })) }, x || {});
  const B = [{ id: "ga", name: "가나다 채널", works: [W("k-me-open-0001", ["done", "me", "todo", "todo"]), W("k-me-paused-01", ["done", "me", "todo", "todo"], { paused: true }),
    W("k-fix-0000001", ["done", "done", "fix", "todo"]), W("k-post-000001", ["done", "done", "done", "done"]), W("k-blocked-fin1", ["done", "done", "done", "done"], { finished: true, blocked: 2 }),
    W("k-blocked-ps01", ["done", "done", "done", "done"], { finished: true, blocked: 1, paused: true }), W("k-me-hold-0001", ["done", "me", "todo", "todo"])] }];
  const cwOf = r => r.wk === "wk-000000d1" ? { b: B[0], w: B[0].works[6] } : null;
  const o = { project: "콘텐츠", spaces: [{ key: "ga", label: "가채" }], content: true, brands: B, cwOf, rows: [row("wk-000000d1", "가 보류 일", "hold")], route: () => ({ space: "ga", related: [] }),
    scripts: { ga: [{ key: "s1", title: "대본 하나" }] }, scrState: k => k === "ga" ? "ok" : "load" };
  const s = F.place(o).spaces[0];
  assert.deepEqual(s.wait, { me: 1, fix: 1, review: 0, turn: 2 });
  assert.deepEqual(s.scripts.map(x => x.title), ["대본 하나"]); assert.equal(s.scrSt, "ok");
  const off = F.place(Object.assign({}, o, { off: k => k === "ga" })).spaces[0];
  assert.deepEqual(off.wait, { me: 0, fix: 0, review: 0, turn: 0 }); assert.deepEqual(off.scripts, []); assert.equal(off.off, true);
  assert.equal(F.gateNow(B[0].works[4]).blocked, 2); assert.equal(F.gateNow(B[0].works[5]).blocked, 0, "멈춘 편의 막힘은 안 셈");
  const ad = F.place(Object.assign({}, o, { content: false })).spaces[0];
  assert.deepEqual(ad.scripts, []); assert.equal(ad.wait.turn, 0);
});
t("완료된 옛 편도 게시가 막히면 게시 단계에서 해당 편을 찾는다", () => {
  const works = [{key:"old",new:false,finished:true,blocked:2},{key:"paused",finished:true,blocked:1,paused:true},{key:"ok",finished:true,blocked:0}];
  const s = F.place({content:true,spaces:[{key:"ga",label:"가"}],brands:[{id:"ga",works}]}).spaces[0];
  assert.equal(s.wait.turn,1);
  assert.deepEqual(s.lanes.find(l=>l.id==="g5").items.map(x=>x.w.key),["old"]);
  assert.equal(s.lanes.flatMap(l=>l.items).length,1);
});
console.log(`\n${n - bad}/${n} 통과`);
process.exit(bad ? 1 : 0);
