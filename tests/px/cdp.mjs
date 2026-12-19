/* 아주 작은 Chrome DevTools 연결 — 설치할 것 없이(Node 내장 WebSocket · fetch) 맥의 Chrome 을 머리 없이 띄워 쓴다 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function launch({ port = 9300 + Math.floor(Math.random() * 500), width = 1280, height = 900, args = [] } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "px-chrome-"));
  const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--no-first-run", "--no-default-browser-check",
    "--disable-extensions", "--disable-background-networking", "--disable-sync", `--window-size=${width},${height}`, ...args, "about:blank"], { stdio: "ignore" });
  let ver = null;
  for (let i = 0; i < 100 && !ver; i++) { await sleep(100); try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch (e) {} }
  if (!ver) throw new Error("Chrome 을 못 띄웠어요");
  const close = () => { try { proc.kill("SIGKILL"); } catch (e) {} try { rmSync(dir, { recursive: true, force: true }); } catch (e) {} };
  return { port, close };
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
