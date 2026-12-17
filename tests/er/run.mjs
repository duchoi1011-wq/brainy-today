// explain-rich.js(ER) 시험 — node tests/er/run.mjs   (브라우저 없이 그리기 결과 글만 본다)
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const src = p => fs.readFileSync(new URL("../../src/" + p, import.meta.url), "utf8");
const ctx = { window: {}, console };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(src("common.js") + "\n;this.esc = esc;", ctx);
ctx.WM = { lists: {}, nameOf: i => i.n || String(i.p).split("/").pop() };
vm.runInContext(src("explain-rich.js"), ctx);
const ER = ctx.ER, B = (s, o) => ER.block(s, o);
let n = 0; const ok = (name, f) => { f(); n++; console.log("✓ " + name); };

ok("결론 문단 · 소제목 · 줄바꿈", () => {
  const h = B("방문은 늘었는데 결제는 그대로예요.\n둘째 줄\n\n### 왜 그런가\n장바구니에서 빠져요.");
  assert.match(h, /^<div class="er"><p>방문은 늘었는데 결제는 그대로예요.<br>둘째 줄<\/p><h4 class="er-h">왜 그런가<\/h4>/);
});
ok("얇은 표 — 머리줄 · 칸 4개 넘으면 wide", () => {
  const h = B("| 지표 | 뜻 |\n|---|---|\n| CTR | 클릭률 |");
  assert.match(h, /<div class="er-tw" tabindex="0" role="region" aria-label="표"><table class="er-t"><thead><tr><th scope="col">지표<\/th>/);
  assert.match(B("|a|b|c|d|\n|-|-|-|-|\n|1|2|3|4|"), /er-tw wide/);
});
ok("흐름 — 갈래 합쳐짐 · 강조 · 결론 · 캡션", () => {
  const h = B("```흐름\n🔎 검색 :: 키워드 | 📱 SNS :: 피드\n클릭 :: 상세 방문\n! 장바구니\n!! 결제\n캡션: 두 길이 하나로\n```");
  assert.match(h, /<figure class="er-flow" aria-label="흐름 그림 · 4단계">/);
  assert.match(h, /<div class="er-row" style="--n:2"><div class="er-box in"><span class="er-ic" aria-hidden="true">🔎<\/span><b>검색<\/b><small>키워드<\/small>/);
  assert.match(h, /<div class="er-ar" aria-hidden="true" style="--n:1"><span>↓<\/span><\/div>/);   // 2칸 → 1칸 = 가운데 하나
  assert.match(h, /er-box hot"><b>장바구니/); assert.match(h, /er-box end"><b>결제/);
  assert.match(h, /<figcaption class="er-cap">두 길이 하나로<\/figcaption>/);
});
ok("흐름 — 같은 칸 수면 칸마다 화살표", () => {
  assert.match(B("```flow\nA | B\nC | D\n```"), /style="--n:2"><span>↓<\/span><span>↓<\/span>/);
});
ok("기존 자료 「A → B → C」 한 줄 = 단계 줄 · 긴 문장은 글 그대로", () => {
  assert.match(B("검색 → 클릭 → 방문 → 구매"), /<ol class="er-steps" aria-label="순서 4단계"><li><span>검색<\/span><\/li>/);
  assert.doesNotMatch(B("광고를 켜면 → 사람이 들어오고 → 결국 매출이 오른다는 긴 설명 문장입니다."), /er-steps/);
});
ok("아이콘 목록 · 숫자 타일 · 막대(같은 단위, 큰 값 100%)", () => {
  const c = B("```목록\n🖥 GUI 자동화 :: Computer Use :: 화면을 직접 조작\n🔌 API 자동화 :: 데이터 연결에 유리\n```");
  assert.match(c, /<li><span class="er-ic" aria-hidden="true">🖥<\/span><div><b>GUI 자동화<\/b><small>Computer Use<\/small><p>화면을 직접 조작<\/p>/);
  assert.match(c, /<b>API 자동화<\/b><p>데이터 연결에 유리<\/p>/);
  assert.match(B("```숫자\n전환율 :: 2% :: 방문 100명 중 2명\n```"), /<div class="er-st"><span>전환율<\/span><b>2%<\/b><small>방문 100명 중 2명<\/small>/);
  const b = B("```막대\n# 클릭당 비용\n검색 :: 800 :: 800원\n! 쇼핑 :: 400 :: 400원\n주: 12월 평균\n```");
  assert.match(b, /<i style="width:100.0%"><\/i><\/span><span class="er-bv">800원/);
  assert.match(b, /<li class="hot"><span class="er-bk">쇼핑<\/span><span class="er-bb" aria-hidden="true"><i style="width:50.0%">/);
  assert.match(b, /<figcaption class="er-cap">12월 평균<\/figcaption>/);
});
ok("사진 — 결과 폴더 것만 · 옆 설명 · 가로 묶음 · 바깥 그림은 안 불러옴", () => {
  const media = [{ p: "4_Outputs/광고 실습 앱/결과/C1 x/방문 리포트.png", k: "img", url: "https://store.example/s1.png", n: "방문 리포트" }];
  const one = B("![방문 리포트 화면](방문 리포트.png)\n여기서 유입 경로를 봐요.", { media, key: "t1" });
  assert.match(one, /<figure class="er-side"><button type="button" class="er-ph" data-lb="t1\|0"/);
  assert.match(one, /<figcaption><b>방문 리포트 화면<\/b><p>여기서 유입 경로를 봐요.<\/p>/);
  assert.equal(ctx.WM.lists.t1.length, 1);
  const ext = B("![남의 그림](https://evil.example/a.png)");
  assert.doesNotMatch(ext, /<img/); assert.match(ext, /er-miss" href="https:\/\/evil.example\/a.png"/);
  assert.match(B("![없음](없는 파일.png)"), /결과 폴더에 아직 없어요/);
  const gal = B("```사진\n방문 리포트.png\n없는 파일.png\n```", { media, key: "t2" });
  assert.match(gal, /<figure class="er-gal"><ul><li><button/);
  assert.match(B("```사진\n방문 리포트.png :: 방문 리포트 :: 유입 경로별 숫자\n```", { media }), /<figure class="er-plist"><ul><li><button[^]*<b>방문 리포트<\/b><p>유입 경로별 숫자<\/p>/);
});
ok("출처 줄 — 점선 링크 · 글", () => {
  const h = B("출처: 네이버 도움말(https://help.naver.com/x) · 교과서 C1 · [메타 안내](https://www.facebook.com/business)");
  assert.match(h, /<p class="er-src"><span class="er-sl">출처<\/span><a href="https:\/\/help.naver.com\/x" target="_blank" rel="noopener">네이버 도움말<\/a>/);
  assert.match(h, /<span>교과서 C1<\/span>/); assert.match(h, />메타 안내<\/a>/);
});
ok("안전 — 글 속 HTML · javascript: 링크는 글로", () => {
  const h = B("<img src=x onerror=alert(1)> [눌러](javascript:alert(1))\n```흐름\n<b>x</b> | y\n```");
  assert.doesNotMatch(h, /<img src=x/); assert.doesNotMatch(h, /href="javascript/); assert.match(h, /&lt;b&gt;x&lt;\/b&gt;/);
});
ok("기존 모양 유지 — 굵은 한 줄 · 목록 · 인용 상자 · 정답 · 코드", () => {
  assert.match(B("**하는 순서**\n1. 열기\n2. 고르기\n  - 하위"), /<p class="lab">하는 순서<\/p><ol><li>열기<\/li><li>고르기<ul><li>하위<\/li><\/ul><\/li><\/ol>/);
  assert.match(B("> [!핵심] 전환율이 먼저"), /<div class="er-co"><p class="er-coh">★ 핵심<\/p><p>전환율이 먼저<\/p>/);
  assert.match(B("> [!정답] B\n> 이유"), /<details class="er-ans">/);
  assert.match(B("```\nls -la\n```"), /<pre class="er-code"><code>ls -la<\/code><\/pre>/);
  assert.match(ER.RULE, /새로 물은 부분에만 답한다/);
});
ok("막대 — 0 은 빈 칸 · 모두 0 이어도 남음 · 음수는 다른 색 + 원값 · 못 읽는 값은 막대 없이 원값", () => {
  const z = B("```막대\n검색 :: 0 :: 0건\n추천 :: 0 :: 0건\n```");
  assert.match(z, /<figure class="er-bars">/); assert.doesNotMatch(z, /<i style/); assert.match(z, /<span class="er-bv">0건<\/span>/);
  const m = B("```막대\n매출 :: 4 :: 4건\n광고 :: 0 :: 0건\n```");
  assert.match(m, /<span class="er-bk">광고<\/span><span class="er-bb" aria-hidden="true"><\/span>/);   // 0 이 1.5% 막대로 보이지 않게
  const n2 = B("```막대\n손익 :: −3,000 :: −3,000원\n매출 :: 6,000 :: 6,000원\n모름 :: 확인 필요\n```");
  assert.match(n2, /er-bb neg" aria-hidden="true"><i style="width:50.0%">[^]*−3,000원/);
  assert.match(n2, /er-bb na" aria-hidden="true"><\/span><span class="er-bv">확인 필요/);
});
ok("크게 보기 목록 — 같은 사진은 같은 열쇠(다시 그려도 쌓이지 않음) · 함께 쌓기(list)", () => {
  const media = [{ p: "결과/C1/2 캡처.png", k: "img", url: "https://store.example/c.png" }];
  for (const k in ctx.WM.lists) delete ctx.WM.lists[k];
  const a = B("![캡처](2 캡처.png)", { media }), b = B("![캡처](2 캡처.png)", { media });
  assert.equal(a, b); assert.equal(Object.keys(ctx.WM.lists).length, 1); assert.doesNotMatch(a, /\u2063/);
  for (let k = 0; k < 120; k++) B("![x](2 캡처.png)", { media: [{ p: "a/2 캡처.png", k: "img", url: "u" + k }] });
  assert.ok(Object.keys(ctx.WM.lists).length <= 81);
  const L = []; B("![1](2 캡처.png)", { media, key: "tb|x|0", list: L }); const h = B("![2](2 캡처.png)", { media, key: "tb|x|0", list: L });
  assert.equal(L.length, 2); assert.match(h, /data-lb="tb\|x\|0\|1"/);
});
ok("AI 입력 — 확인된 사진 이름 + 진행.md 맥락 · 없으면 쓰지 말라", () => {
  ctx.WM.isLog = i => /진행\.md$/.test(i.p || "");
  const t = ER.mediaNote([{ p: "결과/C1/예시 방문 화면.png", k: "img", url: "u" }, { p: "결과/C1/진행.md", k: "md", x: "- 10-01 · 2단계 완료 · 예시 방문 화면.png" }, { p: "결과/C1/표.md", k: "md" }]);
  assert.match(t, /「예시 방문 화면.png」 — 진행.md: 10-01 · 2단계 완료/); assert.doesNotMatch(t, /표\.md/);
  assert.match(ER.mediaNote([]), /쓰지 않는다/);
});
console.log(`\n${n}개 통과`);
