#!/usr/bin/env node
{ /* 맥이 연 대화 번호 두 모양(mcp:launch:… · mcp:<uuid>)만, 담은 제안일 때만 연다 (2027-01-01 — 새 모양을 못 읽어 결과와 질문이 숨던 일) */
  const assert = require("node:assert/strict"), R = require("../../src/t3-resume.js"), wk = "wk-12345678";
  const v = (th, pick) => R.view({ env: "test-env-0", th, wk, pick, st: "end", at: new Date().toISOString(), runVerified: true, run: "rn-" + "0".repeat(20) }, { wk });
  const id = "mcp:aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
  assert.equal(v(id, "2027-01-01").st, "end"); assert.ok(v("mcp:launch:" + "a".repeat(64), "2027-01-01"));
  assert.equal(v(id, ""), null); assert.equal(v("mcp:../x", "2027-01-01"), null);
  console.log("✓ 맥이 연 대화 번호 모양");
}
/* 🧵 원래 T3 대화 이어 열기 계산 시험 (src/t3-resume.js) — 브라우저 없이 · 꾸민 번호만. 돌리기: node tests/home/t3resume.cjs */
const assert = require("node:assert/strict");
const R = require("../../src/t3-resume.js");
const H = require("../../src/talk-hub.js");
let n = 0, bad = 0;
function t(name, f) { n++; try { f(); console.log("✓ " + name); } catch (e) { bad++; console.log("✗ " + name + "\n  " + e.message); } }

const ENV = "f00df00d-0000-4000-8000-000000000001", TH = "thread-aaaa1111";   /* 꾸민 T3 환경 번호 — 실제 맥 번호를 넣지 않는다 */
const NOW = Date.parse("2026-12-29T03:00:00Z");
const row = { title: "꾸민 일 하나", proj: "꾸민 프로젝트" }, WK = H.handKey(row);
const RUN = "rn-0000000000000000fa1e";   /* 꾸민 실행 번호(rn- + 16진수 20자리) — 맥이 확인한 실행에만 붙는 값 */
const L = (o) => Object.assign({ env: ENV, th: TH, wk: WK, st: "end", sent: "2026-12-29T02:00:00.000Z", last: "2026-12-29T02:30:00.000Z", at: "2026-12-29T11:55:00+09:00", more: 0, runVerified: true, run: RUN }, o);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

t("맞는 이음 — 원래 대화 주소 · 보낸 초안 기준 · 끝남은 승인 · 완료가 아니라고", () => {
  const v = R.view(L(), { wk: WK, now: NOW });
  assert.match(v.label, /^보낸 초안 기준 /); assert.equal(v.run, RUN);
  assert.equal(v.href, "t3code://threads/" + ENV + "/" + TH);
  assert.match(v.label, /승인 · 태스크 완료가 아니에요/);
  assert.deepEqual(v.notes, []);
});
t("같은 일 번호가 다르면(같은 이름 · 다른 프로젝트) 안 보임", () => {
  assert.equal(R.view(L(), { wk: H.handKey({ title: row.title, proj: "다른 프로젝트" }), now: NOW }), null);
  assert.equal(R.view(L(), { wk: "", now: NOW }), null);
  assert.equal(R.view(L({ wk: "wk-zz" }), { wk: "wk-zz", now: NOW }), null);
});
t("번호 모양이 이상하면 안 보임(주소 끼워 넣기 막기)", () => {
  assert.equal(R.view(L({ th: "../x\" onclick=1" }), { wk: WK, now: NOW }), null);
  assert.equal(R.view(L({ env: "" }), { wk: WK, now: NOW }), null);
  assert.equal(R.view(null, { wk: WK }), null);
  assert.equal(R.view("t3code://threads/a/b", { wk: WK }), null);
});
t("한글 조합(NFD) 이름도 같은 번호", () => {
  assert.equal(H.handKey({ title: row.title.normalize("NFD"), proj: row.proj.normalize("NFD") }), WK);
});
t("실행 중 — 맥이 본 지 30분 안이면 「보였어요」, 넘으면 단정하지 않음", () => {
  assert.match(R.view(L({ st: "run", at: "2026-12-29T11:50:00+09:00" }), { wk: WK, now: NOW }).label, /실행 중으로 보였어요/);
  const v = R.view(L({ st: "run", at: "2026-12-29T10:00:00+09:00" }), { wk: WK, now: NOW });
  assert.match(v.label, /그때는 실행 중 · 지금 상태는 T3에서 확인|그때는 실행 중이었어요/);
  assert.doesNotMatch(v.label, /보였어요/);
});
t("오래된 기록(6시간 넘음 · 시각 없음)은 다를 수 있다고", () => {
  assert.ok(R.view(L({ at: "2026-12-28T12:00:00+09:00" }), { wk: WK, now: NOW }).notes.some(x => /오래된 기록/.test(x)));
  assert.ok(R.view(L({ at: "" }), { wk: WK, now: NOW }).notes.some(x => /오래된 기록/.test(x)));
});
t("홈에서 그 뒤에 초안 열기를 또 눌렀으면 — 지난 결과를 새 요청 결과로 보지 말라고", () => {
  assert.match(R.view(L(), { wk: WK, now: NOW, sent: "2026-12-29T02:40:00.000Z" }).label, /^최근 초안 실행 미확인/);
  assert.ok(R.view(L(), { wk: WK, now: NOW, sent: "2026-12-29T02:40:00.000Z" }).notes.some(x => /그 요청의 결과로 보지/.test(x)));
  assert.deepEqual(R.view(L(), { wk: WK, now: NOW, sent: "2026-12-29T01:59:00.000Z" }).notes, []);
});
t("다른 원래 대화가 더 있으면 수를 알림 · 상태 모름", () => {
  assert.ok(R.view(L({ more: 2 }), { wk: WK, now: NOW }).notes.some(x => /다른 원래 대화 2개/.test(x)));
  assert.match(R.view(L({ st: "zzz" }), { wk: WK, now: NOW }).label, /실행 상태 미확인/);
  assert.match(R.view(L({ st: "stop" }), { wk: WK, now: NOW }).label, /멈췄어요/);
  assert.match(R.view(L({ st: "idle" }), { wk: WK, now: NOW }).label, /실행 기록이 없어요/);
});
t("실행 확인 표시가 없으면 상태를 말하지 않음 — 미확인 · 원래 대화 이어 열기는 그대로", () => {
  for (const o of [{ runVerified: undefined }, { runVerified: false }, { runVerified: "true" }, { run: undefined }, { run: "" }, { run: "a b<c" }, { run: 12345678 }, { run: "run-fake-0000-0001" }, { run: "rn-0000000000000000FA1E" }, { run: "rn-0000000000000000fa1" }, { run: "rn-0000000000000000fa1e0" }, { st: "unknown" }, { st: "" }, { at: "" }]) {
    const v = R.view(L(Object.assign({ st: "run", at: "2026-12-29T11:59:00+09:00" }, o)), { wk: WK, now: NOW });
    assert.ok(v, JSON.stringify(o)); assert.equal(v.st, "unk", JSON.stringify(o)); assert.equal(v.verified, false);
    assert.match(v.label, /실행 상태 미확인/); assert.doesNotMatch(v.label, /실행 중|끝났|멈췄/);
    assert.equal(v.href, "t3code://threads/" + ENV + "/" + TH);
  }
  assert.equal(R.view(L({ runVerified: undefined }), { wk: H.handKey({ title: row.title, proj: "다른 프로젝트" }), now: NOW }), null, "다른 일이면 미확인 줄도 없음");
  assert.equal(R.view(L(), { wk: WK, now: NOW }).verified, true);
});
t("터치 기기 — 단추 없이 맥 안내만 · 줄 붙이기는 새 초안 단추 앞에 하나", () => {
  const go = ["<a>방</a>"], bits = [];
  R.put(go, bits, R.view(L(), { wk: WK, now: NOW, touch: true }), esc, s => s);
  assert.equal(go.length, 1); assert.ok(bits.some(b => /맥 T3 앱에서 이어 열/.test(b)));
  const go2 = ["<a>방</a>"], bits2 = [];
  R.put(go2, bits2, R.view(L(), { wk: WK, now: NOW }), esc, s => "K" + s);
  assert.equal(go2.length, 2); assert.match(go2[1], /data-t3resume href="t3code:\/\/threads\//); assert.match(bits2[0], /보낸 초안 기준 실행이 끝났어요/); assert.match(bits2[0], /맥 확인 K2026/);
  const go4 = [], bits4 = []; R.put(go4, bits4, R.view(L({ st: "unknown" }), { wk: WK, now: NOW }), esc, s => "K" + s);
  assert.match(bits4[0], /실행 상태 미확인/); assert.match(bits4[0], /맥이 본 시각 K2026/); assert.doesNotMatch(bits4[0], /보낸 초안 기준|맥 확인 /); assert.equal(go4.length, 1, "미확인이어도 원래 대화 이어 열기는 그대로");
  const go3 = [], bits3 = []; R.put(go3, bits3, null, esc); assert.equal(go3.length + bits3.length, 0);
});

t("담은 제안으로 만든 대화만 시작 번호를 허용", () => {
  const th = "mcp:launch:" + "a".repeat(64), pick = "2026-12-29";
  const v = R.view(L({ th, pick }), { wk: WK, now: NOW });
  assert.match(v.label, /^담은 제안 기준/);
  assert.equal(v.href, "t3code://threads/" + ENV + "/" + encodeURIComponent(th));
  assert.equal(R.view(L({ th }), { wk: WK }), null);
  assert.equal(R.view(L({ th: th + "/x", pick }), { wk: WK }), null);
});

t("질문과 결과 링크는 검증한 완료 실행의 같은 태스크에서만", () => {
  const file = {id:"a".repeat(16),file:"근거.md"};
  const t3 = L({ pick:"2026-12-29", decide:[{q:"어떤 날?"},{q:"시험",kind:"quiz"},{q:"지난 것",resolved:true}], files:[file,{id:"b".repeat(16),file:"../다른.md"}] });
  const v = R.picked(t3, {wk:WK}), t = {name:row.title,project:row.proj,t3}, arg = RUN + "/" + file.id;
  assert.equal(v.questions.length,1); assert.deepEqual(v.files,[file]);
  assert.equal(R.result([t],arg,H.handKey).task,t);
  assert.equal(R.result([t,t],arg,H.handKey),null);
  assert.equal(R.result([{...t,project:"다른 곳"}],arg,H.handKey),null);
  assert.equal(R.result([t],arg+"abc",H.handKey),null);
  for (const patch of [{runVerified:false},{st:"run"},{st:"stop"},{wk:"wk-01234567"}]) {
    assert.equal(R.picked({...t3,...patch},{wk:WK}),null);
  }
});

console.log(`\n${n - bad}/${n} 통과`); process.exit(bad ? 1 : 0);
