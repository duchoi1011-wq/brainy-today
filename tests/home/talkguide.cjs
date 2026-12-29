/* 💬 업무 탭 태스크 방 안내 계산 시험 (2026-12-29 — src/talk-guide.js) · node tests/home/talkguide.cjs
   15가지 종류 모두 분류표 값으로 글이 만들어지는지 · 넣기 글에 보내기 · 확정 말이 없는지 · 주 행동은 기록 사실로만 · 진행 상황은 근거 없으면 「아직 없음」 · 영상 링크 */
const path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, "..", "..");
const G = require(path.join(ROOT, "src", "talk-guide.js")), H = require(path.join(ROOT, "src", "talk-hub.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓", name); } catch (e) { fail++; console.error("✗", name, "—", e.message); } }
const T = H.table();
t("1 분류표 15가지 모두 — 재료 · 예문 · 수정 · 연습 글 · 검수 항목이 그 종류 값으로", () => {
  assert.strictEqual(T.order.length, 15);
  T.order.forEach(id => {
    const K = H.kindInfo(id), F = G.fills(K), C = G.checks(K);
    ["material", "example", "revise", "practice"].forEach(k => assert.ok(F[k] && F[k].length > 20, id + " " + k));
    if (K.in) assert.ok(F.material.includes(K.in), id + " 재료");
    if (K.out) assert.ok(F.example.includes(K.out) && C[0].includes(K.out), id + " 결과");
    if (K.gate) assert.ok(C.some(x => x.includes(K.gate)), id + " 지킬 선");
    assert.ok(C[C.length - 1].startsWith("검수 자리 — "), id + " 검수 자리");
    /* 넣기 글은 요청 초안일 뿐 — 확정 · 게시 · 전송을 시키지 않는다 */
    Object.values(F).forEach(x => assert.ok(!/승인해|확정해|게시해|보내 줘|전송해/.test(x), id + " 시키는 말: " + x));
  });
});
t("2 주 행동 — 기록 사실로만(내 확인 › 끝 › 결과 기록+검수 자리 › 쓰기)", () => {
  assert.strictEqual(G.main({ mine: 2 }).id, "decide");
  assert.strictEqual(G.main({ done: true, reviewHref: "x" }).id, "see");
  assert.strictEqual(G.main({ done: true }).id, "none");
  assert.strictEqual(G.main({ hasRun: true, reviewHref: "x" }).id, "review");
  assert.strictEqual(G.main({ hasRun: true }).id, "write", "검수 자리 없이 결과 기록만으로 검수로 보내지 않음");
  assert.strictEqual(G.main({}).id, "write");
  assert.match(G.main({}).why, /보내기는 직접/);
});
t("3 진행 상황 — 근거 없으면 「아직 없음」 · 완료로 보지 않음 · 끝은 기록 기준", () => {
  const a = G.steps({ stateLabel: "진행", wk: "wk-0000abcd" });
  assert.deepStrictEqual(a.map(x => x.id), ["state", "run", "review"]);
  assert.strictEqual(a[1].value, "아직 없음"); assert.match(a[1].src, /완료로 보지 않아요/); assert.ok(!a[1].ok);
  assert.strictEqual(a[2].value, "기다리는 확인 없음");
  const b = G.steps({ stateLabel: "진행", wk: "wk-0000abcd", run: { d: "12/29", tx: "꾸민 결과" }, mine: 1 });
  assert.ok(b[1].ok && /꾸민 결과/.test(b[1].value) && /wk-0000abcd/.test(b[1].src)); assert.ok(b[2].warn && /1개/.test(b[2].value));
  assert.match(G.steps({ stateLabel: "끝", done: true }).find(x => x.id === "review").value, /끝\(태스크 · 업무판 기준\)/);
});
t("4 영상 · 자료 — 시각이 박힌 주소 · 이 방 먼저 · 채널 · 스킬 자료", () => {
  const sub = G.videos("subtitle"), sh = G.videos("shorts"), gen = G.videos("general");
  assert.strictEqual(sub[0].id, "sync"); assert.ok(sub[0].fit && /t=458s$/.test(sub[0].href));
  assert.strictEqual(sh[0].id, "retest"); assert.ok(/t=622s$/.test(sh[0].href));
  assert.ok(gen.every(v => !v.fit) && gen.length === 4);
  assert.ok(G.VIDEOS.some(v => /t=551s$/.test(v.href)) && G.VIDEOS.some(v => /t=581s$/.test(v.href)));
  assert.deepStrictEqual(G.PAGES.map(p => p.href.split("#")[1]), ["grow", "apply"]);
  G.VIDEOS.concat(G.PAGES).forEach(v => assert.ok(/^https:\/\//.test(v.href)));
});
t("5 보내는 맥락 — 대화 진행 줄 하나(첫 요청 · 근거/미확인/고를 점 · 이번 건과 기준 제안 · 확인 없이 검수 완료 금지) · 일 번호 줄은 끝 그대로", () => {
  const rows = [{ key: "a", title: "꾸민 대본 쓰기", proj: "꾸민 프로젝트", st: "doing" }];
  const L = H.ctxLines(Object.assign({}, rows[0], { state: H.stateOf(rows[0]) }));
  const d = L.filter(x => /^- 대화 진행: /.test(x));
  assert.strictEqual(d.length, 1);
  assert.match(d[0], /필요한 자료와 다음 행동 하나/); assert.match(d[0], /근거 · 아직 확인 안 된 것 · 사용자가 고를 점/); assert.match(d[0], /이번 건 수정과 다음에도 쓸 기준 제안/); assert.match(d[0], /검수 완료라 하지 않는다/);
  assert.match(L[L.length - 1], /^- 같은 일 번호: wk-[0-9a-f]{8}/);
});
console.log(`\n${pass} 통과 · ${fail} 실패`); if (fail) process.exit(1);
