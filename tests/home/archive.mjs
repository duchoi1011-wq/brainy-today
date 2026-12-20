#!/usr/bin/env node
/* 보관 표식 읽기 처리(2026-12-20) — src/brainy-home.html 의 실제 코드 조각을 꺼내 가짜 자료로만 돌린다. 서버 · 브라우저 · 빌드 없음.
   돌리기: node tests/home/archive.mjs
   ① reports.archivedAt → S.reports 에서 빠짐 ② dayend.archivedAt → S.dayend 에서 빠지고 S.deArch 에 남음
   ③ 최근 3일 자동 결산이 보관한 날을 다시 만들지 않음 ④ 보관한 어제 수동 결산 막힘(단추 · 함수) ⑤ 도는 사이 보관되면 덮지 않음
   ⑥ ledger/main.archivedClosedIds 로 closed 의 그 번호만 숨김(items · 다른 칸 그대로) ⑦ 표식 없는 자료 · 새 결산은 그대로 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const SRC = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "brainy-home.html"), "utf8");
const cut = (a, b) => { const i = SRC.indexOf(a); assert.ok(i >= 0, "못 찾음: " + a); const j = SRC.indexOf(b, i); assert.ok(j > i, "끝 못 찾음: " + b); return SRC.slice(i, j); };
const line = (a) => { const i = SRC.indexOf(a); assert.ok(i >= 0, "못 찾음: " + a); return SRC.slice(i, SRC.indexOf("\n", i)); };

const BLOCK = cut("  /* ARCHIVE-BEGIN", "  function dayEndHtml(");          // 도우미 + dayEndRun + dayEndAuto
const CARD = cut("  function dayEndCard() {", "    h += '<p class=\"small muted\">맥이 꺼져");   // 단추 줄까지
const SUBS = [line('db.collection("dayend").onSnapshot('), line('db.doc("ledger/main").onSnapshot('), line('db.collection("reports").orderBy("createdAt", "desc").onSnapshot(')].join("\n");

function make(NOW) {
  const writes = [], subs = {};
  const S = { db: null, readOnly: false, deBusy: {}, dayend: {}, deLive: true, deTried: false, loaded: { main: true }, garmin: { days: [] }, reports: [], ledger: null, sampleOff: true };
  const db = {
    doc: (p) => ({ set: (o) => { writes.push([p, o]); return Promise.resolve(); }, onSnapshot: (cb) => { subs[p] = cb; } }),
    collection: (p) => { const c = { orderBy: () => c, onSnapshot: (cb) => { subs[p] = cb; } }; return c; },
  };
  S.db = db;
  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const env = { window: { BRAINY: { fetch: (p) => S.fetch ? S.fetch(p) : Promise.resolve(null) } }, S, NOW, DAYEND_HOUR: 4, ymd, parse: (s) => new Date(s + "T00:00:00"), dayFacts: () => ({ lines: ["기록"], stats: {} }), softRender: () => {}, calHas: () => true, DOW: "일월화수목금토".split(""), fail: () => {}, db, esc: String, md: String, whenKo: String, feedRow: () => "" };
  const names = Object.keys(env);
  const api = new Function(...names, BLOCK + CARD + "    return h; }\n" + SUBS + "\n return { dayEndRun, dayEndAuto, dayEndCard, isArchived, ledgerView };")(...names.map((k) => env[k]));
  return { S, api, writes, subs };
}
const snap = (docs, fromCache = false) => ({ docs: docs.map(([id, data]) => ({ id, data: () => data })), metadata: { fromCache } });
const doc = (data) => ({ exists: !!data, data: () => data, metadata: { fromCache: false } });
const tick = () => new Promise((r) => setTimeout(r, 0));

let n = 0; const ok = (name) => console.log("✓ " + ++n + " " + name);
const NOW = new Date("2026-12-20T09:00:00");

{ // ① reports
  const { S, subs } = make(NOW);
  subs.reports(snap([["r1", { kind: "daily", date: "2026-12-18", title: "옛 결산", archivedAt: "2026-12-20T00:10:00.000Z" }], ["r2", { kind: "daily", date: "2026-12-19", title: "새 결산" }], ["r3", { kind: "morning", date: "2026-12-20", title: "오늘 아침 계획" }], ["r4", { kind: "daily", archivedAt: "" }]]));
  assert.deepEqual(S.reports.map((r) => r.id), ["r2", "r3", "r4"]);
  ok("reports — archivedAt 있는 것만 빠지고 새 결산 · 오늘 아침 계획 · 빈 표식은 남음");
}
{ // ② ③ dayend 구독 + 자동
  const { S, api, subs, writes } = make(NOW);
  subs.dayend(snap([["2026-12-17", { date: "2026-12-17", status: "끝", archivedAt: "2026-12-20T00:10:00Z" }], ["2026-12-18", { date: "2026-12-18", status: "끝", archivedAt: "2026-12-20T00:10:00Z" }]]));
  assert.deepEqual(Object.keys(S.dayend), []);
  assert.deepEqual(Object.keys(S.deArch).sort(), ["2026-12-17", "2026-12-18"]);
  ok("dayend — 보관한 날은 S.dayend 밖, S.deArch 에 남음");
  api.dayEndAuto(); for (let i = 0; i < 10; i++) await tick();
  assert.deepEqual([...new Set(writes.map((w) => w[0]))], ["dayend/2026-12-19"]);
  ok("자동 결산 — 최근 3일 중 보관한 17·18일은 다시 안 만들고 19일만");
}
{ // ④ 보관한 어제 수동
  const { S, api, subs, writes } = make(NOW);
  subs.dayend(snap([["2026-12-19", { date: "2026-12-19", status: "끝", summary: "옛", archivedAt: "2026-12-20T00:10:00Z" }]]));
  await api.dayEndRun("2026-12-19", true);
  assert.equal(writes.length, 0);
  const h = api.dayEndCard();
  assert.match(h, /data-v="2026-12-19" disabled>어제 결산 보관됨</);
  ok("보관한 어제 — 수동 결산 함수가 안 쓰고 단추는 「어제 결산 보관됨」 꺼짐");
}
{ // ⑤ 도는 사이 보관
  const { S, api, subs, writes } = make(NOW);
  subs.dayend(snap([]));
  let release; S.sampleOff = false; S.sample = () => new Promise((r) => { release = r; });
  const p = api.dayEndRun("2026-12-19", true); await tick(); await tick();
  assert.equal(S.dayend["2026-12-19"].status, "정리하는 중");
  subs.dayend(snap([["2026-12-19", { date: "2026-12-19", status: "정리하는 중", archivedAt: "2026-12-20T00:11:00Z" }]]));
  assert.equal(S.dayend["2026-12-19"], undefined);
  release({ text: "새 글" }); await p;
  assert.equal(writes.filter((w) => w[1].status === "끝").length, 0);
  assert.equal(S.dayend["2026-12-19"], undefined);
  ok("결산이 도는 사이 보관되면 끝난 글로 덮지 않음");
}
{ // ⑥ ⑦ ledger
  const { S, subs } = make(NOW);
  const raw = { items: [{ n: 1, text: "대기" }], closed: [{ n: 3, text: "옛" }, { n: 4, text: "새" }, { n: "5", text: "옛2" }], archivedClosedIds: [3, 5], sent: { 1: "x" } };
  subs["ledger/main"](doc(raw));
  assert.deepEqual(S.ledger.closed.map((x) => x.n), [4]);
  assert.deepEqual(S.ledger.items, raw.items); assert.deepEqual(S.ledger.sent, raw.sent);
  assert.equal(raw.closed.length, 3);
  ok("ledger — archivedClosedIds 번호(숫자 · 글자)만 closed 에서 숨김, items · sent · 원본 그대로");
  subs["ledger/main"](doc({ closed: [{ n: 3 }] }));
  assert.equal(S.ledger.closed.length, 1);
  subs["ledger/main"](doc(null)); assert.equal(S.ledger, null);
  ok("ledger — 표식 없으면 그대로 · 문서 없으면 null");
}
for (const stage of ["첫 저장", "마지막 저장", "읽기 실패", "동기화 전"]) {
  const { S, api, writes } = make(NOW);
  let reads = 0;
  S.deLive = stage !== "동기화 전";
  S.fetch = async () => {
    reads++;
    if (stage === "읽기 실패") throw new Error("offline");
    if (stage === "마지막 저장" && reads === 1) return null;
    return { archivedAt: "2026-12-20T02:00:00Z" };
  };
  await api.dayEndRun("2026-12-19", true);
  assert.equal(writes.length, stage === "마지막 저장" ? 1 : 0);
  assert.equal(S.dayend["2026-12-19"], undefined);
  assert.ok(!S.deBusy["2026-12-19"]);
  if (stage === "읽기 실패") assert.match(api.dayEndCard(), /다시 동기화/);
  ok(stage + " — 서버 보관분 보호");
}
console.log("모두 통과 " + n);
