/* 아주 작은 Chrome DevTools 연결 — 설치할 것 없이(Node 내장 WebSocket · fetch) 맥의 Chrome 을 머리 없이 띄워 쓴다 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { constants, tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = ms => new Promise(r => setTimeout(r, ms));

// process.exit()과 처리되지 않은 예외에서도 실행되도록 정리는 동기로 한다.
const active = new Set();
const signals = ["SIGINT", "SIGTERM", "SIGHUP"];
function closeAll() {
  for (const close of active) close();
}
function onSignal(signal) {
  process.exit(128 + constants.signals[signal]);
}

export async function launch({ port = 9300 + Math.floor(Math.random() * 500), width = 1280, height = 900, args = [] } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "px-chrome-"));
  let proc;
  const close = () => {
    if (!active.delete(close)) return;
    if (!active.size) {
      process.off("exit", closeAll);
      for (const signal of signals) process.off(signal, onSignal);
    }
    // detached로 따로 만든 이 Chrome의 프로세스 그룹만 종료한다.
    if (proc?.pid && proc.exitCode === null && proc.signalCode === null) {
      try { process.kill(-proc.pid, "SIGKILL"); }
      catch (e) { if (e.code !== "ESRCH") console.warn(e); }
    }
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); }
    catch (e) { console.warn(e); }
  };
  if (!active.size) {
    process.on("exit", closeAll);
    for (const signal of signals) process.on(signal, onSignal);
  }
  active.add(close);

  try {
    proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--no-first-run", "--no-default-browser-check",
      "--disable-extensions", "--disable-background-networking", "--disable-sync", `--window-size=${width},${height}`, ...args, "about:blank"], { stdio: "ignore", detached: true });
    proc.unref();
    let spawnError;
    proc.once("error", e => { spawnError = e; });
    for (let i = 0; i < 100; i++) {
      await sleep(100);
      if (spawnError) throw spawnError;
      if (proc.exitCode !== null || proc.signalCode !== null) break;
      try {
        const ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
        if (ver) return { port, close };
      } catch (e) {}
    }
    throw new Error("Chrome 을 못 띄웠어요");
  } catch (e) {
    close();
    throw e;
  }
}

export async function openPage(port) {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const wait = new Map(), handlers = new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.j(new Error(m.error.message + " " + (m.error.data || ""))) : w.r(m.result); }
    else if (m.method) (handlers.get(m.method) || []).forEach(f => f(m.params));
  };
  const send = (method, params = {}) => new Promise((r, j) => { const i = ++id; wait.set(i, { r, j }); ws.send(JSON.stringify({ id: i, method, params })); });
  const on = (method, f) => { if (!handlers.has(method)) handlers.set(method, []); handlers.get(method).push(f); };
  const evaluate = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error("페이지 안 오류: " + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
    return r.result.value;
  };
  return { send, on, evaluate, close: () => ws.close() };
}
export { sleep };
