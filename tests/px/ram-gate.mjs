/* 램 신호등 읽기 시험 — Chrome 을 띄우지 않는다. 돌리기: node tests/px/ram-gate.mjs */
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { otherRuns, ramGate, ramSignal } from "./cdp.mjs";

delete process.env.BRAINY_RAM_FORCE;   // 바깥에서 켜 둔 강제 실행이 빨강 확인을 가리지 않게
const dir = mkdtempSync(join(tmpdir(), "ram-gate-"));
try {
  const file = join(dir, "신호.json"), now = 2_000_000;
  const put = value => (writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value)), ramSignal(file, now));
  assert.equal(ramSignal(join(dir, "없음.json"), now), "green");                 // 원격·다른 기기
  for (const signal of ["green", "yellow", "red"]) assert.equal(put({ signal, at: now - 60 }), signal);
  assert.equal(put({ signal: "green", at: now - 2701 }), "yellow");               // 오래된 신호는 믿지 않는다
  assert.equal(put({ signal: "green", at: now + 301 }), "yellow");
  for (const bad of ["{", "[]", { signal: "blue", at: now }, { signal: "red", at: "1" }]) assert.equal(put(bad), "yellow");

  mkdirSync(join(dir, "px-chrome-aaaaaa")); mkdirSync(join(dir, "px-chrome-bbbbbb")); mkdirSync(join(dir, "다른-폴더"));
  const old = new Date(Date.now() - 3 * 3600 * 1000);
  utimesSync(join(dir, "px-chrome-bbbbbb"), old, old);
  assert.equal(otherRuns(dir), 1);                                                // 버려진 옛 폴더는 세지 않는다

  assert.equal(await ramGate({ signal: "green", count: () => 9 }), "green");
  await assert.rejects(ramGate({ signal: "red" }), /원격 화면 검사/);
  const said = [], say = text => said.push(text), read = () => "yellow";
  let left = 3;
  assert.equal(await ramGate({ signal: "yellow", read, say, count: () => left-- > 0 ? 1 : 0, step: 1 }), "yellow");
  assert.equal(said.length, 1);                                                   // 기다린다고 한 번 말하고, 끝나면 조용히 시작
  assert.match(said[0], /기다립니다/);
  said.length = 0;
  await ramGate({ signal: "yellow", read, say, count: () => 1, wait: 5, step: 1 });
  assert.match(said.at(-1), /그대로 시작/);                                        // 끝없이 기다리지 않고, 그냥 간 것을 남긴다
  await assert.rejects(ramGate({ signal: "yellow", read: () => "red", say, count: () => 1, wait: 3, step: 1 }), /원격 화면 검사/);
  said.length = 0;
  await ramGate({ signal: "yellow", read, say, count: () => 0 });
  assert.equal(said.length, 0);                                                   // 다른 시험이 없으면 바로, 말없이
  process.env.BRAINY_RAM_FORCE = "1";
  assert.equal(await ramGate({ signal: "red" }), "red");
  delete process.env.BRAINY_RAM_FORCE;
  console.log("✓ 램 신호등 읽기");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
