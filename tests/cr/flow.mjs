/* 강의 실습 진행 지도(src/course-flow.js) — 브라우저 없이 node 로. 공개 저장소라 강의 내용 · 명령은 모두 같은 모양의 가상 예.
   긴 교안 줄 → 짧은 이름 · 명령 · 확인 고리 / 이번 단계 · 그다음(교안 순서) 과 실행 상태(실행 중 · 내 차례 · 멈춤 · 실행 안 함)를 섞지 않음 /
   완료는 볼트 체크로만 / 근거(확인한 결과 · 기록된 다음 단계 · AI 초안 · 근거 파일)는 실제 자료에서만, 단계에 붙이지 않음 /
   끝 · 넘긴 칸 · 합친 칸에 이번 단계 없음 / 「단계 n/m」 따로 세지 않음 / 단계 단추 · 파일 카드 열쇠 고유 / 글 이스케이프. 실행: node tests/cr/flow.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const src = n => readFileSync(new URL("../../src/" + n, import.meta.url), "utf8");
const ctx = vm.createContext({ console, Date, document: { addEventListener() {} } });
ctx.window = ctx;
vm.runInContext(`
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
const inline = s => esc(s).replace(/\`([^\`]+)\`/g, "<code>$1</code>").replace(/\\*\\*([^*]+)\\*\\*/g, "<b>$1</b>");
const cut = (s, n) => { s = String(s || "").replace(/\\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
const pill = st => '<span class="pill ' + st + '">' + st + '</span>';
`, ctx);
vm.runInContext(src("work-media.js"), ctx);
/* 앱 쪽 받침 — 값은 시험마다 바꾼다 */
vm.runInContext(`
var TALKS = {}, TOG_WAIT = {}, CRM = {}, BUSY = null, LIVE = {};
const togId = (cid, key, kind, id) => cid + "|" + key + "|" + kind + "|" + (id || "");
const naItem = it => /해당 없음/.test((it.note || "") + " " + (it.t || ""));
const isListen = x => x.key[0] === "l";
function itemOn(c, x, kind, it){ return !!it.ok || (x.st === "done" && !x.mine); }
function cellOn(c, x){ return x.st === "done"; }
const placeCell = (c, x) => c.id + "-c" + x.key;
const crMedia = (c, x) => CRM[x.key] || [];
function crWaitMe(id){ const T = ((TALKS[id] || {}).turns) || [], a = T[T.length - 1]; return a && a.role === "assistant" && !a.wait && !a.err && /\`\`\`ask/.test(a.content) ? [{ k: "확인", t: "캘린더 로그인했나요" }] : []; }
function crLive(j){ return (LIVE[j.id]) || (j.a && j.a.live && j.a.live.doing) || ""; }
const WT = { busy: () => !!BUSY, cur: () => BUSY, live: () => null, RUN_MAX: 24 * 3600000,
  state(v = {}){ const L = v.turns || []; let mi = -1; for (let i = L.length - 1; i >= 0; i--) if (L[i].role === "user") { mi = i; break; }
    if (mi < 0) return { k: "none" }; const ai = L.slice(mi + 1).find(t => t.role === "assistant");
    if (!ai) return { k: "stop", why: "답이 없어요" };
    if (ai.wait) return Date.now() - Date.parse(ai.at) < this.RUN_MAX ? { k: "run", ai } : { k: "stop", why: "답을 받기 전에 화면이 닫혔어요", ai };
    if (ai.err) return { k: "stop", why: "오류로 멈췄어요", ai };
    return { k: "done", ai }; } };
`, ctx);
vm.runInContext(src("course-check.js").match(/const crRequired = .*;/)[0], ctx);
vm.runInContext(src("course-flow.js"), ctx);
const run = s => vm.runInContext(s, ctx);
const set = (k, v) => { ctx.__v = v; run(k + " = __v"); };

/* ① 긴 교안 줄 → 짧은 이름 · 명령 · 확인 고리 (가상 예: 「도구 연결 5종」) */
const P = t => run("crStepParts")(t);
let p = P("5종 설치·연결 시험, 순서는 무로그인 3개 먼저 → 로그인 2개");
assert.equal(p.name, "5종 설치·연결 시험");
assert.deepEqual([...p.checks], ["순서는 무로그인 3개 먼저", "로그인 2개"]);
p = P("메모장: `npx -y @example/memo-server@latest --port 7001` → list-notes → read-note 호출 확인");
assert.equal(p.name, "메모장");
assert.equal(p.cmds[0].c, "npx -y @example/memo-server@latest --port 7001");
assert.deepEqual([...p.checks], ["list-notes", "read-note 호출 확인"]);
p = P("**사진첩**: npx @example/photo-server@1.2.3(버전 고정) → open-album → thumbnail 확인");
assert.equal(p.name, "사진첩");
assert.equal(p.cmds[0].c, "npx @example/photo-server@1.2.3");
assert.equal(p.cmds[0].note, "버전 고정");
p = P("캘린더: `npx @example/cal-server --http https://cal.example.com/api` → `/login` OAuth → 일정 단위 권한 → 「다가오는 일정 3개」 시험");
assert.equal(p.name, "캘린더");
assert.equal(p.cmds.length, 1);
assert.equal(p.checks[0], "`/login` OAuth");   // 슬래시 명령은 확인할 것 안에 코드로
assert.equal(run("crStepWho")("캘린더: … → /login OAuth"), "together");
assert.equal(run("crStepWho")("메모장: npx -y @example/memo-server"), "brainy");
p = P("우편함: 방법 1 내장 연결 또는 방법 2 mailctl 도구 → 받은 편지 목록 표시 확인");
assert.equal(p.name, "우편함"); assert.equal(p.cmds.length, 0);
assert.equal(P("https://example.com 열어 보기").name, "https://example.com 열어 보기");   // 주소의 : 를 이름 구분으로 보지 않는다
assert.ok(P("가".repeat(60)).name.length <= 34);
console.log("① 긴 줄 → 짧은 이름 · 명령 · 확인 고리 통과");

/* 칸 하나 — 요구 9개(해당 없음 1) 중 3개 체크, 확인 질문 1개 */
const reqs = ["5종 설치·연결 시험, 순서는 무로그인 3개 먼저 → 로그인 2개",
  "메모장: `npx -y @example/memo-server@latest --port 7001` → list-notes → read-note 호출 확인",
  "자막 받기: `npx @example/caption-server@latest` → get-caption 호출 확인",
  "사진첩: npx @example/photo-server@1.2.3(버전 고정) → open-album → thumbnail 확인",
  "캘린더: `npx @example/cal-server --http https://cal.example.com/api` → /login OAuth → 「다가오는 일정 3개」 시험",
  "가계부: `npx @example/ledger-server --http https://ledger.example.com` → OAuth → list_books 확인",
  "우편함: 방법 1 내장 연결 또는 방법 2 mailctl 도구 → 받은 편지 목록 표시 확인",
  "안전 원칙 3가지 <script>alert(1)</script>", "해당 없음 — 다른 운영체제 설정"];
const mk = () => ({ key: "p7", title: "연습 2 도구 연결 5종", st: "doing",
  req: reqs.map((t, i) => ({ id: "r" + (i + 1), t, ok: i >= 4 && i <= 6 })), chk: [{ id: "q1", t: "왜 무로그인 먼저?", q: "왜 무로그인을 먼저 하나요?" }] });
const c = { id: "cc", name: "가상 강의" };
let x = mk();
const F = () => run("crFlow")(c, x);
const H = () => run("crFlowHtml")(c, x);
const st = (f, z) => run("crStepState")(f, z)[2];
const keys = h => [...h.matchAll(/data-lb="([^"]+)\|\d+"/g)].map(m => m[1]);
const lbs = h => [...h.matchAll(/data-lb="([^"]+)"/g)].map(m => m[1]);

let f = F();
assert.equal(f.mode, "idle");
assert.equal(f.all.length, 9);   // 해당 없음 1 빼고 요구 8 + 확인 질문 1
assert.equal(f.doneN, 3);
assert.equal(f.focus.id, "r1"); assert.equal(f.next.id, "r2");
assert.equal(st(f, f.focus), "이번 단계"); assert.equal(st(f, f.next), "그다음");
assert.equal(st(f, f.steps[3]), "남음"); assert.equal(st(f, f.steps[4]), "완료"); assert.equal(st(f, f.steps[8]), "해당 없음");
let h = H();
assert.ok(/실행 안 함/.test(h) && /교안 순서상 이번 단계는 1\. 5종 설치·연결 시험/.test(h), "실행 상태와 교안 위치를 따로 말함");
assert.ok(!/실행 중|진행 중|하는 중/.test(h), "돌지 않을 때 실행 중이라고 쓰지 않음");
assert.ok(!/지금 차례|>다음</.test(h), "옛 말(지금 차례 · 다음) 섞지 않음");
assert.ok(!/단계 \d+\/\d+/.test(h), "「단계 n/m」을 따로 세지 않음");
assert.equal((h.match(/확인한 결과 기록이 없어요/g) || []).length, 1, "기록 없음은 위에서 한 번");
assert.ok(!/기록은 아직 없어요/.test(h), "단계마다 되풀이하지 않음");
assert.ok(!/<script>/.test(h) && /&lt;script&gt;/.test(h), "글 이스케이프");
assert.ok(/<pre class="cf-cmd"><code>npx -y @example\/memo-server/.test(h), "명령은 펼친 곳에 코드로");
assert.ok(/<b class="cf-t">2\. 메모장<\/b>/.test(h), "줄 이름은 번호 + 짧게");
assert.ok(/<details data-cfk="cc-cp7\|req:r1" open>/.test(h), "이번 단계는 펼쳐 둔다");
/* 단계 단추 줄 — 모든 단계가 누르는 단추, 열쇠는 목록의 펼치는 칸과 같다 */
const go = [...h.matchAll(/data-cf-go="([^"]+)"/g)].map(m => m[1]);
assert.equal(go.length, 10, "넘치는 단계까지 전부 단추");
go.forEach(k => assert.ok(h.includes(`data-cfk="${k}"`), "단추마다 펼칠 단계가 있음: " + k));
assert.equal(new Set(go).size, go.length, "단추 열쇠 고유");
console.log("② 기록 없는 칸 · 이번 단계 · 그다음 · 실행 안 함 · 단계 단추 통과");

/* ③ 진행.md 없이 자동 진행 자료만 — 확인한 결과 · 기록된 다음 단계 · AI 초안(확인 전) · 근거 파일. 단계에는 붙이지 않음 */
const autoLog = { p: "자동 진행 기록.md", k: "md", at: "2026-12-20 01:53", t: "자동 진행 기록", x: [
  "# 자동 진행 기록 — 가상 강의 · 연습 2", "", "맥 자동 진행이 만든 자료입니다.", "", "## 자료 1개", "",
  "### 1. 연습 2 도구 연결 5종 — 로그인 2개 연결됨, 3개 남음 <b>",
  "- 상태: 검토 대기 · AI 초안 · 만든 때 12-20 01:53 · 기준판 abc123",
  "- 요약: 남은 3종의 설치·확인 순서 초안입니다.",
  "- 파일: 자동 진행 · 연습 2 초안 (k1).md", "", "> 기록 지문 0000"].join("\n") };
const draft = { p: "자동 진행 · 연습 2 초안 (k1).md", k: "md", at: "2026-12-20 01:53", t: "초안", x: "> AI 초안\n\n요약: 남은 3종\n\n## 초안\n\n### 0. 지금 상태\n- 남음 3" };
const test = { p: "연결 시험 2026-12-21.md", k: "md", at: "2026-12-21 13:49", t: "연결 시험", x: [
  "# 연결 시험 · 연습 2", "", "2026-12-21 13:49 · 맥에서 확인", "", "## 확인 결과", "",
  "캘린더·가계부의 기존 연결로 계정과 목록을 조회했다.", "메모장도 도구 목록에서 연결됨으로 보였다.", "", "## 다음 단계", "",
  "자막 받기와 사진첩은 설치와 실제 기능 시험을 따로 확인한다. 전체를 완료 처리하지 않았다."].join("\n") };
set("CRM", { p7: [autoLog, draft] });
f = F(); h = H();
assert.equal(f.ev.real, false); assert.equal(f.ev.drafts.length, 1);
assert.equal(f.ev.drafts[0].state.split(" · ")[0], "검토 대기");
assert.ok(/AI 초안 · 확인 전 1/.test(h) && /검토 대기/.test(h) && /남은 3종의 설치·확인 순서 초안입니다/.test(h), "기록이 없으면 초안을 상태 · 요약과 함께");
assert.ok(!/기준판/.test(h), "기준판 지문은 숨김");
assert.ok(/&lt;b&gt;/.test(h) && !/<b>\s*$/.test(h), "초안 제목 이스케이프");
assert.ok(/근거 파일 2/.test(h), "초안 사본 · 자동 진행 기록 두 파일을 열 수 있게");
assert.ok(f.steps.every(z => !z.recs.length && !z.files.length), "자료를 단계에 짐작해 붙이지 않음");
assert.equal(f.doneN, 3, "자료가 있어도 완료가 바뀌지 않음");
set("CRM", { p7: [autoLog, draft, test] });
f = F(); h = H();
assert.equal(f.ev.real, true);
assert.equal(f.ev.got.src, "연결 시험 2026-12-21");
assert.ok(/확인한 결과 <span class="cf-src2">연결 시험 2026-12-21 · 12\/21 13:49<\/span><\/p><p>캘린더·가계부의 기존 연결로 계정과 목록을 조회했다\. 메모장도/.test(h), "확인 결과 단락");
assert.ok(/기록된 다음 단계 <span class="cf-src2">연결 시험 2026-12-21/.test(h) && /자막 받기와 사진첩은/.test(h), "다음 단계 단락");
assert.ok(/<details class="cf-loose"><summary>AI 초안 1 · 확인 전/.test(h), "실제 기록이 있으면 초안은 접어 둠");
assert.ok(/근거 파일 3/.test(h));
assert.equal(f.focus.id, "r1", "자료의 「다음 단계」 글로 이번 단계를 옮기지 않음");
assert.ok(f.steps.every(z => !z.recs.length), "확인 결과도 단계에 붙이지 않음");
console.log("③ 진행.md 없는 칸 — 확인한 결과 · 다음 단계 · 초안 · 근거 파일 통과");

/* ④ 진행.md 기록 — 최신 실제 기록 · 다음이 먼저 / 체크 전에는 완료 아님 / [요구ID] 줄만 단계에 / 단계에 안 붙은 기록 */
const log = { p: "진행.md", k: "md", at: "2026-12-22 10:30", x: [
  "12/22 10:30 · [r2] 메모장 연결하고 list-notes 호출 성공 · 2 메모장 결과.md · [r3] 자막 받기",
  "12/22 10:10 · [r1] 무로그인 3개부터 순서 정함 · 1 순서.md · 다음",
  "12/22 10:00 · 폴더 만듦"].join("\n") };
set("CRM", { p7: [log, test, autoLog, draft, { p: "2 메모장 결과.md", k: "md", at: "2026-12-22 10:30", t: "결과" }, { p: "1 순서.md", k: "md", at: "2026-12-22 10:10", t: "순서" }] });
f = F();
assert.equal(f.steps[1].done, false, "기록만으로 완료가 되지 않는다");
assert.equal(f.steps[1].recs.length, 1); assert.equal(f.steps[1].files.length, 1);
assert.equal(f.focus.id, "r3", "맨 위 줄의 다음 [r3] 이 이번 단계");
assert.equal(st(f, f.steps[1]), "기록 있음 · 확인 전");
assert.equal(f.next.id, "r4");
assert.equal(f.loose.length, 1);
assert.equal(f.ev.got.src, "진행.md"); assert.equal(f.ev.got.text, "메모장 연결하고 list-notes 호출 성공");
assert.equal(f.ev.next.src, "진행.md"); assert.equal(f.ev.next.text, "자막 받기");
h = H();
assert.ok(/확인한 결과 <span class="cf-src2">진행\.md · 12\/22 10:30<\/span><\/p><p>메모장 연결하고 list-notes 호출 성공/.test(h), "진행.md 최신 줄이 먼저");
assert.ok(/진행\.md 기록이 붙은 단계 2개/.test(h));
assert.ok(/단계에 안 붙은 기록 1/.test(h));
assert.ok(/data-lb="cf\|cc-cp7\|req:r2\|0"/.test(h), "단계 근거 파일 카드");
const ks = keys(h);
assert.ok(ks.includes("cfe|cc-cp7"), "맨 위 근거 파일 카드");
const lb = lbs(h);
assert.equal(new Set(lb).size, lb.length, "파일 카드 열쇠가 덩이마다 고유(같은 열쇠 · 번호가 두 번 없음)");
assert.ok(new Set(ks).size >= 2, "근거 · 단계 카드가 다른 열쇠");
console.log("④ 진행.md 최신 기록 우선 · 근거 파일 · 체크 전 완료 아님 · 다음 단계 가리킴 통과");

/* ⑤ 실행 중 — 대화 문서가 기다림일 때만, 단계 줄에는 「실행 중」 없음 · 오래된 기다림은 멈춤 · 이 화면에서 도는 중 */
const now = new Date().toISOString(), old = new Date(Date.now() - 25 * 3600000).toISOString();
set("CRM", {});
set("TALKS", { "cc-cp7": { turns: [{ role: "user", content: "진행", at: now }, { role: "assistant", content: "", wait: true, at: now, live: { doing: "메모장 설치하는 중" } }] } });
f = F(); assert.equal(f.mode, "run"); assert.equal(f.doing, "메모장 설치하는 중");
h = H(); assert.ok(/● Brainy 실행 중/.test(h) && /지금: 메모장 설치하는 중/.test(h));
assert.equal(st(f, f.focus), "이번 단계", "실행 중이어도 단계 줄은 교안 위치만");
assert.equal((h.match(/실행 중/g) || []).length, 1, "실행 중은 상태 줄 한 곳");
assert.ok(/<span class="pill doing">doing<\/span>/.test(run("crHeadPill")(c, x, "doing")), "실제로 돌 때만 지도 상태 「하는 중」 그대로");
set("TALKS", { "cc-cp7": { turns: [{ role: "user", content: "진행", at: old }, { role: "assistant", content: "", wait: true, at: old }] } });
f = F(); assert.equal(f.mode, "stop"); h = H(); assert.ok(!/실행 중/.test(h), "하루 넘은 기다림은 실행 중 아님"); assert.ok(/■ 멈춤/.test(h));
set("TALKS", {}); set("BUSY", "cc-cp7"); assert.equal(F().mode, "run");
set("BUSY", "cc-cOTHER"); assert.equal(F().mode, "idle", "다른 칸이 돌 때 이 칸은 실행 중 아님");
assert.ok(/시작한 칸/.test(run("crHeadPill")(c, x, "doing")) && !/하는 중/.test(run("crHeadPill")(c, x, "doing")), "돌지 않는 칸 머리에 「하는 중」 없음");
set("BUSY", null);
console.log("⑤ 실행 중은 실제 기다림 · 상태 줄 한 곳 · 오래된 기다림은 멈춤 · 머리 알약 통과");

/* ⑥ 내 차례 — ask 블록이 남으면 ✋ · 답하러 단추 */
set("TALKS", { "cc-cp7": { turns: [{ role: "user", content: "진행", at: now }, { role: "assistant", content: "캘린더 로그인 필요\n```ask\n확인: 캘린더 로그인했나요\n```", at: now }] } });
f = F(); assert.equal(f.mode, "me"); assert.equal(st(f, f.focus), "이번 단계 · 내 답 기다림");
h = H(); assert.ok(/✋ 내 차례 1/.test(h) && /data-wt-end/.test(h));
set("TALKS", {});
console.log("⑥ 내 차례 통과");

/* ⑦ 확인 질문 · 다 맞춤 · 끝 · 넘긴 칸 · 합친 칸(이번 단계 강조 없음) · 듣기 칸 */
set("CRM", {}); x = mk(); x.req.forEach(it => { it.ok = true; });
f = F(); assert.equal(f.focus.kind, "chk"); assert.equal(f.mode, "idle");
h = H(); assert.ok(/확인 질문은 내가 답해요/.test(h));
x.chk[0].ok = true; f = F(); assert.equal(f.mode, "met"); h = H(); assert.ok(/끝 표시 전/.test(h) && !/이 칸 끝/.test(h), "체크 다 됐어도 끝 표시 전엔 끝이라고 하지 않음");
x.st = "done"; assert.equal(F().mode, "done"); assert.ok(/✅ 이 칸 끝/.test(H()));
for (const [stv, mode] of [["skip", "skipcell"], ["merged", "merged"], ["done", "done"]]) {
  x = mk(); x.st = stv; if (stv === "done") x.mine = true;   // 내 체크로 끝낸 칸 — 열린 요구가 남아도
  f = F(); assert.equal(f.mode, mode);
  assert.equal(f.focus, null, mode + " 칸에는 이번 단계 없음"); assert.equal(f.next, null);
  h = H(); assert.ok(!/이번 단계|그다음/.test(h) && !/class="cf-s now/.test(h) && !/ open>/.test(h), mode + " 칸은 강조 · 펼침 없음");
  assert.match(run("crFlowHead")(c, x), /전체 흐름 보기/); assert.equal(run("crFlowMini")(c, x, { more: true }), "");
}
x = { key: "l3", title: "듣기", st: "todo", req: [], chk: [] };
assert.equal(F().mode, "listen"); assert.ok(/🎧 듣기 칸/.test(H())); assert.equal(run("crFlowMini")(c, x), ""); assert.equal(run("crFlowHead")(c, x), "");
x = mk(); x.req[0].skip = true; f = F(); assert.equal(f.focus.id, "r2"); assert.equal(st(f, f.steps[0]), "넘김");
console.log("⑦ 확인 질문 · 다 맞춤 · 끝 · 넘김 · 합침 · 듣기 통과");

/* ⑧ 작게 한 줄 — 시작 카드(폰에서 진행 탭 + 그 단계 펼침) · 지금 탭 · 머리. 상태 줄 · 점 줄은 진행 칸에만 */
x = mk(); set("CRM", {});
let m = run("crFlowMini")(c, x, { more: true });
assert.ok(/이번 단계<\/b> 1\. 5종 설치·연결 시험/.test(m) && /그다음<\/b> 2\. 메모장/.test(m));
assert.ok(/data-wt-tab="side" data-cf-go="cc-cp7\|req:r1"/.test(m), "폰 단추는 진행 탭 + 이번 단계 펼침");
assert.ok(!/cf-st|cf-track/.test(m), "시작 카드에 상태 줄 · 점 줄 중복 없음");
m = run("crFlowMini")(c, x, { banner: false }); assert.ok(!/cf-st|cf-track|data-wt-tab/.test(m));
const hd = run("crFlowHead")(c, x);
assert.ok(/전체 흐름 보기 · 5종 설치·연결 시험/.test(hd) && /data-cf-top/.test(hd));
x.title = '<img src=x onerror="1">'; x.req[0].t = '"<b>따옴표</b>": 확인'; set("CRM", { p7: [{ p: '"a<b>".md', k: "md", at: "2026-12-22 10:00", x: "## 확인 결과\n<i>결과</i> & \"따옴표\"" }] });
h = H(); m = run("crFlowMini")(c, x, { more: true });
assert.ok(!/<b>따옴표|<i>결과|<img/.test(h + m) && /&lt;i&gt;결과&lt;\/i&gt; &amp; &quot;따옴표&quot;/.test(h), "근거 · 이름 이스케이프");
console.log("⑧ 시작 카드 · 지금 탭 · 머리 · 이스케이프 통과");

/* 첫 카드의 대화와 교안 진척을 구별한다. */
x = mk();
set("CRM", { p7: [{ ...log, x: "12/22 11:00 · [r1] 연결 시험을 마침 · 만든 파일: 1 순서.md · 다음: 결과 확인" }, { p: "1 순서.md", k: "md" }] });
f = F();
assert.equal(f.focus.files.length, 1);
assert.equal(f.focus.done, false);
const action = run("crAction"), card = run("crActionHtml");
assert.equal(action(f).tab, "chat");
assert.match(card(f, action(f)), /대조해 달라고/);
f.mode = "me"; f.me = [{ k: "정할 것", t: "기록에 넣을까요?", opts: ["넣기", "<보류>"] }];
assert.equal(action(f).tab, "chat");
const first = card(f, action(f));
for (const word of [x.title + " → 대화", "기록에 넣을까요?", "넣기 / &lt;보류&gt;", "연결 시험을 마침"]) assert.ok(first.includes(word));
f.mode = "run"; f.me = []; f.doing = "표를 만드는 중";
assert.match(card(f, action(f)), /표를 만드는 중/);
set("CRM", {});
assert.match(action(F()).text, /무로그인/);
console.log("⑨ 첫 카드 · 실제 질문과 결과 · 체크 전 기록 · 실행과 교안 구분 통과");

vm.runInContext(src("course-now.js"), ctx);
vm.runInContext("const nextCell = c => c.first;", ctx);
c.first = {key: "p1"};
const recent = {id: "cc-cp7", w: {x}}, other = {id: "cc-cp8", w: {x: { ...x, key: "p8" }}};
const today = sel => run("crTodayCell")(c, [other, recent], sel).key;
const talk = a => ({turns: [{role: "user"}, {role: "assistant", at: now, ...a}]});
set("TALKS", {"cc-cp7": talk({content: "```ask"}), "cc-cp8": talk({wait: true})});
assert.equal(today(), "p7");
assert.equal(today({how:"focus"}), "p1");
set("TALKS", {"cc-cp7": talk({content: "답함"}), "cc-cp8": talk({wait: true})});
assert.equal(today(), "p8");
assert.equal(run("crHeadPill")(c, other.w.x, "todo"), '<span class="pill doing">doing</span>');
set("TALKS", {});
assert.equal(today(), "p1");
console.log("⑩ 다른 칸에 내 답 대기 → 실행 중 → 추천 순서 및 직접 연 태스크 통과");

/* ⑪ 실제 위치와 연결된 자료, 열람·초안과 체크를 구분한다. */
x = mk();
const mklog = step => ({...log, x:"12/22 11:00 · [r1] " + step + " · 만든 파일: 작업.md · 다음: 확인"});
const doneFile = {p:"작업.md",k:"md",x:"지시: @재료/분기.csv 매출 합계"};
set("CRM",{p7:[mklog("작업 위치: 예시 앱 → 표를 만들었어요"),doneFile]});
f = F();
const source = run("crStepSource"), plan = run("crStepPlan"), help = run("crStepHelp");
assert.deepEqual([...source(f.focus)],["작업 위치","예시 앱"]);
assert.equal(f.focus.done,false);
assert.match(run("crActionFiles")(f),/cfnow\|cc-cp7\|req:r1/);
assert.match(plan(f,f.focus).draft,/기존 결과와 교안을 대조/);
assert.match(help(f,f.focus),/data-cf-draft="req:r1"/);
assert.equal(plan(f,f.steps[4]),null);
assert.equal(plan(f,f.steps[8]),null);
assert.match(plan(f,f.steps.at(-1)).draft,/왜 무로그인을 먼저/);
for (const mode of ["me","run","stop"]) {
  assert.doesNotMatch(help({...f,mode},f.focus),/data-cf-draft/);
}
set("CRM",{p7:[mklog("표 작성"),doneFile,{p:"다른.md",k:"md",x:"지시: @다른/자료.csv"}]});
assert.deepEqual([...source(F().focus)],["사용한 자료","@재료/분기.csv"]);
assert.deepEqual([...source(F().steps[1])],[]);
assert.match(H(),/교안 명령|메모장/);
assert.doesNotMatch(H(),/@다른/);
set("CRM",{p7:[{p:"보고서.md",k:"md",x:"## 교안과 다르게 한 것\n- <img> 대체\n## 참고\n다른 내용"}]});
assert.match(run("crReportNotes")(F()),/&lt;img&gt; 대체/);
assert.doesNotMatch(run("crReportNotes")(F()),/다른 내용/);
console.log("⑪ 위치·근거 범위·단계별 초안·결정 대기·보고서 차이 통과");
