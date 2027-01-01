#!/usr/bin/env node
/* 🚪 이어갈 곳 · 🏢 맡을 부서 · 팀 계산 시험 (src/talk-open.js TOPEN) — 꾸민 이름만(실제 브랜드 · 주소 아님). 돌리기: node tests/home/talkopen.cjs
   두 사례: ① 앱 · 도구를 고치는 말 → 개발 부서 ② 콘텐츠 채널의 랩 일 → 콘텐츠 제작 › 랩팀(같은 이름의 광고 실습 · 광고 · 응대와 안 섞임) */
"use strict";
const O = require("../../src/talk-open.js"), ORG = require("../../src/org-dept.js"), HUB = require("../../src/talk-hub.js");
const DEPT = require("../../src/home-department.js"), RELAY = require("../../src/home-relay.js");
let n = 0, bad = 0;
function test(name, fn) { n++; try { fn(); console.log("✓ " + name); } catch (e) { bad++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));

/* 꾸민 조직도 — 실제 조직도 모양(부서 › 팀 · 규칙은 프로젝트 먼저)만 따른다 */
const org = {
  depts: [
    { id: "dev", name: "개발 부서", units: [{ id: "home", name: "홈 앱", app: "https://example.test/home/" }, { id: "tools", name: "도구" }], skills: ["app-check", "app-new"] },
    { id: "content", name: "콘텐츠 제작", units: [{ id: "lab", name: "샘플랩", space: "lab", skills: ["content-team", "script", "script-review"] }, { id: "common", name: "공통" }] },
    { id: "ads", name: "광고", units: [{ id: "lab", name: "샘플랩 광고" }] },
    { id: "learn", name: "학습", units: [{ id: "adcourse", name: "광고 실습" }] },
    { id: "sales", name: "영업", units: [{ id: "lab", name: "샘플랩 고객 응대" }] }
  ],
  rules: [
    { hubs: ["콘텐츠 채널 운영"], any: ["샘플랩"], to: "content/lab" },
    { hubs: ["광고 3채널 실습"], any: ["샘플랩"], to: "learn/adcourse" },
    { hubs: ["광고 운영"], any: ["샘플랩"], to: "ads/lab" },
    { hubs: ["고객 응대"], to: "sales/lab" },
    { hubs: ["홈 앱"], to: "dev/home" }
  ],
  done: []
};
const row = (title, proj, main, kindId) => ({ title, proj, state: { main }, kindId: kindId || HUB.kindOf({ title }).id, wk: "wk-" + Buffer.from(title + proj).toString("hex").slice(0, 8).padEnd(8, "0") });

test("조직도 부서 · 팀 — 있는 것만, 경로 모양 검사", () => {
  const T = O.team(org, "content/lab");
  eq([T.label, T.space, T.u, T.d], ["콘텐츠 제작 › 샘플랩", "lab", "lab", "content"], "팀");
  eq(O.team(org, "dev").label, "개발 부서", "부서 전체");
  ok(!O.team(org, "content/zzz") && !O.team(org, "../x") && !O.team(org, "") && !O.team(null, "dev"), "없는 · 이상한 경로는 null");
  ok(O.teams(org).length === 5 + 7, "부서 5 + 팀 7");
  ok(O.devDept(org) === "dev" && O.isDev(org, "dev/home") && !O.isDev(org, "content/lab"), "개발 부서");
});

test("사례 ② 콘텐츠 채널 랩 일 → 콘텐츠 제작 › 샘플랩 — 광고 실습 · 광고 · 응대와 안 섞임", () => {
  eq(O.ownTeam(org, row("샘플랩 첫 대본 쓰기", "콘텐츠 채널 운영", "todo")), "content/lab", "콘텐츠 채널");
  eq(O.ownTeam(org, row("샘플랩 광고 소재 실습", "광고 3채널 실습", "todo")), "learn/adcourse", "같은 이름 광고 실습은 학습");
  eq(O.ownTeam(org, row("샘플랩 광고 세팅", "광고 운영", "todo")), "ads/lab", "광고는 광고");
  eq(O.ownTeam(org, row("샘플랩 문의 답장", "고객 응대", "todo")), "sales/lab", "응대는 영업");
  const r = O.teamRec(org, row("샘플랩 둘째 대본", "콘텐츠 채널 운영", "todo"), { sug: DEPT.suggest("대본 다음 장면 다듬어", "script") });
  eq([r.path, r.src], ["content/lab", "rule"], "대본 말 → 원래 소속 그대로");
});

test("사례 ① 앱 · 도구를 고치는 말 → 개발 부서(앱 주소가 맞으면 그 앱 팀) · 추천일 뿐", () => {
  const r0 = row("샘플랩 첫 대본 쓰기", "콘텐츠 채널 운영", "doing");
  const sug = DEPT.suggest("조회값을 고쳐야 돼", "script");
  ok(sug && sug.id === "dev", "말 → 개발 분류");
  const a = O.teamRec(org, r0, { sug, href: "https://example.test/home/#work" });
  eq([a.path, a.own, a.src], ["dev/home", "content/lab", "said"], "앱 주소 → 그 앱 팀, 원래 소속은 남김");
  eq(O.teamRec(org, r0, { sug, href: "https://other.test/x" }).path, "dev", "모르는 앱 → 개발 부서 전체");
  eq(O.teamRec(org, row("홈 앱 버튼 고치기", "홈 앱", "todo"), { sug }).src, "rule", "이미 개발 부서 일이면 규칙 그대로");
  eq(O.teamRec(org, row("zzz", "없는 허브", "todo"), {}).path, "", "규칙에 없으면 정하지 않음");
});

test("팀 스킬 — 조직도 설정이 먼저(content-team 맨 앞), 다른 조직 지정만 추가", () => {
  const rows = [row("샘플랩 첫 대본 쓰기", "콘텐츠 채널 운영", "done"), row("샘플랩 광고 소재 실습", "광고 3채널 실습", "todo", "ads")];
  const S = O.teamSkills(org, "content/lab", rows, HUB);
  eq(S.slice(0, 3).map(x => x.id + ":" + x.src), ["content-team:team", "script:team", "script-review:team"], "설정 스킬 먼저");
  eq(S.slice(3).map(x=>x.id), ["app-check","app-new"], "다른 부서 지정, 업무 분류 자동 추가 없음");
  const D = O.teamSkills(org, "dev", [], HUB).map(x => x.id);
  ok(D[0] === "app-check" && D.includes("app-new"), "개발 부서 — 설정 + 개발 분류표");
  eq(O.localSkills(org, "content/common"), [], "설정도 일도 없으면 지어내지 않음");
});

test("열린 일이 0 이어도 팀 방 — 끝 · 보류는 세기만(다시 열지 않음)", () => {
  const rows = [row("샘플랩 첫 대본 쓰기", "콘텐츠 채널 운영", "done"), row("샘플랩 광고 세팅", "광고 운영", "todo"), row("샘플랩 보류 대본", "콘텐츠 채널 운영", "hold")];
  const R = O.teamRows(org, "content/lab", rows);
  eq([R.open.length, R.hold, R.done], [0, 1, 1], "랩팀 열린 일 0");
  eq(O.teamRows(org, "content", rows).done, 1, "부서 전체는 팀 일을 모두");
  const L = O.ways({ team: true, brainy: { has: false }, slackOn: true, slack: { level: "space", label: "Slack 「채널 › 랩」 방" }, t3: {} });
  eq(L.map(w => w.id + ":" + w.st), ["brainy:alt", "slack:alt", "t3:alt", "duet:alt"], "팀 방 네 길 — 다 열 수 있고 기존 대화 없음");
  eq(O.pick(L, "", { team: true }).id, "brainy", "팀 방은 Brainy 먼저");
  eq(O.pick(L, "slack", { team: true }), { id: "slack", why: "이 기기에서 고른 곳", saved: true }, "고른 곳");
});

test("이어갈 곳 — 기존 대화 먼저(T3 › Slack 원글 › 듀엣 방 › Brainy), 못 여는 곳은 고른 것이어도 무시, 폰은 T3 안 고름", () => {
  const base = { task: true, brainy: { c: "pw", tx: "작업실 개별 대화" }, slackOn: true };
  const L1 = O.ways(Object.assign({}, base, { slack: { level: "post" }, t3: { resume: { href: "t3code://x", verified: true } }, duet: { matched: true } }));
  eq(L1.map(w => w.st), ["linked", "linked", "linked", "linked"], "다 이어짐");
  eq(O.pick(L1, "").id, "t3", "T3 원래 대화 먼저");
  eq(O.pick(L1, "", { touch: true }).id, "slack", "폰 — T3 다음 것");
  const L2 = O.ways(Object.assign({}, base, { slack: null, t3: {}, duet: null }));
  eq(L2.map(w => w.id + ":" + w.st), ["brainy:linked", "slack:off", "t3:alt", "duet:off"], "Slack 방 없음 · 듀엣 연결 없음");
  eq(O.pick(L2, "slack").id, "brainy", "못 여는 곳을 골라 뒀으면 무시");
  ok(L2.every(w => w.where && w.next), "모든 길에 어디 · 다음 행동 글");
  const L3 = O.ways({ task: false, brainy: { c: "ops" }, slackOn: false });
  eq(L3.map(w => w.st), ["alt", "wait", "off", "off"], "업무만 있는 줄 — T3 · 듀엣 못 열고 Slack 확인 중");
});

test("다음 요청 · 초안 · 인계에 부서 · 스킬 — 방향 결정과 실제 변경 승인을 나눔", () => {
  const T = O.team(org, "content/lab");
  const L = O.teamLines(T, { skill: "content-team", mode: "repeat" }, { task: "wk-00000001", from: "개발 부서" }).join("\n");
  ok(/부서 · 팀: 콘텐츠 제작 › 샘플랩 \(원래 소속 개발 부서\)/.test(L) && /content-team · 반복 개선/.test(L), L);
  ok(/「넣어」 한 것만 \/log/.test(L) && /태스크를 새로 만들거나 끝난 일/.test(L) && /발송 · 게시 · 결제 · 계정 설정 변경은 하지 않는다/.test(L), "범위 줄");
  ok(/있다 · 썼다고 말하지 않는다/.test(L), "역량 과장 금지");
  ok(/아직 안 고름/.test(O.teamLines(T, {}).join("\n")), "스킬 안 고름");
  const H = O.teamHandoff(T, { skill: "script" }, "대본 검수 순서를 줄이고 싶어");
  ok(/^부서 · 팀: 콘텐츠 제작 › 샘플랩\n이번에 다듬을 스킬: script\n/.test(H) && /내가 쓴 말: 대본 검수/.test(H), H);
  eq(RELAY.check(H), [], "인계 글에 주소 · 경로 · 비밀 없음");
});

test("담당 전환 기록에 team — 다음 Brainy 요청 규칙 줄 · 이상한 값은 버림", () => {
  const c = { wk: "wk-0000aaaa", proj: "콘텐츠 채널 운영", title: "샘플랩 첫 대본 쓰기", from: "script" };
  const s = DEPT.norm({ v: 1, wk: c.wk, proj: c.proj, title: c.title, from: "script", to: "dev", team: "dev/home", skill: "app-check", mode: "once" }, c);
  ok(s && s.team === "dev/home" && DEPT.touched(s), "team 저장");
  ok(!DEPT.norm({ v: 1, wk: c.wk, proj: c.proj, title: c.title, from: "script", to: "script", team: "../../x" }, c).team, "이상한 경로 버림");
  const R = DEPT.rules(s, { from: HUB.kindInfo("script"), to: HUB.kindInfo("dev"), wk: c.wk, team: O.team(org, "dev/home"), teamFrom: "콘텐츠 제작 › 샘플랩" }).join("\n");
  ok(/맡을 부서 · 팀: 개발 부서 › 홈 앱 \(원래 소속 콘텐츠 제작 › 샘플랩\) — 같은 대화 · 같은 일 번호/.test(R) && /보완할 스킬 · 절차: app-check/.test(R), R);
  ok(!/맡을 부서/.test(DEPT.rules(s, { from: HUB.kindInfo("script"), to: HUB.kindInfo("dev"), wk: c.wk }).join("\n")), "조직도 없으면 부서 줄 없음");
});

test("듀엣 · 팀 인계 · 마무리 명령에 고른 부서 · 팀", () => {
  const W = { wk: "wk-demo-1", proj: "콘텐츠 채널 운영", title: "꾸민 대본", kind: "대본", team: "콘텐츠 제작 › 샘플랩" };
  ok(/맡을 부서 · 팀: 콘텐츠 제작 › 샘플랩 \(내가 고름/.test(RELAY.duetText(W, null, "이어서 해 줘")), "듀엣 인계");
  ok(!/맡을 부서/.test(RELAY.duetText(Object.assign({}, W, { team: "" }), null, "이어서")), "안 고르면 없음");
  const x = { title: "꾸민 대본 쓰기", project: "콘텐츠 채널 운영", done: "2026-01-02" };
  const t = ORG.compose(x, "skill", "content-team", "", "", "콘텐츠 제작 › 샘플랩");
  ok(/업무 중 고른 부서 · 팀: «콘텐츠 제작 › 샘플랩»/.test(t) && t.split("\n").filter(l => /^열쇠:/.test(l)).length === 1, t);
  ok(!/업무 중 고른/.test(ORG.compose(x, "skill", "content-team", "")), "안 고르면 없음");
  ok(ORG.SKN["content-team"] && ORG.SKN.script && ORG.SKN["script-review"], "팀 절차 우리말 이름");
});


/* ---------- 12/29 보강 — 같은 허브 Slack · 팀 듀엣 방 · 이번 수정만 마무리 · 팀 고르기 보존 (꾸민 값만) ---------- */
const SL = require("../../src/talk-slack.js");
const slackDoc = { team: "TFAKE00001", channel: "CFAKE00001", domain: "fake-co.slack.com", projects: {
  "광고 허브": { channel: "CFAKEAD001", spaces: { lab: { label: "샘플랩", channel: "CFAKEAD002" } } },
  "콘텐츠 허브": { channel: "CFAKECT001", spaces: { lab: { label: "샘플랩", channel: "CFAKECT002" }, other: { label: "다른 채널", channel: "CFAKECT003" } } },
  "응대 허브": { channel: "CFAKESA001", spaces: { solo: { label: "혼자 키", channel: "CFAKESA002" } } } } };
const C = SL.parse(slackDoc, null);
const org2 = JSON.parse(JSON.stringify(org));
org2.depts[0].duetRoom = "app";
org2.depts[1].units[0].slackProject = "콘텐츠 허브"; org2.depts[1].units[0].duetRoom = "script-e"; org2.depts[1].units[0].projects = ["콘텐츠 채널 운영"];
org2.depts[2].units[0].space = "lab"; org2.depts[2].units[0].projects = ["광고 운영"];
org2.depts[1].units[1].space = "solo"; org2.depts[1].units[1].slackProject = "콘텐츠 허브";

test("팀 Slack — slackProject 허브의 같은 키 방만(두 허브가 같은 키여도 · 프로젝트 이름이 달라도)", () => {
  ok(C && C.projects["콘텐츠 허브"] && C.projects["광고 허브"], "꾸민 설정 읽힘");
  const s1 = O.teamSlack(C, O.team(org2, "content/lab"), SL);
  eq([s1.level, s1.project, /CFAKECT002/.test(s1.href)], ["space", "콘텐츠 허브", true], "콘텐츠 허브의 샘플랩 방");
  const s2 = O.teamSlack(C, O.team(org2, "ads/lab"), SL);
  eq(s2.level, "entry", "slackProject 없고 프로젝트 이름이 Slack 허브와 다르면 다른 허브의 같은 키로 가지 않음");
  ok(!/CFAKECT002|CFAKEAD002/.test(s2.href) && /slackProject/.test(s2.note), "입구 + 이유 " + s2.note);
  const s3 = O.teamSlack(C, O.team(org2, "content/common"), SL);
  eq([s3.level, s3.project], ["proj", "콘텐츠 허브"], "키 「solo」가 다른 허브(응대)에 하나뿐이어도 그 허브로 안 감 — 자기 허브 기본방");
  ok(/CFAKECT001/.test(s3.href) && !/CFAKESA/.test(s3.href), s3.href);
  const s4 = O.teamSlack(C, O.team(org, "content/lab"), SL);
  ok(s4.level === "entry" && !/CFAKE(AD|CT)002/.test(s4.href), "옛 조직도(slackProject 없음 · 프로젝트 불일치) — 다른 허브로 새지 않음");
  ok(O.teamSlack(null, O.team(org2, "content/lab"), SL) === null, "설정 없음");
});

test("팀 듀엣 — 조직도 duetRoom 논리키 → 엄격한 주소 검사로 그 방, 미확인만 목록", () => {
  const cfg = { rooms: { app: "https://claude.ai/duet/chan_FAKEAPP0001", "script-e": "https://claude.ai/duet/chan_FAKESCR0001", bad: "https://evil.test/duet/chan_x" } };
  const d1 = O.teamDuet(cfg, O.team(org2, "dev"), RELAY), d2 = O.teamDuet(cfg, O.team(org2, "content/lab"), RELAY);
  eq([d1.matched, d1.url], [true, cfg.rooms.app], "개발 부서 → 그 방");
  eq([d2.matched, d2.url], [true, cfg.rooms["script-e"]], "콘텐츠 › 샘플랩 → 그 방");
  eq(O.teamDuet(cfg, O.team(org2, "dev/home"), RELAY).url, cfg.rooms.app, "부서 키를 그 안 팀이 이어 받음");
  const d3 = O.teamDuet(cfg, O.team(org2, "sales/lab"), RELAY);
  eq([d3.matched, d3.url], [false, RELAY.DUET_LIST], "키 없음 → 목록");
  eq(O.teamDuet({ rooms: { app: "https://evil.test/duet/chan_FAKEAPP0001" } }, O.team(org2, "dev"), RELAY).matched, false, "주소 형식이 틀리면 목록");
  eq(O.teamDuet(null, O.team(org2, "dev"), RELAY).matched, false, "설정 없음 → 목록");
  const L = O.ways({ team: true, brainy: { has: false }, slackOn: true, slack: null, t3: {}, duet: d1 });
  eq(L.filter(w => w.id === "duet")[0].st, "linked", "길 — 듀엣 방 있음");
  eq(O.ways({ team: true, brainy: {}, slackOn: true, t3: {}, duet: d3 }).filter(w => w.id === "duet")[0].st, "alt", "길 — 목록");
});

test("마무리 — 「이번 수정만」은 스킬 수정 요청이 아니라 이 태스크에만 · 낡은 팀 · 후보 밖 스킬도", () => {
  const rows = [row("샘플랩 첫 대본 쓰기", "콘텐츠 채널 운영", "done")];
  const once = O.keepPick(org, { team: "content/lab", skill: "content-team", mode: "once" }, rows, HUB);
  eq([once.v, once.skill, once.asked, once.mode], ["task", "", "content-team", "once"], "once → task");
  const rep = O.keepPick(org, { team: "content/lab", skill: "content-team", mode: "repeat" }, rows, HUB);
  eq([rep.v, rep.skill, rep.team], ["skill", "content-team", "콘텐츠 제작 › 샘플랩"], "repeat → skill");
  eq(O.keepPick(org, { team: "content/zzz", skill: "content-team", mode: "repeat" }, rows, HUB).v, "task", "조직도에 없는 팀(낡음)");
  eq(O.keepPick(org, { team: "content/lab", skill: "app-check", mode: "repeat" }, rows, HUB).v, "skill", "다른 부서 지정도 유효");
  eq(O.keepPick(org, { team: "", skill: "content-team", mode: "repeat" }, rows, HUB).v, "task", "팀 없이 고른 스킬은 확인 못 함");
  ok(O.keepPick(org, {}, rows, HUB) === null, "고른 것 없음");
  const x = { title: "꾸민 대본 쓰기", project: "콘텐츠 채널 운영", done: "2026-01-02" };
  const t = ORG.compose(x, once.v, once.skill, "", "", once.team);
  ok(/이 태스크에만/.test(t.split("\n")[0]) && !/고른 스킬/.test(t), "once 명령은 태스크에만 " + t);
  ok(/\.claude\/skills 부터 대조/.test(ORG.compose(x, rep.v, rep.skill, "", "", rep.team)), "스킬 명령엔 프로젝트 .claude/skills 원본 대조");
});

test("팀 고르기 — 명시적으로 바꾼 것만 · 「원래대로」는 고르기 전 담당 · 스킬 · 방식 복원", () => {
  const c = { wk: "wk-0000bbbb", proj: "콘텐츠 채널 운영", title: "샘플랩 첫 대본 쓰기", from: "script" };
  const s0 = DEPT.norm({ v: 1, wk: c.wk, proj: c.proj, title: c.title, from: "script", to: "dev", skill: "content-check", mode: "repeat" }, c);
  const s1 = O.teamApply(s0, { path: "content/common", skill: undefined, mode: undefined, dev: false });   /* 후보 없는 팀 「이대로 정하기」 */
  eq([s1.team, s1.to, s1.skill, s1.mode], ["content/common", "dev", "content-check", "repeat"], "담당 · 스킬 · 방식 그대로");
  const s2 = O.teamApply(s1, { path: "dev/home", dev: true });
  eq([s2.to, s2.skill], ["dev", "content-check"], "개발 팀");
  const s3 = O.teamApply(s2, { path: "content/lab", skill: "script", mode: "once", dev: false });
  eq([s3.to, s3.skill, s3.mode], ["dev", "script", "once"], "고르기 전 담당이 dev 였으면 그대로 · 누른 스킬 · 방식만");
  const back = DEPT.norm(JSON.parse(JSON.stringify(O.teamApply(DEPT.norm(JSON.parse(JSON.stringify(s3)), c), { reset: true }))), c);
  eq([back.team, back.to, back.skill, back.mode], ["", "dev", "content-check", "repeat"], "원래대로 — 저장 · 다시 읽어도 복원");
  const g = DEPT.norm({ v: 1, wk: c.wk, proj: c.proj, title: c.title, from: "script", to: "script" }, c);
  const g1 = O.teamApply(g, { path: "dev", dev: true }), g2 = O.teamApply(g1, { path: "content/lab", dev: false });
  eq([g1.to, g2.to], ["dev", "script"], "개발 팀 → 다른 팀이면 팀 고르기 전 담당으로");
  eq(O.teamApply(g2, { reset: true }).to, "script", "원래대로");
  const again = O.teamApply({ ...g, from: "dev", to: "script" }, { path: "dev", dev: true });
  eq([again.to, O.teamApply(again, { reset: true }).to], ["dev", "script"], "개발 일이 다른 담당을 거쳐 개발 부서로 돌아온 경우");
});

test("인계 · 마무리 글 — 이번 수정만 명시 · 프로젝트 .claude/skills 원본 · 주소 없음", () => {
  const T = O.team(org2, "content/lab");
  const H = O.teamHandoff(T, { skill: "content-team", mode: "once" }, "");
  ok(/방식: 이번 수정만 — 스킬 파일은 고치지 말고/.test(H) && /\.claude\/skills 부터 대조/.test(H), H);
  eq(RELAY.check(H), [], "인계 글 검사 통과");
  ok(/방식: 반복 개선/.test(O.teamHandoff(T, { skill: "x1", mode: "repeat" }, "")), "반복 개선");
  const L = O.teamLines(T, { skill: "content-team", mode: "once" }).join("\n");
  ok(/- 방식: 이번 수정만/.test(L) && /\.claude\/skills 부터 대조/.test(L), L);
  const F = O.teamFinish(T, { skill: "content-team", mode: "once" }, "정한 것: 1단계 줄이기");
  ok(/^\/log 부서 · 팀 대화 마무리 — 콘텐츠 제작 › 샘플랩/.test(F) && /이번 수정만/.test(F) && /정한 것: 1단계 줄이기/.test(F) && /「넣어」 한 것만/.test(F), F);
  ok(/아직 없음/.test(O.teamFinish(T, {}, "")), "답 없음 표시");
});

const nested = { depts:[{id:"dev", name:"개발", skills:["root-only"], units:[
  {id:"apps", name:"앱 개발", skills:["shared"]},
  {id:"home",name:"홈",parent:"apps",projects:["첫 앱"],skills:["local","chosen"]},
  {id:"other",name:"다른 앱",parent:"apps"}, {id:"tools",name:"도구"}]}],
  rules:[{hubs:["홈 앱"],to:"dev/home"},{hubs:["도구"],to:"dev/tools"}],
  skillSt:{v:1,teams:{"dev/home":["local","project-only"],"dev/tools":["outside"]},common:["account-only"]} };
test("조직 경로와 대화 키, 하위 업무만 합산", () => {
  const path = "dev/home", T = O.team(nested,path);
  eq(O.trail(nested,path).map(t=>t.path), ["dev","dev/apps","dev/home"], "기존 주소 보존");
  eq(T.label,"개발 › 앱 개발 › 홈","세 단계");
  const tasks=[row("수정","홈 앱","todo"),row("도구","도구","todo")];
  eq(O.teamRows(nested,"dev/apps",tasks).open, [tasks[0]], "형제 제외");
  for (const s of [O.teamLines(T,{skill:"local"}).join(" "),O.teamFinish(T,{skill:"local"},"안"),O.teamHandoff(T,{skill:"local"},"")]) {
    ok(s.includes(T.label) && s.includes(path) && s.includes("첫 앱"),"인계 범위 누락");
  }
});
test("세 겹 순서와 원본 격리, 낡은 선택과 읽기 실패", () => {
  const chart = JSON.parse(JSON.stringify(nested));
  const path = "dev/home";
  chart.depts[0].units[3].skills = ["outside","method","chosen"];
  chart.depts.push({id:"star",name:"별빛",units:[],skills:["bridge","shared","secret"]});
  chart.skillSt.teams.star = ["secret","hidden"];
  chart.skillSt.teams["dev/tools"].push("method");
  chart.skillSt.common.push("method");
  const items = O.teamSkills(chart,path);
  eq(items.map(x=>x.id+":"+x.src), ["local:project","chosen:team","project-only:project","shared:parent","root-only:parent","method:other","bridge:other"], "가까운 겹 우선·형제 전용 제외");
  eq(items.slice(-2).map(x=>x.label),["개발 › 도구","별빛"],"출처 표시");
  eq(O.teamSkills(chart,"star")[0].id,"bridge","하위 조직 없이 직접 지정 먼저");
  eq(O.teamSkills(chart,"dev/other")[0].id,"shared","이 방에 없으면 상위 추천");
  for (const skill of ["shared","bridge","method","outside","secret","account-only","gone"]) {
    const expected = ["shared","bridge","method"].includes(skill);
    eq(O.scoped(chart,path,skill),expected,skill);
    eq(O.keepPick(chart,{team:path,skill,mode:"repeat"}).v,expected?"skill":"task","저장된 선택 "+skill);
  }
  const broken={...nested,skillSt:{v:1,err:"read"}};
  ok(O.unavailable(broken) && !O.scoped(broken,path,"project-only"),"읽기 실패 시 잘못 보내지 않음");
  ok(O.teamHandoff(O.team(chart,path),{},"").includes(O.scopeRule),"인계에도 세 겹");
});

console.log("\n" + (n - bad) + "/" + n + " 통과");
if (bad) process.exit(1);
