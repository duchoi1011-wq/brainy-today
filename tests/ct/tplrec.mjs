#!/usr/bin/env node
/* 📌 이 대본에 적용 — 2026-12-23 검수 보완 시험 (브라우저 없이 src/content-tplrec.js 만 · 꾸민 자료 · 서버 쓰기는 가짜 setS).
   1 섞는 말 쓰는 즉시 미리보기 · 다시 그려도 쓰던 글 그대로 · 저장에 쓴 글
   2 같은 템플릿의 층을 끄면 미리보기에 「빠짐」 · 저장도 같은 계산 · 세부만 바뀐 층 · 바뀜 없음
   3 적용 칸에서 섞는 말만 지우기 (층 그대로 · 되돌리기 · 층도 없으면 대본째 빠짐)
   4 촬영실 연결 — brands 가 있으면 그걸, 없으면 recs 열쇠 · 자료 전이면 모름(null) · 안 이어진 브랜드는 「자동으로 안 감」
   5 새 말이 ct.data/tpl words 에 없어도(절약 모드) 기본 글로 돈다 · 추천 없는 대본도 직접 고르기 단추
   6 자세히 보기 — 구간 몫만 있는 템플릿도 · 창 쌓기  7 구간 저장·고치기·바로 바꾸기·해제  8 조합 적용·고치기·해제
   9 용도 이름 · 내 이름  10 ⭐ · 🏷 분류 탭 · 바로 넣기  11 설정 「템플릿」 단추와 안 겹침 · Esc 순서 (2026-12-23 동욱 「구간마다 … 수정이 안되는데?」)
   12 조합 층 한쪽만 초기화 · 고르기 창 찾기·자리·탭 유지 · 구간 12곳 제한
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
  const doc = els(), writes = [], toasts = [], libWrites = [], store = {};
  const ctx = {
    RAW: { tpl }, SETS: { [brand]: sets }, cur: brand, ui: {}, SETS_LIVE: true, document: doc,
    esc: (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
    toast: (m, undo) => toasts.push({ m, undo }),
    setS: (patch) => { writes.push(JSON.parse(JSON.stringify(patch))); Object.assign(ctx.SETS[brand], patch); },
    confirm: () => true, setTimeout: () => 0, console, window: { prompt: () => "새 분류 이름" },
    saveSet: (id) => libWrites.push([id, JSON.parse(JSON.stringify(ctx.SETS[id]))]), render: () => {}, load: (k, d) => store[k] ?? d, save: (k, v) => { store[k] = v; },
  };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return { ctx, doc, writes, toasts, libWrites };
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
  assert.match(html, /data-act="tr-promptoff" data-key="R1"[^>]*>✕ 섞는 말만 지우기/);
  ctx.tplAct("tr-promptoff", { dataset: { key: "R1" } });
  assert.equal(writes.at(-1).tplApply.R1.prompt, "");
  assert.equal(writes.at(-1).tplApply.R1.layers.caption.id, "t1", "층 그대로");
  toasts.at(-1).undo.run();
  assert.equal(writes.at(-1).tplApply.R1.prompt, "자막 크게", "되돌리기");
  ctx.tplAct("tr-promptoff", { dataset: { key: "R2" } });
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
  assert.match(html, /data-act="tr-pick" data-key="R9"/);
}
/* ── 2026-12-23 ✏️ 구간 · 조합 고치기 · 이름 · 분류 탭 ── */
const T2 = { id: "t2", name: "채널A · 담백한 대본 흐름 (훅 + 정리)", has: "대본", layers: { script: { say: "말 흐름" } }, use: { fits: "생활 정보 영상에 잘 맞아요" } };
const T3 = { id: "t3", name: "채널B · 자막 많은 연출", has: "연출", layers: { scene: { say: "장면" , subs: ["angle", "camera"] }, caption: { say: "자막" } } };
const BOR = [{ tid: "b9", name: "채널C · 라벨 테이프 자막", kind: "자막", part: "자막", what: "라벨 테이프 자막", how: "핵심 단어만 붙인다", frame: "https://x.test/b9.jpg", src: "https://youtu.be/abc", role: [], stage: [] },
  { tid: "b9", name: "채널C · 라벨 테이프 자막", kind: "자막", part: "훅", what: "첫 문장 테이프", how: "첫 3초에", frame: "", src: "https://youtu.be/abc", role: [], stage: [] },
  { tid: "t2", name: T2.name, kind: "대본", part: "훅", what: "질문으로 여는 시작", how: "손실을 묻는다", frame: "" }];
const RECX = { picks: [{ id: "t1", why: [] }], parts: [{ part: "훅", id: "t2", what: "질문으로 여는 시작", how: "손실을 묻는다" }, { part: "자막", id: "b9", what: "라벨 테이프 자막", how: "핵심 단어만" }],
  combos: [{ script: "t2", story: "t3", why: "대본 + 연출" }] };
const WORDS_NEW = Object.assign({}, WORDS_OLD, { layers: WORDS_OLD.layers.concat([{ id: "look", name: "룩" }]) });
const TPLX = () => ({ options: [T1, T2, T3], borrows: BOR, recs: { "aa/R1": RECX }, words: WORDS_NEW });

// 6 자세히 보기 — 구간 몫만 있는 템플릿(b9)도 열린다 · 창 쌓기(적용 창 → 자세히 → 닫으면 적용 창)
{
  const { ctx } = load({ tpl: TPLX() });
  const html = ctx.tplRecHtml({ rec: "R1", title: "대본 하나" });
  assert.match(html, /data-act="tr-open" data-id="b9"/, "구간 몫만 있는 템플릿에도 자세히 보기 단추");
  ctx.tplAct("tr-open", { dataset: { id: "b9" } });
  const d = ctx.tplDlgHtml();
  assert.match(d, /라벨 테이프 자막/, "자세히 보기가 열림 (이름은 용도 먼저)");
  assert.match(d, /youtu\.be\/abc/, "원본 링크");
  assert.match(d, /첫 문장 테이프/, "빌려 쓸 부분 전부");
  ctx.tplAct("tr-close");
  assert.equal(ctx.tplOpenNow(), false);
  ctx.tplApplyStart("t1", "R1", "대본 하나");
  ctx.tplAct("tr-open", { dataset: { id: "t1" } });
  assert.ok(ctx.ui.tplApply, "적용 창은 밑에 그대로");
  assert.match(ctx.tplDlgHtml(), /role="dialog" aria-modal="true" aria-label="틀 하나"/, "위에 자세히 보기");
  assert.doesNotMatch(ctx.tplDlgHtml(), /data-act="tr-apply"/, "밑에 적용 창이 있으면 「적용…」 단추를 또 띄우지 않음");
  ctx.tplAct("tr-close");
  assert.match(ctx.tplDlgHtml(), /data-act="tr-save"/, "닫으면 적용 창으로 돌아감");
  ctx.tplAct("tr-close");
  assert.equal(ctx.tplOpenNow(), false);
}

// 7 구간 — 추천 저장 · 대상/템플릿/방향 고치기 · 바로 바꾸기 · 해제 · 적용 창 저장해도 구간 그대로
{
  const { ctx, writes, toasts } = load({ tpl: TPLX() });
  let html = ctx.tplRecHtml({ rec: "R1", title: "대본 하나" });
  assert.match(html, /💡 추천/); assert.doesNotMatch(html, /📌 저장됨/);
  ctx.tplAct("tr-partkeep", { dataset: { key: "R1", label: "대본 하나", j: "0" } });
  assert.deepEqual(writes.at(-1).tplApply.R1.parts, [{ part: "훅", id: "t2", name: T2.name, what: "질문으로 여는 시작", how: "손실을 묻는다" }], "추천 구간 저장");
  html = ctx.tplRecHtml({ rec: "R1", title: "대본 하나" });
  assert.equal((html.match(/class="tr-part saved"/g) || []).length, 1, "저장한 구간은 📌");
  assert.equal((html.match(/class="tr-part"/g) || []).length, 1, "같은 구간 추천은 숨기고 다른 구간 추천만");
  // 고치기 — 대상 구간 · 템플릿(고르기 창 → 넣기) · 방향
  ctx.tplAct("tr-partedit", { dataset: { key: "R1", label: "대본 하나", i: "0" } });
  ctx.tplAct("tr-partset", { dataset: { v: "자막" } });
  ctx.tplAct("tr-partpick", { dataset: {} });
  assert.match(ctx.tplDlgHtml(), /「자막」 구간에 넣을 템플릿/);
  assert.match(ctx.tplDlgHtml(), /data-act="tr-pickuse" data-id="b9"/, "구간 고르기 창엔 구간 몫 템플릿도");
  ctx.tplAct("tr-pickuse", { dataset: { id: "b9" } });
  assert.equal(ctx.ui.tplPick, null, "넣으면 구간 창으로");
  assert.equal(ctx.ui.tplPart.id, "b9");
  ctx.tplPartIn("how", "두 줄까지만");
  ctx.tplAct("tr-partsave", { dataset: {} });
  const p0 = writes.at(-1).tplApply.R1.parts[0];
  assert.deepEqual([p0.part, p0.id, p0.how], ["자막", "b9", "두 줄까지만"], "대상 · 템플릿 · 방향 저장");
  assert.equal(ctx.ui.tplPart, null);
  // 바로 바꾸기 (구간 줄 🔄) → 즉시 저장 · 되돌리기
  ctx.tplAct("tr-partswap", { dataset: { key: "R1", label: "대본 하나", i: "0" } });
  ctx.tplAct("tr-pickuse", { dataset: { id: "t2" } });
  assert.equal(writes.at(-1).tplApply.R1.parts[0].id, "t2", "고르기 창에서 바로 넣기");
  assert.equal(writes.at(-1).tplApply.R1.parts[0].part, "자막", "대상 구간 그대로");
  toasts.at(-1).undo.run();
  assert.equal(writes.at(-1).tplApply.R1.parts[0].id, "b9", "되돌리기");
  // 적용 창 저장은 구간을 지운 적이 없다
  ctx.tplApplyStart("t1", "R1", "대본 하나"); ctx.tplApplySave();
  assert.equal(writes.at(-1).tplApply.R1.parts.length, 1, "적용 창 저장 뒤에도 구간 그대로");
  assert.ok(Object.keys(writes.at(-1).tplApply.R1.layers).length > 0);
  // 해제
  ctx.tplAct("tr-partoff", { dataset: { key: "R1", label: "대본 하나", i: "0" } });
  assert.equal(writes.at(-1).tplApply.R1.parts, undefined, "해제하면 구간 칸 빠짐 · 층은 그대로");
  // 방향만 (템플릿 없이) · 빈 값 막기
  ctx.tplAct("tr-partedit", { dataset: { key: "R1", label: "대본 하나" } });
  ctx.tplAct("tr-partsave", { dataset: {} });
  assert.ok(ctx.ui.tplPart, "구간 없으면 저장 안 됨");
  ctx.tplAct("tr-partset", { dataset: { v: "정리" } }); ctx.tplPartIn("how", "한 문장으로 끝");
  ctx.tplAct("tr-partsave", { dataset: {} });
  assert.deepEqual(writes.at(-1).tplApply.R1.parts.map((p) => [p.part, p.id, p.how]), [["정리", "", "한 문장으로 끝"]]);
  ctx.tplAct("tr-partkeepall", { dataset: { key: "R1", label: "대본 하나" } });
  assert.deepEqual(writes.at(-1).tplApply.R1.parts.map((p) => p.part), ["정리", "훅", "자막"], "추천 전부 저장");
}

// 8 조합 — 추천에서 적용 · 층(대상) 끄기 · 방향 · 연출 바꾸기 · 해제(다른 층 그대로)
{
  const sets = { tplApply: { R1: { layers: { look: { id: "zz", name: "다른 틀" } }, prompt: "", title: "대본 하나" } } };
  const { ctx, writes } = load({ tpl: TPLX(), sets });
  assert.match(ctx.tplRecHtml({ rec: "R1", title: "대본 하나" }), /data-act="tr-comboedit"[^>]*data-c="0"/);
  ctx.tplAct("tr-comboedit", { dataset: { key: "R1", label: "대본 하나", c: "0" } });
  assert.deepEqual(Object.keys(ctx.ui.tplCombo.on).sort(), ["caption", "scene", "script"]);
  ctx.tplAct("tr-combolayer", { dataset: { l: "caption" } });
  ctx.tplComboIn("대본 흐름 그대로, 장면만");
  assert.match(ctx.tplDlgHtml(), /<b>장면 연출<\/b> <small class="tr-how">새로/, "미리보기");
  ctx.tplAct("tr-combosave", { dataset: {} });
  let R = writes.at(-1).tplApply.R1;
  assert.deepEqual(Object.keys(R.layers).sort(), ["look", "scene", "script"]);
  assert.equal(R.layers.script.id, "t2"); assert.equal(R.layers.scene.id, "t3");
  assert.deepEqual(R.combo, { script: "t2", story: "t3", layers: ["script", "scene"], dir: "대본 흐름 그대로, 장면만" });
  // 저장한 조합 고치기 — 대본 빼기 → 대본 층도 빠짐
  ctx.tplAct("tr-comboedit", { dataset: { key: "R1", label: "대본 하나", saved: "1" } });
  assert.equal(ctx.ui.tplCombo.dir, "대본 흐름 그대로, 장면만", "저장한 방향 그대로 열림");
  ctx.tplAct("tr-combonone", { dataset: { w: "script" } });
  assert.match(ctx.tplDlgHtml(), /class="tr-drop"><b>대본<\/b>/, "빠지는 층 미리보기");
  ctx.tplAct("tr-combosave", { dataset: {} });
  R = writes.at(-1).tplApply.R1;
  assert.equal(R.layers.script, undefined); assert.equal(R.layers.scene.id, "t3"); assert.equal(R.combo.script, "");
  // 해제 — 조합이 넣은 층만 빠지고 다른 층(look) 그대로
  ctx.tplAct("tr-combooff", { dataset: { key: "R1", label: "대본 하나" } });
  R = writes.at(-1).tplApply.R1;
  assert.equal(R.combo, undefined); assert.deepEqual(Object.keys(R.layers), ["look"]);
}

// 9 이름 — 용도 먼저 · 내가 붙인 이름 · 원래대로
{
  const { ctx, libWrites } = load({ tpl: TPLX() });
  const n = ctx.tplNm(T2);
  assert.deepEqual([n.title, n.who, n.extra], ["담백한 대본 흐름", "채널A", "훅 + 정리"], "「채널 · 설명 (곁들임)」에서 설명이 제목");
  ctx.ui.tplPick = { kind: "apply", key: "R1", title: "대본 하나" };
  ctx.tplAct("tr-rn", { dataset: { id: "t2" } });
  assert.match(ctx.tplDlgHtml(), /id="tpl-rn"/);
  ctx.ui.tplRnDraft = "질문형 훅 대본";
  ctx.tplAct("tr-rnsave", { dataset: { id: "t2" } });
  assert.equal(libWrites.at(-1)[0], "_tplLib"); assert.equal(libWrites.at(-1)[1].names.t2, "질문형 훅 대본");
  assert.equal(ctx.tplName(T2), "질문형 훅 대본");
  assert.match(ctx.tplSubline(T2), /원래: 채널A · 담백한 대본 흐름/);
  ctx.tplAct("tr-rnreset", { dataset: { id: "t2" } });
  assert.equal(ctx.tplName(T2), "담백한 대본 흐름");
}

// 10 즐겨찾기 · 내 분류 탭 · 「＋ 바로 넣기」
{
  const { ctx, writes, toasts } = load({ tpl: TPLX() });
  ctx.tplAct("tr-pick", { dataset: { key: "R1", label: "대본 하나" } });
  let html = ctx.tplDlgHtml();
  assert.match(html, /data-t="all"[^>]*>전체 <small>3<\/small>/, "전체 탭");
  assert.match(html, /data-t="k:대본"/, "종류 탭");
  assert.match(html, /aria-pressed="true" data-act="tr-tab" data-t="all"/, "즐겨찾기 없으면 전체가 기본");
  ctx.tplAct("tr-fav", { dataset: { id: "t3" } });
  ctx.tplAct("tr-catnew", { dataset: {} }); ctx.ui.tplCatDraft = "훅 모음";
  ctx.tplAct("tr-catadd", { dataset: {} });
  const cid = ctx.SETS._tplLib.cats[0].id;
  assert.equal(ctx.ui.tplTab, "c:" + cid, "새 분류 탭으로");
  ctx.tplAct("tr-catset", { dataset: { id: "t2", c: cid } });
  html = ctx.tplDlgHtml();
  assert.match(html, /🏷 훅 모음 <small>1<\/small>/);
  assert.equal((html.match(/class="tr-pk"/g) || []).length, 1, "분류 탭엔 넣은 것만");
  assert.match(html, /data-act="tr-pickuse" data-id="t2"/);
  ctx.tplAct("tr-tab", { dataset: { t: "fav" } });
  html = ctx.tplDlgHtml();
  assert.match(html, /data-act="tr-pickuse" data-id="t3"/); assert.doesNotMatch(html, /data-id="t2"/);
  ctx.tplAct("tr-pickuse", { dataset: { id: "t3" } });
  const R = writes.at(-1).tplApply.R1;
  assert.deepEqual(Object.keys(R.layers).sort(), ["caption", "scene"], "한 번에 그 템플릿 층 전부");
  assert.equal(ctx.ui.tplPick, null);
  toasts.at(-1).undo.run();
  assert.equal(writes.at(-1).tplApply.R1, undefined, "되돌리기");
  // 다시 열면 기억한 탭(⭐, 비어 있지 않음)
  ctx.tplAct("tr-pick", { dataset: { key: "R1", label: "대본 하나" } });
  assert.match(ctx.tplDlgHtml(), /aria-pressed="true" data-act="tr-tab" data-t="fav"/);
  // 분류 지우기 — 템플릿은 그대로 · 되돌리기
  ctx.tplAct("tr-catdel", { dataset: { c: cid } });
  assert.equal(ctx.SETS._tplLib.cats.length, 0); assert.equal(ctx.SETS._tplLib.catOf.t2, undefined);
  toasts.at(-1).undo.run(); assert.equal(ctx.SETS._tplLib.cats.length, 1);
}

// 11 설정 「템플릿」 단추(tplsave · tplapply · tpldel)를 가로채지 않는다 · Esc 는 이름 칸부터
{
  const { ctx } = load({ tpl: TPLX() });
  for (const nm of ["tplsave", "tplapply", "tpldel", "tplopen"]) assert.equal(ctx.tplAct(nm, { dataset: { v: "x" } }), false, nm + " 는 설정 몫");
  ctx.tplAct("tr-open", { dataset: { id: "t2" } }); ctx.tplAct("tr-rn", { dataset: { id: "t2" } });
  ctx.tplAct("tr-close"); assert.ok(ctx.ui.tplOpen, "Esc 한 번 = 이름 칸만 닫기");
  ctx.tplAct("tr-close"); assert.equal(ctx.tplOpenNow(), false);
}
// 12 조합 층 — 한쪽만 바꿔도 다른 쪽 끈 것 유지 · 고르기 창 찾기·자리 유지 · 구간 12곳 넘으면 저장 막기 (2026-12-23 검수 보완)
{
  const sets = { tplApply: { R1: { layers: {}, prompt: "", title: "대본 하나" } } };
  const { ctx, doc, writes, toasts } = load({ tpl: TPLX(), sets });
  ctx.tplAct("tr-comboedit", { dataset: { key: "R1", label: "대본 하나", c: "0" } });
  const st = ctx.ui.tplCombo;
  ctx.tplAct("tr-combolayer", { dataset: { l: "script" } }); ctx.tplAct("tr-combolayer", { dataset: { l: "caption" } });   // 자막 · 대본 끔
  assert.deepEqual(Object.keys(st.on).filter((l) => st.on[l]), ["scene"]);
  ctx.tplAct("tr-combonone", { dataset: { w: "script" } });   // 대본 템플릿만 빼기
  assert.equal(st.on.caption, false, "대본 쪽만 바꿔서 연출의 자막 끔은 그대로"); assert.ok(st.on.scene);
  ctx.tplAct("tr-combopick", { dataset: { w: "script" } }); ctx.tplAct("tr-pickuse", { dataset: { id: "t2" } });   // 대본 템플릿 다시 고름
  assert.equal(st.on.script, true, "바꾼 쪽은 켜고 시작"); assert.equal(st.on.caption, false, "자막 끔 유지");
  ctx.tplAct("tr-combolayer", { dataset: { l: "script" } });   // 대본 끔 → 같은 템플릿 다시 고르기
  ctx.tplAct("tr-combopick", { dataset: { w: "script" } }); ctx.tplAct("tr-pickuse", { dataset: { id: "t2" } });
  assert.equal(st.on.script, false, "같은 것을 다시 고르면 원래 토글 그대로");
  ctx.tplAct("tr-combopick", { dataset: { w: "story" } }); ctx.tplAct("tr-pickuse", { dataset: { id: "t3" } });   // 같은 연출도 그대로
  assert.equal(st.on.caption, false);

  // 고르기 창 — 찾기 · 보던 자리 · 탭 붙들기
  const mk = (o) => Object.assign({ dataset: {}, set innerHTML(v) { this._h = v; }, get innerHTML() { return this._h; } }, o);
  doc.by.tpm = mk({}); doc.by["tpk-q"] = { value: "" }; doc.by["tpm-c"] = { scrollTop: 0 };
  ctx.tplAct("tr-pick", { dataset: { key: "R1", label: "대본 하나" } });
  assert.equal(ctx.ui.tplTab, "all", "처음엔 전체 탭을 붙든다");
  ctx.tplAct("tr-fav", { dataset: { id: "t3" } });
  ctx.tplRender();
  assert.match(doc.by.tpm.innerHTML, /aria-pressed="true" data-act="tr-tab" data-t="all"/, "전체에서 첫 즐겨찾기를 눌러도 ⭐ 로 안 바뀐다");
  doc.by["tpk-q"].value = "QJC"; doc.by["tpm-c"].scrollTop = 240;
  ctx.tplAct("tr-open", { dataset: { id: "t2" } });
  assert.match(doc.by.tpm.innerHTML, /aria-label="담백한 대본 흐름"/, "자세히 보기가 위에");
  doc.by["tpk-q"] = { value: "" }; doc.by["tpm-c"] = { scrollTop: 0 };   // 자세히 보기엔 고르기 칸이 없다
  ctx.tplAct("tr-close");
  assert.equal(doc.by["tpk-q"].value, "QJC", "닫고 돌아오면 찾던 말 그대로"); assert.equal(doc.by["tpm-c"].scrollTop, 240, "보던 자리 그대로"); assert.equal(ctx.ui.tplTab, "all", "보던 분류 그대로");
  ctx.tplAct("tr-tab", { dataset: { t: "fav" } });
  assert.equal(doc.by["tpk-q"].value, "", "탭을 직접 바꾸면 찾기 비움"); assert.equal(ctx.ui.tplPick.q, "");

  // 구간 12곳까지만
  const parts = (n) => Array.from({ length: n }, (_, i) => ({ part: "구간" + i, id: "", name: "", what: "", how: "방향" + i }));
  const full = load({ tpl: TPLX(), sets: { tplApply: { R1: { layers: {}, prompt: "", title: "대본 하나", parts: parts(12) } } } });
  const n0 = full.writes.length;
  full.ctx.tplAct("tr-partedit", { dataset: { key: "R1", label: "대본 하나" } });
  full.ctx.tplAct("tr-partset", { dataset: { v: "새 구간" } }); full.ctx.tplPartIn("how", "열세 번째");
  full.ctx.tplAct("tr-partsave", { dataset: {} });
  assert.equal(full.writes.length, n0, "13번째 구간은 저장 안 됨"); assert.ok(full.ctx.ui.tplPart, "창은 그대로 열려 있음");
  assert.match(full.toasts.at(-1).m, /촬영실은 구간을 12곳까지만 받아요 — 저장하면 13곳/);
  full.ctx.tplAct("tr-partkeepall", { dataset: { key: "R1", label: "대본 하나" } });
  assert.equal(full.writes.length, n0, "추천 전부 저장도 넘치면 막음");
  full.ctx.tplAct("tr-partoff", { dataset: { key: "R1", label: "대본 하나", i: "0" } });
  assert.equal(full.writes.at(-1).tplApply.R1.parts.length, 11, "해제는 12곳 이하에서도 됨");
  full.ctx.tplAct("tr-partedit", { dataset: { key: "R1", label: "대본 하나" } });
  full.ctx.tplAct("tr-partset", { dataset: { v: "새 구간" } }); full.ctx.tplPartIn("how", "열두 번째");
  full.ctx.tplAct("tr-partsave", { dataset: {} });
  assert.equal(full.writes.at(-1).tplApply.R1.parts.length, 12, "11곳이면 열두 번째까지 저장");
}
console.log("✓ tplrec 12묶음 통과");
