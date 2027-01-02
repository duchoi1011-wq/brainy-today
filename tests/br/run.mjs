#!/usr/bin/env node
/* 큰바위 훈련기 회귀 확인 — 실제로 조립한 앱(bigrock/index.html)을 머리 없는 Chrome 으로 연다.
   서버(Supabase)와 맥 AI 만 가짜(tests/px/fake-supabase.js)로 바꾸고, 앱 · 받침 shim.js 는 그대로 돈다
   (shim 의 write → notify → onSnapshot 이 같은 호출 안에서 바로 도는 것까지 실제 그대로).
   바깥 연결 없음 · 돈 드는 호출 없음 · 훈련 내용은 꾸민 글(볼트 내용 아님).
   돌리기: python3 build.py && node tests/br/run.mjs        (한 가지만: node tests/br/run.mjs 3)
   1 기기 줄(br.queue) 재진입 · 2 같은 경로 직렬화 · 최신 값 · 3 쓰기 실패 → 재연결 · 4 보내는 중 화면 닫기
   5 피드백 형식 틀림({}) · 6 다시 답 형식 틀림 · 7 다시 붙기 형식 틀림 · 8 다시 붙기 멈춤 → 글 복원 · 9 요청 번호 없이 기다림
   10 지우기 실패 · 11 안 올라간 기록 있으면 지우기 막음 · 12 주소로 연습 시작 — 하나만 생김(실제 받침 동기 알림 되풀이, 2026-12-14 라이브에서 543개)
   13 연습은 실전 고르기 없이 끝남 · 14 예전 pick 단계 호환 · 15 상황극 한 장면(모델 고정 · 맥락 · 복기 · 실전 안 생김) · 16 상황극 모델 바꾸기 · 17 상황극 다시 붙기 · 18 몸짓 관찰 저장
   19~24 3판 · 25 종합시험 공통 채점표 · 시험 중 도움 없음 · 26 점수 범위 · 근거 · 27 음성 잠금 · 이중 합산 · 번호 막기 · 28 음성 맥락 · 개인정보 · 새 탭 · 29 교과서 ### · 30 주간 근거
   74 7판 좋은 답 ★ (br.fav/g_<키> · main 안 덮음 · 해설 별 · 시험 잠금)
   89 시즌별 훈련 · 시즌 1 상황 실습(#<v>/mock 시즌·모의 한 화면 · #<v>/st10 📍 지금 상황 · #<v>/st10/go/<상황>/<차례>/<날>): 바로 상황 하나 · 답 전엔 예시 없음 · 💡 최적의 답(쓰던 글 그대로) · 비교 · 다시 · 상대 반응 갈래 · 다음 차례 · 다음 상황 · 13상황 · 옛 교재 · 기록 안 섞임 · 320/390
   87 낯선 사람 스몰토크 10일(#<v>/st10 · 가이드 #<v>/st10/guide/<상황>): 교재는 서버 br.data/st10 만(꾸민 작은 교재 · BR_REAL_ST10=… 로 볼트 교재) · 미수신 안내 · 기록 · 쓰던 체크 보존 · 체크 하나 이상 · 같은 날 일차 유지 · 상황 가이드 링크 · 가이드 위 바로가기 · 지우기(확인 · 취소 · 되돌리기 · 실패 → 기기 줄) · 실패 → 기기 줄 · 320/390
   84 오늘 목표 개수(br.d10/main — 홈 오늘 루틴과 한 장): 진행 띠 − 숫자 ＋ · 진행 중 바꿔도 센 수 그대로 · 요약 goal · 날짜 바뀌면 10 · 실패면 되돌림 · 320/390
   82 반응 크기 맞추기(작은 어긋남은 넘기고 진짜 잘못은 사과) — 원칙 줄 · 웃음표 · 침묵 단정 금지 · 외모 · 친한 장난 자동 잘못 아님 · 질문 0개 만점 · 일상 피곤 줄 · 슬픔과 분리 · 채점 · 다른 답 · 코칭 · 마음 첨삭 요청 · 조립본 = 원본 · 공개 글에 비공개 사례 없음
   75 세 분류(술자리 · 낯선 사람 · 안 친한 사이) 칩 · 개수 · 그림 · 거르기 · 상황 화면 · 대면 채점 · 기술 연습 · 회식 짐작
   32~37 4판: 예전 장면 맥락 · 이어지는 턴 내 답 · 상황 라이브러리 거르기 · 카톡 직접 · 방법별 동작(판단 · 반복 · 전화 · 복습) · 음성 상황 맥락
   38~40 4판 고침: 대면 몸짓 채점(직접 · 반복 · 연속 · 행동만) · 카톡/전화 항목 · 빈 채점표 · 기본 장면 AI 맥락 보존 · 자료 필터 전부 · 시점 링크
   41 실제 자료(로컬만): BR_REAL_V3=… BR_REAL_SIT=… — 모든 상황 · 기본 장면 채점표
   42~45 근거 칸 분리: 말 항목은 내 말 · 행동 · 목소리 항목은 적은 칸만 · 재현 · 정상 · 무근거 · 0점 · 표지 · 음성 턴 이어 붙이기 · 저장 기록도 같은 기준
   46 실제 자료(로컬만): BR_REAL_V3=… BR_REAL_SIT=… (BR_REAL_PLAY=… 실제 저장 채점) — v4-dt-02 · v4-ph-01 재현 · 정상 점수 안 빠짐
   47~53 5판: 원기획 · 2판 기준 대조(지금 자료 아님 — 통째로 빠지면 떨어짐) · 기술마다 따라 하기 · 새 문제 · 도움 기록 · 방법마다 다른 반복 · 여러 영역 거르기 · 오타 찾기 · 2판 주소 · 근거 칸
   54 실제 자료(로컬만): BR_REAL_V3=… BR_REAL_SIT=… — 기준 대조 · 이름 붙이기 화면 · 찾기 · 2판 33
   57~61 7판: 네 영역 목차 · 방향 화면 순서 · 방법 접힘 · 바로 답하기 · 위키 갔다 뒤로(앱 · 브라우저) 같은 상황 · 글 · 위치 · 실전으로 · ★ 내 것 · 체득 점수(혼자 · 도움 · 미측정) · 모의고사(번갈아 · 결산 없음 · 해설 · 약점 실전) · 이어 하기
   62~66 7판 Codex 보완: 펼침(원리 · 교과서 장 · 해설) 기록 칸마다 복구 · 교과서 장 주소 · 모의 결과 미측정 · 건너뜀 · 오류 · 채점 중 구분과 고득점 실전 추천 · 누적 고른 출제 · 중복 없음 · 고유 문제 수 버튼 · 응용 · 교과서 장 → 기본 기술 · 다른 기술 목표 · 고유 시도 횟수
   68 7판 머리말 × 공통 이동(뒤 · 앞 · ⌂) × 받침 묶음 — 320~1280 · 터치 · 제목 · ← 뒤로 안 가림 · 단추 다 남음 · 넘침 없음 · 바디랭귀지 · 흐린 글 대비 4.5:1
   67 실제 자료(로컬만): BR_REAL_V3=… BR_REAL_SIT=… BR_REAL_BOOK=… — ns-l1/hm-rename 원리 재현 · 응용 20 · 교과서 장 · rm-compliment 버튼 · 고른 출제 · 목표
   70 기술 화면 「지금 연습」(2026-12-19 「정보만 있고 연습할 칸이 없다」): 제목 바로 아래 · 첫 화면(390×844)에 상황과 답 칸 · 그 자리에서 답 → 채점 · 다른 상황 · 쓰던 글 · 다시 그려도 같은 상황
   71 어느 문제에서나 답 · 교과서 바로 보기 + 대화로 넘기기(2026-12-19 「모든 문제에서 최적의 답과 교과서를 바로 … 챗으로 넘기고 결산 받은 걸 바로 채점」): 기술 화면 · 상황 · 연습 · 모의 문제 · 답 봄 = 도움 · ChatGPT/Claude · 같은 훈련문 · 붙여넣기 → 바로 채점 · 번호/끝 줄/빈 글/막힘
   81 8판 훈련 한 화면: 능력별 · 상황별 전환 · A 아래 탭 다섯(훈련 · 모의고사 · 실전 · 내 것 · 기록)과 하위 주소 · 쓰는 기술 거르기 · 고른 분류 기억 · 뒤로 · 옛 주소 · B 그대로 · 320/390/1280
   73 최적의 답 한 번 누르기 + 다른 답(2026-12-23 「맘에 안 드니깐 다른 걸로 바꾸는 버튼 · 그 페이지 내에서 바로」): 맥 요청 내용 · 다시 보기 · 문제/턴 분리 · 겹침 · 늦은 답 · 실패 · 쓰던 글 · 교과서 따로 · 320px
   31 실제 자료(로컬만): BR_REAL_V3=… BR_REAL_BOOK=… node tests/br/run.mjs 31  — 볼트 자료를 맥이 만드는 모양으로 뽑은 파일. 저장소엔 자료를 넣지 않는다 */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const NOW = Date.now(), iso = (ms = 0) => new Date(NOW + ms).toISOString();

const DATA = { version: "t1", updatedAt: iso(), coach: { version: "c1", rules: ["시험용 규칙"], recheck: ["시험용 확인"] },
  skills: [{ key: "k1", name: "시험 기술", short: "짧은 설명", why: "이유", minutes: 5, criteria: ["기준 하나"],
    learn: [{ id: "l1", situ: "시험 상황 하나", principle: "원리", hint: "힌트", example: { situ: "예 상황", say: "예 말", why: "예 이유" } }],
    check: [{ id: "c1", situ: "확인 상황" }], real: ["행동 가", "행동 나"] }],
  simCoach: { version: "s1", partner: ["상대 규칙"], coach: ["코치 규칙"] },
  sims: [{ id: "sim-t1", stage: "시험 단계", title: "시험 장면", kind: "talk", turns: 2, goal: "목표", place: "곳", closeness: "사이", before: "전에", partner: { name: "상대역", about: "설명" },
    opening: { say: "첫 인사", action: "웃음" }, branches: [{ key: "yes", label: "수락", play: "받아 준다" }], criteria: ["장면 기준"], src: [{ t: "근거 영상", url: "https://example.invalid/v" }] }],
  body: [{ id: "bd-t1", area: "시선", title: "시험 몸짓", secs: 30, why: "왜", how: ["하나"], observe: ["끝까지 봤다", "피했다"], note: "언제?", caution: "단정하지 않아요", src: [] }] };
const sess = (id, o = {}) => Object.assign({ id, skill: "k1", mode: "learn", item: "l1", situ: "시험 상황 하나", step: "attempt", help: [], startedAt: iso(-60000), updatedAt: iso(-60000), ver: "t1", crit: "c1" }, o);
const GOOD_FB = JSON.stringify({ quote: "q", observe: "관찰 글", works: "", change: "바꿀 것", alts: ["대안 하나"], retry: "다시 해 봐요", limit: "한계", basis: "기준 하나" });
const GOOD_RC = JSON.stringify({ changed: "바뀐 점", more: "", next: "다음" });

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch({ width: 390, height: 844 });
const P = await openPage(chrome.port);
let logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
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
/* 맥 AI 흉내: 피드백 · 다시 답 확인 각각 localStorage __br_fb · __br_rc 글을 답한다(없으면 맞는 JSON) */
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}");
  window.confirm = function () { return true; };
  window.__REQS = [];
  window.__AI_REPLY = function (req) { window.__REQS.push(req); var inp = String(req.input || "");
    if (/상황극 상대 역할/.test(inp)) { var n = (inp.match(/\\n동욱: /g) || []).length; return localStorage.getItem("__sim_say") || JSON.stringify({ say: "상대 답 " + n, action: "", end: false }); }
    var i3 = inp.indexOf("[큰바위 3판 — "); if (i3 >= 0) { var k3 = inp.slice(i3 + 9, inp.indexOf("]", i3)), ks = (inp.match(/[{]"k":"r[0-9]"/g) || []).map(function (x) { return x.slice(6, 8); });
      if (/다른답/.test(k3)) return localStorage.getItem("__alt") || "{}";
      var v3o = localStorage.getItem("__v3_" + k3.split(" ")[0]); if (v3o != null) return v3o;
      if (/장면 열기/.test(k3)) return JSON.stringify({ scene: { title: "시험 장면", place: "곳", situation: "AI 상황", partner: { name: "민지", about: "만든 인물" } }, them: { say: "첫 말", action: "웃음", cues: [{ cue: "팔짱", reads: ["추움", "방어"], hint: "거리 두기" }] }, options: ["말 하나", "말 둘", "말 셋"], body: ["끄덕", "웃기", "물러서기", "시선"] });
      var said = (inp.match(/동욱\\(이번 턴\\): ([^\\n]*)/) || [])[1] || "", vsaid = (inp.match(/\\n동욱: ([^\\n]*)/) || [])[1] || "", ovr = localStorage.getItem("__v3items");
      if (/행동 채점/.test(k3)) return JSON.stringify({ total: 99, items: ovr ? JSON.parse(ovr) : ks.map(function (k, i) { return { k: k, pts: i === 0 ? 2 : null, why: "근거", ev: said.slice(0, 4) }; }), headline: "한 줄", change: "바꿀 것", them: { say: "다음 말", action: "", cues: [] }, options: ["a", "b", "c"], body: ["가", "나", "다", "라"], end: /마지막 턴/.test(inp) });
      if (/장면 결산/.test(k3)) return JSON.stringify({ summary: "요약 두 문장", carry: "기억할 것", coach: "코치 한 줄", next: "다음" });
      if (/음성 결산/.test(k3)) return JSON.stringify({ total: 100, items: ovr ? JSON.parse(ovr) : ks.map(function (k, i) { return { k: k, pts: i === 0 ? 1 : null, why: "", ev: vsaid.slice(0, 4) }; }), unobs: ["표정"], headline: "음성 한 줄", change: "바꿀", summary: "음성 요약", carry: "음성 기억", next: "다음" });
      if (/시즌 종합/.test(k3)) return JSON.stringify({ strong: "익힌 것", miss: "놓친 것 1번", next: "다음", real: "실전" });
      if (/주간 실전/.test(k3)) return JSON.stringify({ reply: "골라 봤어요", props: [{ area: "a1", skill: "ap-1", text: "모임에서 콜백 한 번", where: "금요일 모임", why: "기록상 콜백이 약함" }] });
      if (/훈련 상의/.test(k3)) return JSON.stringify({ reply: "이거 어때요", picks: ["w-cb"] });
      return "{}"; }
    if (/상황극 잠깐 코칭/.test(inp)) return JSON.stringify({ tip: "질문 하나 더", why: "왜", basis: "" });
    if (/상황극 복기/.test(inp)) return JSON.stringify({ flow: "흐름 요약", works: "", change: "바꿀 하나", alts: ["대안"], branch: "수락", next: "다음", limit: "한계", basis: "장면 기준" });
    var k = /다시 쓴 답 확인/.test(req.input) ? "rc" : "fb", v = localStorage.getItem("__br_" + k); return v != null ? v : (k === "rc" ? ${JSON.stringify(GOOD_RC)} : ${JSON.stringify(GOOD_FB)}); };` });

const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤(무한 반복?)"); })]);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
/* 새로 시작: 이 탭 저장소를 비우고 서버(가짜) 처음 값 · 이 기기 값 · 시험 설정을 넣은 뒤 연다 */
async function fresh({ seed = {}, local = {}, hash = "#today" } = {}) {
  await P.send("Page.navigate", { url: BASE + "/bigrock/version.txt" }); await sleep(150);
  const all = Object.assign({ "br.data/main": DATA }, seed);
  await ev(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase("brainy-cache"); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(all))});
    Object.entries(${JSON.stringify(local)}).forEach(([k, v]) => localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v))); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + "/bigrock/index.html" + hash });
  await waitFor(`typeof LIVE !== "undefined" && LIVE.sess && LIVE.real && D`, 10000, "앱 · 서버 기록 읽힘");
}
const server_ = p => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const queue_ = () => ev(`JSON.parse(localStorage.getItem("br.queue") || "{}")`);
const upserts = p => ev(`window.__FAKELOG.filter(x => x[0] === "upsert" && x[1] === ${JSON.stringify(p)}).length`);
const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
const toastText = () => ev(`document.getElementById("toast").textContent`);
const noErrors = () => { const bad = logs.filter(l => !/favicon|fonts|BlockedByClient|net::ERR/.test(l)); ok(!bad.length, "콘솔 오류: " + bad.slice(0, 3).join(" / ")); };
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && !ONLY.split(",").includes(String(no))) return;
  try { await fn(); results.push([no, name, "통과"]); console.log(`✓ ${no} ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message]); console.log(`✗ ${no} ${name}\n    ${e.message}` + (logs.length ? "\n    콘솔: " + logs.slice(0, 3).join(" / ").slice(0, 600) : "")); }
}

await test(1, "기기 줄에 여럿 있을 때 연결되면 재진입 없이 한 번씩 올라감", async () => {
  const q = { "br.sess/q1": sess("q1", { first: { text: "하나", at: iso() } }), "br.sess/q2": sess("q2"), "br.real/r1": { id: "r1", skill: "k1", text: "행동", status: "planned", at: iso() }, "br.log/ps-q9": { kind: "practice", at: iso(), status: "올림" } };
  await fresh({ local: { "br.queue": q } });
  await waitFor(`Object.keys(JSON.parse(localStorage.getItem("br.queue") || "{}")).length === 0`, 6000, "기기 줄 비워짐");
  for (const p of Object.keys(q)) { ok(await server_(p), p + " 서버에 없음"); const n = await upserts(p); ok(n <= 2, `${p} 를 ${n}번 보냄(재진입)`); }
  ok(!(await ev(`!document.getElementById("qbar").hidden`)), "경고 줄이 남음");
  noErrors();
});

await test(2, "같은 경로를 빨리 여러 번 저장 — 하나씩 차례로 · 서버엔 마지막 값", async () => {
  await fresh({ seed: { "br.sess/a1": sess("a1") } });
  await ev(`localStorage.setItem("__lat", "400"); true`);
  await ev(`(() => { for (let i = 1; i <= 5; i++) { const s = Object.assign({}, SESS.a1, { n: i }); saveSess(s); } return true; })()`);
  ok((await queue_())["br.sess/a1"]?.n === 5, "보내는 동안 기기 줄에 마지막 값이 없음");
  ok((await ev(`SESS.a1.n`)) === 5, "화면 값이 마지막이 아님");
  await waitFor(`!Object.keys(JSON.parse(localStorage.getItem("br.queue") || "{}")).length`, 8000, "다 올라감");
  ok((await server_("br.sess/a1")).n === 5, "서버 값이 마지막(5)이 아님: " + (await server_("br.sess/a1")).n);
  const n = await upserts("br.sess/a1"); ok(n <= 3, `5번 저장에 ${n}번 보냄 — 겹쳐 보냄`);
  await ev(`localStorage.removeItem("__lat"); true`);
  noErrors();
});

await test(3, "쓰기 실패 → 기기에 남고 경고 → 연결되면 올라감", async () => {
  await fresh({ seed: { "br.sess/b1": sess("b1") } });
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "br.sess/" })); saveSess(Object.assign({}, SESS.b1, { mark: "x" })); true`);
  await waitFor(`!document.getElementById("qbar").hidden`, 4000, "경고 줄");
  ok((await queue_())["br.sess/b1"]?.mark === "x", "실패한 값이 기기 줄에 없음");
  await ev(`saveSess(Object.assign({}, SESS.b1, { mark: "y" })); true`);
  await sleep(300);
  await ev(`localStorage.removeItem("__fail"); window.dispatchEvent(new Event("online")); true`);
  await waitFor(`!Object.keys(JSON.parse(localStorage.getItem("br.queue") || "{}")).length`, 5000, "다시 올라감");
  ok((await server_("br.sess/b1")).mark === "y", "서버에 최신 값(y)이 아님");
  await waitFor(`document.getElementById("qbar").hidden`, 3000, "경고 줄 사라짐");
  noErrors();
});

await test(4, "보내는 중에 화면을 닫아도 내용이 남아 다음에 올라감", async () => {
  await fresh({ seed: { "br.sess/c1": sess("c1") } });
  await ev(`localStorage.setItem("__lat", "3000"); saveSess(Object.assign({}, SESS.c1, { first: { text: "닫기 전 답", at: new Date().toISOString() } })); true`);
  await sleep(200);
  await ev(`localStorage.removeItem("__lat"); true`);
  await P.send("Page.reload", {}); await sleep(300);
  await waitFor(`typeof LIVE !== "undefined" && LIVE.sess`, 8000);
  await waitFor(`!Object.keys(JSON.parse(localStorage.getItem("br.queue") || "{}")).length`, 6000, "다시 올라감");
  ok((await server_("br.sess/c1")).first?.text === "닫기 전 답", "닫기 전 답이 서버에 없음");
  noErrors();
});

await test(5, "피드백 답이 {} 여도 멈춰 있지 않고 오류 · 다시 보내기로 고침", async () => {
  await fresh({ seed: { "br.sess/d1": sess("d1") }, local: { "__br_fb": "{}", "__ai_delay": "100" }, hash: "#practice/k1/s/d1" });
  await waitFor(`document.getElementById("a-first")`);
  await ev(`document.getElementById("a-first").value = "내 첫 답"; true`);
  await click("[data-sendfb]");
  await waitFor(`document.querySelector(".err [data-sendfb]")`, 6000, "오류 · 다시 보내기");
  ok(!(await ev(`!!RUN.d1`)), "RUN 이 남음");
  ok((await ev(`SESS.d1.first.text`)) === "내 첫 답", "첫 답이 사라짐");
  await ev(`localStorage.removeItem("__br_fb"); true`);
  await click(".err [data-sendfb]");
  await waitFor(`SESS.d1.step === "feedback" && document.querySelector(".fb")`, 6000, "피드백 카드");
  ok(!(await ev(`!!RUN.d1`)), "RUN 이 남음(성공 뒤)");
});

await test(6, "다시 답 확인이 형식 틀려도 오류 · 다시 보내기", async () => {
  const fb = JSON.parse(GOOD_FB);
  await fresh({ seed: { "br.sess/e1": sess("e1", { step: "retry", first: { text: "첫", at: iso() }, fb }) }, local: { "__br_rc": "{\"x\":1}", "__ai_delay": "100" }, hash: "#practice/k1/s/e1" });
  await waitFor(`document.getElementById("a-retry")`);
  await ev(`document.getElementById("a-retry").value = "다시 쓴 답"; true`);
  await click("[data-sendrc]");
  await waitFor(`document.querySelector(".err [data-sendrc-again]")`, 6000, "오류 · 다시 보내기");
  ok(!(await ev(`!!RUN.e1`)), "RUN 이 남음");
  await ev(`localStorage.removeItem("__br_rc"); true`);
  await click(".err [data-sendrc-again]");
  await waitFor(`(SESS.e1.retries || []).slice(-1)[0]?.rc?.changed === "바뀐 점"`, 6000, "바뀐 점");
});

await test(7, "다시 붙기(BR_RESUME) 답이 {} 여도 오류로 끝남", async () => {
  await fresh({ seed: { "br.sess/f1": sess("f1", { step: "wait", first: { text: "첫", at: iso() }, fbAt: iso(-5000), fbRid: "ridf1" }), "ai/ridf1": { status: "끝" }, "ai_out/ridf1": { status: "끝", text: "{}" } }, hash: "#practice/k1/s/f1" });
  await waitFor(`document.querySelector(".err [data-sendfb]")`, 6000, "오류 · 다시 보내기");
  ok(!(await ev(`!!RUN.f1`)), "RUN 이 남음");
});

await test(8, "다시 붙은 확인을 멈추면 다시 쓴 답이 글칸으로 돌아옴", async () => {
  const fb = JSON.parse(GOOD_FB);
  await fresh({ seed: { "br.sess/g1": sess("g1", { step: "recheck", first: { text: "첫", at: iso() }, fb, retries: [{ text: "멈출 다시 답", at: iso(-3000), rcAt: iso(-3000) }], rcRid: "ridg1" }), "ai/ridg1": { status: "받음" } }, hash: "#practice/k1/s/g1" });
  await waitFor(`RUN.g1`, 6000, "다시 붙음");
  await click("[data-stoprc]");
  await waitFor(`SESS.g1.step === "retry" && document.getElementById("a-retry")`, 6000, "다시 쓰기 단계");
  ok((await ev(`document.getElementById("a-retry").value`)) === "멈출 다시 답", "글칸에 다시 답이 없음: " + await ev(`document.getElementById("a-retry").value`));
  ok(!(await ev(`!!RUN.g1`)), "RUN 이 남음");
});

await test(9, "요청 번호 없이 기다림으로 남은 연습 — 오래되면 바로, 갓 보낸 건 조금 뒤 다시 보내기", async () => {
  await fresh({ seed: { "br.sess/h1": sess("h1", { step: "wait", first: { text: "첫", at: iso() }, fbAt: iso(-120000) }), "br.sess/h2": sess("h2", { step: "wait", first: { text: "둘", at: iso() }, fbAt: new Date().toISOString() }) }, hash: "#practice/k1/s/h1" });
  await waitFor(`SESS.h1.fbErr && document.querySelector(".err [data-sendfb]")`, 5000, "오래된 것 오류");
  await waitFor(`SESS.h2.fbErr`, 40000, "갓 보낸 것도 조금 뒤 오류");
});

await test(10, "지우기 일부 실패 — 정확히 알리고 실패분은 남김", async () => {
  await fresh({ seed: { "br.sess/i1": sess("i1", { step: "done" }), "br.real/j1": { id: "j1", skill: "k1", text: "행동", status: "planned", at: iso() } }, hash: "#settings" });
  await ev(`localStorage.setItem("__fail", JSON.stringify({ delete: "br.real/" })); true`);
  await click("[data-wipe]");
  await waitFor(`/못 지웠/.test(document.getElementById("toast").textContent)`, 5000, "실패 안내");
  const t = await toastText(); ok(/1개/.test(t), "개수 안내가 틀림: " + t);
  ok(await server_("br.real/j1"), "실패한 것이 서버에서 사라짐");
  ok(!(await server_("br.sess/i1")), "지운 것이 남음");
  ok(await ev(`!!REAL.j1`), "실패한 것이 화면에서 사라짐");
  await ev(`localStorage.removeItem("__fail"); true`);
  await sleep(1500); await ev(`render(); true`);
  ok(await ev(`!!REAL.j1`), "다시 그려도 실패한 것이 있어야 함");
});

await test(11, "안 올라간 기록 · 작업 중이면 지우기를 막음", async () => {
  await fresh({ seed: { "br.sess/k1s": sess("k1s", { step: "done" }) }, hash: "#settings" });
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "br.sess/" })); saveSess(Object.assign({}, SESS.k1s, { z: 1 })); true`);
  await sleep(300);
  await click("[data-wipe]"); await sleep(500);
  ok(/올라간 뒤|못 올린/.test(await toastText()), "막는 안내가 없음: " + await toastText());
  ok(await server_("br.sess/k1s"), "안 올라간 기록이 있는데 지워짐");
  ok((await queue_())["br.sess/k1s"], "기기 줄이 지워짐");
});

await test(12, "주소로 연습 시작 — 서버 저장이 바로 다시 그려도 연습은 하나만 생김", async () => {
  await fresh();
  await ev(`location.hash = "#practice/k1/learn"; true`);
  await waitFor(`/\\/s\\//.test(location.hash)`, 6000, "연습 주소로 바뀜");
  await sleep(800);
  const n = await ev(`Object.keys(window.__fakeDocs()).filter(k => k.indexOf("br.sess/") === 0).length`);
  ok(n === 1, `연습이 ${n}개 생김(하나여야 함)`);
  ok(await ev(`Object.keys(SESS).length === 1`), "화면의 연습 수가 하나가 아님");
  ok(await ev(`/내 차례/.test(document.getElementById("view").textContent)`), "연습 화면(예시 → 내 차례)이 안 보임");
  ok(!(await ev(`!document.getElementById("qbar").hidden`)), "경고 줄이 뜸");
  noErrors();
});

await test(13, "연습은 실전 고르기 없이 끝남 — br.real 안 생기고 기록 한 줄", async () => {
  await fresh({ seed: { "br.sess/m1": sess("m1", { step: "feedback", first: { text: "첫", at: iso() }, fb: JSON.parse(GOOD_FB) }) }, hash: "#practice/k1/s/m1" });
  await waitFor(`document.querySelector("[data-finish]")`, 5000, "끝내기 단추");
  ok(!(await ev(`/실전 고르/.test(document.getElementById("view").textContent)`)), "실전 고르기 글이 보임");
  await click("[data-finish]");
  await waitFor(`SESS.m1.step === "done"`, 4000, "끝남");
  await sleep(300);
  ok(await server_("br.log/ps-m1"), "기록 한 줄 없음");
  ok(!(await ev(`Object.keys(window.__fakeDocs()).some(k => k.indexOf("br.real/") === 0)`)), "실전이 생김");
  noErrors();
});

await test(14, "예전 「실전 고를 차례」 연습도 열리고 끝낼 수 있음", async () => {
  await fresh({ seed: { "br.sess/n1": sess("n1", { step: "pick", first: { text: "첫", at: iso() }, fb: JSON.parse(GOOD_FB) }) }, hash: "#practice/k1/s/n1" });
  await waitFor(`document.querySelector("[data-finish]")`, 5000, "끝내기 단추");
  await click("[data-finish]");
  await waitFor(`SESS.n1.step === "done"`, 4000, "끝남");
  noErrors();
});

await test(15, "상황극 — 고른 모델로 부르고, 맥락 전체를 보내고, 복기까지 · 실전 안 생김", async () => {
  await fresh({ local: { "__ai_delay": "100" }, hash: "#sim/sim-t1" });
  await waitFor(`LIVE.sim && LIVE.pref && document.querySelector("[data-simstart]")`, 6000, "시작 단추");
  await click("[data-simstart]");
  await waitFor(`/\\/s\\//.test(location.hash) && document.getElementById("sim-in")`, 5000, "대화 화면");
  ok(await ev(`/첫 인사/.test(document.querySelector(".chat").textContent)`), "상대 첫 말이 안 보임");
  ok(await ev(`Object.keys(SIMS).length === 1`), "상황극이 하나가 아님");
  await ev(`document.getElementById("sim-in").value = "내 말 하나"; true`); await click("[data-simsend]");
  await waitFor(`/상대 답 1/.test(document.querySelector(".chat").textContent)`, 5000, "상대 답 1");
  const r1 = await ev(`window.__REQS.slice(-1)[0]`);
  ok(r1.engine === "gpt" && r1.pinModel === "gpt-6.3-astra" && r1.pinEffort === "xhigh", "기본 모델 고정이 안 감: " + JSON.stringify([r1.engine, r1.pinModel, r1.pinEffort]));
  ok(await ev(`/gpt-6.3-astra · xhigh/.test(document.querySelector(".chat").textContent)`), "실제 쓴 모델이 안 보임");
  await click("[data-simcoach]");
  await waitFor(`/질문 하나 더/.test(document.getElementById("view").textContent) && document.getElementById("sim-in")`, 5000, "잠깐 코칭");
  await ev(`document.getElementById("sim-in").value = "내 말 둘"; true`); await click("[data-simsend]");
  await waitFor(`document.querySelector("[data-simreview]")`, 5000, "장면 끝 → 복기 단추");
  const r2 = await ev(`window.__REQS.filter(q => /상대 역할/.test(q.input)).slice(-1)[0].input`);
  ok(/첫 인사/.test(r2) && /내 말 하나/.test(r2) && /상대 답 1/.test(r2) && /내 말 둘/.test(r2), "앞 대화가 다음 요청에 안 감");
  ok(!/수락 — 받아 준다/.test(await ev(`window.__REQS.filter(q => /잠깐 코칭/.test(q.input))[0].input`)), "잠깐 코칭에 반응 방향이 샘");
  await click("[data-simreview]");
  await waitFor(`/바꿀 하나/.test(document.getElementById("view").textContent)`, 5000, "복기 카드");
  const x = await ev(`Object.values(SIMS)[0]`);
  ok(x.state === "done", "끝 상태 아님");
  await sleep(400);
  ok(await server_("br.log/sm-" + x.id), "상황극 기록 한 줄 없음");
  ok(await server_("br.sim/" + x.id), "상황극이 서버에 없음");
  ok(!(await ev(`Object.keys(window.__fakeDocs()).some(k => k.indexOf("br.real/") === 0)`)), "실전이 생김");
  ok(((await server_("br.pref/ai")) || {}).used === "gpt-6.3-astra · xhigh", "최근 실제 사용이 안 남음");
  noErrors();
});

await test(16, "상황극 모델 바꾸기 — 설정에서 고르면 다음 요청에 그 값 · Claude 도", async () => {
  await fresh({ local: { "__ai_delay": "100" }, hash: "#settings" });
  await waitFor(`LIVE.pref && document.querySelector('[data-aipick="gpt-medium"]')`, 5000, "모델 고르기");
  await click('[data-aipick="gpt-medium"]');
  await waitFor(`((window.__fakeDocs()["br.pref/ai"] || {}).data || {}).sim === "gpt-medium"`, 4000, "설정 저장");
  await ev(`location.hash = "#sim/sim-t1"; true`); await waitFor(`document.querySelector("[data-simstart]")`); await click("[data-simstart]");
  await waitFor(`document.getElementById("sim-in")`);
  await ev(`document.getElementById("sim-in").value = "안녕"; true`); await click("[data-simsend]");
  await waitFor(`window.__REQS.length >= 1`, 5000, "요청");
  ok((await ev(`window.__REQS.slice(-1)[0].pinEffort`)) === "medium", "medium 이 안 감");
  await waitFor(`document.getElementById("sim-in")`, 5000);
  await ev(`location.hash = "#settings"; true`); await waitFor(`document.querySelector('[data-aipick="claude-fable"]')`); await click('[data-aipick="claude-fable"]');
  await ev(`location.hash = "#sim/sim-t1"; true`); await waitFor(`document.querySelector("[data-simstart]")`); await click("[data-simstart]");
  await waitFor(`document.getElementById("sim-in")`);
  await ev(`document.getElementById("sim-in").value = "안녕2"; true`); await click("[data-simsend]");
  await waitFor(`window.__REQS.length >= 2`, 5000, "요청 2");
  const q = await ev(`window.__REQS.slice(-1)[0]`);
  ok(q.engine === "claude" && q.model === "fable" && !q.pinModel, "Claude 고정이 안 감: " + JSON.stringify([q.engine, q.model, q.pinModel]));
  noErrors();
});

await test(17, "상황극 다시 붙기 — 화면을 닫았다 열어도 같은 요청의 답을 받음", async () => {
  const x = { id: "sx1", scene: "sim-t1", title: "시험 장면", stage: "시험 단계", branch: "yes", pick: "gpt-xhigh", state: "wait", kind: "say", rid: "ridsx1", askAt: iso(-3000), tries: 1,
    turns: [{ who: "them", say: "첫 인사", at: iso(-9000) }, { who: "me", say: "닫기 전 내 말", at: iso(-4000) }], coach: [], startedAt: iso(-9000) };
  await fresh({ seed: { "br.sim/sx1": x, "ai/ridsx1": { status: "끝" }, "ai_out/ridsx1": { status: "끝", text: JSON.stringify({ say: "다시 붙은 답", action: "", end: false }), used: "gpt-6.3-astra · xhigh" } }, hash: "#sim/sim-t1/s/sx1" });
  await waitFor(`SIMS.sx1 && SIMS.sx1.state === "talk" && /다시 붙은 답/.test(document.getElementById("view").textContent)`, 6000, "다시 붙어 답 받음");
  ok((await ev(`SIMS.sx1.turns.length`)) === 3, "턴 수가 틀림");
  ok(!(await ev(`window.__REQS.length`)), "새로 보냄(다시 붙어야 함)");
  noErrors();
});

await test(18, "몸짓 연습 — 고른 관찰 · 메모가 br.body 와 기록 한 줄로 남음", async () => {
  await fresh({ hash: "#body/bd-t1" });
  await waitFor(`LIVE.body && document.querySelector("[data-bmark]")`, 5000, "몸짓 화면");
  ok(await ev(`/단정하지 않아요/.test(document.getElementById("view").textContent)`), "주의 글이 안 보임");
  await click('[data-bmark="끝까지 봤다"]');
  await waitFor(`document.querySelector('[data-bmark="끝까지 봤다"][aria-pressed="true"]')`, 3000, "고름 표시");
  await ev(`document.getElementById("bd-note").value = "말끝에서 피함"; true`);
  await click("[data-bsave]");
  await waitFor(`Object.keys(BODY).length === 1`, 3000, "저장");
  await sleep(400);
  const b = Object.values(await ev(`BODY`))[0];
  ok(b.marks[0] === "끝까지 봤다" && b.note === "말끝에서 피함", "내용이 틀림");
  ok(await server_("br.body/" + b.id), "서버에 없음"); ok(await server_("br.log/bd-" + b.id), "기록 한 줄 없음");
  noErrors();
});

/* ── 3판 (A 장면 훈련 · B 연속 이야기 · 방향 → 장면 · 응용 · 교과서 · 음성 결산 · ★) — 꾸민 자료 ── */
const V3 = { version: "v3t", areas: [{ id: "a1", name: "유머", short: "유머", icon: "smile" }, { id: "a2", name: "바디랭귀지", short: "몸짓", icon: "body", kind: "body" }],
  dirs: [{ id: "w-cb", area: "a1", name: "콜백 — 아까 그거", one: "앞의 웃음을 다시", items: ["w-cb", "ap-1"] }, { id: "w-ey", area: "a2", name: "시선", one: "문장 끝까지", items: ["w-ey"] }],
  wiki: [{ id: "w-cb", area: "a1", kind: "skill", dir: "w-cb", name: "콜백 — 아까 그거", one: "앞의 웃음을 다시", criteria: ["앞 대화 다시 꺼냄 — 둘이 웃은 것", "짧게 — 한 문장"], scenes: [{ id: "s1", situ: "고른 장면: 카페에서 아까 메뉴 얘기" }], related: ["w-ey"], src: [{ t: "근거 위키", path: "x.md" }] },
    { id: "ap-1", area: "a1", kind: "apply", parent: "w-cb", dir: "w-cb", name: "응용 꼭지 잇기", one: "일상에서 짧게", criteria: ["꼭지 잇기"], scenes: [{ id: "s2", situ: "친구 모임" }], related: ["w-cb"] },
    { id: "w-ey", area: "a2", kind: "skill", dir: "w-ey", name: "시선", one: "문장 끝까지", criteria: ["문장 끝까지 봄"], scenes: [{ id: "s3", situ: "대화 중" }] }],
  story: { id: "sg", title: "시험 이야기", partner: { name: "지안", about: "만든 인물" }, cast: [{ name: "지안", role: "상대", about: "만든" }], rules: ["무조건 호의 금지"],
    chapters: [{ title: "첫 만남", place: "모임", situation: "처음 상황", skills: ["w-cb"], turns: 1, opening: { who: "지안", say: "안녕", action: "" }, branches: ["웃음: 웃는다"], seeds: ["씨앗"] },
      { title: "마지막 시험", place: "카페", situation: "시험 상황", skills: ["w-cb", "w-ey"], turns: 1, exam: true }] },
  coach: { partner: ["상대 규칙3"], scoring: ["행동만"], scene: [], plan: [], real: [] }, cues: [] };
const BOOK3 = { units: [{ id: "u1", title: "유머 단원", summary: "단원 **요약**", review: "## 확인 문제\n1. 콜백이란?\n> [!정답] 앞 웃음 다시", chapters: [{ id: "c1", title: "콜백 쓰는 법", drillIds: ["w-cb"], md: "## 한눈에\n요약 줄\n## 쓰는 때\n둘이 웃은 뒤 몇 분 지나서\n## 멈출 때\n상대가 진지할 때\n## 확인 문제\n1. 언제?\n> [!정답] 웃은 뒤" }] }] };
const fresh3 = (o = {}) => fresh(Object.assign({}, o, { seed: Object.assign({ "br.data/v3": V3, "br.data/book": BOOK3 }, o.seed || {}), hash: o.hash || "" }));
const reqs = re => ev(`window.__REQS.filter(r => ${re}.test(String(r.input || ""))).map(r => String(r.input))`);
async function answer(text){ await waitFor(`document.getElementById("v3-say")`, 8000, "답 칸"); await ev(`(() => { const t = document.getElementById("v3-say"); t.value = ${JSON.stringify(text)}; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`); await click("[data-v3submit]"); }

await test(19, "3판 첫 화면 — 빈 주소는 A, A/B 바꿔도 기록은 같음 · 2판 화면도 그대로", async () => {
  await fresh3();
  await waitFor(`V3D && LIVE.play && document.querySelector(".tiles .tile")`, 8000, "A 네 영역");
  ok(location => true, ""); ok((await ev(`document.querySelectorAll(".tiles .tile").length`)) === 2, "영역 타일 수");
  await click('[data-v3var="b"]'); await waitFor(`location.hash.startsWith("#b") && document.body.classList.contains("vb")`, 4000, "B 로 바뀜");
  ok((await ev(`localStorage.getItem("br.variant")`)) === '"b"' || (await ev(`lsGet("br.variant")`)) === "b", "고른 화면 기억 안 됨");
  await ev(`location.hash = "#today"; true`); await waitFor(`!document.body.classList.contains("v3") && document.querySelector("#tabbar a[data-v=today]")`, 4000, "2판 오늘 화면 + 원래 탭");
  noErrors();
});

await test(20, "방향 → 장면 고르기 → 상황극 — 하나만 생김 · 고른 장면 · 교과서 쓰는 법이 코칭에 · 점수는 앱이 셈", async () => {
  await fresh3({ hash: "#a/plan/a1" });
  await waitFor(`document.querySelector(".dircard")`, 8000, "방향 카드");
  ok((await ev(`document.querySelectorAll(".dircard").length`)) === 1, "응용이 따로 방향으로 나옴");
  ok(/응용 1/.test(await ev(`document.querySelector(".dircard").textContent`)), "응용 개수 표시 없음");
  await ev(`location.hash = "#a/dir/w-cb"; true`); await waitFor(`document.querySelector("[data-v3scene]")`, 4000, "장면 단추");
  ok(await ev(`!!document.querySelector(".bk-ch")`), "교과서 소단원 없음");
  await click("[data-v3scene]");
  await waitFor(`Object.keys(PLAYS).length === 1 && Object.values(PLAYS)[0].state === "turn"`, 8000, "장면 열림");
  await sleep(300); ok((await ev(`Object.keys(PLAYS).length`)) === 1, "상황극이 여러 개 생김");
  const op = (await reqs(`/장면 열기/`))[0]; ok(op && op.includes("고른 장면: 카페에서 아까 메뉴 얘기"), "고른 장면이 안 감");
  ok(op.includes("둘이 웃은 뒤 몇 분 지나서"), "교과서 쓰는 법이 프롬프트에 없음");
  ok(await ev(`!!document.querySelector("[data-v3how]")`), "쓰는 법 단추 없음");
  await click("[data-v3how]"); await waitFor(`/둘이 웃은 뒤/.test(document.getElementById("v3sheet").textContent)`, 3000, "쓰는 법 시트");
  await click("[data-v3close]");
  await answer("아까 그 메뉴 얘기요");
  await waitFor(`Object.values(PLAYS)[0].state === "scored"`, 8000, "채점");
  const p = Object.values(await ev(`PLAYS`))[0], sc = p.turns[0].tries[0].sc;
  ok(sc.items[0].pts === 2 && sc.items.slice(1).every(i => i.pts === null), "항목 점수 틀림");
  ok(!("total" in sc) || sc.total !== 99, "AI 합계를 믿음");
  await click("[data-v3retry]"); await answer("다시: 아까 그거"); await waitFor(`Object.values(PLAYS)[0].state === "scored" && Object.values(PLAYS)[0].turns[0].tries.length === 2`, 8000, "다시 채점");
  for (let i = 0; i < 12; i++) { const st = await ev(`Object.values(PLAYS)[0].state`); if (st === "done") break;
    if (st === "scored") await click("[data-v3next]"); else if (st === "turn") await answer("다음 턴 말"); await sleep(400); }
  await waitFor(`Object.values(PLAYS)[0].state === "done"`, 10000, "끝");
  const id = await ev(`Object.keys(PLAYS)[0]`); ok(await server_("br.play/" + id), "서버에 없음");
  ok(await ev(`Object.keys(window.__fakeDocs()).some(k => k.startsWith("br.log/pl-"))`), "기록 한 줄 없음");
  noErrors();
});

await test(21, "연속 이야기 — 앞 장 기억 · 실제 대사가 다음 장에 · 종합시험은 도움 숨기고 끝나면 복기에서", async () => {
  await fresh3({ hash: "#b" });
  await waitFor(`document.querySelector("[data-v3story]")`, 8000, "이야기 시작 단추"); await click("[data-v3story]");
  await waitFor(`curStory() && document.querySelector("[data-v3ch]")`, 4000, "1장"); await click("[data-v3ch]");
  await waitFor(`Object.values(PLAYS)[0] && Object.values(PLAYS)[0].state === "turn"`, 8000, "1장 열림");
  ok((await reqs(`/장면 열기/`))[0].includes("첫 말(이대로 시작): 지안 — 「안녕」"), "장 첫 말이 안 감");
  await answer("1장에서 한 진짜 말"); await waitFor(`Object.values(PLAYS)[0].state === "scored"`, 8000, "채점"); await click("[data-v3next]");
  await waitFor(`curStory().chapters[1].status === "open"`, 8000, "2장 열림");
  await ev(`startChapter(curStory(), 2, "b"); true`);
  await waitFor(`Object.values(PLAYS).some(p => p.ch === 2 && p.state === "turn")`, 8000, "2장(시험) 열림");
  const op2 = (await reqs(`/장면 열기/`)).slice(-1)[0];
  ok(op2.includes("기억할 것") && op2.includes("1장에서 한 진짜 말"), "앞 장 기억 · 실제 대사가 안 이어짐");
  ok(await ev(`!document.querySelector("[data-v3opt]") && !document.querySelector("[data-v3how]") && !document.querySelector("[data-v3cues]") && !document.querySelector("[data-v3body]")`), "종합시험인데 고를 말 · 쓰는 법 · 뜻 보기 · 몸짓 추천이 보임");
  await ev(`(() => { const i = document.getElementById("v3-body"); i.value = "고개 끄덕임"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await answer("시험 답"); await waitFor(`Object.values(PLAYS).find(p => p.ch === 2).state === "done"`, 8000, "시험 끝(채점 화면 없이 바로)");
  ok(!(await ev(`!!document.querySelector("[data-v3retry]")`)), "시험에서 다시 해 보기가 보임");
  ok(await ev(`!!document.querySelector("[data-v3how]")`), "끝난 뒤 복기에 쓰는 법이 안 보임");
  ok(await ev(`curStory().chapters.every(c => c.status === "done")`), "장 상태");
  noErrors();
});

await test(22, "음성 — 훈련문(식별번호 · 결산 모양) · 잘못된 글 막음 · 미리 보고 고침 · 앱이 다시 채점 · 같은 결산 두 번 막음", async () => {
  await fresh3({ hash: "#a/dir/w-cb" });
  await waitFor(`document.querySelector("[data-v3scene]") && LIVE.voice`, 8000, "준비");
  await click('[data-v3sheet="voice"]'); await waitFor(`document.querySelector("[data-v3mkvoice]")`, 3000, "음성 시트");
  await click('[data-v3mkvoice="now"]'); await waitFor(`document.querySelector("[data-v3mkgo]")`, 3000, "넣을 것 고르기"); await click("[data-v3mkgo]"); await waitFor(`voiceList().length === 1`, 3000, "훈련문 생김");
  const x = (await ev(`voiceList()`))[0];
  ok(/BR-[A-Z0-9]{4,8}/.test(x.code) && x.md.includes("=== 큰바위 결산 " + x.code + " ===") && x.md.includes("=== 끝 ==="), "훈련문 모양");
  ok(x.md.includes("교과서 — 기술 쓰는 법"), "배운 것(교과서)이 훈련문에 없음");
  const go_ = await ev(`(() => { let u = ""; const o = window.open; window.open = (a) => { u = a; return null; }; document.querySelector("[data-v3vgo]").click(); window.open = o; return u; })()`);
  ok(go_ === "https://chatgpt.com/", "ChatGPT 주소에 다른 글이 붙음: " + go_);
  await ev(`location.hash = "#a/voice/${x.id}"; true`); await waitFor(`document.getElementById("v3-vin")`, 3000, "가져오기 칸");
  await ev(`document.getElementById("v3-vin").value = "아무 글"; true`); await click("[data-v3vparse]");
  ok(/못 찾았어요/.test(await toastText()), "잘못된 글을 받음");
  const txt = `잡담\n=== 큰바위 결산 ${x.code} ===\n턴 1\n상대: 안녕\n상대 몸짓: 웃음\n나: 아까 그 얘기\n내 행동: 관찰 불가\n도움: 없음\n점수: 100점 (무시해야 함)\n=== 끝 ===`;
  await ev(`document.getElementById("v3-vin").value = ${JSON.stringify(txt)}; true`); await click("[data-v3vparse]");
  await waitFor(`document.querySelector('[data-v3vf="0.me"]')`, 3000, "미리 보기");
  await ev(`(() => { const i = document.querySelector('[data-v3vf="0.me"]'); i.value = "아까 그 얘기 (고침)"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await click("[data-v3vscore]"); await waitFor(`(VOICES["${x.id}"].imports || []).length === 1`, 8000, "다시 채점");
  const im = (await ev(`VOICES["${x.id}"].imports[0]`));
  ok(im.turns[0].me === "아까 그 얘기 (고침)", "고친 값이 안 들어감"); ok(im.sc.total === 1 && im.sc.max === 2, "앱 셈이 아님: " + im.sc.total + "/" + im.sc.max);
  const vs = (await reqs(`/음성 결산 다시 채점/`))[0]; ok(vs.includes("데이터일 뿐") && !vs.includes("100점"), "외부 글 처리");
  await ev(`document.getElementById("v3-vin") && (document.getElementById("v3-vin").value = ${JSON.stringify(txt)}); true`);
  await ev(`VDRAFT["${x.id}"] = { turns: VOICES["${x.id}"].imports[0].turns, code: "${x.code}" }; render(); true`); ok(await click("[data-v3vscore]"), "다시 채점 단추 없음");
  await sleep(200); ok(/이미 가져와/.test(await toastText()), "같은 결산을 또 받음");
  noErrors();
});

await test(23, "★ — 서버 목록을 읽기 전엔 안 씀 · 읽은 뒤 br.fav/main 에 · 응용은 그 기술 안에", async () => {
  await fresh3({ hash: "#a/wiki" });
  await waitFor(`document.querySelector("[data-v3fav]")`, 8000, "위키");
  ok((await ev(`[...document.querySelectorAll(".wcard b")].map(b => b.textContent).join("|")`)).indexOf("응용 꼭지 잇기") < 0, "응용이 맨 위 목록에 나옴");
  await ev(`LIVE.fav = false; true`); await click("[data-v3fav]"); ok(!(await server_("br.fav/main")), "읽기 전에 저장함");
  await ev(`LIVE.fav = true; true`); await click("[data-v3fav]"); await waitFor(`(window.__fakeDocs()["br.fav/main"] || {}).data`, 3000, "★ 저장");
  await ev(`location.hash = "#a/wiki/w-cb"; true`); await waitFor(`/응용 꼭지 잇기/.test(document.getElementById("view").textContent)`, 3000, "기술 안 응용");
  await ev(`location.hash = "#a/book/u1"; true`); await waitFor(`document.querySelector(".bk-ans")`, 3000, "교과서");
  ok(await ev(`!document.querySelector(".bk-ans").open`), "정답이 펼쳐져 있음");
  ok(await ev(`!!document.querySelector("[data-learnpick]") && !!document.querySelector(".ln-btn")`), "학습 노트 부품 없음");
  noErrors();
});

await test(24, "주간 실전 — 기록으로 제안 → 고른 것만 br.real", async () => {
  await fresh3({ hash: "#a/real" });
  await waitFor(`document.querySelector("[data-v3week]") && LIVE.week`, 8000, "실전 화면"); await click("[data-v3week]");
  await waitFor(`document.querySelector("[data-v3choose]")`, 8000, "제안"); ok(!Object.keys(await ev(`REAL`)).length, "고르기 전에 실전이 생김");
  await click("[data-v3choose]"); await waitFor(`Object.keys(REAL).length === 1`, 4000, "고른 것 하나");
  noErrors();
});

/* ── 3판 검수 고침 (2026-12-14) — 종합시험 공통 채점표 · 점수 범위 · 근거 · 음성 잠금 · 이중 합산 · 맥락 · 교과서 소제목 · 주간 근거 ── */
const W4 = (id, area, extra = {}) => Object.assign({ id, area, kind: "skill", dir: id, name: id + " 기술", one: id + " 한 줄", criteria: [id + " 기준 가", id + " 기준 나"], na: ["", ""], scenes: [{ id: id + "-s", situ: id + " 장면" }], related: [] }, extra);
const V3X = { version: "v3x", areas: [{ id: "a1", name: "소통", icon: "chat" }, { id: "a2", name: "사회", icon: "eye" }, { id: "a3", name: "유머", icon: "laugh" }, { id: "a4", name: "몸짓", icon: "body", kind: "body" }],
  dirs: ["r1", "r2", "s1", "s2", "h1", "b1", "b2"].map(k => ({ id: k, area: { r: "a1", s: "a2", h: "a3", b: "a4" }[k[0]], name: k + " 기술", one: "", items: [k] })),
  wiki: [W4("r1", "a1"), W4("r2", "a1"), W4("s1", "a2"), W4("s2", "a2"), W4("h1", "a3"), W4("b1", "a4"), W4("b2", "a4"), W4("ap-h", "a3", { kind: "apply", parent: "h1" })],
  story: { id: "sx", title: "네 영역 이야기", partner: { name: "지안", about: "만든 인물" }, cast: [], rules: [],
    chapters: [{ title: "1장", skills: ["s1", "h1", "b1"] }, { title: "2장", skills: ["r1", "h1", "s2"] }, { title: "3장", skills: ["r2", "b2", "r1"] }, { title: "시험", skills: ["r2", "r1", "s2", "b2"], exam: true }] },
  coach: { partner: [], scoring: ["행동만"], scene: [], plan: [], real: [] }, cues: [] };
const setVal = (sel, v) => ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); if (!i) return false; i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);

await test(25, "종합시험 — 웹 · 음성 같은 채점표(네 영역 하나씩 · 앞서 배운 것) · 시험 중 추천 · 채점 · 다시 · 코칭 없음 · 복기에서만 해설", async () => {
  await fresh3({ seed: { "br.data/v3": V3X }, hash: "#b" });
  await waitFor(`V3D && V3D.version === "v3x" && LIVE.story && LIVE.play`, 8000, "자료");
  await ev(`(() => { const s = startStory(); s.chapters.forEach(c => { c.status = c.n < 4 ? "done" : "open"; }); v3Save("story", s); startChapter(s, 4, "b"); return true; })()`);
  await waitFor(`Object.values(PLAYS)[0] && Object.values(PLAYS)[0].state === "turn"`, 8000, "시험 열림");
  const p = Object.values(await ev(`PLAYS`))[0];
  ok(JSON.stringify(p.rubric.map(r => r.area)) === '["a1","a2","a3","a4"]', "영역이 고르지 않음: " + p.rubric.map(r => r.area).join(","));
  ok(JSON.stringify(p.rubric.map(r => r.wid)) === '["r1","s2","h1","b2"]', "앞서 배운 것 순이 아님: " + p.rubric.map(r => r.wid).join(","));
  const op = (await reqs(`/장면 열기/`)).slice(-1)[0]; ok(/빈 배열/.test(op) && !/쓰는 법\(코칭/.test(op), "시험 장면 열기에 고를 말 요청 · 쓰는 법이 들어감");
  ok(await ev(`!document.querySelector("[data-v3opt],[data-v3body],[data-v3how],[data-v3cues],.rub")`), "시험 중 추천 · 쓰는 법 · 채점표가 보임");
  ok(await ev(`!document.getElementById("sheetwrap").innerHTML && (openCoach(), !document.getElementById("sheetwrap").innerHTML)`), "시험 중 코치 창이 열림");
  for (let i = 0; i < 6; i++) { const st = await ev(`Object.values(PLAYS)[0].state`); if (st === "done") break;
    ok(st !== "scored", "시험 중 채점 화면이 나옴"); ok(!(await ev(`!!document.querySelector(".scorebox,[data-v3retry],[data-v3why]")`)), "시험 중 점수 · 다시 · 코칭 단추가 보임");
    if (st === "turn") { await setVal("#v3-body", "천천히 고개 끄덕임"); await answer("시험 말 " + i); } await sleep(500); }
  await waitFor(`Object.values(PLAYS)[0].state === "done"`, 10000, "시험 끝");
  ok((await ev(`document.querySelectorAll("details[open] .turnlist .item").length`)) >= 4, "복기에 채점 근거가 안 열림");
  const x = await ev(`(() => { const s = curStory(); const v = makeVoice({ kind: "exam", sid: s.id, ch: 4 }); return v; })()`);
  ok(JSON.stringify(x.rubric.map(r => r.label)) === JSON.stringify(p.rubric.map(r => r.label)), "음성 시험 채점표가 웹과 다름");
  ok(!/방법:|교과서 — 기술 쓰는 법|「코치」라고 하면 상대 역할을 멈추고|결산 때 쓸 기준|자주 놓치는 행동/.test(x.md) && !p.rubric.some(r => x.md.includes(r.label)), "음성 시험 훈련문에 방법 · 코치 힌트 · 기준이 들어감");
  ok(/도중에 코칭 · 힌트 · 채점/.test(x.md), "음성 시험 규칙 없음"); ok(x.practice === "이미 끝낸 장", "끝낸 장 음성이 따로 연습이 아님: " + x.practice);
  noErrors();
});

await test(26, "채점 값 지키기 — 0~2 밖 · 소수 · 근거 없는 인용은 관찰 불가(0점 아님) · 합은 앱이", async () => {
  await fresh3({ hash: "#a/dir/w-cb" }); await waitFor(`document.querySelector("[data-v3scene]")`, 8000, "장면");
  await ev(`localStorage.setItem("__v3items", ${JSON.stringify(JSON.stringify([{ k: "r1", pts: 5, ev: "아까" }, { k: "r2", pts: 2, ev: "지어낸 문장이에요" }, { k: "r3", pts: "1", ev: "아까 그 … 얘기" }]))}); true`);
  await click("[data-v3scene]"); await waitFor(`Object.values(PLAYS)[0] && Object.values(PLAYS)[0].state === "turn"`, 8000, "장면 열림");
  await answer("아까 그 메뉴 얘기요"); await waitFor(`Object.values(PLAYS)[0].state === "scored"`, 8000, "채점");
  const it = (await ev(`Object.values(PLAYS)[0].turns[0].tries[0].sc.items`));
  ok(it[0].pts === null && it[0].fix === "range", "범위 밖 값이 점수가 됨"); ok(it[1].pts === null && it[1].fix === "ev", "답에 없는 인용이 점수가 됨");
  ok(it[2].pts === 1, "실제 인용 · 문자열 1 이 안 셈"); ok(/관찰 불가/.test(await ev(`document.getElementById("view").textContent`)), "관찰 불가 표시 없음");
  ok(await ev(`(() => { const s = sumItems(Object.values(PLAYS)[0].turns[0].tries[0].sc.items); return s.total === 1 && s.max === 2; })()`), "합계");
  ok((await reqs(`/행동 채점/`))[0].includes("글자 그대로 옮긴다"), "근거 규칙이 프롬프트에 없음");
  await ev(`localStorage.removeItem("__v3items"); true`); noErrors();
});

await test(27, "음성 — 잠긴 시험은 따로 연습(장 안 바뀜) · 끝낸 장 음성은 이중 합산 안 함 · 번호 다른 결산은 막음", async () => {
  await fresh3({ hash: "#b" }); await waitFor(`V3D && LIVE.story && LIVE.voice`, 8000, "자료");
  await ev(`(() => { startStory(); return true; })()`); await waitFor(`curStory()`, 3000, "이야기");
  const imp = async (x, code) => { await ev(`location.hash = "#b/voice/${x.id}"; true`); await waitFor(`document.getElementById("v3-vin")`, 3000, "가져오기 칸");
    await ev(`document.getElementById("v3-vin").value = ${JSON.stringify("")} + "=== 큰바위 결산 " + ${JSON.stringify(code || x.code)} + " ===\\n턴 1\\n상대: 안녕\\n나: 음성으로 한 말\\n내 행동: 고개 끄덕임\\n=== 끝 ==="; true`); await click("[data-v3vparse]"); };
  const lk = await ev(`makeVoice({ kind: "exam", sid: curStory().id, ch: 2 })`); ok(lk.practice === "잠긴 장", "잠긴 시험이 따로 연습 표시 없음");
  await imp(lk, "BR-ZZZZ9"); await waitFor(`document.querySelector("[data-v3vscore]")`, 3000, "미리 보기");
  ok(await ev(`document.querySelector("[data-v3vscore]").disabled`), "번호 다른 결산을 받으려 함"); await ev(`voiceScore("${lk.id}"); true`); ok(!(await ev(`VOICES["${lk.id}"].pend`)), "번호 다른 결산을 채점에 보냄");
  await click("[data-v3vcancel]"); await imp(lk); await waitFor(`document.querySelector("[data-v3vscore]") && !document.querySelector("[data-v3vscore]").disabled`, 3000, "미리 보기");
  await click("[data-v3vscore]"); await waitFor(`(VOICES["${lk.id}"].imports || []).length === 1`, 8000, "채점");
  ok(await ev(`curStory().chapters[1].status === "lock" && curStory().chapters[0].status === "open"`), "잠긴 장이 열리거나 끝남");
  ok((await ev(`VOICES["${lk.id}"].imports[0].practice`)) === "잠긴 장", "따로 연습 기록 아님");
  await ev(`startChapter(curStory(), 1, "b"); true`); await waitFor(`Object.values(PLAYS)[0] && Object.values(PLAYS)[0].state === "turn"`, 8000, "1장");
  await answer("1장 웹 말"); await waitFor(`Object.values(PLAYS)[0].state === "scored"`, 8000, "채점"); await click("[data-v3next]");
  await waitFor(`curStory().chapters[0].status === "done"`, 8000, "1장 끝");
  const before = await ev(`JSON.stringify(seasonAreas(curStory()))`);
  const v1 = await ev(`makeVoice({ kind: "chapter", sid: curStory().id, ch: 1 })`); ok(v1.practice === "이미 끝낸 장", "끝낸 장 음성이 따로 연습 아님");
  await imp(v1); await waitFor(`document.querySelector("[data-v3vscore]")`, 3000, "미리 보기"); await click("[data-v3vscore]"); await waitFor(`(VOICES["${v1.id}"].imports || []).length === 1`, 8000, "채점");
  ok((await ev(`JSON.stringify(seasonAreas(curStory()))`)) === before, "웹 · 음성 점수가 이중으로 더해짐");
  ok(await ev(`curStory().chapters[0].via === "app"`), "먼저 끝낸 웹 결과가 바뀜");
  noErrors();
});

await test(28, "음성 맥락 — 내가 쓴 장면 · 대화는 고를 때만 · 미리 보고 고침 · 전화 · 메일 지움 · 새 탭 열림 판단", async () => {
  await fresh3({ hash: "#a/dir/w-cb" }); await waitFor(`document.querySelector("[data-v3mysc]")`, 8000, "직접 장면");
  const PH = ["010", "1234", "5678"].join("-"), EM = "a.b" + "@" + "ex.com";   /* 꾸민 번호 · 메일 — 공개 소스에 연락처 꼴을 그대로 두지 않는다 */
  await setVal("#v3-mysc-w-cb", "회사 회식 2차에서 옆자리, 연락처 " + PH + " " + EM); await click("[data-v3mysc]");
  await waitFor(`Object.values(PLAYS)[0] && Object.values(PLAYS)[0].state === "turn"`, 8000, "장면"); await answer("회식 얘기 내 말"); await waitFor(`Object.values(PLAYS)[0].state === "scored"`, 8000, "채점");
  await click('[data-v3sheet="voice"]'); await waitFor(`document.querySelector('[data-v3mkvoice="now"]')`, 3000, "시트"); await click('[data-v3mkvoice="now"]');
  await waitFor(`document.querySelector("[data-v3ctxuse]")`, 3000, "맥락 고르기");
  ok(await ev(`!document.querySelector("[data-v3ctxuse]").checked && !document.getElementById("v3-ctx")`), "장면 맥락이 기본으로 들어감");
  await click("[data-v3ctxuse]"); await waitFor(`document.getElementById("v3-ctx")`, 3000, "미리 보기");
  const pv = await ev(`document.getElementById("v3-ctx").value`);
  ok(pv.includes("회식") && pv.includes("나: 회식 얘기 내 말") && !pv.includes(PH) && !pv.includes(EM) && pv.includes("[전화 지움]"), "맥락 미리 보기 틀림: " + pv.slice(0, 200));
  await setVal("#v3-ctx", pv + "\n편집한 줄"); await click("[data-v3mkgo]"); await waitFor(`voiceList().length === 1`, 3000, "훈련문");
  const x = (await ev(`voiceList()`))[0]; ok(x.md.includes("편집한 줄") && x.md.includes("회식") && !x.md.includes(PH), "고친 맥락이 훈련문에 안 들어감");
  ok(!(await ev(`document.getElementById("v3sheet").textContent`)).includes("기록 원문을 넣지 않아요"), "옛 절대 보장 문구가 남음");
  const t1 = await ev(`(() => { const o = window.open; window.open = () => ({ opener: 1 }); voiceGo(VOICES["${x.id}"]); window.open = o; return true; })()`); await sleep(300);
  ok(!/안 열렸어요/.test(await toastText()), "열린 새 탭을 막혔다고 함");
  await ev(`(() => { const o = window.open; window.open = () => null; voiceGo(VOICES["${x.id}"]); window.open = o; return true; })()`); await sleep(300);
  ok(/안 열렸어요/.test(await toastText()), "막힌 새 탭 안내 없음");
  const y = await ev(`makeVoice(voiceTarget(route()))`); ok(!y.md.includes("회식"), "고르지 않았는데 장면이 들어감");
  noErrors();
});

const BOOKX = { units: [{ id: "u1", title: "단원", summary: "요약", review: "", chapters: [
  { id: "c1", title: "콜백 쓰는 법", drillIds: ["w-cb"], md: "### 이럴 때 써요\n둘이 웃은 뒤 몇 분 지나서\n\n### 원리 해설\n원리 문단\n\n### 상대가 한 말 → 내 말·행동 예시\n| 상대 | 좋은 예 |\n|---|---|\n| \"그 집\" | \"아까 그 집\" |\n\n### 왜 이렇게 하나\n이유\n\n### 반응별 다음 한마디\n| 반응 | 다음 |\n|---|---|\n| 웃음 | 한 번 더 |\n\n### 멈출 때와 수습\n> [!주의] 진지하면 멈춘다\n\n### 직접 연습\n1. 적는다\n\n### 확인 문제\n**문제 1** 언제?\n> [!정답] 웃은 뒤\n> 비밀 해설\n\n### 용어\n| 용어 | 뜻 |\n|---|---|\n\n### 근거\n- 출처" },
  { id: "c2", title: "시선", drillIds: ["w-ey"], md: "### 원리 해설\n원리\n\n### 좋은 예 · 아쉬운 예\n✓ 끝까지\n\n### 바로 따라 하기\n1. 거울\n\n### 확인 문제\n> [!정답] 숨김 답" }] }] };
await test(29, "교과서 실제 모양(### 소제목) — 쓰는 법 절만 · 정답 안 샘 · 시트 · 코칭 · 학습 노트", async () => {
  await fresh3({ seed: { "br.data/book": BOOKX }, hash: "#a/dir/w-cb" }); await waitFor(`BOOK && units().length && document.querySelector("[data-v3scene]")`, 8000, "교과서");
  const h1 = await ev(`howOf("w-cb")[0].secs.map(s => s.h)`), h2 = await ev(`howOf("w-ey")[0].secs.map(s => s.h)`);
  ok(JSON.stringify(h1) === JSON.stringify(["이럴 때 써요", "상대가 한 말 → 내 말·행동 예시", "반응별 다음 한마디", "멈출 때와 수습", "직접 연습"]), "쓰는 법 절이 틀림: " + h1.join(","));
  ok(JSON.stringify(h2) === JSON.stringify(["좋은 예 · 아쉬운 예", "바로 따라 하기"]), "24장 모양 절이 틀림: " + h2.join(","));
  const tx = await ev(`howText("w-cb", 2000) + howText("w-ey", 2000)`); ok(!/정답|비밀 해설|숨김 답|원리 문단/.test(tx) && /반응별/.test(tx) && /아까 그 집/.test(tx), "프롬프트용 쓰는 법 틀림: " + tx.slice(0, 160));
  await click("[data-v3scene]"); await waitFor(`Object.values(PLAYS)[0] && Object.values(PLAYS)[0].state === "turn"`, 8000, "장면");
  ok((await reqs(`/장면 열기/`)).slice(-1)[0].includes("반응별 다음 한마디"), "코칭 프롬프트에 쓰는 법이 없음");
  await click('[data-v3how="w-cb"]'); await waitFor(`/이럴 때 써요/.test(document.getElementById("v3sheet").textContent)`, 3000, "시트");
  const sh = await ev(`document.getElementById("v3sheet").textContent`); ok(!/원리 문단|비밀 해설|정답 보기|문제 1/.test(sh), "시트에 원리 · 확인 문제 · 정답이 나옴");
  ok(await ev(`howSecs(chapOf("c1").c.md).length === 5`), "학습 노트 흐름 절 수");
  await click("[data-v3close]"); await ev(`location.hash = "#a/book/u1"; true`); await waitFor(`document.querySelector(".bk-ans")`, 3000, "교과서");
  ok(await ev(`[...document.querySelectorAll(".bk-ans")].every(d => !d.open)`), "정답이 펼쳐져 있음");
  noErrors();
});

await test(30, "주간 추천 근거 — 음성 점수 · 2판 연습 · 상황극 · 몸짓도 · 유머는 행동(기술)별 · 스탠드업 묶음 없음", async () => {
  const vx = { id: "vx1", code: "BR-TEST1", title: "유머 · 콜백", kind: "drill", area: "a1", focus: ["w-cb"], createdAt: iso(-3600000), status: "scored",
    rubric: [{ k: "r1", label: "앞 대화 다시 꺼냄 — 둘이 웃은 것", wid: "w-cb", area: "a1" }], imports: [{ at: iso(-3000000), turns: [{ n: 1, them: "응", themAct: "", me: "아까 그 얘기 기억나요?", act: "", help: "" }], sc: { items: [{ k: "r1", pts: 1, ev: "아까 그 얘기" }], total: 1, max: 2, next: "음성 다음 걸음" } }] };   /* 근거 있는 저장 점수(근거 없는 점수는 읽을 때도 관찰 불가 — 42) */
  await fresh3({ hash: "#a/real", seed: { "br.voice/vx1": vx, "br.sim/sm1": { id: "sm1", state: "done", title: "2판 장면", startedAt: iso(-90000000), review: { change: "2판 바꿀 것", next: "2판 다음" } },
    "br.body/bd1": { id: "bd1", drill: "bd-t1", area: "시선", marks: ["끝까지 봤다"], next: "몸짓 다음", at: iso(-80000000) },
    "br.sess/ss1": sess("ss1", { fb: { change: "연습 바꿀 것" } }) } });
  await waitFor(`document.querySelector("[data-v3week]") && LIVE.week && LIVE.voice`, 8000, "실전 화면");
  ok(await ev(`(itemStats()["w-cb"] || {}).n === 1 && weakLabels(3).length === 1`), "음성 점수가 추천 근거에 안 들어감");
  await click("[data-v3week]"); await waitFor(`document.querySelector("[data-v3choose]")`, 8000, "제안");
  const q = (await reqs(`/주간 실전/`))[0];
  ok(/음성 훈련 .*1\/2/.test(q) && q.includes("음성 다음 걸음"), "음성 결산이 근거에 없음"); ok(q.includes("2판 상황극") && q.includes("2판 몸짓") && q.includes("연습 바꿀 것"), "2판 기록이 근거에 없음");
  ok(/스탠드업」 · 무대 · 공연 · 7일/.test(q) && !/ap-1:/.test(q), "유머 행동별 규칙 · 응용 제외가 없음");
  ok(/콜백/.test(await ev(`document.querySelector(".prop .pill").textContent`)), "제안이 행동(기술)으로 안 묶임");
  ok((await ev(`weekDoc().props[0].skill`)) === "w-cb", "응용 id 가 그 기술로 안 바뀜");
  noErrors();
});

/* ── 4판 — 장면 맥락 · 상황 라이브러리 · 학습 방법 · 채널 (꾸민 자료) ── */
const SIT4 = { items: [
  { id: "k-1", category: "카톡", title: "빵집 얘기 뒤 답장", skills: ["w-cb"], level: 1, context: "지난주 모임에서 만난 사이. 동욱이 동네 빵집 사진을 보냈다.", before: [{ who: "나", text: "여기 오늘 처음 가 봤어요" }, { who: "상대", text: "오 거기 줄 서는 데죠" }],
    opening: "거기 빵 맛있다던데", goal: "대화를 이어 가며 가볍게 제안", method: "상대 말 받기 → 내 경험 한 줄 → 가볍게 제안", good: "네 소금빵이 진짜 맛있었어요. 다음에 같이 가 볼래요?", bad: "ㅇㅇ", why: "받고 이어 주며 부담 없이 제안", next: "좋다고 하면 날짜, 애매하면 멈춤",
    criteria: ["상대 말 받기 — 빵 얘기를 이어 감", "가볍게 제안 — 부담 없는 한 줄"], sources: [{ t: "분석좌 · 시험 영상 01:02", url: "https://www.youtube.com/watch?v=x&t=62", note: "받고 잇기", kind: "영상" }] },
  { id: "p-1", category: "전화", title: "약속 시간 바꾸기 전화", skills: ["w-cb"], level: 2, context: "친구와 저녁 약속. 내가 늦게 됐다.", before: [], opening: "어 왜? 무슨 일 있어?", goal: "사정 말하고 새 시간 제안", criteria: ["새 시간 제안"], sources: [] },
  { id: "f-1", category: "대면 대화", title: "카페에서 눈 맞추기", skills: ["w-ey"], level: 3, context: "회사 동료와 카페.", before: [], opening: "그래서 저 이번에 옮기려고요", goal: "끝까지 보고 듣기", good: "그렇구나, 어디로요?", bad: "아 네", why: "관심", criteria: ["끝까지 봄"], sources: [{ t: "하랏 · 대화 영상", url: "https://www.youtube.com/watch?v=y", kind: "영상" }] }] };
const fresh4 = (o = {}) => fresh3(Object.assign({}, o, { seed: Object.assign({ "br.data/sit": SIT4 }, o.seed || {}) }));
const OLD = { id: "old1", kind: "drill", v: "a", area: "a1", focus: ["w-cb"], body: false, level: "learn", turnsMax: 3, rubric: [{ k: "r1", label: "앞 대화 다시 꺼냄 — 둘이 웃은 것", wid: "w-cb", area: "a1" }], state: "turn", startedAt: iso(-3600000),
  scene: { title: "농담 뒤에 찾아온 정적", place: "동네 카페 · 저녁 7시", situation: "상대가 회사를 옮길지 고민한다는 얘기를 꺼냈다. 내가 가벼운 농담을 했는데 말이 끊겼다.", partner: { name: "지안", about: "30대 초반 · 차분한 편" } },
  turns: [{ them: { who: "지안", say: "…네? 저 아직 못 정했는데요.", action: "눈썹을 살짝 모은다. 컵을 내려놓는다.", cues: [{ cue: "눈썹을 살짝 모은다", reads: ["불편"], hint: "인정" }] }, options: ["a", "b", "c"], bodyOpts: [], tries: [] }] };

await test(32, "예전 저장 장면 — 관계 · 무슨 일(고민 · 농담)이 A · B 첫 화면에 · 몸짓은 한 번만", async () => {
  await fresh3({ seed: { "br.play/old1": OLD }, hash: "#a/p/old1" });
  await waitFor(`document.querySelector(".ctx")`, 8000, "맥락 칸");
  const t = await ev(`document.querySelector(".ctx").textContent`);
  ok(/옮길지/.test(t) && /농담/.test(t) && /30대 초반/.test(t), "맥락이 안 보임: " + t.slice(0, 120));
  ok(await ev(`!document.querySelector(".scene .act")`), "단서가 있는데 행동 줄이 또 나옴(중복)");
  ok(/목표/.test(await ev(`document.querySelector(".ctx-goal").textContent`)), "목표 줄 없음");
  await ev(`location.hash = "#b/p/old1"; true`); await waitFor(`document.body.classList.contains("vb") && document.querySelector(".ctx")`, 4000, "B 맥락");
  ok(/옮길지/.test(await ev(`document.querySelector(".ctx").textContent`)), "B 에서 맥락 안 보임");
  noErrors();
});

await test(33, "이어지는 턴 — 앞 대화 · 지난 턴에 내가 고른 답이 보이고 전체 펼쳐보기", async () => {
  const tr = (say, extra) => Object.assign({ say, at: iso(), sc: { items: [{ k: "r1", pts: 1, why: "", ev: say }], headline: "", change: "" } }, extra || {});
  const P = Object.assign({}, OLD, { id: "t3", scene: Object.assign({}, OLD.scene, { before: [{ who: "상대", text: "앞말 하나" }, { who: "나", text: "앞말 둘" }] }),
    turns: [{ them: { say: "첫 턴 상대" }, tries: [tr("버린 시도"), tr("내가 고른 첫 답")], pick: 1 }, { them: { say: "둘째 턴 상대" }, tries: [tr("둘째 내 답")] }, { them: { say: "지금 상대 말" }, options: [], bodyOpts: [], tries: [] }] });
  await fresh3({ seed: { "br.play/t3": P }, hash: "#a/p/t3" }); await waitFor(`document.querySelector(".ctx-log")`, 8000, "앞 대화");
  const t = await ev(`document.querySelector(".ctx-log").textContent`);
  ok(t.includes("둘째 내 답") && t.includes("내가 한 답") && !t.includes("버린 시도"), "지난 턴 내 답이 안 보임: " + t.slice(0, 160));
  ok(await ev(`!!document.querySelector(".ctx-log details") && document.querySelector(".ctx-log details").textContent.includes("앞말 하나") && document.querySelector(".ctx-log details").textContent.includes("내가 고른 첫 답")`), "전체 펼쳐보기 없음");
  noErrors();
});

await test(34, "상황 라이브러리 — 분류 · 영역/난도/자료 거르기 · 찾기 · 개수 · 자료 없으면 기본 장면", async () => {
  await fresh3({ hash: "#a" }); await waitFor(`document.querySelector('.mode8 a[href^="#a/lib"]')`, 8000, "A 훈련 맨 위 능력별 · 상황별 전환");
  ok(await ev(`!document.querySelector(".libt") && document.querySelector('.mode8 a[aria-current]').getAttribute("href") === "#a"`), "A 첫 화면에 상황별 칸이 겹쳐 남음 · 능력별이 안 골라짐");
  await ev(`location.hash = "#a/lib"; true`); await waitFor(`document.querySelector(".sitc")`, 4000, "기본 장면 목록");
  ok((await ev(`document.querySelectorAll(".sitc").length`)) === 3 && /기본 장면/.test(await ev(`document.querySelector(".sitlist").textContent`)), "위키 장면으로 기본 목록이 안 생김");
  await fresh4({ hash: "#a/lib" }); await waitFor(`document.querySelectorAll(".sitc").length === 6`, 8000, "자료 3 + 기본 3");
  ok(await ev(`document.querySelector('#tabbar a.on').textContent.includes("훈련") && /상황별/.test(document.querySelector('.mode8 a[aria-current]').textContent)`), "상황별은 훈련 탭 안 · 전환에 상황별 표시");
  await ev(`location.hash = "#a/lib/" + encodeURIComponent("카톡"); true`); await waitFor(`document.querySelectorAll(".sitc").length === 1`, 4000, "카톡만");
  ok(/1개/.test(await ev(`document.querySelector(".sitlist").previousElementSibling.textContent`)), "개수 표시");
  await ev(`location.hash = "#a/lib"; true`); await waitFor(`document.querySelectorAll(".sitc").length === 6`, 4000, "전체");
  await click('[data-v4f="lv"][data-v4val="3"]'); await waitFor(`document.querySelectorAll(".sitc").length === 1`, 3000, "난도 3");
  await click('[data-v4f="lv"][data-v4val="3"]'); await click('[data-v4f="src"][data-v4val="분석좌"]'); await waitFor(`document.querySelectorAll(".sitc").length === 1 && /빵집/.test(document.querySelector(".sitc").textContent)`, 3000, "자료 분석좌");
  await click('[data-v4f="area"][data-v4val="a2"]'); await waitFor(`document.querySelectorAll(".sitc").length === 0 && document.querySelector("[data-v4reset]")`, 3000, "0개 + 풀기");
  await click("[data-v4reset]"); await waitFor(`document.querySelectorAll(".sitc").length === 6`, 3000, "풀림");
  await setVal("#v4-q", "약속"); await waitFor(`document.querySelectorAll(".sitc").length === 1`, 3000, "찾기");
  await ev(`location.hash = "#b/gym"; true`); await waitFor(`document.querySelector(".libt .lcat")`, 4000, "B 훈련장 상황별 칸");
  ok(await ev(`!!document.querySelector(".gcard")`), "B 기술별 영역이 사라짐");
  noErrors();
});

await test(35, "카톡 · 힌트 없이 직접 — 첫 말 · 상황 고정(맥 안 부름) · 말풍선 · 몸짓 없음 · 채점 요청에 상황 · 방법 · 자료 기준", async () => {
  await fresh4({ hash: "#a/sit/k-1" }); await waitFor(`document.querySelector('[data-v4mode="write"]')`, 8000, "상황 화면");
  const sv = await ev(`document.getElementById("view").textContent`);
  ok(sv.includes("거기 빵 맛있다던데") && sv.includes("오 거기 줄 서는 데죠") && sv.includes("분석좌 · 시험 영상 01:02"), "상황 화면에 맥락 · 출처 없음");
  ok(await ev(`!!document.querySelector('a[href*="t=62"]') && document.querySelector('a[href*="t=62"]').target === "_blank"`), "출처 시점 링크");
  await click('[data-v4go="k-1"][data-v4mode="write"]'); await waitFor(`Object.values(PLAYS)[0] && Object.values(PLAYS)[0].state === "turn"`, 8000, "바로 시작");
  ok(!(await reqs(`/장면 열기/`)).length, "첫 말이 있는데 맥을 불렀음");
  ok(await ev(`!!document.querySelector(".kakao") && document.querySelector(".kakao").textContent.includes("거기 빵 맛있다던데") && document.querySelector(".kakao").textContent.includes("여기 오늘 처음 가 봤어요")`), "카톡 말풍선");
  ok(await ev(`!document.getElementById("v3-body") && !document.querySelector("[data-v3opt]") && !document.querySelector("[data-v3how]") && !document.querySelector("[data-v3cues]")`), "카톡 · 힌트 없음인데 몸짓 · 고를 말 · 힌트가 보임");
  ok(/보낼 답/.test(await ev(`document.querySelector('label[for="v3-say"]').textContent`)), "보낼 답 칸");
  await answer("소금빵 맛있었어요 다음에 같이 가요");
  await waitFor(`Object.values(PLAYS)[0].state === "scored"`, 8000, "채점");
  const sq = (await reqs(`/행동 채점/`))[0];
  ok(sq.includes("카카오톡 대화다") && sq.includes("학습 방법: 힌트 없이 직접") && sq.includes("상대 말 받기 → 내 경험 한 줄") && sq.includes("상대 말 받기 — 빵 얘기를 이어 감") && sq.includes("여기 오늘 처음 가 봤어요") && sq.includes("카톡이라 없음"), "채점 요청에 상황 · 방법 · 기준 · 채널이 안 감");
  ok(await ev(`!!document.querySelector(".refbox") && !document.querySelector(".them-next")`), "해설 · 한 턴 표시");
  await click('[data-v4fin="end"]'); await waitFor(`Object.values(PLAYS)[0].state === "done"`, 4000, "끝");
  ok(!(await reqs(`/장면 결산/`)).length, "한 턴짜리인데 맥에 결산을 물음");
  await waitFor(`Object.keys(window.__fakeDocs()).some(k => k.startsWith("br.log/pl-"))`, 4000, "기록 한 줄: " + JSON.stringify(await ev(`Object.keys(window.__fakeDocs()).filter(k => /log|play/.test(k)).concat(Object.keys(JSON.parse(localStorage.getItem("br.queue") || "{}")))`)));
  await ev(`location.hash = "#a/sit/k-1"; true`); await waitFor(`/내 기록 1/.test(document.getElementById("view").textContent)`, 4000, "상황 기록");
  noErrors();
});

await test(36, "방법마다 다른 동작 — 비교·판단(맥 없음 · 해설) · 반복 세트 3회 · 전화 상황극(시각 단서 빼기 · 첫 말 고정) · 약한 것 복습", async () => {
  await fresh4({ hash: "#a/sit/f-1" }); await waitFor(`document.querySelector('[data-v4mode="judge"]')`, 8000, "상황");
  await click('[data-v4mode="judge"]'); await waitFor(`document.querySelector("[data-v4pick]")`, 4000, "두 답");
  ok((await ev(`document.querySelectorAll("[data-v4pick]").length`)) === 2, "두 답 아님");
  await ev(`[...document.querySelectorAll("[data-v4pick]")].find(b => b.dataset.v4pick === "아 네").click(); true`); await click("[data-v4judge]");
  await waitFor(`Object.values(PLAYS)[0].state === "done" && /다른 쪽이 더 맞아요/.test(document.getElementById("view").textContent)`, 4000, "판단 해설");
  ok(/관심/.test(await ev(`document.getElementById("view").textContent`)) && !(await ev(`window.__REQS.length`)), "해설 없음 또는 맥을 부름");
  await ev(`location.hash = "#a/sit/k-1"; true`); await waitFor(`document.querySelector('[data-v4go="k-1"][data-v4mode="rep"]')`, 4000, "k-1");
  await click('[data-v4go="k-1"][data-v4mode="rep"]'); await answer("반복 하나"); await waitFor(`Object.values(PLAYS).some(p => p.mode === "rep" && p.state === "scored")`, 8000, "반복 1 채점");
  ok(/다음 반복 2\/3/.test(await ev(`document.querySelector('[data-v4fin]').textContent`)), "다음 반복 단추");
  await click('[data-v4fin="next"]'); await waitFor(`Object.values(PLAYS).some(p => p.mode === "rep" && p.rep === 2 && p.state === "turn")`, 4000, "반복 2");
  await answer("반복 둘"); await waitFor(`Object.values(PLAYS).some(p => p.rep === 2 && p.state === "scored")`, 8000, "반복 2 채점");
  ok((await reqs(`/행동 채점/`)).slice(-1)[0].includes("앞 반복에서 받은 바꿀 것"), "반복 세트가 앞 피드백을 안 이어 감");
  const set = await ev(`[...new Set(Object.values(PLAYS).filter(p => p.mode === "rep").map(p => p.setId))].length`); ok(set === 1, "세트가 나뉨");
  ok(/반복 세트/.test(await ev(`document.getElementById("view").textContent`)), "세트 요약");
  await ev(`localStorage.setItem("__v3_", JSON.stringify({ scene: { title: "AI 제목", place: "곳", situation: "AI 상황", rel: "친구", before: [], goal: "g", partner: { name: "준호", about: "친구" } }, them: { say: "AI가 바꾼 첫 말", action: "웃으며 고개를 끄덕인다", cues: [{ cue: "팔짱", reads: ["a"], hint: "" }] }, options: ["가", "나", "다"], body: ["끄덕", "웃기", "a", "b"] })); true`);
  await ev(`location.hash = "#a/sit/p-1"; true`); await waitFor(`document.querySelector('[data-v4go="p-1"][data-v4mode="play"]')`, 4000, "전화");
  await click('[data-v4go="p-1"][data-v4mode="play"]'); await waitFor(`Object.values(PLAYS).some(p => p.sit === "p-1" && p.state === "turn")`, 8000, "전화 상황극");
  const op = (await reqs(`/장면 열기/`)).slice(-1)[0]; ok(op.includes("이대로(바꾸지 않는다): 「어 왜? 무슨 일 있어?」") && op.includes("전화 통화다") && op.includes("연속 상황극"), "첫 말 · 채널 · 방법이 안 감");
  const pp = await ev(`Object.values(PLAYS).find(p => p.sit === "p-1")`);
  ok(pp.turns[0].them.say === "어 왜? 무슨 일 있어?" && !pp.turns[0].them.cues.length && !pp.turns[0].them.action && !pp.turns[0].bodyOpts.length, "전화인데 시각 단서 · 몸짓이 남음 / 첫 말이 바뀜");
  ok(pp.scene.situation === "친구와 저녁 약속. 내가 늦게 됐다." && pp.scene.partner.name === "준호", "상황이 AI 글로 바뀜: " + JSON.stringify(pp.scene));
  ok(await ev(`!!document.querySelector("[data-v3opt]") && !document.getElementById("v3-body")`), "상황극엔 고를 말 · 전화라 몸짓 없음");
  await ev(`localStorage.removeItem("__v3_"); localStorage.setItem("__v3items", JSON.stringify([{ k: "r1", pts: 0, why: "", ev: "" }])); true`);
  ok(await ev(`weakSits().some(o => o.x.id === "f-1")`), "판단에서 틀린 상황이 복습에 없음");
  await ev(`location.hash = "#a/lib"; true`); await waitFor(`document.querySelector("[data-v4review]")`, 4000, "복습 칸");
  await click("[data-v4review]"); await waitFor(`Object.values(PLAYS).some(p => p.review && p.mode === "write" && p.state === "turn")`, 4000, "복습 시작");
  noErrors();
});

await test(37, "음성 — 상황 맥락이 기본으로 들어가고 카톡 규칙 · 첫 말", async () => {
  await fresh4({ hash: "#a/sit/k-1" }); await waitFor(`document.querySelector('[data-v3sheet="voice"]') && LIVE.voice`, 8000, "상황");
  await click('.modec[data-v3sheet="voice"]'); await waitFor(`document.querySelector('[data-v3mkvoice="now"]')`, 3000, "시트"); await click('[data-v3mkvoice="now"]');
  await waitFor(`document.getElementById("v3-ctx")`, 3000, "맥락 기본 체크");
  ok((await ev(`document.getElementById("v3-ctx").value`)).includes("거기 빵 맛있다던데"), "첫 말이 맥락에 없음");
  await click("[data-v3mkgo]"); await waitFor(`voiceList().length === 1`, 3000, "훈련문");
  const x = (await ev(`voiceList()`))[0]; ok(x.md.includes("카톡 대화처럼") && x.md.includes("여기 오늘 처음 가 봤어요") && x.rubric.some(r => /상대 말 받기/.test(r.label)), "훈련문에 카톡 규칙 · 앞 대화 · 상황 기준 없음");
  noErrors();
});

/* ── 4판 고침 (2026-12-14 Codex 실자료 검수) — 대면 몸짓 채점 · 카톡/전화 항목 · 빈 채점표 · 기본 장면 맥락 · 자료 필터 ── */
const SITB = { items: SIT4.items.concat([
  { id: "f-b", category: "대면 대화", title: "폰 보다가 좋은 소식", skills: ["w-ey", "w-cb"], level: 1, context: "카페에서 마주 앉음. 상대가 좋은 소식을 꺼냈다.", before: [{ who: "상대", text: "저 할 말 있어요" }], opening: "저 합격했어요!",
    goal: "몸을 돌리고 기쁨을 키우기", criteria: ["휴대폰을 내려놓고 몸을 돌림", "끝까지 듣고 축하를 말로 전함"], sources: [] },
  { id: "k-b", category: "카톡", title: "카톡으로 축하", skills: ["w-ey", "w-cb"], level: 1, context: "단톡방 밖 1:1 카톡.", before: [], opening: "저 합격했어요ㅎㅎ", criteria: ["눈을 맞추며 들음", "앞 대화를 다시 꺼냄"], sources: [] },
  { id: "p-v", category: "전화", title: "긴장한 첫 통화", skills: ["w-ey", "w-cb"], level: 2, context: "처음 하는 통화.", before: [], opening: "여보세요?", criteria: ["목소리 속도와 톤을 낮췄다", "표정이 말과 같이 움직임", "약속 시간을 제안함"], sources: [] }]) };
const fresh4b = (o = {}) => fresh3(Object.assign({}, o, { seed: Object.assign({ "br.data/sit": SITB }, o.seed || {}) }));
const setBody = v => setVal("#v3-body", v);

await test(38, "대면 몸짓 — 모든 상황에 채점표 · 직접 · 반복 · 연속에서 행동 칸 · 행동만 답 · 카톡/전화 항목 걸러 냄 · 빈 채점표 0/0 아님", async () => {
  await fresh4b({ hash: "#a/sit/f-b" }); await waitFor(`document.querySelector('[data-v4go="f-b"][data-v4mode="write"]')`, 8000, "상황");
  const chk = await ev(`sitAll().map(x => { const c = chanOf(x.category), R = sitRubric(x, c); return { id: x.id, c, n: R.length, acts: R.map(r => r.act), body: sitArea(x) === bodyArea() }; })`);
  const bad = chk.filter(o => !o.n || (o.c === "chat" && o.acts.some(Boolean)) || (o.c === "phone" && o.acts.includes("body")) || (o.c === "face" && o.body && !o.acts.some(Boolean)));
  ok(!bad.length, "채점표가 비거나 채널과 안 맞는 상황: " + JSON.stringify(bad));
  const kb = await ev(`sitRubric(sitOf("k-b"), "chat").map(r => r.label)`), pv = await ev(`sitRubric(sitOf("p-v"), "phone")`);
  ok(!kb.some(l => /눈/.test(l)) && kb.includes("앞 대화를 다시 꺼냄"), "카톡 채점표에 몸짓이 남음: " + kb.join(","));
  ok(!pv.some(r => /표정/.test(r.label)) && pv.some(r => r.act === "voice" && /녹음이 없어/.test(r.na)), "전화 채점표 — 표정이 남거나 목소리 항목에 관찰 불가 조건이 없음: " + JSON.stringify(pv));
  /* 직접 — 행동 칸 · 말 없이 행동만 */
  await click('[data-v4go="f-b"][data-v4mode="write"]'); await waitFor(`document.getElementById("v3-body")`, 8000, "직접 쓰기 행동 칸");
  const p0 = await ev(`Object.values(PLAYS)[0]`); ok(p0.body && p0.rubric.some(r => r.act === "body"), "대면 몸짓 상황인데 행동 항목 · 몸짓 표시가 없음");
  ok(/채점해요/.test(await ev(`document.getElementById("v3-b").textContent`)) && !(await ev(`document.querySelector("[data-v3body]")`)), "행동 칸 표시(채점) · 직접에선 고를 행동 없음");
  await answer("축하해요"); await sleep(200); ok(/행동/.test(await toastText()) && (await ev(`Object.values(PLAYS)[0].state`)) === "turn", "행동 없이 보냄");
  await ev(`localStorage.setItem("__v3items", JSON.stringify([{ k: "r1", pts: 2, why: "", ev: "휴대폰을 내려놓고" }, { k: "r2", pts: 1, why: "", ev: "만든 말" }])); true`);
  await setVal("#v3-say", ""); await setBody("휴대폰을 내려놓고 몸을 상대 쪽으로 돌림"); await click("[data-v3submit]");
  await waitFor(`Object.values(PLAYS)[0].state === "scored"`, 8000, "행동만으로 채점");
  const q = (await reqs(`/행동 채점/`)).slice(-1)[0];
  ok(q.includes("동욱 행동(이번 턴): 휴대폰을 내려놓고") && q.includes("말 없이 행동만") && q.includes("대면 장면이다") && q.includes("휴대폰을 내려놓고 몸을 돌림"), "채점 요청에 행동 근거 · 규칙이 없음");
  const it = await ev(`Object.values(PLAYS)[0].turns[0].tries[0].sc.items`); ok(it[0].pts === 2 && it[1].pts === null, "행동 인용은 점수로 · 지어낸 말은 관찰 불가: " + JSON.stringify(it));
  await ev(`localStorage.removeItem("__v3items"); true`);
  /* 반복 · 연속에서도 행동 칸 */
  await ev(`location.hash = "#a/sit/f-b"; true`); await waitFor(`document.querySelector('[data-v4go="f-b"][data-v4mode="rep"]')`, 4000, "상황");
  await click('[data-v4go="f-b"][data-v4mode="rep"]'); await waitFor(`Object.values(PLAYS).some(p => p.mode === "rep") && document.getElementById("v3-body")`, 4000, "반복 행동 칸");
  await ev(`location.hash = "#a/sit/f-b"; true`); await waitFor(`document.querySelector('[data-v4go="f-b"][data-v4mode="play"]')`, 4000, "상황");
  await click('[data-v4go="f-b"][data-v4mode="play"]'); await waitFor(`Object.values(PLAYS).some(p => p.mode === "play" && p.state === "turn") && document.getElementById("v3-body") && document.querySelector("[data-v3body]")`, 8000, "연속 — 고를 행동 + 적는 칸");
  ok((await ev(`Object.values(PLAYS).find(p => p.mode === "play").body`)) === true, "연속 상황극에서 몸짓 표시 빠짐");
  /* 카톡 · 전화 화면 */
  await ev(`location.hash = "#a/sit/k-b"; true`); await waitFor(`document.querySelector('[data-v4go="k-b"][data-v4mode="write"]')`, 4000, "카톡");
  await click('[data-v4go="k-b"][data-v4mode="write"]'); await waitFor(`Object.values(PLAYS).some(p => p.sit === "k-b") && document.getElementById("v3-say")`, 4000, "카톡 시작");
  ok(await ev(`!document.getElementById("v3-body") && !Object.values(PLAYS).find(p => p.sit === "k-b").rubric.some(r => /눈/.test(r.label))`), "카톡에 몸짓 칸 · 항목");
  await ev(`location.hash = "#a/sit/p-v"; true`); await waitFor(`document.querySelector('[data-v4go="p-v"][data-v4mode="write"]')`, 4000, "전화");
  await click('[data-v4go="p-v"][data-v4mode="write"]'); await waitFor(`Object.values(PLAYS).some(p => p.sit === "p-v") && document.getElementById("v3-body")`, 4000, "전화 목소리 칸");
  ok(/목소리/.test(await ev(`document.querySelector('label[for="v3-body"]').textContent`)), "전화 칸이 목소리가 아님");
  await answer("네 안녕하세요 지금 통화 괜찮으세요"); await waitFor(`Object.values(PLAYS).find(p => p.sit === "p-v").state === "scored"`, 8000, "전화 채점");
  const pq = (await reqs(`/행동 채점/`)).slice(-1)[0];
  ok(pq.includes("목소리 · 쉼(스스로 적음): 적지 않음") && pq.includes("녹음이 없으니") && !/표정이 말과/.test(pq), "전화 채점 요청 — 목소리 관찰 불가 · 표정 항목");
  /* 예전 저장분 — 빈 채점표(아직 안 한 것)는 지금 기준으로 · 이미 채점된 빈 채점표는 0/0 이 아니라 「기준 없었음」 */
  const OLDB = { id: "ob1", kind: "drill", v: "a", area: "a2", focus: ["w-ey"], body: false, level: "check", turnsMax: 1, rubric: [], state: "turn", startedAt: iso(-60000), sit: "f-b", mode: "write", chan: "face",
    scene: { title: "폰 보다가 좋은 소식", place: "대면 대화", situation: "카페", before: [], opening: "저 합격했어요!", fixed: true, sit: true, partner: { name: "", about: "" } }, turns: [{ them: { who: "", say: "저 합격했어요!", action: "", cues: [] }, options: [], bodyOpts: [], tries: [] }] };
  const OLDD = Object.assign({}, OLDB, { id: "od1", state: "done", turns: [{ them: OLDB.turns[0].them, options: [], bodyOpts: [], tries: [{ say: "축하", at: iso(-50000), sc: { items: [], headline: "", change: "" } }], pick: 0 }] });
  await fresh4b({ seed: { "br.play/ob1": OLDB, "br.play/od1": OLDD }, hash: "#a/p/ob1" }); await waitFor(`document.getElementById("v3-body")`, 8000, "예전 장면 행동 칸");
  ok((await ev(`PLAYS.ob1.rubric.length`)) >= 2 && await ev(`PLAYS.ob1.body === true`), "빈 채점표가 안 채워짐");
  ok(!(await server_("br.play/ob1")).rubric.length, "열기만 했는데 서버 기록을 고침");
  await ev(`location.hash = "#a/p/od1"; true`); await waitFor(`document.querySelector(".ring")`, 4000, "끝난 예전 장면");
  const tx = await ev(`document.getElementById("view").textContent`); ok(/기준이 없었어요/.test(tx) && !/0\/0/.test(tx), "빈 채점표가 0/0 점수처럼 보임");
  noErrors();
});

await test(39, "기본 장면 맥락 — AI 가 채운 관계 · 무슨 일 · 앞 대화가 장면 · 채점 · 다음 턴 · 복기 · 음성에 남음 · 고정 자료는 그대로", async () => {
  await fresh3({ hash: "#a/lib" }); await waitFor(`sitOf("w~w-cb~0")`, 8000, "기본 장면");
  await ev(`localStorage.setItem("__v3_", JSON.stringify({ scene: { title: "AI 제목", place: "동네 카페 · 저녁", situation: "AI가 채운 상황 — 둘이 아까 메뉴로 웃었다", rel: "동호회 친구", before: [{ who: "상대", text: "AI 앞말 하나" }, { who: "나", text: "AI 앞말 내 말" }], goal: "g", partner: { name: "수아", about: "만든 인물" } }, them: { say: "AI 첫 말", action: "", cues: [] }, options: ["가", "나", "다"], body: ["끄덕", "웃기", "a", "b"] })); true`);
  await ev(`startSit("a", "w~w-cb~0", "play"); true`); await waitFor(`Object.values(PLAYS)[0] && Object.values(PLAYS)[0].state === "turn"`, 8000, "장면");
  await ev(`localStorage.removeItem("__v3_"); true`);
  const p = await ev(`Object.values(PLAYS)[0]`);
  ok(p.scene.situation.startsWith("AI가 채운 상황") && p.scene.ask === "고른 장면: 카페에서 아까 메뉴 얘기" && p.scene.before.length === 2 && p.scene.rel === "동호회 친구", "AI 맥락을 버림: " + JSON.stringify(p.scene));
  const c1 = await ev(`document.querySelector(".ctx").textContent`); ok(c1.includes("AI 앞말 하나") && c1.includes("동호회 친구") && c1.includes("AI가 채운 상황"), "맥락 칸에 AI 맥락이 없음: " + c1.slice(0, 160));
  await answer("아까 그 메뉴 얘기요"); await waitFor(`Object.values(PLAYS)[0].state === "scored"`, 8000, "채점");
  ok((await reqs(`/행동 채점/`)).slice(-1)[0].includes("AI 앞말 하나") && (await reqs(`/행동 채점/`)).slice(-1)[0].includes("AI가 채운 상황"), "채점 요청에 맥락 없음");
  await click('[data-v3next]'); await waitFor(`Object.values(PLAYS)[0].turns.length === 2 && document.querySelector(".ctx")`, 4000, "다음 턴");
  const c2 = await ev(`document.querySelector(".ctx").textContent`); ok(c2.includes("AI 앞말 하나") && c2.includes("아까 그 메뉴 얘기요"), "다음 턴에 앞 대화 · 내 답이 없음");
  const vc = await ev(`voiceCtx({ pid: Object.values(PLAYS)[0].id, kind: "drill" })`); ok(vc.includes("AI 앞말 하나") && vc.includes("AI가 채운 상황"), "음성 맥락에 없음");
  await answer("둘째 말"); await waitFor(`Object.values(PLAYS)[0].state === "scored"`, 8000, "2턴 채점"); await click('[data-v3next]');
  await waitFor(`Object.values(PLAYS)[0].turns.length === 3`, 4000, "3턴"); await answer("셋째 말"); await waitFor(`Object.values(PLAYS)[0].state === "scored"`, 8000, "3턴 채점");
  await click('[data-v3next]'); await waitFor(`Object.values(PLAYS)[0].state === "done"`, 8000, "결산");
  ok((await reqs(`/장면 결산/`)).slice(-1)[0].includes("AI 앞말 하나"), "결산 요청에 맥락 없음");
  ok(await ev(`[...document.querySelectorAll("#view details summary")].some(s => /장면 맥락/.test(s.textContent)) && document.getElementById("view").textContent.includes("AI 앞말 하나")`), "복기에 맥락 없음");
  /* 고정 자료 — 앞 대화 · 상황 · 첫 말은 AI 가 바꾸지 못함 */
  await fresh4({ hash: "#a/sit/k-1" }); await waitFor(`document.querySelector('[data-v4go="k-1"][data-v4mode="play"]')`, 8000, "상황");
  await ev(`localStorage.setItem("__v3_", JSON.stringify({ scene: { title: "x", place: "x", situation: "AI가 바꾼 상황", rel: "r", before: [{ who: "상대", text: "AI가 바꾼 앞말" }], goal: "g", partner: { name: "준", about: "a" } }, them: { say: "AI가 바꾼 첫 말", action: "", cues: [] }, options: ["가", "나", "다"], body: [] })); true`);
  await click('[data-v4go="k-1"][data-v4mode="play"]'); await waitFor(`Object.values(PLAYS)[0] && Object.values(PLAYS)[0].state === "turn"`, 8000, "고정 장면");
  await ev(`localStorage.removeItem("__v3_"); true`);
  const k = await ev(`Object.values(PLAYS)[0]`);
  ok(k.scene.situation.startsWith("지난주 모임") && k.scene.before[0].text === "여기 오늘 처음 가 봤어요" && k.turns[0].them.say === "거기 빵 맛있다던데" && !k.scene.ask, "고정 자료가 AI 글로 바뀜: " + JSON.stringify(k.scene).slice(0, 200));
  noErrors();
});

await test(40, "자료 필터 — 출처 전부(6곳 넘어도) · 이름 안 잘림 · 영상 채널(하랏 · 분석좌) 앞(거르기 칩) · 상황 출처는 연구 먼저 · 찾기(앞 대화 · 노트 · 기술) · 첫 화면 바로가기 · 해설에 시점 링크", async () => {
  const LONG = "가트맨 연구소 공식 블로그 아주 긴 출처 이름";
  const mk = (id, srcs, extra) => Object.assign({ id, category: "대면 대화", title: "상황 " + id, skills: ["w-cb"], level: 1, context: "맥락 " + id, before: [{ who: "상대", text: "앞말 " + id }], opening: "첫 말 " + id, criteria: ["앞 대화 다시 꺼냄"], good: "좋은 " + id, bad: "아쉬운 " + id, why: "이유", sources: srcs }, extra || {});
  const S = { items: [
    mk("s1", [{ t: "하랏 · 짝사랑 3단계 08:31", url: "https://youtu.be/abc?t=511", note: "노트고유어 대목", kind: "영상" }, { t: "연구자A·연구자B 2018 — 호감 격차", url: "https://doi.org/x", kind: "연구" }]),
    mk("s2", [{ t: "분석좌 · 드립 1초 12:21", url: "https://youtu.be/def?t=741", kind: "영상" }, { t: LONG + " · 글", url: "https://example.org/a", kind: "기관" }]),
    mk("s3", [{ t: "관계 위키 · 담백한 연락", path: "2_LLMWiki/wiki/관계/담백한 연락.md", kind: "위키" }, { t: "출처셋 · 하나", url: "https://example.org/3", kind: "강좌" }], { before: [{ who: "상대", text: "앞대화고유어 나와요" }] }),
    mk("s4", [{ t: "출처넷 · 둘", url: "https://example.org/4" }, { t: "출처다섯 · 셋", url: "https://example.org/5" }]),
    mk("s5", [{ t: "출처여섯 · 넷", url: "https://example.org/6" }, { t: "출처일곱 · 다섯", url: "https://example.org/7" }, { t: "출처여덟 · 여섯", url: "https://example.org/8" }])] };
  await fresh3({ seed: { "br.data/sit": S, "br.data/v3": Object.assign({}, V3, { sources: { vault: "테스트 볼트" } }) }, hash: "#b/gym" }); await waitFor(`document.querySelector("[data-v4srcgo]")`, 8000, "B 훈련장 영상 자료 바로가기");   /* 8판 — A 는 훈련 맨 위 「상황별」 안 영상 자료 줄로(첫 화면 바로가기 겹침 정리) */
  const tv = await ev(`[...document.querySelectorAll("[data-v4srcgo]")].map(b => b.dataset.v4srcgo)`); ok(tv.includes("하랏") && tv.includes("분석좌"), "B 훈련장에 하랏 · 분석좌 없음: " + tv);
  await ev(`location.hash = "#a"; true`); await waitFor(`document.querySelector('.mode8 a[href^="#a/lib"]')`, 4000, "A 훈련");
  await click('.mode8 a[href^="#a/lib"]'); await waitFor(`location.hash === "#a/lib" && document.querySelector('.srcrow [data-v4val="하랏"]')`, 4000, "상황별 영상 자료 줄");
  await click('.srcrow [data-v4val="하랏"]'); await waitFor(`location.hash === "#a/lib" && document.querySelectorAll(".sitc").length === 1`, 4000, "하랏으로 걸러진 목록");
  const row = await ev(`[...document.querySelectorAll(".srcrow [data-v4val]")].map(b => b.dataset.v4val)`); ok(row[0] && /하랏|분석좌/.test(row[0]) && row.includes("분석좌"), "목록 위 영상 자료 줄: " + row);
  const all = await ev(`[...document.querySelectorAll(".srcall [data-v4val]")].map(b => b.dataset.v4val)`);
  ok(all.length >= 11 && all.includes(LONG) && all.includes("연구 논문") && all.includes("관계 위키") && all.indexOf("하랏") < all.indexOf("관계 위키"), "전체 출처 필터 — 개수 · 긴 이름 · 순서: " + all.join("|"));
  await click('[data-v4f="src"][data-v4val="하랏"]'); await click(`[data-v4f="src"][data-v4val="${LONG}"]`); await waitFor(`document.querySelectorAll(".sitc").length === 1 && /s2/.test(document.querySelector(".sitc").textContent)`, 3000, "긴 이름 출처로 거르기");
  await click(`[data-v4f="src"][data-v4val="${LONG}"]`); await waitFor(`document.querySelectorAll(".sitc").length >= 5`, 3000, "풀림");
  for (const [w, id] of [["앞대화고유어", "s3"], ["노트고유어", "s1"], ["콜백", null]]) { await setVal("#v4-q", w); await sleep(500); const n = await ev(`[...document.querySelectorAll(".sitc")].map(a => a.textContent)`); ok(id ? n.length === 1 && n[0].includes(id) : n.length >= 5, `찾기 「${w}」: ${n.length}개`); }
  await setVal("#v4-q", ""); await sleep(450);
  await ev(`location.hash = "#a/sit/s3"; true`); await waitFor(`document.querySelector('[data-v4go="s3"]')`, 4000, "s3");
  ok(await ev(`[...document.querySelectorAll("#view a")].some(a => a.href.startsWith("obsidian://open") && decodeURIComponent(a.href).includes("관계/담백한 연락"))`), "관계 위키 path 링크가 안 열림");
  await ev(`location.hash = "#a/sit/s1"; true`); await waitFor(`document.querySelector('[data-v4go="s1"][data-v4mode="write"]')`, 4000, "s1");
  ok(await ev(`(() => { const a = [...document.querySelectorAll("#view a")].map(a => a.href), r = a.findIndex(h => h.includes("doi.org/x")), v = a.findIndex(h => h.includes("t=511")); return r >= 0 && v > r; })()`), "상황 출처 — 연구가 영상보다 앞(2026-12-25 전문가 근거 먼저 · 영상은 사례)");
  await click('[data-v4go="s1"][data-v4mode="write"]'); await answer("아까 그 얘기요"); await waitFor(`Object.values(PLAYS)[0].state === "scored"`, 8000, "채점");
  ok(await ev(`!!document.querySelector('.refbox a[href*="t=511"]')`), "해설에 시점 링크 없음");
  ok((await reqs(`/행동 채점/`)).slice(-1)[0].includes("노트고유어 대목"), "채점 요청에 자료 노트 없음");
  noErrors();
});

/* ── 근거 칸 분리 (2026-12-14 Codex 실자료 검수) — 말 항목은 내 말에서만 · 행동 · 목소리 항목은 내가 적은 칸에서만 · 표지 · 턴 이어 붙이기 막음 · 저장 기록도 같은 기준 ── */
const WE = (id, area, criteria, extra = {}) => Object.assign({ id, area, kind: "skill", dir: id, name: id + " 기술", one: id + " 한 줄", criteria, na: criteria.map(() => ""), scenes: [{ id: id + "-s", situ: id + " 장면" }], related: [] }, extra);
const V3E = { version: "v3e", areas: [{ id: "a1", name: "이성", icon: "heart" }, { id: "a2", name: "사회", icon: "eye" }, { id: "a3", name: "유머", icon: "laugh" }, { id: "a4", name: "몸짓", icon: "body", kind: "body" }],
  dirs: [{ id: "b-g", area: "a4", name: "시선", one: "", items: ["b-g"] }, { id: "r-n", area: "a1", name: "좋은 소식", one: "", items: ["r-n"] }],
  wiki: [WE("b-g", "a4", ["문장 끝 시선 — 문장 끝까지 시선을 유지", "편한 정도 알기 — 불편해지는 길이를 알아챔"]), WE("r-n", "a1", ["구체 질문 — 소식의 순간을 묻는 질문"]),
    WE("b-v", "a4", ["말끝 유지 — 끝 단어까지 들림"]), WE("s-t", "a2", ["차례 넘기기"]), WE("b-c", "a4", ["여러 해석 — 해석을 하나 이상"]), WE("s-e", "a2", ["마무리 말"]), WE("h-1", "a3", ["콜백"])],
  story: { id: "se", title: "근거 이야기", partner: { name: "지안", about: "만든 인물" }, cast: [], rules: [], chapters: [{ title: "1장", skills: ["r-n", "b-g"] }, { title: "시험", skills: ["r-n", "b-g"], exam: true }] },
  coach: { partner: [], scoring: ["행동만"], scene: [], plan: [], real: [] }, cues: [] };
const SITE = { items: [
  { id: "f-d", category: "데이트", title: "좋은 소식 듣기", skills: ["b-g", "r-n"], level: 1, context: "카페. 상대가 폰을 보다가 고개를 든다.", before: [], opening: "저 합격했어요!", goal: "몸을 돌리고 기쁨을 키우기",
    criteria: ["휴대폰을 내려놓고 몸을 돌림", "눈을 맞추며 표정이 따라감", "기쁨을 키우는 질문", "걱정으로 기쁨을 식히지 않음"], sources: [] },
  { id: "p-c", category: "전화", title: "첫 통화", skills: ["b-v", "s-t"], level: 2, context: "처음 하는 통화.", before: [], opening: "여보세요? 목소리로 들으니 새롭네요", goal: "평소 속도로",
    criteria: ["첫 문장을 평소 속도로", "말끝을 내림", "긴장을 상대에게 넘기는 말 없음", "상대 상황을 물어 넘김"], sources: [] },
  { id: "p-q", category: "전화", title: "피곤한 목소리", skills: ["b-c", "s-e"], level: 2, context: "늦은 저녁 통화.", before: [], opening: "아… 네 저예요", goal: "단서 알아채기",
    criteria: ["목소리 단서를 알아챔", "좋은 마무리 말"], sources: [] },
  { id: "f-m", category: "데이트", title: "걷다가 손", skills: ["b-g", "r-n"], level: 2, context: "산책.", before: [], opening: "오늘 좋았어요", goal: "묻고 하기",
    criteria: ["접촉 전에 먼저 물음", "내 기울기도 말해 같이 정함", "단서 하나로 호감을 단정하지 않음"], sources: [] },
  { id: "k-c", category: "카톡", title: "답 늦은 카톡", skills: ["b-c", "s-e"], level: 1, context: "카톡.", before: [], opening: "ㅎㅎ 네", goal: "단정 안 하기",
    criteria: ["단서 하나로 호감을 단정하지 않음", "눈을 맞추고 말한 뒤 마무리", "마무리 말"], sources: [] }] };
const freshE = (o = {}) => fresh(Object.assign({}, o, { seed: Object.assign({ "br.data/v3": V3E, "br.data/sit": SITE }, o.seed || {}), hash: o.hash || "#a/lib" }));
const score = (rub, say, body, items) => ev(`cleanItems(${JSON.stringify(items)}, ${rub}, trSegs({ say: ${JSON.stringify(say)}, body: ${JSON.stringify(body)} })).map(i => [i.pts, i.fix || "", i.why])`);
const SAYPH = "그러게요, 목소리로 들으니 반갑네요. 지금 통화하기 괜찮으세요?", BODYDT = "휴대폰을 내려놓고 상대 쪽으로 몸을 돌려 눈을 맞추며 활짝 웃었어요.";

await test(42, "근거 칸 분리(웹) — 채점표 항목 종류 · 재현(행동 글을 말 근거로 · 대사를 목소리 근거로) · 정상 · 무근거 · 0점 · 표지 · 상대 목소리 단서는 말로", async () => {
  await freshE(); await waitFor(`SITD && sitAll().length`, 8000, "자료");
  const acts = await ev(`Object.fromEntries(["f-d", "p-c", "p-q", "f-m", "k-c"].map(id => [id, sitRubric(sitOf(id)).map(r => r.label + "=" + (r.act || "말"))]))`);
  ok(acts["f-d"].join("|") === "휴대폰을 내려놓고 몸을 돌림=body|눈을 맞추며 표정이 따라감=body|기쁨을 키우는 질문=말|걱정으로 기쁨을 식히지 않음=말", "대면 좋은 소식 항목 종류: " + acts["f-d"]);
  ok(acts["p-c"].join("|") === "첫 문장을 평소 속도로=voice|말끝을 내림=voice|긴장을 상대에게 넘기는 말 없음=말|상대 상황을 물어 넘김=말", "전화 항목 종류: " + acts["p-c"]);
  ok(acts["p-q"][0] === "목소리 단서를 알아챔=any" && !(await ev(`rubVoice(sitRubric(sitOf("p-q")), "phone")`)), "상대 목소리 단서가 내 목소리 칸으로 감: " + acts["p-q"]);
  ok(acts["f-m"].join("|") === "접촉 전에 먼저 물음=any|내 기울기도 말해 같이 정함=말|단서 하나로 호감을 단정하지 않음=any", "말 · 몸 섞인 항목: " + acts["f-m"]);
  ok(acts["k-c"].every(x => !/=body|=voice/.test(x)) && !acts["k-c"].some(x => /눈을 맞추고/.test(x)), "카톡에 몸 항목: " + acts["k-c"]);
  const DT = `sitRubric(sitOf("f-d"))`, PH = `sitRubric(sitOf("p-c"))`, all = (ev, pts = 2) => ["r1", "r2", "r3", "r4"].map(k => ({ k, pts, why: "", ev }));
  /* 재현 1 — 말 없이 행동만 · 모든 항목에 행동 글 인용 → 행동 두 개만 */
  let r = await score(DT, "", BODYDT, all(BODYDT)); ok(r.map(x => x[0]).join() === "2,2,," && r[2][1] === "ev" && /내가 적은 행동/.test(r[2][2]), "행동 글이 말 항목 근거로 통과: " + JSON.stringify(r));
  /* 재현 2 — 전화 대사만 · 목소리 항목에 대사 인용 → 말 두 개만 */
  r = await score(PH, SAYPH, "", all("목소리로 들으니 반갑네요")); ok(r.map(x => x[0]).join() === ",,2,2" && /내 말/.test(r[0][2]), "대사가 목소리 근거로 통과: " + JSON.stringify(r));
  /* 정상 — 맞는 칸에서 인용하면 모두 */
  r = await score(PH, SAYPH, "평소 속도로 · 말끝을 내려서", [{ k: "r1", pts: 2, ev: "평소 속도로" }, { k: "r2", pts: 1, ev: "말끝을 내려서" }, { k: "r3", pts: 2, ev: "목소리로 들으니 반갑네요" }, { k: "r4", pts: 2, ev: "지금 통화하기 괜찮으세요" }]);
  ok(r.map(x => x[0]).join() === "2,1,2,2", "정상 근거가 빠짐: " + JSON.stringify(r));
  r = await score(DT, "와 진짜요? 붙었다는 거 봤을 때 어땠어요?", BODYDT, [{ k: "r1", pts: 2, ev: "휴대폰을 내려놓고" }, { k: "r2", pts: 2, ev: "눈을 맞추며 활짝 웃었어요" }, { k: "r3", pts: 2, ev: "봤을 때 어땠어요" }, { k: "r4", pts: 2, ev: "와 진짜요" }]);
  ok(r.map(x => x[0]).join() === "2,2,2,2", "대면 정상 근거가 빠짐: " + JSON.stringify(r));
  /* 무근거 · 0점 — 인용 없음 · 엉뚱한 칸이면 0점도 관찰 불가, 맞는 칸의 0점은 0점 */
  r = await score(DT, "근데 거기 연봉은 괜찮대요?", BODYDT, [{ k: "r1", pts: 0, ev: "" }, { k: "r2", pts: 0, ev: "연봉은 괜찮대요" }, { k: "r3", pts: 0, ev: "휴대폰을 내려놓고" }, { k: "r4", pts: 0, ev: "연봉은 괜찮대요" }]);
  ok(r.map(x => x[0]).join() === ",,,0" && /근거 인용이 없어/.test(r[0][2]), "0점 처리: " + JSON.stringify(r));
  /* 표지 — 「관찰 불가」 · 「없음」은 칸에 적혀 있어도 근거가 아님 */
  r = await score(PH, SAYPH, "관찰 불가", [{ k: "r1", pts: 1, ev: "관찰 불가" }, { k: "r2", pts: 0, ev: "없음" }, { k: "r3", pts: 2, ev: "관찰 불가 … 반갑네요" }, { k: "r4", pts: 2, ev: "괜찮으세요" }]);
  ok(r.map(x => x[0]).join() === ",,,2" && r[0][1] === "ev", "표지가 근거로 통과: " + JSON.stringify(r));
  /* 상대 목소리 단서 · 말 · 몸 섞인 항목은 한 칸에서면 통과, 두 칸에 걸치면 안 됨 */
  r = await score(`sitRubric(sitOf("p-q"))`, "목소리가 좀 피곤하게 들리는데, 오늘은 짧게 하고 내일 마저 얘기할까요?", "", [{ k: "r1", pts: 2, ev: "목소리가 좀 피곤하게 들리는데" }, { k: "r2", pts: 2, ev: "내일 마저 얘기할까요" }]);
  ok(r.slice(0, 2).map(x => x[0]).join() === "2,2", "상대 목소리 단서를 말로 알아챈 것이 빠짐: " + JSON.stringify(r));
  r = await score(`sitRubric(sitOf("f-m"))`, "손 잡아도 돼요?", "걸음을 늦추고 손을 내밀며", [{ k: "r1", pts: 2, ev: "손 잡아도 돼요" }, { k: "r2", pts: 2, ev: "걸음을 늦추고" }, { k: "r3", pts: 2, ev: "돼요걸음을" }]);
  ok(r.map(x => x[0]).join() === "2,,", "섞인 항목 · 두 칸 이어 붙이기: " + JSON.stringify(r));
  noErrors();
});

await test(43, "근거 칸 분리(화면) — 대면 행동만 · 전화 대사만에서 AI 가 엉뚱한 칸을 인용해도 4/4 · 항목에 까닭 · 채점 요청에 항목별 근거 칸 · 기록 · 상황 점수", async () => {
  await freshE({ hash: "#a/sit/f-d" }); await waitFor(`document.querySelector('[data-v4go="f-d"][data-v4mode="write"]')`, 8000, "상황");
  await ev(`localStorage.setItem("__v3items", ${JSON.stringify(JSON.stringify(["r1", "r2", "r3", "r4"].map(k => ({ k, pts: 2, why: "", ev: BODYDT }))))}); true`);
  await click('[data-v4go="f-d"][data-v4mode="write"]'); await waitFor(`document.getElementById("v3-body")`, 8000, "행동 칸");
  await setVal("#v3-say", ""); await setBody(BODYDT); await click("[data-v3submit]");
  await waitFor(`Object.values(PLAYS)[0].state === "scored"`, 8000, "채점");
  const p = await ev(`Object.values(PLAYS)[0]`), it = p.turns[0].tries[0].sc.items;
  ok(it.map(i => i.pts).join() === "2,2,," && it[2].fix === "ev", "저장된 채점에 말 항목 점수가 남음: " + JSON.stringify(it));
  ok((await ev(`(s => s.total + "/" + s.max)(playScore(Object.values(PLAYS)[0]))`)) === "4/4", "합계가 4/4 가 아님");
  const tx = await ev(`document.getElementById("view").textContent`); ok((await ev(`document.querySelector(".ring").getAttribute("aria-label")`)) === "4 / 4점", "화면 점수가 4/4 가 아님");
  ok(/내가 적은 행동에서 왔어요/.test(tx), "관찰 불가 까닭이 화면에 없음");
  const q = (await reqs(`/행동 채점/`)).slice(-1)[0];
  ok(q.includes("휴대폰을 내려놓고 몸을 돌림 [근거: 동욱이 적은 행동 · 목소리에서만]") && q.includes("기쁨을 키우는 질문 [근거: 동욱 말에서만]") && q.includes("[근거: …]에 적힌 칸에서만"), "채점 요청에 항목별 근거 칸이 없음");
  await click('[data-v4fin="end"]'); await waitFor(`Object.values(PLAYS)[0].state === "done"`, 4000, "끝");
  ok((await ev(`sitStats("f-d").pct`)) === 100, "상황 기록 %"); ok((await ev(`scoreEvents().filter(e => e.id === "${p.id}").length`)) === 2, "기록 · 추천 근거에 관찰 불가 항목이 섞임");
  /* 전화 대사만 */
  await ev(`localStorage.setItem("__v3items", ${JSON.stringify(JSON.stringify(["r1", "r2", "r3", "r4"].map(k => ({ k, pts: 2, why: "", ev: "목소리로 들으니 반갑네요" }))))}); location.hash = "#a/sit/p-c"; true`);
  await waitFor(`document.querySelector('[data-v4go="p-c"][data-v4mode="write"]')`, 4000, "전화 상황"); await click('[data-v4go="p-c"][data-v4mode="write"]');
  await waitFor(`Object.values(PLAYS).some(p => p.sit === "p-c") && document.getElementById("v3-body")`, 4000, "전화 목소리 칸");
  await setVal("#v3-say", SAYPH); await setBody(""); await click("[data-v3submit]");
  await waitFor(`Object.values(PLAYS).find(p => p.sit === "p-c").state === "scored"`, 8000, "전화 채점");
  const pc = await ev(`Object.values(PLAYS).find(p => p.sit === "p-c")`); ok(pc.turns[0].tries[0].sc.items.map(i => i.pts).join() === ",,2,2", "목소리 항목에 대사가 통과: " + JSON.stringify(pc.turns[0].tries[0].sc.items));
  ok((await ev(`(s => s.total + "/" + s.max)(playScore(PLAYS["${pc.id}"]))`)) === "4/4", "전화 합계");
  await ev(`localStorage.removeItem("__v3items"); true`); noErrors();
});

await test(44, "근거 칸 분리(음성) — 나 · 내 행동 따로 · 표지 무효 · 두 턴에 걸친 인용 막음 · 합계는 앱이", async () => {
  await freshE({ hash: "#a/sit/p-c" }); await waitFor(`SITD && LIVE.voice && sitOf("p-c")`, 8000, "자료");
  const x = await ev(`makeVoice({ kind: "drill", area: "a4", focus: ["b-v", "s-t"], sit: "p-c" })`);
  ok(x.rubric.map(r => r.act).join() === "voice,voice,,", "음성 채점표 항목 종류");
  const P = await ev(`parseVoice("=== 큰바위 결산 ${x.code} ===\\n턴 1\\n상대: 여보세요\\n나: 그러게요, 목소리로 들으니 반갑네요\\n내 행동: 관찰 불가.\\n턴 2\\n상대: 네\\n나: (없음)\\n내 행동: (없음)\\n턴 3\\n상대: 아 네\\n나: 지금 통화 괜찮으세요?\\n내 행동: 평소 속도로 천천히\\n=== 끝 ===")`);
  ok(P.turns[0].act === "" && P.turns[1].me === "" && P.turns[1].act === "" && P.turns[2].act === "평소 속도로 천천히", "표지만 있는 칸이 남음: " + JSON.stringify(P.turns));
  await ev(`localStorage.setItem("__v3items", ${JSON.stringify(JSON.stringify([{ k: "r1", pts: 2, ev: "목소리로 들으니 반갑네요" }, { k: "r2", pts: 2, ev: "평소 속도로" }, { k: "r3", pts: 2, ev: "반갑네요 지금 통화" }, { k: "r4", pts: 0, ev: "관찰 불가" }]))}); true`);
  await ev(`location.hash = "#a/voice/${x.id}"; VDRAFT["${x.id}"] = { turns: parseVoice("=== 큰바위 결산 ${x.code} ===\\n턴 1\\n상대: 여보세요\\n나: 그러게요, 목소리로 들으니 반갑네요\\n내 행동: 관찰 불가.\\n턴 2\\n상대: 아 네\\n나: 지금 통화 괜찮으세요?\\n내 행동: 평소 속도로 천천히\\n=== 끝 ===").turns, code: "${x.code}" }; true`);
  await ev(`render(); true`); await waitFor(`document.querySelector("[data-v3vscore]")`, 3000, "미리 보기"); await click("[data-v3vscore]");
  await waitFor(`(VOICES["${x.id}"].imports || []).length === 1`, 8000, "음성 채점");
  const im = await ev(`VOICES["${x.id}"].imports[0]`);
  ok(im.sc.items.map(i => i.pts).join() === ",2,," && im.sc.total === 2 && im.sc.max === 2, "음성 근거 분리: " + JSON.stringify(im.sc.items));
  ok(/내 말에서 왔어요/.test(im.sc.items[0].why) && /표지/.test(im.sc.items[3].why), "까닭");
  const vq = (await reqs(`/음성 결산 다시 채점/`)).slice(-1)[0]; ok(vq.includes("말끝을 내림 [근거: 동욱이 적은 행동 · 목소리에서만]") && vq.includes("「동욱 행동:」 줄"), "음성 채점 요청에 근거 칸 없음");
  await ev(`localStorage.removeItem("__v3items"); true`); noErrors();
});

await test(45, "저장된 점수도 같은 기준 — 예전 3판(act 없음) · 4판 · 음성 · 이야기 장 · 기록 화면 · 서버 글은 안 고침 · 맞는 근거는 그대로", async () => {
  const tr = (say, body, items) => ({ say, body, at: iso(-50000), sc: { items, headline: "h", change: "c" } });
  const OLD3 = { id: "o3", kind: "drill", v: "a", area: "a1", focus: ["r-n", "b-g"], body: true, level: "learn", turnsMax: 1, state: "done", startedAt: iso(-90000), doneAt: iso(-80000),
    rubric: [{ k: "r1", label: "구체 질문 — 소식의 순간을 묻는 질문", wid: "r-n", area: "a1" }, { k: "r2", label: "문장 끝 시선 — 문장 끝까지 시선을 유지", wid: "b-g", area: "a4" }, { k: "r3", label: "편한 정도 알기 — 불편해지는 길이를 알아챔", wid: "b-g", area: "a4" }],
    scene: { title: "예전 장면", place: "곳", situation: "상황", partner: { name: "지안", about: "" } }, sum: { total: 6, max: 6, first: 6, firstMax: 6, summary: "요약" },
    turns: [{ them: { say: "저 합격했어요", action: "", cues: [] }, options: [], bodyOpts: [], pick: 0, tries: [tr("와 그 순간 어땠어요?", "끝까지 눈을 보며 들었다", [{ k: "r1", pts: 2, ev: "끝까지 눈을 보며" }, { k: "r2", pts: 2, ev: "끝까지 눈을 보며 들었다" }, { k: "r3", pts: 2, ev: "어땠어요 끝까지 눈을" }])] }] };   /* r3 은 둘 중 한 칸 항목 — 두 칸에 걸친 인용은 안 됨 */
  const CH = { id: "c1", kind: "chapter", v: "b", area: "a1", focus: ["r-n"], story: "se", ch: 1, body: false, level: "learn", turnsMax: 1, state: "done", startedAt: iso(-70000),
    rubric: [{ k: "r1", label: "구체 질문 — 소식의 순간을 묻는 질문", wid: "r-n", area: "a1" }], scene: { title: "1장" }, sum: { total: 2, max: 2 },
    turns: [{ them: { say: "안녕", action: "", cues: [] }, options: [], bodyOpts: [], pick: 0, tries: [tr("", "고개를 끄덕이며 웃음", [{ k: "r1", pts: 2, ev: "고개를 끄덕이며" }])] }] };
  const ST = { id: "se", title: "근거 이야기", partner: { name: "지안", about: "" }, startedAt: iso(-100000), chapters: [{ n: 1, title: "1장", skills: ["r-n"], status: "done", pid: "c1", via: "app", total: 2, max: 2 }, { n: 2, title: "시험", skills: ["r-n"], exam: true, status: "open" }] };
  const VX = { id: "vo1", code: "BR-OLDV1", title: "음성", kind: "drill", area: "a4", focus: ["b-v"], createdAt: iso(-60000), status: "scored", sit: "p-c", chan: "phone",
    rubric: [{ k: "r1", label: "말끝을 내림", wid: "b-v", area: "a4", act: "voice" }, { k: "r2", label: "상대 상황을 물어 넘김", wid: "s-t", area: "a2", act: "" }],
    imports: [{ at: iso(-50000), turns: [{ n: 1, them: "여보세요", themAct: "", me: "말끝을 내렸어요 지금 괜찮으세요", act: "" }, { n: 2, them: "네", themAct: "", me: "다행이다", act: "천천히" }], sc: { items: [{ k: "r1", pts: 2, ev: "말끝을 내렸어요" }, { k: "r2", pts: 2, ev: "지금 괜찮으세요" }], total: 4, max: 4 } }] };
  await freshE({ seed: { "br.play/o3": OLD3, "br.play/c1": CH, "br.story/se": ST, "br.voice/vo1": VX }, hash: "#a/p/o3" }); await waitFor(`PLAYS.o3 && document.querySelector(".ring")`, 8000, "예전 장면");
  ok((await ev(`(s => [s.total, s.max, s.first, s.firstMax].join())(playScore(PLAYS.o3))`)) === "2,2,2,2", "예전 3판 — 행동 글을 말 근거로 · 두 칸에 걸친 인용이 셈에 남음");
  const tx = await ev(`document.getElementById("view").textContent`); ok(/관찰 불가/.test(tx) && (await ev(`document.querySelector(".ring").getAttribute("aria-label")`)) === "2 / 2점", "끝난 장면 화면이 저장된 6/6 을 보임");
  ok((await ev(`scoreEvents().filter(e => e.id === "o3").map(e => e.label).join("|")`)) === "문장 끝 시선 — 문장 끝까지 시선을 유지", "기록 · 추천 근거");
  ok((await ev(`(t => t.total + "/" + t.max)(chScore(STORIES.se.chapters[0]))`)) === "0/0", "이야기 장 점수가 저장된 2/2 그대로");
  ok((await ev(`seasonAreas(STORIES.se).a1.max`)) === 0, "시즌 종합에 근거 없는 장 점수");
  ok((await ev(`(s => s.total + "/" + s.max)(imScore(VOICES.vo1, VOICES.vo1.imports[0]))`)) === "2/2", "음성 저장분 — 말을 목소리 근거로 둔 것이 셈에 남음");
  await ev(`location.hash = "#a/voice/vo1"; true`); await waitFor(`document.querySelector(".items")`, 4000, "음성 화면"); ok(/내 말에서 왔어요/.test(await ev(`document.getElementById("view").textContent`)), "음성 화면 까닭");
  ok((await server_("br.play/o3")).turns[0].tries[0].sc.items[0].pts === 2 && (await server_("br.voice/vo1")).imports[0].sc.items[0].pts === 2 && (await server_("br.story/se")).chapters[0].total === 2, "열기만 했는데 서버 기록을 고침");
  noErrors();
});

if (process.env.BR_REAL_V3 && process.env.BR_REAL_SIT) await test(46, "실제 자료(로컬 · 공개 안 함) — v4-dt-02 · v4-ph-01 재현 · 모든 상황 항목 종류 · 실제 저장 채점(BR_REAL_PLAY)이 그대로", async () => {
  const RV = JSON.parse(readFileSync(process.env.BR_REAL_V3, "utf8")), RS = JSON.parse(readFileSync(process.env.BR_REAL_SIT, "utf8"));
  const RP = process.env.BR_REAL_PLAY ? JSON.parse(readFileSync(process.env.BR_REAL_PLAY, "utf8")) : [];
  await fresh(Object.assign({ seed: Object.assign({ "br.data/v3": RV, "br.data/sit": RS }, Object.fromEntries(RP.map(p => ["br.play/" + p.id, p]))), hash: "#a/lib" })); await waitFor(`V3D && SITD && sitOf("v4-dt-02")`, 8000, "실제 자료");
  const DT = `sitRubric(sitOf("v4-dt-02"))`, PH = `sitRubric(sitOf("v4-ph-01"))`, all = ev => ["r1", "r2", "r3", "r4"].map(k => ({ k, pts: 2, why: "", ev }));
  const kinds = await ev(`[${DT}, ${PH}, sitRubric(sitOf("v4-ph-02"))].map(R => R.map(r => r.act || "말").join(","))`); console.log("    항목 종류 dt-02 · ph-01 · ph-02:", kinds.join(" / "));
  ok(kinds[0] === "body,body,말,말" && kinds[1] === "voice,voice,말,말" && !kinds[2].includes("voice"), "실제 항목 종류: " + kinds);
  let r = await score(DT, "", BODYDT, all(BODYDT)); ok(r.map(x => x[0]).join() === "2,2,,", "v4-dt-02 재현: " + JSON.stringify(r));
  r = await score(PH, SAYPH, "", all("목소리로 들으니 반갑네요")); ok(r.map(x => x[0]).join() === ",,2,2", "v4-ph-01 재현: " + JSON.stringify(r));
  const sum = await ev(`(() => { const L = sitAll(), c = {}; L.forEach(x => sitRubric(x, chanOf(x.category)).forEach(r => { const k = chanOf(x.category) + ":" + (r.act || "말"); c[k] = (c[k] || 0) + 1; })); return c; })()`); console.log("    112개 채점표 항목(채널:종류):", JSON.stringify(sum));
  ok(!sum["chat:body"] && !sum["chat:voice"] && !sum["phone:body"], "채널에 안 맞는 항목");
  if (RP.length) { const k = await ev(`playList().map(p => p.turns.flatMap(tu => tu.tries.map(tr => [((tr.sc || {}).items || []).filter(i => i.pts != null).length, trItems(p, tr).filter(i => i && i.pts != null).length]))).flat()`);
    const before = k.reduce((n, x) => n + x[0], 0), after = k.reduce((n, x) => n + x[1], 0); console.log(`    실제 저장 채점 ${RP.length}개 장면 · 점수 항목 ${before} → 검사 뒤 ${after}`); ok(before === after, "실제 저장된 정상 점수가 빠짐"); }
  noErrors();
});

if (process.env.BR_REAL_V3 && process.env.BR_REAL_SIT) await test(41, "실제 자료(로컬 · 공개 안 함) — 모든 상황 · 기본 장면에 채널에 맞는 채점표 · 몸짓 대면엔 행동 항목 · 출처 전부 · 하랏 · 분석좌 앞", async () => {
  const RV = JSON.parse(readFileSync(process.env.BR_REAL_V3, "utf8")), RS = JSON.parse(readFileSync(process.env.BR_REAL_SIT, "utf8"));
  for (const withSit of [false, true]) {
    await fresh3({ seed: Object.assign({ "br.data/v3": RV }, withSit ? { "br.data/sit": RS } : {}), hash: "#a/lib" }); await waitFor(`V3D && V3D.areas.length && document.querySelector(".sitc")${withSit ? " && SITD" : ""}`, 8000, "실제 자료");
    const r = await ev(`(() => { const L = sitAll().map(x => { const c = chanOf(x.category), R = sitRubric(x, c); return { id: x.id, der: !!x.der, c, n: R.length, acts: R.map(r => r.act), labels: R.map(r => r.label), body: sitArea(x) === bodyArea() || (x.skills || []).some(k => (wikiOf(k) || {}).area === bodyArea()) }; });
      return { n: L.length, der: L.filter(o => o.der).length, empty: L.filter(o => !o.n).map(o => o.id), chatBad: L.filter(o => o.c === "chat" && o.acts.some(Boolean)).map(o => o.id), phoneBad: L.filter(o => o.c === "phone" && o.acts.includes("body")).map(o => o.id),
        faceBody: L.filter(o => o.c === "face" && o.body && !o.acts.some(Boolean)).map(o => o.id + ":" + o.labels.join("/")), phoneVoice: L.filter(o => o.c === "phone").map(o => o.id + ":" + o.acts.join(",")),
        groups: srcGroups().map(g => g.n), noSrc: sitAll().filter(x => !x.der).reduce((n, x) => n + (x.sources || []).filter(s => !s.url && !s.path).length, 0) }; })()`);
    console.log(`    실제(${withSit ? "자료" : "기본 장면만"}):`, JSON.stringify({ n: r.n, der: r.der, groups: r.groups.slice(0, 6), nGroups: r.groups.length, phone: r.phoneVoice, noSrc: r.noSrc }));
    ok(!r.empty.length, "채점표가 빈 상황: " + r.empty.join(",")); ok(!r.chatBad.length, "카톡에 몸짓 · 목소리 항목: " + r.chatBad.join(",")); ok(!r.phoneBad.length, "전화에 보이는 몸짓 항목: " + r.phoneBad.join(","));
    ok(!r.faceBody.length, "대면 몸짓 상황에 행동 항목 없음: " + r.faceBody.join(" | "));
    if (withSit) { ok(r.groups.indexOf("하랏") >= 0 && r.groups.indexOf("하랏") < 3 && r.groups.indexOf("분석좌") >= 0 && r.groups.indexOf("분석좌") < 3, "하랏 · 분석좌가 앞에 없음: " + r.groups.slice(0, 5)); ok(r.noSrc === 0, `링크 없는 출처 ${r.noSrc}개(관계 위키 path 동기화 전?)`); }
  }
  noErrors();
});

const BOOK33 = "tb-social-turn tb-social-ending tb-social-group tb-social-room tb-social-review tb-romance-open tb-romance-question tb-romance-empathy tb-romance-appreciate tb-romance-message tb-romance-offer tb-romance-pace tb-romance-standard tb-romance-repair tb-body-gaze tb-body-posture tb-body-face tb-body-distance tb-body-voice tb-body-cue tb-humor-material tb-humor-premise tb-humor-twist tb-humor-tag-callback tb-humor-exaggerate tb-humor-crowd tb-humor-delivery tb-humor-self tb-humor-story tb-humor-host tb-humor-recover tb-humor-purpose tb-humor-revise".split(" ");   /* 5판까지의 33장 — 6판은 더하기만 */
if (process.env.BR_REAL_V3 && process.env.BR_REAL_BOOK) await test(31, "실제 자료(로컬 · 공개 안 함) — 4영역 · 원래 33장 그대로 + 6판 장 · 모든 기술이 교과서에 · ID 동기화 · 중복 · 종합시험 채점표 · 쓰는 법 절 · 시험 잠금 · 결산 파서", async () => {
  const RV = JSON.parse(readFileSync(process.env.BR_REAL_V3, "utf8")), RB = JSON.parse(readFileSync(process.env.BR_REAL_BOOK, "utf8"));
  await fresh3({ seed: { "br.data/v3": RV, "br.data/book": RB }, hash: "#b" }); await waitFor(`V3D && V3D.areas.length && BOOK && LIVE.story`, 8000, "실제 자료");
  const r = await ev(`(() => { const W = wikis(), ids = W.map(w => w.id), dup = ids.filter((k, i) => ids.indexOf(k) !== i), bk = []; units().forEach(u => (u.chapters || []).forEach(c => bk.push(...(c.drillIds || []))));
    const s = startStory(), ex = s.chapters.find(c => c.exam), rub = examRubric(s, ex), vx = makeVoice({ kind: "exam", sid: s.id, ch: ex.n });
    const noHow = []; units().forEach(u => (u.chapters || []).forEach(c => { const H = howSecs(c.md); if (!H.length || H.some(h => /\\[!정답\\]/.test(h.md))) noHow.push(c.id); }));
    const P = parseVoice("=== 큰바위 결산 " + vx.code + " ===\\n턴 1\\n상대: 안녕\\n나: 첫 말\\n내 행동: 관찰 불가\\n점수: 9\\n턴 2\\n상대: 응\\n나: 둘째 말\\n=== 끝 ===");
    const cids = []; units().forEach(u => (u.chapters || []).forEach(c => cids.push(c.id)));
    return { areas: areas().length, units: units().length, chs: units().reduce((n, u) => n + u.chapters.length, 0), dup, cids, noBook: W.filter(w => w.kind === "skill" && !bk.includes(w.id)).map(w => w.id), miss: [...new Set(bk)].filter(k => !ids.includes(k)), bkIds: new Set(bk).size,
      dirs: (V3D.dirs || []).map(d => d.name).filter(n => /스탠드업|7일/.test(n)), rubA: rub.map(x => x.area), rubW: rub.map(x => x.wid), same: JSON.stringify(rub) === JSON.stringify(vx.rubric), lock: s.chapters.filter(c => c.status === "lock").length,
      exPrac: vx.practice, mdBad: /방법:|교과서 — 기술 쓰는 법|결산 때 쓸 기준/.test(vx.md), noHow, parse: P.turns && P.turns.length, parseAct: P.turns && P.turns[0].act, closed: P.closed }; })()`);
  console.log("    실제:", JSON.stringify(r));
  ok(r.areas === 4 && r.units === 4 && r.chs >= 33, "4영역 · 4단원 · 33장 이상 아님");
  ok(BOOK33.every(id => r.cids.includes(id)), "원래 33장이 빠짐: " + BOOK33.filter(id => !r.cids.includes(id)).join(","));
  ok(!r.noBook.length, "교과서에 없는 기술: " + r.noBook.join(",")); ok(!r.dup.length, "위키 ID 중복: " + r.dup.join(",")); ok(!r.miss.length, "교과서 ID 가 위키에 없음: " + r.miss.join(","));
  ok(!r.dirs.length, "스탠드업 · 7일 방향 메뉴가 있음"); ok(new Set(r.rubA).size === 4 && r.rubA.length === 4, "종합시험 4영역 하나씩 아님: " + r.rubA.join(","));
  ok(r.same, "웹 · 음성 시험 채점표 다름"); ok(r.exPrac === "잠긴 장" && r.lock >= 1, "잠긴 시험 음성이 따로 연습 아님"); ok(!r.mdBad, "음성 시험 훈련문에 방법 · 기준");
  ok(!r.noHow.length, "쓰는 법 절이 없거나 정답이 섞인 장: " + r.noHow.join(",")); ok(r.parse === 2 && r.parseAct === "" && r.closed, "결산 파서");
  noErrors();
});

/* ── 5판 — 원기획 · 2판 대조로 빠진 기술 되살림 (2026-12-14 — 이름 붙이기 등이 빠졌다는 정정) ──
   기준은 지금 자료가 아니라 원기획(GPT PRD §2 유머 기법 · 과제 · 대화 · 바디 · 이성)과 2판 33개(연습 19 · 상황극 8 · 몸짓 6)에서 적어 둔 목록.
   지금 목차끼리만 견주면 통째로 빠진 기술을 못 잡는다 — 그래서 목록을 여기 고정해 두고 자료가 모자라면 떨어진다. */
const T5 = ["이름 붙이기", "관점 전환", "과장", "반전", "비유", "의인화", "자기풍자", "콜백", "타이밍", "한 문장 변형", "즉흥"];
const O5 = ["칭찬", "화제 전환", "동의", "깊은 대화", "긴장", "시선", "자세", "표정", "거리", "목소리", "거절", "후속 질문", "공감"];
O5.push("제스처", "30초 일화");   /* 6판 — 5판에서 보류했던 둘을 필수로 옮김(2026-12-14 검수 「제스처 · 30초 일화를 필수 확인으로」) */
const DEFER5 = [];
const OLD5 = { practice: ["ns-l1", "ns-l2", "ns-l3", "ns-l4", "ns-c1", "ns-c2", "ns-c3", "fo-l1", "fo-l2", "fo-c1", "fo-c2", "in-l1", "in-l2", "in-c1", "in-c2", "rd-l1", "rd-l2", "rd-c1", "rd-c2"],
  sims: ["sim-first", "sim-humor", "sim-follow", "sim-kakao", "sim-walk", "sim-no", "sim-hurt", "sim-ask"], body: ["bd-eye", "bd-posture", "bd-face", "bd-distance", "bd-voice", "bd-calm"] };
const nq5 = t => String(t || "").toLowerCase().replace(/\s+/g, "").replace(/붙히|부치|붙치/g, "붙이");
function coverage5(v3, sit){
  const W = (v3.wiki || []).filter(w => w.kind !== "apply"), S = (sit && sit.items) || [], A = Object.fromEntries((v3.areas || []).map(a => [a.id, a.name])), D = (v3.dirs || []).map(d => d.id), miss = [], used = {};
  const find = (k, hum) => W.find(w => (!hum || /유머/.test(A[w.area] || "")) && [String(w.name || "").split(" — ")[0]].concat(w.aka || []).some(t => nq5(t).includes(nq5(k))));
  T5.map(k => [k, true]).concat(O5.map(k => [k, false])).forEach(([k, hum]) => {
    const w = find(k, hum); if (!w) { miss.push(k + ": 기술 없음"); return; }
    if (hum && used[w.id]) miss.push(`${k}: 「${used[w.id]}」와 같은 연습(${w.id}) — 이름만 다른 복사`); used[w.id] = k;
    if (!D.includes(w.id)) miss.push(k + ": 고를 수 있는 자리(방향) 없음");
    const L = S.filter(x => (x.skills || []).includes(w.id) && x.opening);
    if (!hum) { if (!L.length) miss.push(k + ": 연습 상황 없음"); return; }
    if (!(w.good || []).length) miss.push(k + ": 예시 없음");
    if (!L.some(x => x.stage !== "check" && x.stage !== "play")) miss.push(k + ": 따라 하기 · 직접 쓰기 상황 없음");
    if (!L.some(x => x.stage === "check" || !x.stage)) miss.push(k + ": 새 문제 없음");
    if (new Set(L.map(x => x.category)).size < 2) miss.push(k + ": 맥락(분류) 2가지 미만");
  });
  OLD5.practice.concat(OLD5.sims).forEach(id => { const x = S.find(y => y.id === id); if (!x) miss.push(id + ": 2판 연습 없음"); else if (!x.opening || !(x.skills || []).some(k => W.some(w => w.id === k))) miss.push(id + ": 첫 말 · 기술 없음"); });
  OLD5.body.forEach(id => { if (!W.some(w => (w.old || []).includes(id))) miss.push(id + ": 2판 몸짓 연결 없음");
    const x = S.find(y => y.id === id); if (!x) miss.push(id + ": 2판 몸짓 상황 없음"); else if (!x.opening || !x.context || !(x.skills || []).some(k => W.some(w => w.id === k))) miss.push(id + ": 2판 몸짓 첫 말 · 맥락 · 기술 없음"); });   /* 6판 — 몸짓도 실제로 여는 상황이어야 */
  return miss;
}
/* 꾸민 자료 — 기준 목록마다 기술 하나 · 상황 둘(배우기 · 새 문제) · 2판 33 */
function mk5(){
  const areas = [{ id: "ar-romance", name: "이성 소통" }, { id: "ar-social", name: "대화" }, { id: "ar-humor", name: "유머" }, { id: "ar-body", name: "바디랭귀지", icon: "body" }];
  const oa = ["ar-romance", "ar-social", "ar-romance", "ar-romance", "ar-body", "ar-body", "ar-body", "ar-body", "ar-body", "ar-body", "ar-romance", "ar-romance", "ar-social", "ar-body", "ar-social"];
  const wiki = T5.map((k, i) => W4("t" + i, "ar-humor", { name: k + " — 꾸민", good: ["예 — 이유"] })).concat(O5.map((k, i) => W4("o" + i, oa[i], { name: k + " — 꾸민", old: i === 5 ? OLD5.body : [] })));
  const items = []; wiki.forEach(w => { items.push({ id: w.id + "-l", category: "카톡", title: "t", skills: [w.id], level: 1, stage: "learn", context: "c", opening: "o" }, { id: w.id + "-c", category: "모임", title: "t", skills: [w.id], level: 2, stage: "check", context: "c", opening: "o" }); });
  OLD5.practice.concat(OLD5.sims).forEach(id => items.push({ id, category: "대면 대화", title: id, skills: ["t0"], level: 1, context: "c", opening: "o", legacy: "2판" }));
  OLD5.body.forEach(id => items.push({ id, category: "첫 만남", title: id, skills: ["o5"], level: 1, stage: "learn", context: "c", opening: "o", legacy: "2판 몸짓" }));
  return { v3: { areas, dirs: wiki.map(w => ({ id: w.id, area: w.area, name: w.name, items: [w.id] })), wiki }, sit: { items } };
}
await test(47, "기준 대조(지금 자료 아님) — 원기획 유머 11 · 다른 영역 15(제스처 · 30초 일화 포함) · 2판 33 이 기술 · 연습 · 새 문제로 있어야 · 하나라도 빠지거나 복사면 떨어짐", async () => {
  const G = mk5(); ok(!coverage5(G.v3, G.sit).length, "꾸민 자료가 기준을 못 맞춤: " + coverage5(G.v3, G.sit).join(" / "));
  const cut = (f) => { const g = JSON.parse(JSON.stringify(G)); f(g); return coverage5(g.v3, g.sit); };
  ok(cut(g => { g.v3.wiki = g.v3.wiki.filter(w => w.id !== "t4"); }).some(m => /^비유: 기술 없음/.test(m)), "비유가 통째로 빠져도 안 잡힘");
  ok(cut(g => { g.v3.wiki = g.v3.wiki.filter(w => w.id !== "t0"); }).some(m => /^이름 붙이기: 기술 없음/.test(m)), "이름 붙이기가 빠져도 안 잡힘");
  ok(cut(g => { g.v3.wiki.find(w => w.id === "t2").aka = ["반전"]; g.v3.wiki = g.v3.wiki.filter(w => w.id !== "t3"); }).some(m => /반전: .*같은 연습/.test(m)), "이름만 바꾼 복사가 안 잡힘");
  ok(cut(g => { g.sit.items = g.sit.items.filter(x => x.id !== "t7-c"); }).some(m => /^콜백: 새 문제 없음/.test(m)), "새 문제 없는 기술이 안 잡힘");
  ok(cut(g => { g.sit.items = g.sit.items.filter(x => x.id !== "ns-c3"); }).some(m => /^ns-c3/.test(m)), "2판 확인 문제가 빠져도 안 잡힘");
  ok(cut(g => { g.v3.wiki.forEach(w => { w.old = []; }); }).length === 6, "2판 몸짓 6 연결이 안 잡힘");
  ok(cut(g => { g.sit.items = g.sit.items.filter(x => x.id !== "bd-voice"); }).some(m => /^bd-voice: 2판 몸짓 상황 없음/.test(m)), "2판 몸짓 상황이 빠져도 안 잡힘");
  ok(cut(g => { g.v3.wiki = g.v3.wiki.filter(w => w.id !== "o13"); }).some(m => /^제스처: 기술 없음/.test(m)), "제스처가 빠져도 안 잡힘");
  ok(cut(g => { g.sit.items = g.sit.items.filter(x => !x.id.startsWith("o14-")); }).some(m => /^30초 일화: 연습 상황 없음/.test(m)), "30초 일화 연습이 빠져도 안 잡힘");
  ok(cut(g => { g.v3.dirs = g.v3.dirs.filter(d => d.id !== "t8"); }).some(m => /^타이밍: 고를 수 있는/.test(m)), "고를 자리 없는 기술이 안 잡힘");
  ok(OLD5.practice.length + OLD5.sims.length + OLD5.body.length === 33 && O5.length === 15 && !DEFER5.length, "기준 목록 개수");
});

const W5 = (id, area, x = {}) => W4(id, area, Object.assign({ name: id + " 기술 — 한 줄", good: [id + " 예시 말 — 예시 이유"], exSitu: [id + " 예시 장면"], principle: id + " 원리", scenes: [] }, x));
const V5 = { version: "v5t", areas: [{ id: "ar-humor", name: "유머" }, { id: "ar-body", name: "바디랭귀지", icon: "body" }, { id: "ar-romance", name: "이성 소통" }, { id: "ar-social", name: "대화" }],
  wiki: [W5("hm-rename", "ar-humor", { name: "이름 붙이기 — 역할을 바꿔 부르기", aka: ["새롭게 표현하기", "이름붙히기", "new-say"], fmt: "rename", use: ["가벼운 자리"], stop: ["상대가 지쳤을 때"], goal: "새 이름 한 단어", repeat: "매번 다른 새 이름", legacy: ["l1", "ns-l1"],
      badEx: [{ situ: "약한 장면", say: "약한 말", why: "깎아요" }], origin: "원자료 · 2판" }),
    W5("hm-variant", "ar-humor", { fmt: "variants" }), W5("hm-improv", "ar-humor", { fmt: "quick" }), W5("hm-timing", "ar-humor", { fmt: "timing" }),
    W5("bl-calm", "ar-body", { criteria: ["신호 알아챔 — 어깨 · 손 신호 하나를 적었다", "첫 마디 — 짧게 끝까지 말했다"], old: ["bd-calm"] }), W5("rm-x", "ar-romance"), W5("so-x", "ar-social")],
  coach: { partner: [], scoring: ["행동만"], scene: [], plan: [], real: [] }, cues: [] };
V5.dirs = V5.wiki.map(w => ({ id: w.id, area: w.area, name: w.name, one: "", items: [w.id] }));
const S5 = (id, cat, skills, stage, x = {}) => Object.assign({ id, category: cat, title: id + " 제목", skills, level: 1, stage, context: id + " 맥락", opening: id + " 첫 말", before: [], goal: "", criteria: [], sources: [] }, x);
const SIT5 = { items: [
  S5("r-l", "카톡", ["hm-rename"], "learn", { example: { situ: "예 장면", say: "커피가 촬영 소품", why: "역할 바꿈" }, hint: "원래 역할 → 지금 역할", method: "원리 글" }),
  S5("r-c1", "모임", ["hm-rename"], "check", { good: "좋은 새 이름", bad: "깎는 말", why: "해설 이유" }), S5("r-c2", "직장·일상", ["hm-rename"], "check", { good: "좋은 둘", bad: "나쁜 둘", why: "이유 둘" }),
  S5("ns-l1", "대면 대화", ["hm-rename"], "learn", { legacy: "2판 새롭게 표현하기 · 배우기 1", example: { situ: "도서관", say: "명상하시는구나", why: "새 이름" }, hint: "공부 대신 지금 하는 일" }),
  S5("v-1", "대면 대화", ["hm-variant"], "learn", { variants: ["과장", "반전", "비유"] }),
  S5("q-1", "카톡", ["hm-improv"], "check"), S5("q-2", "모임", ["hm-improv"], "check"), S5("q-3", "첫 만남", ["hm-improv"], "check"),
  S5("t-1", "카톡", ["hm-timing"], "learn"),
  S5("m-1", "대면 대화", ["hm-rename", "bl-calm"], "check"), S5("b-1", "첫 만남", ["bl-calm"], "learn") ] };
const fresh5 = (o = {}) => fresh(Object.assign({}, o, { seed: Object.assign({ "br.data/v3": V5, "br.data/sit": SIT5, "br.data/book": BOOK3 }, o.seed || {}) }));
const play5 = () => ev(`(() => { const L = Object.values(PLAYS).sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)) || 0); return L.map(p => ({ id: p.id, sit: p.sit, mode: p.mode, state: p.state, help: p.help || [], variant: p.variant || "", quick: !!p.quick, setId: p.setId, rep: p.rep, tries: (p.turns[0] || { tries: [] }).tries.length, took: ((p.turns[0] || { tries: [] }).tries.slice(-1)[0] || {}).took })); })()`);
const cur5 = () => ev(`(() => { const p = PLAYS[route().pid]; return p ? { id: p.id, sit: p.sit, mode: p.mode, state: p.state, help: p.help || [], variant: p.variant || "", quick: !!p.quick, setId: p.setId, rep: p.rep, body: p.body, acts: (p.rubric || []).map(r => actOf(r.label, wikiOf(r.wid))), tries: (p.turns[p.turns.length - 1] || { tries: [] }).tries.length, took: ((p.turns[0] || { tries: [] }).tries.slice(-1)[0] || {}).took } : null; })()`);

await test(48, "기술마다 연습 — 이름 붙이기: 배우기 카드 · 따라 하기(예시 · 힌트 = 도움 기록) → 채점 · 다시 → 새 문제 확인(힌트 · 예시 · 답 숨김) · 혼자/도움 따로 셈", async () => {
  await fresh5({ hash: "#a/dir/hm-rename" }); await waitFor(`document.querySelector('[data-v5m="learn"]')`, 8000, "기술 화면 연습 방법");
  const card = await ev(`document.querySelector(".techc").textContent`);
  ok(/쓸 때/.test(card) && /멈출 때/.test(card) && /✓/.test(card) && /✕/.test(card) && /왜 약한가/.test(card) && /새 이름 한 단어/.test(card) && /원자료/.test(card), "배우기 카드(원리 · 쓸 때 · 멈출 때 · 좋은/약한 예 · 목표 · 출처)");
  ok(await ev(`["learn","write","rep","check","play"].every(m => document.querySelector('[data-v5m="' + m + '"]')) && /먼저 직접|맞는 상황이 아직/.test(document.querySelector('[data-v4off]').dataset.v4off)`), "방법 버튼(비교는 두 답 있는 상황이 없어 잠김)");
  await click('[data-v5m="learn"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].state === "turn"`, 8000, "따라 하기 열림");
  let c = await cur5(); ok(c.mode === "learn" && ["r-l", "ns-l1"].includes(c.sit) && c.help.join() === "예시", "따라 하기 · 배우기 상황 · 도움(예시): " + JSON.stringify(c));
  ok(await ev(`!!document.querySelector(".learnbox") && !!document.querySelector("[data-v5hint]") && !document.querySelector(".opt")`), "예시 상자 · 힌트 단추 · 고를 말 없음");
  await click("[data-v5hint]"); await waitFor(`(PLAYS[route().pid].help || []).includes("힌트") && /힌트 —/.test(document.querySelector(".learnbox").textContent)`, 3000, "힌트 기록");
  await answer("오늘 이 의자는 빨래 건조대로 전직"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, "채점");
  let q = (await reqs(`/행동 채점/`)).slice(-1)[0];
  ok(/학습 방법: 예시 보고 따라 하기/.test(q) && /동욱이 본 예시/.test(q) && /동욱이 본 힌트/.test(q) && /이 기술 쓸 때: 가벼운 자리/.test(q) && /멈출 때/.test(q), "채점 요청에 방법 · 예시 · 힌트 · 쓸 때/멈출 때");
  ok(/도움 · 예시 · 힌트/.test(await ev(`document.querySelector(".scorebox").textContent`)), "채점 화면에 도움 표시");
  await click("[data-v3retry]"); await waitFor(`PLAYS[route().pid].state === "turn"`, 3000, "다시"); await answer("의자가 빨래 사장님으로 출근"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, "다시 채점");
  ok((await cur5()).tries === 2, "다시 시도가 남지 않음");
  const learnId = (await cur5()).id;
  await click('[data-v4fin="check"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].id !== ${JSON.stringify(learnId)} && PLAYS[route().pid].state === "turn"`, 8000, "새 문제");
  c = await cur5(); ok(c.mode === "check" && ["r-c1", "r-c2", "m-1"].includes(c.sit) && !c.help.length, "새 문제 · 확인 상황 · 도움 없음: " + JSON.stringify(c));
  ok(await ev(`!document.querySelector(".learnbox") && !document.querySelector("[data-v5hint]") && !document.querySelector(".opt") && /새 문제/.test(document.querySelector(".pmain").textContent)`), "새 문제엔 예시 · 힌트 · 고를 말 없음");
  const html = await ev(`document.querySelector(".pmain").innerHTML`); ok(!/좋은 새 이름|좋은 둘|해설 이유/.test(html), "채점 전에 답 · 해설이 보임");
  await setVal("#v3-body", "어깨 힘을 빼고 손을 내려놓음"); await answer("회의실이 메뉴판으로 전직"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, "새 문제 채점");
  q = (await reqs(`/행동 채점/`)).slice(-1)[0]; ok(/새 문제로 확인/.test(q) && !/동욱이 본 예시/.test(q) && !/동욱이 본 힌트/.test(q), "새 문제 채점 요청에 예시 · 힌트가 섞임");
  const ck = await cur5(); await click('[data-v4fin="end"]'); await waitFor(`PLAYS[${JSON.stringify(ck.id)}].state === "done"`, 4000, "끝");
  const st = await ev(`({ a: sitStats(PLAYS[${JSON.stringify(learnId)}].sit), b: sitStats(${JSON.stringify(ck.sit)}) })`);
  ok(st.a.aid != null && st.a.solo == null && st.b.solo != null && st.b.aid == null, "혼자 · 도움이 따로 안 셈: " + JSON.stringify(st));
  await ev(`location.hash = "#a/dir/hm-rename"; true`); await waitFor(`document.querySelector(".whead")`, 4000, "기술 화면");
  ok(/혼자 1번/.test(await ev(`document.querySelector(".whead").textContent`)) && /예시 · 힌트 본 것 1번/.test(await ev(`document.querySelector(".whead").textContent`)), "기술 화면 혼자/도움 셈");
  await ev(`location.hash = "#a/sit/r-c2"; true`); await waitFor(`document.querySelector('[data-v4mode="check"]')`, 4000, "새 문제 상황 화면");
  const sv = await ev(`document.querySelector(".pmain, .two").innerHTML`);
  if (ck.sit !== "r-c2") ok(!/좋은 둘|나쁜 둘/.test(sv) && /직접 풀고 채점받은 뒤/.test(sv) && await ev(`document.querySelector('[data-v4off][data-v4off*="먼저 직접"]') !== null`), "안 푼 새 문제 화면에 답이 보이거나 비교가 열림");
  noErrors();
});

await test(49, "기술마다 다른 반복 — 한 문장 변형(반복마다 기법) · 즉흥(반복마다 새 문제 · 시간은 채점 안 함) · 타이밍(언제 먼저) · 이름 붙이기 반복 규칙", async () => {
  await fresh5({ hash: "#a/dir/hm-variant" }); await waitFor(`document.querySelector('[data-v5m="rep"]')`, 8000, "변형");
  await click('[data-v5m="rep"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].state === "turn"`, 8000, "변형 1");
  let c = await cur5(); ok(c.variant === "과장" && c.rep === 1, "1회 기법: " + JSON.stringify(c)); ok(/이번 기법 · 과장/.test(await ev(`document.querySelector(".pmain").textContent`)), "화면에 이번 기법");
  await answer("지하철이 공기 빼고 사람만"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, "채점");
  ok(/이번 반복에 쓸 기법: 과장/.test((await reqs(`/행동 채점/`)).slice(-1)[0]), "채점 요청에 이번 기법");
  await click('[data-v4fin="next"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].rep === 2 && PLAYS[route().pid].state === "turn"`, 8000, "변형 2");
  c = await cur5(); ok(c.variant === "반전" && c.sit === "v-1", "2회 기법이 바뀌지 않음: " + JSON.stringify(c));
  await ev(`location.hash = "#a/dir/hm-improv"; true`); await waitFor(`document.querySelector('[data-v5m="quick"]')`, 4000, "즉흥 연속 버튼");
  await click('[data-v5m="quick"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].quick && PLAYS[route().pid].state === "turn"`, 8000, "즉흥 1");
  const q1 = await cur5(); await click("[data-v5timer]"); await waitFor(`document.querySelector("[data-elapsed]")`, 3000, "시간 재기");
  await answer("근육이 첫날부터 출석"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, "즉흥 채점");
  const qs = (await reqs(`/행동 채점/`)).slice(-1)[0]; ok(/빠르기는 채점하지 않는다/.test(qs) && !/took|초째/.test(qs), "즉흥 시간이 채점에 들어감");
  ok(typeof (await cur5()).took === "number" && /채점 안 함/.test(await ev(`document.querySelector(".scorebox").textContent`)), "잰 시간이 기록 · 표시 안 됨");
  await click('[data-v4fin="next"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].rep === 2 && PLAYS[route().pid].state === "turn"`, 8000, "즉흥 2");
  const q2 = await cur5(); ok(q2.quick && q2.sit !== q1.sit && q2.setId === q1.setId, "즉흥 다음 반복이 새 문제가 아님: " + q1.sit + " → " + q2.sit);
  await ev(`location.hash = "#a/dir/hm-timing"; true`); await waitFor(`document.querySelector('[data-v5m="write"]')`, 4000, "타이밍");
  await click('[data-v5m="write"]'); await waitFor(`document.querySelector('[data-v5when="말 끝나고"]')`, 8000, "언제 칩");
  await setVal("#v3-say", "끝까지 듣고 웃음 뒤 한 줄"); await click('[data-v5when="말 끝나고"]');
  ok(/^\(말 끝나고\) 끝까지/.test(await ev(`document.getElementById("v3-say").value`)), "언제가 답 앞에 안 붙음");
  await click('[data-v5when="안 함"]'); ok(/^\(안 함\) 끝까지/.test(await ev(`document.getElementById("v3-say").value`)), "언제 바꾸기");
  await click("[data-v3submit]"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, "타이밍 채점");
  ok(/때를 고르는 항목의 근거/.test((await reqs(`/행동 채점/`)).slice(-1)[0]), "타이밍 규칙이 채점 요청에 없음");
  await ev(`location.hash = "#a/dir/hm-rename"; true`); await waitFor(`document.querySelector('[data-v5m="rep"]')`, 4000, "이름 붙이기");
  await click('[data-v5m="rep"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].mode === "rep" && PLAYS[route().pid].state === "turn"`, 8000, "반복");
  ok(/매번 다른 새 이름/.test(await ev(`document.querySelector(".pmain").textContent`)), "반복 규칙이 화면에 없음");
  await setVal("#v3-body", "손을 테이블에 내려놓음"); await answer("새 이름 하나"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, "반복 채점");
  ok(/이 기술 반복 규칙: 매번 다른 새 이름/.test((await reqs(`/행동 채점/`)).slice(-1)[0]), "반복 규칙이 채점 요청에 없음");
  noErrors();
});

await test(50, "영역 거르기 — 상황에 붙은 기술 모두의 영역(중복 한 번) · 개수 · 색은 첫 기술 영역", async () => {
  await fresh5({ hash: "#a/lib" }); await waitFor(`document.querySelectorAll(".sitc").length === ${SIT5.items.length}`, 8000, "전체");
  const n = await ev(`(() => { const c = k => +((document.querySelector('[data-v4f="area"][data-v4val="' + k + '"] .num') || {}).textContent || -1); return { h: c("ar-humor"), b: c("ar-body"), all: c("") }; })()`);
  ok(n.h === 10 && n.b === 2 && n.all === SIT5.items.length, "영역 개수(유머 10 · 몸짓 2 — m-1 은 둘 다): " + JSON.stringify(n));
  await click('[data-v4f="area"][data-v4val="ar-body"]'); await waitFor(`document.querySelectorAll(".sitc").length === 2`, 3000, "몸짓 2");
  ok(await ev(`[...document.querySelectorAll(".sitc")].some(a => /m-1/.test(a.getAttribute("href")) && a.classList.contains(tone("ar-humor")))`), "섞인 상황이 몸짓에서 숨거나 색이 바뀜");
  ok(/한 번씩/.test(await ev(`document.querySelector(".sitlist").parentElement.textContent`)), "거르기 설명");
  noErrors();
});

await test(51, "찾기 — 찾는 말 · 띄어쓰기 · 오타(이름붙히기) · 2판 이름 · 2판 id · 위키도", async () => {
  await fresh5({ hash: "#a/lib" }); await waitFor(`document.querySelector("#v4-q")`, 8000, "찾기 칸");
  for (const k of ["이름붙히기", "이름 붙이기", "이름 붙히기", "새롭게표현", "NEW-SAY", "ns-l1"]) {
    await setVal("#v4-q", k); await waitFor(`document.querySelectorAll(".sitc").length > 0 && [...document.querySelectorAll(".sitc")].every(a => sitOf(decodeURIComponent(a.getAttribute("href").split("/sit/")[1])).skills.includes("hm-rename"))`, 3000, "찾기 " + k);
  }
  await setVal("#v4-q", "ns-l1"); await waitFor(`document.querySelectorAll(".sitc").length === 1`, 3000, "2판 id 하나");
  await ev(`location.hash = "#a/wiki"; true`); await waitFor(`document.getElementById("v3-wq")`, 4000, "위키");
  await setVal("#v3-wq", "이름붙히기"); await waitFor(`document.querySelectorAll(".wcard").length === 1 && /이름 붙이기/.test(document.querySelector(".wcard").textContent)`, 3000, "위키 오타 찾기");
  noErrors();
});

await test(52, "이어지기 — 2판 주소 · 기록 그대로 · 2판 화면에서 새 화면으로 · 첫 화면 · 영역 상의 · B 훈련장에 기술 이름(이름 붙이기 먼저)", async () => {
  const OLDP = { id: "op1", kind: "drill", v: "a", area: "ar-humor", focus: ["hm-rename"], body: false, level: "check", turnsMax: 1, story: "", ch: 0, scene: { title: "옛 장면", situation: "옛", fixed: true, sit: true }, rubric: [{ k: "r1", label: "hm-rename 기준 가", wid: "hm-rename", area: "ar-humor", na: "", act: "" }],
    turns: [{ them: { say: "옛 첫 말" }, options: [], tries: [{ say: "옛 답", at: iso(-9000), sc: { items: [{ k: "r1", pts: 2, why: "w", ev: "옛 답" }], headline: "h", change: "c" } }], pick: 0 }], state: "done", sit: "r-c1", mode: "write", chan: "face", startedAt: iso(-9000), doneAt: iso(-8000) };
  await fresh5({ seed: { "br.play/op1": OLDP }, hash: "#a/sit/ns-l1" }); await waitFor(`document.querySelector('[data-v4mode="learn"]')`, 8000, "2판 id 주소");
  ok(/2판 새롭게 표현하기/.test(await ev(`document.querySelector(".two").textContent`)), "2판 표시");
  ok(await ev(`document.querySelector('[data-v4mode="learn"]').closest(".stack").querySelector(".pickcard").dataset.v4mode === "learn"`), "배우기 상황인데 따라 하기가 먼저 아님");
  await ev(`location.hash = "#a/sit/r-c1"; true`); await waitFor(`/내 기록 1/.test(document.querySelector(".two").textContent)`, 4000, "옛 기록");
  ok(/혼자/.test(await ev(`document.querySelector(".two .list").textContent`)), "옛 기록 혼자 표시");
  await ev(`location.hash = "#practice/k1"; true`); await waitFor(`document.querySelector('a[href="#a/dir/hm-rename"]')`, 4000, "2판 기술 화면 → 새 화면");
  await ev(`location.hash = "#a"; true`); await waitFor(`document.querySelector(".tile")`, 4000, "A 첫 화면");
  ok(/이름 붙이기/.test(await ev(`document.querySelector(".tile").textContent`)), "첫 화면 유머 칸에 기술 이름");
  await ev(`location.hash = "#a/plan/ar-humor"; true`); await waitFor(`document.querySelector('[aria-label$="기술 바로 고르기"] a')`, 4000, "기술 바로 고르기");
  ok((await ev(`document.querySelector('[aria-label$="기술 바로 고르기"] a').getAttribute("href")`)) === "#a/dir/hm-rename", "기술 고르기 첫째가 이름 붙이기 아님");
  await ev(`location.hash = "#b/gym"; true`); await waitFor(`document.querySelector('.gcard a[href="#b/dir/hm-rename"]')`, 4000, "B 훈련장 이름 붙이기");
  noErrors();
});

await test(53, "근거 칸 지킴 — 5판 방법에도 카톡은 말 항목만 · 대면 몸짓(긴장)은 행동 칸 · 따라 하기도 같은 기준", async () => {
  await fresh5({ hash: "#a/sit/t-1" }); await waitFor(`document.querySelector('[data-v4mode="learn"]')`, 8000, "카톡 상황");
  await click('[data-v4mode="learn"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].state === "turn"`, 8000, "따라 하기");
  let c = await cur5(); ok(c.acts.every(a => !a) && !c.body && !(await ev(`!!document.getElementById("v3-body")`)), "카톡에 행동 항목 · 칸: " + JSON.stringify(c));
  await ev(`location.hash = "#a/sit/b-1"; true`); await waitFor(`document.querySelector('[data-v4mode="learn"]')`, 4000, "긴장 상황");
  await click('[data-v4mode="learn"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].sit === "b-1" && PLAYS[route().pid].state === "turn"`, 8000, "긴장 따라 하기");
  c = await cur5(); ok(c.body && c.acts.includes("body") && await ev(`!!document.getElementById("v3-body")`), "대면 긴장에 행동 칸 · 항목: " + JSON.stringify(c));
  noErrors();
});

if (process.env.BR_REAL_V3 && process.env.BR_REAL_SIT) await test(54, "실제 자료(로컬 · 공개 안 함) — 기준 대조 통과 · 이름 붙이기 화면 · 찾기(오타) · 기술마다 방법 · 2판 33 열림 · 영역 개수", async () => {
  const RV = JSON.parse(readFileSync(process.env.BR_REAL_V3, "utf8")), RS = JSON.parse(readFileSync(process.env.BR_REAL_SIT, "utf8"));
  const miss = coverage5(RV, RS); ok(!miss.length, "기준 대조 빠짐: " + miss.join(" / "));
  await fresh({ seed: { "br.data/v3": RV, "br.data/sit": RS }, hash: "#a/dir/hm-rename" }); await waitFor(`V3D && SITD && document.querySelector('[data-v5m="learn"]')`, 8000, "실제 이름 붙이기");
  /* 7판 화면 — 이름 붙이기 방향: 핵심 정보 → 상세 위키 → 관련 상황(바로 답하기) · 방법 고르기는 「다른 연습 방법」 안(열면 그대로 고를 수 있음) */
  const d7 = await ev(`(() => { const h = document.getElementById("view").innerHTML, m = document.querySelector('details[data-keep="dirm"]'); return { o: [h.indexOf('id="v7-prac"'), h.indexOf("techc"), h.indexOf("상세 위키"), h.indexOf("sits7")], m: !!(m && m.querySelector('[data-v5m="learn"]') && m.querySelector('[data-v5m="check"]')), n: document.querySelectorAll("details.sits7 .sitc").length }; })()`);
  ok(d7.o.every(i => i >= 0) && d7.o[0] < d7.o[1] && d7.o[1] < d7.o[2] && d7.o[2] < d7.o[3] && d7.m && d7.n > 0, "실제 이름 붙이기 7판 방향 화면: " + JSON.stringify(d7));
  const r = await ev(`(() => { const T = ${JSON.stringify(T5)}, out = {};
    T.forEach(k => { const L = sitAll().filter(x => sitHay(x).includes(nq(k))); out[k] = L.length; });
    const hum = areas().find(a => /유머/.test(a.name)).id, body = areas().find(a => /바디|몸짓/.test(a.name)).id;
    const H = wikis().filter(w => w.area === hum && w.kind === "skill");
    const modes = H.map(w => [w.id, ["learn", "write", "rep", "check"].filter(m => techPick(w.id, m)).length]).filter(x => x[1] < 4);
    const old = ${JSON.stringify(OLD5.practice.concat(OLD5.sims))}.filter(id => !sitOf(id) || !sitOf(id).opening);
    return { find: out, typo: sitAll().filter(x => sitHay(x).includes(nq("이름붙히기"))).length, hum: sitAll().filter(x => sitAreas(x).includes(hum)).length, humFirst: sitAll().filter(x => sitArea(x) === hum).length,
      body: sitAll().filter(x => !x.der && sitAreas(x).includes(body)).length, bodyFirst: sitAll().filter(x => !x.der && sitArea(x) === body).length, modes, old, dirFirst: dirsIn(hum)[0].id }; })()`);
  console.log("    실제:", JSON.stringify(r));
  ok(Object.values(r.find).every(n => n > 0), "찾기로 안 나오는 기술: " + JSON.stringify(r.find)); ok(r.typo > 0, "이름붙히기 오타 찾기");
  ok(r.hum > r.humFirst && r.body > r.bodyFirst, "여러 영역 상황이 다른 영역에서 숨음"); ok(!r.modes.length, "방법이 모자란 유머 기술: " + JSON.stringify(r.modes));
  ok(!r.old.length, "2판 연습이 안 열림: " + r.old.join(",")); ok(r.dirFirst === "hm-rename", "유머 첫 기술이 이름 붙이기 아님");
  noErrors();
});


/* ── 6판 — 고른 기술 유지 (2026-12-14 Codex 검수: #a/dir/bl-posture 따라 하기가 v4-fd-07 에서 단서 읽기로 바뀌고 자세 항목 0개) ──
   상황에 기술이 여럿이면 기술 화면에서 고른 기술이 상황 · 채점표 · 요청 · 반복 · 새 문제 · 다시 · 이어 하기 · 음성 · 기록 내내 첫째로 남아야 한다 */
const V6 = { version: "v6t", areas: [{ id: "ar-humor", name: "유머" }, { id: "ar-body", name: "바디랭귀지", kind: "body" }, { id: "ar-romance", name: "이성 소통" }, { id: "ar-social", name: "사회성" }], coach: V5.coach, cues: [],
  wiki: [W5("so-a", "ar-social", { name: "분위기 읽기 — 꾸민", criteria: ["질문 — 상대 말에 이어 물었다", "온도 — 진지하면 공감부터"], steps: ["온도 보기", "맞춰 받기"] }),
    W5("bl-p", "ar-body", { name: "자세 — 힘 빼고 상대 쪽으로", criteria: ["힘 빼기 — 어깨 힘을 알아채고 풀었다", "방향 — 몸을 상대 쪽으로 열었다"], steps: ["숨 내쉬기", "어깨 내리기", "상체를 상대 쪽으로"], goal: "어깨 힘 빼고 몸을 상대 쪽으로" }),
    W5("hm-r", "ar-humor", { name: "이름 붙이기 — 꾸민" })] };
V6.dirs = V6.wiki.map(w => ({ id: w.id, area: w.area, name: w.name, one: "", items: [w.id] }));
const SIT6 = { items: [
  S5("m1", "대면 대화", ["so-a", "bl-p"], undefined, { criteria: ["질문 — 상대 말에 이어 물었다"], good: "첫기술 좋은 답", bad: "첫기술 아쉬운 답", why: "첫기술 해설", goal: "첫기술 목표", example: { situ: "첫기술 예 장면", say: "첫기술 예시 말", why: "왜" }, hint: "첫기술 힌트", method: "첫기술 쓰는 법" }),
  S5("m2", "카톡", ["so-a", "bl-p"], undefined, { good: "g", bad: "b", why: "w" }),
  S5("p1", "대면 대화", ["bl-p"], "learn", { example: { situ: "자세 예 장면", say: "어깨를 내리고 앉으며 반가워요", why: "힘 빼기" }, hint: "숨 먼저" }),
  S5("p2", "첫 만남", ["bl-p"], "check", { good: "자세 좋은 답 둘", bad: "자세 아쉬운 답 둘", why: "자세 해설 둘" }),
  S5("p3", "모임", ["bl-p"], "check", { good: "자세 좋은 답 셋", bad: "b3", why: "w3" }),
  S5("h1", "카톡", ["hm-r"], "learn", { example: { situ: "e", say: "커피가 촬영 소품", why: "w" } }), S5("h2", "모임", ["hm-r"], "check") ] };
const fresh6 = (o = {}) => fresh(Object.assign({}, o, { seed: Object.assign({ "br.data/v3": V6, "br.data/sit": SIT6, "br.data/book": BOOK3 }, o.seed || {}) }));
const cur6 = () => ev(`(() => { const p = PLAYS[route().pid]; return p ? { id: p.id, sit: p.sit, mode: p.mode, state: p.state, focus: p.focus, wsel: p.wsel || "", rep: p.rep, setId: p.setId, goal: (p.scene || {}).goal, hint: p.hint || "", ex: (p.ex || {}).say || "", wids: (p.rubric || []).map(r => r.wid), labels: (p.rubric || []).map(r => r.label), of: (p.ref || {}).of || "", tries: (p.turns[p.turns.length - 1] || { tries: [] }).tries.length } : null; })()`);

await test(56, "고른 기술 유지 — 둘째 기술 상황에서도 목표 · 예시 · 채점표 · 요청 · 다시 · 반복 · 새 문제 · 이어 하기 · 음성 · 기록이 고른 기술 · 채점 불가 조합은 맞는 문제로 · 답 본 상황은 새 문제 아님 · 다 풀면 다시 풀기", async () => {
  await fresh6({ hash: "#a/dir/bl-p" }); await waitFor(`document.querySelector('[data-v5m="write"]')`, 8000, "자세 기술 화면");
  const pool = await ev(`techPool("bl-p").map(x => x.id)`); await ev(`location.hash = "#a/dir/bl-p"; true`);
  ok(pool.includes("m1") && !pool.includes("m2"), "카톡(몸짓 채점 불가)이 자세 문제에 들어가거나 대면 둘째 기술 상황이 빠짐: " + pool.join(","));
  ok(await ev(`[...document.querySelectorAll(".techc ~ details .sitc, details .sitc")].some(a => a.getAttribute("href") === "#a/sit/m1/bl-p")`), "기술 화면 상황 목록 링크에 고른 기술이 없음");
  /* 안 푼 4판 상황(단계 없음)은 답 · 예시를 숨긴다 */
  await ev(`location.hash = "#a/sit/m1"; true`); await waitFor(`document.querySelector('[data-v4mode="write"]')`, 4000, "m1");
  ok(!(await ev(`/첫기술 좋은 답|첫기술 예시 말/.test(document.querySelector(".two").innerHTML)`)), "안 푼 상황에 답 · 예시가 보임");
  /* 둘째 기술 상황 — 직접 쓰기 */
  await ev(`startSit("a", "m1", "write", { wid: "bl-p" }); true`); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].state === "turn"`, 8000, "m1 자세로");
  let c = await cur6();
  ok(c.focus[0] === "bl-p" && c.wsel === "bl-p" && c.wids.filter(k => k === "bl-p").length >= 2, "고른 기술이 첫째 · 채점표 둘 아님: " + JSON.stringify(c));
  ok(c.goal === "어깨 힘 빼고 몸을 상대 쪽으로" && c.of === "분위기 읽기", "목표가 고른 기술 아님 · 해설 기준 표시 없음: " + JSON.stringify(c));
  ok(await ev(`/어깨 힘 빼고/.test(document.querySelector(".ctx-goal").textContent) && !document.querySelector(".opt")`), "화면 목표");
  ok((await ev(`document.querySelector(".hd .back, header .back, #hd .back").getAttribute("href")`)) === "#a/dir/bl-p", "뒤로가 기술 화면 아님");
  await setVal("#v3-body", "숨을 내쉬며 어깨를 내리고 상체를 상대 쪽으로"); await answer("오늘 어땠어요?"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, "채점");
  let q = (await reqs(`/행동 채점/`)).slice(-1)[0];
  ok(/사용자가 고른 연습 기술: 자세 — 힘 빼고/.test(q) && /힘 빼기 — 어깨 힘을/.test(q) && /숨 내쉬기 → 어깨 내리기/.test(q) && !/첫기술 쓰는 법/.test(q), "채점 요청이 고른 기술 기준 아님");
  ok(/「분위기 읽기」 기준 예문/.test(await ev(`document.querySelector(".refbox") ? document.querySelector(".refbox").textContent : ""`)), "해설에 다른 기술 기준 표시 없음");
  await click("[data-v3retry]"); await waitFor(`PLAYS[route().pid].state === "turn"`, 3000, "다시"); c = await cur6(); ok(c.focus[0] === "bl-p" && c.wids.includes("bl-p"), "다시에서 기술 바뀜");
  /* 이어 하기 — 같은 방법을 다시 고르면 하던 장면으로(다른 기술로 시작한 건 따로) */
  const live = c.id; await ev(`location.hash = "#a/dir/bl-p"; true`); await waitFor(`document.querySelector('[data-v5m="write"]')`, 4000, "기술 화면");
  await ev(`startSit("a", "m1", "write", { wid: "bl-p" }); true`); await waitFor(`route().pid === ${JSON.stringify(live)}`, 4000, "이어 하기");
  await ev(`startSit("a", "m1", "write"); true`); await waitFor(`route().pid && route().pid !== ${JSON.stringify(live)}`, 4000, "첫 기술로는 새 장면");
  c = await cur6(); ok(c.focus[0] === "so-a" && !c.wsel && c.wids[0] === "so-a", "기본(고른 것 없음)은 첫 기술 그대로: " + JSON.stringify(c));
  /* 반복 세트 — 다음 반복도 고른 기술 */
  await ev(`startSit("a", "m1", "rep", { wid: "bl-p" }); true`); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].mode === "rep" && PLAYS[route().pid].wsel === "bl-p"`, 8000, "반복 1");
  await setVal("#v3-body", "어깨를 내림"); await answer("한 마디"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, "반복 채점");
  await click('[data-v4fin="next"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].rep === 2 && PLAYS[route().pid].state === "turn"`, 8000, "반복 2");
  c = await cur6(); ok(c.focus[0] === "bl-p" && c.wsel === "bl-p" && c.wids.includes("bl-p"), "반복 2에서 기술 바뀜: " + JSON.stringify(c));
  /* 따라 하기 → 새 문제 · 새 문제 → 다른 새 문제 · 다 풀면 다시 풀기 */
  await ev(`techStart("a", "bl-p", "learn"); true`); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].mode === "learn"`, 8000, "따라 하기");
  c = await cur6(); ok(c.sit === "p1" && c.focus[0] === "bl-p" && /어깨를 내리고/.test(c.ex), "따라 하기 상황 · 예시: " + JSON.stringify(c));
  await setVal("#v3-body", "어깨를 내림"); await answer("반가워요"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, "따라 하기 채점");
  await click('[data-v4fin="check"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].mode === "check" && PLAYS[route().pid].state === "turn"`, 8000, "새 문제");
  c = await cur6(); ok(["p2", "p3", "m1"].includes(c.sit) && c.sit !== "p1" && c.focus[0] === "bl-p" && c.wids.includes("bl-p"), "새 문제가 고른 기술 · 본 상황 아님: " + JSON.stringify(c));
  ok(!/자세 좋은 답|첫기술 좋은 답/.test(await ev(`document.querySelector(".pmain").innerHTML`)), "새 문제에 답이 보임");
  const solvedNow = [c.sit];
  await setVal("#v3-body", "몸을 돌림"); await answer("처음 뵙겠어요"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, "새 문제 채점");
  await click('[data-v4fin="check"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].mode === "check" && PLAYS[route().pid].state === "turn" && PLAYS[route().pid].sit !== ${JSON.stringify(c.sit)}`, 8000, "다른 새 문제");
  c = await cur6(); ok(c.focus[0] === "bl-p" && c.sit !== "p1", "다른 새 문제도 고른 기술: " + JSON.stringify(c)); solvedNow.push(c.sit);
  await setVal("#v3-body", "어깨 힘을 뺌"); await answer("네"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, "둘째 새 문제 채점");
  /* 음성 — 하던 장면에서 만든 훈련문은 같은 기술 채점표 */
  const vx = await ev(`(() => { const p = PLAYS[route().pid], x = makeVoice(voiceTarget(route())); return { same: JSON.stringify(x.rubric) === JSON.stringify(sitRubric(sitOf(p.sit), p.chan, "bl-p")), w: x.wsel, has: x.rubric.some(r => r.wid === "bl-p") }; })()`);
  ok(vx.same && vx.w === "bl-p" && vx.has, "음성 훈련문 채점표가 고른 기술 아님: " + JSON.stringify(vx));
  await click('[data-v4fin="end"]'); await waitFor(`PLAYS[route().pid].state === "done"`, 4000, "끝");
  /* 남은 새 문제 */
  const left = await ev(`freshN(wikiOf("bl-p"))`);
  await ev(`location.hash = "#a/dir/bl-p"; true`); await waitFor(`document.querySelector('[data-v5m="check"]')`, 4000, "기술 화면");
  const ck = await ev(`document.querySelector('[data-v5m="check"]').textContent`);
  ok(left === 0 ? /다시 풀기/.test(ck) : /안 푼 것/.test(ck), "새 문제 남은 수 표시: " + left + " / " + ck);
  ok(/이 기술 연습 [3-9]번/.test(await ev(`document.querySelector(".whead").textContent`)), "기술 기록이 고른 기술로 안 셈");
  /* 채점 불가 조합 → 맞는 문제로 */
  await ev(`startSit("a", "m2", "write", { wid: "bl-p" }); true`); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].state === "turn" && PLAYS[route().pid].sit !== "m2"`, 8000, "맞는 문제로");
  c = await cur6(); ok(c.focus[0] === "bl-p" && c.wids.includes("bl-p"), "채점 불가 조합이 맞는 문제로 안 감: " + JSON.stringify(c)); ok(/채점할 수 없어요/.test(await toastText()), "알림");
  /* 상황 화면 — 기술 고르기 · 그 기술 채점표 · 비교 잠금 · 고른 기술로 시작 */
  await ev(`location.hash = "#a/sit/m1/bl-p"; true`); await waitFor(`document.querySelector('[aria-label="이 상황에서 연습할 기술"]')`, 4000, "상황 화면 기술 고르기");
  const sv = await ev(`({ on: document.querySelector('[aria-label="이 상황에서 연습할 기술"] .on').textContent, aside: document.querySelector("aside").textContent, judge: (document.querySelector('[data-v4off*="첫 기술 기준"]') || {}).tagName || "", go: document.querySelector('[data-v4mode="write"]').dataset.v4w })`);
  ok(/자세/.test(sv.on) && /힘 빼기/.test(sv.aside) && sv.judge && sv.go === "bl-p", "상황 화면이 고른 기술 기준 아님: " + JSON.stringify(sv));
  await ev(`location.hash = "#a/sit/m1"; true`); await waitFor(`/첫기술 좋은 답/.test(document.querySelector(".two").innerHTML)`, 4000, "푼 뒤엔 해설 열림");
  await ev(`location.hash = "#a/sit/m2/bl-p"; true`); await waitFor(`/채점할 수 없어요/.test(document.querySelector(".two").textContent)`, 4000, "채점 불가 안내");
  ok(await ev(`!!document.querySelector('.two [data-v5t="bl-p"][data-v5m="write"]')`), "맞는 문제로 가는 단추 없음");
  noErrors();
});

if (process.env.BR_REAL_V3 && process.env.BR_REAL_SIT) await test(55, "실제 자료(로컬 · 공개 안 함) — 모든 기술 × 모든 방법 · 이어 가기에서 고른 기술 유지 · 모든 기술-상황 쌍 채점표 · 기술마다 배우기 · 새 문제 · 2판 33 주소 · 첫 말", async () => {
  const RV = JSON.parse(readFileSync(process.env.BR_REAL_V3, "utf8")), RS = JSON.parse(readFileSync(process.env.BR_REAL_SIT, "utf8"));
  await fresh({ seed: { "br.data/v3": RV, "br.data/sit": RS }, hash: "#a/dir/bl-posture" }); await waitFor(`V3D && SITD && document.querySelector('[data-v5m="learn"]')`, 8000, "실제 자세 기술 화면");
  /* 재현: 자세 → 예시 보고 따라 하기 (7판 — 「다른 연습 방법」을 열고 누른다, 사람이 가는 길 그대로) */
  await ev(`document.querySelector('details[data-keep="dirm"]').open = true; true`); await waitFor(`document.querySelector('details[data-keep="dirm"][open] [data-v5m="learn"]')`, 3000, "다른 연습 방법 열림");
  await click('[data-v5m="learn"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].state === "turn"`, 8000, "자세 따라 하기");
  let c = await cur6(); ok(c.focus[0] === "bl-posture" && c.wids.filter(k => k === "bl-posture").length >= 1, "자세 따라 하기가 다른 기술로: " + JSON.stringify(c));
  /* 모든 기술-상황 쌍 */
  const pr = await ev(`(() => { const out = { pairs: 0, other: 0, fit: 0, unfit: [], thin: [], leak: [] };
    sitAll().filter(x => !x.der && x.opening).forEach(x => (x.skills || []).filter(wikiOf).forEach(k => { out.pairs++; if (x.skills[0] !== k) out.other++;
      const R = sitRubric(x, chanOf(x.category), k), n = R.filter(r => r.wid === k).length;
      if (!n) { out.unfit.push(x.id + ">" + k); if (techPool(k).some(y => y.id === x.id)) out.leak.push(x.id + ">" + k); return; }
      out.fit++; const can = (wikiOf(k).criteria || []).filter(c => chanOk(chanOf(x.category), actOf(c, wikiOf(k)), c)).length; if (n < Math.min(2, can)) out.thin.push(x.id + ">" + k + " " + n + "/" + can); }));
    return out; })()`);
  console.log("    쌍:", JSON.stringify({ pairs: pr.pairs, other: pr.other, fit: pr.fit, unfit: pr.unfit.length, thin: pr.thin.length }));
  ok(!pr.leak.length, "채점 안 되는 쌍이 기술 문제에 들어감: " + pr.leak.slice(0, 8).join(", ")); ok(!pr.thin.length, "고른 기술 항목이 모자란 쌍: " + pr.thin.slice(0, 8).join(", "));
  /* 기술마다 — 배우기 · 새 문제 · 고른 기술로 시작 */
  const sk = await ev(`(() => wikis().filter(w => w.kind === "skill").map(w => { const L = techPool(w.id), own = L.filter(x => x.skills[0] === w.id);
    const lr = own.filter(x => x.stage === "learn"), ck = own.filter(x => x.stage === "check");
    return { id: w.id, learn: lr.length, check: ck.length, cats: new Set(ck.map(x => x.category)).size, overlap: lr.filter(x => ck.some(y => y.id === x.id)).length,
      modes: ["learn", "write", "rep", "check"].filter(m => !techPick(w.id, m)) }; }))()`);
  const bad = sk.filter(x => x.learn < 1 || x.check < 2 || x.cats < 2 || x.modes.length);
  ok(!bad.length, "배우기 1 · 새 문제 2(다른 분류) · 방법이 모자란 기술: " + JSON.stringify(bad));
  const fails = [], nap = () => new Promise(r => setTimeout(r, 10500));   /* 크롬은 10초에 주소 바꾸기 200번을 넘으면 무시한다 — 시험이 빠르게 누를 때만 */
  for (const [i, w] of sk.entries()) { if (i && i % 25 === 0) await nap();
    for (const m of ["learn", "write", "rep", "check", "judge"]) {
      const r = await ev(`(() => { const before = route().pid; const x = techPick(${JSON.stringify(w.id)}, ${JSON.stringify(m)}); if (!x) return { none: true };
        const p = startSit("a", x.id, ${JSON.stringify(m)}, { wid: ${JSON.stringify(w.id)} }); if (!p) return { fail: x.id };
        return { sit: p.sit, f: p.focus[0], ws: p.wsel, n: (p.rubric || []).filter(r => r.wid === ${JSON.stringify(w.id)}).length, req: ${JSON.stringify(m)} === "judge" ? true : v4Lines(p).some(l => l.indexOf((wikiOf(${JSON.stringify(w.id)}) || {}).name || "@@") >= 0) }; })()`);
      if (r.none) continue;
      if (r.fail || r.f !== w.id || (m !== "judge" && (r.ws !== w.id || !r.n || !r.req))) fails.push(w.id + "/" + m + " " + JSON.stringify(r));
    }
  }
  ok(!fails.length, "고른 기술이 바뀌거나 채점표에 없음: " + fails.slice(0, 6).join(" | "));
  /* 이어 가기 — 따라 하기 → 새 문제 → 다른 새 문제, 반복 다음 · 다시 (기술마다) */
  await nap(); const cont = [], ansB = async s => { await waitFor(`document.getElementById("v3-say")`, 8000, "답 칸"); await ev(`(() => { const b = document.getElementById("v3-body"); if (b) { b.value = "몸을 상대 쪽으로 돌리고 눈을 맞춤"; b.dispatchEvent(new Event("input", { bubbles: true })); } return true; })()`); await answer(s); };
  for (const [i, w] of sk.entries()) { if (i && i % 12 === 0) await nap();
    await ev(`techStart("a", ${JSON.stringify(w.id)}, "learn"); true`); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].mode === "learn" && PLAYS[route().pid].state === "turn"`, 8000, w.id + " 따라 하기");
    await ev(`(() => { const b = document.getElementById("v3-body"); if (b) { b.value = "어깨 힘을 빼고 상대 쪽으로 몸을 돌림"; b.dispatchEvent(new Event("input", { bubbles: true })); } return true; })()`);
    await answer("이어 가기 시험 답"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, w.id + " 채점");
    await click("[data-v3retry]"); await waitFor(`PLAYS[route().pid].state === "turn"`, 3000, "다시"); c = await cur6(); if (c.focus[0] !== w.id) cont.push(w.id + " 다시");
    await ansB("다시 답"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, w.id + " 다시 채점"); const lid = c.id;
    await click('[data-v4fin="check"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].id !== ${JSON.stringify(lid)} && PLAYS[route().pid].mode === "check"`, 8000, w.id + " 새 문제");
    c = await cur6(); if (c.focus[0] !== w.id || !c.wids.includes(w.id) || c.sit === (await ev(`PLAYS[${JSON.stringify(lid)}].sit`))) cont.push(w.id + " 새 문제 " + JSON.stringify(c));
    await ansB("새 문제 답"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, w.id + " 새 문제 채점"); const cid = c.id;
    await click('[data-v4fin="check"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].id !== ${JSON.stringify(cid)} && PLAYS[route().pid].mode === "check"`, 8000, w.id + " 다른 새 문제");
    c = await cur6(); if (c.focus[0] !== w.id || !c.wids.includes(w.id)) cont.push(w.id + " 다른 새 문제 " + JSON.stringify(c));
    await ev(`techStart("a", ${JSON.stringify(w.id)}, "rep"); true`); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].mode === "rep" && PLAYS[route().pid].state === "turn"`, 8000, w.id + " 반복");
    await ansB("반복 답"); await waitFor(`PLAYS[route().pid].state === "scored"`, 8000, w.id + " 반복 채점");
    await click('[data-v4fin="next"]'); await waitFor(`PLAYS[route().pid] && PLAYS[route().pid].rep === 2 && PLAYS[route().pid].state === "turn"`, 8000, w.id + " 반복 2");
    c = await cur6(); if (c.focus[0] !== w.id || !c.wids.includes(w.id)) cont.push(w.id + " 반복 2 " + JSON.stringify(c));
  }
  ok(!cont.length, "이어 가기에서 기술이 바뀜: " + cont.slice(0, 5).join(" | "));
  /* 2판 33 — 실제 주소 · 첫 말 · 진입 */
  await nap(); const ids = OLD5.practice.concat(OLD5.sims, OLD5.body);
  const miss = [];
  for (const id of ids) { await ev(`location.hash = "#a/sit/" + ${JSON.stringify(id)}; true`);
    const r = await ev(`new Promise(res => setTimeout(() => { const x = sitOf(${JSON.stringify(id)}); res({ x: !!x, op: !!(x && x.opening), say: !!document.querySelector(".say4"), go: !!document.querySelector("[data-v4go]"), leg: !!(x && x.legacy) }); }, 60))`);
    if (!r.x || !r.op || !r.say || !r.go || !r.leg) miss.push(id + JSON.stringify(r)); }
  ok(!miss.length, "2판 주소가 안 열림: " + miss.join(", "));
  const bd = await ev(`["bd-eye","bd-posture","bd-face","bd-distance","bd-voice","bd-calm"].map(id => { const x = sitOf(id); return x ? { id, ch: chanOf(x.category), body: sitRubric(x, chanOf(x.category), x.skills[0]).some(r => r.act === "body" || r.act === "voice"), ctx: x.context.length > 20 } : { id }; })`);
  ok(bd.every(b => b.ch && b.body && b.ctx), "2판 몸짓 상황 · 행동 항목 · 맥락: " + JSON.stringify(bd));
  noErrors();
});

/* ── 7판 — 네 영역 목차 · 바로 답하기 · 뒤로 복구 · 실전으로 · ★ 내 것 · 체득 점수 · 모의고사 ── */
const wide7 = () => ev(`document.documentElement.scrollWidth <= window.innerWidth + 1`);
const ans7 = async (sel, say, body) => { await setVal(sel, say); if (body != null) await ev(`(() => { const b = document.getElementById(${JSON.stringify(sel.replace("say", "body").slice(1))}); if (b) { b.value = ${JSON.stringify(body)}; b.dispatchEvent(new Event("input", { bubbles: true })); } return true; })()`); };
const direct7 = async (sid, wid, say, body) => {
  await ev(`location.hash = "#a/sit/${sid}/${wid}"; true`); await waitFor(`document.querySelector("[data-v7ans]")`, 6000, sid + " 바로 답하기 칸");
  await ans7("#v7-say", say, body); await click("[data-v7ans]");
  await waitFor(`Object.values(PLAYS).some(p => p.sit === "${sid}" && !p.mock && (p.turns[0] || { tries: [] }).tries.some(t => t.sc))`, 8000, sid + " 채점");
};

await test(57, "7판 첫 화면 · 방향 · 상황 — 네 영역 목차(방향 · 미측정) · 핵심 정보 → 교과서 → 위키 → 상황 · 방법은 접힘 · 바로 답하기 · 위키 갔다 뒤로 오면 같은 상황 · 기술 · 쓰던 글 · 위치", async () => {
  await fresh6({ hash: "#a" }); await waitFor(`document.querySelector(".tiles.toc7 .tile.toc")`, 8000, "영역 목차");
  ok(await ev(`document.querySelectorAll(".tiles.toc7 .tile.toc").length === areas().length`), "영역 수만큼 목차가 아님");
  ok(await ev(`[...document.querySelectorAll(".tile.toc .trow")].map(a => a.getAttribute("href")).join(",").includes("#a/dir/bl-p")`), "목차에 방향 줄 없음");
  ok(await ev(`document.querySelectorAll(".quick7.q8 .q7").length === 4 && /미측정/.test(document.querySelector(".quick7").textContent) && ["#a/score", "#a/sum", "#a/book", "#a/wiki"].every(h => document.querySelector('.q8 a[href="' + h + '"]'))`), "체득 · 썸 시뮬 · 교과서 · 위키 칸 · 미측정 표시 없음");
  ok(await ev(`[...document.querySelectorAll(".tile.toc .m7.na")].length >= 4 && !/0%/.test(document.querySelector(".tiles.toc7").textContent)`), "기록 없는 영역이 미측정이 아니라 숫자");
  ok(await wide7(), "첫 화면 390px 가로 넘침");
  await ev(`location.hash = "#a/dir/so-a"; true`); await waitFor(`document.querySelector(".techc")`, 6000, "방향 화면");
  const order = await ev(`["#v7-prac", ".techc", 'a.btn[href="#a/wiki/so-a"]', "details.sits7"].map(s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : -1; })`);   /* 화면 위치로 — 글자 찾기는 묶인 스타일 · 코드 속 같은 이름에 걸린다 */
  ok(order.every(i => i >= 0) && order[0] < order[1] && order[1] < order[2] && order[2] < order[3], "방향 화면 순서가 지금 연습 → 핵심 정보 → 위키 → 상황 아님: " + order);
  ok(await ev(`!!document.querySelector('a[href="#a/wiki/so-a"]') && document.querySelectorAll("details.sits7 .sitc").length >= 1`), "위키 링크 · 관련 상황 없음");
  ok(await ev(`(() => { const d = document.querySelector('details[data-keep="dirm"]'); return d && !d.open && d.querySelector("[data-v5m]"); })()`), "방법 목록이 접혀 있지 않음");
  ok(await wide7(), "방향 화면 가로 넘침");
  /* 상황 → 바로 답하기 칸(방법 목록은 접힘) → 글 쓰고 위치 내린 뒤 위키 → 뒤로 */
  await ev(`location.hash = "#a/sit/h2/hm-r"; true`); await waitFor(`document.getElementById("v7-say")`, 6000, "바로 답하기 칸");
  ok(await ev(`(() => { const d = document.querySelector('details[data-keep="sitm"]'); return d && !d.open && d.querySelector("[data-v4mode]"); })()`), "상황 화면 방법 목록이 접혀 있지 않음");
  ok(await wide7(), "상황 화면 가로 넘침");
  await ev(`document.getElementById("v7-say").focus(); true`); await ans7("#v7-say", "커피가 오늘 주인공이네요", "웃으며 컵을 들어 보임");
  ok((await ev(`lsGet("br.v7a.h2.hm-r", "")`)) === "커피가 오늘 주인공이네요", "쓰던 글이 이 기기에 안 남음");
  await ev(`document.body.style.minHeight = "3000px"; window.scrollTo(0, 420); true`); await sleep(450);
  const y0 = await ev(`window.scrollY`); ok(y0 > 300, "위치를 못 내림 " + y0);
  await click('a[href="#a/wiki/hm-r"]') || await ev(`location.hash = "#a/wiki/hm-r"; true`);
  await waitFor(`location.hash === "#a/wiki/hm-r" && document.querySelector("[data-v7back]")`, 6000, "위키 · ← 상황");
  ok((await ev(`document.querySelector("[data-v7back]").getAttribute("href")`)) === "#a/sit/h2/hm-r", "위키의 ← 가 들어온 상황 아님");
  ok(await ev(`/관련 상황 예시/.test(document.body.textContent) && !!document.querySelector('.sitc[href="#a/sit/h1/hm-r"], a.sitc[href*="/hm-r"]')`), "위키에 관련 상황 예시 없음");
  await click("[data-v7back]");
  await waitFor(`location.hash === "#a/sit/h2/hm-r" && document.getElementById("v7-say")`, 6000, "뒤로 → 같은 상황 · 기술");
  await sleep(250);
  ok((await ev(`document.getElementById("v7-say").value`)) === "커피가 오늘 주인공이네요" && (await ev(`document.getElementById("v7-body").value`)) === "웃으며 컵을 들어 보임", "뒤로 온 뒤 쓰던 글이 없음");
  const y1 = await ev(`window.scrollY`); ok(Math.abs(y1 - y0) < 8, `위치 복구 안 됨 ${y0} → ${y1}`);
  /* 브라우저 뒤로(앱 ← 아님)도 같은 자리 */
  await ev(`location.hash = "#a/wiki/hm-r"; true`); await waitFor(`location.hash === "#a/wiki/hm-r"`, 4000, "위키 다시");
  await ev(`history.back(); true`); await waitFor(`location.hash === "#a/sit/h2/hm-r" && document.getElementById("v7-say")`, 6000, "브라우저 뒤로");
  await sleep(250); ok((await ev(`document.getElementById("v7-say").value`)) === "커피가 오늘 주인공이네요" && Math.abs((await ev(`window.scrollY`)) - y0) < 8, "브라우저 뒤로에서 글 · 위치 복구 안 됨");
  await ev(`document.body.style.minHeight = ""; true`);
  /* 바로 답하기 → 연습 하나 · 고른 기술 · 채점 · 쓰던 글 지움 */
  const n0 = (await reqs(`/행동 채점/`)).length;
  await click("[data-v7ans]"); await waitFor(`Object.values(PLAYS).some(p => p.sit === "h2" && p.state === "scored")`, 8000, "바로 답 채점");
  const ps = await ev(`Object.values(PLAYS).filter(p => p.sit === "h2").map(p => ({ mode: p.mode, wsel: p.wsel || "", f: p.focus[0], say: p.turns[0].tries[0].say, body: p.turns[0].tries[0].body || "", help: (p.help || []).length }))`);
  ok(ps.length === 1 && ps[0].f === "hm-r" && ps[0].say === "커피가 오늘 주인공이네요" && ps[0].body === "웃으며 컵을 들어 보임" && !ps[0].help, "바로 답이 연습 하나로 안 남음: " + JSON.stringify(ps));
  ok((await reqs(`/행동 채점/`)).length === n0 + 1, "채점 요청이 하나가 아님");
  ok((await ev(`lsGet("br.v7a.h2.hm-r", null)`)) == null, "보낸 뒤 쓰던 글이 남음");
  noErrors();
});

await test(58, "7판 실전으로 · ★ 내 것 — 모든 상황에서 이번 주 실전으로(두 번 눌러도 하나) · 방향 · 상황 ★ 모아 보기 · 바로 연습", async () => {
  await fresh6({ hash: "#a/sit/p2/bl-p" }); await waitFor(`document.querySelector('[data-v7real="p2"]') && LIVE.fav`, 8000, "실전 버튼");
  await click('[data-v7real="p2"]'); await waitFor(`realList().some(r => r.sit === "p2")`, 4000, "실전 생김");
  const r = await ev(`realList().find(r => r.sit === "p2")`);
  ok(r.status === "planned" && r.wid === "bl-p" && r.week === (await ev(`(realOf7("p2", "bl-p") || {}).week`)) && /p2 제목/.test(r.text) && r.area === "ar-body", "실전 항목 모양: " + JSON.stringify(r));
  await waitFor(`/이번 주 실전에 있음/.test(document.body.textContent)`, 3000, "있음 표시");
  await ev(`realFrom7("p2", "bl-p", ""); true`); ok((await ev(`realList().filter(r => r.sit === "p2").length`)) === 1, "두 번 넣으면 둘");
  await waitFor(`window.__fakeDocs()["br.real/${r.id}"]`, 4000, "서버에 실전");
  await click('[data-v3fav="sit:p2/bl-p"]'); await waitFor(`isFav("sit:p2/bl-p")`, 3000, "상황 ★");
  await ev(`location.hash = "#a/dir/so-a"; true`); await waitFor(`document.querySelector('[data-v3fav="dir:so-a"]')`, 6000, "방향 ★");
  await click('[data-v3fav="dir:so-a"]'); await waitFor(`isFav("dir:so-a")`, 3000, "방향 ★ 됨");
  await ev(`location.hash = "#a/fav"; true`); await waitFor(`document.querySelectorAll(".li.fav7").length === 2`, 6000, "★ 화면 둘");
  ok(await ev(`/분위기 읽기/.test(document.body.textContent) && /p2 제목/.test(document.body.textContent) && !!document.querySelector('a[href="#a/sit/p2/bl-p"].btn')`), "★ 화면 내용");
  ok(await wide7(), "★ 화면 가로 넘침");
  await click('[data-v7fgo="so-a"]'); await waitFor(`/^#a\\/sit\\/[^/]+\\/so-a$/.test(location.hash) && document.getElementById("v7-say")`, 6000, "★ 바로 연습 → 상황 바로 답하기");
  noErrors();
});

await test(59, "7판 체득 점수 — 혼자 첫 시도만 · 도움 · 고를 말 그대로는 따로 · 미측정은 0 아님 · 영역 · 전체 평균 · 근거 화면", async () => {
  await fresh6({ hash: "#a" }); await waitFor(`LIVE.play && LIVE.real`, 8000, "읽힘");
  ok((await ev(`m7All().pct`)) === null && (await ev(`m7Dir("hm-r").pct`)) === null, "기록 없는데 점수");
  await direct7("h2", "hm-r", "커피가 오늘 주인공이네요", "웃으며 컵을 들어 보임");
  const d = await ev(`(() => { const m = m7Dir("hm-r"); return { pct: m.pct, n: m.n, help: m.help, items: m.items }; })()`);
  ok(d.pct != null && d.n === 1 && d.help === 0 && d.items >= 1, "혼자 답이 체득에 안 들어감: " + JSON.stringify(d));
  ok((await ev(`m7Area("ar-humor").pct`)) === d.pct && (await ev(`m7All().pct`)) === d.pct && (await ev(`m7All().k`)) === 1, "영역 · 전체가 측정된 것만의 평균 아님");
  ok((await ev(`m7Area("ar-body").pct`)) === null && (await ev(`m7Dir("so-a").pct`)) === null, "기록 없는 영역 · 방향이 미측정 아님");
  /* 도움(힌트) · 고를 말 그대로 고른 시도는 점수에 안 넣고 따로 셈 */
  await ev(`(() => { const p = Object.values(PLAYS).find(p => p.sit === "h2"), a = JSON.parse(JSON.stringify(p)), b = JSON.parse(JSON.stringify(p));
    a.id = "h7a"; a.help = ["hint"]; a.startedAt = a.updatedAt = nowIso(); b.id = "h7b"; b.turns[0].options = [b.turns[0].tries[0].say]; b.startedAt = b.updatedAt = nowIso();
    PLAYS[a.id] = a; PLAYS[b.id] = b; M7C = { k: "", v: null }; return true; })()`);
  const d2 = await ev(`(() => { const m = m7Dir("hm-r"); return { pct: m.pct, n: m.n, help: m.help }; })()`);
  ok(d2.n === 1 && d2.help === 2 && d2.pct === d.pct, "도움 · 고른 말 시도가 점수에 섞임: " + JSON.stringify(d2));
  await ev(`location.hash = "#a/score"; true`); await waitFor(`document.querySelector(".trow")`, 6000, "체득 화면");
  ok(await ev(`/측정된 영역 1\\/4/.test(document.body.textContent) && document.querySelectorAll(".m7.na").length >= 3`), "체득 화면 측정 · 미측정 구분");
  ok(await wide7(), "체득 화면 가로 넘침");
  await ev(`location.hash = "#a/score/hm-r"; true`); await waitFor(`document.querySelector(".turnlist")`, 6000, "방향 근거");
  ok(await ev(`/커피가 오늘 주인공이네요/.test(document.querySelector(".turnlist").textContent) && /도움 받은 시도 2번/.test(document.body.textContent)`), "근거 화면에 내 답 · 도움 횟수 없음");
  await ev(`location.hash = "#a"; true`); await waitFor(`document.querySelector(".tile.toc .m7:not(.na)")`, 6000, "첫 화면 점수 칩");
  noErrors();
});

await test(60, "7판 모의고사 — 배운 것 없으면 안 열림 · 배운 영역을 번갈아 · 이야기와 따로(결산 요청 없음) · 답별 근거 점수 · 교과서 해설 · 약점 실전 추천 · 못 잰 영역", async () => {
  await fresh6({ hash: "#a/mock" }); await waitFor(`LIVE.mock && document.querySelector(".trows")`, 8000, "모의고사 첫 화면");
  ok(await ev(`!document.querySelector("[data-v7mock]") && /아직 배운 기술이 없어요/.test(document.body.textContent)`), "배운 것 없는데 모의고사 버튼");
  await ev(`mockStart("a", 4); true`); ok(/아직 배운 기술이 없어요/.test(await toastText()) && (await ev(`Object.keys(MOCKS).length`)) === 0, "배운 것 없을 때 막지 않음");
  await direct7("h1", "hm-r", "커피가 촬영 소품이네");
  await direct7("m2", "so-a", "오 그거 재밌겠다 어디서 봤어?");
  ok(JSON.stringify((await ev(`learnedTechs()`)).sort()) === JSON.stringify(["hm-r", "so-a"]), "배운 기술: " + JSON.stringify(await ev(`learnedTechs()`)));
  const story0 = (await reqs(`/장면 결산/`)).length, sc0 = (await reqs(`/행동 채점/`)).length;
  await ev(`location.hash = "#a/mock"; true`); await waitFor(`document.querySelector("[data-v7mock]")`, 6000, "모의고사 버튼");
  await click("[data-v7mock]"); await waitFor(`route().sub === "mock" && route().id7 && document.getElementById("m7-say")`, 6000, "첫 문제");
  const m = await ev(`MOCKS[route().id7]`);
  ok(m.qs.length >= 3, "문제 수 " + m.qs.length);
  ok(m.qs.every((q, i) => i === 0 || q.area !== m.qs[i - 1].area), "영역이 번갈아 나오지 않음: " + m.qs.map(q => q.area));
  ok(new Set(m.qs.map(q => q.sit)).size === m.qs.length, "같은 상황이 두 번");
  ok(m.untested.includes("ar-body") && m.untested.includes("ar-romance"), "못 잰 영역 표시 없음");
  ok(await ev(`!document.querySelector(".ctx-hint, [data-v3hint], .refbox") && !/첫기술 좋은 답|해설 이유/.test(document.getElementById("main") ? document.getElementById("main").textContent : document.body.textContent)`), "시험 중 힌트 · 해설이 보임");
  ok(await wide7(), "모의고사 문제 가로 넘침");
  await ev(`localStorage.setItem("__v3items", JSON.stringify([1, 2, 3, 4].map((n, i) => ({ k: "r" + n, pts: i === 0 ? 1 : 0, why: "근거", ev: "영화 소품" })))); true`);
  for (let i = 0; i < m.qs.length; i++) {
    await waitFor(`document.getElementById("m7-say") && MOCKS[route().id7].qs.filter(q => q.pid).length === ${i}`, 6000, (i + 1) + "번 문제");
    await ans7("#m7-say", "그거 완전 영화 소품이네", "영화 소품 보듯 몸을 상대 쪽으로"); await click("[data-v7mans]");
    await waitFor(`MOCKS[route().id7].qs[${i}].pid && PLAYS[MOCKS[route().id7].qs[${i}].pid] && PLAYS[MOCKS[route().id7].qs[${i}].pid].state === "done"`, 8000, (i + 1) + "번 채점 · 끝");
  }
  await ev(`localStorage.removeItem("__v3items"); true`);
  await waitFor(`document.querySelector(".mockq")`, 6000, "결과 화면");
  const P = await ev(`MOCKS[route().id7].qs.map(q => { const p = PLAYS[q.pid]; return { mock: p.mock, sit: p.sit, wsel: p.wsel || p.focus[0], state: p.state, story: !!p.story }; })`);
  ok(P.every((p, i) => p.mock === m.id + "/" + i && p.sit === m.qs[i].sit && p.wsel === m.qs[i].wid && p.state === "done" && !p.story), "모의고사 연습 모양: " + JSON.stringify(P));
  ok((await reqs(`/장면 결산/`)).length === story0, "모의고사가 이야기 결산을 부름");
  ok((await reqs(`/행동 채점/`)).length === sc0 + m.qs.length, "채점 요청 수가 문제 수와 다름");
  ok(await ev(`document.querySelectorAll(".mockq > li").length === MOCKS[route().id7].qs.length && [...document.querySelectorAll(".mockq > li")].every(li => li.querySelector(".row .num"))`), "답별 점수 카드 수");
  ok(await ev(`/영화 소품/.test(document.querySelector(".mockq").textContent) && document.querySelectorAll(".mockq details.more").length >= 1`), "답별 근거 · 해설 없음");
  ok(await ev(`/약점 맞춤 실전 추천/.test(document.body.textContent) && !!document.querySelector('.prop [data-v5m="check"]') && !!document.querySelector(".prop [data-v7real]")`), "약점 실전 추천 · 실행 버튼 없음");
  ok(await ev(`/이번에 못 잰 영역/.test(document.body.textContent) && /미측정/.test(document.body.textContent)`), "못 잰 영역 표시 없음");
  ok(await wide7(), "모의고사 결과 가로 넘침");
  /* 약점 → 실전 */
  await click(".prop [data-v7real]"); await waitFor(`realList().some(r => !r.sit && r.wid)`, 4000, "약점 실전 생김");
  /* 모의고사 답은 배운 기술 · 이어 하기에 섞이지 않음 */
  ok(JSON.stringify((await ev(`learnedTechs()`)).sort()) === JSON.stringify(["hm-r", "so-a"]), "모의고사가 배운 기술을 늘림");
  ok(await ev(`MOCKS[route().id7].qs.every(q => sitStats(q.sit).live == null || !sitStats(q.sit).live.mock)`), "모의고사 연습이 상황 이어 하기에 잡힘");
  /* 다음 모의고사는 지난번에 덜 나온 것부터 */
  await ev(`location.hash = "#a/mock"; true`); await waitFor(`document.querySelector("[data-v7mock]")`, 6000, "다시 모의고사");
  ok(await ev(`/지난 모의고사/.test(document.body.textContent)`), "지난 모의고사 목록 없음");
  noErrors();
});

await test(61, "7판 모의고사 이어 하기 — 중간에 나갔다 와도 순서 · 쓰던 답 그대로 · 건너뛰기", async () => {
  await fresh6({ hash: "#a" }); await waitFor(`LIVE.mock && LIVE.play`, 8000, "읽힘");
  await direct7("h1", "hm-r", "커피가 촬영 소품이네");
  await ev(`mockStart("a", 2); true`); await waitFor(`route().sub === "mock" && document.getElementById("m7-say")`, 6000, "첫 문제");
  const id = await ev(`route().id7`);
  await setVal("#m7-say", "쓰다 만 답"); await ev(`location.hash = "#a"; true`); await waitFor(`document.querySelector(".quick7")`, 6000, "첫 화면");
  ok(await ev(`!!document.querySelector('#tabbar a[data-t="mock"] .tnew')`), "아래 모의고사 탭에 풀던 것 표시 없음");
  await click('#tabbar a[data-t="mock"]'); await waitFor(`document.querySelector('#view a[href="#a/mock/${id}"]')`, 6000, "모의고사 탭 · 풀던 것 이어서");
  ok(await ev(`/이어서/.test(document.querySelector('#view a[href="#a/mock/${id}"]').textContent) && document.querySelector('#tabbar a.on').dataset.t === "mock" && !document.querySelector("#hd .back")`), "모의고사 탭에 이어서 없음 · 탭 표시 · 뒤로 단추");
  await click('#view a[href="#a/mock/' + id + '"]'); await waitFor(`document.getElementById("m7-say")`, 6000, "다시 들어옴");
  ok(await ev(`document.querySelector('#tabbar a.on').dataset.t === "mock"`), "모의고사 문제 화면에서 모의고사 탭이 안 켜짐");
  await sleep(200); ok((await ev(`document.getElementById("m7-say").value`)) === "쓰다 만 답", "쓰던 답이 없음");
  await click("[data-v7mskip]"); await waitFor(`MOCKS["${id}"].qs[0].skip === "skip"`, 4000, "건너뜀");
  ok(await ev(`mockStart("a", 2), location.hash === "#a/mock/${id}"`), "풀던 모의고사가 있는데 새로 만듦");
  noErrors();
});

/* ── 7판 Codex 검수 보완 (2026-12-18) — 펼침 복구 · 모의 결과 상태 · 고른 출제 · 응용 · 교과서 연결 · 목표 · 고유 시도 ── */
const BOOK7 = { units: [{ id: "u7", title: "유머 단원 7", summary: "단원 요약", chapters: [
  { id: "c7a", title: "이름 붙이기 장", drillIds: ["hm-r"], md: "## 쓰는 때\n이름 붙이기 쓰는 때 글\n## 멈출 때\n지쳤을 때\n## 확인 문제\n1. 언제?\n> [!정답] 웃을 때" },
  { id: "c7b", title: "응용 장", drillIds: ["hm-ap"], md: "## 쓰는 때\n응용 쓰는 때 글" }] }] };
const V7 = Object.assign({}, V6, { version: "v7t", wiki: V6.wiki.concat([W5("so-b", "ar-social", { name: "맞장구 — 꾸민", criteria: ["맞장구 — 상대 말을 받아 한 마디 더 했다"] }), W5("hm-ap", "ar-humor", { kind: "apply", parent: "hm-r", name: "응용 꾸민 — 한 줄" })]) });
V7.dirs = V7.wiki.filter(w => w.kind !== "apply").map(w => ({ id: w.id, area: w.area, name: w.name, one: "", items: [w.id] }));
const SIT7 = { items: SIT6.items.concat([S5("s2", "대면 대화", ["so-a", "so-b"], "check")]) };
const fresh7 = (o = {}) => fresh(Object.assign({}, o, { seed: Object.assign({ "br.data/v3": V7, "br.data/sit": SIT7, "br.data/book": BOOK7 }, o.seed || {}) }));
const A_SUM = c => c.a + c.b + (c.all - c.area);   /* 방향마다 더했을 때(부푼 값) */
const isOpen = sel => ev(`(() => { const d = document.querySelector(${JSON.stringify(sel)}); return !!(d && d.open); })()`);

await test(62, "7판 보완 — 펼침 복구: 상황 「원리」 · 방향 교과서 장 · 다시 그려도 · 위키 갔다 앱 ← · 브라우저 뒤로 · 교과서 장 주소는 그 장을 펼쳐 그 자리", async () => {
  await fresh7({ hash: "#a/sit/h2/hm-r" }); await waitFor(`document.querySelector(".skill4 details")`, 8000, "상황 원리");
  ok(!(await isOpen(".skill4 details")), "원리가 처음부터 열림");
  await ev(`document.querySelector(".skill4 details").open = true; true`); await sleep(150);
  ok(await ev(`Object.values((history.state || {}).brOpen || {}).some(Boolean)`), "펼침이 기록 칸에 안 남음");
  await ev(`render(); true`); ok(await isOpen(".skill4 details"), "같은 화면을 다시 그리면 원리가 닫힘");
  await ev(`document.body.style.minHeight = "3000px"; window.scrollTo(0, 380); true`); await sleep(450); const y0 = await ev(`window.scrollY`);
  await click('.skill4 a[href="#a/wiki/hm-r"]'); await waitFor(`location.hash === "#a/wiki/hm-r" && document.querySelector("[data-v7back]")`, 6000, "위키");
  await click("[data-v7back]"); await waitFor(`location.hash === "#a/sit/h2/hm-r" && document.querySelector(".skill4 details")`, 6000, "앱 ← 상황");
  await sleep(250); ok(await isOpen(".skill4 details"), "앱 ← 로 오면 원리가 닫힘"); ok(Math.abs((await ev(`window.scrollY`)) - y0) < 8, "앱 ← 위치");
  await ev(`location.hash = "#a/wiki/hm-r"; true`); await waitFor(`location.hash === "#a/wiki/hm-r" && document.querySelector(".whead")`, 4000, "위키 다시");
  await ev(`history.back(); true`); await waitFor(`location.hash === "#a/sit/h2/hm-r" && document.querySelector(".skill4 details")`, 6000, "브라우저 뒤로");
  await sleep(250); ok(await isOpen(".skill4 details"), "브라우저 뒤로 오면 원리가 닫힘"); ok(Math.abs((await ev(`window.scrollY`)) - y0) < 8, "브라우저 뒤로 위치");
  /* 새로 연 같은 주소는 기본(닫힘) — 기록 칸마다 따로 */
  await ev(`location.hash = "#a/lib"; true`); await waitFor(`location.hash === "#a/lib"`, 3000, "목록"); await ev(`location.hash = "#a/sit/h2/hm-r"; true`); await waitFor(`document.querySelector(".skill4 details")`, 4000, "새로 연 상황");
  ok(!(await isOpen(".skill4 details")), "새로 연 화면에 다른 기록 칸의 펼침이 섞임");
  /* 방향 화면 교과서 장 */
  await ev(`location.hash = "#a/dir/hm-r"; true`); await waitFor(`document.querySelector(".bk-ch")`, 6000, "방향 교과서 장");
  await ev(`document.querySelector(".bk-ch").open = true; true`); await sleep(150);
  await click('a.btn[href="#a/wiki/hm-r"]'); await waitFor(`location.hash === "#a/wiki/hm-r" && document.querySelector("[data-v7back]")`, 6000, "방향 → 위키");
  await click("[data-v7back]"); await waitFor(`location.hash === "#a/dir/hm-r" && document.querySelector(".bk-ch")`, 6000, "← 방향");
  await sleep(200); ok(await isOpen(".bk-ch"), "방향 교과서 장이 닫힘");
  ok(await ev(`!!document.querySelector('.bk-ch a[href="#a/book/u7/c7a"]')`), "교과서 블록에 그 장 주소 없음");
  /* 교과서 장 주소 */
  await ev(`document.body.style.minHeight = ""; location.hash = "#a/book/u7/c7b"; true`); await waitFor(`document.getElementById("bk-c7b")`, 6000, "교과서 장 주소");
  await sleep(200);
  ok(await ev(`document.getElementById("bk-c7b").open && !document.getElementById("bk-c7a").open`), "주소의 장만 펼쳐지지 않음");
  ok(await ev(`(() => { const t = document.getElementById("bk-c7b").getBoundingClientRect().top; return t >= 0 && t < window.innerHeight; })()`), "그 장이 화면 안에 없음");
  noErrors();
});

/* 모의고사 한 번 — 채점 항목 덮어쓰기(items) 또는 모두 건너뛰기 */
async function mockRun7(items, skipAll) {
  await ev(`location.hash = "#a/mock"; true`); await waitFor(`document.querySelector("[data-v7mock]")`, 6000, "모의고사 버튼");
  await click("[data-v7mock]"); await waitFor(`route().sub === "mock" && route().id7 && document.getElementById("m7-say")`, 6000, "첫 문제");
  const id = await ev(`route().id7`), n = await ev(`MOCKS[route().id7].qs.length`);
  if (items) await ev(`localStorage.setItem("__v3items", ${JSON.stringify(JSON.stringify(items))}); true`);
  for (let i = 0; i < n; i++) {
    await waitFor(`document.getElementById("m7-say") && MOCKS[${JSON.stringify(id)}].qs.filter(q => q.pid || q.skip).length === ${i}`, 6000, (i + 1) + "번");
    if (skipAll) { await click("[data-v7mskip]"); continue; }
    await ans7("#m7-say", "그거 완전 영화 소품이네", "영화 소품 보듯 몸을 상대 쪽으로"); await click("[data-v7mans]");
    await waitFor(`PLAYS[MOCKS[${JSON.stringify(id)}].qs[${i}].pid] && PLAYS[MOCKS[${JSON.stringify(id)}].qs[${i}].pid].state === "done"`, 8000, (i + 1) + "번 끝");
  }
  await ev(`localStorage.removeItem("__v3items"); true`);
  await waitFor(`document.querySelector(".mockq")`, 6000, "결과"); return id;
}
const four = (pts, ev_) => [1, 2, 3, 4].map(n => ({ k: "r" + n, pts, why: pts == null ? "관찰 불가" : "근거", ev: ev_ }));

await test(63, "7판 보완 — 모의 결과: 근거 전부 관찰 불가면 미측정(「모두 75%」 없음) · 건너뜀만 · 고득점에도 다음 실전 추천과 실행 버튼 · 오류 · 채점 중 구분 · 해설 펼침 복구", async () => {
  await fresh7({ hash: "#a" }); await waitFor(`LIVE.mock && LIVE.play && LIVE.real`, 8000, "읽힘");
  await direct7("h1", "hm-r", "커피가 촬영 소품이네"); await direct7("m2", "so-a", "오 그거 재밌겠다 어디서 봤어?");
  /* 모두 관찰 불가 */
  let id = await mockRun7(four(null, ""));
  let t = await ev(`document.getElementById("view").textContent`);
  ok(/미측정 — 근거 있는 항목이 없어요/.test(t) && !/모두 75% 넘었어요/.test(t) && !/점수 없음/.test(await ev(`document.querySelector("#view h2.lead").textContent`)), "관찰 불가뿐인데 결과 제목: " + t.slice(0, 160));
  ok(await ev(`[...document.querySelectorAll(".pill")].some(p => /^미측정 \\d/.test(p.textContent))`), "미측정 개수 표시 없음");
  ok(await ev(`/다시 재기/.test(document.body.textContent) && !!document.querySelector('.prop [data-v5t]') && !!document.querySelector(".prop [data-v7real]")`), "미측정 기술 다시 재기 · 실전 버튼 없음");
  ok(await ev(`[...document.querySelectorAll(".mockq > li")].every(li => /미측정/.test(li.textContent))`), "문제 카드에 미측정 표시 없음");
  /* 오류 · 채점 중 구분(화면에서만 — 저장 안 함) */
  const st = await ev(`(() => { const m = MOCKS[${JSON.stringify(id)}], p = PLAYS[m.qs[0].pid], q = PLAYS[m.qs[1].pid], b0 = JSON.stringify(p), b1 = JSON.stringify(q);
    p.pend = { err: "시험 오류" }; p.state = "turn"; q.state = "turn"; q.pend = { at: nowIso() }; const C = mockTally(m); PLAYS[p.id] = JSON.parse(b0); PLAYS[q.id] = JSON.parse(b1); return C; })()`);
  ok(st.err === 1 && st.wait === 1 && st.na === 2, "오류 · 채점 중 구분: " + JSON.stringify(st));
  /* 건너뜀만 */
  await mockRun7(null, true); t = await ev(`document.getElementById("view").textContent`);
  ok(/점수 없음 — 답한 문제가 없어요/.test(t) && /건너뜀 \d/.test(t) && !/모두 75% 넘었어요/.test(t), "건너뜀만인데 결과: " + t.slice(0, 160));
  ok(await ev(`!!document.querySelector('.prop [data-v5t]')`), "건너뛴 기술 다시 재기 버튼 없음");
  ok(/유머\(건너뜀\)/.test(t) && !/근거 없음 · 건너뜀 · 오류/.test(t), "못 잰 영역 이유가 실제와 다름: " + (t.match(/이번에 못 잰 영역[^이]*/) || [""])[0]);
  /* 고득점 — 다음 실전 추천 · 실행 버튼 */
  await mockRun7(four(2, "영화 소품")); t = await ev(`document.getElementById("view").textContent`);
  ok(/100%/.test(t) && /다음 실전 추천/.test(t) && /모두 75% 넘었어요/.test(t), "고득점 결과: " + t.slice(0, 200));
  ok(await ev(`document.querySelectorAll(".prop").length >= 1 && !!document.querySelector(".prop [data-v7real]") && !!document.querySelector(".prop [data-v5t]")`), "고득점에 실전 · 연습 실행 버튼 없음");
  await click(".prop [data-v7real]"); await waitFor(`realList().some(r => !r.sit && r.wid)`, 4000, "고득점 실전 넣기");
  ok(await wide7(), "결과 가로 넘침");
  /* 해설 펼침 → 위키 → 앱 ← */
  await waitFor(`document.querySelector(".mockq details[data-learnpick]")`, 4000, "교과서 해설");
  await ev(`document.querySelector(".mockq details[data-learnpick]").open = true; true`); await sleep(150); const mh = await ev(`location.hash`);
  await click('.mockq details[data-learnpick] a[href^="#a/wiki/"]'); await waitFor(`/^#a\\/wiki\\//.test(location.hash) && document.querySelector("[data-v7back]")`, 6000, "해설 → 위키");
  await click("[data-v7back]"); await waitFor(`location.hash === ${JSON.stringify(mh)} && document.querySelector(".mockq details[data-learnpick]")`, 6000, "← 결과");
  await sleep(200); ok(await isOpen(".mockq details[data-learnpick]"), "모의 해설 펼침이 닫힘");
  ok(await ev(`!!document.querySelector('.mockq details[data-learnpick] a[href="#a/book/u7/c7a"]')`), "해설에서 교과서 그 장으로 가는 주소 없음");
  noErrors();
});

await test(64, "7판 보완 — 고른 출제: 3영역 × 4문제 세 번이면 남는 한 문제가 영역마다 돌아감 · 한 모의고사 안 같은 상황 없음 · 영역 번갈아 · 모자란 영역은 다른 영역에서 채움 · 버튼은 실제 고유 문제 수까지 · 중복 버튼 없음", async () => {
  await fresh7({ hash: "#a" }); await waitFor(`LIVE.mock && LIVE.play`, 8000, "읽힘");
  await direct7("h1", "hm-r", "커피가 촬영 소품이네");
  await ev(`location.hash = "#a/mock"; true`); await waitFor(`document.querySelector("[data-v7mock]")`, 6000, "버튼");
  const b = await ev(`[...document.querySelectorAll("[data-v7mock]")].map(x => x.dataset.v7mock)`);
  ok(JSON.stringify(b) === JSON.stringify(["2"]) && /2개라 2문제까지/.test(await ev(`document.body.textContent`)), "고유 2문제뿐인데 버튼: " + JSON.stringify(b));
  /* 모자란 영역 채우기: 유머 2 · 몸짓 4 → 6문제 */
  await direct7("p1", "bl-p", "반가워요", "어깨를 내리고 몸을 상대 쪽으로");
  const f = await ev(`(() => { const qs = mockPick(8); const c = {}; qs.forEach(q => { c[q.area] = (c[q.area] || 0) + 1; }); return { n: qs.length, u: new Set(qs.map(q => q.sit)).size, c, cap: mockCap(), seq: qs.map(q => q.area) }; })()`);
  ok(f.n === f.cap && f.u === f.n && f.c["ar-humor"] === 2 && f.c["ar-body"] === f.cap - 2, "모자란 몫 채우기 · 중복: " + JSON.stringify(f));
  ok(f.seq.slice(0, 4).every((a, i) => !i || a !== f.seq[i - 1]), "앞쪽이 번갈아 나오지 않음: " + f.seq);
  /* 세 영역 × 4문제 세 번 */
  await direct7("m2", "so-a", "오 그거 재밌겠다 어디서 봤어?");
  const R = await ev(`(() => { const out = []; for (let i = 0; i < 3; i++) { const qs = mockPick(4); const m = { id: "fair" + i, v: "a", at: new Date(Date.now() + i * 1000).toISOString(), n: qs.length, qs: qs.map(q => Object.assign({}, q, { skip: "skip" })) }; MOCKS[m.id] = m; out.push(qs.map(q => [q.area, q.sit])); } return out; })()`);
  const per = R.map(qs => { const c = {}; qs.forEach(([a]) => { c[a] = (c[a] || 0) + 1; }); return c; }), cum = {};
  per.forEach(c => Object.entries(c).forEach(([a, n]) => { cum[a] = (cum[a] || 0) + n; }));
  ok(R.every(qs => qs.length === 4 && new Set(qs.map(q => q[1])).size === 4), "한 모의고사 안 중복 · 문제 수: " + JSON.stringify(R));
  ok(Object.keys(cum).length === 3 && Object.values(cum).every(n => n === 4), "세 번 누적이 고르지 않음: " + JSON.stringify(per));
  ok(new Set(per.map(c => Object.keys(c).find(a => c[a] === 2))).size === 3, "두 문제 받는 영역이 매번 같음: " + JSON.stringify(per));
  ok(R.every(qs => qs.every((q, i) => !i || q[0] !== qs[i - 1][0])), "영역이 번갈아 나오지 않음: " + JSON.stringify(R));
  noErrors();
});

await test(65, "7판 보완 — 응용 · 교과서 장: 바로 답할 상황 없으면 기본 기술로 이음(무슨 기술인지 표시) · ★ 바로 연습 · 배운 응용으로 모의고사 · 교과서 ★ 제목은 그 장을 펼쳐 엶 · 위키 응용 화면 상황", async () => {
  await fresh7({ hash: "#a/wiki/hm-ap" }); await waitFor(`document.querySelector('.whead [data-v3fav="hm-ap"]') && LIVE.fav`, 8000, "응용 위키");
  ok(await ev(`/바로 답할 상황이 없어 기본 기술 「이름 붙이기」로 연습해요/.test(document.body.textContent) && !!document.querySelector('.sitc[href$="/hm-r"]')`), "응용 위키에 기본 기술 상황 없음");
  await click('.whead [data-v3fav="hm-ap"]'); await waitFor(`isFav("hm-ap")`, 3000, "응용 ★");
  await ev(`location.hash = "#a/book/u7"; true`); await waitFor(`document.querySelector('#bk-c7b [data-v3fav="bk:c7b"]')`, 6000, "교과서");
  ok(await ev(`!!document.querySelector('#bk-c7b [data-v7fgo="hm-ap"]') && /바로 답하기 · 이름 붙이기/.test(document.querySelector("#bk-c7b .btns").textContent)`), "교과서 장 바로 답하기 · 연습 기술 표시 없음");
  await click('[data-v3fav="bk:c7b"]'); await waitFor(`isFav("bk:c7b")`, 3000, "교과서 ★");
  await ev(`location.hash = "#a/fav"; true`); await waitFor(`document.querySelectorAll(".li.fav7").length === 2`, 6000, "★ 화면");
  const t = await ev(`document.getElementById("view").textContent`);
  ok(/응용 → 기본 기술/.test(t) && /교과서 → 기본 기술/.test(t) && (t.match(/연습 기술 · 이름 붙이기/g) || []).length === 2 && /바로 연습 · 이름 붙이기/.test(t), "★ 화면에 연습할 기술 표시 없음: " + t.slice(0, 300));
  ok(await ev(`!!document.querySelector('.li.fav7 a[href="#a/book/u7/c7b"]')`), "교과서 ★ 제목이 그 장 주소 아님");
  await click('.li.fav7 [data-v7fgo="hm-ap"]'); await waitFor(`/^#a\\/sit\\/h[12]\\/hm-r$/.test(location.hash) && document.getElementById("v7-say")`, 6000, "응용 ★ → 기본 기술 상황 바로 답하기");
  ok(/기본 기술 「이름 붙이기」/.test(await toastText()), "무슨 기술로 연습하는지 알림 없음");
  await ev(`location.hash = "#a/fav"; true`); await waitFor(`document.querySelector('.li.fav7 a[href="#a/book/u7/c7b"]')`, 6000, "★ 다시");
  await click('.li.fav7 a[href="#a/book/u7/c7b"]'); await waitFor(`location.hash === "#a/book/u7/c7b" && document.getElementById("bk-c7b")`, 6000, "교과서 장");
  await sleep(200); ok(await ev(`document.getElementById("bk-c7b").open && !document.getElementById("bk-c7a").open`), "★ 교과서 제목이 그 장을 펼치지 않음");
  await click('#bk-c7b [data-v7fgo="hm-ap"]'); await waitFor(`/^#a\\/sit\\/h[12]\\/hm-r$/.test(location.hash)`, 6000, "교과서 장 → 바로 답하기");
  /* 배운 응용(상황 없는 기술로 한 연습) → 모의고사 */
  await ev(`PLAYS.ap1 = { id: "ap1", kind: "drill", v: "a", area: "ar-humor", focus: ["hm-ap", "hm-r"], rubric: [], turns: [], state: "done", startedAt: nowIso(), updatedAt: nowIso() }; true`);
  const mp = await ev(`(() => { const L = learnedTechs(), P = mockPool("ar-humor"), q = mockPick(2); return { L, n: P.length, w: [...new Set(P.map(c => c.wid))], via: q.map(x => x.via || "") }; })()`);
  ok(mp.L.includes("hm-ap") && mp.n >= 1 && JSON.stringify(mp.w) === '["hm-r"]' && mp.via.every(x => x === "hm-ap"), "배운 응용이 모의고사로 안 감: " + JSON.stringify(mp));
  await ev(`mockStart("a", 2); true`); await waitFor(`route().sub === "mock" && document.getElementById("m7-say")`, 6000, "응용 모의고사");
  ok(await ev(`/연습 기술 · 이름 붙이기 — 배운 응용 「응용 꾸민」의 기본 기술/.test(document.getElementById("view").textContent)`), "모의고사 문제에 응용 → 기본 기술 표시 없음");
  noErrors();
});

await test(66, "7판 보완 — 다른 기술 고른 상황의 목표가 연습 · 모의고사와 같음 · 여러 방향으로 채점된 한 답은 영역 · 전체 횟수 1번", async () => {
  await fresh7({ hash: "#a/sit/m1/bl-p" }); await waitFor(`document.querySelector(".ctx-goal")`, 8000, "상황");
  const g = await ev(`document.querySelector(".ctx-goal").textContent`);
  ok(/어깨 힘 빼고 몸을 상대 쪽으로/.test(g) && !/첫기술 목표/.test(g), "고른 기술 상황 목표가 첫 기술 것: " + g);
  ok((await ev(`sitGoal(sitOf("m1"), "bl-p")`)) === "어깨 힘 빼고 몸을 상대 쪽으로" && (await ev(`sitGoal(sitOf("m1"), "")`)) === "첫기술 목표", "목표 함수");
  await ev(`location.hash = "#a/sit/m1"; true`); await waitFor(`/첫기술 목표/.test(document.querySelector(".ctx-goal").textContent)`, 4000, "기본 목표");
  await ev(`location.hash = "#a/dir/bl-p"; true`); await waitFor(`document.querySelector('.sitc[href="#a/sit/m1/bl-p"]')`, 6000, "방향 상황 카드");
  ok(/어깨 힘 빼고/.test(await ev(`document.querySelector('.sitc[href="#a/sit/m1/bl-p"] .small').textContent`)), "상황 카드 목표가 첫 기술 것");
  await direct7("m1", "bl-p", "오늘 어땠어요?", "숨을 내쉬며 어깨를 내리고 상체를 상대 쪽으로");
  ok((await ev(`(Object.values(PLAYS).find(p => p.sit === "m1").scene || {}).goal`)) === "어깨 힘 빼고 몸을 상대 쪽으로", "연습 목표가 상황 화면과 다름");
  /* 한 답이 사회성 두 방향(so-a ×2 · so-b ×1)으로 채점 */
  await ev(`localStorage.setItem("__v3items", JSON.stringify([1, 2, 3].map(n => ({ k: "r" + n, pts: 2, why: "근거", ev: "재밌겠다" })))); true`);
  await direct7("s2", "so-a", "오 그거 재밌겠다");
  await ev(`localStorage.removeItem("__v3items"); M7C = { k: "", v: null }; true`);
  const c = await ev(`(() => { const p = Object.values(PLAYS).find(p => p.sit === "s2"), A = m7Attempts().filter(a => a.solo);
    return { a: m7Dir("so-a").n, b: m7Dir("so-b").n, area: m7Area("ar-social").n, all: m7All().n, rows: A.filter(a => a.pid === p.id).length, keys: new Set(A.map(a => a.key)).size, wids: p.rubric.map(r => r.wid) }; })()`);
  ok(c.wids.includes("so-a") && c.wids.includes("so-b") && c.rows === 2, "시험 장면이 두 방향으로 채점되지 않음: " + JSON.stringify(c));
  ok(c.a === 1 && c.b === 1 && c.area === 1, "영역 횟수가 방향 수만큼 부풂: " + JSON.stringify(c));
  ok(c.all === c.keys && c.all < A_SUM(c), "전체 횟수가 고유 시도 수가 아님: " + JSON.stringify(c));
  await ev(`location.hash = "#a/score"; true`); await waitFor(`document.querySelector(".trow")`, 6000, "체득");
  ok(new RegExp("혼자 한 시도 " + c.all + "번").test(await ev(`document.body.textContent`)), "체득 화면 전체 횟수가 고유 시도 아님");
  noErrors();
});

/* 7판 머리말 — 공통 이동(app-nav.js 가 #hd 맨 앞에 넣는 .anav-row) · 오른쪽 위 받침 묶음(#bc-top)과 같이 (2026-12-18 390 에서 앱 이름이 다 가려지고 320~375 가로 넘침) */
await test(68, "7판 머리말 × 공통 이동(뒤 · 앞 · ⌂) × 받침 묶음 — 320 · 375 · 390 · 640 · 768 · 900 · 1024 · 1100 · 1280 · 터치 · 제목/← 뒤로 안 가림 · A·B · 모델 · 음성 · ⋯ 남음 · 넘침 없음 · 바디랭귀지 · 흐린 글 대비", async () => {
  await fresh7({ hash: "#a" }); await waitFor(`document.querySelectorAll("#hd [data-anav-go]").length === 3 && document.querySelector(".jump7")`, 8000, "7판 첫 화면 · 공통 이동");
  const BC = `#bc-top{position:fixed;z-index:40;top:8px;right:10px;display:flex;align-items:center;gap:6px}#bc-top #bsync{position:static;display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px 0 9px;border:1px solid;border-radius:999px;font-size:12px;font-weight:600;line-height:1}#bc-top #bsync .bs-tx{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#bc-top #bc-fab{position:relative;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 12px 0 10px;border:1px solid;border-radius:999px;font-size:13px;font-weight:700;white-space:nowrap;flex:none}#bc-top .be-open{min-height:44px;min-width:54px;border:1px solid;padding:4px 8px;font-size:12px}#bc-top .be-top{white-space:nowrap;border-radius:999px;font-weight:700}`;
  const CASES = [[320, 0], [375, 0], [390, 0], [640, 0], [768, 0], [900, 0], [1024, 0], [1100, 0], [1280, 0], [320, 1], [390, 1], [1024, 1]];
  for (const [w, touch] of CASES) for (const hash of ["#a", "#a/dir/bl-p"]) {
    const tag = `${w}${touch ? " 터치" : ""} ${hash}`;
    await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: 844, deviceScaleFactor: 2, mobile: w < 700 });
    await P.send("Emulation.setTouchEmulationEnabled", { enabled: !!touch, maxTouchPoints: touch ? 5 : 1 });
    await ev(`location.hash = ${JSON.stringify(hash)}; true`);
    await waitFor(`location.hash === ${JSON.stringify(hash)} && document.querySelectorAll("#hd [data-anav-go]").length === 3 && document.querySelector(${JSON.stringify(hash === "#a" ? "#hd h1" : "#hd .back")})`, 6000, tag + " 머리말");
    const r = await ev(`(async () => {
      let b = document.getElementById("bc-top"), made = !b;
      if (made) { const st = document.createElement("style"); st.id = "t-bc"; st.textContent = ${JSON.stringify(BC)}; document.head.appendChild(st);
        b = document.createElement("div"); b.id = "bc-top";
        b.innerHTML = '<button type="button" id="bsync"><span>↻</span><span class="bs-tx">맥 신호 없음</span></button><button type="button" id="bc-fab">✦ Brainy</button><span><button type="button" class="be-open be-top">이 앱의 AI · Claude</button></span>';
        document.body.appendChild(b); }
      window.scrollTo(0, 0); await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
      const R = el => { if (!el) return null; const x = el.getBoundingClientRect(); return { left: x.left, right: x.right, top: x.top, bottom: x.bottom, width: x.width, height: x.height }; };
      const H = document.getElementById("hd"), t = H.querySelector(${JSON.stringify(hash === "#a" ? "h1" : ".back")});
      const ctl = [".anav", ".vsw", ".mdl", ".mic", ".iconbtn"].map(s => [s, R(H.querySelector(s))]);
      const res = { bc: R(b), t: R(t), cut: t.scrollWidth > t.clientWidth + 1, txt: t.textContent.trim(), ctl, hb: R(H), tab: R(document.getElementById("tabbar")), tabPos: getComputedStyle(document.getElementById("tabbar")).position,
        hs: [...H.querySelectorAll(".anav-b,.vsw button,.mdl,.mic,.iconbtn")].map(x => [x.className || x.dataset.v3var, Math.round(x.getBoundingClientRect().height)]),
        coarse: matchMedia("(pointer:coarse)").matches, sw: document.documentElement.scrollWidth, iw: innerWidth,
        jn: [...document.querySelectorAll(".jump7 .jn")].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent) };
      if (made) { b.remove(); document.getElementById("t-bc").remove(); }
      return res; })()`);
    const hit = (a, c) => a && c && a.width && c.width && a.left < c.right - 0.5 && c.left < a.right - 0.5 && a.top < c.bottom - 0.5 && c.top < a.bottom - 0.5;
    ok(r.t.width > 0 && !r.cut, `${tag}: 제목 / ← 뒤로가 잘림 「${r.txt}」 ${JSON.stringify(r.t)}`);
    ok(r.bc.left >= 0 && r.bc.right <= r.iw, `${tag}: 받침 묶음이 화면 밖 ${JSON.stringify(r.bc)}`);
    ok(!hit(r.t, r.bc), `${tag}: 제목이 묶음에 가림 ${JSON.stringify([r.t, r.bc])}`);
    for (const [s, x] of r.ctl) {
      ok(x && x.width > 0 && x.left >= 0 && x.right <= r.iw, `${tag}: ${s} 가 없거나 화면 밖 ${JSON.stringify(x)}`);
      ok(!hit(x, r.bc) && !hit(x, r.t), `${tag}: ${s} 가 묶음 · 제목과 겹침 ${JSON.stringify([x, r.t, r.bc])}`);
    }
    for (let i = 0; i < r.ctl.length; i++) for (let j = i + 1; j < r.ctl.length; j++) ok(!hit(r.ctl[i][1], r.ctl[j][1]), `${tag}: ${r.ctl[i][0]} · ${r.ctl[j][0]} 겹침`);
    ok(r.sw <= r.iw + 1, `${tag}: 가로 넘침 ${r.sw}>${r.iw}`);
    ok(r.hb.bottom < (w < 640 ? 165 : w < 900 ? 115 : 60), `${tag}: 머리말이 너무 높음 ${r.hb.bottom}`);
    if (w >= 900 && r.tabPos === "sticky") ok(r.tab.top >= r.hb.bottom - 1, `${tag}: 탭 줄이 머리말을 덮음 ${JSON.stringify([r.tab, r.hb])}`);
    if (touch && r.coarse) ok(r.hs.every(([k, h]) => h >= (/^[ab]$/.test(k) ? 38 : 44)), `${tag}: 터치 크기 ${JSON.stringify(r.hs)}`);
    if (hash === "#a") ok(!r.jn.length, `${tag}: 영역 바로가기 이름이 잘림 ${r.jn.join(", ")}`);
  }
  /* 흐린 글(--faint: 탭 · 미측정 · 화살표)이 흰 바탕 · 회색 바탕에서 4.5:1 이상 */
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  const cr = await ev(`(() => { const rgb = c => (c.match(/[\\d.]+/g) || []).slice(0, 3).map(Number), L = c => { const v = rgb(c).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const tabA = document.querySelector("#tabbar a:not(.on)"), tc = getComputedStyle(tabA).color, tb = getComputedStyle(document.getElementById("tabbar")).backgroundColor;
    const p = document.createElement("span"); p.style.color = "var(--faint)"; document.body.appendChild(p); const f = getComputedStyle(p).color; p.remove();
    return { tab: ratio(tc, tb), white: ratio(f, "rgb(255,255,255)"), bg: ratio(f, getComputedStyle(document.body).backgroundColor), f, dark: matchMedia("(prefers-color-scheme:dark)").matches }; })()`);
  ok(cr.tab >= 4.5 && cr.white >= 4.5 && (cr.dark || cr.bg >= 4.5), "흐린 글 대비 4.5:1 미만 " + JSON.stringify(cr));
  await P.send("Emulation.clearDeviceMetricsOverride");
  noErrors();
});

/* 실제 자료 — Codex 재현 그대로 */
if (process.env.BR_REAL_V3 && process.env.BR_REAL_SIT) await test(67, "실제 자료(로컬 · 공개 안 함) — ns-l1/hm-rename 원리 펼침 → 위키 → 앱 ← · 브라우저 뒤로 · 응용 20 · 교과서 48장 모두 연습 기술로 이어짐 · ★ 교과서 장 · 상황 3개 방향은 3문제 버튼 하나 · 세 영역 고른 출제 · 다른 기술 목표", async () => {
  const RV = JSON.parse(readFileSync(process.env.BR_REAL_V3, "utf8")), RS = JSON.parse(readFileSync(process.env.BR_REAL_SIT, "utf8")), RB = process.env.BR_REAL_BOOK ? JSON.parse(readFileSync(process.env.BR_REAL_BOOK, "utf8")) : null;
  await fresh({ seed: Object.assign({ "br.data/v3": RV, "br.data/sit": RS }, RB ? { "br.data/book": RB } : {}), hash: "#a/sit/ns-l1/hm-rename" });
  await waitFor(`V3D && SITD && document.querySelector(".skill4 details")`, 8000, "실제 ns-l1/hm-rename");
  await ev(`document.querySelector(".skill4 details").open = true; true`); await sleep(150);
  await ev(`document.body.style.minHeight = "3000px"; window.scrollTo(0, 800); true`); await sleep(450); const y0 = await ev(`window.scrollY`);
  await click('.skill4 a[href="#a/wiki/hm-rename"]'); await waitFor(`location.hash === "#a/wiki/hm-rename" && document.querySelector("[data-v7back]")`, 6000, "위키");
  await click("[data-v7back]"); await waitFor(`location.hash === "#a/sit/ns-l1/hm-rename" && document.querySelector(".skill4 details")`, 6000, "앱 ←");
  await sleep(250); ok(await isOpen(".skill4 details") && Math.abs((await ev(`window.scrollY`)) - y0) < 8, "앱 ← 원리 · 위치");
  await ev(`location.hash = "#a/wiki/hm-rename"; true`); await waitFor(`location.hash === "#a/wiki/hm-rename"`, 4000, "위키 다시");
  await ev(`history.back(); true`); await waitFor(`location.hash === "#a/sit/ns-l1/hm-rename" && document.querySelector(".skill4 details")`, 6000, "브라우저 뒤로");
  await sleep(250); ok(await isOpen(".skill4 details") && Math.abs((await ev(`window.scrollY`)) - y0) < 8, "브라우저 뒤로 원리 · 위치");
  await ev(`document.body.style.minHeight = ""; true`);
  const r = await ev(`(() => { const ap = wikis().filter(w => w.kind === "apply"), none = ap.filter(w => !techPool(w.id).length);
    return { ap: ap.length, none: none.length, bad: ap.filter(w => !practiceOf(w.id).wid).map(w => w.id), chaps: units().reduce((s, u) => s + u.chapters.length, 0),
      cbad: [].concat(...units().map(u => u.chapters.filter(c => (c.drillIds || []).some(wikiOf) && !chapDrill(c).wid).map(c => c.id))),
      cvia: [].concat(...units().map(u => u.chapters.filter(c => chapDrill(c).via).map(c => c.id))) }; })()`);
  console.log("    응용 · 교과서:", JSON.stringify({ ap: r.ap, none: r.none, chaps: r.chaps, cvia: r.cvia }));
  ok(!r.bad.length, "기본 기술로도 못 잇는 응용: " + r.bad.join(",")); ok(!r.cbad.length, "연습 기술로 못 잇는 교과서 장: " + r.cbad.join(","));
  ok(r.cvia.includes("tb-humor-material"), "tb-humor-material 이 기본 기술로 이어지지 않음");
  /* ★ 교과서 장 → 그 장 */
  const u0 = await ev(`(units().find(u => u.chapters.some(c => c.id === "tb-humor-material")) || {}).id`);
  if (u0) { await ev(`location.hash = "#a/book/${u0}/tb-humor-material"; true`); await waitFor(`document.getElementById("bk-tb-humor-material")`, 6000, "그 장"); await sleep(200);
    ok(await ev(`(() => { const d = document.getElementById("bk-tb-humor-material"), t = d.getBoundingClientRect().top; return d.open && t >= 0 && t < window.innerHeight && document.querySelectorAll(".bk-ch[open]").length === 1; })()`), "교과서 장 주소가 그 장을 펼쳐 보이지 않음");
    ok(await ev(`!!document.querySelector("#bk-tb-humor-material [data-v7fgo]")`), "tb-humor-material 바로 답하기 없음");
    await click("#bk-tb-humor-material [data-v7fgo]"); await waitFor(`route().sub === "sit" && route().sw && document.getElementById("v7-say")`, 6000, "교과서 → 바로 답하기"); }
  /* 상황 3개뿐인 방향(rm-compliment) 하나만 배움 → 버튼 하나 · 3문제 */
  await ev(`PLAYS.l1 = { id: "l1", kind: "drill", v: "a", area: wikiOf("rm-compliment").area, focus: ["rm-compliment"], rubric: [], turns: [], state: "done", startedAt: nowIso(), updatedAt: nowIso() }; location.hash = "#a/mock"; true`);
  await waitFor(`document.querySelector("[data-v7mock]")`, 6000, "모의고사");
  const bt = await ev(`({ b: [...document.querySelectorAll("[data-v7mock]")].map(x => x.dataset.v7mock), cap: mockCap(), pool: techPool("rm-compliment").length })`);
  ok(bt.b.length === 1 && +bt.b[0] === bt.cap && bt.cap === bt.pool && bt.cap <= 3, "상황 3개 방향 버튼: " + JSON.stringify(bt));
  /* 세 영역 고른 출제 */
  const fair = await ev(`(() => { const hum = areas().find(a => /유머/.test(a.name)).id, soc = areas().find(a => /사회/.test(a.name)).id;
    PLAYS.l2 = Object.assign({}, PLAYS.l1, { id: "l2", focus: ["hm-rename"], area: hum }); PLAYS.l3 = Object.assign({}, PLAYS.l1, { id: "l3", focus: [dirsIn(soc)[0].id], area: soc });
    const out = []; for (let i = 0; i < 3; i++) { const qs = mockPick(4); MOCKS["rf" + i] = { id: "rf" + i, v: "a", at: new Date(Date.now() + i * 1000).toISOString(), n: qs.length, qs: qs.map(q => Object.assign({}, q, { skip: "skip" })) }; out.push(qs); }
    const cum = {}; out.forEach(qs => qs.forEach(q => { cum[q.area] = (cum[q.area] || 0) + 1; }));
    return { cum, dup: out.filter(qs => new Set(qs.map(q => q.sit)).size !== qs.length).length, n: out.map(qs => qs.length) }; })()`);
  ok(!fair.dup && fair.n.every(n => n === 4) && Object.values(fair.cum).length === 3 && Object.values(fair.cum).every(n => n === 4), "실제 자료 고른 출제: " + JSON.stringify(fair));
  /* 다른 기술 고른 상황 — 목표가 연습 시작과 같음 */
  const gl = await ev(`(() => { const out = []; sitAll().filter(x => !x.der && x.opening && (x.skills || []).filter(wikiOf).length > 1).slice(0, 40).forEach(x => x.skills.slice(1).filter(wikiOf).forEach(k => { const tw = wikiOf(k);
    out.push({ id: x.id + ">" + k, ok: sitGoal(x, k) === (tw.goal || tw.name + (tw.one ? " — " + tw.one : "")) && sitGoal(x, k) !== (x.goal || "@@") }); })); return { n: out.length, bad: out.filter(o => !o.ok).map(o => o.id) }; })()`);
  ok(gl.n > 10 && !gl.bad.length, "다른 기술 목표: " + JSON.stringify(gl));
  noErrors();
});

await test(69, "받아쓰기(2026-12-19) — 말하는 동안 글이 칸에 보임 · ■ 그만 듣기 표시 · 쓰던 글 뒤에 붙음 · 멈추면 원래 단추 · 오류마다 다른 안내 · 받아쓰기 없는 화면도 단추+키보드 🎤 안내", async () => {
  await fresh6({ hash: "#a/sit/h2/hm-r" }); await waitFor(`document.getElementById("v7-say") && document.querySelector("[data-v7dict]")`, 8000, "바로 답하기 받아쓰기 단추");
  await ev(`(() => { window.__SR = []; window.SpeechRecognition = window.webkitSpeechRecognition = class { constructor(){ window.__SR.push(this); } start(){ this.started = true; } stop(){ this.stopped = true; setTimeout(() => this.onend && this.onend(), 0); } };
    window.__say = (parts, fin) => { const r = window.__SR[window.__SR.length - 1]; const res = parts.map((t, i) => Object.assign([{ transcript: t }], { isFinal: fin || i < parts.length - 1 })); r.onresult({ results: res }); }; return true; })()`);
  await ev(`document.getElementById("v7-say").value = "음"; true`);
  await click("[data-v7dict]");
  ok((await ev(`window.__SR.length`)) === 1, "받아쓰기가 안 시작됨: " + await toastText() + " / " + await ev(`typeof window.webkitSpeechRecognition + " " + typeof window.SpeechRecognition`));
  const st = await ev(`({ p: document.querySelector("[data-v7dict]").getAttribute("aria-pressed"), t: document.querySelector("[data-v7dict]").textContent, ci: window.__SR[0].continuous, ii: window.__SR[0].interimResults, l: window.__SR[0].lang })`);
  ok(st.p === "true" && /그만 듣기/.test(st.t) && st.ci === true && st.ii === true && st.l === "ko-KR", "듣는 중 표시 · 설정: " + JSON.stringify(st));
  await ev(`__say(["커피가"]); true`); ok((await ev(`document.getElementById("v7-say").value`)) === "음 커피가", "중간 결과가 칸에 안 보임");
  await ev(`__say(["커피가", "오늘 주인공이네요"], true); true`); ok((await ev(`document.getElementById("v7-say").value`)) === "음 커피가 오늘 주인공이네요", "이어 말한 글: " + await ev(`document.getElementById("v7-say").value`));
  ok(/주인공/.test(await ev(`localStorage.getItem(document.getElementById("v7-say").dataset.draft) || ""`)), "받아쓴 글이 기기에 저장 안 됨");
  await click("[data-v7dict]"); await sleep(50);
  ok((await ev(`window.__SR[0].stopped && document.querySelector("[data-v7dict]").getAttribute("aria-pressed") === "false" && /말로 하기/.test(document.querySelector("[data-v7dict]").textContent)`)), "그만 듣기 뒤 단추가 안 돌아옴");
  await click("[data-v7dict]"); await ev(`window.__SR[1].onerror({ error: "not-allowed" }); window.__SR[1].onend(); true`);
  ok(/권한/.test(await toastText()) && (await ev(`document.querySelector("[data-v7dict]").getAttribute("aria-pressed")`)) === "false", "권한 오류 안내 · 단추 복구");
  await click("[data-v7dict]"); await ev(`window.__SR[2].onerror({ error: "no-speech" }); window.__SR[2].onend(); true`);
  ok(/말소리가 안 들렸/.test(await toastText()), "무음 오류가 권한 오류로 안내됨");
  /* 화면이 다시 그려져도 지금 칸에 씀 */
  await click("[data-v7dict]"); await ev(`render(); true`); await sleep(100); await ev(`__say(["다시 그려도"], true); true`);
  ok(/다시 그려도/.test(await ev(`document.getElementById("v7-say").value`)), "다시 그린 뒤 받아쓴 글이 칸에 없음");
  await ev(`window.__SR[3].onend(); true`);
  /* 받아쓰기가 없는 화면 — 단추는 있고 누르면 키보드 🎤 안내 */
  await ev(`window.webkitSpeechRecognition = undefined; window.SpeechRecognition = undefined; render(); true`); await sleep(100);
  ok(await ev(`!!document.querySelector("[data-v7dict]")`), "받아쓰기 없는 화면에서 단추가 사라짐");
  await click("[data-v7dict]"); ok(/키보드의 🎤/.test(await toastText()), "받아쓰기 없는 화면 안내 없음");
  noErrors();
});

await test(70, "기술 화면 「지금 연습」 — 제목 바로 아래 상황 + 답 칸이 첫 화면에 · 눌러 들어가지 않고 답 → 채점 · 다른 상황 · 쓰던 글 유지", async () => {
  await fresh6({ hash: "#a/dir/hm-r" }); await waitFor(`document.getElementById("v7-prac") && document.getElementById("v7-say")`, 8000, "기술 화면 지금 연습 칸");
  const g = await ev(`(() => { const R = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; }, h = R(".whead"), p = R("#v7-prac"), s = R("#v7-say"), c = R(".techc"), b = document.querySelector("#v7-prac [data-v7ans]");
    return { ih: innerHeight, head: h && h.bottom, prac: p && p.top, say: s && s.top, core: c && c.top, sit: b && b.dataset.v7ans, w: b && b.dataset.v7w, ctx: !!document.querySelector("#v7-prac .ctx .say4"), learn: !!document.querySelector('#v7-prac [data-v5m="learn"]'), more: document.querySelector("#v7-prac a.btn").getAttribute("href") }; })()`);
  ok(g.head <= g.prac && g.prac < g.core, "지금 연습이 제목과 핵심 정보 사이가 아님: " + JSON.stringify(g));
  ok(g.prac < g.ih * 0.75 && g.say < g.ih, "첫 화면(스크롤 전)에 연습 칸 · 답 쓰는 칸이 안 보임: " + JSON.stringify(g));
  ok(g.ctx && g.w === "hm-r" && /^h[12]$/.test(g.sit) && g.more === "#a/sit/" + g.sit + "/hm-r", "상황 맥락 · 고른 기술 · 자세히 링크: " + JSON.stringify(g));
  ok(await ev(`/지금 연습/.test(document.querySelector(".whead").textContent) && !/예시 보고 따라 하기.부터/.test(document.querySelector(".whead").textContent)`), "기록 없을 때 안내가 지금 연습을 가리키지 않음");
  ok(await wide7(), "기술 화면 가로 넘침");
  /* 다른 상황 → 바뀜 · 다시 그려도 그대로 · 처음 상황에 쓰던 글은 돌아오면 그대로 */
  await ans7("#v7-say", "커피가 오늘 주인공이네요", "웃으며 컵을 들어 보임");
  await click("[data-v7dnext]"); await sleep(120);
  const s2 = await ev(`document.querySelector("#v7-prac [data-v7ans]").dataset.v7ans`);
  ok(s2 && s2 !== g.sit && (await ev(`document.getElementById("v7-say").value`)) === "", "다른 상황으로 안 바뀜: " + g.sit + " → " + s2);
  await ev(`render(); true`); await sleep(120); ok((await ev(`document.querySelector("#v7-prac [data-v7ans]").dataset.v7ans`)) === s2, "다시 그리니 상황이 바뀜");
  await click("[data-v7dnext]"); await sleep(120);
  ok((await ev(`document.querySelector("#v7-prac [data-v7ans]").dataset.v7ans`)) === g.sit && (await ev(`document.getElementById("v7-say").value`)) === "커피가 오늘 주인공이네요", "처음 상황으로 돌아오니 쓰던 글이 없음");
  /* 그 자리에서 답 → 연습 화면 · 채점 · 기술 유지 */
  await click("#v7-prac [data-v7ans]");
  await waitFor(`Object.values(PLAYS).some(p => p.sit === "${g.sit}" && p.wsel === "hm-r" && !p.mock && (p.turns[0] || { tries: [] }).tries.some(t => t.sc))`, 8000, "기술 화면에서 답한 것 채점");
  ok(/^#a\/p\//.test(await ev(`location.hash`)), "답한 뒤 연습(채점) 화면으로 안 감: " + await ev(`location.hash`));
  ok((await ev(`Object.values(PLAYS).filter(p => p.sit === "${g.sit}").length`)) === 1, "한 번 답했는데 기록이 여러 개");
  /* 돌아오면 — 푼 상황 대신 안 푼 상황이 먼저 */
  await ev(`(() => { Object.values(PLAYS).forEach(p => { if (p.state === "scored") finishLocal(p); }); location.hash = "#a/dir/hm-r"; return true; })()`); await waitFor(`document.getElementById("v7-prac") && route().sub === "dir"`, 6000, "기술 화면으로");
  await sleep(120); ok((await ev(`(document.querySelector("#v7-prac [data-v7ans]") || { dataset: {} }).dataset.v7ans`)) === s2, "푼 뒤에도 같은 상황이 먼저 나옴");
  noErrors();
});

const openPeek = async () => { await ev(`(() => { const d = document.querySelector("details.peek7"); d.open = true; return true; })()`); await sleep(150); };
const clip7 = (inText) => ev(`(() => { window.__CP = ""; window.__CPIN = ${JSON.stringify(inText == null ? "" : inText)}; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: t => { window.__CP = t; return Promise.resolve(); }, readText: () => window.__CPIN === "__deny" ? Promise.reject(new Error("no")) : Promise.resolve(window.__CPIN) } }); return true; })()`);
const settle7 = (code, end = true) => `수고했어요!\n=== 큰바위 결산 ${code} ===\n턴 1\n상대: m1 첫 말\n상대 몸짓: 없음\n나: 오 그거 어디서 봤어요?\n내 행동: 관찰 불가\n도움: 없음\n점수: 100점\n${end ? "=== 끝 ===" : ""}`;

await test(71, "어느 문제에서나 「최적의 답 · 교과서 바로 보기」(기술 화면 · 상황 · 연습 · 모의고사) — 펼쳐 보고 낸 답은 도움(답 봄) · 종합시험엔 없음 / 「대화로 연습」 — ChatGPT · Claude 로 넘기기(같은 훈련문 다시 · 내가 쓴 답은 안 넣음) · 결산 붙여넣기 → 미리 보기 없이 바로 채점 · 번호 없음 · 끝 줄 없음 · 빈 글 · 막힘", async () => {
  /* ① 기술 화면 — 지금 연습 칸 아래 */
  await fresh6({ hash: "#a/dir/hm-r" }); await waitFor(`document.getElementById("v7-prac") && document.querySelector("#v7-prac details.peek7") && LIVE.voice`, 8000, "기술 화면 답 보기 칸");
  const d0 = await ev(`(() => { const d = document.querySelector("#v7-prac details.peek7"), R = e => e.getBoundingClientRect(); return { open: d.open, k: d.dataset.v7peek, sit: document.querySelector("#v7-prac [data-v7ans]").dataset.v7ans, t: d.textContent, below: R(d).bottom <= R(document.getElementById("v7-say")).top && R(d).top >= R(document.querySelector("#v7-prac .say4")).bottom, chat: document.querySelectorAll("#v7-prac .chat7 [data-v7chat]").length, paste: !!document.querySelector("#v7-prac .chat7 [data-v7paste]") }; })()`);
  ok(!d0.open && d0.k === "s:" + d0.sit && d0.below && !/hm-r 예시 말/.test(d0.t), "기술 화면 답 보기 칸(접힘 · 답 칸 아래 · 기술의 좋은 예): " + JSON.stringify(d0).slice(0, 300));
  ok(d0.chat === 2 && d0.paste, "기술 화면 대화로 넘기기 단추: " + d0.chat);
  ok(await wide7(), "기술 화면 가로 넘침");
  await openPeek();
  ok(await ev(`/hm-r 예시 말/.test(document.querySelector("details.peek7").textContent)`), "기술의 예문 누락");
  await ev(`document.querySelector("details.peek7").open = false; true`); await sleep(100);
  await ev(`render(); true`); await sleep(100);
  ok(await ev(`!document.querySelector("details.peek7").open`), "접은 답이 다시 열림");
  /* ② 상황(새 문제 — 예전엔 풀기 전에 잠김) — 펼치면 이 상황의 답 · 해설, 그 뒤 낸 답은 도움(답 봄) */
  await ev(`location.hash = "#a/sit/p2/bl-p"; true`); await waitFor(`route().sit === "p2" && document.querySelector("details.peek7")`, 6000, "상황 답 보기 칸");
  ok(await ev(`!document.querySelector("details.peek7").open && !peekSet()["s:p2"]`), "안 눌렀는데 펼쳐짐");
  await openPeek();
  const t2 = await ev(`document.querySelector("details.peek7").textContent`);
  ok(/자세 좋은 답 둘/.test(t2) && /자세 해설 둘/.test(t2) && /자세 아쉬운 답 둘/.test(t2), "상황의 최적의 답 · 해설이 안 보임: " + t2.slice(0, 200));
  ok((await ev(`lsGet("br.v7peek", {})["s:p2"]`)) === 1, "펼친 기록이 안 남음");
  await ev(`render(); true`); await sleep(120); ok(await ev(`document.querySelector("details.peek7").open`), "다시 그리니 닫힘");
  await ans7("#v7-say", "반가워요, 편하게 앉으세요", "어깨를 내리고 몸을 상대 쪽으로"); await click("[data-v7ans]");
  await waitFor(`Object.values(PLAYS).some(p => p.sit === "p2" && (p.turns[0] || { tries: [] }).tries.some(t => t.sc))`, 8000, "p2 채점");
  const h2 = await ev(`(() => { const p = Object.values(PLAYS).find(p => p.sit === "p2"); return { help: p.help, helped: helped(p), seen: seenAns("p2"), left: lsGet("br.v7peek", {})["s:p2"] || 0 }; })()`);
  ok(h2.help.includes("답 봄") && h2.helped && h2.seen && !h2.left, "답을 보고 낸 답이 도움으로 안 남음: " + JSON.stringify(h2));
  ok((await server_("br.play/" + await ev(`Object.values(PLAYS).find(p => p.sit === "p2").id`))).help.includes("답 봄"), "서버 기록에 답 봄 없음");
  /* 안 펼치고 낸 답은 혼자 */
  await direct7("p3", "bl-p", "오늘 날씨 좋죠", "어깨 힘을 풀고 상대 쪽으로");
  ok(await ev(`(() => { const p = Object.values(PLAYS).find(p => p.sit === "p3"); return !helped(p) && !(p.help || []).length; })()`), "안 봤는데 도움으로 남음");
  /* ③ 연습 화면 — 답 내기 전에 펼치면 그 연습에 답 봄 · 대화 칸도 */
  const pid = await ev(`(() => { Object.values(PLAYS).forEach(p => { if (p.state === "scored") finishLocal(p); }); const p = startSit("a", "m1", "check", { wid: "so-a" }); location.hash = "#a/p/" + p.id; return p.id; })()`);
  await waitFor(`route().pid === "${pid}" && document.getElementById("v3-say") && document.querySelector("details.peek7")`, 6000, "연습 화면 답 보기 칸");
  ok(await ev(`!(PLAYS["${pid}"].help || []).length && !!document.querySelector(".chat7 [data-v7chat]")`), "연습 화면 — 열기 전 도움 · 대화 칸");
  await openPeek(); await waitFor(`(PLAYS["${pid}"].help || []).includes("답 봄")`, 3000, "연습 화면 답 봄 기록");
  ok(/첫기술 좋은 답/.test(await ev(`document.querySelector("details.peek7").textContent`)), "연습 화면 최적의 답 없음");
  ok((await server_("br.play/" + pid)).help.join() === "답 봄", "연습 답 봄이 서버에 안 남음");
  /* ④ 모의고사 문제 — 답 보기는 있고(본 문제는 도움) 대화로 따로 연습할 수 있다 */
  await ev(`location.hash = "#a/mock"; true`); await waitFor(`document.querySelector("[data-v7mock]")`, 6000, "모의고사 버튼");
  await click("[data-v7mock]"); await waitFor(`route().sub === "mock" && route().id7 && document.getElementById("m7-say")`, 6000, "모의 첫 문제");
  const mq = await ev(`(() => { const m = MOCKS[route().id7]; return { id: m.id, sit: m.qs[0].sit, n: m.qs.length, peek: !!document.querySelector("details.peek7"), chat: !!document.querySelector(".chat7"), k: (document.querySelector("details.peek7") || { dataset: {} }).dataset.v7peek }; })()`);
  ok(mq.peek && mq.chat && mq.k === "s:" + mq.sit, "모의 문제 답 보기 칸: " + JSON.stringify(mq));
  await openPeek(); await ans7("#m7-say", "그거 완전 영화 소품이네", "영화 소품 보듯 몸을 상대 쪽으로"); await click("[data-v7mans]");
  await waitFor(`MOCKS["${mq.id}"].qs[0].pid && PLAYS[MOCKS["${mq.id}"].qs[0].pid].state === "done"`, 8000, "모의 1번 끝");
  ok(await ev(`(PLAYS[MOCKS["${mq.id}"].qs[0].pid].help || []).includes("답 봄")`), "모의고사에서 답 보고 낸 답이 도움으로 안 남음");
  if (mq.n > 1) { await waitFor(`document.getElementById("m7-say") && !document.querySelector("details.peek7[open]")`, 6000, "모의 2번(닫힘)");
    await ans7("#m7-say", "그거 완전 영화 소품이네", "영화 소품 보듯 몸을 상대 쪽으로"); await click("[data-v7mans]");
    await waitFor(`MOCKS["${mq.id}"].qs[1].pid && PLAYS[MOCKS["${mq.id}"].qs[1].pid].state === "done"`, 8000, "모의 2번 끝");
    ok(await ev(`!(PLAYS[MOCKS["${mq.id}"].qs[1].pid].help || []).length`), "모의 2번은 안 봤는데 도움"); }
  /* ⑤ 대화로 넘기기 — Claude · ChatGPT, 같은 훈련문, 내가 쓰던 답은 안 넣음 */
  await ev(`location.hash = "#a/sit/m2/so-a"; true`); await waitFor(`route().sit === "m2" && document.querySelector(".chat7 [data-v7chat='claude']")`, 6000, "상황 대화 칸");
  await openPeek(); await clip7(); await ans7("#v7-say", "쓰다 만 내 답 문장");
  const go = k => ev(`(() => { let u = ""; const o = window.open; window.open = a => { u = a; return { opener: 1 }; }; document.querySelector('.chat7 [data-v7chat="${k}"]').click(); window.open = o; return u; })()`);
  ok((await go("claude")) === "https://claude.ai/new", "Claude 주소"); await waitFor(`voiceList().length === 1`, 3000, "훈련문 생김"); await sleep(200);
  const vx = (await ev(`voiceList()`))[0];
  ok(vx.sit === "m2" && vx.wsel === "so-a" && vx.md.includes("m2 맥락") && vx.md.includes("m2 첫 말") && vx.md.includes("=== 큰바위 결산 " + vx.code + " ===") && vx.md.includes("카톡 대화처럼"), "훈련문에 이 상황이 없음");
  ok(!vx.md.includes("쓰다 만 내 답") && (await ev(`window.__CP`)) === vx.md && /Claude 새 대화/.test(await toastText()), "복사한 글 · 안내: " + await toastText());
  ok((await ev(`document.getElementById("v7-say").value`)) === "쓰다 만 내 답 문장" && (await ev(`location.hash`)) === "#a/sit/m2/so-a", "넘기니 쓰던 글 · 화면이 바뀜");
  ok(await ev(`document.querySelector(".chat7").textContent.includes(${JSON.stringify(vx.code)})`), "보낸 훈련문 번호 안내 없음");
  ok((await go("gpt")) === "https://chatgpt.com/" && (await ev(`voiceList().length`)) === 1, "ChatGPT 로 다시 넘기니 훈련문이 늘거나 주소가 다름");
  /* ⑥ 결산 붙여넣기 → 바로 채점 */
  await clip7(vx.md); await click(".chat7 [data-v7paste]"); await sleep(200);
  ok(/양식/.test(await toastText()) && !(await reqs(`/음성 결산 다시 채점/`)).length, "훈련문을 결산으로 채점");
  ok(await ev(`!!parseVoice(${JSON.stringify(settle7(vx.code) + "\n" + settle7(vx.code))}).err`), "여러 결산을 구분 못함");
  await clip7(settle7("BR-ZZZZ9")); await click(".chat7 [data-v7paste]"); await sleep(250);
  ok(/훈련문이 이 앱에 없어요/.test(await toastText()) && !(await ev(`VOICES["${vx.id}"].imports.length`)), "모르는 번호 결산을 받음: " + await toastText());
  await clip7(""); await click(".chat7 [data-v7paste]"); await sleep(250);
  ok(/복사한 글이 없어요/.test(await toastText()) && (await ev(`location.hash`)) === "#a/voice/" + vx.id, "빈 클립보드 안내 · 직접 붙여 넣는 화면: " + await ev(`location.hash`));
  await ev(`location.hash = "#a/sit/m2/so-a"; true`); await waitFor(`document.querySelector(".chat7 [data-v7paste]")`, 4000, "상황으로");
  await clip7("__deny"); await click(".chat7 [data-v7paste]"); await sleep(250); ok(/붙여넣기가 막혔어요/.test(await toastText()), "막힌 붙여넣기 안내");
  await ev(`location.hash = "#a/sit/m2/so-a"; true`); await waitFor(`document.querySelector(".chat7 [data-v7paste]")`, 4000, "상황으로");
  await clip7(settle7(vx.code)); await click(".chat7 [data-v7paste]");
  await waitFor(`(VOICES["${vx.id}"].imports || []).length === 1`, 8000, "바로 채점");
  const im = await ev(`VOICES["${vx.id}"].imports[0]`);
  ok(im.sc && im.sc.max > 0 && im.turns[0].me === "오 그거 어디서 봤어요?" && (await ev(`location.hash`)) === "#a/voice/" + vx.id, "바로 채점 결과 · 화면: " + JSON.stringify(im.sc).slice(0, 120));
  ok(im.sawAnswer && await ev(`voiceHelped(VOICES["${vx.id}"].imports[0]) && voiceHelped({turns:[{help:"코치"}]})`), "대화 도움 표시 누락");
  ok(await ev(`(() => { const a = {}, b = {sawAnswer:true}, p = {turns:[a,b],help:[PEEK]}; return !turnHelped(p,a) && turnHelped(p,b); })()`), "두 번째 턴에서 본 답이 앞 점수에 섞임");
  const rq = (await reqs(`/음성 결산 다시 채점/`)).slice(-1)[0]; ok(rq && !rq.includes("100점"), "바깥 글의 점수가 채점에 들어감");
  /* 같은 결산 또 → 막음 */
  await click("[data-v7paste]"); await sleep(300);
  ok((await ev(`VOICES["${vx.id}"].imports.length`)) === 1, "같은 결산을 두 번 받음");
  /* 끝 줄 없는 결산 → 미리 보기에서 멈춤 (새 훈련문 — 이미 받은 것과 다른 번호) */
  await ev(`location.hash = "#a/sit/m2/so-a"; true`); await waitFor(`document.querySelector(".chat7 [data-v7chat='gpt']")`, 4000, "상황으로");
  await clip7(); await go("gpt"); await waitFor(`voiceList().length === 2`, 3000, "새 훈련문(받은 것은 다시 안 씀)");
  const vy = await ev(`voiceList().find(y => !(y.imports || []).length)`);
  ok(vy.code !== vx.code, "새 훈련문 번호가 같음");
  await clip7(settle7(vy.code, false)); await click(".chat7 [data-v7paste]"); await waitFor(`document.querySelector("[data-v3vscore]")`, 4000, "미리 보기");
  ok(!(await ev(`VOICES["${vy.id}"].imports.length`)) && !(await ev(`!!VOICES["${vy.id}"].pend`)) && /끝 ===」 줄이 없어요/.test(await ev(`document.getElementById("view").textContent`)), "끝 줄 없는 결산을 바로 채점함");
  await click("[data-v3vcancel]"); await waitFor('document.getElementById("v3-vin")', 4000, "직접 고치기");
  await setVal("#v3-vin", settle7(vy.code).replace("오 그거 어디서 봤어요?", "직접 수정한 말"));
  await clip7(settle7(vy.code).replace("오 그거 어디서 봤어요?", "보내지 않을 원문"));
  await click("[data-v7paste]"); await waitFor(`VOICES["${vy.id}"].imports.length === 1`, 8000, "편집본 채점");
  ok(await ev(`VOICES["${vy.id}"].imports[0].turns[0].me === "직접 수정한 말"`), "고친 글 대신 원문을 보냄");
  /* ⑦ 종합시험(이야기) 화면엔 답 보기 · 대화 칸이 없다 — 코드로 확인 */
  ok(await ev(`(() => { const p = { ...PLAYS["${pid}"], state: "turn", exam: true }; return !/data-v7peek|data-v7chat|data-v7paste/.test(answerBox("b", p, p.turns[0])); })()`), "종합시험에 답이나 대화 노출");
  noErrors();
});

await test(73, "「💡 최적의 답 보기」 문제 바로 아래 한 번 누르기 · 「🔄 다른 답」(맥 · 상황 · 기술 · 지금 턴 · 이미 본 답) · 원래/다른 답 다시 보기 · 문제/턴끼리 안 섞임 · 겹침 · 늦은 답 · 실패 · 쓰던 글 · 교과서 따로 · 320px", async () => {
  const alt = (o, ms = 300) => ev(`(() => { localStorage.setItem("__ai_delay", "${ms}"); ${o == null ? `localStorage.removeItem("__alt")` : `localStorage.setItem("__alt", ${JSON.stringify(typeof o === "string" ? o : JSON.stringify(o))})`}; return true; })()`);
  const box = () => ev(`(() => { const b = document.querySelector("details.peek7 [data-v7altbox]"); return b ? { t: b.textContent, tabs: [...b.querySelectorAll("[data-v7altgo]")].map(x => x.textContent + (x.classList.contains("on") ? "*" : "")), busy: !!b.querySelector('[data-v7alt][aria-disabled="true"]') } : null; })()`);
  await fresh6({ hash: "#a/sit/p2/bl-p" }); await waitFor(`document.querySelector("details.peek7") && document.getElementById("v7-say")`, 8000, "상황 화면");
  /* 문제 바로 아래 · 눈에 띄는 한 번 누르기 · 교과서는 따로 */
  const L = await ev(`(() => { const d = document.querySelector("details.peek7"), s = d.querySelector("summary"), R = e => e.getBoundingClientRect(); return { open: d.open, txt: s.textContent, h: R(s).height, near: R(document.getElementById("v7-say")).top - R(d).bottom, top: R(s).bottom - R(document.getElementById("tabbar")).top, say4: R(d).top - R(document.querySelector(".say4")).bottom, book: !!document.querySelector(".peek7w details.peek7b"), bookIn: !!d.querySelector(".peek7b,.bk-doc") }; })()`);
  ok(!L.open && /최적의 답 보기/.test(L.txt) && !/접기/.test(await ev(`document.querySelector("details.peek7 summary").innerText`)) && L.h >= 44 && L.near >= 0 && L.say4 >= 0 && L.top <= 0 && L.book && !L.bookIn, "답 보기 단추 자리 · 크기 · 교과서 분리: " + JSON.stringify(L));
  await click("details.peek7b summary"); await sleep(150);
  ok(await ev(`!!document.querySelector("details.peek7b[open] .bk-doc, details.peek7b[open] ol") && !peekSet()["s:p2"]`), "교과서를 펼쳤더니 내용이 없거나 답 봄으로 셈");
  await click("details.peek7 summary"); await waitFor(`document.querySelector("details.peek7[open] [data-v7altbox]")`, 3000, "한 번 눌러 답");
  ok(/자세 좋은 답 둘/.test((await box()).t) && (await ev(`peekSet()["s:p2"]`)) === 1, "누르자마자 원래 답 · 답 봄");
  /* 다른 답 — 기다리는 동안 쓰던 글 · 두 번 눌러도 한 번 */
  await ans7("#v7-say", "쓰던 내 답"); await alt({ good: "다른 답 가", why: "이유 가" }, 700);
  await click("details.peek7 [data-v7alt]"); await sleep(80); await click("details.peek7 [data-v7alt]");
  ok((await box()).busy && /만드는 중/.test((await box()).t), "만드는 중 표시");
  await ev(`(() => { const t = document.getElementById("v7-say"); t.focus(); t.value += " 계속"; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await waitFor(`/다른 답 가/.test(document.querySelector("details.peek7 [data-v7altbox]").textContent)`, 6000, "다른 답 받음");
  ok((await reqs(`/다른답/`)).length === 1, "두 번 눌러 두 번 요청: " + (await reqs(`/다른답/`)).length);
  const pr = (await reqs(`/다른답/`))[0];
  ok(/p2 맥락/.test(pr) || /무슨 일: \S/.test(pr), "요청에 상황 없음"); ok(/자세 — 힘 빼고/.test(pr) && /\[이미 본 답[^\]]*\]\n- 자세 좋은 답 둘/.test(pr) && /\[지금 턴\]\n상대: \S/.test(pr), "요청에 기술 · 이미 본 답 · 지금 턴: " + pr.slice(0, 600));
  ok((await ev(`document.getElementById("v7-say").value`)) === "쓰던 내 답 계속" && (await ev(`document.activeElement.id`)) === "v7-say", "답을 받으며 쓰던 글 · 커서가 바뀜");
  await ev(`document.querySelector("details.peek7 [data-v7alt]").focus(); true`); await alt({ good: "다른 답 가", why: "이유 가" }, 300); await click("details.peek7 [data-v7alt]"); await sleep(60);
  ok(await ev(`document.activeElement.matches("[data-v7alt]")`), "만드는 중에 단추 포커스가 사라짐");
  ok(JSON.stringify((await box()).tabs) === JSON.stringify(["원래 답", "다른 답 1*"]), "다시 보기 칩: " + JSON.stringify((await box()).tabs));
  /* 겹친 답 · 형식 틀림 → 안 늘고 안내 */
  await click("details.peek7 [data-v7alt]"); await waitFor(`!document.querySelector('details.peek7 [data-v7alt][aria-disabled="true"]')`, 4000, "겹친 답");
  ok(/이미 본 답과 같은/.test((await box()).t) && (await box()).tabs.length === 2, "같은 답을 또 넣음");
  await alt("{}"); await click("details.peek7 [data-v7alt]"); await waitFor(`!document.querySelector('details.peek7 [data-v7alt][aria-disabled="true"]')`, 4000, "형식 틀림");
  ok(/형식이 아니에요/.test((await box()).t) && (await box()).tabs.length === 2, "형식 틀린 답 안내");
  await alt({ good: "다른 답 나", why: "이유 나" }); await click("details.peek7 [data-v7alt]"); await waitFor(`/다른 답 나/.test(document.querySelector("details.peek7 [data-v7altbox]").textContent)`, 4000, "둘째 다른 답");
  ok(/- 다른 답 가/.test((await reqs(`/다른답/`)).slice(-1)[0]), "이미 받은 다른 답을 요청에 안 알림");
  /* 원래 답으로 돌아가기 · 다시 그려도 그대로 */
  await ev(`document.querySelector('details.peek7 [data-v7altgo="-1"]').focus(); true`); await click('details.peek7 [data-v7altgo="-1"]'); await sleep(80);
  ok(await ev(`document.activeElement.dataset.v7altgo === "-1" && document.activeElement.getAttribute("aria-pressed") === "true"`), "원래 답 다시 고른 뒤 키보드 포커스가 사라짐");
  ok(/자세 좋은 답 둘/.test((await box()).t) && !/다른 답 나/.test((await box()).t), "원래 답으로 못 돌아감");
  await ev(`render(); true`); await sleep(150);
  ok(await ev(`document.querySelector("details.peek7").open`) && (await box()).tabs.join() === "원래 답*,다른 답 1,다른 답 2", "다시 그리니 닫히거나 받은 답이 사라짐: " + (await box()).tabs);
  await click('details.peek7 [data-v7altgo="0"]'); await sleep(80); ok(/다른 답 가/.test((await box()).t), "다른 답 1 다시 보기");
  /* 다른 문제 — 안 섞임 · 늦게 온 답은 제 문제로 */
  await ev(`location.hash = "#a/sit/p3/bl-p"; true`); await waitFor(`route().sit === "p3" && document.querySelector("details.peek7")`, 6000, "p3");
  await click("details.peek7 summary"); await waitFor(`document.querySelector("details.peek7[open] [data-v7altbox]")`, 3000, "p3 답");
  ok(!(await box()).tabs.length && /자세 좋은 답 셋/.test((await box()).t) && !/다른 답 가/.test((await box()).t), "다른 문제 답이 섞임");
  await alt({ good: "셋 다른 답", why: "w" }, 900); await click("details.peek7 [data-v7alt]"); await sleep(60);
  await ev(`location.hash = "#a/sit/p2/bl-p"; true`); await waitFor(`route().sit === "p2" && document.querySelector("details.peek7")`, 6000, "p2 로 돌아옴");
  await click("details.peek7 summary"); await waitFor(`document.querySelector("details.peek7[open] [data-v7altbox]")`, 3000, "p2 다시 펼침");
  await sleep(1300);
  ok(!/셋 다른 답/.test((await box()).t) && (await box()).tabs.length === 3, "늦게 온 p3 답이 p2 에 섞임");
  const st = await ev(`lsGet("br.v7alt", {})`);
  ok((st["s:p3|bl-p|0"] || { list: [] }).list.map(z => z.good).join() === "셋 다른 답" && st["s:p2|bl-p|0"].list.length === 2, "제 문제에 안 남음: " + JSON.stringify(st).slice(0, 300));
  ok(await wide7(), "가로 넘침");
  await P.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 700, deviceScaleFactor: 1, mobile: true }); await sleep(150);
  ok(await wide7(), "320px 가로 넘침");
  await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  /* 연습 화면 — 턴마다 따로 · 지금 턴이 요청에 · 답 전에 누르면 답 봄 */
  const pid = await ev(`(() => { const p = startSit("a", "m1", "check", { wid: "so-a" }); location.hash = "#a/p/" + p.id; return p.id; })()`);
  await waitFor(`route().pid === "${pid}" && document.getElementById("v3-say") && document.querySelector("details.peek7")`, 6000, "연습 화면");
  await click("details.peek7 summary"); await waitFor(`document.querySelector("details.peek7[open] [data-v7altbox]")`, 3000, "연습 답");
  await alt({ good: "연습 다른 답", why: "w" }); await click("details.peek7 [data-v7alt]"); await waitFor(`/연습 다른 답/.test(document.querySelector("details.peek7 [data-v7altbox]").textContent)`, 4000, "연습 다른 답");
  ok(await ev(`(PLAYS["${pid}"].help || []).includes("답 봄") && !!lsGet("br.v7alt", {})["p:${pid}|so-a|1"]`), "연습 — 답 봄 · 턴 칸");
  { const rq = (await reqs(`/다른답/`)).slice(-1)[0], say = await ev(`(PLAYS["${pid}"].turns[0].them || {}).say || ""`);
    ok(say && rq.includes("[지금 턴]\n상대: " + say), "연습 지금 턴 상대 말이 요청에 없음: " + say + " / " + rq.slice(0, 500)); }
  ok(await ev(`(() => { const p = { id: "zz", sit: "m1", turns: [{ them: { say: "상대 하나", action: "웃음" }, tries: [{ say: "내 말 하나", body: "끄덕" }] }, { them: { say: "상대 둘" }, tries: [] }], scene: { rel: "친구" } };
    const r = altPrompt({ x: sitOf("m1"), p, wid: "so-a", n: 2 }, "p:zz|so-a|2"); return r.includes("동욱: 내 말 하나 (행동: 끄덕)") && r.includes("상대: 상대 하나 (웃음)") && r.includes("[지금 턴]\\n상대: 상대 둘") && r.includes("관계: 친구") && !/undefined/.test(r); })()`), "이어지는 턴 — 앞 턴 내 말 · 행동 · 지금 턴이 요청에 없음");
  /* 종합시험엔 다른 답도 없음 */
  ok(await ev(`(() => { const p = { ...PLAYS["${pid}"], state: "turn", exam: true }; return !/data-v7alt|data-v7peek|peek7b/.test(answerBox("b", p, p.turns[0])); })()`), "종합시험에 답 · 다른 답 노출");
  await alt(null);
  noErrors();
});

if (process.env.BR_REAL_V3 && process.env.BR_REAL_SIT && process.env.BR_REAL_BOOK) await test(72, "실제 자료 — 상황별 답 · 기술별 교과서 · 대화 버튼 · 모의고사 320px", async () => {
  const seed = {};
  for (const key of ["V3", "SIT", "BOOK"]) seed["br.data/" + key.toLowerCase()] = JSON.parse(readFileSync(process.env["BR_REAL_" + key], "utf8"));
  await fresh({ seed, hash: "#a/sit/ns-l1/hm-rename" });
  await waitFor('SITD && BOOK && document.querySelector(".peek7")', 8000, "실제 문제");
  const coverage = await ev(`(() => {
    const L = sitAll().filter(x => !x.der), missing = []; let pairs = 0;
    for (const x of L) for (const wid of x.skills) {
      const html = peekContents("a", x, null, wid);
      const T = teachBody("a", wid);
      if (!x.good || !html.includes(esc(x.good)) || !T || !T.html.includes('href="#a/book/')) missing.push([x.id, wid]);
      pairs++;
    }
    return { count: L.length, pairs, missing };
  })()`);
  console.log("    답과 교과서", coverage.count, coverage.pairs, "누락", coverage.missing.length);
  ok(coverage.count && !coverage.missing.length, "상황·기술 " + JSON.stringify(coverage.missing.slice(0, 5)));
  /* 첫 화면(390×844)에서 답 단추가 상대 말 바로 다음 · 입력 칸 위 — 도서관 문제 포함 */
  await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const lib = await ev(`(() => { const x = sitAll().find(y => !y.der && y.opening && /도서관/.test((y.title || "") + (y.context || ""))) || sitOf("ns-l1"); return [x.id, x.skills.find(wikiOf)]; })()`);
  for (const h of [`#a/sit/${lib[0]}/${lib[1]}`, `#a/dir/${lib[1]}`]) {
    await ev(`location.hash = ${JSON.stringify(h)}; true`); await waitFor(`document.querySelector("details.peek7") && document.getElementById("v7-say")`, 6000, "실제 " + h); await ev(`window.scrollTo(0, 0); true`); await sleep(150);
    const pos = await ev(`(() => { const s = document.querySelector("details.peek7 > summary").getBoundingClientRect(), t = document.getElementById("v7-say").getBoundingClientRect(); return { s: Math.round(s.bottom), t: Math.round(t.top), tab: Math.round(document.getElementById("tabbar").getBoundingClientRect().top) }; })()`);
    console.log("    첫 화면", h, JSON.stringify(pos));
    if (h.includes("/sit/")) ok(pos.s <= Math.min(844, pos.tab) && pos.s <= pos.t, "답 단추가 첫 화면 밖이거나 입력 칸 아래: " + h + " " + JSON.stringify(pos));
    else ok(pos.s <= pos.t, "기술 화면 답 단추가 입력 칸 아래: " + JSON.stringify(pos));
  }
  /* 맨 위(scrollY 0)에서 아래쪽 답 단추를 진짜 눌러 열기 — 답 · 다른 답 단추가 하단 메뉴 위에 보임 · 접으면 위치 그대로 */
  for (const h of [`#a/sit/${lib[0]}/${lib[1]}`, `#a/dir/${lib[1]}`]) {
    await ev(`location.hash = ${JSON.stringify(h)}; true`); await waitFor(`document.querySelector("details.peek7") && document.getElementById("v7-say")`, 6000, "직접 열기 " + h); await ev(`window.scrollTo(0, 0); document.querySelector("details.peek7").open = false; true`); await sleep(200);
    const c0 = await ev(`(() => { const r = document.querySelector("details.peek7 > summary").getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; })()`);
    if (c0[1] > 0 && c0[1] < 844) for (const type of ["mousePressed", "mouseReleased"]) await P.send("Input.dispatchMouseEvent", { type, x: c0[0], y: c0[1], button: "left", clickCount: 1 });
    else await click("details.peek7 > summary");
    await waitFor(`document.querySelector("details.peek7[open] .exg")`, 3000, "직접 연 답"); await sleep(250);
    const v = await ev(`(() => { const R = e => e.getBoundingClientRect(), t = document.getElementById("tabbar"), hd = document.querySelector("header"), tr = R(t), floor = tr.top > 400 ? tr.top : innerHeight, ceil = hd && getComputedStyle(hd).position !== "static" && R(hd).top <= 1 ? R(hd).bottom : 0, s = R(document.querySelector("details.peek7 > summary")), b = R(document.querySelector("details.peek7 [data-v7alt]")), e = R(document.querySelector("details.peek7 .exg")); return { y: scrollY, ex: Math.round(e.bottom), b: Math.round(b.bottom), floor: Math.round(floor), st: Math.round(s.top), ceil: Math.round(ceil), txt: document.querySelector("details.peek7 > summary").innerText }; })()`);
    console.log("    직접 열기", h, JSON.stringify(v));
    ok(v.b <= v.floor && v.ex <= v.floor && v.st >= v.ceil && /최적의 답 접기/.test(v.txt) && !/보기|· 접기/.test(v.txt), "직접 열었더니 답 · 다른 답 단추가 가려짐: " + h + " " + JSON.stringify(v));
    await ev(`window.scrollTo(0, 0); true`); await ev(`render(); true`); await sleep(250);
    ok(await ev(`scrollY === 0 && document.querySelector("details.peek7").open`), "다시 그리기에서 위치가 움직임: " + h);
  }
  for (const width of [320, 390, 1280]) {
    await P.send("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: width < 700 });
    await ev(`(() => { const x = sitOf("ns-l1"); document.getElementById("view").innerHTML = mockQ("a", {id:"test",qs:[{}]}, {i:0, sit:x.id, wid:x.skills[0], area:sitArea(x)}); })()`);
    await click(".peek7 summary");
    await waitFor('document.querySelector(".peek7 .exg")', 3000, "실제 답 열기");
    await click(".peek7b summary"); await waitFor(`document.querySelector(".peek7b a[href^='#a/book/']")`, 3000, "교과서 따로 열기");
    ok(await ev(`!!document.querySelector(".peek7 [data-v7alt]") && document.querySelectorAll(".chat7 [data-v7chat]").length === 2 && !!document.querySelector(".chat7 [data-v7paste]")`), "교과서 · 대화 단추");
    ok(await wide7(), "펼친 뒤 가로 넘침 " + width);
  }
  noErrors();
});

await test(74, "좋은 답 ★ — 원래 예문 · 기술 예문 여럿 · 다른 답 하나하나 · 해제 · ★ 내 것 맨 위 모아 보기(상대 말 · 기술 · 이유 · 다시 열기) · 답마다 br.fav/g_<키> · main 안 덮음 · 읽기 전 안 씀 · 중복 · 상황별 · 연속 클릭 · 실패 뒤 다시 올림 · 해설 별 · 시험 잠금 · 초안 유지 · 320px", async () => {
  const goods = () => ev(`Object.entries(window.__fakeDocs()).filter(([k, d]) => k.startsWith("br.fav/g_") && d.data && !d.data.off).map(([k, d]) => d.data)`);
  const star = i => `details.peek7 [data-v7good="${i}"]`, pressed = i => ev(`(document.querySelector(${JSON.stringify(star(i))}) || {}).getAttribute?.("aria-pressed")`);
  const drained = () => waitFor(`!Object.keys(JSON.parse(localStorage.getItem("br.queue") || "{}")).some(k => k.startsWith("br.fav/"))`, 9000, "★ 서버에 올라감");
  const MAIN = { ids: { "dir:bl-p": "2026-12-01T00:00:00Z", "sit:p2/bl-p": "2026-12-02T00:00:00Z" } };
  await fresh6({ hash: "#a/sit/p2/bl-p", seed: { "br.fav/main": MAIN } });
  await waitFor(`document.querySelector("details.peek7") && document.getElementById("v7-say") && LIVE.fav && LIVE.good`, 8000, "상황 화면");
  await ans7("#v7-say", "쓰던 초안");
  await click("details.peek7 summary"); await waitFor(`document.querySelector(${JSON.stringify(star("o0"))})`, 3000, "원래 답 별");
  /* 서버를 읽기 전엔 안 씀 */
  await ev(`LIVE.good = false; true`); await click(star("o0")); await sleep(150);
  ok(!(await goods()).length && /아직 못 읽었/.test(await toastText()) && (await pressed("o0")) === "false", "읽기 전에 저장함");
  await ev(`LIVE.good = true; true`);
  /* 원래 예문 ★ — 별 · 초안 · 펼침 유지, 본문 그대로 */
  await click(star("o0")); await drained();
  let G = await goods();
  ok(G.length === 1 && G[0].text === "자세 좋은 답 둘" && G[0].sit === "p2" && G[0].wid === "bl-p" && G[0].turn === 1 && G[0].them === "p2 첫 말" && G[0].src === "orig" && G[0].why === "자세 해설 둘" && G[0].title === "p2 제목", "원래 예문 저장 내용: " + JSON.stringify(G));
  ok((await pressed("o0")) === "true" && (await ev(`document.getElementById("v7-say").value`)) === "쓰던 초안" && (await ev(`document.querySelector("details.peek7").open`)), "별 누른 뒤 별 · 초안 · 펼침이 사라짐");
  ok(JSON.stringify((await server_("br.fav/main")).ids) === JSON.stringify(MAIN.ids), "기존 ★ (br.fav/main)이 바뀜");
  await ev(`render(); true`); await sleep(150);
  ok((await pressed("o0")) === "true" && (await ev(`document.getElementById("v7-say").value`)) === "쓰던 초안", "다시 그린 뒤 별 · 초안이 사라짐");
  /* 다른 답 두 개 — 하나하나 따로 · 칩에 ★ */
  for (const [g, w] of [["다른 답 가", "이유 가"], ["다른 답 나", "이유 나"]]) {
    await ev(`localStorage.setItem("__ai_delay", "100"); localStorage.setItem("__alt", ${JSON.stringify(JSON.stringify({ good: g, why: w }))}); true`);
    await click("details.peek7 [data-v7alt]"); await waitFor(`document.querySelector("details.peek7 [data-v7altbox]").textContent.includes(${JSON.stringify(g)})`, 4000, g);
  }
  ok((await pressed("a1")) === "false", "새 다른 답이 이미 ★");
  await click(star("a1")); await click('details.peek7 [data-v7altgo="0"]'); await sleep(60); await click(star("a0")); await drained();
  G = await goods();
  ok(G.length === 3 && G.filter(g => g.src === "alt").map(g => g.text).sort().join() === "다른 답 가,다른 답 나" && G.find(g => g.text === "다른 답 나").why === "이유 나", "다른 답 각각 저장: " + JSON.stringify(G.map(g => g.text)));
  ok(JSON.stringify(await ev(`[...document.querySelectorAll("details.peek7 [data-v7altgo]")].map(b => b.textContent)`)) === JSON.stringify(["원래 답", "다른 답 1 ★", "다른 답 2 ★"]), "칩에 ★ 표시");
  /* 연속 클릭 — 마지막 상태만 서버에 */
  await ev(`localStorage.setItem("__lat", "250"); true`);
  for (let i = 0; i < 3; i++) await click(star("a0"));
  await ev(`localStorage.removeItem("__lat"); true`); await drained();
  ok((await pressed("a0")) === "false" && !(await goods()).some(g => g.text === "다른 답 가") && (await server_(`br.fav/g_${await ev(`goodKey(goodCtx(sitOf("p2"), null, "bl-p", 0), "다른 답 가")`)}`)).off === true, "세 번 눌렀는데 빠지지 않음 · 빼면 본문 없는 표시");
  await click(star("a0")); await drained();
  /* 쓰기 실패 — 이 기기 줄에 남고 다시 올림 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "br.fav/g_" })); true`); await click(star("a0")); await sleep(300);
  ok(Object.keys(await queue_()).some(k => k.startsWith("br.fav/g_")) && (await pressed("a0")) === "false" && (await goods()).some(g => g.text === "다른 답 가"), "실패한 해제가 줄에 없음");
  await ev(`localStorage.removeItem("__fail"); flush(); true`); await drained();
  ok(!(await goods()).some(g => g.text === "다른 답 가"), "실패 뒤 다시 올리지 않음");
  await click(star("a0")); await drained();
  /* br.v7alt 가 지워져도 · 다른 기기(서버만) 로도 남음 — ★ 내 것 맨 위 */
  await ev(`localStorage.removeItem("br.v7alt"); true`);
  await fresh6({ hash: "#a/fav", seed: Object.assign({ "br.fav/main": MAIN }, Object.fromEntries(Object.entries(await ev(`Object.fromEntries(Object.entries(window.__fakeDocs()).filter(([k]) => k.startsWith("br.fav/g_")).map(([k, d]) => [k, d.data]))`)))) });
  await waitFor(`LIVE.good && document.querySelector(".good7li")`, 8000, "좋은 답 모아 보기");
  const F = await ev(`(() => { const s = [...document.querySelectorAll("#view section.card")]; return { first: s[0].querySelector("h3").textContent, rows: [...s[0].querySelectorAll(".good7li")].map(r => ({ t: r.textContent, h: (r.querySelector("a.btn") || {}).getAttribute?.("href") })), dirs: s[1].querySelectorAll(".li").length, sits: s[2].querySelectorAll(".li").length }; })()`);
  ok(/좋은 답/.test(F.first) && F.rows.length === 3 && F.rows.every(r => r.h === "#a/sit/p2/bl-p" && /p2 제목/.test(r.t) && /p2 첫 말/.test(r.t) && /자세/.test(r.t)) && F.rows.some(r => /AI 다른 답/.test(r.t) && /이유 가/.test(r.t)) && F.rows.some(r => /원래 예문/.test(r.t)) && F.dirs === 1 && F.sits === 1, "모아 보기: " + JSON.stringify(F));
  await ev(`location.hash = "#b/gym"; true`); await waitFor(`document.querySelector('.q7[href="#b/fav"]')`, 4000, "B 훈련장");   /* 8판 — A 는 아래 「내 것」 탭, 개수 칸은 B 훈련장에 그대로 */
  ok(/5개/.test(await ev(`document.querySelector('.q7[href="#b/fav"]').textContent`)) && /좋은 답 3/.test(await ev(`document.querySelector('.q7[href="#b/fav"]').textContent`)), "★ 내 것 개수 합산");
  /* 모아 보기에서 해제 · 다시 열기 */
  await ev(`location.hash = "#a/fav"; true`); await waitFor(`document.querySelector("[data-v7goodrm]")`, 4000, "해제 단추");
  await click("[data-v7goodrm]"); await drained(); await sleep(150);
  ok((await goods()).length === 2 && (await ev(`document.querySelectorAll(".good7li").length`)) === 2 && JSON.stringify((await server_("br.fav/main")).ids) === JSON.stringify(MAIN.ids), "모아 보기에서 해제 · main 그대로");
  await click(".good7li a.btn"); await waitFor(`route().sit === "p2" && document.querySelector("details.peek7")`, 5000, "문제 다시 열기");
  /* 같은 자리 같은 답은 하나 — 연습 화면 첫 턴 · 해설에서도 같은 항목 · 다른 상황은 따로 */
  ok(await ev(`goodKey(goodCtx(sitOf("p2"), null, "bl-p", 0), "자세 좋은 답 둘!") === goodKey(goodCtx(sitOf("p2"), null, "bl-p", 0), "자세  좋은 답 둘") && goodKey(goodCtx(sitOf("p3"), null, "bl-p", 0), "자세 좋은 답 둘") !== goodKey(goodCtx(sitOf("p2"), null, "bl-p", 0), "자세 좋은 답 둘") && goodKey(goodCtx(sitOf("p2"), null, "so-a", 0), "자세 좋은 답 둘") !== goodKey(goodCtx(sitOf("p2"), null, "bl-p", 0), "자세 좋은 답 둘")`), "중복 · 상황별 키");
  const pid = await ev(`(() => { const p = startSit("a", "p2", "check", { wid: "bl-p" }); location.hash = "#a/p/" + p.id; return p.id; })()`);
  await waitFor(`route().pid === "${pid}" && document.querySelector("details.peek7")`, 6000, "연습 화면");
  await click("details.peek7 summary"); await waitFor(`document.querySelector(${JSON.stringify(star("o0"))})`, 3000, "연습 답 별");
  const had = (await goods()).some(g => g.text === "자세 좋은 답 둘");
  ok((await pressed("o0")) === String(had), "연습 화면 첫 턴이 문제 화면 ★ 과 다름");
  ok(await ev(`(() => { const p = Object.assign({}, PLAYS["${pid}"], { ref: { good: "자세 좋은 답 둘", why: "w" } }); PLAYS[p.id] = p; document.getElementById("view").innerHTML = refBox(p); return document.querySelector('.refbox [data-v7good="r:${pid}"]').getAttribute("aria-pressed") === "${had}"; })()`), "해설 별이 문제 화면 ★ 과 다른 항목");
  const n0 = (await goods()).length;
  await ev(`document.querySelector(".refbox").open = true; true`); await click(`.refbox [data-v7good="r:${pid}"]`); await drained();
  ok((await goods()).length === n0 + (had ? -1 : 1), "해설 별 누르기");
  ok(await ev(`(() => { const p = Object.assign({}, PLAYS["${pid}"], { exam: true, state: "turn", ref: { good: "자세 좋은 답 둘" } }); return !/data-v7good/.test(refBox(p)) && !/data-v7good|data-v7peek/.test(answerBox("b", p, p.turns[0])); })()`), "종합시험에 별 노출");
  /* 기술 예문 여럿 — 이어지는 턴(원래 예문 없음)에서 각각 */
  ok(await ev(`(() => { const p = { id: "zz7", sit: "m1", state: "turn", focus: ["so-a"], turns: [{ them: { say: "상대 하나" }, tries: [{ say: "내 말" }] }, { them: { say: "상대 둘" }, tries: [] }] }; const g = peekOrig(sitOf("m1"), p, "so-a", 2).goods; const w = wikiOf("so-a").good || []; return g.length === Math.min(2, w.length) && g.every(x => x.src === "ex") && goodCtx(sitOf("m1"), p, "so-a", 2).them === "상대 둘"; })()`), "기술 예문 · 둘째 턴 상대 말");
  await P.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 700, deviceScaleFactor: 1, mobile: true });
  await ev(`location.hash = "#a/fav"; true`); await waitFor(`document.querySelector(".good7li")`, 4000, "320 모아 보기"); await sleep(150);
  ok(await wide7(), "320px 가로 넘침");
  await ev(`location.hash = "#a/sit/p2/bl-p"; true`); await waitFor(`document.querySelector("details.peek7")`, 4000, "320 상황"); await ev(`document.querySelector("details.peek7").open = true; true`); await sleep(150);
  ok(await wide7(), "320px 답 칸 가로 넘침");
  await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await ev(`localStorage.removeItem("__alt"); true`);
  noErrors();
});

await test(75, "세 분류(2026-12-24 「술자리 상황같은거 최신화」) — 술자리 · 낯선 사람 · 안 친한 사이 칩 · 개수 · 그림 · 거르기 · 상황 화면 · 대면 채점 · 기술 화면 연습 · 회식 짐작", async () => {
  const NEW3 = [["d-1", "술자리", "회식 첫 잔"], ["s-1", "낯선 사람", "공연 줄 첫마디"], ["a-1", "안 친한 사이", "탕비실 30초"]].map(([id, category, title]) => ({ id, category, title, skills: ["w-cb"], level: 1,
    context: title + " 장면.", before: [{ who: "상대", text: "앞말 " + id }], opening: "상대 첫 말 " + id, goal: "목표 " + id, method: "방법", good: "좋은 답 " + id, bad: "아쉬운 답 " + id, why: "이유", next: "다음", criteria: ["상대 말 받기 — " + id], sources: [] }));
  await fresh4({ hash: "#a/lib", seed: { "br.data/sit": { items: SIT4.items.concat(NEW3) } } }); await waitFor(`document.querySelectorAll(".sitc").length === 9`, 8000, "자료 6 + 기본 3");
  const chips = await ev(`[...document.querySelectorAll(".libcats.big .lcat")].map(a => [a.querySelector("b").textContent, a.querySelector(".num").textContent.trim(), a.classList.contains("off"), !!a.querySelector("svg")])`);
  for (const c of ["술자리", "낯선 사람", "안 친한 사이"]) { const r = chips.find(x => x[0] === c); ok(r && r[1] === "1" && !r[2] && r[3], "분류 칩 " + c + " " + JSON.stringify(r)); }
  ok(chips.length === 12, "분류 칩 수(전체 + 11): " + chips.length);
  for (const [id, c] of [["d-1", "술자리"], ["s-1", "낯선 사람"], ["a-1", "안 친한 사이"]]) {
    await ev(`location.hash = "#a/lib/" + encodeURIComponent(${JSON.stringify(c)}); true`); await waitFor(`document.querySelectorAll(".sitc").length === 1 && document.querySelector(".sitc").getAttribute("href").includes(${JSON.stringify(id)})`, 4000, c + "만");
    await ev(`location.hash = "#a/sit/${id}"; true`); await waitFor(`document.getElementById("v7-say") && document.querySelector(".pill svg")`, 4000, c + " 상황 화면");
    ok(await ev(`chanOf(sitOf(${JSON.stringify(id)}).category) === "face" && sitRubric(sitOf(${JSON.stringify(id)})).some(r => r.label.includes(${JSON.stringify(id)}))`), c + " 대면 채점표");
  }
  ok(await ev(`dirSits(wikiOf("w-cb")).some(x => x.id === "d-1") && dirSits(wikiOf("w-cb")).some(x => x.id === "a-1")`), "기술 화면 연습 목록에 새 분류가 없음");
  ok(await ev(`guessCat("팀 회식 자리") === "술자리" && guessCat("동호회 모임") === "모임" && guessCat("처음 본 옆자리") === "첫 만남"`), "기본 장면 분류 짐작");
  noErrors();
});

/* ── 2026-12-24 첨삭 · 먼저 판단 · 4단계 · 마음 읽기 ── */
const EDIT_REPLY = (ev_, body) => JSON.stringify({ total: 99, items: [{ k: "r1", pts: 1, why: "근거", ev: ev_ }], headline: "한 줄", change: "바꿀 것", edit: { say: "반가워요, 여기 편하게 앉으세요", body: body == null ? "어깨를 내리고 상대 쪽으로 앉는다" : body, why: ["앉을 자리를 권함 → 받기 기준"] }, them: { say: "다음 말", action: "", cues: [] }, options: ["a", "b", "c"], body: ["가", "나", "다", "라"], end: false });
const lastReq = re => ev(`(() => { const L = window.__REQS.filter(r => ${re}.test(String(r.input || ""))); return L.length ? String(L[L.length - 1].input) : ""; })()`);
await test(76, "내 답 첨삭 — 채점과 같은 요청 · 원래 답 · 점수 그대로 · 고친 답 밑줄 · 까닭 · ☆ 저장(내 원래 답 같이) · 예전 응답(edit 없음) · 카톡은 행동 칸 비움 · 시험 잠금 · 판단 원칙이 요청에", async () => {
  await fresh6({ hash: "#a/sit/p2/bl-p" }); await waitFor(`document.getElementById("v7-say")`, 8000, "p2 답 칸");
  await ev(`localStorage.setItem("__v3_", ${JSON.stringify(EDIT_REPLY("어깨를 내리고"))}); true`);
  await ans7("#v7-say", "반가워요, 앉으세요", "어깨를 내리고 몸을 상대 쪽으로"); await click("[data-v7ans]");
  await waitFor(`Object.values(PLAYS).some(p => p.sit === "p2" && (p.turns[0] || { tries: [] }).tries.some(t => t.sc && t.sc.edit))`, 8000, "첨삭 붙은 채점");
  const pid = await ev(`Object.values(PLAYS).find(p => p.sit === "p2").id`);
  const t = await ev(`(() => { const tr = PLAYS["${pid}"].turns[0].tries[0]; return { say: tr.say, body: tr.body, pts: tr.sc.items.map(i => i.pts), edit: tr.sc.edit }; })()`);
  ok(t.say === "반가워요, 앉으세요" && t.body === "어깨를 내리고 몸을 상대 쪽으로", "원래 답이 바뀜: " + JSON.stringify(t));
  ok(t.pts[0] === 1 && t.edit.say === "반가워요, 여기 편하게 앉으세요" && t.edit.why.length === 1, "점수 · 첨삭 저장: " + JSON.stringify(t));
  await ev(`location.hash = "#a/p/${pid}"; true`); await waitFor(`document.querySelector(".edit7")`, 6000, "첨삭 칸");
  const box = await ev(`(() => { const b = document.querySelector(".edit7"); return { t: b.textContent, ins: [...b.querySelectorAll("ins")].map(x => x.textContent), why: b.querySelectorAll(".edit7-why li").length, star: !!b.querySelector("[data-v7good]") }; })()`);
  ok(/내 답/.test(box.t) && /반가워요, 앉으세요/.test(box.t) && box.ins.some(x => /여기|편하게/.test(x)) && box.why === 1 && box.star, "첨삭 칸: " + JSON.stringify(box));
  const req = await lastReq("/행동 채점/");
  ok(req.includes("[먼저 판단") && req.includes("edit") && /모범답/.test(req) && req.includes("자세 좋은 답 둘"), "채점 요청에 판단 원칙 · 첨삭 규칙 · 모범답 없음");
  ok((await ev(`window.__REQS.filter(r => /행동 채점/.test(String(r.input || ""))).length`)) === 1, "첨삭이 따로 요청됨");
  await click(".edit7 [data-v7good]"); await waitFor(`Object.values(GOOD).some(g => g.src === "edit")`, 4000, "☆ 첨삭 저장");
  const g = await ev(`Object.values(GOOD).find(g => g.src === "edit")`);
  ok(g.text === "반가워요, 여기 편하게 앉으세요" && g.mine === "반가워요, 앉으세요" && /앉을 자리/.test(g.why || ""), "좋은 답 저장 값: " + JSON.stringify(g));
  await ev(`location.hash = "#a/fav"; true`); await waitFor(`document.querySelector(".good7li")`, 4000, "내 것");
  ok(await ev(`/내 원래 답/.test(document.getElementById("view").textContent) && /고친 까닭/.test(document.getElementById("view").textContent)`), "내 것에 원래 답 · 고친 까닭");
  /* 예전 응답 — edit 없음 */
  await ev(`localStorage.removeItem("__v3_"); true`);
  await direct7("p3", "bl-p", "오늘 날씨 좋죠", "어깨 힘을 풀고 상대 쪽으로");
  const p3 = await ev(`Object.values(PLAYS).find(p => p.sit === "p3").id`);
  ok(await ev(`!PLAYS["${p3}"].turns[0].tries[0].sc.edit`), "edit 없는 응답에 첨삭이 생김");
  await ev(`location.hash = "#a/p/${p3}"; true`); await waitFor(`document.querySelector(".score3, .sc3, [data-v3retry], [data-v4fin]")`, 6000, "p3 결과");
  ok(await ev(`!document.querySelector(".edit7")`), "edit 없는데 첨삭 칸");
  /* 카톡 — 행동 칸 비움 */
  await ev(`localStorage.setItem("__v3_", ${JSON.stringify(EDIT_REPLY("ㅋㅋ", "몸짓 넣음"))}); true`);
  await direct7("m2", "so-a", "ㅋㅋ 나도 그래", null);
  ok(await ev(`(() => { const e = Object.values(PLAYS).find(p => p.sit === "m2").turns[0].tries[0].sc.edit; return e && e.say && e.body === ""; })()`), "카톡 첨삭에 행동이 남음");
  /* 시험 잠금 — 진행 중 시험 장은 첨삭을 숨기고 끝나면 보임 */
  ok(await ev(`(() => { const p = PLAYS["${pid}"], tr = p.turns[0].tries[0], q = Object.assign({}, p, { exam: true, state: "turn" }); return editBox("a", q, tr, 0, 0) === "" && editBox("a", Object.assign({}, q, { state: "done" }), tr, 0, 0).includes("edit7"); })()`), "시험 잠금");
  /* 음성 결산 edits 정리 */
  ok(await ev(`(() => { const v = V3CLEAN.vscore(JSON.stringify({ items: [], edits: [{ n: 1, say: "고친 말", why: ["왜"] }, { n: "x", say: "s" }, { n: 2 }] })); return Array.isArray(v.edits) && v.edits.length === 1 && v.edits[0].n === 1 && v.edits[0].say === "고친 말"; })()`), "음성 결산 첨삭 정리");
  await ev(`localStorage.removeItem("__v3_"); true`);
  noErrors();
});

await test(77, "먼저 판단(회귀) — 장례 · 외모 · 거절 · 친한 사이 장난 장면마다 경고 줄 · 평범한 장면엔 없음 · 채점 · 장면 열기 · 결산 · 다른 답 · 음성 요청에 원칙", async () => {
  await fresh6({ hash: "#a/sit/p2/bl-p" }); await waitFor(`document.getElementById("v7-say")`, 8000, "p2");
  const r = await ev(`(() => { const P = t => ({ scene: { title: t, situation: t }, turns: [] }), n = t => judgeLines(P(t)).length - JUDGE7.length;
    return { base: n("카페에서 처음 만난 사람과 날씨 얘기"), fun: n("친구 아버지 빈소에 조문을 갔다"), look: n("친구가 새 머리를 했는데 미용실에서 사고 났다고 한다"), dog: n("다들 저보고 강아지상이래요"), no: n("상대가 웃으며 오늘은 술 안 마실게요 한다"), tease: n("오랜 친구들 모임에서 서로 놀리는 중"), tired: n("야근이 길어서 오늘 너무 피곤해요"),
      all: riskLines("빈소에서 새 머리 미용실 사고 얘기가 나오고, 술 안 마실게요 거절했는데 친구들이 장난으로 놀리는 중").length, head: JUDGE7[0] }; })()`);
  ok(r.base === 0 && r.fun === 1 && r.look === 1 && r.dog === 1 && r.no === 1 && r.tease === 1 && r.tired === 1 && r.all === 4, "위험 경고 줄: " + JSON.stringify(r));
  const c = await ev(`(() => { const L = t => riskLines(t), has = (t, re) => L(t).some(x => re.test(x));
    return { notClose: L("안 친한 회사 동료와 점심을 먹는다"), notClose2: L("친하지 않은 선배가 말을 건다"), cat: L("안 친한 사이 탕비실에서 마주침"), done: L("주문하신 커피 준비 다 됐어요"), done2: L("이제 됐어요, 다 끝났어요"),
      apt: L("아파트 엘리베이터에서 이웃과 인사"), friendsMovie: L("친구들과 영화 보고 나온 길"), mixed: L("안 친한 동료가 친구들 얘기를 하며 장난을 친다"), refuse: L("됐어요, 그만 물어보세요"),
      cond: [L("오랜 친구들 모임에서 서로 놀리는 중")[0], L("친구 아버지 빈소에 조문을 갔다")[0], L("됐어요, 그만 물어보세요")[0]] }; })()`);
  console.log("    조건부:", JSON.stringify(c).slice(0, 600));
  const far = x => x.length === 1 && /안 친한/.test(x[0]) && !/같은 수위/.test(x[0]);
  ok(far(c.notClose) && far(c.notClose2) && far(c.cat), "「안 친한」이 친한 장난으로 잡힘: " + JSON.stringify([c.notClose, c.notClose2, c.cat]));
  ok(!c.done.length && !c.done2.length && !c.apt.length, "「다 됐어요」 · 아파트가 거절 · 아픔으로 잡힘: " + JSON.stringify([c.done, c.done2, c.apt]));
  ok(c.friendsMovie.length === 1 && /경우에만/.test(c.friendsMovie[0]) && /먼저 걸지 않는다/.test(c.friendsMovie[0]), "「친구들」만으로 장난 장면 단정: " + JSON.stringify(c.friendsMovie));
  ok(c.mixed.length === 2 && c.mixed.some(x => /안 친한/.test(x)) && c.refuse.length === 1, "섞인 장면 · 실제 거절: " + JSON.stringify([c.mixed, c.refuse]));
  ok(c.cond.every(x => /경우에만|라면|맥락|보인다:/.test(x)), "경고 줄이 조건 없이 단정: " + JSON.stringify(c.cond));
  ok(await ev(`JUDGE7.join("\\n").includes("자조") && /놀림|깎/.test(JUDGE7.join("")) && /공감|물러/.test(JUDGE7.join(""))`), "원칙 내용(자조 · 놀림 · 공감)");
  await ans7("#v7-say", "반가워요", "어깨를 내리고"); await click("[data-v7ans]");
  await waitFor(`Object.values(PLAYS).some(p => p.sit === "p2" && (p.turns[0] || { tries: [] }).tries.some(t => t.sc))`, 8000, "채점");
  const pid = await ev(`Object.values(PLAYS).find(p => p.sit === "p2").id`);
  const has = await ev(`(() => { const p = PLAYS["${pid}"], h = s => String(s).includes("[먼저 판단"); return { open: h(V3P.open(p, 1)), end: h(V3P.end(p, 1)), alt: h(altPrompt({ x: sitOf("p2"), p, wid: "bl-p", turn: 1 }, "s:p2|bl-p|0")) }; })()`);
  ok(has.open && has.end && has.alt, "장면 열기 · 결산 · 다른 답 요청에 원칙: " + JSON.stringify(has));
  ok(await ev(`(() => { const s = V3P.vscore.toString(); return s.includes("JUDGE7") && s.includes("riskLines"); })()`), "음성 결산 요청에 원칙");
  ok(await ev(`(() => { const p = Object.assign({}, PLAYS["${pid}"], { exam: true, state: "opening" }); return !V3P.open(p, 1).includes("[먼저 판단"); })()`), "종합시험 장면 열기에 판단 원칙(답 힌트)이 샘");
  noErrors();
});

await test(78, "상황별 행동 연습 — 네 영역 목차 줄 · #a/act/<영역> 대면 상황 · ④ 4단계(관찰 · 해석 · 확인 칸 · 빈 칸 알림 · 채점표 s1~s4 · 근거 칸 · 쓰던 글) · ↻ 반복 ×3 · 카톡은 4단계 없음", async () => {
  await fresh6({ hash: "#a" }); await waitFor(`document.querySelector(".tiles.toc7 .tile.toc")`, 8000, "영역 목차");
  const rows = await ev(`[...document.querySelectorAll(".act7r")].map(a => a.getAttribute("href"))`);
  ok(rows.includes("#a/act/ar-body") && rows.includes("#a/act/ar-social"), "영역 목차 행동 연습 줄: " + JSON.stringify(rows));
  await ev(`location.hash = "#a/act/ar-body"; true`); await waitFor(`document.querySelectorAll(".act7").length`, 6000, "행동 연습 화면");
  const L = await ev(`[...document.querySelectorAll(".act7 [data-v4mode=step4]")].map(b => b.dataset.v4go)`);
  ok(["p1", "p2", "p3", "m1"].every(id => L.includes(id)) && !L.includes("m2") && !L.includes("h2"), "바디랭귀지 대면 상황만: " + JSON.stringify(L));
  ok(await ev(`document.querySelectorAll('.act7 [data-v4mode="rep"]').length === ${L.length} && /← 훈련/.test(document.getElementById("hd").textContent)`), "반복 단추 · 뒤로");
  ok(await wide7(), "행동 연습 가로 넘침");
  await click('.act7 [data-v4go="p3"][data-v4mode="step4"]'); await waitFor(`document.getElementById("v4-obs") && document.getElementById("v4-check")`, 6000, "4단계 칸");
  const p = await ev(`(() => { const p = PLAYS[route().pid]; return { mode: p.mode, keys: p.rubric.map(r => r.k), src: p.rubric.map(r => r.src), body: p.body, book: !!document.querySelector('a[href*="/book/"]') }; })()`);
  ok(p.mode === "step4" && p.keys.join() === "s1,s2,s3,s4" && p.src.every(s => s === "any") && !p.body, "4단계 채점표: " + JSON.stringify(p));
  await setVal("#v4-obs", "팔짱을 꼈다"); await answer("반가워요");
  await sleep(300); ok(await ev(`!PLAYS[route().pid].turns[0].tries.length && /②|해석/.test(document.getElementById("toast").textContent)`), "빈 칸인데 보내짐");
  await P.send("Page.reload", {}); await waitFor(`document.getElementById("v4-obs")`, 8000, "다시 열기");
  ok((await ev(`document.getElementById("v4-obs").value`)) === "팔짱을 꼈다", "쓰던 ① 칸이 사라짐");
  await setVal("#v4-reads", "추움 · 방어 · 습관"); await setVal("#v4-check", "웃으면 계속, 짧으면 화제 바꾸기"); await answer("여기 좀 춥죠? 자리 옮길까요");
  await waitFor(`(PLAYS[route().pid].turns[0].tries[0] || {}).sc`, 8000, "4단계 채점");
  const s = await ev(`(() => { const tr = PLAYS[route().pid].turns[0].tries[0]; return { steps: tr.steps, segs: trSegs(tr).length, gone: localStorage.getItem("br.v4s." + route().pid + ".obs") }; })()`);
  ok(s.steps && s.steps.obs === "팔짱을 꼈다" && s.steps.reads && s.steps.check && s.segs >= 4 && !s.gone, "4단계 저장 · 근거 칸: " + JSON.stringify(s));
  ok(/①[^\\n]*팔짱을 꼈다/.test(await lastReq("/행동 채점/")), "채점 요청에 ① 칸");
  ok(await ev(`document.getElementById("view").textContent.includes("내 4단계")`), "결과에 내 4단계");
  ok(await ev(`startSit("a", "m2", "step4") === null`), "카톡 상황에 4단계가 열림");
  await ev(`location.hash = "#a/act/ar-body"; true`); await waitFor(`document.querySelector('.act7 [data-v4go="p1"][data-v4mode="rep"]')`, 6000, "다시 목록");
  await click('.act7 [data-v4go="p1"][data-v4mode="rep"]'); await waitFor(`route().pid && PLAYS[route().pid] && PLAYS[route().pid].mode === "rep"`, 6000, "반복 세트");
  ok(await ev(`PLAYS[route().pid].rep === 1 && !!PLAYS[route().pid].setId`), "반복 1/3");
  noErrors();
});

const MIND = { version: "m-t", hold: "아직 판단 보류", wiki: "bl-p", book: "c1", principles: ["원칙 하나 — 평소와 비교", "분명한 말이 먼저"], note: "만든 인물",
  items: [
    { id: "t1", type: "shift", title: "T1 제목", place: "데이트", who: "만든 사람", baseline: "평소 T1", event: "사건 T1", pair: "t2",
      cues: [{ ch: "말 길이", was: "길게", now: "짧게", key: true }, { ch: "시선", was: "맞춤", now: "컵", key: true }, { ch: "미소", was: "늘 웃음", now: "웃음" }],
      options: ["불편함", "피곤함", "설렘", "지루함"], answer: ["불편함"], also: ["피곤함"], wrong: ["설렘"], mind: "설정 마음 T1", why: "근거 T1", alts: "대안 T1",
      acts: [{ t: "화제를 넘긴다 T1", ok: 2, why: "좋음" }, { t: "가만히 T1", ok: 1, why: "보통" }, { t: "왜 그래요 T1", ok: 0, why: "단정" }] },
    { id: "t2", type: "pair", title: "T2 제목", place: "모임", who: "만든 사람", baseline: "평소 T2", event: "사건 T2", pair: "t1",
      cues: [{ ch: "팔", was: "없음", now: "팔짱", key: true }], options: ["추움", "불편함"], answer: ["추움"], also: [], wrong: ["불편함"], mind: "설정 마음 T2", why: "근거 T2",
      acts: [{ t: "자리 옮길까요 T2", ok: 2, why: "" }, { t: "싫어요? T2", ok: 0, why: "" }] },
    { id: "t3", type: "hold", title: "T3 제목", place: "첫 만남", who: "만든 사람", baseline: "처음 봄", event: "사건 T3",
      cues: [{ ch: "시선", was: "(모름)", now: "책상" }], options: ["긴장", "무관심"], answer: [], also: ["긴장", "무관심"], wrong: [], mind: "설정 마음 T3", why: "근거 T3",
      acts: [{ t: "저도 어색하네요 T3", ok: 2, why: "" }, { t: "불편하세요? T3", ok: 0, why: "" }] },
    { id: "t4", type: "words", title: "T4 제목", place: "데이트", who: "만든 사람", baseline: "평소 T4", event: "사건 T4", say: "이제 들어가 볼게요",
      cues: [{ ch: "말", was: "—", now: "들어가 볼게요", key: true }, { ch: "웃음", was: "자주", now: "자주" }], options: ["귀가하고 싶음", "더 있고 싶음"], answer: ["귀가하고 싶음"], also: [], wrong: ["더 있고 싶음"], mind: "설정 마음 T4", why: "근거 T4",
      acts: [{ t: "조심히 들어가요 T4", ok: 2, why: "" }, { t: "30분만 더 T4", ok: 0, why: "" }] } ] };
const freshM = (o = {}) => fresh6(Object.assign({}, o, { seed: Object.assign({ "br.data/mind": MIND }, o.seed || {}) }));
const mTog = (k, val) => click(`[data-mtog="${k}"][data-mval="${val}"]`);
await test(79, "마음 읽기 — 영역 목차 · 기술 화면에서 주 훈련 · 목록(유형 · 원칙) · 평소 → 지금 단서 · 제출 전 답 숨김 · 고르기 · 빈 제출 알림 · 채점 6점 · 판단 보류 · 말이 먼저 · 한마디 첨삭(맥 한 번 · 원래 한마디 그대로) · 실패 · 기록 · 복습 · 짝 문제 · 320px", async () => {
  await fresh6({ hash: "#a/mind" }); await waitFor(`/못 받았어요/.test(document.getElementById("view").textContent)`, 8000, "자료 없을 때 안내");
  await freshM({ hash: "#a" }); await waitFor(`document.querySelector(".mind7r")`, 8000, "영역 목차 마음 읽기 줄");
  ok(await ev(`document.querySelector(".mind7r").closest(".tile").textContent.includes("바디랭귀지") && document.querySelector(".mind7r").parentElement.firstElementChild === document.querySelector(".mind7r")`), "마음 읽기가 바디랭귀지 맨 앞이 아님");
  await ev(`location.hash = "#a/dir/bl-p"; true`); await waitFor(`document.querySelector(".mind7b")`, 6000, "기술 화면 주 훈련");
  ok(await ev(`document.querySelector(".mind7b").compareDocumentPosition(document.getElementById("v7-prac")) & 4`), "주 훈련 칸이 연습 칸보다 뒤");
  await ev(`location.hash = "#a/mind"; true`); await waitFor(`document.querySelectorAll(".mind7 .sitc, .sitlist .sitc").length >= 4`, 6000, "목록");
  const li = await ev(`document.getElementById("view").textContent`);
  const rows = await ev(`[...document.querySelectorAll(".sitlist .sitc")].map(a => a.textContent).join(" | ")`);
  ok(/원칙/.test(li) && !/설정 마음/.test(li) && !/평소 대비 변화|판단 보류|말이 먼저|같은 몸짓/.test(rows) && !/평소 대비 변화|같은 몸짓 · 다른 맥락|평소를 모르면 정하지 않기/.test(li), "목록에 유형(답 힌트)이 보임 · 숨김: " + rows.slice(0, 300));
  await ev(`location.hash = "#a/mind/t1"; true`); await waitFor(`document.querySelector("[data-mgo]")`, 6000, "문제");
  const v0 = await ev(`document.getElementById("view").textContent`);
  ok(/평소 T1/.test(v0) && /사건 T1/.test(v0) && /길게/.test(v0) && /짧게/.test(v0) && !/설정 마음 T1|근거 T1|대안 T1/.test(v0), "제출 전 답이 보이거나 장면이 없음");
  ok(!/평소 대비 변화|판단 보류|말이 먼저|같은 몸짓/.test(await ev(`[...document.querySelectorAll(".mind7 .pill")].map(p => p.textContent).join(" ")`)), "제출 전 문제에 유형 표시");
  const fo = await ev(`(() => { const ord = () => [...document.querySelectorAll('[data-mtog="feel"]')].map(b => b.dataset.mval); const a = ord(); render(); const b = ord();
    const same = mindItems().filter(q => q.options.length >= 3).every(q => { const s = mShuf(q.options, q.id + "f"); return s.join() === mShuf(q.options, q.id + "f").join(); });
    const moved = mindItems().filter(q => (q.answer || []).length && mShuf(q.options, q.id + "f")[0] !== q.options[0]).length;
    return { a, b, opt: mindOf("t1").options, hold: a[a.length - 1], same, moved }; })()`);
  ok(fo.a.join() === fo.b.join() && fo.a.join() !== fo.opt.concat([fo.hold]).join() && fo.hold === "아직 판단 보류" && fo.same && fo.moved >= 1, "감정 보기 섞기 · 다시 그려도 같은 순서 · 판단 보류 끝: " + JSON.stringify(fo));
  await click("[data-mgo]"); await sleep(200); ok(!(await ev(`Object.keys(MINDS).length`)) && /마음/.test(await toastText()), "빈 제출");
  await mTog("feel", "불편함"); await mTog("feel", "피곤함"); await mTog("cues", "말 길이"); await mTog("cues", "시선");
  const ai = await ev(`[...document.querySelectorAll("[data-mact]")].find(b => /화제를 넘긴다/.test(b.textContent)).dataset.mact`); await click(`[data-mact="${ai}"]`);
  await P.send("Page.reload", {}); await waitFor(`document.querySelector("[data-mgo]")`, 8000, "다시 열기");
  ok(await ev(`document.querySelector('[data-mtog="feel"][data-mval="불편함"]').getAttribute("aria-pressed") === "true" && document.querySelector('[data-mact="${ai}"]').getAttribute("aria-checked") === "true"`), "고른 것이 다시 열면 사라짐");
  await ev(`localStorage.setItem("__v3_", JSON.stringify({ pts: 1, why: ["「괜찮아요?」는 좋지만 부담"], edit: { say: "아 제가 너무 물었네요, 다른 얘기 해요", body: "몸짓", why: ["단정 빼고 화제 넘김"] } })); true`);
  await setVal("#md-say", "괜찮아요? 제가 너무 물었나"); await click("[data-mgo]");
  await waitFor(`Object.values(MINDS).some(r => r.edit)`, 8000, "한마디 첨삭");
  const r1 = await ev(`Object.values(MINDS).find(r => r.q === "t1")`);
  ok(r1.sc.total === 6 && r1.sc.feel === 2 && r1.sc.cue === 2 && r1.sc.act === 2 && r1.say === "괜찮아요? 제가 너무 물었나" && r1.sc.say.pts === 1 && r1.edit.body === "", "채점 · 한마디: " + JSON.stringify(r1));
  ok((await server_("br.mind/" + r1.id)).edit, "서버에 기록 없음");
  ok(await ev(`LIVE.mind === true && LIVE_OF["br.mind"] === "mind" && (() => { LIVE.mind = false; const no = !isLive("br.mind/x"); LIVE.mind = true; return no && isLive("br.mind/x"); })()`), "br.mind 가 서버를 읽기 전 쓰기 막음(LIVE_OF)에 없음");
  ok((await ev(`window.__REQS.filter(r => /한마디 첨삭/.test(String(r.input || ""))).length`)) === 1, "한마디 첨삭 요청 수");
  const mq = await lastReq("/한마디 첨삭/"); ok(mq.includes("[먼저 판단") && mq.includes("사건 T1") && mq.includes("괜찮아요? 제가 너무 물었나"), "첨삭 요청 내용");
  await waitFor(`location.hash.includes("/mind/t1/") && document.querySelector(".edit7 ins")`, 6000, "결과 · 첨삭 칸");
  const v1 = await ev(`document.getElementById("view").textContent`);
  ok(await ev(`/평소 대비 변화/.test(document.querySelector(".mtype7").textContent)`), "결과에 유형 해설 없음");
  ok(/설정 마음 T1/.test(v1) && /근거 T1/.test(v1) && /대안 T1/.test(v1) && /6\/6/.test(v1) && /짝 문제/.test(v1) && /교과서|콜백 쓰는 법/.test(v1), "결과 화면: " + v1.slice(0, 900));
  ok(await wide7(), "결과 가로 넘침");
  /* 판단 보류 문제 */
  await ev(`location.hash = "#a/mind/t3"; true`); await waitFor(`document.querySelector("[data-mgo]")`, 6000, "t3");
  await mTog("feel", "아직 판단 보류"); await mTog("cues", "__none"); await click(`[data-mact="0"]`); await click("[data-mgo]");
  await waitFor(`Object.values(MINDS).some(r => r.q === "t3")`, 4000, "t3 기록");
  ok(await ev(`(() => { const r = Object.values(MINDS).find(r => r.q === "t3"); return r.sc.feel === 2 && r.sc.cue === 2 && !r.pend; })()`), "판단 보류 채점");
  ok((await ev(`window.__REQS.filter(r => /한마디 첨삭/.test(String(r.input || ""))).length`)) === 1, "한마디 없는데 맥 부름");
  /* 말이 먼저 — 보류만 고르면 0, 몸짓으로 말을 뒤집으면 0 */
  ok(await ev(`(() => { const q = mindOf("t4"); return mindScore(q, { feel: ["아직 판단 보류"], cues: ["말"], act: 0 }).feel === 0 && mindScore(q, { feel: ["귀가하고 싶음", "더 있고 싶음"], cues: ["말", "웃음"], act: 1 }).total === 1 && mindScore(q, { feel: ["귀가하고 싶음"], cues: ["말"], act: 0 }).total === 6; })()`), "말이 먼저 채점");
  ok(await ev(`(() => { const q = mindOf("t1"); return mindScore(q, { feel: ["설렘"], cues: ["미소"], act: 2 }).total === 0 && mindScore(q, { feel: ["피곤함"], cues: ["말 길이"], act: 1 }).total === 3; })()`), "평소 대비 변화 채점(습관 단서 · 틀린 감정)");
  /* 첨삭 실패 → 다시 보내기 */
  await ev(`localStorage.setItem("__v3_", "{}"); location.hash = "#a/mind/t2"; true`); await waitFor(`document.querySelector("[data-mgo]")`, 6000, "t2");
  await mTog("feel", "추움"); await mTog("cues", "팔"); await click(`[data-mact="0"]`); await setVal("#md-say", "여기 춥죠"); await click("[data-mgo]");
  await waitFor(`document.querySelector("[data-maskagain]")`, 8000, "실패 · 다시 보내기");
  ok(await ev(`(() => { const r = Object.values(MINDS).find(r => r.q === "t2"); return r.sc.total === 6 && r.say === "여기 춥죠"; })()`), "실패해도 점수 · 한마디 남음");
  await ev(`localStorage.setItem("__v3_", JSON.stringify({ pts: 2, why: ["좋아요"], edit: { say: "여기 춥죠?", why: ["그대로"] } })); true`); await click("[data-maskagain]");
  await waitFor(`Object.values(MINDS).some(r => r.q === "t2" && r.edit)`, 6000, "다시 보내 성공");
  /* 목록 · 복습 */
  await ev(`location.hash = "#a/mind"; true`); await waitFor(`/1번 · 지난번 100%/.test(document.getElementById("view").textContent)`, 6000, "목록 기록");
  ok(await ev(`/안 푼 문제부터/.test(document.querySelector(".btn.pri.big").textContent) && document.querySelector(".btn.pri.big").getAttribute("href") === "#a/mind/t4"`), "안 푼 것부터");
  await P.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 700, deviceScaleFactor: 1, mobile: true });
  await ev(`location.hash = "#a/mind/t1"; true`); await waitFor(`document.querySelector("[data-mgo]")`, 6000, "320 문제"); await sleep(150);
  ok(await wide7(), "320px 문제 가로 넘침");
  await P.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await ev(`location.hash = "#a/mind/t1"; true`); await sleep(200); ok(await wide7(), "1280 가로 넘침");
  await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await ev(`localStorage.removeItem("__v3_"); true`);
  noErrors();
});

await test(81, "8판 훈련 한 화면(2026-12-24 「합쳐보자」) — 능력별 · 상황별 전환 · 아래 탭 다섯과 하위 주소 표시 · 쓰는 기술로 두루 연습 · 고른 분류 · 거르기 기억 · 앱/브라우저 뒤로 · 옛 주소 · 겹친 바로가기 없음 · B 그대로 · 320/390/1280", async () => {
  const KT = "#a/lib/" + encodeURIComponent("카톡");
  await fresh6({ hash: "#a" }); await waitFor(`document.querySelector(".mode8") && document.querySelector(".tiles.toc7")`, 8000, "훈련 · 능력별");
  const tabs = await ev(`[...document.querySelectorAll("#tabbar a")].map(a => [...a.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim() + "=" + a.getAttribute("href")).join("|")`);
  ok(tabs === "훈련=#a|시즌·모의=#a/mock|실전=#a/real|내 것=#a/fav|기록=#a/log", "A 아래 탭: " + tabs);
  const home = await ev(`(() => ({ libt: !!document.querySelector(".libt"), mock: !!document.querySelector('#view a[href^="#a/mock"]'), fav: !!document.querySelector('#view a[href="#a/fav"]'), real: !!document.querySelector('#view a[href="#a/real"]'), jumpBook: !!document.querySelector('.jump7 a[href="#a/book"]'),
    tools: ["#a/score", "#a/sum", "#a/book", "#a/wiki"].filter(h => document.querySelectorAll('#view a[href="' + h + '"]').length === 1).length, cur: document.querySelector(".mode8 a[aria-current]").textContent, n: document.querySelectorAll(".mode8 a[aria-current]").length, back: !!document.querySelector("#hd .back") }))()`);
  ok(!home.libt && !home.mock && !home.fav && !home.real && !home.jumpBook && home.tools === 4 && /능력별/.test(home.cur) && home.n === 1 && !home.back, "능력별 첫 화면(겹친 바로가기 · 공통 칸 하나씩): " + JSON.stringify(home));
  /* 아래 탭 — 하위 주소까지 정확히 하나만 켜짐 */
  const M = [["#a", "train"], ["#a/lib", "train"], [KT, "train"], ["#a/sit/h1", "train"], ["#a/sit/m1/bl-p", "train"], ["#a/dir/bl-p", "train"], ["#a/plan/ar-humor", "train"], ["#a/wiki", "train"], ["#a/wiki/hm-r", "train"], ["#a/book", "train"], ["#a/sum", "train"], ["#a/score", "train"], ["#a/mind", "train"], ["#a/act/ar-body", "train"],
    ["#a/mock", "mock"], ["#a/st10", "mock"], ["#a/st10/guide", "mock"], ["#a/st10/go", "mock"], ["#a/real", "real"], ["#a/fav", "fav"], ["#a/log", "log"], ["#a/voice", "log"]];
  const bad = [];
  for (const [h, t] of M) { await ev(`location.hash = ${JSON.stringify(h)}; true`); await sleep(120);
    const g = await ev(`(() => { const on = [...document.querySelectorAll("#tabbar a.on")], cur = [...document.querySelectorAll('#tabbar a[aria-current="page"]')]; return on.map(a => a.dataset.t).join(",") + "/" + cur.length; })()`);
    if (g !== t + "/1") bad.push(h + " → " + g); }
  ok(!bad.length, "탭 표시가 다름: " + bad.join(" | "));
  ok((await ev(`(() => { PLAYS.__t8 = { id: "__t8", mock: "m/0", turns: [] }; const t = a8Tab({ v: "a", sub: "p", pid: "__t8" }); delete PLAYS.__t8; return t; })()`)) === "mock", "모의고사 문제 연습이 모의고사 탭이 아님");
  /* ← 단추 — 탭 화면엔 없음 · 탭에서 빠진 위키 · 교과서 · 썸 시뮬은 ← 훈련 */
  const heads = [];
  for (const h of ["#a/mock", "#a/fav", "#a/real", "#a/log"]) { await ev(`location.hash = "#a"; true`); await sleep(80); await ev(`location.hash = ${JSON.stringify(h)}; true`); await sleep(120); if (await ev(`!!document.querySelector("#hd .back")`)) heads.push(h + " 에 ←"); }
  ok(!heads.length, "탭 화면에 ←: " + heads.join(" | "));
  for (const h of ["#a/wiki", "#a/book", "#a/sum"]) { await fresh6({ hash: h }); await waitFor(`document.querySelector("#hd .back")`, 8000, h + " 새로 열기"); const b = await ev(`document.querySelector("#hd .back").textContent + "=" + document.querySelector("#hd .back").getAttribute("href")`); if (b !== "← 훈련=#a") heads.push(h + " " + b); }
  ok(!heads.length, "바로 연 위키 · 교과서 · 썸 시뮬의 ← 가 훈련 아님: " + heads.join(" | "));
  /* 옛 주소 그대로 — 위키 목록 · 썸 시뮬 · 교과서 · 분류 */
  await ev(`location.hash = "#a/wiki"; true`); await waitFor(`document.querySelector(".wcard")`, 4000, "옛 위키 주소");
  await ev(`location.hash = "#a/sum"; true`); await waitFor(`/썸/.test(document.getElementById("view").textContent)`, 4000, "옛 썸 시뮬 주소");
  /* 전환 — 상황별 → 분류 → 능력별 → 상황별이면 고른 분류 그대로 · 브라우저 뒤로 */
  await ev(`location.hash = "#a"; true`); await waitFor(`document.querySelector(".tiles.toc7")`, 4000, "능력별");
  await click('.mode8 a[href^="#a/lib"]'); await waitFor(`location.hash === "#a/lib" && document.querySelectorAll(".sitc").length === 7`, 4000, "상황별 전체");
  ok(await ev(`/상황별/.test(document.querySelector(".mode8 a[aria-current]").textContent) && document.querySelector("#tabbar a.on").dataset.t === "train" && !document.querySelector("#hd .back") && !!document.getElementById("v4-q") && document.querySelectorAll('.q8 a[href="#a/wiki"]').length === 1`), "상황별 — 전환 · 훈련 탭 · 찾기 · 공통 칸");
  await click(`.libcats.big a[href="${KT}"]`); await waitFor(`location.hash === ${JSON.stringify(KT)} && document.querySelectorAll(".sitc").length === 2`, 4000, "카톡");
  await click('.mode8 a[href="#a"]'); await waitFor(`location.hash === "#a" && document.querySelector(".tiles.toc7")`, 4000, "능력별로");
  ok((await ev(`document.querySelector('.mode8 a[href^="#a/lib"]').getAttribute("href")`)) === KT, "상황별로 돌아갈 때 고른 분류를 잊음");
  await click('.mode8 a[href^="#a/lib"]'); await waitFor(`location.hash === ${JSON.stringify(KT)} && document.querySelectorAll(".sitc").length === 2`, 4000, "고른 분류 그대로");
  await ev(`history.back(); true`); await waitFor(`location.hash === "#a" && document.querySelector(".tiles.toc7")`, 4000, "브라우저 뒤로 → 능력별");
  await ev(`history.forward(); true`); await waitFor(`location.hash === ${JSON.stringify(KT)} && document.querySelectorAll(".sitc").length === 2`, 4000, "브라우저 앞으로 → 카톡");   /* 두 번 뒤로는 시험 브라우저가 스크립트로 만든 기록 칸을 건너뛸 수 있어(손으로 누른 게 아님) 앞으로로 확인 */
  /* 쓰는 기술로 두루 연습 — 기술 고르면 그 기술이 붙은 상황만 · 카드는 그 기술로 · 기억 · 상황 화면 ← 상황별 */
  await ev(`location.hash = "#a/lib"; true`); await waitFor(`document.querySelectorAll(".sitc").length === 7 && document.querySelector('[data-v4f="sk"]')`, 4000, "쓰는 기술 줄");
  const sk0 = await ev(`[...document.querySelectorAll('[data-v4f="sk"]')].map(b => b.dataset.v4val + ":" + b.querySelector(".num").textContent).join(",")`);
  ok(sk0 === "bl-p:5,so-a:2,hm-r:2" || sk0 === "bl-p:5,hm-r:2,so-a:2", "쓰는 기술(많이 쓰는 순 · 개수): " + sk0);
  ok(/기술 2개 중 골라/.test(await ev(`document.querySelector('.sitc[href="#a/sit/m1"]').textContent`)), "여러 기술 상황에 「골라」 표시 없음");
  await click('[data-v4f="sk"][data-v4val="bl-p"]'); await waitFor(`document.querySelectorAll(".sitc").length === 5`, 3000, "자세 기술 상황");
  ok(await ev(`[...document.querySelectorAll(".sitc")].every(a => a.getAttribute("href").endsWith("/bl-p")) && /자세/.test(document.querySelector(".sitlist").previousElementSibling.textContent)`), "카드가 고른 기술로 안 감 · 개수 줄");
  await click(`.libcats.big a[href="${KT}"]`); await waitFor(`document.querySelectorAll(".sitc").length === 1`, 3000, "카톡 × 자세");
  await click('.mode8 a[href="#a"]'); await waitFor(`document.querySelector(".tiles.toc7")`, 3000, "능력별");
  await click('.mode8 a[href^="#a/lib"]'); await waitFor(`location.hash === ${JSON.stringify(KT)} && document.querySelectorAll(".sitc").length === 1 && document.querySelector('[data-v4f="sk"][aria-pressed="true"]')`, 3000, "거르기 기억");
  await ev(`document.querySelector(".sitc").scrollIntoView(); true`); await click(".sitc"); await waitFor(`location.hash === "#a/sit/m2/bl-p" && document.querySelector("#hd .back")`, 4000, "상황 — 고른 기술");
  ok(await ev(`/상황별/.test(document.querySelector("#hd .back").textContent) && document.querySelector('.chips a.chip.on[href$="/bl-p"]') && document.querySelector("#tabbar a.on").dataset.t === "train"`), "상황 화면 ← 상황별 · 고른 기술 켜짐 · 훈련 탭");
  await click("#hd .back"); await waitFor(`location.hash === ${JSON.stringify(KT)} && document.querySelectorAll(".sitc").length === 1`, 4000, "앱 ← 로 같은 목록");
  await click('[data-v4f="sk"][data-v4val="bl-p"]'); await waitFor(`document.querySelectorAll(".sitc").length === 2`, 3000, "기술 거르기 풀림");
  /* B 는 그대로 — 탭 여섯 · 훈련장 상황별 칸 · 세 칸 · 전환 없음 */
  await ev(`location.hash = "#b/gym"; true`); await waitFor(`document.querySelector(".libt .lcat")`, 4000, "B 훈련장");
  ok((await ev(`[...document.querySelectorAll("#tabbar a")].map(a => [...a.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim()).join("|")`)) === "이야기|상황|훈련장|실전|위키|기록" && await ev(`document.querySelectorAll(".quick7 .q7").length === 3 && !document.querySelector(".mode8")`), "B 화면이 바뀜");
  await ev(`location.hash = "#b/lib"; true`); await waitFor(`document.querySelector(".sitc")`, 4000, "B 상황");
  ok(await ev(`!document.querySelector(".mode8") && !document.querySelector('[data-v4f="sk"]') && document.querySelector("#tabbar a.on").textContent.includes("상황")`), "B 상황 화면이 바뀜");
  /* 폭 — 320 · 390 · 1280 에서 넘침 · 탭 글 잘림 없음 */
  const W = [];
  for (const w of [320, 390, 1280]) { await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: w < 700 ? 760 : 900, deviceScaleFactor: 1, mobile: w < 700 });
    for (const h of ["#a", "#a/lib", KT, "#a/mock", "#a/fav"]) { await ev(`location.hash = ${JSON.stringify(h)}; true`); await sleep(150);
      const r = await ev(`(() => { const R = e => e.getBoundingClientRect(), m = document.querySelector(".mode8"), tb = document.getElementById("tabbar");
        return { over: document.documentElement.scrollWidth > innerWidth + 1, cut: [...tb.querySelectorAll("a")].filter(a => a.scrollWidth > a.clientWidth + 1).map(a => a.textContent), tab: R(tb).right <= innerWidth + 1, m: m ? Math.round(R(m).width) : 0, mh: m ? [...m.querySelectorAll("b")].every(b => b.scrollWidth <= b.clientWidth + 1) : true,
          q8: [...document.querySelectorAll(".q8 .q7 b")].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent) }; })()`);
      if (r.over || r.cut.length || !r.tab || !r.mh || r.q8.length || (w === 1280 && r.m > 560)) W.push(w + h + " " + JSON.stringify(r)); } }
  await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  ok(!W.length, "폭 문제: " + W.join(" | "));
  if (process.env.BR_SHOT) {   /* 눈으로 볼 화면(로컬만) — BR_SHOT=<폴더> */
    for (const [w, h] of [[320, 760], [390, 844], [1280, 900]]) { await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
      for (const [n, hs] of [["skill", "#a"], ["sit", KT]]) { await ev(`location.hash = ${JSON.stringify(hs)}; scrollTo(0, 0); true`); await sleep(250);
        const r = await P.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: w, height: h, scale: 1 } }); writeFileSync(join(process.env.BR_SHOT, `t8-${n}-${w}.png`), Buffer.from(r.data, "base64")); } }
    await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  }
  noErrors();
});

await test(82, "반응 크기 맞추기(2026-12-24 · Codex 검수 보완, 예시는 꾸민 말) — 원칙 줄 · 웃음표 · 침묵 단정 금지 · 외모 · 친한 장난 자동 잘못 아님 · 질문 0개 만점 · 일상 피곤은 가볍게 · 진짜 슬픔엔 가볍게 줄 빠짐 · 채점 · 다른 답 · 코칭 · 마음 첨삭 요청 · 조립본 = 원본", async () => {
  await fresh6({ hash: "#a/sit/p2/bl-p" }); await waitFor(`document.getElementById("v7-say")`, 8000, "p2");
  const j = await ev(`JUDGE7.join("\\n")`);
  ok(/반응 크기는 일의 크기에 맞춘다/.test(j) && /그냥 넘기/.test(j) && /진짜 잘못은 넘기지 않는다/.test(j) && /한 번 분명히 사과/.test(j) && /짧게 받고 끝내도 된다/.test(j), "원칙 줄(크기 · 사과 한 번): " + j.slice(-900));
  /* ② 웃음표 · 침묵 · 표정 하나로 단정 말기 · 실제 피해 · 말로 드러낸 불편은 ㅎ가 있어도 책임 · 외모 · 친한 장난 자동 잘못 아님 */
  ok(/웃음표\(ㅎ · ㅋ\) · 짧은 답 · 침묵 · 표정 하나만으로/.test(j) && /단정하지 않는다/.test(j) && /모호하면 사과 · 단정 대신/.test(j), "ㅎ · 침묵 · 표정 단정 금지 줄");
  ok(/실제 피해가 있거나/.test(j) && /웃음표가 붙어 있어도 가볍게 넘기지 않는다/.test(j), "실제 피해 · 말로 드러낸 불편은 ㅎ가 있어도 책임");
  ok(/외모 이야기 · 장난이 나왔다는 것만으로 잘못이 아니다/.test(j) && /서로 주고받는 친한 사이 장난/.test(j) && !/외모 언급 · 선 넘은/.test(j), "외모 · 친한 장난을 무조건 잘못으로");
  ok(!/굳은 표정 · 침묵 · 「그건 좀…」/.test(j), "침묵 · 표정만으로 사과 요구가 남음");
  /* ① 질문 생략 · 짧게 마무리 허용 · 질문 0개도 만점 · 가정 사과 항목으로 깎지 않음 */
  ok(/질문은 많아야 하나/.test(j) && /질문 없이 짧게 공감하고 끝내도 충분하다/.test(j) && /질문 0개도 만점/.test(j) && /가정 항목으로 깎지 않는다/.test(j) && !/질문은 한 번에 하나/.test(j), "질문 생략 · 가정 사과 항목");
  ok(JSON.parse(await ev(`JSON.stringify(JUDGE7.slice(-1))`))[0].includes("모범답 · 예문이 위와 어긋나"), "끝 줄(예문보다 원칙)이 맨 끝");
  const r = await ev(`(() => { const L = t => riskLines(t); return { tired: L("상대가 야근이 길었다며 오늘 너무 피곤하다고 한다"), sad: L("친구가 투병 중이라 요즘 많이 힘들어"), grief: L("친구 아버지 빈소에 조문을 갔다"), base: L("카페에서 날씨 얘기"), hair: L("동료가 머리가 미용실에서 잘 나왔다며 어때요? 하고 묻는다"), tease: L("오랜 친구들 모임에서 서로 놀리며 웃는 중") }; })()`);
  console.log("    경고 줄:", JSON.stringify(r).slice(0, 700));
  ok(r.tired.length === 1 && /가볍게 받는다/.test(r.tired[0]) && /키우지 않는다/.test(r.tired[0]) && /질문 없이 끝내도 된다/.test(r.tired[0]) && !/곁에 있다/.test(r.tired[0]), "일상 피곤 줄(가볍게 · 질문 없이): " + JSON.stringify(r.tired));
  ok(r.sad.length === 1 && /슬픔/.test(r.sad[0]) && !/가볍게 받는다/.test(r.sad[0]), "투병 · 힘듦이 가볍게 받기 줄과 섞임: " + JSON.stringify(r.sad));
  ok(r.grief.length === 1 && /슬픔/.test(r.grief[0]) && !r.base.length, "빈소 · 평범한 장면: " + JSON.stringify([r.grief, r.base]));
  ok(r.hair.length === 1 && /칭찬하는 것까지 잘못은 아니다/.test(r.hair[0]) && /깎아 평가/.test(r.hair[0]), "외모 줄이 칭찬 · 반응까지 금지: " + JSON.stringify(r.hair));
  ok(r.tease.length === 1 && /받아친 것 자체는 잘못이 아니다/.test(r.tease[0]) && /경우에만/.test(r.tease[0]), "친한 사이 장난 줄: " + JSON.stringify(r.tease));
  await ans7("#v7-say", "반가워요", "어깨를 내리고"); await click("[data-v7ans]");
  await waitFor(`Object.values(PLAYS).some(p => p.sit === "p2" && (p.turns[0] || { tries: [] }).tries.some(t => t.sc))`, 8000, "채점");
  const req = await lastReq("/행동 채점/");
  ok(req.includes("반응 크기는 일의 크기에 맞춘다") && req.includes("채점 · 첨삭도 같은 눈으로") && req.includes("질문 0개도 만점") && req.includes("표정 하나만으로"), "채점 · 첨삭 요청에 반응 크기 · 질문 · 단정 원칙");
  const pid = await ev(`Object.values(PLAYS).find(p => p.sit === "p2").id`);
  const pr = await ev(`(() => { const p = PLAYS["${pid}"], a = altPrompt({ x: sitOf("p2"), p, wid: "bl-p", turn: 1 }, "s:p2|bl-p|0"), o = String(V3P.open(p, 1)), e = String(V3P.end(p, 1)), k = s => s.includes("진짜 잘못은 넘기지 않는다") && s.includes("질문 없이 짧게 공감하고 끝내도"); return { alt: k(a), open: k(o), end: k(e) }; })()`);
  ok(pr.alt && pr.open && pr.end, "다른 답 · 장면 열기 · 결산 요청에 원칙: " + JSON.stringify(pr));
  ok(await ev(`V3P.medit.toString().includes("JUDGE7") && V3P.medit.toString().includes("작은 일에 사과")`), "마음 읽기 한마디 첨삭 기준(작은 일 사과 = 1점)");
  /* ④ 조립 검사 — 시험이 여는 조립본(bigrock/index.html)이 원본(src)의 지금 원칙 줄과 같다(build.py 안 돌린 채 시험하는 것 막기) */
  const SRC = readFileSync(join(ROOT, "src", "br-v3.js"), "utf8"), BUILT = readFileSync(join(ROOT, "_dev", "plain", "bigrock", "index.html"), "utf8");
  const jsrc = SRC.slice(SRC.indexOf("const JUDGE7 = ["), SRC.indexOf("];", SRC.indexOf("const JUDGE7 = [")) + 2), rsrc = SRC.slice(SRC.indexOf("const RISK7 = ["), SRC.indexOf("]];", SRC.indexOf("const RISK7 = [")) + 3);
  ok(jsrc.length > 500 && BUILT.includes(jsrc) && BUILT.includes(rsrc), "조립본이 원본 원칙 줄 · 경고 줄과 다름 — python3 build.py 먼저");
  noErrors();
});

if (process.env.BR_REAL_MIND && process.env.BR_REAL_V3) await test(80, "실제 자료(로컬 · 공개 안 함) — 마음 읽기 문제 모양 · 유형별 개수 · 짝 · 핵심 단서 · 확인 행동 · 화면 · 만점 경로", async () => {
  const RM = JSON.parse(readFileSync(process.env.BR_REAL_MIND, "utf8")), RV = JSON.parse(readFileSync(process.env.BR_REAL_V3, "utf8")), RB = process.env.BR_REAL_BOOK ? JSON.parse(readFileSync(process.env.BR_REAL_BOOK, "utf8")) : BOOK3;
  const seed = { "br.data/v3": RV, "br.data/mind": RM, "br.data/book": RB }; if (process.env.BR_REAL_SIT) seed["br.data/sit"] = JSON.parse(readFileSync(process.env.BR_REAL_SIT, "utf8"));
  await fresh({ seed, hash: "#a/mind" }); await waitFor(`MINDD && document.querySelectorAll(".sitlist .sitc").length`, 8000, "실제 마음 읽기 목록");
  const r = await ev(`(() => { const L = mindItems(), T = {}; L.forEach(q => T[q.type] = (T[q.type] || 0) + 1);
    const bad = L.filter(q => { const keys = q.cues.filter(c => c.key).map(c => c.ch); const best = q.acts.findIndex(a => a.ok === 2); if (best < 0) return true;
      const full = q.type === "hold" || !(q.answer || []).length ? { feel: [MIND_HOLD()], cues: [MIND_NONE], act: best } : { feel: q.answer.slice(0, 3), cues: keys, act: best };
      return mindScore(q, full).total !== 6 || (q.pair && !mindOf(q.pair)) || (q.type !== "hold" && !keys.length) || q.cues.length < 2 && q.type !== "hold" || (q.answer || []).some(a => !q.options.includes(a)) || (q.wrong || []).some(a => (q.answer || []).includes(a)); }).map(q => q.id);
    return { n: L.length, T, bad, area: mindArea(), body: (areas().find(a => a.id === mindArea()) || {}).name, book: !!mBook(), habit: L.filter(q => q.cues.some(c => !c.key)).length }; })()`);
  console.log("    실제:", JSON.stringify(r));
  ok(r.n >= 18 && r.T.shift >= 6 && r.T.pair >= 6 && r.T.hold >= 3 && r.T.words >= 3 && !r.bad.length && /바디/.test(r.body || "") && r.habit >= 10, "실제 마음 읽기: " + JSON.stringify(r));
  const lk = await ev(`(() => { const L = mindItems().filter(q => (q.answer || []).length), first = L.filter(q => q.answer.includes(mShuf(q.options, q.id + "f")[0])).length;
    const rows = [...document.querySelectorAll(".sitlist .sitc")].map(a => a.textContent).join(" "); return { n: L.length, first, raw: L.filter(q => q.answer.includes(q.options[0])).length, typeInRows: /평소 대비 변화|판단 보류|말이 먼저|같은 몸짓/.test(rows) }; })()`);
  console.log("    정답 첫 보기:", JSON.stringify(lk));
  ok(lk.first * 2 <= lk.n && !lk.typeInRows, "실제 자료 정답 유출(첫 보기 · 목록 유형): " + JSON.stringify(lk));
  await ev(`location.hash = "#a/mind/" + mindItems()[0].id; true`); await waitFor(`document.querySelector("[data-mgo]")`, 6000, "실제 문제"); ok(await wide7(), "실제 문제 가로 넘침");
  await ev(`location.hash = "#a"; true`); await waitFor(`document.querySelector(".mind7r")`, 6000, "실제 목차 마음 읽기");
  ok(await ev(`document.querySelectorAll(".act7r").length === 4`), "네 영역 모두 행동 연습 줄: " + await ev(`document.querySelectorAll(".act7r").length`));
  if (process.env.BR_SHOT) {   /* 눈으로 볼 화면(로컬만) — BR_SHOT=<폴더> */
    const shot = async (name, w, h, hash, pre) => { await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); await ev(`location.hash = ${JSON.stringify(hash)}; true`); await sleep(500); if (pre) { await ev(pre); await sleep(400); }
      const r = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(4000, await ev(`document.documentElement.scrollHeight`)), scale: 1 } }); writeFileSync(process.env.BR_SHOT + "/" + name + ".png", Buffer.from(r.data, "base64")); };
    const q0 = await ev(`mindItems().find(q => q.type === "pair").id`);
    for (const [w, h] of [[390, 844], [1280, 900]]) {
      await shot("a-" + w, w, h, "#a"); await shot("mind-list-" + w, w, h, "#a/mind"); await shot("mind-q-" + w, w, h, "#a/mind/" + q0);
      await shot("mind-r-" + w, w, h, "#a/mind/" + q0, `(() => { const q = mindOf(${JSON.stringify(q0)}); lsPut(mindDraftKey(q.id), { feel: q.answer.slice(0, 2), cues: q.cues.filter(c => c.key).map(c => c.ch), act: 0 }); render(); document.querySelector("[data-mgo]").click(); return true; })()`);
      await shot("act-" + w, w, h, "#a/act/" + await ev(`mindArea()`));
    }
    await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  }
  noErrors();
});

/* 🗣 오늘 직접 훈련 하루 10개(2026-12-27 · br-daily.js · br-d10.js) — 홈 오늘 루틴이 읽는 요약 br.day/main */
await test(83, "오늘 직접 훈련 10개 — 예전 기록 세기 · 다음 문제 · 진행 띠 · 직접 답만 셈 · 예문 본 답 따로 · 새로고침 중복 없음 · 어제 것 빼기 · ★ 요약 · 쓰기 실패 뒤 다시", async () => {
  const td = new Date(), yd = new Date(td.getFullYear(), td.getMonth(), td.getDate() - 1, 12).toISOString();
  const pl = (id, sit, mode, at, o = {}) => Object.assign({ id, kind: "drill", v: "a", sit, mode, chan: sit === "h1" ? "chat" : "face", focus: ["hm-r"], rubric: [], startedAt: at, state: "done", turns: [{ them: { say: "x" }, tries: [{ say: id + " 답", at }] }] }, o);
  /* 배포 전에 오늘 답한 기록(기존 사용자) 1 · 어제 1 · 두 답 비교 1 · 오늘 따라 하기 1 → 오늘 1 */
  await fresh6({ hash: "#a/d10", seed: { "br.play/old1": pl("old1", "h2", "write", iso()), "br.play/old2": pl("old2", "h2", "write", yd), "br.play/old3": pl("old3", "m1", "judge", iso()), "br.play/old4": pl("old4", "p1", "learn", iso(), { help: ["예시"] }) } });
  await waitFor(`location.hash.startsWith("#a/sit/") && document.querySelector(".d10")`, 8000, "d10 → 상황 화면 · 진행 띠");
  ok(!/d10/.test(await ev(`location.hash`)) && (await ev(`sessionStorage.getItem("br.d10")`)) === "1", "주소를 바꿔 끼우지 않음");
  const s1 = await ev(`route().sit`);
  ok(s1 !== "h2", "오늘 이미 답한 상황(h2)을 다음 문제로 고름");
  ok(/0?1\/10/.test(await ev(`document.querySelector(".d10").textContent`)), "진행 띠 1/10 아님: " + await ev(`document.querySelector(".d10").textContent`));
  await waitFor(`(window.__fakeDocs()["br.day/main"] || {}).data`, 4000, "요약 올림");
  let d = await server_("br.day/main");
  ok(d.day === await ev(`dayKey()`) && d.n === 1 && d.goal === 10 && d.peeked === 0 && Array.isArray(d.favs), "예전 기록으로 센 요약: " + JSON.stringify(d));
  /* 직접 답 → 연습 화면에도 띠(☆ 포함) · 2/10 */
  await ans7("#v7-say", "오 그거 재밌네요", "웃으며 고개를 돌림"); await click("[data-v7ans]");
  await waitFor(`location.hash.startsWith("#a/p/") && document.querySelector(".pmain .d10 [data-v3fav]")`, 8000, "연습 화면 진행 띠 · ☆");
  await waitFor(`document.querySelector(".d10").textContent.includes("2/10")`, 6000, "2/10");
  await waitFor(`((window.__fakeDocs()["br.day/main"] || {}).data || {}).n === 2`, 4000, "요약 2");
  /* ☆ → 요약 favs 에 그 상황(오늘 답함) */
  await click(".pmain .d10 [data-v3fav]");
  await waitFor(`(((window.__fakeDocs()["br.day/main"] || {}).data || {}).favs || []).some(f => f.s === ${JSON.stringify(s1)} && f.done)`, 4000, "★ 요약");
  /* 다음 문제 › → 다른 상황 · 💡 예문 보고 답 → 셈 안 함(peeked) */
  await click(".d10 a[href='#a/d10']");
  await waitFor(`location.hash.startsWith("#a/sit/") && route().sit !== ${JSON.stringify(s1)} && document.querySelector("[data-v7ans]")`, 8000, "다음 문제");
  const s2 = await ev(`route().sit`); ok(s2 !== "h2", "다음 문제가 오늘 답한 상황");
  await openPeek(); await ans7("#v7-say", "예문 보고 쓴 답", "손을 흔듦"); await click("[data-v7ans]");
  await waitFor(`((window.__fakeDocs()["br.day/main"] || {}).data || {}).peeked === 1`, 8000, "예문 본 답 따로");
  d = await server_("br.day/main"); ok(d.n === 2, "예문 보고 낸 답을 셈: " + JSON.stringify(d));
  ok(/예문을 보고 낸 답 1개/.test(await ev(`document.querySelector(".d10").textContent`)), "띠에 따로 셈 안내 없음");
  /* 새로고침 — 다시 셈해도 같은 값 · 다시 쓰지 않음 */
  const n0 = await upserts("br.day/main");
  await P.send("Page.navigate", { url: BASE + "/bigrock/index.html#a/lib" }); await waitFor(`typeof LIVE !== "undefined" && LIVE.play && LIVE.fav`, 10000, "다시 열림"); await sleep(1500);
  ok((await upserts("br.day/main")) === n0, "새로고침에 요약을 또 씀: " + n0 + " → " + await upserts("br.day/main"));
  ok((await server_("br.day/main")).n === 2, "새로고침 뒤 값이 바뀜");
  /* 쓰기 실패 → 줄(br.queue)에 남았다가 다시 연결되면 올림 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "br.day/" })); true`);
  await ev(`PLAYS.x9 = ${JSON.stringify(pl("x9", "p3", "write", iso()))}; render(); true`); await sleep(1200);
  ok("br.day/main" in await queue_(), "실패한 요약이 기기 줄에 없음");
  await ev(`localStorage.removeItem("__fail"); flush(); true`);
  await waitFor(`((window.__fakeDocs()["br.day/main"] || {}).data || {}).n === 3`, 5000, "다시 올림 3");
  noErrors();
});

/* 🗣 오늘 목표 개수(2026-12-27 12:38 동욱 「세트 숫자도 수정 진행되게해 모솔앱도 마찬가지」) — br.d10/main 한 장을 홈 오늘 루틴과 같이 씀 */
await test(84, "오늘 목표 개수 — 진행 띠 − 숫자 ＋ · 홈이 정한 목표 · 진행 중 바꿔도 센 수 그대로 · 요약 goal · 끝 표시 · 날짜 바뀌면 10 · 실패면 되돌림 · 320/390", async () => {
  const pl = (id, sit, at) => ({ id, kind: "drill", v: "a", sit, mode: "write", chan: "face", focus: ["hm-r"], rubric: [], startedAt: at, state: "done", turns: [{ them: { say: "x" }, tries: [{ say: id + " 답", at }] }] });
  await fresh6({ hash: "#a/d10", seed: { "br.play/g1": pl("g1", "h2", iso()), "br.d10/main": { day: new Date(Date.now() - 0).toLocaleDateString("sv-SE"), goal: 3, at: "t" } } });
  await waitFor(`location.hash.startsWith("#a/sit/") && document.querySelector(".d10 input.d10gi")`, 8000, "진행 띠 목표 칸");
  const dk = await ev(`dayKey()`);
  if ((await server_("br.d10/main")).day !== dk) { await ev(`window.__fakeRemoteSet("br.d10/main", { day: dayKey(), goal: 3, at: "t" }), true`); }
  await waitFor(`/1\\/3/.test(document.querySelector(".d10").textContent) && document.querySelector(".d10 input.d10gi").value === "3"`, 5000, "홈이 정한 목표 1/3");
  await waitFor(`((window.__fakeDocs()["br.day/main"] || {}).data || {}).goal === 3`, 5000, "요약 goal 3");
  /* ＋ → 4 · 서버 한 장 · 요약도 4 */
  await waitFor(`document.querySelector(".d10 [data-d10g='1']:not([disabled])")`, 4000, "＋ 켜짐(서버 읽은 뒤)");
  await click(".d10 [data-d10g='1']");
  await waitFor(`((window.__fakeDocs()["br.d10/main"] || {}).data || {}).goal === 4 && /1\\/4/.test(document.querySelector(".d10").textContent)`, 4000, "목표 4");
  ok((await server_("br.d10/main")).day === dk, "목표 문서 날짜");
  await waitFor(`((window.__fakeDocs()["br.day/main"] || {}).data || {}).goal === 4`, 4000, "요약 goal 4");
  /* 숫자 직접 1 → 끝 표시 · 센 수 그대로 */
  await ev(`(() => { const i = document.querySelector(".d10 input.d10gi"); i.value = "1"; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`/오늘 목표 끝/.test(document.querySelector(".d10").textContent) && ((window.__fakeDocs()["br.d10/main"] || {}).data || {}).goal === 1`, 4000, "목표 1 — 끝");
  ok((await server_("br.day/main")).n === 1, "목표를 바꿨더니 센 수가 바뀜");
  /* 홈(다른 기기)에서 바꾸면 띠가 따라감 */
  await ev(`window.__fakeRemoteSet("br.d10/main", { day: dayKey(), goal: 6, at: "h" }), true`);
  await waitFor(`/1\\/6/.test(document.querySelector(".d10").textContent)`, 4000, "홈에서 6");
  /* 날짜가 바뀌면 — 어제 목표는 안 씀 */
  await ev(`window.__fakeRemoteSet("br.d10/main", { day: "2000-01-01", goal: 6, at: "h" }), true`);
  await waitFor(`/1\\/10/.test(document.querySelector(".d10").textContent)`, 4000, "어제 목표 → 10");
  /* 저장 실패 → 되돌림 (줄에 남겨 나중에 덮지 않음) */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "br.d10/" })); true`);
  await click(".d10 [data-d10g='1']"); await sleep(600);
  ok(/1\/10/.test(await ev(`document.querySelector(".d10").textContent`)) && (await server_("br.d10/main")).goal === 6 && !("br.d10/main" in await queue_()), "실패했는데 바뀐 채 · 줄에 남음");
  await ev(`localStorage.removeItem("__fail"); true`);
  /* 폰 320 · 390 — 띠 넘침 없음 · 44px */
  for (const w of [320, 390]) {
    await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: 844, deviceScaleFactor: 1, mobile: true }); await sleep(300);
    const g = await ev(`(() => { const r = document.querySelector(".d10"), cw = document.documentElement.clientWidth;
      return { sw: document.documentElement.scrollWidth, cw, over: [...r.querySelectorAll("*")].filter(e => e.getBoundingClientRect().right > cw + 1).map(e => e.className || e.tagName),
        small: [...r.querySelectorAll("[data-d10g], input.d10gi")].filter(e => e.getBoundingClientRect().height < 43.5 || e.getBoundingClientRect().width < 43.5).map(e => e.outerHTML.slice(0, 40)) }; })()`);
    ok(g.sw <= g.cw && !g.over.length && !g.small.length, w + " 띠: " + JSON.stringify(g));
  }
  await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  noErrors();
});

/* ── 85 교과서 대표 장 (2026-12-27 「거절하기 쉬운 작은 제안」이 「연락 이어가기」 장으로 가던 오류) ── */
const BK85 = (flip) => { const ch = [
  { id: "c85a", title: "연락 이어가기", drillIds: ["so-a", "so-sm"], md: "## 쓰는 때\n연락이 뜸할 때 먼저 안부를 건넨다\n## 멈출 때\n답이 없으면 멈춘다" },
  { id: "c85b", title: "거절하기 쉬운 작은 제안", drillIds: ["so-sm"], md: "# 거절하기 쉬운 작은 제안\n## 쓰는 때\n부담 없이 거절할 수 있게 작게 제안할 때\n## 반응별\n거절하면 바로 받아 준다" },
  { id: "c85c", title: "다른 이야기", drillIds: ["so-sm"], md: "## 쓰는 때\n관련 없는 글" }];
  return { units: [{ id: "u85", title: "관계 단원", summary: "요약", chapters: flip ? ch.slice().reverse() : ch }] }; };
const V85 = Object.assign({}, V7, { version: "v85t", wiki: V7.wiki.concat([W5("so-sm", "ar-social", { name: "거절하기 쉬운 작은 제안 — 부담 낮추기" })]) });
V85.dirs = V85.wiki.filter(w => w.kind !== "apply").map(w => ({ id: w.id, area: w.area, name: w.name, one: "", items: [w.id] }));
const fresh85 = (flip, o = {}) => fresh(Object.assign({}, o, { seed: Object.assign({ "br.data/v3": V85, "br.data/sit": SIT7, "br.data/book": BK85(flip) }, o.seed || {}) }));

await test(85, "교과서 대표 장 — 기술 이름과 같은 장이 앞(순서가 바뀌어도) · 관련 장 모두 남음 · 쓰는 법 · 방향 화면이 같은 장", async () => {
  for (const flip of [false, true]) {
    await fresh85(flip, { hash: "#a/dir/so-sm" }); await waitFor(`BOOK && units().length && document.querySelector(".bk-ch")`, 8000, "교과서 장");
    const r = await ev(`(() => ({ ids: bookFor("so-sm").map(x => x.c.id), how: howOf("so-sm").map(x => x.c.id), other: bookFor("so-a").map(x => x.c.id), dir: [...document.querySelectorAll(".bk-ch a[href^='#a/book/u85/']")].map(a => a.getAttribute("href")), txt: howText("so-sm", 200) }))()`);
    ok(r.ids[0] === "c85b", (flip ? "순서를 뒤집으면 " : "") + "대표 장이 이름과 같은 장이 아님: " + r.ids.join(","));
    ok(r.ids.length === 3 && ["c85a", "c85b", "c85c"].every(k => r.ids.includes(k)), "관련 장이 빠짐: " + r.ids.join(","));
    ok(r.how[0] === "c85b" && r.how.length === 3, "쓰는 법 첫 장이 대표 장이 아님: " + r.how.join(","));
    ok(/부담 없이 거절/.test(r.txt) && r.dir[0] === "#a/book/u85/c85b", "AI용 쓰는 법 · 방향 화면 첫 장이 다름: " + r.txt + " " + r.dir[0]);
    ok(r.other.length === 1 && r.other[0] === "c85a", "이름이 안 맞는 기술은 원래 순서 그대로여야 함");
  }
  noErrors();
});

if (process.env.BR_REAL_V3 && process.env.BR_REAL_SIT && process.env.BR_REAL_BOOK) for(const v of ['a','b'])await test(86,'실자료 '+v+' 기술 카드에서 대표 장 열기',async()=>{
 const seed={};for(const k of ['V3','SIT','BOOK'])seed['br.data/'+k.toLowerCase()]=JSON.parse(readFileSync(process.env['BR_REAL_'+k]));
 if(v==='b')seed['br.data/book'].units.forEach(u=>u.chapters.reverse());
 await fresh({seed,hash:'#'+v+'/sit/v4-dt-01/rm-small-offer'});
 await waitFor('BOOK && SITD && document.querySelector(".skill4")',6000,'기술 카드');
 let fail=await ev(`(()=>{let M={'rm-small-offer':'offer','rm-good-news':'appreciate','rm-pace':'pace','rm-person-question':'question'};return v3().wiki.flatMap(w=>{let ids=units().flatMap(u=>u.chapters.filter(c=>c.drillIds.includes(w.id)).map(c=>c.id)),id=M[w.id]?'tb-romance-'+M[w.id]:ids[0];return bookFor(w.id)[0]?.c.id===id&&howOf(w.id)[0]?.c.id===id&&teachBody('${v}',w.id).html.includes('/'+id+'"')&&bookFor(w.id).length===ids.length?[]:[w.id]})})()`);

 ok(await click('.skill4 a[href="#'+v+'/book/tb-romance/tb-romance-offer"]'),'작은 제안 단추 없음');
 await waitFor('document.getElementById("bk-tb-romance-offer")?.open',4000,'작은 제안 펼침');
 for (const [wid,id,sid] of [['rm-person-question','question','v4-kt-03'],['rm-pace','pace','v4-kt-01'],['rm-good-news','appreciate','v4-kt-05']]){
  await ev( `location.hash="#${v}/sit/${sid}/${wid}"` );
  await waitFor(`document.querySelector('.skill4 [data-v3how="${wid}"]')`,4000,wid);
  ok(await click('.skill4 a[href="#'+v+'/book/tb-romance/tb-romance-'+id+'"]'),wid);
  await waitFor(`document.getElementById("bk-tb-romance-${id}")?.open`,4000,id);
 }
 ok(!fail.length,'오연결 '+fail.join(','));noErrors();
});

/* ── 87 낯선 사람 스몰토크 10일 실전과 상황별 가이드 ──
   교재 글은 앱에 없다(서버 br.data/st10 만 읽음). 시험은 꾸민 작은 교재(10일 · 13상황 · 글자 없는 틀만) — 볼트 교재로 돌리려면 BR_REAL_ST10=<「스몰토크 10일.json」 경로> node tests/br/run.mjs 87 */
const ST10FX = (() => {
  const AB = "abcdefghijklm".split(""), L = (t, n = 1) => Array.from({ length: n }, (_, i) => "시험 " + t + " " + "가나다"[i]);
  return { ver: "st10-test",
    steps: [["look", "살핌 단계"], ["open", "첫말 단계"], ["react", "받기 단계"], ["me", "나 단계"], ["more", "더 단계"], ["close", "닫기 단계"]].map(([k, name]) => ({ k, name, one: "시험 설명 " + name })),
    back: { k: "back", name: "멈춤 단계", one: "시험 멈춤 설명" },
    replies: [["warm", "시험 잘 받음"], ["short", "시험 짧은 답"], ["none", "시험 대답 없음"], ["watch", "시험 살피기만"]].map(([k, name]) => ({ k, name })),
    rules: L("규칙", 2), go: L("이어가기"), stop: L("멈추기"), timingGood: L("좋은 때"), timingBad: L("피할 때"), avoid: L("피할 말"),
    days: AB.slice(0, 10).map((c, i) => ({ n: i + 1, title: "시험 날 " + c.toUpperCase(), tip: "시험 팁 " + c, focus: ["look"], sits: ["s-" + c, "s-" + AB[i + 3]] })),
    sits: AB.map(c => ({ id: "s-" + c, place: "곳 " + c, title: "시험 상황 " + c.toUpperCase(), when: L("때"), notNow: L("지금 말고"), open: L("첫마디"),
      warm: { react: L("반응"), me: L("내 얘기"), more: L("더 묻기") }, short: { react: L("짧은 반응"), back: "시험 물러남" }, none: { back: "시험 끝" }, close: L("인사"), avoid: L("피할 것") })) };
})();
const ST10S = process.env.BR_REAL_ST10 ? JSON.parse(readFileSync(process.env.BR_REAL_ST10, "utf8")) : ST10FX;
await test(87, "스몰토크 10일 — 교재(br.data/st10)만 읽음 · 미수신 안내 · 기록 · 쓰던 체크 보존 · A · B 바로가기 · 10일 · 13상황 · 점수/횟수/목표 없음 · 체크 하나 이상 · 같은 날 일차 유지 · 저장 → 서버 · 다시 그려도 그대로 · 고치기(같은 id) · 상황 고르면 가이드 링크 · 가이드 위 바로가기 · 지우기(확인 · 취소 · 되돌리기 · 실패 → 기기 줄 · 서버에 글 안 남음) · 실패 → 기기 줄 · 320/390", async () => {
  const G = ST10S, S0 = G.sits[0], S1 = G.sits[G.sits.length - 1], nm = k => (k === "back" ? G.back : G.steps.find(s => s.k === k)).name;
  const SEED = { "br.data/st10": G };
  const stDocs = async () => Object.entries(await ev(`window.__fakeDocs()`)).filter(([k]) => k.indexOf("br.st10/") === 0).map(([k, d]) => [k, d.data]);
  const setForm = (o) => ev(`(() => { const f = document.getElementById("st10f"), o = ${JSON.stringify(o)};
    if ("sit" in o) { f.elements.sit.value = o.sit; f.elements.sit.dispatchEvent(new Event("change", { bubbles: true })); }
    if ("place" in o) { f.elements.place.value = o.place; f.elements.place.dispatchEvent(new Event("input", { bubbles: true })); }
    (o.check || []).forEach(k => { const i = f.querySelector('input[name="st10s"][value="' + k + '"]'); if (!i.checked) i.click(); });
    (o.uncheck || []).forEach(k => { const i = f.querySelector('input[name="st10s"][value="' + k + '"]'); if (i.checked) i.click(); });
    if ("reply" in o) f.querySelector('input[name="reply"][value="' + o.reply + '"]').click();
    if ("memo" in o) { f.elements.memo.value = o.memo; f.elements.memo.dispatchEvent(new Event("input", { bubbles: true })); }
    return true; })()`);
  const checked = () => ev(`[...document.querySelectorAll('#st10f input[name="st10s"]:checked')].map(i => i.value)`);
  /* 교재가 서버에 없음 — 안내만 · 예전 기록 그대로 보임 · 쓰던 체크 안 지움 · 교재가 오면 저절로 열림 */
  const old = { id: "stold", day: "2026-12-01", n: 2, sit: S0.id, place: "", steps: ["look"], back: false, reply: "", memo: "예전 메모", createdAt: iso(-86400000 * 3), updatedAt: iso(-86400000 * 3), ver: "x" };
  await fresh({ hash: "#a/st10", seed: { "br.st10/stold": old }, local: { "br.st10d": { key: "new:1:", rec: { steps: ["open"], memo: "쓰던 것" } } } });
  await waitFor(`LIVE.st10 && document.querySelector(".st10-wait") && /서버에 없어요/.test(document.querySelector(".st10-wait").textContent)`, 8000, "교재 없음 안내");
  ok(await ev(`!document.querySelector(".st10-day") && /예전 메모/.test(document.getElementById("st10-log").textContent)`), "교재 없을 때 기록이 안 보이거나 10일이 그려짐");
  for (const h of ["#a/st10/new/1", "#a/st10/guide/" + S0.id, "#a/st10/rec/stold"]) {
    await ev(`location.hash = ${JSON.stringify(h)}; true`); await sleep(200);
    ok(await ev(`!!document.querySelector(".st10-wait") && !document.getElementById("st10f") && !document.querySelector(".st10-gs")`), h + " — 교재 없이 칸 · 가이드가 열림");
  }
  ok(/쓰던 것/.test(await ev(`localStorage.getItem("br.st10d") || ""`)), "교재 기다리다 쓰던 체크가 지워짐");
  await ev(`window.__fakeRemoteSet("br.data/st10", ${JSON.stringify(G)}); true`);
  await ev(`location.hash = "#a/st10/new/1"; true`);
  await waitFor(`document.getElementById("st10f") && document.getElementById("st10f").elements.memo.value === "쓰던 것" && document.querySelector('#st10f input[value="open"]').checked`, 6000, "교재가 오니 쓰던 체크 그대로");
  ok(await ev(`!!localStorage.getItem("br.cache.st10")`), "받은 교재를 이 기기에 안 둠");
  await click("[data-st10cancel]");
  /* 모양이 틀린 교재는 안 받음 — 받아 둔 것 그대로 */
  await ev(`window.__fakeRemoteSet("br.data/st10", { sits: [] }); true`); await sleep(200);
  ok(await ev(`!!st10D() && st10D().sits.length === ${G.sits.length}`), "틀린 교재가 받아 둔 교재를 덮음");
  /* 바로가기 — A 는 첫 화면 단독 카드 없이 아래 탭 「시즌·모의」(시즌별 훈련 + 모의고사) · B 는 첫 화면 카드 → 시즌 · 한 화면 (2026-12-28) */
  await fresh3({ hash: "#a", seed: SEED });
  await waitFor(`document.querySelector(".train8") && LIVE.st10 && st10D()`, 8000, "A 첫 화면");
  ok(await ev(`!document.querySelector("#view .st10-entry")`), "A 첫 화면에 단독 스몰토크 카드가 남음");
  await click('#tabbar a[data-t="mock"]');
  await waitFor(`location.hash === "#a/mock" && document.querySelector('.st10-season a[href="#a/st10"]') && document.querySelector('.st10-season a[href="#a/st10/guide"]') && document.querySelector(".s10-mk .trows")`, 6000, "시즌·모의 — 시즌별 훈련 · 모의고사 함께");
  ok(await ev(`(() => { const a = document.querySelector(".s10-sea"), b = document.querySelector(".s10-mk"); return !!(a.compareDocumentPosition(b) & 4) && /시즌 1/.test(a.textContent) && document.querySelector(".s10-next").textContent.includes(st10Sit(st10D().days[0].sits[0]).title) && document.querySelector('#tabbar a.on').dataset.t === "mock" && !document.querySelector("#hd .back"); })()`), "시즌·모의 — 순서 · 다음 상황 · 탭 · ←");
  await ev(`location.hash = "#b"; true`);
  await waitFor(`document.querySelector('.st10-entry a[href="#b/st10"]') && document.querySelector('.st10-entry a[href="#b/mock"]')`, 6000, "B 첫 화면 바로가기");
  await ev(`location.hash = "#b/st10"; true`);
  await waitFor(`document.querySelectorAll(".st10-day").length === 10`, 4000, "B 에서도 10일");
  /* 3판 자료 없이 바로 열림 · 10일 · 13상황 · 점수/횟수/목표 없음 */
  await fresh({ hash: "#a/st10", seed: SEED });
  await waitFor(`document.querySelectorAll(".st10-day").length === 10 && LIVE.st10 && /아직 기록이 없어요/.test(document.getElementById("st10-log").textContent)`, 8000, "10일 (3판 자료 없이)");
  ok(await ev(`st10D().days.length === 10 && st10D().sits.length === 13`), "교재 10일 · 13상황이 아님");
  ok(await ev(`!!document.querySelector('#st10d-1[open]') && document.querySelectorAll('.st10-day[open]').length === 1`), "처음엔 1일만 펼침");
  const view0 = await ev(`document.getElementById("view").textContent`);
  ok(!/\d+\s*\/\s*\d+|\d+\s*%|\d+\s*(번|회|개|분)|연속|성공률|목표\s*\d/.test(view0) && !(await ev(`!!document.querySelector("#view .ring, #view .d10, #view input[type=number]")`)), "점수 · 횟수 · 시간 · 목표처럼 보이는 것: " + (view0.match(/\d+\s*\/\s*\d+|\d+\s*%|\d+\s*(번|회|개|분)|연속|성공률|목표\s*\d/) || [""])[0]);
  ok(/멈추는 것도 잘한/.test(view0), "멈춤 존중 글이 없음");
  /* 체크 칸 — 단계 6 + 멈춤 1 · 반응 5 */
  ok(await click('.st10-hero a.btn.pri[href="#a/st10/new/1"]'), "해 본 것 체크하기 단추(1일)");
  await waitFor(`document.getElementById("st10f")`, 4000, "체크 칸");
  ok(await ev(`document.querySelectorAll('#st10f input[name="st10s"]').length === ${G.steps.length + 1} && document.querySelectorAll('#st10f input[name="reply"]').length === ${G.replies.length + 1} && document.getElementById("st10f").elements.n.value === "1"`), "단계 · 반응 · 1일 미리 고름");
  /* 빈 체크 · 반응 · 메모만 — 막음(단계 하나 이상, 멈춤 포함) */
  await click("[data-st10save]"); await sleep(200);
  ok(/하나 이상 체크/.test(await toastText()) && !(await stDocs()).length, "빈 체크가 저장됨");
  await setForm({ reply: "watch", memo: "말은 못 걸었음" });
  await click("[data-st10save]"); await sleep(200);
  ok(/하나 이상 체크/.test(await toastText()) && !(await stDocs()).length, "체크 없이 반응 · 메모만으로 저장됨");
  /* 상황을 고르면 그 상황 가이드 링크 — 안 고르거나 직접 쓰면 숨김 */
  ok(await ev(`document.getElementById("st10-glink").hidden`), "상황 안 골랐는데 가이드 링크");
  await setForm({ sit: S1.id });
  ok(await ev(`!document.getElementById("st10-glink").hidden && document.getElementById("st10-glink").getAttribute("href") === "#a/st10/guide/" + ${JSON.stringify(encodeURIComponent(S1.id))} && document.getElementById("st10-glink").getBoundingClientRect().height > 0`), "고른 상황 가이드 링크가 안 바뀜");
  await setForm({ sit: "_own" }); ok(await ev(`document.getElementById("st10-glink").hidden`), "직접 쓰기인데 가이드 링크");
  await setForm({ sit: S0.id, check: ["look", "open", "react"], reply: "short", memo: "다음엔 마무리 인사까지" });
  ok(await ev(`!document.getElementById("st10-soft").hidden`), "짧게 답함 — 멈춤 존중 글 안 보임");
  /* 다시 그려도(서버 글이 와도) 쓰던 체크 그대로 */
  await ev(`render(); true`);
  ok(JSON.stringify(await checked()) === JSON.stringify(["look", "open", "react"]) && await ev(`document.getElementById("st10f").elements.sit.value === ${JSON.stringify(S0.id)} && document.querySelector('#st10f input[name="reply"]:checked').value === "short" && /마무리 인사/.test(document.getElementById("st10f").elements.memo.value) && !document.getElementById("st10-glink").hidden`), "다시 그렸더니 쓰던 체크가 사라짐: " + JSON.stringify(await checked()));
  await click("[data-st10save]");
  await waitFor(`Object.keys(window.__fakeDocs()).some(k => k.indexOf("br.st10/") === 0)`, 4000, "서버에 저장");
  let D1 = await stDocs(); ok(D1.length === 1, "기록 수 " + D1.length);
  const [p1, r1] = D1[0], dk = await ev(`dayKey()`);
  ok(JSON.stringify(r1.steps) === '["look","open","react"]' && r1.reply === "short" && r1.n === 1 && r1.sit === S0.id && r1.day === dk && !r1.back && r1.memo === "다음엔 마무리 인사까지" && r1.createdAt && r1.updatedAt && r1.ver === G.ver, "저장 값: " + JSON.stringify(r1));
  ok(!Object.keys(r1).some(k => /score|pts|point|count|goal|success|sec|min/i.test(k)), "점수 · 횟수류 칸: " + Object.keys(r1).join(","));
  await waitFor(`location.hash === "#a/st10/day/1" && document.querySelector("#st10d-1[open] .st10-rec")`, 4000, "1일 펼침 · 기록 보임");
  ok(await ev(`localStorage.getItem("br.st10d") === null`), "쓰던 체크가 안 지워짐");
  /* 같은 날 또 체크해도 기본 일차는 1일 그대로 */
  ok(await ev(`!!document.querySelector('.st10-hero a.btn.pri[href="#a/st10/new/1"]') && st10Next() === 1 && !!document.querySelector("#st10d-1[open] .st10-has")`), "같은 날 한 번 체크했더니 기본 일차가 넘어감");
  const pills = await ev(`document.querySelector("#st10-log .st10-rh").textContent + document.querySelector("#st10-log .st10-pills").textContent`);
  ok(pills.includes(S0.title) && pills.includes(nm("look")) && pills.includes(nm("react")) && !pills.includes(nm("close")) && !pills.includes(nm("me")) && !pills.includes(nm("more")) && pills.includes(G.replies.find(q => q.k === "short").name), "다시 보기 — 한 것만 · 안 한 단계는 안 보임: " + pills);
  /* 고치기 — 같은 id · 만든 때 그대로 */
  ok(await click(`#st10-log a[href="#a/st10/rec/${r1.id}"]`), "고치기 단추");
  await waitFor(`document.getElementById("st10f") && document.querySelector('#st10f input[value="look"]').checked`, 4000, "고치기 칸에 저장 값");
  await sleep(20);
  await setForm({ check: ["close", "back"], uncheck: ["react"], memo: "인사로 닫음" });
  await click("[data-st10save]");
  await waitFor(`(((window.__fakeDocs()[${JSON.stringify(p1)}] || {}).data || {}).steps || []).includes("close")`, 4000, "고친 것 저장");
  D1 = await stDocs(); const r1b = D1[0][1];
  ok(D1.length === 1 && r1b.id === r1.id && r1b.createdAt === r1.createdAt && r1b.updatedAt >= r1.updatedAt && r1b.back === true && JSON.stringify(r1b.steps) === '["look","open","close"]' && r1b.memo === "인사로 닫음", "고친 값: " + JSON.stringify(r1b));
  /* 하루 여러 상황 — 멈춤만 체크 · 직접 쓴 상황 · 날 안 정함 */
  await ev(`location.hash = "#a/st10/new"; true`); await waitFor(`document.getElementById("st10f")`, 4000, "새 체크 칸");
  await setForm({ sit: "_own", place: "동네 빵집 줄", check: ["back"], reply: "watch", memo: "지울 메모" });
  ok(await ev(`!document.getElementById("st10-own").hidden`), "직접 쓰기 칸이 안 열림");
  await ev(`render(); true`);
  ok(await ev(`document.getElementById("st10f").elements.sit.value === "_own" && document.getElementById("st10f").elements.place.value === "동네 빵집 줄"`), "다시 그렸더니 직접 쓰기가 사라짐");
  await click("[data-st10save]");
  await waitFor(`Object.keys(window.__fakeDocs()).filter(k => k.indexOf("br.st10/") === 0).length === 2`, 4000, "두 번째 기록(멈춤만)");
  const r2 = (await stDocs()).map(x => x[1]).find(x => x.id !== r1.id);
  ok(r2.place === "동네 빵집 줄" && r2.sit === "" && r2.n === 0 && r2.back === true && !r2.steps.length && r2.reply === "watch" && r2.day === dk && !("own" in r2), "두 번째 값: " + JSON.stringify(r2));
  await waitFor(`location.hash === "#a/st10/log" && document.querySelectorAll("#st10-log .st10-rec").length === 2`, 4000, "기록 둘");
  ok(await ev(`!!document.querySelector('.st10-hero a.btn.pri[href="#a/st10/new/1"]')`), "날 안 정한 기록 뒤 기본 일차가 바뀜");
  /* 지우기 — 확인에서 취소하면 그대로 */
  const p2 = "br.st10/" + r2.id;
  await ev(`location.hash = "#a/st10/rec/${r2.id}"; true`); await waitFor(`document.querySelector("[data-st10del]")`, 4000, "지우기 단추");
  ok(await ev(`!!document.querySelector('#st10f [data-st10del]') && !document.querySelector('#st10f [data-st10del]').hidden`), "고치기 칸에 지우기 단추 없음");
  await ev(`window.__cf = []; window.confirm = m => { window.__cf.push(m); return false; }; true`);
  await click("[data-st10del]"); await sleep(200);
  ok((await server_(p2)) && await ev(`!!ST10[${JSON.stringify(r2.id)}] && !!document.getElementById("st10f") && __cf.length === 1 && /지울까요/.test(__cf[0]) && /동네 빵집 줄/.test(__cf[0])`), "취소했는데 지워짐 · 확인 글 없음");
  /* 확인 → 서버 문서째 지움(메모 · 직접 쓴 상황 글 안 남음) → 「되돌리기」로 같은 id · 같은 만든 때 */
  await ev(`window.confirm = () => true; true`);
  await click("[data-st10del]");
  await waitFor(`!window.__fakeDocs()[${JSON.stringify(p2)}] && location.hash === "#a/st10/log" && document.querySelectorAll("#st10-log .st10-rec").length === 1 && document.querySelector("[data-st10undo]")`, 4000, "지움 · 되돌리기 줄");
  const left = JSON.stringify(await ev(`window.__fakeDocs()`)) + JSON.stringify(await queue_());
  ok(!/지울 메모|동네 빵집 줄/.test(left), "지운 기록 글이 서버 · 줄에 남음");
  await click("[data-st10undo]");
  await waitFor(`(window.__fakeDocs()[${JSON.stringify(p2)}] || {}).data && document.querySelectorAll("#st10-log .st10-rec").length === 2 && !document.querySelector("[data-st10undo]")`, 4000, "되돌림");
  const r2u = await server_(p2); ok(r2u.id === r2.id && r2u.createdAt === r2.createdAt && r2u.memo === "지울 메모" && r2u.place === "동네 빵집 줄", "되돌린 값: " + JSON.stringify(r2u));
  /* 지우기 실패 → 화면에선 빠지고 기기 줄에 지움 표시(글 없이) → 연결되면 다시 지움 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ delete: "br.st10/" })); location.hash = "#a/st10/rec/${r2.id}"; true`);
  await waitFor(`document.querySelector("[data-st10del]")`, 4000, "지우기 단추(실패)");
  await click("[data-st10del]"); await sleep(500);
  const qd = (await queue_())[p2];
  ok(qd && qd.__del === 1 && Object.keys(qd).length === 1 && (await server_(p2)) && await ev(`!ST10[${JSON.stringify(r2.id)}] && document.querySelectorAll("#st10-log .st10-rec").length === 1 && !document.getElementById("qbar").hidden`), "지우기 실패 — 줄 · 화면 · 경고: " + JSON.stringify(qd));
  await ev(`render(); true`); ok(await ev(`document.querySelectorAll("#st10-log .st10-rec").length === 1`), "다시 그렸더니 지운 기록이 돌아옴");
  await ev(`localStorage.removeItem("__fail"); flush(); true`);
  await waitFor(`!window.__fakeDocs()[${JSON.stringify(p2)}] && !(${JSON.stringify(p2)} in JSON.parse(localStorage.getItem("br.queue") || "{}"))`, 6000, "다시 지워짐");
  /* 가이드 — 위에 상황 바로가기(13) · 깊은 주소로 그 상황을 펼쳐 그 자리로 · 대답별 대사 */
  await ev(`location.hash = "#a/st10/guide"; true`); await waitFor(`document.querySelector(".st10-jump")`, 4000, "가이드 바로가기");
  ok(await ev(`(() => { const j = document.querySelector(".st10-jump"), c = j.querySelectorAll("a.chip"), f = document.querySelector(".st10-gs"), r = [...document.querySelectorAll(".st10gd .sec-t")].find(h => /기본 리듬/.test(h.textContent));
    return c.length === ${G.sits.length} && j.compareDocumentPosition(f) & 4 && j.compareDocumentPosition(r) & 4 && j.getBoundingClientRect().top < innerHeight; })()`), "가이드 맨 위에 상황 바로가기가 없음");
  ok(await click(`.st10-jump a[href="#a/st10/guide/${encodeURIComponent(S1.id)}"]`), "바로가기 단추");
  await waitFor(`document.querySelector(${JSON.stringify("#st10g-" + S1.id + "[open]")})`, 4000, "가이드 그 상황 펼침");
  await sleep(250);
  const g = await ev(`(() => { const d = document.getElementById(${JSON.stringify("st10g-" + S1.id)}), t = d.getBoundingClientRect().top; return { t, h: innerHeight, open: document.querySelectorAll(".st10-gs[open]").length, tx: d.textContent }; })()`);
  ok(g.t >= 0 && g.t < g.h / 2 && g.open === 1, "그 자리로 안 감: " + JSON.stringify({ t: g.t, open: g.open }));
  for (const w of ["말 걸기 좋은 때", "첫마디", "잘 받아 주면", "내 얘기 한 조각", "한 걸음 더", "짧게 답하면", "대답이 없거나", "마무리", "피할 말"]) ok(g.tx.includes(w), "가이드에 「" + w + "」 없음");
  ok(await ev(`!!document.querySelector(${JSON.stringify("#st10g-" + S1.id + ' a[href="#a/st10/new/0/' + encodeURIComponent(S1.id) + '"]')})`), "이 상황으로 체크하기 단추");
  /* 교재 빠짐 없음 — 상황마다 첫마디 · 대답별 · 마무리 · 피할 말, 날마다 고른 상황이 가이드에 있음 */
  const bad = await ev(`(() => { const G = st10D(), B = [];
    G.sits.forEach(s => { if (!(s.open || []).length || !(s.when || []).length || !(s.notNow || []).length || !(s.warm.react || []).length || !(s.warm.me || []).length || !(s.warm.more || []).length || !(s.short.react || []).length || !s.short.back || !s.none.back || !(s.close || []).length || !(s.avoid || []).length) B.push(s.id); });
    G.days.forEach(d => (d.sits || []).forEach(k => { if (!st10Sit(k)) B.push("day" + d.n + ":" + k); }));
    if (G.days.length !== 10 || G.sits.length !== 13 || new Set(G.sits.map(s => s.id)).size !== G.sits.length) B.push("개수");
    return B; })()`);
  ok(!bad.length, "교재 빈 칸: " + bad.join(","));
  /* 가이드에서 → 그 상황으로 체크 → 상황이 미리 골라짐 · 가이드 링크도 그 상황 */
  await click(`#st10g-${S1.id} a[href="#a/st10/new/0/${encodeURIComponent(S1.id)}"]`);
  await waitFor(`document.getElementById("st10f") && document.getElementById("st10f").elements.sit.value === ${JSON.stringify(S1.id)} && !document.getElementById("st10-glink").hidden`, 4000, "상황 미리 고름");
  /* 저장 실패 → 기기 줄에 남고 화면엔 보임 → 다시 붙으면 올라감 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "br.st10/" })); true`);
  await setForm({ check: ["look"], reply: "none" });
  await click("[data-st10save]"); await sleep(500);
  const qk = Object.keys(await queue_()).filter(k => k.indexOf("br.st10/") === 0);
  ok(qk.length === 1 && (await stDocs()).length === 1 && await ev(`document.querySelectorAll("#st10-log .st10-rec").length === 2`), "실패한 기록이 줄 · 화면에 없음: " + qk.join(","));
  await ev(`localStorage.removeItem("__fail"); flush(); true`);
  await waitFor(`Object.keys(window.__fakeDocs()).filter(k => k.indexOf("br.st10/") === 0).length === 2 && !Object.keys(JSON.parse(localStorage.getItem("br.queue") || "{}")).some(k => k.indexOf("br.st10/") === 0)`, 6000, "다시 올라감");
  /* 폰 320 · 390 — 넘침 없음 · 누를 곳 44px (첫 화면 · 체크 칸 · 고치기 칸 · 가이드) */
  for (const w of [320, 390]) {
    await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: 844, deviceScaleFactor: 1, mobile: true });
    for (const h of ["#a/st10", "#a/st10/new/2", "#a/st10/rec/" + r1.id, "#a/st10/guide/" + S0.id]) {
      await ev(`location.hash = ${JSON.stringify(h)}; true`); await sleep(350);
      const m = await ev(`(() => { const V = document.querySelector("#view .st10"), cw = document.documentElement.clientWidth; if (!V) return { none: 1 };
        return { sw: document.documentElement.scrollWidth, cw, over: [...V.querySelectorAll("*")].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > cw + 1).map(e => e.className || e.tagName).slice(0, 4),
          small: [...V.querySelectorAll(".btn, .chip, .st10-chk, .st10-opt, summary, select, input[type=date], input[type=text]")].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 43.5).map(e => (e.className || e.tagName) + ":" + Math.round(e.getBoundingClientRect().height)).slice(0, 4),
          font: parseFloat(getComputedStyle(V).fontSize) }; })()`);
      ok(!m.none && m.sw <= m.cw && !m.over.length && !m.small.length && m.font >= 16, w + " " + h + ": " + JSON.stringify(m));
    }
  }
  await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  noErrors();
});

/* 88. 실제 교재는 저장소 밖에서만 읽고, 저장·재접속은 가상 서버로 검사한다. */
if (process.env.BR_REAL_ST10) await test(88, "스몰토크 교재와 단계별 기록 — 깨끗한 기기에서 복원 · 일반 훈련 분리", async () => {
  const guide = JSON.parse(readFileSync(process.env.BR_REAL_ST10, "utf8"));
  const seed = { "br.data/st10": guide, "br.d10/main": { day: "2000-01-01", goal: 7 } };
  await fresh3({seed, hash:"#a/st10/new/1/meetup"});
  await waitFor('LIVE.st10 && document.querySelector("#st10f")',6000,"교재와 기록 준비");
  const saveSteps = async keys => {
    for (const key of keys) ok(await click('#st10f input[name="st10s"][value="'+key+'"]'), "체크 "+key);
    ok(await click("[data-st10save]"), "저장");
    await waitFor('location.hash.includes("/day/1") && !Object.keys(queue()).length',5000,"저장과 전송");
  };
  await saveSteps(["open","back"]);
  await ev('location.hash="#a/st10/new/1/show";true');
  await waitFor('document.querySelector("#st10f")');
  await saveSteps(["open","react","me","close"]);
  const records = await ev('Object.fromEntries(Object.entries(window.__fakeDocs()).filter(([k])=>k.startsWith("br.st10/")).map(([k,d])=>[k,d.data]))');
  ok(Object.keys(records).length === 2, "같은 날 두 기록");
  ok((await server_("br.d10/main")).goal===7 && await ev('!Object.keys(window.__fakeDocs()).some(k=>/^br[.](play|real|log|mock)\\//.test(k))'),"직접 훈련·채점과 분리");
  await fresh3({seed:{...seed,...records},hash:"#b/st10/log"});
  await waitFor('document.querySelectorAll("#st10-log .st10-rec").length === 2',5000,"재접속 후 각 기록");
  const rows = await ev('st10List().map(r=>[r.sit,r.steps.join(","),r.back])');
  ok(rows.some(([s,k,b])=>s==="meetup"&&k==="open"&&b) && rows.some(([s,k,b])=>s==="show"&&k==="open,react,me,close"&&!b),"중간 단계가 자동 체크됐거나 사라짐");
  await ev('location.hash="#a/st10/guide";true');
  await waitFor('document.querySelector(".st10-gs")');
  for (const s of guide.sits) {
    const text = await ev('document.getElementById('+JSON.stringify("st10g-"+s.id)+').textContent');
    for (const fragment of [s.open[0],s.warm.react[0],s.warm.me[0],s.warm.more[0],s.short.back,s.none.back,s.close[0],s.avoid[0]]) ok(text.includes(fragment), "누락 "+s.id);
  }
  noErrors();
});
/* ── 89 시즌별 훈련 · 시즌 1 상황 실습 (2026-12-28 「내 실습처럼 최적 답은 볼 수 있고 상황 건네주는 방식」) ──
   시즌·모의 한 화면 → 시즌 1 → 처음부터 상황 하나 · 답 칸. 답 전엔 예시 글이 화면에 없음 · 「💡 최적의 답 보기」 한 번에(쓰던 글 그대로) ·
   비교(내 답 · 최적의 답 · 이유) · 다시 쓰기 · 첫마디 뒤 상대 반응 갈래 · 다음 차례 · 다음 상황 · 13상황 모두 · 옛 교재(practice 없음)도 ·
   실습 답은 이 기기(br.st10p)만 — 서버 기록(br.st10 · br.play · br.mock · br.d10) 안 생김. 교재는 꾸민 작은 교재 · BR_REAL_ST10=… 로 볼트 교재 */
await test(89, "시즌별 훈련 — 시즌·모의 한 화면 · 상황 바로 받기 · 답 전엔 예시 없음 · 💡 최적의 답(쓰던 글 그대로) · 비교 · 다시 · 반응 갈래 · 다음 차례 · 다음 상황 · 날 · 가이드에서 실습 · 13상황 · 옛 교재 · 기록 안 섞임 · 320/390", async () => {
  const G = ST10S, SEED = { "br.data/st10": G, "br.d10/main": { day: "2000-01-01", goal: 7 } }, KS = ["open", "react", "me", "more", "close", "short", "none"];
  const OLD = JSON.parse(JSON.stringify(G)); delete OLD.practiceNote; delete OLD.season; OLD.sits.forEach(s => delete s.practice); OLD.ver = "st10-old";
  const say = (t) => ev(`(() => { const a = document.getElementById("s10-say"); a.value = ${JSON.stringify(t)}; a.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  const cur = () => ev(`(() => { const p = document.querySelector(".s10-play"); return p ? { title: p.querySelector("h2").textContent, lb: p.querySelector(".s10-now b").textContent, tx: p.textContent } : null; })()`);
  /* 답 전 — 지금 차례 · 다른 차례 · 다른 상황의 예시(best · also) 글이 화면에 없음, 펼친 답 칸도 없음 */
  const leak = () => ev(`(() => { const p = document.querySelector(".s10-play"); if (!p) return ["화면 없음"]; const tx = p.textContent;
    return st10D().sits.flatMap(s => s10Turns(s).flatMap(t => [t.best].concat(t.also))).filter(b => b && b.length >= 4 && tx.includes(b)).concat(p.querySelector(".peek7-in") ? ["펼친 답"] : []).slice(0, 3); })()`);
  const noRec = () => ev(`(() => { const D = Object.keys(window.__fakeDocs()), Q = Object.keys(JSON.parse(localStorage.getItem("br.queue") || "{}"));
    return D.concat(Q).filter(k => /^br[.](st10|play|mock|real|sess|fav|good)\\//.test(k)); })()`);
  /* 교재 없이 — 실습 주소도 안내만 */
  await fresh({ hash: "#a/st10/go" });
  await waitFor(`LIVE.st10 && document.querySelector(".st10-wait")`, 8000, "교재 없음 — 실습 주소 안내");
  ok(await ev(`!document.querySelector(".s10-play") && !document.getElementById("s10-say")`), "교재 없이 실습 화면이 열림");
  /* 시즌·모의 한 화면(3판 자료 없이도 시즌 칸은 열림 · 모의 칸은 기다림) */
  await fresh({ hash: "#a/mock", seed: SEED });
  await waitFor(`st10D() && document.querySelector(".st10-season") && document.querySelector(".s10-mk")`, 8000, "시즌·모의 한 화면");
  const mk = await ev(`(() => ({ tab: document.querySelector('#tabbar a.on').dataset.t, tabTx: document.querySelector('#tabbar a.on').textContent, back: !!document.querySelector("#hd .back"),
    go: !!document.querySelector('.st10-season a.btn.pri[href="#a/st10"]'), guide: !!document.querySelector('.st10-season a[href="#a/st10/guide"]'), chk: !!document.querySelector('.st10-season a[href="#a/st10/new/1"]'), wait: /3판 훈련 내용/.test(document.querySelector(".s10-mk").textContent) }))()`);
  ok(mk.tab === "mock" && /시즌·모의/.test(mk.tabTx) && !mk.back && mk.go && mk.guide && mk.chk && mk.wait, "시즌·모의: " + JSON.stringify(mk));
  /* 시즌 1 — 들어가자마자 상황 하나 · 답 칸 */
  await click('.st10-season a.btn.pri[href="#a/st10"]');
  await waitFor(`location.hash === "#a/st10" && document.querySelector("#s10-now .s10-play") && document.getElementById("s10-say")`, 6000, "시즌 1 — 지금 상황");
  const sid = await ev(`s10Pick().sid`), T = await ev(`s10Turns(st10Sit(${JSON.stringify(sid)}))`), S = G.sits.find(s => s.id === sid);
  ok(sid === G.days[0].sits[0] && T.length === 7 && JSON.stringify(T.map(t => t.k)) === JSON.stringify(KS), "처음 건넨 상황 · 차례: " + sid + " " + T.map(t => t.k).join(","));
  let c = await cur();
  ok(c.title === S.title && c.lb === "첫마디" && c.tx.includes(T[0].ask) && await ev(`!!document.querySelector("#s10-now .s10-ctx") && !!document.querySelector('#s10-now [data-s10try]') && document.querySelectorAll('.st10-day[open]').length === 1`), "지금 상황 화면: " + JSON.stringify({ t: c.title, lb: c.lb }));
  ok(!(await leak()).length, "답 전 예시가 보임: " + (await leak()).join(" | "));
  /* 빈 답은 비교 안 함 */
  await click("[data-s10try]"); await sleep(150);
  ok(/먼저 내 말로/.test(await toastText()) && !(await ev(`!!document.getElementById("s10-cmp")`)), "빈 답으로 비교됨");
  /* 쓰는 중 💡 최적의 답 — 한 번에 열림 · 쓰던 글 그대로 · 다시 그려도 그대로 */
  await say("내가 쓴 첫마디");
  ok(await click("#s10-now details.s10-peek > summary"), "💡 최적의 답 보기 단추");
  await waitFor(`document.querySelector("details.s10-peek[open] .peek7-in")`, 3000, "최적의 답 펼침");
  const pk = await ev(`document.querySelector("details.s10-peek .peek7-in").textContent`);
  ok(pk.includes(T[0].best) && (!T[0].why || pk.includes(T[0].why)) && await ev(`document.getElementById("s10-say").value === "내가 쓴 첫마디"`), "펼친 답 · 이유 · 쓰던 글: " + pk.slice(0, 80));
  await ev(`render(); true`); await sleep(100);
  ok(await ev(`document.getElementById("s10-say").value === "내가 쓴 첫마디"`), "다시 그렸더니 쓰던 글이 사라짐");
  /* 비교 — 내 답 옆에 최적의 답 · 이유 · 「예시 보고 씀」 · 글은 칸에 그대로 */
  await click("[data-s10try]");
  await waitFor(`document.getElementById("s10-cmp")`, 3000, "비교");
  const cm = await ev(`(() => { const C = document.getElementById("s10-cmp"); return { mine: C.querySelector(".s10-mine .bub").textContent, best: C.querySelector(".s10-bestc").textContent, peekTag: /예시 보고 씀/.test(C.textContent), ta: document.getElementById("s10-say").value, peek: !!document.querySelector("details.s10-peek") }; })()`);
  ok(cm.mine === "내가 쓴 첫마디" && cm.best.includes(T[0].best) && (!T[0].why || cm.best.includes(T[0].why)) && cm.peekTag && cm.ta === "내가 쓴 첫마디" && !cm.peek, "비교 칸: " + JSON.stringify(cm).slice(0, 200));
  /* 다시 써 보기 — 칸으로 · 고친 답이 새 비교 · 앞서 쓴 답 */
  await click("[data-s10again]");
  ok(await ev(`document.activeElement && document.activeElement.id === "s10-say"`), "다시 써 보기가 칸으로 안 감");
  await say("고친 첫마디"); await click("[data-s10try]"); await sleep(150);
  ok(await ev(`document.querySelector("#s10-cmp .s10-mine .bub").textContent === "고친 첫마디" && /내가 쓴 첫마디/.test(document.querySelector(".s10-prev").textContent)`), "다시 쓴 답 비교 · 앞서 쓴 답");
  /* 첫마디 뒤 — 상대 반응 갈래 셋 */
  const br = await ev(`[...document.querySelectorAll(".s10-nav a")].map(a => a.textContent.trim() + "=" + a.getAttribute("href"))`);
  const H = (i, d) => "#a/st10/go/" + encodeURIComponent(sid) + "/" + i + (d ? "/" + d : "");
  ok(br.some(x => x.startsWith("잘 받아 주면") && x.endsWith("=" + H(2, 1))) && br.some(x => x.startsWith("짧게 답하면") && x.endsWith("=" + H(6, 1))) && br.some(x => x.startsWith("대답이 없으면") && x.endsWith("=" + H(7, 1))), "반응 갈래: " + br.join(" | "));
  await click(`.s10-nav a.btn.pri[href="${H(2, 1)}"]`);
  await waitFor(`location.hash === ${JSON.stringify(H(2, 1))} && document.querySelector(".s10-play") && document.querySelector(".s10-now b").textContent === "반응하기"`, 4000, "반응하기 차례");
  c = await cur();
  ok((!T[1].them || c.tx.includes(T[1].them)) && c.tx.includes(T[1].ask) && /1일차/.test(c.tx) && !(await leak()).length && await ev(`document.getElementById("s10-say").value === "" && /스몰토크/.test(document.querySelector("#hd .back").textContent) && document.querySelector('#tabbar a.on').dataset.t === "mock"`), "반응하기 — 상대 말 · 물음 · 빈 칸 · ← · 탭: " + (await leak()).join("|"));
  /* 답하고 다음 차례로 — 잘 받아 준 흐름 */
  await say("반응 답"); await click("[data-s10try]"); await waitFor(`document.getElementById("s10-cmp")`, 3000, "반응 비교");
  ok(await click(`.s10-nav a.btn.pri[href="${H(3, 1)}"]`), "다음 차례 단추(내 얘기 한 조각)");
  await waitFor(`location.hash === ${JSON.stringify(H(3, 1))} && document.querySelector(".s10-now b").textContent === "내 얘기 한 조각"`, 4000, "다음 차례");
  /* 끝 차례(마무리) — 다음 상황 · 다른 반응도 */
  await ev(`location.hash = ${JSON.stringify(H(5, 1))}; true`);
  await waitFor(`document.querySelector(".s10-now b") && document.querySelector(".s10-now b").textContent === "마무리"`, 4000, "마무리 차례");
  const ns = await ev(`s10NextSit(${JSON.stringify(sid)}, 1)`), nsT = G.sits.find(s => s.id === ns.sid), NH = "#a/st10/go/" + encodeURIComponent(ns.sid) + "/1" + (ns.day ? "/" + ns.day : "");
  ok(ns.sid !== sid && await ev(`(() => { const n = document.querySelector(".s10-nav"); return !!n.querySelector('a[href="${H(6, 1)}"]') && !!n.querySelector('a[href="${H(7, 1)}"]') && !!n.querySelector('a.btn.pri[href="${NH}"]'); })()`), "마무리 뒤 다음 상황 · 다른 반응: " + JSON.stringify(ns));
  await click(`.s10-nav a.btn.pri[href="${NH}"]`);
  await waitFor(`document.querySelector(".s10-play h2") && document.querySelector(".s10-play h2").textContent === ${JSON.stringify(nsT.title)} && document.querySelector(".s10-now b").textContent === "첫마디"`, 4000, "다음 상황");
  ok(!(await leak()).length, "다음 상황에 예시가 미리 보임");
  /* 답하기 전에도 💡 한 번에 — 짧게 답하면(행동) */
  await ev(`location.hash = ${JSON.stringify(H(6, 1))}; true`);
  await waitFor(`document.querySelector(".s10-now b") && document.querySelector(".s10-now b").textContent === "짧게 답하면" && document.getElementById("s10-say").value === ""`, 4000, "짧게 답하면 차례");
  await click("details.s10-peek > summary"); await waitFor(`document.querySelector("details.s10-peek[open] .peek7-in")`, 3000, "쓰기 전 최적의 답");
  ok((await ev(`document.querySelector("details.s10-peek .peek7-in").textContent`)).includes(T[5].act || T[5].best), "짧게 답하면 — 그다음 행동이 없음");
  /* 하던 자리 — 시즌 화면이 이어서 건넴 */
  await ev(`location.hash = "#a/st10"; true`);
  await waitFor(`document.querySelector("#s10-now .s10-play")`, 4000, "시즌 화면");
  ok(await ev(`document.querySelector("#s10-now .s10-play h2").textContent === ${JSON.stringify(S.title)} && document.querySelector("#s10-now .s10-now b").textContent === "짧게 답하면"`), "하던 상황 · 차례로 안 이어짐");
  /* 날 고르기 · 가이드 · 깊은 주소에서 실습 */
  await ev(`location.hash = "#a/st10/day/3"; true`); await waitFor(`document.querySelector("#st10d-3[open]")`, 4000, "3일차");
  const d3 = G.days[2].sits[0];
  ok(await click(`#st10d-3 a.btn.pri[href="#a/st10/go/${encodeURIComponent(d3)}/1/3"]`), "3일차 상황 받기 단추");
  await waitFor(`document.querySelector(".s10-play h2") && document.querySelector(".s10-play h2").textContent === ${JSON.stringify(G.sits.find(s => s.id === d3).title)} && /3일차/.test(document.querySelector(".s10-head").textContent)`, 4000, "3일차 상황");
  const S1 = G.sits[G.sits.length - 1];
  await ev(`location.hash = "#a/st10/guide/${encodeURIComponent(S1.id)}"; true`); await waitFor(`document.querySelector("#st10g-${S1.id}[open]")`, 4000, "가이드 그 상황");
  ok(await click(`#st10g-${S1.id} a.btn.pri[href="#a/st10/go/${encodeURIComponent(S1.id)}/1"]`), "가이드 → 이 상황 실습");
  await waitFor(`document.querySelector(".s10-play h2") && document.querySelector(".s10-play h2").textContent === ${JSON.stringify(S1.title)}`, 4000, "가이드에서 실습");
  ok(await ev(`/가이드/.test(document.querySelector("#hd .back").textContent) && !!document.querySelector('.s10-more a[href="#a/st10/guide/${encodeURIComponent(S1.id)}"]') && !!document.querySelector('.s10-more a[href="#a/st10/new/0/${encodeURIComponent(S1.id)}"]')`), "← 가이드 · 가이드 · 실전 체크 링크");
  /* 13상황 모두 — 차례 일곱 · 답 전 예시 없음 */
  const all = await ev(`st10D().sits.map(s => { const T = s10Turns(s); return s.id + ":" + T.map(t => t.k).join(",") + ":" + T.every(t => t.ask && (t.best || t.act)); })`);
  ok(all.length === 13 && all.every(x => x.endsWith(":" + KS.join(",") + ":true")), "상황별 차례: " + all.filter(x => !x.endsWith(":" + KS.join(",") + ":true")).join(" | "));
  const lk = [];
  for (const s of G.sits.filter(x => x.id !== sid)) { await ev(`location.hash = "#a/st10/go/${encodeURIComponent(s.id)}/1"; true`); await sleep(90);
    const L = await leak(), t = await ev(`(document.querySelector(".s10-play h2") || {}).textContent`); if (L.length || t !== s.title) lk.push(s.id + ":" + t + ":" + L.join("|")); }
  ok(!lk.length, "상황 화면 · 예시 미리 보임: " + lk.join(" ; "));
  if (G.sits[0].practice) ok(await ev(`st10D().sits.every(s => { const T = s10Turns(s); return s.practice.turns.length === 7 && T[0].best === s10Unq(s.open[0]) && T[2].best === s10Unq(s.warm.me[0]) && T[4].best === s10Unq(s.close[0]) && T[6].act === s.none.back; })`), "교재 practice 가 예문과 어긋남");
  /* 기록 안 섞임 — 서버 · 기기 줄에 실습 글 없음 · 오늘 목표 그대로 · 이 기기 br.st10p 만 */
  ok(!(await noRec()).length && (await server_("br.d10/main")).goal === 7 && !/내가 쓴 첫마디|고친 첫마디|반응 답/.test(JSON.stringify(await ev(`window.__fakeDocs()`)) + JSON.stringify(await queue_())), "실습이 서버 기록에 섞임: " + (await noRec()).join(","));
  ok(await ev(`(() => { const o = JSON.parse(localStorage.getItem("br.st10p") || "{}"); return (o.tries[${JSON.stringify("1|" + sid + "|open")}] || []).length === 2 && o.peek[${JSON.stringify("1|" + sid + "|open")}] === 1; })()`), "이 기기 실습 기록");
  /* 다른 날 같은 장소에서 새로 시작하면 이전 답과 도움 표시가 보이지 않는다. */
  await ev(`location.hash = ${JSON.stringify(H(1, 2))}; true`);
  await waitFor(`document.querySelector('[data-s10try][data-s10day="2"]')`, 4000, "같은 상황 다른 날");
  ok(await ev(`!document.getElementById("s10-say").value && !document.getElementById("s10-cmp") && !!document.querySelector(".s10-peek:not([open])")`) && !(await leak()).length, "이전 일차 답 노출");
  await ev(`location.hash = ${JSON.stringify(H(1, 1))}; true`);
  await waitFor(`document.querySelector("#s10-cmp .s10-mine .bub")?.textContent === "고친 첫마디"`, 4000, "기존 일차의 내 답 복원");
  /* 옛 교재(practice 없음)도 — 예문으로 차례 · 가이드 · 체크 그대로 */
  await ev(`window.__fakeRemoteSet("br.data/st10", ${JSON.stringify(OLD)}); true`);
  await waitFor(`st10D().ver === "st10-old"`, 4000, "옛 교재");
  const SO = G.sits.find(x => x.id !== sid && x.id !== ns.sid);   /* 답 안 한 상황 */
  await ev(`location.hash = "#a/st10/go/${encodeURIComponent(SO.id)}/2"; true`); await sleep(200);
  const ol = await ev(`(() => ({ n: s10Turns(st10Sit(${JSON.stringify(SO.id)})).length, lb: (document.querySelector(".s10-now b") || {}).textContent, ok13: st10D().sits.every(s => s10Turns(s).length === 7) }))()`);
  ok(ol.n === 7 && ol.lb === "반응하기" && ol.ok13 && !(await leak()).length, "옛 교재 실습: " + JSON.stringify(ol));
  await ev(`location.hash = "#a/st10/guide"; true`); await waitFor(`document.querySelectorAll(".st10-gs").length === 13`, 4000, "옛 교재 가이드");
  await ev(`location.hash = "#a/st10/new/1"; true`); await waitFor(`document.getElementById("st10f")`, 4000, "옛 교재 체크");
  await click("[data-st10cancel]");
  await ev(`window.__fakeRemoteSet("br.data/st10", ${JSON.stringify(G)}); true`); await sleep(150);
  /* B — 첫 화면 → 시즌 · 시즌·모의 */
  await ev(`location.hash = "#b/st10"; true`);
  await waitFor(`document.querySelector('#s10-now a[href^="#b/st10/go/"]') || document.querySelector('#s10-now [data-s10try]')`, 4000, "B 시즌 1");
  await ev(`location.hash = "#b/mock"; true`); await waitFor(`document.querySelector('.st10-season a[href="#b/st10"]')`, 4000, "B 시즌·모의");
  /* 폰 320 · 390 — 넘침 없음 · 누를 곳 44px · 글자 16 · 탭 이름 안 잘림 */
  for (const w of [320, 390]) {
    await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: 844, deviceScaleFactor: 1, mobile: true });
    for (const h of ["#a/mock", "#a/st10", H(1, 1), H(2, 1)]) {
      await ev(`location.hash = ${JSON.stringify(h)}; true`); await sleep(350);
      if (h === H(2, 1)) { await say("넓이 시험 답"); await click("[data-s10try]"); await sleep(200); }
      const m = await ev(`(() => { const V = document.querySelector("#view .s10-mock, #view .st10"), cw = document.documentElement.clientWidth; if (!V) return { none: 1 };
        return { sw: document.documentElement.scrollWidth, cw, over: [...V.querySelectorAll("*")].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > cw + 1).map(e => e.className || e.tagName).slice(0, 4),
          small: [...V.querySelectorAll(".st10-season .btn, .st10 .btn, .st10 .chip, .st10 summary, .s10-play textarea")].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 43.5).map(e => (e.className || e.tagName) + ":" + Math.round(e.getBoundingClientRect().height)).slice(0, 4),
          font: [...V.querySelectorAll(".s10-play textarea, .s10-ask")].map(e => parseFloat(getComputedStyle(e).fontSize)).filter(f => f < 16),
          tab: [...document.querySelectorAll("#tabbar a")].filter(a => { const t = [...a.childNodes].find(n => n.nodeType === 3), R = document.createRange(); if (!t) return true; R.selectNodeContents(t); return a.scrollWidth > a.clientWidth + 1 || R.getClientRects().length !== 1; }).map(a => a.textContent) }; })()`);
      ok(!m.none && m.sw <= m.cw && !m.over.length && !m.small.length && !m.font.length && !m.tab.length, w + " " + h + ": " + JSON.stringify(m));
    }
  }
  await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  noErrors();
});
P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과"));
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
