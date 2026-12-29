#!/usr/bin/env node
/* 📌 다음에도 적용할 기준 계산 시험 (src/home-feedback.js) — 브라우저 없이 · 꾸민 대화만. 돌리기: node tests/home/feedback.cjs */
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const F = require("../../src/home-feedback.js");
let n = 0, bad = 0;
function t(name, f) { n++; try { f(); console.log("✓ " + name); } catch (e) { bad++; console.log("✗ " + name + "\n  " + e.message); } }

const WK = "wk-0000aa01", WK2 = "wk-0000bb02", WK3 = "wk-0000cc03";
const at = (min, base = Date.parse("2026-12-27T01:00:00Z")) => new Date(base + min * 60000).toISOString();
const U = (content, m, o) => Object.assign({ role: "user", content, at: at(m) }, o);
const A = (content, m) => ({ role: "assistant", content, at: at(m) });
const texts = r => r.cands.map(c => c.text);
const why = (r, s) => (r.skipped.find(x => x.text.includes(s)) || {}).why || "";

t("네 신호 — 이번만 · 이 채널은 앞으로 · 다음에도/항상/매번 · 주기·예약", () => {
  const r = F.detect([U("이번만 제목을 두 줄로 하자", 0), U("이 채널은 앞으로 존댓말로 써 줘", 1), U("썸네일 글자는 다음에도 크게 해 줘", 2),
    U("자막은 항상 흰 글씨로", 3), U("매주 월요일마다 지난주 조회수 표를 정리해 줘", 4), U("대본 넘길 때마다 맞춤법 검사도 같이 돌려", 5)], { wk: WK, proj: "가 채널" });
  const by = s => r.cands.find(c => c.text.includes(s));
  assert.equal(by("두 줄").cls, "once"); assert.equal(by("존댓말").cls, "project"); assert.equal(by("썸네일").cls, "repeat");
  assert.equal(by("흰 글씨").cls, "repeat"); assert.equal(by("조회수").cls, "auto"); assert.equal(by("맞춤법").cls, "repeat");
  assert.equal(by("두 줄").suggest, "once"); assert.equal(by("존댓말").suggest, "project"); assert.equal(by("조회수").suggest, "auto");
  assert.equal(by("썸네일").suggest, "project", "프로젝트가 있으면 반복 절차는 프로젝트 한정 추천");
  assert.equal(F.detect([U("썸네일 글자는 다음에도 크게 해 줘", 0)], { wk: WK, skills: ["content-production"] }).cands[0].suggest, "skill", "프로젝트 없고 스킬 있으면 공통 스킬 추천");
  assert.equal(F.detect([U("썸네일 글자는 다음에도 크게 해 줘", 0)], { wk: WK }).cands[0].suggest, "once", "둘 다 없으면 이번 건");
});
t("AI 답 · 초안(wait · err · draft · auto · sys) · 빈 말 · 이상한 모양은 거두지 않음", () => {
  const r = F.detect([A("네 다음에도 크게 할게요. 매번 그렇게 하겠습니다", 0), U("다음에도 크게 해 줘 — 초안", 1, { draft: true }), U("매번 확인해 줘 자동", 2, { auto: true }),
    U("매번 확인해 줘 오류", 3, { err: true }), U("항상 이렇게 기다림", 4, { wait: true }), U("항상 시스템", 5, { sys: true }), { role: "user", content: ["다음에도"], at: at(6) },
    null, { role: "user" }, U("   ", 7)], { wk: WK });
  assert.equal(r.cands.length, 0, texts(r).join(" / "));
  assert.equal(F.detect("아님", { wk: WK }).cands.length, 0);
});
t("역할 · 인용(> 줄 · 따옴표 안에만) · 코드(``` · `…` · 코드 줄) · /log · 묻는 말 제외 + 이유", () => {
  const r = F.detect([U("너는 항상 편집자 역할을 해줘", 0), U("> 다음에도 크게 해 줘\n이건 위 말을 옮긴 거야", 1), U("그가 「매번 늦어」라고 했어", 2),
    U("```js\n// 매번 실행\nrun()\n```", 3), U("`항상 true` 로 두면 돼", 4), U("    if (x) 매번 return x;", 5), U("/log 다음에도 이거 남겨", 6), U("다음에도 이렇게 할까?", 7), U("앞으로 이 방식이 어때", 8)], { wk: WK });
  assert.equal(r.cands.length, 0, texts(r).join(" / "));
  assert.equal(why(r, "편집자"), "역할 지정"); assert.equal(why(r, "옮긴") || why(r, "다음에도 크게"), "인용"); assert.equal(why(r, "매번 늦어"), "인용");
  assert.equal(why(r, "매번 실행"), "코드"); assert.equal(why(r, "/log"), "명령(/log 등)"); assert.equal(why(r, "할까"), "묻는 말");
  /* 따옴표가 있어도 신호가 밖에 있으면 기준 — 원문 그대로 */
  const q = F.detect([U("제목은 「짧게」 다음에도 그렇게 해 줘", 0)], { wk: WK });
  assert.equal(q.cands.length, 1); assert.equal(q.cands[0].text, "제목은 「짧게」 다음에도 그렇게 해 줘");
});
t("부정 — 신호 뒤에서 그 신호를 부정하면 뺌 · 앞쪽 「아니고」는 부정 아님 · 「하지 마」는 기준", () => {
  const r = F.detect([U("매번 그럴 필요는 없어", 0), U("항상 그런 건 아니고 이번만 짧게 해 줘", 1), U("제목은 A가 아니고 B로 매번 해 줘", 2), U("다음에도 영상 끝에 광고 문구 넣지 마", 3), U("앞으로는 안 해도 돼 그 확인", 4)], { wk: WK });
  assert.match(why(r, "필요는 없어"), /^부정/);
  assert.equal(r.cands.find(c => c.text.includes("이번만")).cls, "once", "부정 + 이번만 = 이번 건");
  assert.equal(r.cands.find(c => c.text.includes("B로")).cls, "repeat");
  assert.equal(r.cands.find(c => c.text.includes("넣지 마")).cls, "repeat");
  assert.match(why(r, "안 해도"), /^부정/);
});
t("취소 — 그 문장 · 바로 다음 내 말의 「취소/없던 걸로」는 앞 말 후보를 뺌(더 앞 말은 그대로)", () => {
  const r = F.detect([U("썸네일은 다음에도 노란 배경", 0), U("자막은 앞으로 두 줄까지만", 1), A("알겠어요", 2), U("아까 말한 거 취소", 3), U("매번 하던 정리 취소해", 4)], { wk: WK });
  assert.deepEqual(texts(r), ["썸네일은 다음에도 노란 배경"]);
  assert.equal(why(r, "두 줄"), "다음 말에서 취소"); assert.equal(why(r, "정리 취소"), "취소");
});
t("이 모듈이 만든 제안 글은 다시 거두지 않음(대화 칸에 붙여 보냈어도)", () => {
  const c = F.detect([U("썸네일 글자는 다음에도 크게 해 줘", 0)], { wk: WK }).cands[0];
  const d = F.draft(c, { proj: "가 채널", title: "꾸민 일" });
  const r = F.detect([U("쓰던 말 먼저\n\n" + d, 5)], { wk: WK });
  assert.equal(r.cands.length, 0); assert.match(r.skipped[0].why, /제안 글/);
});
t("같은 말 되풀이 = 한 줄(횟수 · 마지막 시각) · 낱말이 조금 다른 말은 따로 · 일 번호가 다르면 다른 열쇠", () => {
  const r = F.detect([U("썸네일 글자는 다음에도 크게 해 줘", 0), U("썸네일 글자는 다음에도 크게 해 줘!", 9), U("썸네일 글자 크기 다음에도 크게", 12)], { wk: WK });
  assert.equal(r.cands.length, 2, texts(r).join(" / "));
  assert.equal(r.cands[0].n, 2); assert.equal(r.cands[0].at, at(9));
  const a = F.detect([U("썸네일 글자는 다음에도 크게 해 줘", 0)], { wk: WK }).cands[0], b = F.detect([U("썸네일 글자는 다음에도 크게 해 줘", 0)], { wk: WK2 }).cands[0];
  assert.notEqual(a.id, b.id); assert.equal(a.wk, WK); assert.equal(b.wk, WK2);
});
t("한글 조합(NFD)이 달라도 같은 후보 · 같은 열쇠", () => {
  const s = "썸네일 글자는 다음에도 크게 해 줘";
  const a = F.detect([U(s, 0)], { wk: WK }).cands[0], b = F.detect([U(s.normalize("NFD"), 0)], { wk: WK }).cands[0];
  assert.ok(b && b.cls === "repeat"); assert.equal(a.id, b.id);
});
t("원래 입력 보존 — 후보 문장 · 말 전체를 고치지 않고 그대로", () => {
  const msg = "좋아.\n썸네일 글자는 다음에도   크게 해 줘 :)\n- 그리고 오늘은 끝";
  const c = F.detect([U(msg, 0)], { wk: WK }).cands[0];
  assert.equal(c.msg, msg); assert.equal(c.text, "썸네일 글자는 다음에도   크게 해 줘 :)");
});

/* ---------- 색인 ---------- */
const DOC = "pw.talk/k10";
const T1 = [U("썸네일 글자는 다음에도 크게 해 줘", 0), U("이번만 제목 두 줄", 1), U("매주 월요일 조회수 표 정리해 줘", 2)];
t("색인 — 문장 · 말 원문은 안 남김(일 번호 · 프로젝트 · 신호 · 낱말 · 시각만) · 이번 건은 안 넣음", () => {
  const r = F.detect(T1, { wk: WK });
  const I = F.merge(null, DOC, { wk: WK, proj: "가 채널", kind: "script" }, r.cands, T1, Date.parse(at(10)));
  const L = Object.values(I.items); assert.equal(L.length, 2);
  const js = JSON.stringify(I); for (const s of ["다음에도 크게 해 줘", "이번만", "월요일 조회수 표 정리해 줘"]) assert.ok(!js.includes(s), "원문이 색인에: " + s);
  for (const it of L) { assert.equal(it.wk, WK); assert.equal(it.proj, "가 채널"); assert.ok(!("text" in it) && !("msg" in it)); assert.ok(Array.isArray(it.sig)); }
});
t("색인 — 범위 안에서 사라진 말(삭제 · 취소)은 빼고, 지난 대화로 넘어간 오래된 말은 남김 · 같은 문서 다른 일 번호는 버림", () => {
  const r = F.detect(T1, { wk: WK }); let I = F.merge(null, DOC, { wk: WK, proj: "가" }, r.cands, T1, Date.parse(at(10)));
  const T2 = [U("매주 월요일 조회수 표 정리해 줘", 2), U("새 말", 3)];   /* 썸네일 말(0분)은 범위(2분~) 밖 = 지난 대화 */
  I = F.merge(I, DOC, { wk: WK, proj: "가" }, F.detect(T2, { wk: WK }).cands, T2, Date.parse(at(11)));
  assert.equal(Object.values(I.items).length, 2); assert.equal(Object.values(I.items).find(x => x.cls === "repeat").old, 1);
  const T3 = [U("새 말", 3)];   /* 조회수 말(2분)은 범위(3분~) 밖 → 남음 */
  const T4 = [U("처음 말", 1), U("새 말", 3)];   /* 2분 말이 범위 안에서 사라짐 → 지움 */
  const I3 = F.merge(JSON.parse(JSON.stringify(I)), DOC, { wk: WK, proj: "가" }, [], T3, Date.parse(at(12)));
  assert.equal(Object.values(I3.items).length, 2);
  const I4 = F.merge(JSON.parse(JSON.stringify(I)), DOC, { wk: WK, proj: "가" }, [], T4, Date.parse(at(12)));
  assert.equal(Object.values(I4.items).length, 1);
  const I5 = F.merge(JSON.parse(JSON.stringify(I)), DOC, { wk: WK2, proj: "나" }, [], T4, Date.parse(at(12)));
  assert.equal(Object.values(I5.items).length, 0, "같은 문서가 다른 일 번호로 — 옛 줄을 섞지 않음");
  assert.equal(F.merge(I, "", { wk: WK }, [], T1).items, I.items, "문서 없으면 그대로");
});
t("색인 — 오래된 것(56일)과 400개 넘는 것은 정리 · 망가진 값은 새로", () => {
  const I = F.emptyIdx(); const now = Date.parse("2026-12-29T00:00:00Z");
  for (let i = 0; i < 450; i++) I.items["fb-" + i] = { id: "fb-" + i, wk: WK, at: new Date(now - i * 3600e3).toISOString(), cls: "repeat", sig: [] };
  I.items.old = { id: "old", wk: WK, at: new Date(now - 60 * 864e5).toISOString(), cls: "repeat", sig: [] };
  const P = F.prune(I, now); assert.equal(Object.keys(P.items).length, 400); assert.ok(!P.items.old);
  assert.deepEqual(F.okIdx({ v: 9 }), F.emptyIdx()); assert.deepEqual(F.okIdx("x"), F.emptyIdx());
});

/* ---------- 주간 ---------- */
const NOW = Date.parse(at(60 * 24));
function idxOf(list) { let I = null; list.forEach(([doc, wk, proj, kind, turns]) => { I = F.merge(I, doc, { wk, proj, kind }, F.detect(turns, { wk, proj }).cands, turns, NOW); }); return I; }
const INFO = { [WK]: { title: "가 3편 대본", proj: "가 채널", kind: "script" }, [WK2]: { title: "나 2편 대본", proj: "나 채널", kind: "script" }, [WK3]: { title: "다 정산", proj: "가 채널", kind: "general" } };
const SK = { script: ["content-production"], general: [] };
const wopt = o => Object.assign({ now: NOW, info: w => INFO[w] || null, skillsOf: k => SK[k] || [] }, o);
t("주간 — 서로 다른 두 일의 비슷한 기준 = 한 묶음 · 공통 스킬이면 기존 스킬 개선 · 날짜 · 근거 · 여러 프로젝트", () => {
  const I = idxOf([["pw.talk/a", WK, "가 채널", "script", [U("썸네일 글자는 다음에도 크게 해 줘", 0)]], ["pw.talk/b", WK2, "나 채널", "script", [U("썸네일 글자 항상 크게 키워 줘", 60)]],
    ["pw.talk/c", WK3, "가 채널", "general", [U("정산표는 다음에도 날짜순으로", 30)]]]);
  const G = F.weekly(I, wopt());
  assert.equal(G.length, 1); const g = G[0];
  assert.equal(g.kind, "skill"); assert.deepEqual(g.skills, ["content-production"]); assert.equal(g.scope, "common");
  assert.deepEqual(g.works.map(w => w.wk).sort(), [WK, WK2]); assert.deepEqual(g.projs.sort(), ["가 채널", "나 채널"]);
  assert.ok(g.sig.includes("썸네일") && g.sig.includes("글자"), g.sig.join(","));
  assert.equal(g.works.find(w => w.wk === WK).title, "가 3편 대본");
  const d = F.weekDraft(g);
  for (const s of ["기존 스킬 개선 검토", "content-production", WK, WK2, "가 채널", "나 채널", "아직 적용 안 됨", F.MARK, "재검증", "12/27"]) assert.ok(d.includes(s), "주간 제안 글에 없음: " + s);
  assert.ok(!/적용됨|적용했|완료/.test(d.replace(/아직 적용 안 됨/g, "")), "적용 상태 과장");
});
t("주간 — 직접 고른 이번 건·프로젝트 한정과 현재 연결된 일만 반영", () => {
  const I = idxOf([["pw.talk/a", WK, "가 채널", "script", [U("썸네일 글자는 다음에도 크게 해 줘", 0)]],
    ["pw.talk/b", WK2, "나 채널", "script", [U("썸네일 글자 항상 크게 키워 줘", 60)]]]);
  const id = Object.values(I.items).find(x => x.wk === WK).id;
  const opts = scope => wopt({ scope: k => k === id ? scope : undefined });
  assert.equal(F.weekItems(I,opts("once")).length, 1);
  assert.equal(F.weekly(I,opts("project")).length, 0);
  assert.equal(F.weekly(I,opts("auto"))[0].kind, "auto");
  assert.equal(F.weekly(I,opts("skill"))[0].kind, "skill");
  I.items[id].cls = "project";
  assert.equal(F.weekly(I,wopt()).length, 0);
  assert.equal(F.weekItems(I,wopt({knownOnly:true,info:()=>null})).length,0);
  const K = idxOf([["pw.talk/a", WK, "가 채널", "script", [U("썸네일 글자는 다음에도 크게 해 줘", 0)]],
    ["pw.talk/c", WK3, "가 채널", "general", [U("썸네일 글자 항상 크게 키워 줘", 20)]],
    ["pw.talk/b", WK2, "옛 채널", "script", [U("매주 썸네일 글자 크게 그려 줘", 30)]]]);
  const g = F.weekly(K,opts("project"))[0];
  assert.equal(g.scope,"project"); assert.equal(g.items.length,2); assert.notEqual(g.kind,"auto");
});

t("주간 — 같은 일 안의 되풀이만이면 묶음 아님 · 7일 밖 · 뺀 것 · 이번 건은 안 셈", () => {
  const I = idxOf([["pw.talk/a", WK, "가 채널", "script", [U("썸네일 글자는 다음에도 크게 해 줘", 0), U("썸네일 글자 항상 크게 키워 줘", 5)]], ["pw.talk/c", WK3, "가 채널", "general", [U("이번만 썸네일 글자 크게", 6)]]]);
  assert.equal(F.weekly(I, wopt()).length, 0);
  const J = idxOf([["pw.talk/a", WK, "가 채널", "script", [U("썸네일 글자는 다음에도 크게 해 줘", -60 * 24 * 9)]], ["pw.talk/b", WK2, "나 채널", "script", [U("썸네일 글자 항상 크게 키워 줘", 60)]]]);
  assert.equal(F.weekly(J, wopt()).length, 0, "9일 전 말은 주간 밖");
  const K = idxOf([["pw.talk/a", WK, "가 채널", "script", [U("썸네일 글자는 다음에도 크게 해 줘", 0)]], ["pw.talk/b", WK2, "나 채널", "script", [U("썸네일 글자 항상 크게 키워 줘", 60)]]]);
  assert.equal(F.weekly(K, wopt()).length, 1);
  const skipId = Object.values(K.items).find(x => x.wk === WK2).id;
  assert.equal(F.weekly(K, wopt({ skip: id => id === skipId })).length, 0, "뺀 것은 묶음에서 빠짐");
});
t("주간 — 같은 프로젝트면 프로젝트 한정 후보 · 주기 말이 섞이면 신규 자동화 검토 · 스킬 없으면 공통 기준", () => {
  const I = idxOf([["pw.talk/a", WK, "가 채널", "script", [U("매주 월요일 조회수 표를 정리해 줘", 0)]], ["pw.talk/c", WK3, "가 채널", "general", [U("조회수 표는 다음에도 월요일 기준으로 정리", 30)]]]);
  const g = F.weekly(I, wopt())[0]; assert.ok(g); assert.equal(g.kind, "auto"); assert.equal(g.scope, "project"); assert.match(F.weekDraft(g), /신규 자동화 검토/);
  const J = idxOf([["pw.talk/c", WK3, "가 채널", "general", [U("정산표는 다음에도 날짜순으로", 0)]], ["pw.talk/b", WK2, "나 채널", "script", [U("정산표 항상 날짜순 정렬", 30)]]]);
  assert.equal(F.weekly(J, wopt())[0].kind, "new");
});
t("주간 — 일 번호와 프로젝트가 어긋난 줄(일이 다른 프로젝트로 옮겨짐)은 섞지 않음 · 목록에 없는 일은 「못 찾음」 표시", () => {
  const I = idxOf([["pw.talk/a", WK, "옛 채널", "script", [U("썸네일 글자는 다음에도 크게 해 줘", 0)]], ["pw.talk/b", WK2, "나 채널", "script", [U("썸네일 글자 항상 크게 키워 줘", 60)]]]);
  assert.equal(F.weekly(I, wopt()).length, 0, "프로젝트가 바뀐 일 번호를 묶음에 넣음");
  const J = idxOf([["pw.talk/a", "wk-0000dd04", "가 채널", "script", [U("썸네일 글자는 다음에도 크게 해 줘", 0)]], ["pw.talk/b", WK2, "나 채널", "script", [U("썸네일 글자 항상 크게 키워 줘", 60)]]]);
  const g = F.weekly(J, wopt())[0]; assert.ok(g); assert.equal(g.works.find(w => w.wk === "wk-0000dd04").gone, true);
});
t("제안 글 — 범위 기본은 이번 건 · 범위마다 다른 줄 · 내 말 그대로 · 근거 시각 · 아직 적용 안 됨 · 확인 전 만들지 않음", () => {
  const c = F.detect([U("썸네일 글자는 다음에도 크게 해 줘", 0), U("썸네일 글자는 다음에도 크게 해 줘", 3)], { wk: WK }).cands[0];
  const d0 = F.draft(c, { proj: "가 채널", title: "가 3편 대본", skills: ["content-production"] });
  assert.match(d0, /^\/log 제안/); assert.match(d0, /- 범위: 이번 건만/); assert.ok(d0.includes("「썸네일 글자는 다음에도 크게 해 줘」")); assert.match(d0, /같은 말 2번/);
  assert.ok(d0.includes(WK) && d0.includes("가 채널") && d0.includes("아직 적용 안 됨") && /만들거나 고치지 말고/.test(d0));
  assert.match(F.draft(c, { scope: "project", proj: "가 채널" }), /- 범위: 프로젝트 한정 — 가 채널/);
  assert.match(F.draft(c, { scope: "skill", skills: ["content-production"] }), /- 범위: 공통 스킬 — content-production/);
  assert.match(F.draft(c, { scope: "skill", skills: ["content-production"] }), /기존 스킬 「content-production」를 최근/);
  assert.match(F.draft(c, { scope: "auto" }), /예약은 만들지 않고/);
  assert.match(F.draft(c, { scope: "이상한 값" }), /- 범위: 이번 건만/);
});
t("공개 코드 — 새 파일에 메일 · 전화 · 실제 Slack/작업실 주소 · 키 모양 없음", () => {
  const files = ["src/home-feedback.js", "src/home-feedback-view.js", "src/home-feedback.css", "tests/home/feedback.cjs", "tests/home/feedback.mjs"];
  for (const f of files) {
    const p = path.join(__dirname, "..", "..", f); if (!fs.existsSync(p)) continue;
    const s = fs.readFileSync(p, "utf8");
    assert.ok(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/.test(s.replace(/x@example\.com/g, "")), f + " 메일 주소");
    assert.ok(!/01[016789]-?\d{3,4}-?\d{4}/.test(s), f + " 전화");
    assert.ok(!/slack\.com\/archives|docs\.google|drive\.google|sk-[A-Za-z0-9]{10}|eyJ[A-Za-z0-9_-]{20}/.test(s), f + " 주소 · 키");
  }
});

console.log(`\n${n - bad}/${n} 통과`);
process.exit(bad ? 1 : 0);
