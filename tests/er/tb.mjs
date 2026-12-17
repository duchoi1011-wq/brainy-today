// textbook.js(TB) 사진 연결 시험 — node tests/er/tb.mjs   (브라우저 없이: 문서 · 저장소 · 학습 노트 부품은 흉내)
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const src = p => fs.readFileSync(new URL("../../src/" + p, import.meta.url), "utf8");
const ctx = { console, setInterval: () => 0, setTimeout: () => 0, confirm: () => true, location: { hash: "" } };
ctx.window = ctx; ctx.document = { addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], activeElement: null };
vm.createContext(ctx);
vm.runInContext(src("common.js") + "\n;this.esc = esc; this.lsGet = lsGet; this.lsPut = lsPut;", ctx);
ctx.localStorage = { getItem: () => null, setItem() {} };
ctx.WM = { lists: {}, nameOf: i => i.n || String(i.p).split("/").pop(), isLog: i => /진행\.md$/.test(i.p || "") };
ctx.LN = { LEARN: "#", MAX_FLOW: 6, HINT: "", learnIn() {}, sheet() {}, open: () => false, cardOf: () => null, gloss: () => "", vbtn: () => "" };
vm.runInContext(src("explain-rich.js"), ctx);
vm.runInContext(src("textbook.js") + "\n;this.TB = TB;", ctx);
const TB = ctx.TB;
let n = 0; const ok = (name, f) => { f(); n++; console.log("✓ " + name); };
const md = ["# C1 광고 3채널 결제 추적 확인하기", "", "## 파트 요약 해설", "결제가 어디서 났는지 먼저 봐요.", "",
  "```흐름", "광고 클릭 | 검색", "!! 결제", "```", "", "흐름 아래 해석 문단이에요.", "",
  "![방문 리포트 경로 화면](예시 방문 화면.png)", "여기서 분석 기준 「경로」 단추와 기간을 봐요.", "",
  "![없는 사진](없는 파일.png)", "", "## 1. 기준선", "### 챕터 요약", "기준선을 잡는다.", "",
  "```사진", "예시 방문 화면.png :: 방문 리포트 :: 경로별 표가 나오는 화면", "```", "", "> [!예시] 표 보기", "> ![안쪽 사진](예시 방문 화면.png)"].join("\n");
const snaps = {};
TB.init({ doc: p => ({ onSnapshot: cb => { snaps[p] = cb; if (p === "tb.page/ad-C1") cb({ exists: true, data: () => ({ md, at: "2026-12-18T09:00:00Z", chars: md.length, path: "4_Outputs/광고 실습 앱/교과서/C1.md" }) }); else cb({ exists: false }); }, set: r => { snaps.sent = r; return Promise.resolve(); } }) });
const media = [{ p: "4_Outputs/광고 실습 앱/결과/C1 x/예시 방문 화면.png", k: "img", url: "https://store.example/c1.png", n: "방문리포트 경로 캡처" },
  { p: "4_Outputs/광고 실습 앱/결과/C1 x/진행.md", k: "md", x: "- 2026-10-01 · 2단계 완료: 시험 표 · 예시 방문 화면.png · 다음 3단계" },
  { p: "4_Outputs/광고 실습 앱/결과/C1 x/2 기준선.md", k: "md" }];
const info = { app: "ad", key: "ad-C1", lesson: "C1", unit: "C1 광고" };

ok("크게 읽기 — 본문 ![설명](파일) 실제 사진 · 옆 설명 · 없는 파일은 안내 글", () => {
  const h = TB.view("ad-C1", info, { media: () => media });
  assert.match(h, /<figure class="er-side"><button type="button" class="er-ph" data-lb="tb\|ad-C1\|0\|0"[^>]*><img src="https:\/\/store.example\/c1.png" alt="방문 리포트 경로 화면"/);
  assert.match(h, /<figcaption><b>방문 리포트 경로 화면<\/b><p>여기서 분석 기준 「경로」 단추와 기간을 봐요.<\/p>/);
  assert.match(h, /🖼 없는 사진 <small>· 결과 폴더에 아직 없어요<\/small>/);
  assert.doesNotMatch(h, /!\[/);
  assert.match(h, /<figure class="er-flow"/);
});
ok("사진 블록 · 상자 안 사진도 · 칸마다 크게 보기 목록 하나(다시 그려도 열쇠 그대로)", () => {
  TB.view("ad-C1", info, { media: () => media });
  const keys1 = Object.keys(ctx.WM.lists).filter(k => k.startsWith("tb|")).sort();
  TB.view("ad-C1", info, { media: () => media }); TB.view("ad-C1", info, { media: () => media });
  const keys2 = Object.keys(ctx.WM.lists).filter(k => k.startsWith("tb|")).sort();
  assert.deepEqual(keys1, keys2); assert.deepEqual(keys2, ["tb|ad-C1|0", "tb|ad-C1|1"]);
  assert.equal(ctx.WM.lists["tb|ad-C1|1"].length, 2);   // 챕터 사진 블록 + 예시 상자 안 사진
  assert.ok(Object.keys(ctx.WM.lists).every(k => !/^er\d/.test(k)));
});
ok("작은 칸(작업실 교과서) — 첫 그림 + 해석이 열자마자", () => {
  const h = TB.view("ad-C1", info, { compact: true, href: "#book/C1/text", media: () => media });
  assert.match(h, /<div class="tb-lead"><div class="er"><figure class="er-flow"[^]*<p>흐름 아래 해석 문단이에요.<\/p>/);
});
ok("실습 칸 챕터 — 그 단원 사진만", () => {
  const h = TB.chapterFor("ad-C1", info, { code: "1" }, { media: () => media });
  assert.match(h, /<figure class="er-plist">[^]*<b>방문 리포트<\/b><p>경로별 표가 나오는 화면<\/p>/);
  const none = TB.chapterFor("ad-C1", info, { code: "1" }, { media: () => [] });
  assert.doesNotMatch(none, /<img/);
});
ok("sig — 사진이 늦게 와도 다시 그린다", () => {
  TB.view("ad-C1", info, { media: () => [] }); const a = TB.sig("ad-C1"); TB.view("ad-C1", info, { media: () => media }); assert.notEqual(a, TB.sig("ad-C1"));
});
ok("만들기 요청 — 확인된 사진 이름 + 진행.md 맥락만 (images)", () => {
  TB.view("ad-C1", info, { media: () => media });
  const L = TB.imagesOf("ad-C1");
  assert.equal(L.length, 1); assert.equal(L[0].f, "예시 방문 화면.png"); assert.match(L[0].ctx, /2단계 완료/);
});
console.log(`\n${n}개 통과`);
