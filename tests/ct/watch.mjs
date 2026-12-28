#!/usr/bin/env node
/* 🎬 레퍼런스 보기(src/content-watch.js, 2026-12-24 고르기 + 자세히 판) — 조립본 그대로 머리 없는 Chrome 으로. 서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.
   돌리기: python3 build.py && node tests/ct/watch.mjs      (SHOT=폴더 면 화면 사진)
   0 글 풀기(브라우저 없이) — 시각 · 질문 · 장면 · 추천(상한 없음) · 대본 영상 쓰임(추천 · 비교 · 뺌 · 적힘 · 바깥 링크) · 브랜드 전체 목록(중복 없음 · 다른 브랜드 안 섞임) · 시야 넓히기(뺀 것 · 링크 빠짐)
   1 #watch 채널 — 고른 한 편 자세히 + 고르기 목록 8편씩 쪽 · 대본 영상까지 전부 · 콘셉트 · 종류 거르기 · 🔭 시야 넓히기 · 링크 없는 곳은 한 줄 · 이스케이프 · 넘침 · 44px
   2 재생기 — 썸네일 자리에서 재생(in) · 다시 그려도 iframe 그대로 · 스크롤 · 다른 칸 → 작은 창(같은 iframe) · 크게 · 전체 · Esc 줄이기 · 끌어 옮기기(자리 남김) · 키우기 · 끄기
   3 Brainy 대화창이 열려도 재생 창이 그 밑에 숨지 않음(1280 · 390)
   4 👤 YouTube 내 계정(1280 · 390) — 재생기 바로 아래 · 켜기 = 이 기기 · 다음 재생부터(지금 재생 그대로 + 「↻ 다시 틀기」) · 끄기 = 지금 계정 재생 바로 nocookie 로 · 다시 열어도 선택 유지
     · 공식 로그인 · 계정 전환(새 탭 · 그 영상으로) · 원본 · 로그아웃은 방법 + 공식 화면만(로그아웃 주소 없음) · 「로그인됨」 표시 없음 · 크게 창 아래 한 줄 · 44px
   5 대본 카드 🎬 → #watch/s/<열쇠> — 대본 근거 영상 전부(비교 · 뺀 것 구분) · 바깥 링크 새 창 · 추천 채널 이유 · 적용 장면 · 컨펌 전/후 묶음 고르기
   6 맞는 것 없는 대본 → 「부족해요」 · 「근거 약함」
   7 📋 자료 한눈에 — 장면마다 · 출처 → 크게 재생 · 칸을 바꿔도 재생 이어짐
   8 뒤로 · 앞으로 · 주소로 바로 열기
   9 컨펌 전/후 탭 — 📝 대본(#watch/d · #watch/ok) · 일반 대본 칸(#script) · 특정 대본으로 가면 그 탭
   10 쓰기 없음 — ct.set · cmd 에 아무것도 안 씀
   11 한눈에 · 참고 페이지에서 바로 열기 */
import http from "node:http";
import vm from "node:vm";
import { readFileSync, existsSync, statSync, writeFileSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const XSS = "<img src=x onerror=window.__x=1>";
const V = { a1: "AAAAAAAAAA1", a2: "AAAAAAAAAA2", b1: "BBBBBBBBBB1", c1: "CCCCCCCCCC1", k1: "KKKKKKKKKK1", r1: "RRRRRRRRRR1", s1: "SSSSSSSSSS1", al: "LLLLLLLLLL1", pb: "PPPPPPPPPP1", no: "NNNNNNNNNN1", d1: "DDDDDDDDDD1", x9: "XXXXXXXXXX9" };
const LINK = "https://programs.example.com/plus/vod/1?type=tv";
const CH = [
  { group: "화면 · 동물 관찰", name: "꾸민 농장 가", url: "https://www.youtube.com/@fake-a", kind: "동물 관찰", from: "plan",
    take: "문을 먼저 보여 주기 · 관찰 첫 편 0:02 축사 안 무리, 0:10 출구, 1:18 풀밭. 2025년 편 0:13 빈 문, 0:25 문을 나서는 염소",
    example: "이동로 옆에 카메라를 고정한다. 빈 문부터 마지막 한 마리까지 둔다. 평소 문을 열면 제일 먼저 나오는 녀석이 있나요? 방목이 없으면 급수대로 바꾼다.",
    direction: `https://youtu.be/${V.a1}  · https://youtu.be/${V.a2}` },
  { group: "화면 · 동물 관찰", name: "꾸민 부르기 " + XSS, url: "https://www.youtube.com/@fake-b", kind: "동물 관찰", from: "plan",
    take: "부르면 누가 오는지 · 관찰 0:02·0:10 농장주 얼굴, 1:24 마당 전경. 설명란에서 귀가 신호를 소개한다",
    example: "평소 돌봄 신호를 주기 전 ‘오늘은 몇 마리나 돌아볼까요?’라고 묻는다. 사람과 무리가 함께 잡히는 거리에서 반응이 끝날 때까지 둔다. 평소에 부르는 말에 어떤 반응이 있나요? 반응이 없으면 그 침묵을 남긴다.",
    direction: `https://youtu.be/${V.b1}` },
  { group: "화면 · 계절과 부엌", name: "꾸민 부엌 다", url: "https://www.youtube.com/@fake-c", kind: "계절과 부엌", from: "plan",
    take: "도마 소리로 계절 잇기 · 관찰 0:56 반죽하는 손, 2:12 찜기",
    example: "밭의 시금치 초록을 가까이 찍는다. 오늘 식탁까지 따라갈 색은 무엇인가요? 같은 재료라고 단정하지 않는다.", direction: `https://youtu.be/${V.c1}` },
  { group: "소재 발굴 · 정체성", name: "꾸민 후보 라", url: `https://www.youtube.com/watch?v=${V.k1}`, grade: "후보", from: "plan", take: "염소 한 마리 이야기", example: "아침에 눈에 들어온 한 마리를 계속 따라간다." },
  { group: "소재 발굴 · 정체성", name: "꾸민 채널만 마", url: "https://www.youtube.com/@fake-m", from: "plan", take: "링크 없는 채널", example: "채널만 있다." },
  { group: "판매 · 선물 전에 확인할 것", name: "꾸민 상품 바", url: "https://example.com/p/1", from: "sales", product: "꾸민 상품", take: "구성과 보관법", example: "한 포 100mL, 냉장 보관." },
];
const BRAND = { id: "t1", name: "시험 레퍼런스", handle: "@t1", order: 1, one: "꾸민 한 줄", target: "꾸민 타깃", channels: CH,
  identity: { axes: ["축가"], pillars: [], needs: [] }, products: [{ name: "상품1", what: "꾸민", share: 5 }], roles: [], stages: [],
  concepts: [
    { id: "c0", title: "꾸민 관찰 콘셉트", on: true, dir: "염소 한 마리의 버릇을 따라간다. 부르면 오는지 예상과 실제를 본다.", shoot: "염소 눈높이로 낮추고 길게 찍는다.",
      refs: [{ name: "꾸민 농장 가", what: "무리가 문을 나설 때 누가 먼저인지 넓게 보여 준다.", url: `https://youtu.be/${V.a1}` }, { name: "꾸민 부르기 " + XSS, what: "평소처럼 불러 보고 반응을 담는다." }] },
    { id: "c1", title: "꾸민 부엌 콘셉트", on: true, dir: "제철 재료와 부엌 소리로 계절을 잇는다.", shoot: "도마 소리, 손끝.", refs: [{ name: "꾸민 부엌 다", what: "밭의 초록이 접시까지 간다." }] }],
  profileAt: iso(-86400000) };
const KW = { updatedAt: iso(-3600000), seeds: [{ word: "가단어", at: iso(-3600000) }], items: [{ kw: "가단어 연관", kind: "정체성", total: 500, seed: ["가단어"], comp: "낮음" }] };
const S1 = { id: "W-1", rec: "W-1", concept: "꾸민 관찰 콘셉트", title: "이름을 부르면 오는 염소가 있을까", status: "컨펌 대기",
  summary: "- **한 줄:** 부르면 염소가 올까 — 평소처럼 부르고 누가 오는지 본다.", shoot: "- [ ] 부르는 자리 고정 카메라 — 염소 눈높이 ⭐\n- [ ] 다가오는 녀석 발 클로즈업",
  todo: `- [ ] 평소에 부르는 이름 정리\n- [ ] 영어 제목 · 참고 https://youtu.be/${V.no}`,
  script: "**① 이야기 줄기**\n| 덩어리 | 무엇을 보여 주나 | 뼈대 |\n|---|---|---|\n| 도입 | 축사 앞 풀 뜯는 염소들 | 이 댓글 보고 궁금해졌어요 |\n| 부르기 | 고정 카메라 · 부르기 전 3초 → 부른 뒤 10초 | 평소 부르는 말 |\n| 실제 | 온 녀석 · 안 온 녀석 | 예상과 다른 부분만 |\n| 끝 | 다 같이 풀 뜯는 소리 | 배운 것 한 줄 |",
  why: { v: 1, refs: [{ title: "꾸민 근거 영상", url: `https://www.youtube.com/watch?v=${V.r1}`, ch: "꾸민 방송", use: "pick", why: "1:53 장면 댓글에 반응이 몰림", k: "made" },
    { title: "꾸민 뺀 영상", url: `https://youtu.be/${V.s1}`, use: "skip", why: "동요" },
    { title: "꾸민 비교 영상", url: `https://youtu.be/${V.al}`, use: "alt", why: "0:40 부르는 말이 너무 길다" },
    { title: "꾸민 방송 다시보기", url: LINK, use: "pick", why: "방송 원본", src: "꾸민 방송사" },
    { title: "꾸민 근거 영상 다시", url: `https://youtu.be/${V.r1}?t=95`, use: "pick", why: "같은 영상 다른 시각" }],
    pages: { base: [{ title: "꾸민 촬영방식", url: `https://www.youtube.com/watch?v=${V.pb}`, direction: "고정 카메라 한 대" }] } } };
const S2 = { id: "P-9", rec: "P-9", title: "꾸민 값 이야기 — 수입량 그래프와 보도자료", status: "제작안", summary: "- 숫자로 본 시장",
  script: "| 시간 | 화면 | 🔊 |\n|---|---|---|\n| 0:00–0:20 | 그래프 | 꾸민 숫자 |\n| 0:20–1:00 | 보도자료 화면 | 꾸민 대책 |", shoot: "", todo: "" };
const S3 = { id: "K-1", rec: "K-1", title: "꾸민 도시락 — 시금치 무쳐 나눈 점심", status: "제작안", summary: "- 1. 밭: 시금치 초록을 가까이\n- 2. 부엌: 무치기",
  script: "## 1. 밭에서 · 약 20초\n[밭의 시금치 초록]\n## 2. 부엌에서 · 약 40초\n[도마 소리 · 찜기]", shoot: "- [ ] 밭의 시금치 초록 클로즈업", todo: "" };
const S4 = { id: "D-1", rec: "D-1", concept: "꾸민 부엌 콘셉트", title: "꾸민 김장 — 배추 절이기", status: "확정", summary: "- 배추 절이기", script: "## 1. 절이기\n[소금 뿌리기]", shoot: "", todo: "",
  why: { refs: [{ title: "꾸민 김장 영상", url: `https://youtu.be/${V.d1}`, use: "pick", why: "0:30 절이는 손" }] } };
const S5 = { id: "Z-1", rec: "Z-1", brand: "t9", title: "다른 브랜드 대본", status: "초안", why: { refs: [{ title: "다른 브랜드 영상", url: `https://youtu.be/${V.x9}`, use: "pick" }] } };
const ITEMS = [S1, S2, S3, S4, S5];
const seed = () => ({ "ct.data/t1": BRAND, "ct.data/t1.kw": KW, "ct.set/t1": { updatedAt: iso(-60000), confirm: { "K-1": { at: iso(-3600000), title: S3.title } } }, "ct.data/t1.script": { updatedAt: iso(-60000), items: ITEMS } });

const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn) {
  try { await fn(); results.push([name, "통과"]); console.log(`✓ ${name}`); }
  catch (e) { results.push([name, "실패: " + e.message]); console.log(`✗ ${name}\n    ${e.message}`); }
}

/* 0 — 브라우저 없이 글 풀기 */
const SRC = readFileSync(join(HERE, "..", "..", "src", "content-watch.js"), "utf8");
const ctx = {}; vm.createContext(ctx); vm.runInContext(SRC.split("/* ── 화면 ── */")[0] + "\nthis.WATCH = WATCH;", ctx);
const W = ctx.WATCH;
await test("0 글 풀기 — 시각 · 두 편 · 질문 · 따옴표 물음표 · 장면", async () => {
  const cs = W.chans(BRAND);
  const a = cs[0]; ok(a.videos.length === 2 && a.videos[0].id === V.a1 && a.videos[1].id === V.a2, "두 영상 " + JSON.stringify(a.videos.map(v => v.id)));
  ok(a.videos[0].label === "첫 편" && a.videos[0].marks.map(m => m.t).join() === "2,10,78", "첫 편 시각 " + JSON.stringify(a.videos[0]));
  ok(a.videos[1].label === "2025년 편" && a.videos[1].marks.map(m => m.t).join() === "13,25", "2025년 편 시각 " + JSON.stringify(a.videos[1]));
  ok(a.ask.length === 1 && /제일 먼저 나오는 녀석이 있나요\?$/.test(a.ask[0]) && a.shoot.length === 2 && /급수대/.test(a.mind[0]), "질문 · 촬영 · 기억 " + JSON.stringify([a.shoot, a.ask, a.mind]));
  ok(a.concepts.length === 1 && a.concepts[0].title === "꾸민 관찰 콘셉트", "콘셉트 짝");
  const b = cs[1]; ok(b.videos[0].marks.map(m => m.t).join() === "2,10,84" && b.videos[0].marks[0].what === "농장주 얼굴", "같은 설명 두 시각 " + JSON.stringify(b.videos[0].marks));
  ok(b.notes.some(n => /귀가 신호/.test(n)), "시각 없는 메모");
  ok(b.shoot.length === 2 && /돌아볼까요\?’라고 묻는다\.$/.test(b.shoot[0]) && b.ask.length === 1 && /어떤 반응이 있나요\?$/.test(b.ask[0]), "따옴표 안 물음표에서 안 자름 " + JSON.stringify([b.shoot, b.ask]));
  ok(cs[3].videos[0].id === V.k1 && !cs[3].nObs, "링크 영상 · 시각 없음");
  ok(!cs[4].videos.length && cs[5].sales, "채널만 · 판매");
  ok(W.scenesOf(S1).map(s => s.name).join("/") === "도입/부르기/실제/끝", "표 장면 " + W.scenesOf(S1).map(s => s.name).join("/"));
  ok(W.scenesOf(S2)[0].name === "0:00–0:20 · 그래프", "시간 표 장면 " + W.scenesOf(S2)[0].name);
  ok(W.scenesOf(S3).map(s => s.name).join("/") === "밭에서/부엌에서", "## 장면 " + W.scenesOf(S3).map(s => s.name).join("/"));
  const M = W.model(Object.assign({}, BRAND), ITEMS), R = W.recommend(M, S1);
  ok(R.concept === "꾸민 관찰 콘셉트" && !R.weak && R.list[0].c.name.startsWith("꾸민 부르기"), "대본 1 추천 " + R.list.map(r => r.c.name + ":" + r.score.toFixed(2)).join(", "));
  ok(R.list[0].scene && R.list[0].scene.name === "부르기", "적용 장면 " + JSON.stringify(R.list[0].scene));
  ok(!("own" in R) && !W.channelPlan, "옛 상한(근거 3 · 추천 5) 없음");
  const U = W.scriptUses(S1), u = id => U.find(e => e.id === id);
  ok(U.length === 6 && new Set(U.map(e => e.id)).size === 6, "대본 하나 영상 6개 · 중복 없음 " + U.map(e => e.id + ":" + e.role).join(" "));
  ok(u(V.r1).role === "rec" && u(V.r1).marks.map(m => m.t).join() === "95,113", "고른 근거 · 1:53 + 링크 시각 " + JSON.stringify(u(V.r1).marks));
  ok(u(V.s1).role === "skip" && u(V.al).role === "alt" && u(V.al).marks[0].t === 40, "뺀 것 · 비교 구분");
  ok(u("u:" + LINK).role === "rec" && W.isLink(u("u:" + LINK)) && u("u:" + LINK).src === "꾸민 방송사", "바깥 링크(다시보기) " + JSON.stringify(u("u:" + LINK)));
  ok(u(V.pb).role === "rec" && /내 촬영방식 참고/.test(u(V.pb).where.join()), "참고 페이지 base");
  ok(u(V.no).role === "note" && /대본 본문에 적힘/.test(u(V.no).where.join()), "본문에 적힌 영상");
  const L = W.vidList(M, ITEMS, null), ids = L.map(e => e.id);
  ok(ids.length === new Set(ids).size, "중복 " + ids.join());
  const want = [V.a1, V.a2, V.b1, V.c1, V.k1, V.r1, V.s1, V.al, V.pb, V.no, V.d1, "u:" + LINK];
  ok(want.every(i => ids.includes(i)) && ids.length === want.length, "브랜드 영상 전부 · 상한 없음 " + ids.join());
  ok(!ids.includes(V.x9), "다른 브랜드 대본 영상이 섞임");
  ok(L.find(e => e.id === V.d1).concepts.join() === "꾸민 부엌 콘셉트" && L.find(e => e.id === V.s1).concepts.length === 0 && L.find(e => e.id === V.r1).concepts.join() === "꾸민 관찰 콘셉트", "콘셉트 분류");
  ok(W.cat(L.find(e => e.id === V.a1)) === "rec" && W.cat(L.find(e => e.id === V.al)) === "alt" && W.cat(L.find(e => e.id === V.s1)) === "skip", "종류");
  const Ls = W.vidList(M, ITEMS, "W-1"), sid = Ls.map(e => e.id);
  ok([V.r1, V.s1, V.al, V.pb, V.no, "u:" + LINK].every(i => sid.includes(i)) && !sid.includes(V.d1) && Ls.R && Ls.R.concept === "꾸민 관찰 콘셉트", "대본별 — 자기 영상 전부 " + sid.join());
  const Wd = W.wide(M, ITEMS, ["꾸민 관찰 콘셉트"], {}), wid = Wd.map(e => e.id);
  ok(wid.includes(V.d1) && wid.includes(V.c1) && !wid.includes(V.s1) && !wid.some(i => i.startsWith("u:")) && !wid.includes(V.r1), "시야 넓히기 " + wid.join());
  ok(/꾸민 김장/.test(Wd.find(e => e.id === V.d1).wide.why) && /0:30 절이는 손/.test(Wd.find(e => e.id === V.d1).wide.why), "왜 볼까 — 자료 그대로 " + JSON.stringify(Wd.find(e => e.id === V.d1).wide));
  ok(W.wide(M, ITEMS, [], {}).length === 0, "콘셉트 모르면 빈 목록");
  const R2 = W.recommend(M, S2); ok(R2.weak && R2.list.every(r => r.level === "약함"), "맞는 것 없음 " + JSON.stringify(R2.list.map(r => [r.c.name, r.score])));
  const R3 = W.recommend(M, S3); ok(R3.guess && R3.concept === "꾸민 부엌 콘셉트" && R3.list[0].c.name === "꾸민 부엌 다", "콘셉트 짐작 " + R3.concept + " " + R3.list.map(r => r.c.name));
});

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = process.env.CT_LIVE ? "https://duchoi1011-wq.github.io" : `http://127.0.0.1:${server.address().port}`;   /* CT_LIVE=1 — 배포된 판을 가짜 서버로 (실제 자료 안 건드림) */
const chrome = await launch({ width: 390, height: 844 });
const P = await openPage(chrome.port);
let logs = [];
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Page.javascriptDialogOpening", () => P.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}"); window.confirm = function () { return true; };` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function size(w) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: w < 700 ? 844 : 900, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
async function open(path, { w = 390, reset = true } = {}) {
  await size(w);
  if (reset) {
    await P.send("Page.navigate", { url: BASE + path.replace(/[?#].*$/, "").replace(/[^/]*$/, "version.txt") }); await sleep(120);
    await ev(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase("brainy-cache"); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed()))}); true`);
  }
  logs = [];
  await P.send("Page.navigate", { url: BASE + path });
  await sleep(300);
}
const ready = `typeof RAW !== "undefined" && RAW.t1 && RAW["t1.script"] && SETS_LIVE && DB && document.querySelector("#view .card")`;
const noErrors = () => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, "콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
const txt = () => ev(`document.getElementById("view").textContent.replace(/\\s+/g, " ")`);
const click = sel => ev(`(() => { const el = ${sel}; if (!el) return false; el.click(); return true; })()`);
const byText = (sel, re) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find(x => ${re}.test(x.textContent))`;
async function shot(name) { if (!process.env.SHOT) return; writeFileSync(join(process.env.SHOT, name + ".png"), Buffer.from((await P.send("Page.captureScreenshot", {})).data, "base64")); }
const layout = `(() => { const W = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth;
  const small = [...document.querySelectorAll("#view .wt-m, #view .wt-th, #view .wt-src, #view .wt-orig, #view [data-act^=watch], #view .wt-seg button, #view .sc-tabs button, #view .df-tabs button, #wt-dock button, #wt-dock a")].map(b => b.tagName === "INPUT" && b.closest("label") ? b.closest("label") : b).filter(b => b.offsetParent && b.getBoundingClientRect().height < 43.5).map(b => b.className + ":" + Math.round(b.getBoundingClientRect().height) + ":" + b.textContent.slice(0, 20));
  return { sw, W, small }; })()`;

const dock = `(() => { const d = document.getElementById("wt-dock"); if (!d) return null; const f = d.querySelector("iframe"), r = d.getBoundingClientRect();
  return { mode: d.dataset.mode, src: f && f.getAttribute("src"), x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom, W: innerWidth, H: innerHeight }; })()`;
const rows = `[...document.querySelectorAll("#view .wt-lst:not(.wt-wide) .wt-it .wt-itx")].map(b => b.dataset.id)`;
const wideRows = `[...document.querySelectorAll("#view .wt-wide .wt-it .wt-itx")].map(b => b.dataset.id)`;

for (const w of [390, 1280]) {
  await test(`${w} 1 #watch 채널 — 자세히 + 고르기 목록 · 쪽 · 대본 영상 전부 · 거르기 · 시야 넓히기 · 한 줄 안내`, async () => {
    await open("/content-plan/index.html?b=t1#watch", { w });
    await waitFor(ready + ` && document.querySelector("#view .wt-pk #wt-det")`, 10000, "고르기 화면");
    const t = await txt();
    ok(/🎬 레퍼런스 보기/.test(t) && /채널 기본 추천/.test(t) && /대본별 추천 · 5/.test(t) && /📝 대본 · 전 3 · 후 2/.test(t), "머리: " + t.slice(0, 260));
    ok(/채널 영상 11편 · 바깥 링크 1개/.test(t), "영상 수(채널 + 콘셉트 + 대본 근거 전부 · 바깥 링크는 따로): " + (t.match(/채널 영상 \d+편[^0-9]{0,10}\d*/) || [""])[0]);
    const cnt = await ev(`document.querySelector("#view .wt-lst .wt-cnt").textContent.replace(/\\s+/g, " ").trim()`); ok(/^총 \d+개/.test(cnt) && !/편/.test(cnt.split("·")[0]), "바깥 링크가 섞인 집계는 「편」 아닌 「개」: " + cnt);
    let r = await ev(rows); ok(r.length === 8, "한 쪽 8편 " + r.length);
    ok(/1 \/ 2/.test(t), "쪽 표시");
    await click(`document.querySelector('#view [data-act="watchpg"][data-v="1"]')`);
    await waitFor(`${rows}.length === 4`, 3000, "2쪽 4편");
    const all = r.concat(await ev(rows)); ok(new Set(all).size === 12 && all.includes(V.r1) && all.includes(V.d1) && all.includes("u:" + LINK) && !all.includes(V.x9), "전부 · 다른 브랜드 없음 " + all.join());
    const chips = await ev(`[...document.querySelectorAll('#view [data-act="watchc"]')].map(b => b.textContent.replace(/\\s+/g, " ").trim())`);
    ok(chips[0].startsWith("전체 12") && chips.some(c => /^꾸민 관찰 콘셉트 \d+$/.test(c)) && chips.some(c => /^꾸민 부엌 콘셉트 \d+$/.test(c)) && chips.some(c => /^기타 \d+$/.test(c)), "콘셉트 칩 " + chips.join(" | "));
    await click(`document.querySelector('#view [data-act="watchc"][data-v="꾸민 부엌 콘셉트"]')`);
    await waitFor(`${rows}.includes("${V.d1}") && !${rows}.includes("${V.r1}")`, 3000, "부엌 콘셉트만");
    let wd = await ev(wideRows); ok(wd.includes(V.r1) || wd.includes(V.b1), "부엌 밖 시야 넓히기 " + wd.join());
    ok(!wd.includes(V.s1) && !wd.some(i => i.startsWith("u:")), "뺀 영상 · 바깥 링크는 시야 넓히기에 없음 " + wd.join());
    await click(`document.querySelector('#view [data-act="watchc"][data-v=""]')`);
    await click(`document.querySelector('#view [data-act="watchf"][data-v="skip"]')`);
    await waitFor(`${rows}.join() === "${V.s1}"`, 3000, "뺀 것만");
    ok(/뺀 영상/.test(await txt()), "뺀 영상 표시");
    await click(`document.querySelector('#view [data-act="watchf"][data-v="all"]')`);
    await waitFor(`${rows}.length === 8`, 3000, "전체로");
    wd = await ev(wideRows); ok(wd.includes(V.k1) && !wd.includes(V.s1), "채널 기본 시야 넓히기(켠 콘셉트 밖) " + wd.join());
    ok(/🔭 시야 넓히기/.test(await txt()), "시야 넓히기 칸");
    await click(`document.querySelector('#view .wt-wide .wt-itx[data-id="${V.k1}"]')`);
    await waitFor(`document.querySelector("#wt-det").dataset.id === "${V.k1}" && /🔭 왜 볼까/.test(document.querySelector("#wt-det").textContent)`, 3000, "넓히기 자세히");
    const t2 = await txt();
    ok(/영상 링크가 없는 레퍼런스 1곳/.test(t2) && /판매 자료 1개/.test(t2) && !/꾸민 채널만 마/.test(t2) && !/꾸민 상품 바/.test(t2), "링크 없는 곳은 한 줄로만: " + (t2.match(/바깥 링크.{0,160}|영상 링크가 없는.{0,120}/) || [""])[0]);
    ok(!(await ev(`window.__x || 0`)) && !(await ev(`!!document.querySelector("#view img[src=x]")`)), "이스케이프");
    const L = await ev(layout); ok(L.sw <= L.W, `가로 넘침 ${L.sw}>${L.W}`); if (w < 700) ok(!L.small.length, "44px 미만: " + L.small.slice(0, 4).join(" | "));
    if (w >= 900) { const g = await ev(`(() => { const a = document.querySelector("#wt-det").getBoundingClientRect(), b = document.querySelector(".wt-lst").getBoundingClientRect(); return { a: a.left, b: b.left }; })()`); ok(Math.abs(g.b - g.a) > 100, "넓은 화면 두 칸(목록 | 자세히) " + JSON.stringify(g)); }
    ok(!(await ev(`!!document.querySelector("#view .nbar")`)), "다음 단계 줄이 보임");
    await shot("watch-ch-" + w);
    noErrors();
  });
}

await test("390 2 재생기 — 그 자리 · 다시 그리기 · 스크롤 · 다른 칸 → 작은 창 · 크게 · 전체 · Esc · 끌기 · 키우기 · 끄기", async () => {
  await open("/content-plan/index.html?b=t1#watch", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#wt-det .wt-big")`, 10000, "자세히 썸네일");
  const id0 = await ev(`document.querySelector("#wt-det").dataset.id`);
  await click(`document.querySelector('#wt-det [data-act="watchplay"]')`);
  await waitFor(`document.querySelector("#wt-dock iframe")`, 3000, "재생");
  let d = await ev(dock);
  ok(d.mode === "in" && d.src.startsWith(`https://www.youtube-nocookie.com/embed/${id0}?start=`) && /playsinline=1/.test(d.src), "썸네일 자리에서 재생 " + JSON.stringify(d));
  const sl = await ev(`(r => ({ x: r.left, y: r.top, w: r.width }))(document.getElementById("wt-slot").getBoundingClientRect())`);
  ok(Math.abs(sl.x - d.x) < 2 && Math.abs(sl.y - d.y) < 2 && Math.abs(sl.w - d.w) < 2, "자리 맞음 " + JSON.stringify([sl, d]));
  ok(/▶ 재생 중/.test(await txt()) && await ev(`!!document.querySelector('#wt-det [data-act="watchsize"][data-v="full"]')`), "자세히 칸 크기 단추");
  await ev(`window.__frame = document.querySelector("#wt-dock iframe"); render(); true`);
  ok(await ev(`document.querySelector("#wt-dock iframe") === window.__frame`), "다시 그리면 iframe 이 새로 생김(영상 끊김)");
  await ev(`window.scrollTo(0, document.documentElement.scrollHeight); true`);
  await waitFor(`document.getElementById("wt-dock").dataset.mode === "mini"`, 3000, "스크롤 → 작은 창");
  d = await ev(dock); ok(d.b <= d.H && d.r <= d.W && d.x >= 0, "작은 창 화면 안 " + JSON.stringify(d));
  ok(await ev(`(() => { const k = document.getElementById("wt-dock"), cs = s => getComputedStyle(k.querySelector(s)); return cs(".wt-dh").display === "none" && cs(".wt-dc").display === "none" && cs(".vf-mini").opacity === "0" && k.querySelectorAll(".vf-mini .vf-mb").length === 5; })()`), "작은 창 = 영상만(위 메뉴 · 아래 칸 없음 · 단추는 누를 때만)");
  await click(`document.querySelector('#wt-dock .vf-home')`);
  await waitFor(`document.getElementById("wt-dock").dataset.mode === "in" && window.__frame === document.querySelector("#wt-dock iframe")`, 3000, "작은 창 원래 화면 → 그 자리");
  await click(`document.querySelector('nav [data-tab="script"], .subnav [data-tab="script"]')`);
  await waitFor(`location.hash === "#script" && document.getElementById("wt-dock") && document.getElementById("wt-dock").dataset.mode === "mini"`, 5000, "다른 칸 → 작은 창");
  ok(await ev(`document.querySelector("#wt-dock iframe") === window.__frame`), "칸을 옮기면 영상이 끊김");
  // 끌어 옮기기 — 영상 한가운데를 잡고(진짜 마우스)
  const g = await ev(`(r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 }))(document.getElementById("wt-dock").getBoundingClientRect())`);
  await P.send("Input.dispatchMouseEvent", { type: "mousePressed", x: g.x, y: g.y, button: "left", clickCount: 1 });
  for (const k of [1, 2, 3, 4]) await P.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: g.x - 30 * k, y: g.y - 60 * k, button: "left", buttons: 1 });
  await P.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: g.x - 120, y: g.y - 240, button: "left", clickCount: 1 });
  await sleep(150);
  const d2 = await ev(dock), pos = await ev(`JSON.parse(localStorage.getItem("ct.wtPos") || "null")`);
  ok(Math.abs(d2.y - (d.y - 240)) < 30 || (pos && Math.abs(pos.y - d2.y) < 2 && d2.y < d.y - 100), "끌어 옮김 " + JSON.stringify([d, d2, pos]));
  ok(pos && Math.abs(pos.x - d2.x) < 2, "자리 남김 " + JSON.stringify(pos));
  ok(await ev(`document.querySelector("#wt-dock iframe") === window.__frame`), "끌면 영상이 끊김");
  await ev(`render(); true`); const d3 = await ev(dock); ok(Math.abs(d3.x - d2.x) < 2 && Math.abs(d3.y - d2.y) < 2, "다시 그려도 옮긴 자리 " + JSON.stringify([d2, d3]));
  // 두 번 누르기(진짜 마우스) → 창 자체가 커짐 · 또 두 번 → 작게
  const mid = async () => ev(`(r => ({ x: r.left + r.width / 2, y: r.top + r.height / 3 }))(document.getElementById("wt-dock").getBoundingClientRect())`);
  const dbl = async () => { const m = await mid(); for (const n of [1, 2]) { await P.send("Input.dispatchMouseEvent", { type: "mousePressed", x: m.x, y: m.y, button: "left", clickCount: n }); await P.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: m.x, y: m.y, button: "left", clickCount: n }); } await sleep(400); };
  await sleep(500); await dbl();
  const dg = await ev(`(() => { const k = document.getElementById("wt-dock"), r = k.getBoundingClientRect(); return { big: k.classList.contains("vf-big"), w: Math.round(r.width), iw: innerWidth, mode: k.dataset.mode }; })()`);
  ok(dg.big && Math.abs(dg.w - Math.min(dg.iw - 20, 560)) <= 1 && dg.mode === "mini", "두 번 누르면 창이 화면 폭 - 20(최대 560) " + JSON.stringify(dg));
  await sleep(500); await dbl();
  ok(!(await ev(`document.getElementById("wt-dock").classList.contains("vf-big")`)), "또 두 번 = 다시 작게");
  // 왼쪽 밖으로 밀면 숨고 탭만 · 탭 누르면 다시
  await sleep(500); const m0 = await mid();
  await P.send("Input.dispatchMouseEvent", { type: "mousePressed", x: m0.x, y: m0.y, button: "left", clickCount: 1 });
  for (const k of [1, 2, 3, 4, 5, 6]) await P.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: Math.max(0, m0.x - 80 * k), y: m0.y, button: "left", buttons: 1 });
  await P.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 0, y: m0.y, button: "left", clickCount: 1 }); await sleep(400);
  const tk = await ev(`(() => { const k = document.getElementById("wt-dock"), t = k.querySelector(".vf-tab"), r = t.getBoundingClientRect(); return { tucked: k.classList.contains("vf-tucked"), tl: Math.round(r.left), tw: Math.round(r.width), shown: getComputedStyle(t).display !== "none", same: window.__frame === k.querySelector("iframe") }; })()`);
  ok(tk.tucked && tk.tl === 0 && tk.tw === 26 && tk.shown && tk.same, "왼쪽 밖으로 밀면 숨고 가장자리에 탭만(같은 영상) " + JSON.stringify(tk));
  await sleep(500); await click(`document.querySelector('#wt-dock .vf-tab')`); await sleep(400);
  const ut = await ev(dock); ok(!(await ev(`document.getElementById("wt-dock").classList.contains("vf-tucked")`)) && ut.x >= 0 && ut.x < 10, "탭 누르면 다시 나옴(왼쪽 가장자리) " + JSON.stringify(ut));
  // 작은 창 원래 화면 → 크게 (그 자리가 없는 칸)
  await click(`document.querySelector('#wt-dock .vf-home')`);
  await waitFor(`document.getElementById("wt-dock").dataset.mode === "big"`, 3000, "작은 창 원래 화면 → (그 자리가 없으니) 크게");
  d = await ev(dock); ok(d.w >= 360 && d.b <= d.H + 1, "크게 " + JSON.stringify(d));
  await click(`document.querySelector('#wt-dock [data-act="watchsize"][data-v="full"]')`);
  await waitFor(`document.getElementById("wt-dock").dataset.mode === "full"`, 3000, "전체 화면");
  d = await ev(dock); ok(d.w >= d.W - 1 && d.h >= d.H - 1, "화면 가득 " + JSON.stringify(d));
  ok(await ev(`document.querySelector("#wt-dock iframe") === window.__frame`), "크기 바꾸면 영상이 끊김");
  ok(/화면 속 화면/.test(await ev(`document.getElementById("wt-dock").textContent`)), "다른 앱 위 — 브라우저 화면 속 화면 안내");
  await P.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await P.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await waitFor(`document.getElementById("wt-dock") && document.getElementById("wt-dock").dataset.mode === "big"`, 3000, "Esc → 원래 크기(끄지 않음)");
  await click(`document.querySelector('#wt-dock [data-act="watchsize"][data-v="mini"]')`);
  await waitFor(`document.getElementById("wt-dock").dataset.mode === "mini"`, 3000, "작게");
  const L = await ev(layout); ok(L.sw <= L.W && !L.small.filter(x => !/레퍼런스 영상 보기/.test(x)).length, "재생 창 단추 " + JSON.stringify(L));   /* 대본 카드의 옛 단추(40px)는 이 일 밖 */
  await shot("watch-dock-390");
  await click(`document.querySelector('#wt-dock [data-act="watchclose"]')`);
  await waitFor(`!document.getElementById("wt-dock")`, 3000, "끄기");
  ok(await ev(`!document.documentElement.classList.contains("wt-open")`), "여백 남음");
  noErrors();
});

for (const w of [1280, 1492, 390]) {
  await test(`${w} 3 Brainy 대화창이 열려도 재생 창이 숨지 않음`, async () => {
    await open("/content-plan/index.html?b=t1#watch", { w });
    await waitFor(ready + ` && document.querySelector("#wt-det .wt-big") && document.getElementById("bc-fab")`, 10000, "화면 · 대화 단추");
    await click(`document.querySelector('#wt-det [data-act="watchplay"]')`);
    await waitFor(`document.querySelector("#wt-dock iframe")`, 3000, "재생");
    await click(`document.querySelector('#wt-dock [data-act="watchsize"][data-v="mini"], #wt-det [data-act="watchsize"][data-v="mini"]')`);
    await waitFor(`document.getElementById("wt-dock").dataset.mode === "mini"`, 3000, "작은 창");
    await click(`document.getElementById("bc-fab")`);
    await waitFor(`document.getElementById("bc") && !document.getElementById("bc").hidden`, 3000, "대화창 열림");
    await sleep(250);
    const over = async () => ev(`(() => { const D = document.getElementById("wt-dock"), X = D && D.querySelector('[data-act="watchclose"]'); if (!X) return { hit: false, missing: D ? "닫기 단추 " + D.dataset.mode + " " + D.innerHTML.slice(0, 300) : "재생 창 없음" };
      const a = D.getBoundingClientRect(), b = document.getElementById("bc").getBoundingClientRect();
      const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)), iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      const btn = X.getBoundingClientRect(), top = document.elementFromPoint(btn.left + btn.width / 2, btn.top + btn.height / 2);
      return { area: ix * iy, a: [a.left, a.top, a.right, a.bottom].map(Math.round), b: [b.left, b.top, b.right, b.bottom].map(Math.round), hit: !!(top && top.closest("#wt-dock")) }; })()`);
    let o = await over(); ok(o.hit, "작은 창 단추가 대화창 밑에 가려짐 " + JSON.stringify(o));
    if (w >= 1000) ok(o.area === 0, "넓은 화면 — 겹침 " + JSON.stringify(o));
    await click(`document.querySelector('#wt-det [data-act="watchsize"][data-v="big"]')`);
    await waitFor(`document.getElementById("wt-dock").dataset.mode === "${w < 700 ? "mini" : "big"}"`, 3000, "크게(폰은 대화창 위 작은 창)");
    await sleep(250);
    o = await over(); ok(o.hit, "키운 창 단추가 대화창 밑에 가려짐 " + JSON.stringify(o));
    if (w >= 1000) ok(o.area === 0, "넓은 화면 — 키운 창 겹침 " + JSON.stringify(o));
    if (w < 700) ok(o.a[1] >= 0, "폰 — 화면 위로 밀려남 " + JSON.stringify(o));
    await shot("watch-bc-" + w);
    noErrors();
  });
}

for (const w of [1280, 390]) await test(`${w} 4 👤 YouTube 내 계정 — 재생기 바로 아래 · 켜기(이 기기 · 다음 재생부터 · 지금은 다시 틀기) · 끄기(지금 계정 재생 바로 끝냄) · 공식 로그인 · 계정 전환 · 원본 · 로그아웃 방법`, async () => {
  await open("/content-plan/index.html?b=t1#watch", { w });
  await waitFor(ready + ` && document.querySelector('#wt-det .wt-acct [data-act="watchytlogin"]')`, 10000, "계정 칸");
  const id = await ev(`document.querySelector("#wt-det").dataset.id`);
  const A = await ev(`(() => { const a = document.querySelector("#wt-det .wt-acct"), L = [...document.querySelectorAll("#wt-det a, #wt-dock a")];
    const href = t => { const x = [...a.querySelectorAll("a")].find(e => e.textContent.trim().startsWith(t)); return x ? [x.href, x.target, x.rel] : null; };
    return { near: document.querySelector("#wt-det .wt-ctl").nextElementSibling === a, text: a.textContent.replace(/\\s+/g, " "), login: href("YouTube 로그인"), chooser: href("계정 전환"), orig: href("이 영상 YouTube 원본에서 보기"), home: href("YouTube 열기"),
      logout: L.filter(e => /logout|signout|ClearSID/i.test(e.href)).length, pressed: a.querySelector('[data-act="watchytlogin"]').getAttribute("aria-pressed"),
      small: (a.querySelector("details").open = true, [...a.querySelectorAll("button, a.btn, summary")].filter(e => e.getBoundingClientRect().height < 43.5).map(e => e.textContent.trim())), over: document.documentElement.scrollWidth - innerWidth, shut: (a.querySelector("details").open = false) }; })()`);
  ok(A.near, "계정 칸이 재생기 단추 바로 아래");
  ok(/YouTube 내 계정/.test(A.text) && /이 기기: 계정 없이 재생\(기본\)/.test(A.text) && A.pressed === "false", "기본 꺼짐 표시 " + A.text);
  ok(/로그인됐는지는 이 앱이 알 수 없어서 표시하지 않아요/.test(A.text) && !/로그인됨|로그인 확인됨/.test(A.text), "로그인 성공을 지어 표시하지 않음");
  ok(/맥 앱 창이면 로그인이 안 붙어요|앱 창 · 아이폰 · 쿠키 막힘/.test(A.text) && /YouTube 원본에서 보기/.test(A.text), "맥 앱 · 쿠키 막힘 → 원본 안내");
  ok(/프로필 사진 → 로그아웃/.test(A.text) && /다른 Google 서비스에서도 함께 로그아웃/.test(A.text) && /로그아웃을 대신 누르지 않아요/.test(A.text), "로그아웃 방법 · 다른 Google 서비스 영향");
  ok(A.login && A.login[0].startsWith("https://accounts.google.com/ServiceLogin?service=youtube&continue=https%3A%2F%2Fwww.youtube.com%2Fsignin%3F") && decodeURIComponent(decodeURIComponent(A.login[0])).includes("next=/watch?v=" + id) && A.login[1] === "_blank" && /noopener/.test(A.login[2]), "공식 로그인(새 탭 · 그 영상으로) " + JSON.stringify(A.login));
  ok(A.chooser && A.chooser[0].startsWith("https://accounts.google.com/AccountChooser?service=youtube&continue=") && A.chooser[1] === "_blank", "공식 계정 전환 " + JSON.stringify(A.chooser));
  ok(A.orig && A.orig[0].startsWith("https://www.youtube.com/watch?v=" + id) && A.orig[1] === "_blank", "지금 영상 원본 " + JSON.stringify(A.orig));
  ok(A.home && A.home[0] === "https://www.youtube.com/" && A.logout === 0, "로그아웃은 공식 YouTube 화면 · 로그아웃 주소 직접 호출 없음 " + JSON.stringify(A.home));
  ok(!A.small.length && A.over <= 0, "44px · 넘침 " + JSON.stringify(A));
  await click(`document.querySelector('#wt-det [data-act="watchplay"]')`);
  await waitFor(`document.querySelector("#wt-dock iframe")`, 3000, "재생");
  const s0 = (await ev(dock)).src;
  ok(s0.startsWith("https://www.youtube-nocookie.com/embed/" + id + "?start="), "기본 nocookie " + s0);
  await click(`document.querySelector('#wt-det [data-act="watchytlogin"]')`);
  await waitFor(`localStorage.getItem("ct.ytLogin") === "true"`, 3000, "켜짐 저장");
  ok((await ev(dock)).src === s0, "켜도 지금 재생은 그대로(끊김 없음)");
  ok(await ev(`(() => { const b = document.querySelector('#wt-det [data-act="watchytlogin"]'); return b.getAttribute("aria-pressed") === "true" && /이 앱에서 로그인 사용 끄기/.test(b.textContent) && document.activeElement === b; })()`), "켬 표시 · 초점 유지");
  ok(/이 기기: 내 계정으로 재생 켬/.test(await txt()) && /지금 영상: 계정 없이/.test(await txt()), "지금 영상은 아직 계정 없이");
  await click(`document.querySelector('#wt-det [data-act="watchytre"]')`);
  await waitFor(`(document.querySelector("#wt-dock iframe").getAttribute("src") || "").startsWith("https://www.youtube.com/embed/")`, 3000, "다시 틀기 — 계정 재생");
  ok((await ev(dock)).src.includes("/embed/" + id + "?start="), "같은 영상");
  ok(/지금 영상: 계정 재생\(www\.youtube\.com\)/.test(await txt()) && !(await ev(`!!document.querySelector('#wt-det [data-act="watchytre"]')`)), "계정 재생 표시 · 다시 틀기 사라짐");
  await click(`document.querySelector('#wt-det [data-act="watchsize"][data-v="big"]')`);
  await waitFor(`document.querySelector('#wt-dock .wt-acm [data-act="watchytlogin"]')`, 3000, "크게 창 아래 계정 줄");
  ok(await ev(`(() => { const m = document.querySelector('#wt-dock .wt-acm'), o = [...m.querySelectorAll("a")].find(a => a.textContent.trim() === "원본 ↗"); return /계정 재생 끄기/.test(m.textContent) && o && o.href.startsWith("https://www.youtube.com/watch?v=") && o.target === "_blank"; })()`), "크게 창 — 끄기 · 원본");
  await click(`document.querySelector('#wt-dock .wt-acm [data-act="watchytlogin"]')`);
  await waitFor(`localStorage.getItem("ct.ytLogin") === "false"`, 3000, "꺼짐 저장");
  await waitFor(`(document.querySelector("#wt-dock iframe").getAttribute("src") || "").startsWith("https://www.youtube-nocookie.com/embed/")`, 3000, "끄면 지금 계정 재생을 바로 끝냄");
  ok((await ev(dock)).src === s0, "같은 영상 · 같은 시점으로 계정 없이 " + (await ev(dock)).src);
  await click(`document.querySelector('#wt-dock [data-act="watchsize"][data-v="in"]') || document.querySelector('#wt-dock [data-act="watchsize"][data-v="mini"]')`);
  await click(`document.querySelector('#wt-det [data-act="watchytlogin"]')`);
  await waitFor(`localStorage.getItem("ct.ytLogin") === "true"`, 3000, "다시 켬");
  await click(`document.querySelector('#view .wt-lst:not(.wt-wide) .wt-ith[data-play]:not([data-id="${id}"])')`);
  await waitFor(`(document.querySelector("#wt-dock iframe").getAttribute("src") || "").startsWith("https://www.youtube.com/embed/")`, 3000, "다음 재생 — 계정 재생");
  await open("/content-plan/index.html?b=t1#watch", { w, reset: false });
  await waitFor(ready + ` && document.querySelector('#wt-det .wt-acct [data-act="watchytlogin"]')`, 10000, "다시 연 계정 칸");
  ok(/이 기기: 내 계정으로 재생 켬/.test(await txt()), "이 기기 선택이 남음(다시 열어도)");
  await click(`document.querySelector('#wt-det [data-act="watchplay"]')`);
  await waitFor(`((document.querySelector("#wt-dock iframe") || {}).src || "").startsWith("https://www.youtube.com/embed/")`, 3000, "다시 연 뒤 재생 — 계정 재생");
  await click(`document.querySelector('#wt-det [data-act="watchytlogin"]')`);
  await waitFor(`(document.querySelector("#wt-dock iframe").getAttribute("src") || "").startsWith("https://www.youtube-nocookie.com/embed/") && localStorage.getItem("ct.ytLogin") === "false"`, 3000, "끄면 원래대로");
  noErrors();
});

for (const w of [390, 1280]) {
  await test(`${w} 5 대본 카드 🎬 → #watch/s/<열쇠> — 대본 영상 전부 · 비교 · 뺀 것 · 바깥 링크 · 추천 이유 · 컨펌 묶음`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w });
    await waitFor(ready + ` && document.querySelector('#view [data-act="watchgo"][data-key="W-1"]')`, 10000, "대본 카드 단추");
    ok(await ev(`document.querySelector('#view [data-act="watchgo"][data-key="W-1"]').getBoundingClientRect().height >= 43.5`), "🎬 레퍼런스 영상 보기 단추 높이 44px 이상");
    await click(`document.querySelector('#view [data-act="watchgo"][data-key="W-1"]')`);
    await waitFor(`location.hash === "#watch/s/W-1" && document.querySelector("#view .wt-pk")`, 5000, "대본별");
    const t = await txt();
    ok(/이름을 부르면 오는 염소가 있을까/.test(t) && /🧭 꾸민 관찰 콘셉트/.test(t) && /⏳ 컨펌 전/.test(t) && /📄 전문 · 고치기/.test(t), "대본 머리");
    const all = []; for (let i = 0; i < 4; i++) { all.push(...await ev(rows)); if (!(await click(`document.querySelector('#view [data-act="watchpg"][data-v="${i + 1}"]:not([disabled])')`))) break; await sleep(150); }
    ok([V.r1, V.s1, V.al, V.pb, V.no, "u:" + LINK].every(i => all.includes(i)) && !all.includes(V.d1) && !all.includes(V.x9), "대본 영상 전부 " + all.join());
    await click(`document.querySelector('#view [data-act="watchpg"][data-v="0"]:not([disabled])')`); await sleep(100);
    await click(`document.querySelector('#view [data-act="watchf"][data-v="alt"]')`);
    await waitFor(`${rows}.join() === "${V.al}" && /비교한 영상/.test(document.querySelector("#view .wt-lst").textContent)`, 3000, "비교만");
    await click(`document.querySelector('#view .wt-itx[data-id="${V.al}"]')`);
    await waitFor(`document.querySelector("#wt-det").dataset.id === "${V.al}"`, 3000, "비교 영상 자세히");
    ok(/비교/.test(await ev(`document.querySelector("#wt-det").textContent`)) && await ev(`!!document.querySelector('#wt-det .wt-m[data-t="40"]')`), "비교 · 0:40");
    await click(`document.querySelector('#view [data-act="watchf"][data-v="rec"]')`);
    await waitFor(`${rows}.includes("u:${LINK}")`, 3000, "추천에 바깥 링크");
    await click(`document.querySelector('#view .wt-itx[data-id="u:${LINK}"]')`);
    await waitFor(`document.querySelector("#wt-det .wt-lslot a")`, 3000, "바깥 링크 자세히");
    const a = await ev(`(a => ({ href: a.getAttribute("href"), t: a.target, rel: a.rel, txt: a.textContent }))(document.querySelector("#wt-det .wt-lslot a"))`);
    ok(a.href === LINK && a.t === "_blank" && /noopener/.test(a.rel) && /새 창으로 열기/.test(a.txt), "바깥 링크 " + JSON.stringify(a));
    ok(/꾸민 방송사/.test(await ev(`document.querySelector("#wt-det").textContent`)), "출처");
    await click(`[...document.querySelectorAll("#view .wt-lst:not(.wt-wide) .wt-itx")].find(b => /꾸민 부르기/.test(b.textContent))`);
    await waitFor(`/💡 추천 이유/.test(document.querySelector("#wt-det").textContent)`, 3000, "추천 채널 자세히");
    const dt = await ev(`document.querySelector("#wt-det").textContent.replace(/\\s+/g, " ")`);
    ok(/「꾸민 관찰 콘셉트」 촬영 콘셉트의 레퍼런스예요/.test(dt) && /🎯 적용할 장면\s*부르기/.test(dt) && /근거 충분/.test(dt), "추천 이유 · 장면: " + dt.slice(0, 400));
    const og = await ev(`[...document.querySelectorAll("#wt-sc optgroup")].map(g => g.label + ":" + [...g.children].map(o => o.value).join(","))`);
    ok(og.length === 2 && /^⏳ 컨펌 전 3:W-1,P-9,Z-1$/.test(og[0]) && /^✅ 컨펌 후 2:K-1,D-1$/.test(og[1]), "고르기 칸 묶음 " + og.join(" / "));
    const L = await ev(layout); ok(L.sw <= L.W, `가로 넘침 ${L.sw}>${L.W}`); if (w < 700) ok(!L.small.length, "44px 미만: " + L.small.slice(0, 4).join(" | "));
    await shot("watch-sc-" + w);
    noErrors();
  });
}

await test("390 6 맞는 것 없는 대본 → 부족 · 근거 약함 / 고르기 칸으로 바꾸기", async () => {
  await open("/content-plan/index.html?b=t1#watch/s/W-1", { w: 390 });
  await waitFor(ready + ` && document.getElementById("wt-sc")`, 10000, "고르기 칸");
  await ev(`(() => { const s = document.getElementById("wt-sc"); s.value = "P-9"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`location.hash === "#watch/s/P-9" && /꾸민 값 이야기/.test(document.getElementById("view").textContent)`, 5000, "P-9");
  const t = await txt();
  ok(/꼭 맞는 곳이 부족해요/.test(t) || /맞는 레퍼런스 채널도 못 찾았어요/.test(t), "부족 안내: " + t.slice(0, 500));
  ok(!/근거 충분/.test(t), "약함 표시");
  ok(/콘셉트가 안 적혀|맞는 촬영 콘셉트를 못 찾았어요/.test(t), "콘셉트 표시");
  noErrors();
});

await test("1280 7 📋 자료 한눈에 — 장면마다 · 출처 → 크게 재생 · 칸 바꿔도 이어짐", async () => {
  await open("/content-plan/index.html?b=t1#watch/s/W-1/m", { w: 1280 });
  await waitFor(ready + ` && document.querySelector("#view .wt-mat")`, 10000, "자료 묶음");
  let t = await txt();
  ok(/「이름을 부르면 오는 염소가 있을까」을 장면마다 묶었어요/.test(t), "머리");
  const boxes = await ev(`[...document.querySelectorAll("#view .wt-mat")].map(b => b.querySelector("h3").textContent + "|" + [...b.querySelectorAll("h4")].map(h => h.textContent).join(","))`);
  ok(boxes.some(b => /^부르기\|/.test(b) && /📷 촬영할 것/.test(b) && /🔗 출처/.test(b)), "부르기 장면 묶음 " + boxes.join(" / "));
  ok(/대본 부르는 자리 고정 카메라/.test(t) && /✅ 확인할 것/.test(t), "대본 체크 줄이 장면으로");
  await click(`document.querySelector("#view .wt-mat .wt-src[data-act=watchsrc]")`);
  await waitFor(`document.querySelector("#wt-dock iframe") && document.getElementById("wt-dock").dataset.mode === "big"`, 3000, "출처 → 크게 재생");
  await ev(`window.__frame = document.querySelector("#wt-dock iframe"); true`);
  await click(byText("#view [data-act=watchmode]", "/채널 기본/"));
  await waitFor(`location.hash === "#watch/m" && /주제별로/.test(document.getElementById("view").textContent)`, 5000, "채널 자료");
  t = await txt();
  ok(/꾸민 관찰 콘셉트/.test(t) && /선물 전에 확인할 것/.test(t) && /꾸민 상품 바/.test(t) && /한 포 100mL/.test(t), "주제 · 판매 자료: " + t.slice(0, 500));
  ok(await ev(`document.querySelector("#wt-dock iframe") === window.__frame`), "모드 바꾸면 재생이 끊김");
  const L = await ev(layout); ok(L.sw <= L.W, "넘침");
  await shot("watch-mat-1280");
  noErrors();
});

await test("390 8 뒤로 · 앞으로 · 주소로 바로 열기", async () => {
  await open("/content-plan/index.html?b=t1#watch", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#view .wt-pk")`, 10000, "채널 기본");
  await click(byText("#view [data-act=watchmode]", "/대본별/"));
  await waitFor(`location.hash === "#watch/s/W-1"`, 3000, "대본별 주소");
  await click(byText("#view [data-act=watchview]", "/자료 한눈에/"));
  await waitFor(`location.hash === "#watch/s/W-1/m" && document.querySelector("#view .wt-mat")`, 3000, "자료 주소");
  await ev(`history.back(); true`);
  await waitFor(`location.hash === "#watch/s/W-1" && document.querySelector("#view .wt-for") && !document.querySelector("#view .wt-mat")`, 3000, "뒤로 → 대본 영상");
  await ev(`history.back(); true`);
  await waitFor(`location.hash === "#watch" && /채널 영상 \\d+편/.test(document.getElementById("view").textContent)`, 3000, "뒤로 → 채널 기본");
  await ev(`history.forward(); true`);
  await waitFor(`location.hash === "#watch/s/W-1" && document.querySelector("#view .wt-for")`, 3000, "앞으로");
  await click(`document.querySelector('#view .wt-for [data-act="scgo"][data-to="script"]')`);
  await waitFor(`location.hash === "#script" && document.querySelector('#view [data-sk="W-1"]')`, 3000, "📝 대본 보기");
  await open("/content-plan/index.html?b=t1#watch/s/K-1/m", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#view .wt-mat")`, 10000, "바로 열기");
  const t = await txt(); ok(/꾸민 도시락/.test(t) && /밭에서/.test(t), "K-1 자료 " + t.slice(0, 300));
  await open("/content-plan/index.html?b=t1#watch/s/없는열쇠", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#view .wt-top")`, 10000, "없는 열쇠");
  ok(/그 대본을 이 브랜드에서 못 찾았어요/.test(await txt()), "못 찾음 안내");
  noErrors();
});

await test("390 9 컨펌 전/후 탭 — 📝 대본 · 일반 대본 칸 · 그 대본의 탭으로", async () => {
  await open("/content-plan/index.html?b=t1#watch/d", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#view .df-tabs")`, 10000, "📝 대본 탭");
  let tabs = await ev(`[...document.querySelectorAll("#view .df-tabs button")].map(b => b.textContent.trim() + (b.classList.contains("on") ? "*" : ""))`);
  ok(tabs.join("|") === "⏳ 컨펌 전 · 3*|✅ 컨펌 후 · 2", "📝 탭 " + tabs.join("|"));
  let t = await txt(); ok(/이름을 부르면 오는 염소가 있을까/.test(t) && !/꾸민 김장/.test(t), "컨펌 전 목록");
  await click(`document.querySelector('#view .df-tabs [data-dt="post"]')`);
  await waitFor(`location.hash === "#watch/ok" && /꾸민 김장/.test(document.getElementById("view").textContent)`, 3000, "컨펌 후 탭");
  t = await txt(); ok(/꾸민 도시락/.test(t) && !/이름을 부르면 오는 염소가 있을까/.test(t) && /읽기만 해요/.test(t), "컨펌 후 목록 · 읽기만");
  ok(!(await ev(`!!document.querySelector('#view [data-act^="dfedit"], #view [data-act^="dfdel"]')`)), "컨펌 후에 고치기 · 지우기 단추");
  await open("/content-plan/index.html?b=t1#watch/d/K-1", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#view .df-tabs")`, 10000, "컨펌한 대본 주소");
  await waitFor(`location.hash === "#watch/ok/K-1" && /컨펌한 대본이라 읽기만 해요/.test(document.getElementById("view").textContent)`, 3000, "컨펌한 대본 → 컨펌 후 탭 · 읽기만");
  ok(await ev(`document.querySelector('#view .df-tabs [data-dt="post"]').classList.contains("on")`), "컨펌 후 탭이 켜짐");
  // 일반 대본 칸
  await open("/content-plan/index.html?b=t1#script", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#view .sc-tabs")`, 10000, "대본 칸 탭");
  tabs = await ev(`[...document.querySelectorAll("#view .sc-tabs button")].map(b => b.textContent.trim() + (b.classList.contains("on") ? "*" : ""))`);
  ok(tabs.join("|") === "⏳ 컨펌 전 · 3*|✅ 컨펌 후 · 2", "대본 칸 탭 " + tabs.join("|"));
  /* 2026-12-25 한 편씩 — 카드는 고른 한 편, 이 탭에 속한 대본은 고르기 목록으로 본다 */
  const pickOf = () => ev(`[...document.querySelectorAll("#sc-pick option")].map(y => y.value)`);
  let ks = await ev(`[...document.querySelectorAll("#view .sc-card")].map(s => s.dataset.sk)`), ps = await pickOf();
  ok(ks.length === 1 && ps.includes("W-1") && !ps.includes("K-1") && !ps.includes("D-1"), "컨펌 전 카드만 " + ks.join() + " · 고르기 " + ps.join());
  await click(`document.querySelector('#view .sc-tabs [data-v="post"]')`);
  await waitFor(`[...document.querySelectorAll("#view [data-sk]")].some(s => s.dataset.sk === "K-1")`, 3000, "컨펌 후 카드");
  ks = await ev(`[...document.querySelectorAll("#view .sc-card")].map(s => s.dataset.sk)`); ps = await pickOf();
  ok(ks.length === 1 && !ps.includes("W-1") && ps.includes("K-1") && ps.includes("D-1"), "컨펌 후 카드만 " + ks.join() + " · 고르기 " + ps.join());
  await click(`document.querySelector('#view .sc-tabs [data-v="pre"]')`);
  await waitFor(`!document.querySelector('#view [data-sk="K-1"]')`, 3000, "컨펌 전으로");
  // 레퍼런스 보기 → 컨펌한 대본의 📝 대본 보기 → 컨펌 후 탭
  await open("/content-plan/index.html?b=t1#watch/s/K-1", { w: 390, reset: false });
  await waitFor(ready + ` && document.querySelector('#view .wt-for [data-act="scgo"]')`, 10000, "K-1 레퍼런스");
  ok(/✅ 컨펌 후/.test(await txt()) && /📄 전문 \(읽기만\)/.test(await txt()), "컨펌 후 표시 · 읽기만 단추");
  await click(`document.querySelector('#view .wt-for [data-act="scgo"]')`);
  await waitFor(`location.hash === "#script" && document.querySelector('#view [data-sk="K-1"]') && document.querySelector('#view .sc-tabs [data-v="post"]').classList.contains("on")`, 5000, "그 대본의 탭(컨펌 후)으로");
  const L = await ev(layout); ok(L.sw <= L.W && !L.small.filter(x => !/레퍼런스 영상 보기/.test(x)).length, "탭 44px · 넘침 " + JSON.stringify(L));
  noErrors();
});

await test("10 쓰기 없음 — 레퍼런스 보기에서 ct.set · cmd 에 쓰지 않음", async () => {
  await open("/content-plan/index.html?b=t1#watch", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#wt-det [data-act=watchplay]")`, 10000, "재생 단추");
  const before = await ev(`JSON.stringify(window.__fakeDocs())`);
  await click(`document.querySelector('#wt-det [data-act="watchplay"]')`);
  await click(`document.querySelector('#view [data-act="watchc"]:not([data-v=""])')`); await sleep(150);
  await click(`document.querySelector('#view [data-act="watchytlogin"]')`); await sleep(150);
  await click(byText("#view [data-act=watchmode]", "/대본별/")); await sleep(300);
  await click(byText("#view [data-act=watchview]", "/자료 한눈에/")); await sleep(300);
  const after = await ev(`JSON.stringify(window.__fakeDocs())`);
  ok(before === after, "서버 문서가 바뀜");
  noErrors();
});

await test("1280 11 한눈에 · 참고 페이지에서 바로 열기", async () => {
  await open("/content-plan/index.html?b=t1#sum", { w: 1280 });
  await waitFor(ready + ` && document.querySelector('#view [data-act="watchgo"]')`, 10000, "한눈에 단추");
  await click(`document.querySelector('#view [data-act="watchgo"]')`);
  await waitFor(`location.hash === "#watch" && document.querySelector("#view .wt-pk")`, 3000, "한눈에 → 레퍼런스 보기");
  await open("/content-plan/index.html?b=t1#refpage", { w: 1280 });
  await waitFor(ready + ` && document.querySelector('#view [data-act="watchgo"]')`, 10000, "참고 페이지 단추");
  noErrors();
});

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과`);
server.close(); chrome.close && chrome.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
