/* 아주 작은 Chrome DevTools 연결 — 설치할 것 없이(Node 내장 WebSocket · fetch) 맥의 Chrome 을 머리 없이 띄워 쓴다 */
import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { constants, homedir, tmpdir } from "node:os";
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

/* 램 신호등 — 맥의 15분 점검(~/.claude/tools/brainy_mac_optimize.py)이 쓰는 신호를 읽는다. 기준: 에이전트 볼트 부서/공통/램 아끼기.md
   빨강: 새 Chrome 을 띄우지 않는다(원격 화면 검사로 보낸다) · 노랑: 다른 화면 시험이 끝날 때까지 기다렸다 하나씩 · 파일 없음(원격·다른 기기): 그대로.
   오래됐거나 깨진 신호는 노랑으로 본다 — 읽는 규칙은 brainy_ram.py 의 read() 와 같게 둔다. */
const RAM_SIGNAL = process.env.BRAINY_RAM_SIGNAL ?? join(homedir(), "Library/Logs/Brainy-Mac/램 신호.json");
const RAM_STALE = 2700, RAM_WAIT = 180000, RAM_BUSY = 1800000;
export function ramSignal(file = RAM_SIGNAL, now = Date.now() / 1000) {
  let text;
  try { text = readFileSync(file, "utf8"); }
  catch (e) { return e.code === "ENOENT" ? "green" : "yellow"; }
  try {
    const { signal, at } = JSON.parse(text);
    if (!["green", "yellow", "red"].includes(signal) || !Number.isInteger(at)) return "yellow";
    return now - at > RAM_STALE || now - at < -300 ? "yellow" : signal;
  } catch { return "yellow"; }
}
// 지금 돌고 있는 다른 화면 시험 수 — 30분 안에 만든 시험용 Chrome 폴더로 센다(버려진 옛 폴더는 세지 않는다).
export function otherRuns(root = tmpdir(), now = Date.now()) {
  return readdirSync(root).filter(name => {
    if (!name.startsWith("px-chrome-")) return false;
    try { return now - statSync(join(root, name)).mtimeMs < RAM_BUSY; } catch { return false; }
  }).length;
}
const RAM_RED = "램 신호 빨강 — 맥에서 화면 시험을 새로 띄우지 않습니다. 가지를 올리고 원격 화면 검사로 보내세요: gh workflow run brainy-screen-check.yml --ref <가지> -f tests=\"<시험 파일>\" (꼭 맥에서 돌려야 하면 BRAINY_RAM_FORCE=1)";
// 노랑의 「하나씩」은 잠금이 아니라 눈치 보기다 — 같이 기다리던 두 시험이 함께 뜰 수 있다. 기다린 것과 그냥 간 것은 말로 남긴다.
export async function ramGate({ signal = ramSignal(), read = ramSignal, count = otherRuns, wait = RAM_WAIT, step = 3000, say = console.warn } = {}) {
  if (process.env.BRAINY_RAM_FORCE === "1" || signal === "green") return signal;
  if (signal === "red") throw new Error(RAM_RED);
  let spent = 0;
  if (count() > 0) say(`램 신호 노랑 — 다른 화면 시험이 끝나길 기다립니다(최대 ${Math.round(wait / 1000)}초)`);
  for (; count() > 0 && spent < wait; spent += step) await sleep(step);
  if (spent > 0) {
    if (read() === "red") throw new Error(RAM_RED);   // 기다리는 사이 빨강이 됐으면 띄우지 않는다
    if (count() > 0) say("램 신호 노랑 — 기다려도 다른 시험(또는 남은 시험 폴더)이 있어 그대로 시작합니다");
  }
  return signal;
}

export async function launch({ port = 9300 + Math.floor(Math.random() * 500), width = 1280, height = 900, args = [] } = {}) {
  if (active.size === 0) await ramGate();   // 한 시험이 이미 띄운 뒤의 추가 창은 막지 않는다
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
