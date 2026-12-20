#!/usr/bin/env node
/* 운동 자세 · 테스터용 판(fit/) 판정 확인 — 브라우저 없이 fit/fit.js 의 judge 만 돌린다.
   돌리기: node tests/fit/judge.cjs */
const path = require("path");
global.window = { addEventListener(){} };
global.document = { readyState: "loading", getElementById: () => null, querySelectorAll: () => [], addEventListener(){} };
global.location = { hash: "" };
global.localStorage = { _s: {}, getItem(k){ return this._s[k] ?? null; }, setItem(k, v){ this._s[k] = v; } };
global.addEventListener = () => {};
require(path.join(__dirname, "..", "..", "fit", "fit.js"));
const F = window.FIT, ex = id => F.EX.find(e => e.id === id);
let fail = 0;
const t = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); console.log((ok ? "✓ " : "✗ ") + n + (ok ? "" : " → " + JSON.stringify(got))); if (!ok) fail++; };
t("스쿼트 깊게 앉음 = 맞음", F.judge(ex("squat"), { kn: 70, tr: 30 }).lv, "ok");
t("스쿼트 얕음 = 고칠 곳", F.judge(ex("squat"), { kn: 130, tr: 30 }), { lv: "bad", why: "조금 더 앉아요" });
t("스쿼트 조금 얕음 = 거의", F.judge(ex("squat"), { kn: 115, tr: 20 }).lv, "near");
t("스쿼트 많이 숙임", F.judge(ex("squat"), { kn: 90, tr: 70 }).why, "가슴을 더 세워요");
t("런지 맞음", F.judge(ex("lunge"), { fk: 92, rk: 95, tr: 10 }).lv, "ok");
t("런지 뒷무릎 높음", F.judge(ex("lunge"), { fk: 92, rk: 130, tr: 10 }).why, "뒷무릎을 바닥 쪽으로 더 내려요");
t("푸시업 엉덩이 처짐", F.judge(ex("pushup"), { el: 90, hp: 140 }).why, "엉덩이가 처지지 않게 일자로 펴요");
t("푸시업 맞음", F.judge(ex("pushup"), { el: 85, hp: 178 }).lv, "ok");
t("못 잰 값은 건너뜀", F.judge(ex("lunge"), { fk: null, rk: null, tr: null }).lv, "ok");
process.exit(fail ? 1 : 0);
