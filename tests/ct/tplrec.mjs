#!/usr/bin/env node
/* 📌 이 대본에 적용 — 2026-12-23 검수 보완 시험 (브라우저 없이 src/content-tplrec.js 만 · 꾸민 자료 · 서버 쓰기는 가짜 setS).
   1 섞는 말 쓰는 즉시 미리보기 · 다시 그려도 쓰던 글 그대로 · 저장에 쓴 글
   2 같은 템플릿의 층을 끄면 미리보기에 「빠짐」 · 저장도 같은 계산 · 세부만 바뀐 층 · 바뀜 없음
   3 적용 칸에서 섞는 말만 지우기 (층 그대로 · 되돌리기 · 층도 없으면 대본째 빠짐)
   4 촬영실 연결 — brands 가 있으면 그걸, 없으면 recs 열쇠 · 자료 전이면 모름(null) · 안 이어진 브랜드는 「자동으로 안 감」
   5 새 말이 ct.data/tpl words 에 없어도(절약 모드) 기본 글로 돈다 · 추천 없는 대본도 직접 고르기 단추
   돌리기: node tests/ct/tplrec.mjs */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import assert from "node:assert/strict";

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, "..", "..", "src", "content-tplrec.js"), "utf8");

function els() {   // 아주 작은 가짜 문서 — id 로 찾는 칸만
  const by = {};
  return {
    by,
    getElementById: (id) => by[id] || null,
    createElement: () => ({ dataset: {}, set innerHTML(v) { this._h = v; }, get innerHTML() { return this._h; } }),
    body: { appendChild() {} },
    documentElement: { classList: { toggle() {} } },
    querySelectorAll: () => [],
    activeElement: null,
  };
}

function load({ tpl, sets = {}, brand = "aa" } = {}) {
  const doc = els(), writes = [], toasts = [];
  const ctx = {
    RAW: { tpl }, SETS: { [brand]: sets }, cur: brand, ui: {}, SETS_LIVE: true, document: doc,
    esc: (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
    toast: (m, undo) => toasts.push({ m, undo }),
    setS: (patch) => { writes.push(JSON.parse(JSON.stringify(patch))); Object.assign(ctx.SETS[brand], patch); },
    confirm: () => true, setTimeout: () => 0, console,
  };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return { ctx, doc, writes, toasts };
}

const WORDS_OLD = {   // 지금 올라가 있는 words 꼴 — 새 말(promptOff · changeDrop · unlinked …)이 없다
  layers: [{ id: "script", name: "대본" }, { id: "scene", name: "장면 연출", subs: [{ id: "angle", name: "구도" }, { id: "camera", name: "카메라" }] }, { id: "caption", name: "자막" }],
  apply: { open: "이 대본에 적용…", modes: [{ id: "all", name: "전체" }, { id: "detail", name: "세부" }, { id: "mix", name: "섞기" }], targetText: "「{title}」 {conf}", confYes: "컨펌 — 이어짐", confNo: "컨펌하면 촬영실이 이어받아요",
    changeNew: "새로", changeSwap: "「{old}」 대신", mixSaved: "✍️ 섞는 말", needLayer: "층을 골라", needPrompt: "섞는 말", saved: "저장 {title}", subsAll: "세부 전부", pickOther: "＋ 직접 고르기", none: "없음" },
};
const T1 = { id: "t1", name: "틀 하나", layers: { script: { say: "흐름" }, scene: { say: "장면", subs: ["angle", "camera"] }, caption: { say: "자막" } } };
const TPL = (extra = {}) => Object.assign({ options: [T1], recs: { "aa/R1": { picks: [{ id: "t1", why: [] }] } }, words: WORDS_OLD }, extra);

// 1 섞는 말
{
  const { ctx, doc, writes } = load({ tpl: TPL() });
  ctx.tplApplyStart("t1", "R1", "대본 하나");
  ctx.ui.tplApply.mode = "mix";
  const html = ctx.tplApplyHtml();
  assert.match(html, /id="tpa-prompt"[^>]*oninput="tplMixInput\(this.value\)"/, "섞는 말 칸이 쓰는 즉시 반영");
  assert.match(html, /<span id="tpa-mixprev">—<\/span>/);
  const prev = { textContent: "—" }; doc.by["tpa-mixprev"] = prev;
  ctx.tplMixInput("훅만 빠르게");
  assert.equal(prev.textContent, "훅만 빠르게", "미리보기 바로 바뀜");
  assert.equal(ctx.ui.tplApply.prompt, "훅만 빠르게", "상태에도 — 다시 그려도 안 잃음");
  assert.match(ctx.tplApplyHtml(), /훅만 빠르게<\/textarea>/, "다시 그린 글칸에 그대로");
  ctx.ui.tplApply.on = { caption: true };
  ctx.tplApplySave();
  assert.equal(writes.at(-1).tplApply.R1.prompt, "훅만 빠르게");
  assert.deepEqual(Object.keys(writes.at(-1).tplApply.R1.layers), ["caption"]);
}

// 2 빠짐 · 세부만 · 바뀜 없음 — 미리보기와 저장이 같은 계산
{
  const sets = { tplApply: { R1: { layers: { script: { id: "t1", name: "틀 하나" }, scene: { id: "t1", name: "틀 하나", subs: ["angle"] }, caption: { id: "zz", name: "다른 틀" } }, prompt: "", title: "대본 하나" } } };
  const { ctx, writes } = load({ tpl: TPL(), sets });
  ctx.tplApplyStart("t1", "R1", "대본 하나");
  const st = ctx.ui.tplApply;
  assert.equal(st.mode, "detail");
  st.on = { scene: true }; st.subs = { scene: ["angle", "camera"] };   // 대본 층 끄고 · 장면 세부는 전부로
  const html = ctx.tplApplyHtml();
  assert.match(html, /class="tr-drop"><b>대본<\/b>[^<]*<small[^>]*>빠짐 — 저장하면 이 대본 적용에서 빠져요/, "끈 대본 층이 빠짐으로 보임 (새 말 없어도 기본 글)");
  assert.match(html, /<b>장면 연출<\/b> <small class="tr-how">세부만 바뀜 \(전: 구도\)/, "세부만 바뀜");
  assert.doesNotMatch(html, /<b>자막<\/b>/, "다른 템플릿 층은 미리보기에도 없음(그대로)");
  ctx.tplApplySave();
  const saved = writes.at(-1).tplApply.R1.layers;
  assert.deepEqual(Object.keys(saved).sort(), ["caption", "scene"], "저장도 대본 층만 빠짐");
  assert.equal(saved.scene.subs, undefined, "세부 전부 = subs 없음");
  assert.equal(saved.caption.id, "zz");
  ctx.tplApplyStart("t1", "R1", "대본 하나");
  assert.match(ctx.tplApplyHtml(), /그대로 \(바뀜 없음\)/, "같은 값이면 바뀜 없음");
}

// 3 섞는 말만 지우기
{
  const sets = { tplApply: { R1: { layers: { caption: { id: "t1", name: "틀 하나" } }, prompt: "자막 크게", title: "대본 하나" }, R2: { layers: {}, prompt: "말만", title: "둘" } } };
  const { ctx, writes, toasts } = load({ tpl: TPL(), sets });
  const html = ctx.tplAppliedHtml("R1", "대본 하나");
  assert.match(html, /data-act="tplpromptoff" data-key="R1"[^>]*>✕ 섞는 말만 지우기/);
  ctx.tplAct("tplpromptoff", { dataset: { key: "R1" } });
  assert.equal(writes.at(-1).tplApply.R1.prompt, "");
  assert.equal(writes.at(-1).tplApply.R1.layers.caption.id, "t1", "층 그대로");
  toasts.at(-1).undo.run();
  assert.equal(writes.at(-1).tplApply.R1.prompt, "자막 크게", "되돌리기");
  ctx.tplAct("tplpromptoff", { dataset: { key: "R2" } });
  assert.equal(writes.at(-1).tplApply.R2, undefined, "층도 없으면 대본째 빠짐");
}

// 4 촬영실 연결
{
  assert.equal(load({ tpl: null }).ctx.tplLinked("aa"), null, "자료 전 — 모름");
  assert.equal(load({ tpl: TPL() }).ctx.tplLinked("aa"), true, "recs 열쇠로");
  assert.equal(load({ tpl: TPL() }).ctx.tplLinked("bb"), false);
  assert.equal(load({ tpl: TPL({ brands: ["bb"] }) }).ctx.tplLinked("aa"), false, "brands 가 있으면 그걸");
  const { ctx } = load({ tpl: TPL(), brand: "bb", sets: {} });
  assert.match(ctx.tplUnlinkedHtml(), /자동으로 가지 않고/);
  ctx.tplApplyStart("t1", "R9", "추천 없는 대본");
  const html = ctx.tplApplyHtml();
  assert.match(html, /컨펌해도 촬영실로 자동으로 가지 않아요/, "미리보기 적용 대상");
  assert.doesNotMatch(html, /컨펌하면 촬영실이 이어받아요/);
  assert.equal(load({ tpl: TPL() }).ctx.tplUnlinkedHtml(), "", "이어진 브랜드는 그대로");
}

// 5 추천 없는 대본도 직접 고르기
{
  const { ctx } = load({ tpl: TPL(), brand: "bb" });
  const html = ctx.tplRecHtml({ rec: "R9", title: "추천 없는 대본" });
  assert.match(html, /data-act="tplpick" data-key="R9"/);
}
console.log("✓ tplrec 5묶음 통과");
