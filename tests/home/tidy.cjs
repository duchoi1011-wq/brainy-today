/* 🗑 태스크 정리 — 블록 읽기 · 상태 · 감추기 (node tests/home/tidy.cjs) */
const T = require("../../src/task-tidy.js"), A = require("assert");
let n = 0; const t = (m, f) => { f(); n++; console.log("✓ " + m); };
t("블록 읽기 — T- · 대괄호 · 삭제/통합 말 · 같은 태스크는 앞줄만 · 앞뒤 글", () => {
  const p = T.parse("앞글\n```tidy\n지우기 | T-가 나 | | 겹침\n통합 | [[T-다]] | T-라.md | 같은 일\n보류 | 가 나 | | 두 번째\n없는말 | 마\n보류 | 바 | 나중에\n```\n뒷글");
  A.deepEqual(p.rows.map(r => [r.op, r.task, r.into, r.why]), [["지우기", "가 나", "", "겹침"], ["합치기", "다", "라", "같은 일"], ["보류", "바", "", "나중에"]]);
  A.equal(p.before, "앞글"); A.equal(p.after, "뒷글"); A.equal(T.parse("글만"), null);
});
const at = "2026-12-29T01:00:00.000Z", now = Date.parse(at), d = (op, res) => ({ task: "가", kind: "tidy", op, updatedAt: at, res });
t("상태 — 보냄 · 기다림 · 늦음 · 됨 · 멈춤 · 옛 답은 안 믿음", () => {
  A.equal(T.state(null, { k: "send", at }).k, "send"); A.equal(T.state(d("지우기"), null, now + 1000).k, "wait"); A.equal(T.state(d("지우기"), null, now + 200000).k, "late");
  A.equal(T.state(d("지우기", { at, ok: true }), null, now).undo, true); A.equal(T.state(d("보류", { at, ok: true }), null, now).undo, false);
  A.match(T.state(d("지우기", { at, ok: false, why: "까닭" }), null, now).tx, /까닭/); A.equal(T.state(d("지우기", { at: "옛것", ok: true }), null, now).k, "wait");
});
t("감추기 — 지운 뒤에는 빠지고, 더 새 목록에 다시 있으면 보인다 · 되돌리면 보인다", () => {
  const id = T.idOf("가"), g = r => ({ [id]: r });
  T.docs(g({ ...d("지우기", { at, ok: true, doneAt: at }) }));
  A.equal(T.gone("T-가", at, true), true); A.equal(T.gone("가", "2026-12-29T02:00:00Z", true), false); A.equal(T.gone("가", "2026-12-29T02:00:00Z", false), true);
  const at2 = "2026-12-29T03:00:00.000Z"; T.docs(g({ task: "가", kind: "tidy", op: "되돌리기", updatedAt: at2, res: { at: at2, ok: true, doneAt: at2 } })); A.equal(T.gone("가", at, true), false);
});
t("이름이 자모로 풀려 와도 같은 문서", () => A.equal(T.idOf("가나".normalize("NFD")), T.idOf("T-가나")));
console.log(n + "개 통과");
