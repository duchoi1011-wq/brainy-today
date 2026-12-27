#!/usr/bin/env node
/* 🎬 자세·영상(src/pose-vid.js PSV · src/home-wopose.js) 회귀 — 꾸민 자료만(실제 위키 · 기록 없음), 브라우저 · 바깥 연결 없음.
   1 이름 잇기 PSV.match — 세기 줄 hint · 「운동 · 자세」 · 운동 이름(★ 먼저 · 숨김 빼기) · 자세 이름 한 곳 · 여러 곳(고르기) · 없음(찾기 · 저절로 안 이음) · 이 기기에서 고른 연결 · 없어진 연결
   2 찾기 PSV.search — 띄어쓰기 · 대소문자 무시 · 여러 낱말 · 숨김 빼기 · ★ 먼저 · 빈 말 = ★ 자세
   3 영상 규칙 — 자세 · 장면 시점 · 출처 영상 id 를 모르면 재생 없음(다른 영상으로 안 메움) · 끝 3초 · 운동 자세 앱과 같은 계산(pose-play.js 가 PSV 를 씀)
   4 원본에 이어 붙인 자리(정적) — 홈 · 운동 자세 둘 다 pose-vid.js 하나 · 기록 묶음 · 세기 줄 · 세는 중 · 쉬는 중 단추 · 누르기 전 자료 안 받음
   돌리기: node tests/home/wopose.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const src = (f) => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
const PSV = require(path.join(ROOT, "src", "pose-vid.js"));
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log("✗ " + m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — 받음 " + JSON.stringify(a) + " · 기대 " + JSON.stringify(b));

const D = { ex: [
  { name: "풀업", file: "풀업", part: "등", forms: [{ "이름": "와이드 그립", "시점": "1:00", vid: "pullwide001" }, { "이름": "친업", "시점": "2:00", vid: "pullchin001" }, { "이름": "숨긴 자세", vid: "pullhide001" }] },
  { name: "런지", file: "런지", part: "하체", yt: "lungeyt0001",
    srcs: [{ raw: "코치A", vid: "lungeA00001", sec: 100, ch: "코치A", title: "런지 #하체" }, { raw: "코치B", vid: "", sec: 40 }],
    forms: [{ "이름": "백 런지", "시점": "1:05", src: "코치A", scenes: [{ lab: "시작", t: "0:40" }, { lab: "끝", t: "2:30", main: true }, { lab: "다른 코치", t: "0:10", src: "코치B" }] },
      { "이름": "걷는 런지", "시점": "0:20", src: "코치B" }] },
  { name: "덤벨 컬", file: "덤벨 컬", part: "팔", forms: [{ "이름": "해머 컬", vid: "curlhammer1" }] },
  { name: "해머 운동", file: "해머 운동", part: "팔", forms: [{ "이름": "해머 컬", vid: "hammerhm001" }] },
  { name: "숨긴 운동", file: "숨긴 운동", part: "등", forms: [{ "이름": "비밀 자세 (글)" }] }
] };
const PREF = { ffav: ["풀업|친업", "📚|정보"], hidden: ["f:풀업|숨긴 자세", "e:숨긴 운동"] };
const key = (m) => m.kind === "form" ? m.e.name + "|" + m.f["이름"] + "|" + m.why : m.kind + ":" + m.why + ":" + (m.cands || []).map(x => x.e.name + "|" + x.f["이름"]).join(",");

/* 1 이름 잇기 */
eq(key(PSV.match(D, PREF, "아무 이름", { ex: "런지", form: "걷는 런지" })), "런지|걷는 런지|hint", "세기 줄이 아는 운동 · 자세가 먼저");
eq(key(PSV.match(D, PREF, "런지 · 백 런지", null)), "런지|백 런지|pair", "「운동 · 자세」 기록 이름");
eq(key(PSV.match(D, PREF, "  런지  ·  백 런지 ", null)), "런지|백 런지|pair", "띄어쓰기가 달라도 「운동 · 자세」");
const ex = PSV.match(D, PREF, "풀업", null);
eq(key(ex), "풀업|친업|ex", "운동 이름 = 종목 — ★ 자세가 먼저");
eq(ex.choices.map(f => f["이름"]), ["친업", "와이드 그립"], "고를 자세 — ★ 먼저 · 숨긴 자세 빠짐");
eq(key(PSV.match(D, {}, "풀업", null)), "풀업|와이드 그립|ex", "★ 이 없으면 위키 첫 자세");
eq(key(PSV.match(D, PREF, "와이드 그립", null)), "풀업|와이드 그립|form", "자세 이름이 한 곳에만 — 그 자세");
eq(key(PSV.match(D, PREF, "비밀 자세", null)), "숨긴 운동|비밀 자세 (글)|form", "자세 이름은 「(글)」 뗀 이름으로도(숨겼어도 기록 이름이 같으면)");
eq(key(PSV.match(D, PREF, "해머 컬", null)), "pick:many:덤벨 컬|해머 컬,해머 운동|해머 컬", "같은 자세 이름이 여러 운동 — 고르기(저절로 안 고름)");
const none = PSV.match(D, PREF, "런지 변형", null);
ok(none.kind === "pick" && none.why === "none" && none.q === "런지 변형", "같은 이름 없음 → 찾기 (저절로 안 이음): " + key(none));
ok(PSV.match(D, PREF, "런", null).kind === "pick", "한 글자 겹침으로 잇지 않음");
eq(key(PSV.match(D, PREF, "런지 변형", null, { "런지 변형": "런지|걷는 런지" })), "런지|걷는 런지|picked", "이 기기에서 고른 연결");
eq(key(PSV.match(D, PREF, "풀업", null, { "풀업": "풀업|와이드 그립" })), "풀업|와이드 그립|picked", "운동 이름 기록도 고른 자세가 먼저");
ok(PSV.match(D, PREF, "런지 변형", null, { "런지 변형": "런지|없어진 자세" }).kind === "pick", "고른 연결이 자료에서 없어지면 다시 고르기");
eq(key(PSV.match(D, PREF, "x", { ex: "없는 운동", form: "x" })), "pick:none:", "hint 가 자료에 없으면 이름으로 — 없으면 찾기(빈 결과)");
eq(key(PSV.match(D, PREF, "풀업 · 없는 자세", { ex: "풀업", form: "없는 자세" })), "pick:none:", "자세가 없어진 「운동 · 자세」 — 다른 자세로 안 메움");
eq(key(PSV.match({}, PREF, "풀업", null)), "pick:none:", "자료가 비어도 오류 없음");

/* 2 찾기 */
eq(PSV.search(D, PREF, "백런지").map(x => x.f["이름"]), ["백 런지"], "띄어쓰기 무시");
eq(PSV.search(D, PREF, "풀업").map(x => x.f["이름"]), ["친업", "와이드 그립"], "운동 이름으로 · ★ 먼저 · 숨김 빼기");
eq(PSV.search(D, PREF, "하체 걷는").map(x => x.f["이름"]), ["걷는 런지"], "여러 낱말 모두(부위 + 자세)");
eq(PSV.search(D, PREF, "").map(x => x.f["이름"]), ["친업"], "빈 말 = ★ 자세");
eq(PSV.search(D, PREF, "비밀").length, 0, "숨긴 운동은 찾기에서 빠짐");

/* 3 영상 규칙 */
const L = D.ex[1], bl = L.forms[0];
let p = PSV.playOfForm(L, bl, null);
eq([p.id, p.t, p.marks.length], ["lungeA00001", 65, 2], "자세 시점 1:05 · 장면 표(출처 영상 id 를 아는 장면만)");
eq([PSV.playOfForm(L, bl, 1).t, PSV.playOfForm(L, bl, 1).id], [150, "lungeA00001"], "장면 시점");
eq(PSV.ytStart(PSV.playOfForm(L, bl, 1)), 97, "시점이 영상 길이(100초) 이상이면 끝 3초 전");
eq(PSV.playOfForm(L, bl, 2), null, "장면 출처(코치B)의 영상 id 를 모르면 재생 없음 — 다른 영상으로 안 메움");
eq(PSV.playOfForm(L, L.forms[1], null), null, "자세 출처의 영상 id 를 모르면 재생 없음(운동 첫 영상 yt 로 안 메움)");
eq(PSV.playOfForm(D.ex[0], D.ex[0].forms[1], null).id, "pullchin001", "자세 vid");
eq(PSV.ytEmbed("pullchin001", 120).replace(/^https:\/\/www\.youtube(-nocookie)?\.com/, ""), "/embed/pullchin001?start=120&autoplay=1&playsinline=1&rel=0", "재생 주소 — 그 시점부터");
eq(PSV.howOf({ how: ["a"], "기준": "기준1 · 기준2" }), ["기준1", "기준2", "a"], "하면서 챙길 것 — 기준이 how 에 없으면 앞에");

/* 4 이어 붙인 자리(정적) */
const home = src("brainy-home.html"), pose = src("pose.html"), play = src("pose-play.js"), wc = src("home-wocount.js"), wp = src("home-wopose.js");
ok(/\/\*@include pose-vid\.js\*\//.test(home) && /\/\*@include pose-vid\.js\*\//.test(pose), "홈 · 운동 자세 둘 다 pose-vid.js 를 끼움");
ok(/\} = PSV;/.test(play) && !/^function playOfForm|^function formRes|^const ytOk/m.test(play), "pose-play.js 는 PSV 를 씀(같은 계산 두 벌 없음)");
ok(/const fnm = PSV\.fnm/.test(pose) && /const scenesOf = PSV\.scenesOf/.test(pose) && /const howOf = PSV\.howOf/.test(pose), "운동 자세 화면도 같은 이름 · 장면 · 챙길 것");
ok(/@include home-wopose\.js/.test(home) && /@include home-wopose\.css/.test(home), "홈에 끼움");
ok(/wpvCard\(g\.ex, \{ spot: "done" \}\)/.test(home), "기록 묶음(woDone — 지난 날 포함) 자세 카드");
ok(/wcSetsHtml\(it, ""\) \+ "<\/div>" \+ wcPoseCard\(it, "list"/.test(wc), "세기 목록 줄 자세 카드");
ok(/wcPoseCard\(it, "run"/.test(wc) && /wcPoseCard\(nx \|\| li, "rest"/.test(wc), "세는 중 · 쉬는 중(다음 운동) 자세 카드");
ok((wp.match(/fetch\("ps\.data\/main"\)/g) || []).length === 1 && /function psData/.test(wp) && /WPV\.psData\(\)/.test(wc) && !/fetch\("ps\.data\/main"\)/.test(wc), "ps.data/main 은 한 곳(psData) — 바로 세기와 같은 한 벌");
ok(/new IntersectionObserver/.test(wp) && !/ps\.data/.test((src("../build.py").match(/app_js\("home",[^\n]*/) || ["?ps.data"])[0]), "카드가 보일 때만 받기 · 홈 첫 로딩(colls)엔 없음");
ok(/ytEmbed/.test(wp) && !/<iframe/.test(wp), "iframe 은 ▶ 를 누른 뒤에만 만듦(글로 박지 않음)");

console.log(bad ? `\n${n - bad}/${n} 통과 — ${bad}개 실패` : `✓ 자세·영상 계산 ${n}개 모두 통과`);
process.exit(bad ? 1 : 0);
