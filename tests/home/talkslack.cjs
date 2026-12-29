#!/usr/bin/env node
/* 💬 업무 대화 Slack 링크 계산 시험 (src/talk-slack.js) — 브라우저 없이 · 꾸민 번호만(실제 팀 · 채널 번호를 적지 않는다). 돌리기: node tests/home/talkslack.cjs
   설정 문서 marks/talkSlack = { team, channel, domain?, threads: { 'wk-…': ts }, rooms: { 전문방 id: 채널 }, projects: { 이름: { channel, rooms } }, bindings: { 'wk-…': { channel, ts, project, title } } } 을 읽기만 — 보내거나 고치는 길은 없다 */
const assert = require("node:assert/strict");
const S = require("../../src/talk-slack.js");
const KINDS = JSON.parse(require("node:fs").readFileSync(require("node:path").join(__dirname, "../../src/work-kinds.json"), "utf8")).order;
let n = 0, bad = 0;
function t(name, f) { n++; try { f(); console.log("✓ " + name); } catch (e) { bad++; console.log("✗ " + name + "\n  " + e.message); } }

const WK = "wk-0000abcd", WK2 = "wk-1111ef00";
const DOC = { team: "TFAKE00001", channel: "CFAKE00001", domain: "fake-co.slack.com",
  threads: { [WK]: "1234567890.123456", "wk-zz": "1234567890.123456", [WK2]: "12345.6", "wk-2222abcd": 1234567890.123456 },
  rooms: { subtitle: "CFAKE00002", shorts: "GFAKE00003", voice: "cfake00004", practice: "CFAKE00005", zzz: "CFAKE00006", "../x": "CFAKE00007" } };

t("읽기 — 맞는 값만 남기고 틀린 스레드 · 방 · 모르는 방은 버린다(버린 수만 셈)", () => {
  const c = S.parse(DOC, KINDS);
  assert.equal(c.team, "TFAKE00001"); assert.equal(c.channel, "CFAKE00001"); assert.equal(c.domain, "fake-co.slack.com");
  assert.deepEqual(Object.keys(c.threads), [WK]);
  assert.deepEqual(Object.keys(c.rooms).sort(), ["practice", "shorts", "subtitle"]);
  assert.ok(c.drop >= 6, "버린 수 " + c.drop);
});
t("팀 · 기본 채널이 틀리면 설정 전체를 버린다(Slack 없이 홈 그대로)", () => {
  for (const d of [null, "x", [], {}, { team: "TFAKE00001" }, { team: "tfake00001", channel: "CFAKE00001" }, { team: "TFAKE00001", channel: "DFAKE00001" }, { team: "TFAKE00001", channel: "CFAKE00001\n" }, { team: "TFAKE00001", channel: "C1" }])
    assert.equal(S.parse(d, KINDS), null, JSON.stringify(d));
  assert.ok(S.parse({ team: "TFAKE00001", channel: "CFAKE00001" }, KINDS), "스레드 · 방 없어도 됨");
});
t("회사 주소(domain) — 소문자 · 숫자 · 붙임표 한 덩이 + .slack.com 만 · 예약된 이름 · 다른 집은 버림", () => {
  const ok = d => S.parse(Object.assign({}, DOC, { domain: d }), KINDS).domain;
  assert.equal(ok("fake-co.slack.com"), "fake-co.slack.com");
  for (const d of ["Fake.slack.com", "a.b.slack.com", "fake.slack.com.evil.io", "evil.io", "-x.slack.com", "x-.slack.com", "app.slack.com", "api.slack.com", "www.slack.com", "fake.slack.com:444", "https://fake.slack.com", "", 7]) assert.equal(ok(d), "", String(d));
});
t("열기 — 전문방 채널 > 기본 채널(업무 입구) · 채널 정보 없는 옛 스레드는 추정하지 않음 · 주소 모양 그대로", () => {
  const c = S.parse(DOC, KINDS);
  assert.deepEqual(S.room(c, "subtitle"), { href: "https://app.slack.com/client/TFAKE00001/CFAKE00002", room: true, ch: "CFAKE00002" });
  assert.deepEqual(S.room(c, "script"), { href: "https://app.slack.com/client/TFAKE00001/CFAKE00001", room: false, ch: "CFAKE00001" });
  const a = S.open(c, WK, "subtitle"); assert.equal(a.href, "https://app.slack.com/client/TFAKE00001/CFAKE00002"); assert.equal(a.thread, false);
  const b = S.open(c, WK, "script"); assert.equal(b.href, "https://app.slack.com/client/TFAKE00001/CFAKE00001"); assert.match(b.note, /기본 업무 입구/);
  const e = S.open(c, WK2, "shorts"); assert.equal(e.href, "https://app.slack.com/client/TFAKE00001/GFAKE00003"); assert.equal(e.thread, false);
  const nd = S.parse(Object.assign({}, DOC, { domain: undefined }), KINDS), f = S.open(nd, WK, "subtitle");
  assert.equal(f.href, "https://app.slack.com/client/TFAKE00001/CFAKE00002"); assert.match(f.note, /원글 채널 정보가 없어/);
  assert.equal(S.open(c, "wk-zz", "subtitle"), null); assert.equal(S.open(null, WK, "subtitle"), null);
});
t("복사 글 — 일 번호와 같은 일로 오는 홈 주소만(제목 · 쿼리 · 다른 해시 없음) · https · 이 기기 시험 주소만", () => {
  assert.equal(S.copyText("https://example.invalid/home/index.html?x=1#work/talk/id/wk-9999aaaa", WK), WK + " https://example.invalid/home/index.html#work/talk/id/" + WK);
  assert.equal(S.linkOf("http://127.0.0.1:8123/home/#today", WK), "http://127.0.0.1:8123/home/#work/talk/id/" + WK);
  for (const b of ["http://example.invalid/home/", "javascript:alert(1)", "file:///x", "", "not a url"]) assert.equal(S.linkOf(b, WK), "", b);
  assert.equal(S.copyText("https://example.invalid/home/", "wk-xyz"), "");
});
/* ---------- 프로젝트가 맨 위 (2026-12-29 정정) — projects · bindings ---------- */
const PA = "꾸민 프로젝트 가", PB = "꾸민 프로젝트 나", TA = "꾸민 자막 검수 한 편";
const WA = "wk-aaaa0001", WB = "wk-bbbb0002", WC = "wk-cccc0003";
const PDOC = () => ({ team: "TFAKE00001", channel: "CFAKE00001", domain: "fake-co.slack.com",
  rooms: { subtitle: "CFAKE00002", voice: "CFAKE00004" },
  threads: { [WC]: "1234567890.000003" },
  projects: { [PA]: { channel: "CFAKE00010", rooms: { subtitle: "CFAKE00011" } }, [PB]: { channel: "CFAKE00020" } },
  bindings: { [WA]: { channel: "CFAKE00011", ts: "1234567890.000001", project: PA, title: TA } } });
t("프로젝트 — 우선순위: 원글 › 프로젝트 안 전문방 › 프로젝트 기본방 › 공통 스킬방 › 업무 입구", () => {
  const c = S.parse(PDOC(), KINDS);
  let r = S.resolve(c, { wk: WA, project: PA, title: TA, kind: "subtitle" });
  assert.equal(r.level, "post"); assert.equal(r.thread, true); assert.equal(r.href, "https://fake-co.slack.com/archives/CFAKE00011/p1234567890000001");
  r = S.resolve(c, { wk: WB, project: PA, title: "다른 일", kind: "subtitle" });
  assert.equal(r.level, "projRoom"); assert.equal(r.href, "https://app.slack.com/client/TFAKE00001/CFAKE00011");
  r = S.resolve(c, { wk: WB, project: PA, title: "다른 일", kind: "voice" });
  assert.equal(r.level, "proj", "정한 프로젝트에선 공통 음성 방이 앞서지 않음"); assert.equal(r.ch, "CFAKE00010"); assert.match(r.note, /프로젝트 기본방/);
  r = S.resolve(c, { wk: WB, project: PB, title: "다른 일", kind: "subtitle" });
  assert.equal(r.level, "proj"); assert.equal(r.ch, "CFAKE00020");
  r = S.resolve(c, { wk: WB, project: "정하지 않은 꾸민 프로젝트", title: "다른 일", kind: "subtitle" });
  assert.equal(r.level, "room"); assert.equal(r.ch, "CFAKE00002");
  r = S.resolve(c, { wk: WB, project: "", title: "단독 일", kind: "script" });
  assert.equal(r.level, "entry"); assert.equal(r.ch, "CFAKE00001"); assert.match(r.note, /업무 입구/);
  assert.equal(S.place(c, PA, "").level, "proj"); assert.equal(S.place(c, PA, "subtitle").level, "projRoom"); assert.equal(S.place(c, "", "voice").level, "room");
});
t("원글 — 번호 · 프로젝트 · 제목이 하나라도 다르면 원글을 열지 않음(오연결 금지) · NFC · 빈칸만 맞춤 · 회사 주소 없으면 채널", () => {
  const c = S.parse(PDOC(), KINDS);
  assert.equal(S.resolve(c, { wk: WA, project: PA.normalize("NFD"), title: "  " + TA.replace(/ /g, "  ") + " ", kind: "subtitle" }).level, "post", "NFC · 빈칸 정리");
  assert.equal(S.resolve(c, { wk: WA, project: PA, title: "T-" + TA, kind: "subtitle" }).level, "post", "노트 이름 머리 T- 는 같은 제목");
  assert.notEqual(S.resolve(c, { wk: WA, project: PA, title: "X-" + TA, kind: "subtitle" }).level, "post", "다른 머리는 다른 제목");
  for (const o of [{ project: PB, title: TA }, { project: PA, title: TA + "2" }, { project: "", title: TA }]) {
    const r = S.resolve(c, Object.assign({ wk: WA, kind: "subtitle" }, o));
    assert.notEqual(r.level, "post", JSON.stringify(o)); assert.equal(r.thread, false); assert.match(r.note, /원글은 열지 않아요/);
  }
  assert.notEqual(S.resolve(c, { wk: WB, project: PA, title: TA, kind: "subtitle" }).level, "post", "다른 번호");
  const d = PDOC(); delete d.domain; const c2 = S.parse(d, KINDS);
  const r = S.resolve(c2, { wk: WA, project: PA, title: TA, kind: "subtitle" });
  assert.equal(r.level, "post"); assert.equal(r.thread, false); assert.equal(r.href, "https://app.slack.com/client/TFAKE00001/CFAKE00011"); assert.match(r.note, /원글은 채널에서/);
});
t("헷갈리면 버림 — 같은 이름(NFC) 프로젝트 둘 · 한 채널 두 프로젝트 · 원글 겹침 · 허용 밖 채널 · 옛 스레드와 다름 · 틀린 프로젝트는 막힘(공통 방으로 안 샘)", () => {
  let d = PDOC(); d.projects[PA.normalize("NFD")] = { channel: "CFAKE00030" };
  let c = S.parse(d, KINDS);
  assert.equal(S.projState(c, PA), "blocked"); assert.ok(!c.bindings[WA], "막힌 프로젝트 원글도 버림");
  let r = S.resolve(c, { wk: WA, project: PA, title: TA, kind: "subtitle" });
  assert.equal(r.level, "entry", "공통 자막 방으로 새지 않음"); assert.match(r.note, /헷갈려/);
  d = PDOC(); d.projects[PB].channel = "CFAKE00011"; c = S.parse(d, KINDS);
  assert.equal(S.projState(c, PA), "blocked"); assert.equal(S.projState(c, PB), "blocked");
  d = PDOC(); d.bindings[WB] = { channel: "CFAKE00011", ts: "1234567890.000001", project: PA, title: "다른 일" }; c = S.parse(d, KINDS);
  assert.deepEqual(Object.keys(c.bindings), [], "한 원글이 두 일에 — 둘 다 버림");
  d = PDOC(); d.bindings[WB] = { channel: "CFAKE00020", ts: "1234567890.000002", project: PA, title: "다른 일" }; c = S.parse(d, KINDS);
  assert.ok(!c.bindings[WB], "프로젝트 가 원글이 나 채널에");
  d = PDOC(); d.bindings[WB] = { channel: "CFAKE00002", ts: "1234567890.000002", project: "정하지 않은 꾸민 프로젝트", title: "다른 일" }; c = S.parse(d, KINDS);
  assert.equal(S.resolve(c, { wk: WB, project: "정하지 않은 꾸민 프로젝트", title: "다른 일", kind: "subtitle" }).level, "post", "정하지 않은 프로젝트는 공통 방 원글");
  d = PDOC(); d.threads[WA] = "1234567890.000009"; c = S.parse(d, KINDS);
  assert.ok(!c.bindings[WA] && !c.threads[WA], "옛 스레드와 원글이 다르면 둘 다 버림");
  d = PDOC(); d.projects[PB] = { channel: "CFAKE00020", rooms: { subtitle: "cfake" } }; c = S.parse(d, KINDS);
  assert.equal(S.projState(c, PB), "blocked");
  for (const b of [null, "x", { channel: "CFAKE00011", ts: "1", project: PA, title: TA }, { channel: "CFAKE00011", ts: "1234567890.000001", project: "", title: TA }, { channel: "CFAKE00011", ts: "1234567890.000001", project: PA }]) {
    d = PDOC(); d.bindings = { [WB]: b }; c = S.parse(d, KINDS); assert.deepEqual(Object.keys(c.bindings), [], JSON.stringify(b));
  }
  d = PDOC(); d.projects = "x"; d.bindings = []; c = S.parse(d, KINDS); assert.ok(c && c.drop >= 2, "꼴이 틀린 projects · bindings 는 버림");
});
t("옛 threads — 원글 채널이 불분명하면 현재 방만 연다", () => {
  const c = S.parse(PDOC(), KINDS);
  let r = S.resolve(c, { wk: WC, project: "정하지 않은 꾸민 프로젝트", title: "옛 일", kind: "subtitle" });
  assert.equal(r.level, "room"); assert.equal(r.href, "https://app.slack.com/client/TFAKE00001/CFAKE00002");
  r = S.resolve(c, { wk: WC, project: PA, title: "옛 일", kind: "subtitle" });
  assert.equal(r.level, "projRoom"); assert.equal(r.thread, false);
  assert.equal(S.open(c, WC, "subtitle").thread, false);
});
/* ---------- 소속 방(spaces) · 지정(routes) (같은 날 확정) — 한 일은 한 건 · 원글 하나, 관련 방은 바로가기만 ---------- */
const PC = "꾸민 콘텐츠 채널", PD = "꾸민 광고 사업", TR = "꾸민 협업 제안 한 건";
const WR = "wk-dddd0004", WS = "wk-eeee0005";
const SDOC = () => { const d = PDOC();
  d.projects[PC] = { channel: "CFAKE00030", spaces: { video: { label: "꾸민 영상 채널", channel: "CFAKE00031" }, blog: { label: "꾸민 글 채널", channel: "CFAKE00032" } } };
  d.projects[PD] = { channel: "CFAKE00040", spaces: { brand: { label: "꾸민 브랜드", channel: "CFAKE00041" } } };
  d.routes = { [WR]: { project: PD, title: TR, space: "brand", related: [{ project: PC, space: "video" }, { project: PC, space: "" }] },
    [WS]: { project: PC, title: "꾸민 기본방 일", space: "" } };
  return d; };
t("소속 방 — 원글 › routes 소속 방 › 전문방 · 기본방 · 관련 방은 바로가기만(원글 · 대화 없음)", () => {
  const c = S.parse(SDOC(), KINDS);
  assert.deepEqual(S.spaces(c, PC).map(x => [x.key, x.label]), [["video", "꾸민 영상 채널"], ["blog", "꾸민 글 채널"]]);
  let r = S.resolve(c, { wk: WR, project: PD, title: TR, kind: "ads" });
  assert.equal(r.level, "space"); assert.equal(r.ch, "CFAKE00041"); assert.equal(r.space.label, "꾸민 브랜드");
  assert.deepEqual(r.related.map(x => [x.project, x.key, x.level, x.ch]), [[PC, "video", "space", "CFAKE00031"], [PC, "", "proj", "CFAKE00030"]]);
  assert.ok(r.related.every(x => /^https:\/\/app\.slack\.com\/client\//.test(x.href)), "관련은 채널 바로가기만(스레드 아님)");
  r = S.resolve(c, { wk: WS, project: PC, title: "꾸민 기본방 일", kind: "subtitle" });
  assert.equal(r.level, "proj", "space \"\" 는 기본방"); assert.equal(r.ch, "CFAKE00030");
  const d = SDOC(); d.bindings[WR] = { channel: "CFAKE00041", ts: "1234567890.000004", project: PD, title: TR };
  r = S.resolve(S.parse(d, KINDS), { wk: WR, project: PD, title: TR, kind: "ads" });
  assert.equal(r.level, "post", "검증된 원글이 먼저"); assert.equal(r.space.key, "brand"); assert.equal(r.related.length, 2);
  const m = S.routed(c, PC); assert.deepEqual(m.main, { [WS]: "" }); assert.deepEqual(m.rel, { [WR]: { from: PD, spaces: ["video", ""] } });
});
t("기존 전문방 원글은 유지하고 다른 사업방 원글은 열지 않는다", () => {
  const d = SDOC(), row = { wk: WR, project: PD, title: TR, kind: "subtitle" };
  d.projects[PD].rooms = { subtitle: "CFAKE00043" };
  d.projects[PD].spaces.other = { label: "꾸민 다른 사업", channel: "CFAKE00042" };
  const b = d.bindings[WR] = { channel: "CFAKE00043", ts: "1234567890.000004", project: PD, title: TR };
  const read = () => S.resolve(S.parse(d, KINDS), row);
  assert.equal(read().level, "post");
  b.channel = "CFAKE00042";
  assert.equal(read().thread, false);
  assert.equal(read().ch, "CFAKE00041");
  d.routes[WR].space = "other";
  assert.equal(read().level, "post");
  delete d.routes[WR];
  assert.equal(read().thread, false);
  b.channel = "CFAKE00043";
  d.routes[WR] = { project: PD, title: TR, space: "missing" };
  assert.equal(read().thread, false);
  d.routes[WR].space = "brand";
  d.projects[PD].spaces.other.channel = "CFAKE00041";
  assert.equal(read().thread, false);
});
t("소속 방 — 프로젝트 · 제목이 다르면 소속 방 안 염 · 없는 칸 · 막힌 프로젝트 · 원글과 다른 지정은 버림 · 관련 줄만 버림", () => {
  const c = S.parse(SDOC(), KINDS);
  let r = S.resolve(c, { wk: WR, project: PC, title: TR, kind: "ads" });
  assert.notEqual(r.level, "space"); assert.match(r.note, /소속 방은 열지 않아요/); assert.deepEqual(r.related, []);
  r = S.resolve(c, { wk: WR, project: PD, title: TR + " 2", kind: "ads" }); assert.equal(r.level, "proj"); assert.match(r.note, /소속 방은 열지 않아요/);
  let d = SDOC(); d.routes[WR].space = "nope"; assert.ok(!S.parse(d, KINDS).routes[WR], "없는 칸");
  d = SDOC(); d.routes[WR].project = "정하지 않은 꾸민 프로젝트"; assert.ok(!S.parse(d, KINDS).routes[WR], "정하지 않은 프로젝트");
  d = SDOC(); d.bindings[WR] = { channel: "CFAKE00030", ts: "1234567890.000004", project: PC, title: TR }; let c2 = S.parse(d, KINDS);
  assert.ok(!c2.routes[WR] && !c2.bindings[WR], "원글과 다른 프로젝트 지정 — 둘 다 버림");
  d = SDOC(); d.routes[WR].related = [{ project: PD, space: "brand" }, { project: PC, space: "zzz" }, { project: PC, space: "video" }, { project: PC, space: "video" }, "x"];
  assert.deepEqual(S.parse(d, KINDS).routes[WR].related, [{ project: PC, space: "video" }], "관련 줄만 버림(주 칸과 같음 · 없는 칸 · 겹침 · 꼴)");
  d = SDOC(); d.projects[PC].spaces.Bad = { label: "x", channel: "CFAKE00033" }; d.projects[PC].spaces.nolabel = { label: " ", channel: "CFAKE00034" }; d.projects[PC].spaces.badch = { label: "y", channel: "c1" };
  c2 = S.parse(d, KINDS); assert.deepEqual(Object.keys(c2.projects[PC].spaces), ["video", "blog"], "틀린 칸만 버림");
  d = SDOC(); d.projects[PD].spaces.brand.channel = "CFAKE00031"; c2 = S.parse(d, KINDS);
  assert.equal(S.projState(c2, PC), "blocked"); assert.equal(S.projState(c2, PD), "blocked"); assert.deepEqual(Object.keys(c2.routes), [], "한 채널이 두 프로젝트 칸에 — 둘 다 막힘 · 지정도 버림");
});
/* ---------- 📱 아이폰 · 아이패드 — Slack 공식 앱 링크(slack://channel?team=&id=) (2026-12-29) ---------- */
t("아이폰 판별 — iPhone · iPad · iPod · 터치 맥(아이패드 데스크톱 모드)만 · 맥 · 안드로이드 · 빈 값은 아님", () => {
  assert.equal(S.isIOS({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148", maxTouchPoints: 5 }), true);
  assert.equal(S.isIOS({ userAgent: "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)", maxTouchPoints: 5 }), true);
  assert.equal(S.isIOS({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15", maxTouchPoints: 5 }), true, "아이패드 데스크톱 모드");
  assert.equal(S.isIOS({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15", maxTouchPoints: 0 }), false, "맥");
  assert.equal(S.isIOS({ userAgent: "Mozilla/5.0 (Linux; Android 15) Mobile", maxTouchPoints: 5 }), false);
  for (const v of [null, undefined, {}, { userAgent: 7 }]) assert.equal(S.isIOS(v), false);
});
t("앱 링크 — 웹 주소를 그대로 대조해 등록된 팀 · 채널만 slack://channel 로 · 원글은 웹 주소 그대로 두고 앱은 그 채널", () => {
  const c = S.parse(SDOC(), KINDS), app = ch => "slack://channel?team=TFAKE00001&id=" + ch;
  for (const ch of ["CFAKE00001", "CFAKE00002", "CFAKE00010", "CFAKE00011", "CFAKE00031", "CFAKE00041"])
    assert.deepEqual(S.native(c, "https://app.slack.com/client/TFAKE00001/" + ch), { kind: "channel", app: app(ch), web: "https://app.slack.com/client/TFAKE00001/" + ch, ch }, ch);
  const post = S.resolve(c, { wk: WA, project: PA, title: TA, kind: "subtitle" });
  assert.equal(post.level, "post");
  assert.deepEqual(S.native(c, post.href), { kind: "post", app: app("CFAKE00011"), web: "https://fake-co.slack.com/archives/CFAKE00011/p1234567890000001", ch: "CFAKE00011" });
  /* resolve · place · spaces 가 내는 모든 웹 주소는 앱 링크로 바뀐다 */
  const outs = [S.resolve(c, { wk: WR, project: PD, title: TR, kind: "ads" }), S.place(c, PA, "subtitle"), S.place(c, "", "voice"), S.place(c, "", "")].concat(S.spaces(c, PC));
  outs.concat(outs[0].related).forEach(x => assert.ok(S.native(c, x.href), x.href));
});
t("앱 링크 — 등록 안 된 채널 · 다른 팀 · 다른 집 · 꾸민 원글 · 덧붙인 꼴은 바꾸지 않음(null)", () => {
  const c = S.parse(SDOC(), KINDS);
  for (const h of [
    "https://app.slack.com/client/TFAKE00001/CFAKE00099",          /* 등록 안 된 채널 */
    "https://app.slack.com/client/TFAKE00002/CFAKE00001",          /* 다른 팀 */
    "https://app.slack.com/client/TFAKE00001/CFAKE00001/",
    "https://app.slack.com/client/TFAKE00001/CFAKE00001?x=1",
    "https://app.slack.com/client/TFAKE00001/CFAKE00001#x",
    "http://app.slack.com/client/TFAKE00001/CFAKE00001",
    "https://evil.io/client/TFAKE00001/CFAKE00001",
    "https://app.slack.com.evil.io/client/TFAKE00001/CFAKE00001",
    "https://other-co.slack.com/archives/CFAKE00011/p1234567890000001",   /* 다른 회사 주소 */
    "https://fake-co.slack.com/archives/CFAKE00011/p1234567890000009",    /* 등록 안 된 원글 */
    "https://fake-co.slack.com/archives/CFAKE00099/p1234567890000001",
    "https://fake-co.slack.com/archives/CFAKE00011/p1234567890000001?thread_ts=1",
    "slack://channel?team=TFAKE00001&id=CFAKE00001", "javascript:alert(1)", "", null, 7])
    assert.equal(S.native(c, h), null, String(h));
  assert.equal(S.native(null, "https://app.slack.com/client/TFAKE00001/CFAKE00001"), null);
  const d = PDOC(); delete d.domain; const c2 = S.parse(d, KINDS);
  assert.equal(S.native(c2, "https://fake-co.slack.com/archives/CFAKE00011/p1234567890000001"), null, "회사 주소 없는 설정은 원글 주소를 받지 않음");
  assert.equal(S.native(c2, S.resolve(c2, { wk: WA, project: PA, title: TA, kind: "subtitle" }).href).kind, "channel", "회사 주소 없으면 원글 채널 링크");
  assert.equal(S.appUrl(c, "CFAKE00099"), ""); assert.equal(S.appUrl(c, "CFAKE00001&id=CFAKE00002"), ""); assert.equal(S.appUrl(Object.assign({}, c, { team: "T1" }), "CFAKE00001"), "");
  const blocked = SDOC(); blocked.projects[PD].spaces.brand.channel = "CFAKE00031"; const c3 = S.parse(blocked, KINDS);
  assert.equal(S.native(c3, "https://app.slack.com/client/TFAKE00001/CFAKE00041"), null, "막힌 프로젝트 채널은 등록으로 안 침");
});
t("코드에 실제 번호 · 회사 주소 없음(꾸민 값만)", () => {
  const fs = require("node:fs"), path = require("node:path");
  for (const f of ["src/talk-slack.js", "src/home-talkhub.js", "tests/home/talkhub.mjs", "tests/home/talkslack-ios.mjs", "tests/home/talkslack.cjs"]) {
    const s = fs.readFileSync(path.join(__dirname, "../..", f), "utf8");
    const ids = (s.match(/\b[TCG][A-Z0-9]{8,12}\b/g) || []).filter(x => !/FAKE/.test(x) && !/^(T|C|G)[A-Z]+$/.test(x));
    assert.deepEqual(ids, [], f + " 에 실제 같은 번호: " + ids);
    if (/cjs$/.test(f)) continue;   /* 이 시험 파일은 틀린 주소 모양을 일부러 적는다 */
    const hosts = [...new Set(s.match(/[a-z0-9-]+\.slack\.com/g) || [])].filter(h => !/^(fake-co|app|example)\.slack\.com$/.test(h));
    assert.deepEqual(hosts, [], f + " 에 회사 주소: " + hosts);
  }
});
console.log((bad ? "✗ " : "✓ ") + (n - bad) + "/" + n);
process.exit(bad ? 1 : 0);
