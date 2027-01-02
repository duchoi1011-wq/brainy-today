/* 램 신호등 읽기 시험 — Chrome 을 띄우지 않는다. 돌리기: node tests/px/ram-gate.mjs */
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { otherRuns, ramGate, ramSignal } from "./cdp.mjs";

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
  let left = 2, asked = 0;
  assert.equal(await ramGate({ signal: "yellow", count: () => (asked++, left--), step: 1 }), "yellow");
  assert.equal(asked, 3);                                                         // 다른 시험이 끝날 때까지 기다림
  asked = 0;
  await ramGate({ signal: "yellow", count: () => (asked++, 1), wait: 5, step: 1 });
  assert.ok(asked >= 5 && asked <= 7);                                            // 끝없이 기다리지 않는다
  process.env.BRAINY_RAM_FORCE = "1";
  assert.equal(await ramGate({ signal: "red" }), "red");
  delete process.env.BRAINY_RAM_FORCE;
  console.log("✓ 램 신호등 읽기");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
