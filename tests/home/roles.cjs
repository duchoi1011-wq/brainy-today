/* 독립 모의 시험. 설정 외 쓰기·중복 클릭·저장 실패·충돌·사본·첫 설정을 확인한다. */
const assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm");
const path = "config/work-roles", note = {}, attrs = {}, writes = [];
let click, receive, retry, fail, data = null, at = null;
const button = {
  disabled: true, querySelector: () => ({}),
  addEventListener: (_, fn) => { click = fn; },
  setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: k => { delete attrs[k]; }
};
const BRAINY = {
  conn: () => ({ authed: true }),
  async read(p) { assert.equal(p, path); if (fail === "read") throw Error(); return {data, at}; },
  async put(p, d, v) {
    writes.push([p, d.on, v]);
    if (fail === "conflict") { data = {on: false}; throw {code: fail}; }
    if (fail) throw Error();
    data = d; at = "updated"; // 즉시 알림이 없어도 표시
  }
};
const env = {window: {BRAINY}, BRAINY, document: {getElementById: id => id === "hm-roles" ? button : note},
  setTimeout(fn, ms) { if (ms === 10000) retry = fn; }, clearTimeout() {}};
vm.runInNewContext(fs.readFileSync(__dirname + "/../../src/home-roles.js", "utf8"), env);
env.mountWorkRoles()({doc(p) { assert.equal(p, path); return {onSnapshot(fn) {receive = fn;}}; }});
const snap = fromCache => receive({metadata: {fromCache}, data: () => data});
const state = expected => assert.equal(attrs["aria-pressed"], expected);
(async () => {
  snap(true); assert.equal(button.disabled, true);
  retry(); assert.equal(button.disabled, false); state(undefined);
  snap(false); state("false");
  await Promise.all([click(), click()]); state("true");
  assert.deepEqual(writes, [[path, true, null]]);
  assert.match(note.textContent, /Claude/);
  fail = "write"; await click(); state("true"); assert.match(note.textContent, /저장/);
  fail = "conflict"; await click(); state("false"); assert.match(note.textContent, /먼저/);
  fail = "read"; await click(); state(undefined);
  fail = null; await click(); state("false");
  data = {on:true}; await click(); state("true"); assert.equal(writes.length, 3);
  await click(); state("false"); assert.match(note.textContent, /자동/);
  assert.deepEqual(writes.at(-1), [path, false, "updated"]);
  data = {on:true}; snap(false); state("true"); assert.equal(note.textContent, "");
  data = {on:"false"}; snap(false); state("false");
  console.log("홈 임시 역할 배정 시험 통과");
})().catch(e => { console.error(e); process.exitCode = 1; });
