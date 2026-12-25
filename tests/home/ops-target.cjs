#!/usr/bin/env node
/* 업무 카드 → 콘텐츠 기획 대본 직접 주소(src/home-ops-target.js) 단위 시험 — 꾸민 자료만, 브라우저 · 바깥 연결 없음.
   1 올바른 꼴 — 대본 링크 + 다음 줄 watch/s 키 · 직접 sc 명시 우선 · 재료/실행 위치 어느 절이든
   2 거절 — 호스트 · 경로 · 쿼리 · 조각 · 브랜드 다름 · 링크 둘 · watch/s 둘 · 절 둘 · 줄 어긋남 · 형식 깨짐
   3 연결 — task 만 · pw/#t 만 · 같은 프로젝트만 · 정확한 일치 유일 · T- 접두 · 노트 없음 · 강의/다른 앱 건드리지 않음
   돌리기: node tests/home/ops-target.cjs */
"use strict";
const path = require("path");
const T = require(path.join(__dirname, "..", "..", "src", "home-ops-target.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));

const H = "https://duchoi1011-wq.github.io/content-plan/";
const KEY = "가상 제목 / 열쇠 1";
const SCRIPT = (b, sc) => "- [기획 앱 대본](" + H + "?b=" + b + (sc ? "&sc=" + encodeURIComponent(sc) : "") + "#script)";
const EP = "새로운 도전";   // 가상의 편 이름(여러 단어도 가능)
const WATCH = (b, k, b2, ep) => "- [" + (ep === undefined ? EP : ep) + " 참고 영상](" + H + "?b=" + b + "#watch/s/" + encodeURIComponent(k) + ") · [채널 전체](" + H + "?b=" + (b2 || b) + "#watch)";
const note = (sec, lines, other) => "# 가상\n## 개요\n글\n## " + (sec || "재료") + "\n" + lines.join("\n") + "\n" + (other || "") + "\n## 로그\n- 끝\n";
const GOOD = note("재료", [SCRIPT("demo"), WATCH("demo", KEY)]);
const EXP = { href: "/content-plan/?b=demo&sc=" + encodeURIComponent(KEY) + "#script", label: "콘텐츠 기획 · 대본 열기" };
const proj = (body, extra) => ({ p1: { name: "가상 프로젝트", tasks: [{ title: "T-가상 대본 쓰기", body }].concat(extra || []) } });
const X = (o) => Object.assign({ id: "a1", kind: "task", project: "가상 프로젝트", href: "/brainy-today/pw/#t/" + encodeURIComponent("T-가상 대본 쓰기"), hrefWhere: "app" }, o || {});

t("1 올바른 꼴 — 다음 줄 watch/s 키로 대본 열쇠 · 직접 sc 우선 · 실행 위치 절도", () => {
  eq(T.parse(GOOD), { b: "demo", sc: KEY }, "기본");
  eq(T.parse(note("실행 위치", [SCRIPT("demo"), WATCH("demo", KEY)])), { b: "demo", sc: KEY }, "실행 위치 절");
  eq(T.parse(GOOD.replace(/\n/g, "\r\n")), { b: "demo", sc: KEY }, "CRLF");
  eq(T.parse(note("재료", [SCRIPT("demo", "직접 열쇠"), WATCH("demo", KEY)])), { b: "demo", sc: "직접 열쇠" }, "직접 sc 우선");
  eq(T.parse(note("재료", [SCRIPT("demo", "직접 열쇠")])), { b: "demo", sc: "직접 열쇠" }, "직접 sc 만");
  eq(T.target(X(), proj(GOOD)), EXP, "목적지 재구성");
  eq(T.target(X({ href: "../pw/#t/x" }), proj(note("재료", [SCRIPT("demo", "k")]))) , null, "작업실 태스크 이름이 노트와 다르면 null");
  ["새로운 도전", "한 편 두 편 세 편", "A b C", "제목", "편 (1) – 시즌/2"].forEach((ep) =>
    eq(T.parse(note("재료", [SCRIPT("demo"), WATCH("demo", KEY, undefined, ep)])), { b: "demo", sc: KEY }, "편 이름 임의: " + ep));
  const LIT = "- [새로운 도전 참고 영상](" + H + "?b=demo#watch/s/" + encodeURIComponent(KEY) + ") · [채널 전체](" + H + "?b=demo#watch)";
  eq(T.parse(note("재료", [SCRIPT("demo"), LIT])), { b: "demo", sc: KEY }, "실제 꼴 그대로");
});

t("2 거절 — 호스트 · 경로 · 쿼리 · 조각 · 브랜드 · 모호", () => {
  const bad = {
    "다른 호스트": note("재료", [SCRIPT("demo").replace("duchoi1011-wq.github.io", "evil.example"), WATCH("demo", KEY)]),
    "http": note("재료", [SCRIPT("demo").replace("https", "http"), WATCH("demo", KEY)]),
    "다른 경로": note("재료", [SCRIPT("demo").replace("/content-plan/", "/other/"), WATCH("demo", KEY)]),
    "포트 · user": note("재료", [SCRIPT("demo").replace("github.io", "github.io:8080"), WATCH("demo", KEY)]),
    "다른 쿼리": note("재료", [SCRIPT("demo").replace("?b=demo", "?b=demo&x=1"), WATCH("demo", KEY)]),
    "조각 다름": note("재료", [SCRIPT("demo").replace("#script", "#watch"), WATCH("demo", KEY)]),
    "브랜드 이상": note("재료", [SCRIPT("de mo"), WATCH("demo", KEY)]),
    "브랜드 슬래시": note("재료", [SCRIPT("a%2Fb"), WATCH("demo", KEY)]),
    "watch 브랜드 다름": note("재료", [SCRIPT("demo"), WATCH("other", KEY)]),
    "채널 전체 브랜드 다름": note("재료", [SCRIPT("demo"), WATCH("demo", KEY, "other")]),
    "참고 영상 꼬리 다름": note("재료", [SCRIPT("demo"), WATCH("demo", KEY).replace(" 참고 영상]", " 영상]")]),
    "편 이름 비어 있음": note("재료", [SCRIPT("demo"), WATCH("demo", KEY, undefined, "")]),
    "편 이름 공백뿐": note("재료", [SCRIPT("demo"), WATCH("demo", KEY, undefined, "  ")]),
    "편 이름에 대괄호": note("재료", [SCRIPT("demo"), WATCH("demo", KEY, undefined, "a]b[c")]),
    "채널 전체 글자 다름": note("재료", [SCRIPT("demo"), WATCH("demo", KEY).replace("[채널 전체]", "[전체]")]),
    "watch 줄 없음": note("재료", [SCRIPT("demo")]),
    "watch 줄 어긋남(빈 줄 끼임)": note("재료", [SCRIPT("demo"), "", WATCH("demo", KEY)]),
    "watch/s 키 둘": note("재료", [SCRIPT("demo"), WATCH("demo", KEY), "- 참고 " + H + "?b=demo#watch/s/zzz"]),
    "대본 링크 둘": note("재료", [SCRIPT("demo"), WATCH("demo", KEY), SCRIPT("demo2")]),
    "대본 링크 둘(절 둘에 하나씩)": "## 재료\n" + SCRIPT("demo", "a") + "\n## 실행 위치\n" + SCRIPT("demo", "b") + "\n",
    "재료 절 둘": GOOD + "## 재료\n- 또\n",
    "다른 절의 링크": "## 개요\n" + SCRIPT("demo", "k") + "\n",
    "링크 글자 다름": note("재료", ["- [기획 앱 대본 열기](" + H + "?b=demo#script)", WATCH("demo", KEY)]),
    "sc 중복": note("재료", ["- [기획 앱 대본](" + H + "?b=demo&sc=a&sc=b#script)"]),
    "sc 제어문자": note("재료", ["- [기획 앱 대본](" + H + "?b=demo&sc=a%0Ab#script)"]),
    "깨진 인코딩": note("재료", ["- [기획 앱 대본](" + H + "?b=demo&sc=%E0%A4%A#script)"]),
  };
  Object.keys(bad).forEach((k) => ok(T.parse(bad[k]) === null, "거절해야 함: " + k + " → " + JSON.stringify(T.parse(bad[k]))));
  ok(T.parse("") === null && T.parse(null) === null && T.parse(undefined) === null, "빈 노트");
});

t("3 연결 — task · pw/#t · 같은 프로젝트 · 정확한 일치 유일", () => {
  eq(T.target(X(), proj(GOOD)), EXP, "정상");
  eq(T.target(X({ href: "/brainy-today/pw/#t/가상 대본 쓰기" }), proj(GOOD)), EXP, "T- 없는 주소 · 인코딩 없는 제목");
  eq(T.target(X({ href: "../pw/#t/" + encodeURIComponent("가상대본쓰기") }), proj(GOOD)), EXP, "공백 차이는 무시(findTask 와 같은 규칙)");
  ok(T.target(X({ kind: "course" }), proj(GOOD)) === null, "강의는 건드리지 않음");
  ok(T.target(X({ kind: "plan" }), proj(GOOD)) === null, "task 아님");
  ok(T.target(X({ href: "" }), proj(GOOD)) === null, "주소 없음");
  ok(T.target(X({ hrefWhere: "home", href: "#t/x" }), proj(GOOD)) === null, "홈 안 해시");
  ok(T.target(X({ href: "/brainy-today/cw/#b/demo" }), proj(GOOD)) === null, "다른 앱 주소");
  ok(T.target(X({ href: "/brainy-today/pw/#p/x" }), proj(GOOD)) === null, "프로젝트 주소(#p) 아님");
  ok(T.target(X({ href: "/brainy-today/pw/#t/%E0%A4%A" }), proj(GOOD)) === null, "깨진 인코딩");
  ok(T.target(X({ project: "다른 프로젝트" }), proj(GOOD)) === null, "다른 프로젝트");
  ok(T.target(X({ project: "" }), proj(GOOD)) === null, "프로젝트 이름 없음");
  ok(T.target(X(), proj(GOOD, [{ title: "가상 대본 쓰기", body: GOOD }])) === null, "같은 이름 태스크 둘이면 모호");
  ok(T.target(X({ title: "T-가상 대본 쓰기" }), proj(GOOD)) !== null, "카드 제목이 같으면 통과(T- 접두 허용)");
  eq(T.target(X({ title: "가상대본쓰기" }), proj(GOOD)), EXP, "카드 제목 공백 차이는 무시");
  ok(T.target(X({ title: "다른 태스크" }), proj(GOOD)) === null, "카드 제목이 주소의 태스크와 다르면 거절");
  ok(T.target(X({ title: "" }), proj(GOOD)) === null, "빈 카드 제목은 다르다고 본다");
  ok(T.target(X({ title: 5 }), proj(GOOD)) === null, "카드 제목 형식 깨짐");
  const bt = proj(GOOD);
  [null, "문자열", 7, {}, { a: 1 }].forEach((tk) => { bt.p0 = { name: "가상 프로젝트", tasks: tk }; eq(T.target(X(), bt), EXP, "잘못된 tasks(" + JSON.stringify(tk) + ")는 무시하고 나머지로 계속"); delete bt.p0; });
  eq(T.target(X(), Object.assign({ pn: null, ps: "x", pn2: 3 }, proj(GOOD))), EXP, "잘못된 프로젝트 항목 무시");
  ok(T.target(X(), proj(GOOD, [null, 5, "x", { title: 7 }, {}])) !== null, "잘못된 태스크 항목 무시");
  ok(T.target(X(), proj({ not: "string" })) === null && T.target(X(), proj(123)) === null, "노트 본문이 문자열이 아니면 null");
  const two = proj(GOOD); two.p2 = { name: "다른 이름", tasks: [{ title: "T-가상 대본 쓰기", body: note("재료", [SCRIPT("other", "k")]) }] };
  eq(T.target(X(), two), EXP, "다른 프로젝트의 같은 이름은 무시");
  ok(T.target(X(), proj(GOOD.replace("대본", "글"))) === null, "노트 글자만 다르면 null");
  ok(T.target(X(), proj("")) === null && T.target(X(), proj(undefined)) === null, "노트 없음");
  ok(T.target(X(), {}) === null && T.target(X(), null) === null && T.target(null, proj(GOOD)) === null, "자료 없음");
  ok(T.target(X(), { p1: { name: "가상 프로젝트" } }) === null, "태스크 없음");
});

t("4 전역 opsWorkTarget — S.proj 를 읽는다 · 없으면 null", () => {
  ok(T.opsWorkTarget(X()) === null, "S 없음 → null");
  globalThis.S = { proj: proj(GOOD) };
  try { eq(T.opsWorkTarget(X()), EXP, "S.proj 반영"); S.proj = proj(note("재료", [SCRIPT("demo", "새")])); eq(T.opsWorkTarget(X()).href, "/content-plan/?b=demo&sc=%EC%83%88#script", "노트가 늦게 와도 부를 때마다 읽음"); }
  finally { delete globalThis.S; }
});

t("5 쿼리 sc 는 URLSearchParams 규칙 — + 는 공백 · %2B 는 + · watch/s 안 + 는 그대로", () => {
  const Q = (qs) => note("재료", ["- [기획 앱 대본](" + H + "?b=demo&sc=" + qs + "#script)"]);
  eq(T.parse(Q("one+two")), { b: "demo", sc: "one two" }, "sc=one+two → 공백");
  eq(T.parse(Q("one%2Btwo")), { b: "demo", sc: "one+two" }, "sc=one%2Btwo → + 문자");
  eq(T.parse(Q("one%20two")), { b: "demo", sc: "one two" }, "%20 → 공백");
  eq(T.target(X(), proj(Q("one+two"))).href, "/content-plan/?b=demo&sc=one%20two#script", "공백 키 재구성");
  eq(T.target(X(), proj(Q("one%2Btwo"))).href, "/content-plan/?b=demo&sc=one%2Btwo#script", "+ 키 재구성(%2B 유지)");
  ok(T.parse(Q("+one")) === null, "앞 + 는 공백이라 거절");
  const W = (k) => note("재료", [SCRIPT("demo"), "- [편 참고 영상](" + H + "?b=demo#watch/s/" + k + ") · [채널 전체](" + H + "?b=demo#watch)"]);
  eq(T.parse(W("one+two")), { b: "demo", sc: "one+two" }, "watch/s 안 + 는 + 그대로");
  eq(T.target(X(), proj(W("one+two"))).href, "/content-plan/?b=demo&sc=one%2Btwo#script", "watch/s + 키 → %2B 로 재구성");
  eq(T.parse(W("one%20two")), { b: "demo", sc: "one two" }, "watch/s %20 → 공백");
});

t("6 workHref — 서버 프로젝트가 비어도 새 필드로 · 엄격 검증 · 필드 없으면 기존 노트", () => {
  const W = (b, sc) => H + "?b=" + b + (sc ? "&sc=" + encodeURIComponent(sc) : "") + "#script";
  const E = { href: "/content-plan/?b=demo&sc=" + encodeURIComponent(KEY) + "#script", label: "콘텐츠 기획 · 대본 열기" };
  eq(T.target(X({ workHref: W("demo", KEY) }), {}), E, "projs 빈 객체");
  eq(T.target(X({ workHref: W("demo", KEY) }), null), E, "projs 없음");
  eq(T.target(X({ workHref: W("demo", KEY) }), proj(note("재료", [SCRIPT("other", "zz")]))), E, "노트보다 새 필드 우선");
  ["http://" + W("demo", KEY).slice(8), W("demo", KEY).replace("github.io", "evil.example"), W("demo", KEY).replace("/content-plan/", "/x/"),
   W("demo", KEY).replace("#script", "#watch"), W("demo"), W("demo", KEY).replace("?b=demo", "?sc=k"), W("de mo", KEY), W("demo", KEY) + "&x=1".replace("&", ""),
   H + "?b=demo&sc=a&x=1#script", "javascript:alert(1)", 5, {}, ["a"], W("demo", "k".repeat(201)), "x".repeat(2001)
  ].forEach((v, i) => ok(T.target(X({ workHref: v, workHrefBad: typeof v !== "string" || v.length > 2000 }), proj(GOOD)) === null, "잘못된 workHref 거절 #" + i + " (노트로 되돌아가지 않음)"));
  ok(T.target(X({ workHref: W("demo", KEY), kind: "course" }), {}) === null, "task 아님");
  ok(T.target(X({ workHref: W("demo", KEY), title: "다른 태스크" }), {}) === null, "카드 제목 불일치");
  ok(T.target(X({ workHref: W("demo", KEY), hrefWhere: "home", href: "#t/x" }), {}) === null, "pw/#t 아님");
  eq(T.target(X({ workHref: "" }), proj(GOOD)), EXP, "빈 값은 필드 없음 → 기존 노트");
  eq(T.target(X({ workHref: undefined }), proj(GOOD)), EXP, "필드 없음 → 기존 노트");
});

t("7 OPS.norm 부터 target 까지 — 서버 프로젝트 비어도 · 2000자 초과 거절", () => {
  const O = require(path.join(__dirname, "..", "..", "src", "home-ops.js"));
  const OPS = O.norm ? O : (O.OPS || globalThis.OPS);
  const doc = (wh) => ({ version: 1, updatedAt: 1, items: [{ id: "a1", state: "ready", kind: "task", project: "가상 프로젝트", title: "T-가상 대본 쓰기", href: "../pw/#t/" + encodeURIComponent("T-가상 대본 쓰기"), workHref: wh }] });
  const run = (wh) => { const it = OPS.norm(doc(wh), "https://duchoi1011-wq.github.io/brainy-today/").items[0]; return T.target(it, {}); };
  eq(run(H + "?b=demo&sc=" + encodeURIComponent(KEY) + "#script"), EXP, "norm → target");
  ok(run("x".repeat(2001)) === null && run(7) === null && run("http://evil.example/") === null, "잘못된 값 거절");
  const bare = doc(undefined); delete bare.items[0].workHref;
  const it = OPS.norm(bare, "https://duchoi1011-wq.github.io/brainy-today/").items[0];
  ok(it.workHref === "" && it.workHrefBad === false, "필드 없으면 비어 있음");
  eq(T.target(it, proj(GOOD)), EXP, "필드 없으면 기존 노트 연결");
});

console.log("\n" + pass + " 통과 · " + fail + " 실패");
process.exit(fail ? 1 : 0);
