// node tests/saver-stream.mjs — 맥에서 온 실시간 조각과 공통 절약 스위치. 외부 요청 없음.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const src = readFileSync(new URL("../shim.js", import.meta.url), "utf8");
function section(start, end) {
  const pos = src.indexOf(start), stop = src.indexOf(end, pos);
  assert(pos >= 0 && stop > pos);
  return src.slice(pos, stop);
}
const aiWait = { test: { text: "" } };
const context = vm.createContext({ aiWait, aiOut(id, o) { aiWait[id] = o; } });
vm.runInContext(section("function aiLive(", "function aiStop("), context);
function send(msg) { context.aiLive("test", { status: "쓰는 중", ...msg }); }
send({ at: 0, add: "📊" });
send({ at: 2, unit: "utf16", add: " 광고" });
send({ at: 7, unit: "utf16", add: "잘못된 조각" });
assert.equal(aiWait.test.text, "📊 광고");
send({ at: 4, add: " 예시" }); // 이전 맥에서 보낸 글자 위치
assert.equal(aiWait.test.text, "📊 광고 예시");
send({ full: 1, text: "새 답" });
assert.equal(aiWait.test.text, "새 답");

let click, writes = 0, finish;
const attrs = {}, state = { read: false, on: false, mac: true, applied: true };
const button = {
  dataset: {}, classList: { toggle() {} }, querySelector: () => ({}),
  setAttribute(k, v) { attrs[k] = v; }, addEventListener(k, cb) { click = cb; }
};
Object.assign(context, {
  uid: "test", bs: { saverRead: false }, saverState: () => state, saverOn: () => state.on,
  bsRead() {}, bsSay() {}, saverFns: [],
  saverSet(on) {
    writes++;
    return new Promise(resolve => { finish = () => { state.on = on; resolve(state); }; });
  }
});
vm.runInContext(section("function mountSaver(", "var SAVER_PATH"), context);
context.mountSaver(button);
context.mountSaver(button);
assert.equal(context.saverFns.length, 1);
click();
assert.equal(writes, 0);
state.read = context.bs.saverRead = true;
context.saverFns[0](state);
click(); click();
assert.equal(writes, 1);
assert.equal(attrs["aria-disabled"], "true");
finish();
await new Promise(resolve => setImmediate(resolve));
assert.equal(attrs["aria-pressed"], "true");
assert.equal(attrs["aria-disabled"], "false");
state.on = false;
context.saverFns[0](state);
assert.equal(attrs["aria-pressed"], "false");
console.log("실시간 답·절약 버튼 통과");
