/* 큰바위 훈련기 4판 — 상황별 라이브러리 · 학습 방법 · 장면 맥락 (br-v3*.js 위, A · B 같이 · bigrock.html 이 끼움)
   2026-12-14 — 장면에 맥락이 없다는 정정 · 운동 앱처럼 상황별로 골라 반복하는 연습 요청.
   - 맥락: 장면마다 관계 · 무슨 일 · 앞 대화(이전 턴 내가 고른 답 포함) · 지금 상대 말 · 목표를 칸을 나눠 보인다. 예전 저장분(scene.situation)도 그대로.
   - 라이브러리(#<v>/lib[/<분류>] · #<v>/sit/<id>): 볼트 situations-v4.json → 맥 bigrock_v3.py → br.data/sit(읽기만, 맞는 항목만).
     자료가 아직 없으면 위키 기술의 장면(scenes)으로 기본 목록을 만든다(분류는 낱말로 짐작 · 「기본 장면」 표시).
   - 학습 방법(play.mode): judge 비교·판단(맥 안 부름 · 고른 뒤 해설) · write 힌트 없이 직접 한 마디 · rep 한마디 반복 3회 세트 · play 연속 상황극 · 복습은 약한 상황을 write 로.
   - 채널(play.chan): chat 카톡 — 말풍선 · 보낼 답, 표정 · 몸짓 입력 · 채점 없음 / phone 전화 — 보이는 단서 없음 / face 대면.
   상황 · 방법 · 자료의 방법과 기준은 장면 열기 · 채점 · 결산 요청에 그대로 들어간다(v4Lines).
   5판(2026-12-14 — 이름 붙이기 등 원기획 · 2판 기술이 빠졌다는 정정) — 원기획 · 2판에서 빠졌던 기술을 되살리고 기술마다 따로 연습:
   - 방법 learn 예시 보고 따라 하기(예시 · 힌트 = 도움 받음, p.help 에 남김) · check 새 문제로 확인(예문은 직접 펼칠 때만 보임).
   - 상황 stage(learn · check · play) · example · hint · variants(한 문장 변형) · legacy(2판 같은 id) — 볼트 「기술 보완 5판.json」 → 맥 → br.data/sit.
   - 기술 fmt — rename · timing(답 앞에 언제) · variants(반복마다 기법 지정) · quick(즉흥 — 반복마다 새 문제, 시간은 재도 채점 안 함). repeat = 기술마다 반복 규칙.
   - 영역 거르기는 상황에 붙은 모든 기술의 영역으로(중복 한 번) · 색과 점수는 첫 기술 영역 그대로. 찾기는 찾는 말(aka) · 띄어쓰기 · 붙히기 오타까지. */
let SITD = null;
const CATS4 = [["카톡", "💬"], ["대면 대화", "🗣"], ["첫 만남", "👋"], ["모임", "👥"], ["데이트", "☕"], ["전화", "📞"], ["갈등·거절", "⚡"], ["직장·일상", "🏢"], ["술자리", "🍻"], ["낯선 사람", "🧭"], ["안 친한 사이", "🤝"]];
const CAT_RE = [["카톡", /카톡|메시지|문자|DM|답장|읽씹/], ["전화", /전화|통화/], ["갈등·거절", /거절|다툼|갈등|서운|사과|싫은 소리|화가|화난/], ["데이트", /데이트|소개팅|둘이 저녁|영화 보/], ["술자리", /술자리|회식|건배|술 한잔|한잔하|2차/],
  ["모임", /모임|회식|파티|동호회|스터디|친구들|여럿/], ["첫 만남", /처음|첫 만남|낯선|옆자리|처음 본/], ["직장·일상", /회사|직장|동료|팀장|상사|출근|가게|이웃|점원/]];
const chanOf = c => c === "카톡" ? "chat" : c === "전화" ? "phone" : "face";
const catIcon = c => (CATS4.find(x => x[0] === c) || [, "•"])[1];
const guessCat = t => { const s = String(t || ""); for (const [c, re] of CAT_RE) if (re.test(s)) return c; return "대면 대화"; };
const MODE4 = {
  judge: ["비교·판단", "두 답 중 더 맞는 말을 고르고 이유를 쓴 뒤 해설을 봐요", "2분"],
  write: ["힌트 없이 직접", "고를 말 · 해석 없이 내 말로 한 마디 → 행동별 채점 → 다시", "3분"],
  rep: ["한마디 반복 세트", "같은 첫 말에 3번 — 매번 피드백 받고 바꿔 말해요", "3회 · 6분"],
  play: ["연속 상황극", "고를 말과 함께 3턴 이어 가요", "3턴 · 6분"],
  learn: ["예시 보고 따라 하기", "원리 · 예시를 보고 같은 방법을 이 장면에 맞게 — 힌트는 필요할 때만", "3분"],
  check: ["새 문제로 확인", "먼저 혼자 풀고 필요하면 답과 교과서를 펼쳐 봐요", "2분"],
  step4: ["4단계 · 관찰 → 해석 → 행동 → 확인", "보이는 것 → 여러 해석 → 어느 쪽이어도 괜찮은 작은 행동 → 반응 보고 다음", "4분"] };
const MODE_RULE = { write: "힌트 · 고를 말 없이 동욱이 직접 쓴 한 마디만 채점한다. 한 턴으로 끝난다(end true). options · body 는 빈 배열.",
  rep: "같은 첫 말에 한 마디씩 3번 반복하는 세트다. 한 턴만 채점하고 바꿀 한 가지를 준다(end true). options · body 는 빈 배열.",
  play: "같은 상황에서 이어지는 상황극(여러 턴).", judge: "두 답 비교 — 앱이 해설한다.",
  learn: "예시를 보고 따라 하는 연습이다(도움 받은 답 — 혼자 쓴 답과 같은 조건으로 비교하지 않는다). 한 턴만 채점하고 바꿀 한 가지를 준다(end true). options · body 는 빈 배열. 동욱 말이 본 예시 문장을 거의 그대로 옮겼으면 기술 항목은 1점까지 — 같은 방법을 이 장면에 맞게 새로 쓴 것만 2점.",
  check: "새 문제 확인 — 힌트 · 예시 없이 처음 푸는 문제다. 한 턴만 채점하고 바꿀 한 가지를 준다(end true). options · body 는 빈 배열.",
  step4: "교과서 바디랭귀지 6장 네 단계 연습이다. 동욱이 ① 관찰(보이는 것만) ② 여러 해석 ③ 작은 행동(이번 턴 말 · 행동) ④ 반응 보고 다음을 적었다. s1~s4 항목은 네 칸 중 해당 칸 글을 그대로 인용해 채점한다. ① 에 해석 · 단정이 섞이면 1점까지, ② 가 하나뿐이거나 단정이면 0~1점, ③ 이 한 해석에만 맞는 행동(붙잡기 · 떠보기)이면 0~1점, ④ 는 반응별로 다음이 달라야 2점 · 분명한 말(거절 · 그만)이 몸짓보다 먼저여야 한다. 한 턴만 채점(end true). options · body 는 빈 배열." };
/* 2026-12-24 4단계(교과서 바디랭귀지 6장 「보이는 것 → 여러 해석 → 작은 행동 → 반응 보고 다음」) — 네 영역 상황별 행동 연습. 채점표는 이 네 항목(어느 칸 글이든 근거 any).
   대면 상황만(카톡 · 전화는 보이는 단서가 없다). 근거 칸 = 말 · 행동 + 적은 세 칸(trSegs) */
function step4Rubric(w){ const wid = (w && w.id) || "", area = (w && w.area) || "";
  return [["s1", "① 관찰 — 상대 말 · 몸짓 · 달라진 점을 해석 없이 보이는 대로 적었다"], ["s2", "② 여러 해석 — 두 개 이상 세우고 하나로 정하지 않았다"],
    ["s3", "③ 작은 행동 — 어느 해석이어도 괜찮은 한마디 · 행동을 골랐다"], ["s4", "④ 반응 확인 — 상대 반응에 따라 다음을 다르게 정했다(분명한 말이 먼저)"]].map(([k, label]) => ({ k, label, wid, area, na: "", act: "any", src: "any" })); }
const isLone = p => !!p && (p.mode === "write" || p.mode === "rep" || p.mode === "learn" || p.mode === "check" || p.mode === "step4");   /* 한 턴으로 앱이 닫는 방법 — 고를 말 · 몸짓 추천 없음 */
const techOf = p => wikiOf(((p && p.focus) || [])[0]) || {};
const WHEN5 = ["지금", "말 끝나고", "다음에", "안 함"];
const CHAT_RULE = "- 카카오톡 대화다: 상대의 표정 · 눈빛 · 몸짓 · 행동을 쓰지 않는다(action 은 빈 칸, cues · body 는 빈 배열). 메시지 말투로 짧게. 동욱 행동은 채점하지 않는다 — 보낸 메시지 글만 본다.";
const PHONE_RULE = "- 전화 통화다: 보이는 것(표정 · 몸짓 · 눈빛)은 없다. action 은 목소리 · 쉼만 아주 짧게, cues · body 는 빈 배열.";
const PHONE_SAY = " 채점은 말만.", PHONE_VOICE = " 채점은 말과, 동욱이 스스로 적은 목소리 · 쉼만 — 녹음이 없으니 적은 게 없으면 목소리 · 속도 · 톤 항목은 pts 를 null(관찰 불가)로, 점수에서 뺀다. 목소리 항목의 ev 는 적은 목소리 · 쉼 글에서만(대사를 옮기면 앱이 관찰 불가로 뺀다). 상대 목소리 단서를 알아챈 것은 내 말로 본다.";
const FACE_BODY = "- 대면 장면이다: 동욱이 적은 행동 · 몸짓 · 목소리(말 없이 한 동작 포함)도 채점 근거다 — 녹음 · 영상이 없으니 적지 않은 행동 · 목소리 항목은 null(관찰 불가) — 행동 · 목소리 항목의 ev 는 동욱이 적은 행동 글에서만, 말 항목의 ev 는 동욱 말에서만 옮긴다(다른 칸 글이면 앱이 관찰 불가로 뺀다). 말 없이 행동만 한 턴이면 말 항목은 null(관찰 불가)로 두고, 동욱 말을 지어내지 않는다.";

/* ── 채점 항목의 종류 = 근거를 찾는 칸 — 말(""), 보이는 행동(body), 들리는 목소리(voice), 둘 중 한 칸(any). 채널에서 볼 수 없는 항목은 채점표에 넣지 않는다 ──
   카톡: 말만 · 전화: 말 + 목소리(스스로 적은 것만) · 대면: 말 + 행동(목소리 포함).
   2026-12-14 근거 분리 — 이 함수 하나가 채점표 · 입력 칸 · 근거 검사(evSrc) · 채점 요청을 같이 정한다. 저장된 act 보다 항목 글을 믿는다(예전 · 3판 · 종합시험도 같은 기준).
   - 상대 단서를 읽는 항목(「목소리 단서를 알아챘다」 · 「몸짓 하나로 단정하지 않았다」)은 내 목소리 · 몸이 아니다 → any(내 목소리 칸에 억지로 넣지 않는다)
   - 몸 · 목소리 말과 말로 하는 동작이 같이 있으면(「접촉 전에 물었다」 · 「눈을 맞추고 말한 뒤」) → any
   - 몸짓 영역 기술인데 몸 · 목소리 말이 없는 항목(「여러 해석」 · 「확인 행동」)은 any, 말로 하는 동작이면 말 */
const VIS_RE = /표정|시선|눈을|눈이|눈빛|눈 ?맞|눈맞춤|몸을|몸이|몸짓|자세|간격|팔짱|고개|끄덕|미소|휴대폰을 내려|폰을 내려|기울였|기울이|어깨|턱|접촉|동작|손을|손이|정한 거리|만든 거리|거리를 (지|두|좁|유지)|다가가|다가섰|물러서/;
const AUD_RE = /목소리|말끝|말 끝|톤을|톤이|톤과|속도와 톤|숨을|숨 고|숨 쉴|억양|또렷|평소 속도|말 속도|말하는 속도/;
const CUE_RE = /단서|단정하지/, TALK_RE = /물었|묻는|물어|물음|말한 |말해|말로|말했|질문|대답/;
function actOf(label, w){
  const l = String(label || "");
  if (CUE_RE.test(l)) return "any";
  const a = AUD_RE.test(l) ? "voice" : VIS_RE.test(l) ? "body" : "";
  if (a) return TALK_RE.test(l) ? "any" : a;
  return w && w.area === bodyArea() && !TALK_RE.test(l) ? "any" : "";
}
/* 채널 — 카톡은 말 항목과 상대 단서 읽기(말로 보임)만 · 전화는 보이는 몸 항목 빼고. any 도 몸 · 목소리 말이 있으면 그 채널에서 볼 수 있을 때만 */
const chanOk = (chan, act, label) => { const v = VIS_RE.test(label || ""), a = AUD_RE.test(label || "");
  return chan === "chat" ? !act || (act === "any" && CUE_RE.test(label || "") && !v && !a) : chan === "phone" ? act !== "body" && !(act === "any" && v && !a) : true; };
const NA4 = { voice: "녹음이 없어 글로만 하면 관찰 불가 — 내가 적은 목소리 · 쉼만 근거", body: "내가 적은 행동이 없으면 관찰 불가", any: "" };
/* 자료 기준(criteria)은 상황의 기술 중 맞는 쪽에 — 몸 · 목소리 말이면 몸짓 기술, 아니면 말 기술 (영역 셈이 맞게) */
function critOwner(S, label){
  const b = AUD_RE.test(label) || VIS_RE.test(label), body = S.find(w => w.area === bodyArea()), talk = S.find(w => w.area !== bodyArea());
  return (b ? body || talk : talk || body) || S[0];
}

/* ── 상황 목록 — 볼트 자료(맞는 것만) + 자료가 없을 때 위키 장면 ── */
let SITC = { k: null, v: [] };
function sitAll(){
  if (SITC.k === V3D && SITC.s === SITD) return SITC.v;
  const cur = (SITD && Array.isArray(SITD.items) ? SITD.items : []).filter(x => x && x.id && CATS4.some(c => c[0] === x.category) && (x.skills || []).some(wikiOf));
  const der = [];
  wikis().forEach(w => (w.scenes || []).forEach((s, i) => { if (!s || !s.situ) return;
    let cat = guessCat(s.situ + " " + w.name); if (w.area === bodyArea() && cat === "카톡") cat = "대면 대화";   /* 몸짓 기술 장면을 카톡으로 짐작하면 볼 행동이 하나도 안 남는다 */
    der.push({ id: "w~" + w.id + "~" + i, category: cat, title: s.situ.length > 36 ? s.situ.slice(0, 34) + "…" : s.situ, skills: [w.id], level: w.level || 2,
      context: s.situ, before: [], opening: "", goal: w.one ? w.name + " — " + w.one : w.name, method: (w.steps || []).join(" → "), good: "", bad: "", why: "", next: "", criteria: [],
      sources: (w.src || []).map(x => ({ t: x.t, url: x.url || "", path: x.path || "", note: x.note || "", kind: x.kind || "" })), der: true }); }));
  SITC = { k: V3D, s: SITD, v: cur.concat(der) };
  return SITC.v;
}
const sitOf = id => sitAll().find(x => x.id === id);
const sitArea = x => (wikiOf((x.skills || [])[0]) || {}).area || "";   /* 색 · 점수는 첫 기술 영역 */
const sitAreas = x => [...new Set((x.skills || []).map(k => (wikiOf(k) || {}).area).filter(Boolean))];   /* 거르기 · 개수는 붙은 기술 모두(한 번씩) */
/* 찾기 — 띄어쓰기 · 대소문자 무시, 자주 틀리는 「붙히기 · 부치기」는 「붙이기」로 */
const nq = t => String(t || "").toLowerCase().replace(/\s+/g, "").replace(/붙히|부치|붙치/g, "붙이");
/* 출처 묶음 이름 — 「채널 · 제목 시점」이면 채널(하랏 · 분석좌 · 관계 위키 …), 논문 · 연구는 「연구 논문」 하나로. 자르지 않는다 */
const srcText = s => String((s && (s.t || s.name)) || "").trim();
const isVid = s => /영상/.test((s && s.kind) || "") || /youtu\.?be/.test((s && s.url) || "");
function srcName(s){
  const t = srcText(s); if (!t) return "";
  if (/연구|논문/.test((s && s.kind) || "")) return "연구 논문";
  return t.split(/\s[·—]\s|\s-\s|:\s/)[0].trim();
}
let SRCC = { k: null, v: null };
function srcGroups(){   /* 묶음마다 개수 · 영상 채널인지 — 영상 채널(하랏 · 분석좌 등)을 앞에 */
  const A = sitAll(); if (SRCC.k === A) return SRCC.v;
  const M = {}; A.forEach(x => { const seen = {}; (x.sources || []).forEach(s => { const n = srcName(s); if (!n) return; const g = M[n] || (M[n] = { n, c: 0, vid: 0 }); if (!seen[n]) { g.c++; seen[n] = 1; } if (isVid(s)) g.vid++; }); });
  const v = Object.values(M).sort((a, b) => (b.vid ? 1 : 0) - (a.vid ? 1 : 0) || b.c - a.c || a.n.localeCompare(b.n));
  SRCC = { k: A, v }; return v;
}
const sitSrcs = x => { const N = [...new Set((x.sources || []).map(srcName).filter(Boolean))], G = srcGroups().map(g => g.n); return N.sort((a, b) => G.indexOf(a) - G.indexOf(b)); };
const sitHay = x => nq([x.id, x.title, x.context, x.opening, x.goal, x.category, x.method, x.good, x.bad, x.why, x.next, x.legacy, ...(x.before || []).map(b => b.text), ...(x.criteria || []),
  ...(x.skills || []).map(k => { const w = wikiOf(k) || {}; return (w.name || "") + " " + (w.one || "") + " " + (w.aka || []).join(" "); }), ...sitSrcs(x), ...(x.sources || []).map(s => srcText(s) + " " + (s.note || ""))].join(" "));
/* 도움 — 예시 · 힌트를 보고 한 답은 혼자 한 답과 따로 센다 */
const helped = p => !!p && (p.mode === "learn" || (p.help || []).length > 0);
const helpTag = p => p.mode === "judge" ? "" : helped(p) ? `<span class="pill dash">도움 · ${esc((p.help && p.help.length ? p.help : ["예시"]).join(" · "))}</span>` : `<span class="pill ok">혼자</span>`;
function sitStats(id){
  const L = playList().filter(p => p.sit === id), D = L.filter(p => p.state === "done"), last = D[0], s = last ? playScore(last) : null;
  const pc = q => { const t = q ? playScore(q) : null; return t && t.max ? Math.round(t.total / t.max * 100) : null; }, solo = D.find(p => p.mode !== "judge" && !helped(p)), aid = D.find(helped);
  return { n: D.length, live: L.find(p => p.state !== "done" && !p.mock), last, pct: s && s.max ? Math.round(s.total / s.max * 100) : null, sc: s, solo: pc(solo), aid: pc(aid), nSolo: D.filter(p => p.mode !== "judge" && !helped(p)).length };
}
function weakSits(){
  const M = {}; playList().filter(p => p.sit && p.state === "done" && !helped(p)).forEach(p => { if (!M[p.sit]) { const s = playScore(p); M[p.sit] = s.max ? s.total / s.max : null; } });
  const out = Object.keys(M).filter(k => M[k] != null && M[k] < 0.6 && sitOf(k)).map(k => ({ x: sitOf(k), why: `지난번 ${Math.round(M[k] * 100)}%`, r: M[k] }));
  const W = weakLabels(3).filter(w => w.wid);
  sitAll().filter(x => !(x.id in M) && x.opening).forEach(x => { const w = W.find(y => (x.skills || []).includes(y.wid)); if (w && out.length < 6) out.push({ x, why: `약한 행동 「${w.label.split(" — ")[0]}」 ${w.pts}/${w.max}`, r: 0.7 }); });
  return out.sort((a, b) => a.r - b.r).slice(0, 5);
}

/* ── 맥락 칸 — 관계 · 무슨 일 · 앞 대화 / 목표 (지금 상대 말은 장면 카드) ── */
const bub = (b, name) => `<p class="bub${b.who === "나" ? " me" : ""}"><small>${b.who === "나" ? (b.mine ? "내가 한 답" : "나") : esc(name)}</small>${esc(b.text)}</p>`;
function ctxLog(p, ti){
  const sc = p.scene || {}, name = playPartner(p).name || "상대", L = (sc.before || []).filter(b => b && b.text).map(b => ({ who: b.who === "나" ? "나" : "상대", text: b.text }));
  (p.turns || []).slice(0, ti).forEach(tu => { if (tu.them && tu.them.say) L.push({ who: "상대", text: tu.them.say }); const tr = pickTry(tu); if (tr && (tr.say || tr.body)) L.push({ who: "나", text: tr.say || "(말 없이) " + tr.body, mine: true }); });
  return { L, name };
}
function ctxTop(p, ti, noLog){
  const sc = p.scene || {}, pa = playPartner(p), ch = chapterOf(p), what = sc.situation || (ch && ch.situation) || "", rel = sc.rel || pa.about || "";
  const { L, name } = ctxLog(p, ti), shown = L.slice(-4);
  const log = L.length && !noLog ? `<div class="ctx-r"><span class="ctx-k">앞 대화</span><div class="ctx-log">${L.length > shown.length ? `<details class="more"><summary>대화 전체 ${L.length}줄 펼쳐보기</summary>${L.map(b => bub(b, name)).join("")}</details>` : ""}${shown.map(b => bub(b, name)).join("")}</div></div>` : "";
  if (!what && !rel && !log) return `<section class="ctx thin" aria-label="장면 맥락"><p class="small">이 장면엔 맥락 설명이 없어요 — 코치가 만든 예전 장면이에요. <button type="button" class="btn sm" data-v4remake="${esc(p.id)}">맥락 있게 새로 만들기</button></p></section>`;
  return `<section class="ctx" aria-label="장면 맥락">${pa.name || rel ? `<div class="ctx-r"><span class="ctx-k">관계</span><p><b>${esc(pa.name || "상대")}</b>${rel ? " · " + esc(rel) : ""}</p></div>` : ""}
    ${what ? `<div class="ctx-r"><span class="ctx-k">무슨 일</span><p>${esc(what)}</p>${sc.ask && sc.ask !== what ? `<p class="tiny muted">내가 고른 장면: ${esc(sc.ask)}</p>` : ""}</div>` : ""}${log}</section>`;
}
function ctxGoal(p){
  if (examLock(p)) return "";
  const sc = p.scene || {}, w = wikiOf((p.focus || [])[0]), g = sc.goal || (w ? w.name + (w.one ? " — " + w.one : "") : "");
  return g ? `<p class="ctx-goal"><span class="ctx-k">목표</span>${esc(g)}${p.mode && MODE4[p.mode] ? ` <span class="pill dash">${esc(p.quick ? "즉흥 연속" : MODE4[p.mode][0])}${p.mode === "rep" ? " " + (p.rep || 1) + "/3" : ""}</span>` : ""}${p.variant ? ` <span class="pill me">이번 기법 · ${esc(p.variant)}</span>` : ""}</p>` : "";
}
/* 카톡 — 앞 대화와 지금 온 메시지를 말풍선으로. 표정 · 몸짓 없음 */
function chatThread(p, ti){
  const { L, name } = ctxLog(p, ti), t = (p.turns[ti] || {}).them || {};
  return `<section class="kakao" aria-label="카톡 대화"><div class="k-top"><b>${esc(name)}</b><span class="tiny">카톡</span></div>${L.map(b => bub(b, name)).join("")}${t.say ? `<p class="bub now"><small>지금 온 메시지</small>${esc(t.say)}</p>` : ""}</section>`;
}
/* 채널에 맞게 — 카톡은 표정 · 몸짓을, 전화는 보이는 단서를 뺀다(AI 가 넣어도) */
function chanStrip(p, them, body){
  if (!p || (p.chan !== "chat" && p.chan !== "phone")) return { them, body };
  const t = Object.assign({}, them, { cues: [] }); t.action = p.chan === "phone" && /목소리|쉼|한숨|웃음소리|침묵|말이 빨라|조용/.test(t.action || "") ? t.action : "";
  return { them: t, body: [] };
}
function v4Lines(p){
  const sc = p.scene || {}, L = [], name = playPartner(p).name || "상대";
  if (sc.rel) L.push("관계: " + sc.rel);
  if ((sc.before || []).length) L.push("[이 장면 바로 앞에 주고받은 말]", ...sc.before.map(b => (b.who === "나" ? "동욱: " : name + ": ") + b.text));
  if (sc.goal) L.push("연습 목표: " + sc.goal);
  if (p.ref && p.ref.method) L.push("이 상황에서 기술 쓰는 방법(자료 — 코칭 · change 는 이 순서에 맞춰): " + p.ref.method);
  const SL = refLinks(p);
  if (SL.length) L.push("자료(코칭 근거 — 이 대목의 요지에 맞춰): " + SL.map(s => srcText(s) + (s.note ? " — " + String(s.note).slice(0, 160) : "")).join(" / "));
  else if (p.ref && (p.ref.src || []).length) L.push("자료: " + p.ref.src.join(" / "));
  if (p.chan === "chat") L.push(CHAT_RULE); else if (p.chan === "phone") L.push(PHONE_RULE + (p.voice ? PHONE_VOICE : PHONE_SAY)); else if (p.body && p.sit) L.push(FACE_BODY);
  if (p.mode && MODE4[p.mode]) L.push(`학습 방법: ${MODE4[p.mode][0]}${p.mode === "rep" ? ` ${p.rep || 1}/3번째` : ""} — ${MODE_RULE[p.mode]}`);
  const tw = techOf(p);
  if (p.wsel && tw.id) L.push(`사용자가 고른 연습 기술: ${tw.name} — 코칭 · change · 목표는 이 기술 기준(상황에 붙은 다른 기술은 맥락일 뿐)${(p.ref || {}).of ? `. 자료 예문(${p.ref.of} 기준)은 이 기술 채점 근거가 아니다` : ""}`);
  if ((tw.use || []).length) L.push("이 기술 쓸 때: " + tw.use.join(" / "));
  if ((tw.stop || []).length) L.push("이 기술을 멈출 때(이 장면이 이쪽이면 안 쓰는 판단이 맞다): " + tw.stop.join(" / "));
  if (!sc.goal && tw.goal) L.push("연습 목표: " + tw.goal);
  if (p.mode === "learn" && p.ex) L.push(`동욱이 본 예시(같은 방법 · 다른 장면): ${p.ex.situ ? p.ex.situ + " → " : ""}「${p.ex.say}」`);
  if ((p.help || []).includes("힌트") && p.hint) L.push("동욱이 본 힌트: " + p.hint);
  if (p.variant) L.push(`이번 반복에 쓸 기법: ${p.variant} — 이 기법이 보이는지가 「이번 기법」 항목의 근거. 원래 사실은 바꾸지 않는다.`);
  if (p.mode === "rep" && tw.repeat) L.push("이 기술 반복 규칙: " + tw.repeat);
  if (tw.fmt === "timing") L.push("동욱 말 앞 괄호((지금) · (말 끝나고) · (다음에) · (안 함))는 동욱이 고른 때다 — 때를 고르는 항목의 근거로 본다. (안 함)도 맞는 판단일 수 있다.");
  if (tw.fmt === "quick" || p.quick) L.push("즉흥 — 답한 빠르기는 채점하지 않는다. 상대 말에서 출발했는지 · 짧은지 · 넘겼는지만 본다.");
  if (p.mode === "rep" && p.setId) { const prev = playList().filter(q => q.setId === p.setId && q.id !== p.id && q.state === "done").map(q => ((pickTry(q.turns[0] || {}) || {}).sc || {}).change).filter(Boolean); if (prev.length) L.push("앞 반복에서 받은 바꿀 것: " + prev.join(" / ")); }
  return L;
}

/* ── 상황 시작 ── */
/* 7판 — 목표 한 곳: 고른 기술이 상황의 첫 기술이 아니면 그 기술 목표(상황 화면 · 바로 답하기 · 연습 · 모의고사가 같은 글) */
function sitGoal(x, sw){ const first = ((x && x.skills) || []).find(wikiOf), tw = wikiOf(sw) || {}; return sw && tw.id && sw !== first ? (tw.goal || (tw.name || "") + (tw.one ? " — " + tw.one : "")) : (x && x.goal) || ""; }
/* 상황 채점표 — 자료 기준(최대 4) → 모자라면 기술 위키 기준. 채널에서 볼 수 없는 항목(카톡의 몸짓 · 목소리, 전화의 몸짓)만 뺀다.
   대면이면 몸짓 항목을 남긴다(예전엔 몸짓을 모두 빼서 몸짓 장면 채점표가 비었다). 항목마다 act(말 · body · voice)와 관찰 불가 조건(na) */
function sitRubric(x, chan, wid){
  let S = (x.skills || []).map(wikiOf).filter(Boolean); const R = []; if (!S.length) return R;
  chan = chan || chanOf(x.category);
  const own = wid && S.find(w => w.id === wid);   /* 6판 — 고른 기술: 그 기술 항목을 먼저 · 둘까지 꼭(상황의 첫 기술이 아니어도) */
  if (own) S = [own].concat(S.filter(w => w !== own));
  const add = (w, label, na) => { label = str(label); if (R.length >= 4 || !label || R.some(r => r.label === label)) return; const act = actOf(label, w); if (!chanOk(chan, act, label)) return;
    R.push({ k: "r" + (R.length + 1), label, wid: w.id, area: w.area, na: [str(na), act ? NA4[act] : ""].filter(Boolean).join(" · "), act }); };
  if (own) {
    const C = (x.criteria || []).map(str).filter(Boolean), mine = C.filter(c => critOwner(S, c) === own), n = () => R.filter(r => r.wid === own.id).length;
    mine.forEach(c => add(own, c, ""));
    (own.criteria || []).forEach((c, j) => { if (n() < 2) add(own, c, (own.na || [])[j]); });
    C.filter(c => !mine.includes(c)).forEach(c => add(critOwner(S, c), c, ""));
    if (R.length < 3) S.slice(1, 2).forEach(w => (w.criteria || []).slice(0, 1).forEach((c, j) => add(w, c, (w.na || [])[j])));
  } else {
    (x.criteria || []).forEach(c => add(critOwner(S, str(c)), c, ""));
    if (R.length < 3) S.slice(0, 2).forEach((w, i) => (w.criteria || []).slice(0, i ? 1 : 2).forEach((c, j) => add(w, c, (w.na || [])[j])));
    if (R.length < 2) S.forEach(w => (w.criteria || []).forEach((c, j) => add(w, c, (w.na || [])[j])));
  }
  /* 대면에 몸짓 기술이 붙었는데 자료 기준이 모두 말이면 — 그 기술의 행동 기준 하나를 꼭 넣는다(몸짓 상황인데 볼 행동이 없지 않게) */
  const bw = chan === "face" && S.find(w => w.area === bodyArea());
  if (bw && !R.some(r => r.act)) { const j = Math.max(0, (bw.criteria || []).findIndex(c => VIS_RE.test(c) || AUD_RE.test(c))), c = (bw.criteria || [])[j];
    if (c && !R.some(r => r.label === c)) { if (R.length >= 4) { const i = R.map(r => !own || r.wid !== own.id).lastIndexOf(true); R.splice(i < 0 ? R.length - 1 : i, 1); R.forEach((r, k) => { r.k = "r" + (k + 1); }); } add(bw, c, (bw.na || [])[j]); } }
  return R;
}
/* 6판 — 고른 기술 유지: 상황에 붙은 기술 중 무엇으로 연습하나(고른 게 없으면 첫 기술) · 그 기술이 이 채널에서 채점되나 */
const sitWid = (x, w) => x && w && (x.skills || []).includes(w) && wikiOf(w) ? w : "";
const sitFocus = (x, w) => { const F = (x.skills || []).filter(wikiOf); return (w && F.includes(w) ? [w].concat(F.filter(k => k !== w)) : F).slice(0, 2); };
let FITC = { k: null, m: {} };
function sitFits(x, wid){   /* 이 상황에서 이 기술 항목이 하나라도 채점되나(카톡에 몸짓 기술 등은 안 됨) */
  if (FITC.k !== sitAll()) FITC = { k: sitAll(), m: {} };
  const key = x.id + "|" + wid; if (!(key in FITC.m)) FITC.m[key] = sitRubric(x, chanOf(x.category), wid).some(r => r.wid === wid);
  return FITC.m[key];
}
const rubBody = (R, chan) => (chan || "face") === "face" && (R || []).some(r => !!actOf(r.label, wikiOf(r.wid)));   /* 대면: 행동 · 목소리(· 둘 중 한 칸) 항목 → 적는 칸(채점) */
const rubVoice = (R, chan) => chan === "phone" && (R || []).some(r => actOf(r.label, wikiOf(r.wid)) === "voice");   /* 전화: 내 목소리 항목만 — 상대 목소리 단서(any)는 말로 */
/* 예전 저장분 보완(화면에서만 · 저장은 내가 다음에 할 때) — 아직 채점 안 한 상황 장면은 지금 채점표로, 대면 몸짓 항목이 있으면 행동 칸을 연다 */
const V4FIX = new WeakSet();
function v4Fix(p){
  if (!p || !p.sit || p.mode === "judge" || p.mode === "step4" || V4FIX.has(p)) return p;   /* 4단계는 채점표가 단계(s1~s4) — 상황 채점표로 바꾸지 않는다 */
  const x = sitOf(p.sit), chan = p.chan || (x ? chanOf(x.category) : "face"), scored = (p.turns || []).some(tu => (tu.tries || []).some(tr => tr.sc));
  if (x || scored || p.state === "done") V4FIX.add(p);   /* 상황 자료를 아직 못 받았으면 다음 그리기에 다시 */
  if (!scored && p.state !== "done") {
    const R = x ? sitRubric(x, chan, p.wsel || "") : (p.rubric || []).filter(r => chanOk(chan, actOf(r.label, wikiOf(r.wid)), r.label));
    if (R.length) p.rubric = R;
  }
  if (rubBody(p.rubric, chan)) p.body = true;
  if (rubVoice(p.rubric, chan)) p.voice = true;
  if (x && !(p.ref && p.ref.links)) p.ref = Object.assign({}, p.ref || {}, { links: sitLinks(x) });
  return p;
}
/* 출처 — 연구 · 기관 · 강좌(전문가 근거) → 위키 · 기획(볼트 정리) → 영상(볼트 사례, 시점 링크) 순, 노트와 함께.
   같은 묶음 안은 자료 순서 그대로(2026-12-25 외부 근거 개정 — 영상은 사례, 효과 근거는 전문가 자료가 앞) */
const srcRank = s => isVid(s) ? 2 : /위키|볼트|기획/.test(s.kind || "") ? 1 : 0;
const sitLinks = x => (x.sources || []).map(s => ({ t: srcText(s), url: s.url || "", path: s.path || "", note: s.note || "", kind: s.kind || "" })).filter(s => s.t).sort((a, b) => srcRank(a) - srcRank(b)).slice(0, 6);
const refLinks = p => ((p && p.ref && p.ref.links) || []).filter(s => s && s.t);
/* 기술의 첫 예시 — 위키 good 은 「말 — 이유」 */
const exOf = w => { const g = ((w && w.good) || [])[0]; if (!g) return null; const i = g.indexOf(" — "); return { situ: ((w.exSitu || [])[0]) || "", say: i > 0 ? g.slice(0, i) : g, why: i > 0 ? g.slice(i + 3) : "" }; };
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
function startSit(v, id, mode, o){
  o = o || {};
  const x = sitOf(id); if (!x) { toast("이 상황을 못 찾았어요 — 자료가 바뀌었을 수 있어요"); return null; }
  if (mode === "judge" && !(x.good && x.bad)) { toast("이 상황엔 비교할 두 답이 아직 없어요 — 「힌트 없이 직접」으로 해 봐요"); return null; }
  const sw = sitWid(x, o.wid), first = (x.skills || []).find(wikiOf), other = !!sw && sw !== first;   /* 6판 — 고른 기술(sw) · 상황의 첫 기술이 아니면 other */
  if (mode === "judge" && other) { toast("두 답 비교는 이 상황의 첫 기술 기준이에요 — 이 기술은 「직접」이나 「새 문제」로 해요"); return null; }
  if (mode === "judge" && x.stage === "check" && !solved(x.id)) { toast("새 문제는 먼저 직접 풀어 봐요 — 두 답은 확인한 뒤에 열려요"); return null; }
  const st = sitStats(id); if (!o.mock && st.live && st.live.mode === mode && !o.setId && (st.live.wsel || "") === sw) {
    const tu = st.live.turns[st.live.turns.length - 1];
    if (st.live.state === "turn" && tu && !tu.tries.length && peekTake("s:" + id)) markPeek(st.live, tu);
    location.hash = "#" + v + "/p/" + st.live.id; return st.live; }
  const chan = chanOf(x.category), focus = sitFocus(x, sw), w = wikiOf(focus[0]), tw = w || {};
  const scene = { title: x.title, place: x.category, situation: x.context, before: (x.before || []).slice(), goal: sitGoal(x, sw), opening: x.opening || "", fixed: true, sit: true, partner: { name: "", about: "" } };
  if (mode === "step4" && chan !== "face") { toast("4단계는 얼굴을 보는 상황에서 해요 — 카톡 · 전화는 「힌트 없이 직접」으로"); return null; }
  const rubric = mode === "judge" ? [{ k: "r1", label: "상황 판단 — 더 맞는 말 고르기", wid: w.id, area: w.area, na: "", act: "" }] : mode === "step4" ? step4Rubric(w) : sitRubric(x, chan, sw);
  if (sw && mode !== "judge" && !rubric.some(r => r.wid === sw)) {   /* 고른 기술을 이 채널에서 채점할 수 없으면 — 그 기술에 맞는 다른 문제로 */
    const n = !o.moved && !o.noMove && techPick(sw, mode === "quick" ? "check" : mode, [x.id]);   /* 7판 — 바로 답하기 · 모의고사(noMove)는 쓴 답이 다른 상황으로 가지 않게 옮기지 않는다 */
    if (n) { toast(`이 상황(${x.category})에선 「${tw.name.split(" — ")[0]}」을 채점할 수 없어요 — 맞는 문제로 열어요`); return startSit(v, n.id, mode, Object.assign({}, o, { moved: true })); }
    toast(`이 상황에선 「${tw.name.split(" — ")[0]}」을 채점할 수 없어요 — 기술 화면에서 다른 문제를 골라 주세요`); return null; }
  if (!rubric.length) { toast("이 상황엔 이 채널에서 볼 수 있는 채점 기준이 없어요 — 다른 상황을 골라 주세요"); return null; }   /* 빈 채점표로 0/0 「채점」을 만들지 않는다 */
  const steps = (tw.steps || []).join(" → ");
  const ref = { good: x.good || "", bad: x.bad || "", why: x.why || "", method: other ? steps || tw.principle || "" : x.method || "", next: x.next || "", src: (x.sources || []).map(srcText).filter(Boolean).slice(0, 4), links: sitLinks(x),
    ...(other ? { of: ((wikiOf(first) || {}).name || "").split(" — ")[0] } : {}) };   /* of — 해설(두 답)이 다른 기술 기준이면 그 이름 */
  const ex = mode === "learn" ? (!other && x.example && x.example.say ? x.example : exOf(tw)) : null;
  if (mode === "learn" && !ex) { toast("이 상황엔 따라 할 예시가 아직 없어요 — 「힌트 없이 직접」으로 해 봐요"); return null; }
  const vs = tw.fmt === "variants" || !sw ? x.variants || [] : [], variant = mode === "rep" && vs.length ? vs[((o.rep || 1) - 1) % vs.length] : "";
  const local = mode !== "play" && x.opening ? { them: { who: "", say: x.opening, action: "", cues: [] }, options: mode === "judge" ? shuffle([x.good, x.bad]) : [], bodyOpts: [], tries: [] } : null;
  const p = newPlay({ v, area: w.area, focus, body: mode !== "judge" && mode !== "step4" && rubBody(rubric, chan), turnsMax: mode === "play" ? 3 : 1, level: mode === "play" ? "learn" : "check", scene, rubric, sit: x.id, mode, chan, ref,
    setId: mode === "rep" ? (o.setId || uid()) : "", rep: mode === "rep" ? (o.rep || 1) : 0, review: !!o.review, local, voice: mode !== "judge" && rubVoice(rubric, chan),
    help: (mode === "learn" ? ["예시"] : []).concat(peekTake("s:" + x.id) ? [PEEK] : []), ex, hint: mode === "learn" ? (other ? steps : x.hint || "") : "", variant, quick: !!o.quick, wsel: sw, mock: o.mock || "", stay: !!o.stay });
  if (p && o.t0) p.t0 = o.t0;
  return p;
}
/* 한 턴짜리(직접 · 반복 · 판단)는 맥에 결산을 따로 묻지 않고 앱이 닫는다 */
function finishLocal(p){
  const tu = p.turns[p.turns.length - 1]; if (tu && tu.tries.length) tu.pick = tu.pick != null ? tu.pick : tu.tries.length - 1;
  const tr = pickTry(tu) || {};
  p.sum = Object.assign(playScore(p), { summary: "", coach: "", next: (tr.sc || {}).change || (p.ref || {}).next || "", used: (tr.sc || {}).used || "" });
  p.state = "done"; p.doneAt = nowIso(); v3Save("play", p); playDone(p);
}
function judgeSubmit(p){
  const tu = p.turns[0], pick = lsGet("br.v4pick." + p.id, ""), why = ((document.getElementById("v4-why") || {}).value || "").trim();
  if (!pick) { toast("더 맞는 말을 하나 골라 주세요"); return; }
  const ok = pick === (p.ref || {}).good;
  tu.tries.push({ say: pick, why, at: nowIso(), sc: { items: [{ k: "r1", pts: ok ? 2 : 0, why: ok ? "더 맞는 말을 골랐어요" : "아쉬운 말을 골랐어요", ev: pick }], headline: ok ? "맞게 골랐어요" : "다른 쪽이 더 맞아요", change: (p.ref || {}).why || "" } });
  try { localStorage.removeItem("br.v4pick." + p.id); localStorage.removeItem("br.v4why." + p.id); } catch (e) {}
  finishLocal(p); render();
}

/* ── 화면 — 라이브러리 · 상황 ── */
const lf = () => Object.assign({ area: "", lv: "", src: "", q: "", sk: "" }, lsGet("br.v4lib", {}) || {});
function libTeaser(v){
  const A = sitAll(); if (!A.length) return "";
  const W = weakSits();
  return `<section class="stack tight libt"><h2 class="sec-t">상황별 연습 <a href="#${v}/lib">전체 ${A.length} ›</a></h2>
    <div class="libcats">${CATS4.map(([c, ic]) => { const n = A.filter(x => x.category === c).length; return `<a class="lcat${n ? "" : " off"}" href="#${v}/lib/${encodeURIComponent(c)}"${n ? "" : ' aria-disabled="true"'}><span aria-hidden="true">${ic}</span><b>${esc(c)}</b><span class="num tiny">${n}</span></a>`; }).join("")}</div>
    ${(() => { const V = srcGroups().filter(g => g.vid).slice(0, 4); return V.length ? `<div class="chips srcrow" role="group" aria-label="영상 자료로 상황 고르기"><span class="tiny muted">영상 자료</span>${V.map(g => `<button type="button" class="chip" data-v4srcgo="${esc(g.n)}" title="${esc(g.n)}">▶ ${esc(g.n)} <span class="num">${g.c}</span></button>`).join("")}</div>` : ""; })()}
    ${W.length ? `<button type="button" class="pickcard" data-v4rev><span class="n" aria-hidden="true">↺</span><span class="tx"><b>약한 것 복습 · ${W.length}개</b><span>${esc(W[0].x.title)} — ${esc(W[0].why)}</span></span><span class="go" aria-hidden="true">›</span></button>` : ""}</section>`;
}
function libView(v, r){
  const F = lf(), cat = r.cat && CATS4.some(c => c[0] === r.cat) ? r.cat : "", q = nq(F.q), A = sitAll(), a8 = v === "a", sk = a8 && wikiOf(F.sk) ? F.sk : "";
  if (a8) lsPut("br.a8lib", cat);   /* 8판 — 능력별 갔다 상황별로 오면 이 분류 그대로 */
  const pass = (x, skip) => (skip === "sk" || !sk || (x.skills || []).includes(sk)) && (skip === "cat" || !cat || x.category === cat) && (skip === "area" || !F.area || sitAreas(x).includes(F.area)) && (skip === "lv" || !F.lv || x.level === +F.lv) && (skip === "src" || !F.src || sitSrcs(x).includes(F.src)) && (!q || sitHay(x).includes(q));
  const L = A.filter(x => pass(x)).sort((a, b) => (b.der ? 0 : 1) - (a.der ? 0 : 1) || a.level - b.level);
  const cnt = (k, f) => A.filter(x => pass(x, k) && f(x)).length;
  const G = srcGroups(), srcs = G.map(g => g.n), vids = G.filter(g => g.vid).map(g => g.n);   /* 출처 묶음 전부 — 영상 채널(하랏 · 분석좌 …)이 앞 */
  const chip = (k, val, name, n) => `<button type="button" class="chip${F[k] === val ? " on" : ""}" aria-pressed="${F[k] === val}" data-v4f="${k}" data-v4val="${esc(val)}" title="${esc(name)}">${k === "src" && vids.includes(val) ? "▶ " : ""}${esc(name)} <span class="num">${n}</span></button>`;
  const W = weakSits(), cur = A.filter(x => !x.der).length;
  /* 8판 A — 이 상황들에 쓰는 기술(소통 · 사회성 · 유머 · 바디랭귀지 섞임)을 골라 그 기술로 두루 연습. 많이 쓰는 순 10개 + 고른 것 */
  const SK = a8 ? (() => { const m = {}; A.filter(x => pass(x, "sk")).forEach(x => (x.skills || []).forEach(k => { if (wikiOf(k)) m[k] = (m[k] || 0) + 1; })); return Object.entries(m).sort((x, y) => y[1] - x[1]); })() : [];
  const skChip = ([k, n]) => `<button type="button" class="chip ${tone((wikiOf(k) || {}).area)}${sk === k ? " on" : ""}" aria-pressed="${sk === k}" data-v4f="sk" data-v4val="${esc(k)}" title="${esc(wikiOf(k).name)}">${esc(wikiOf(k).name.split(" — ")[0])} <span class="num">${n}</span></button>`;
  const skRow = SK.length ? `<div class="chips skrow" role="group" aria-label="이 상황들에 쓰는 기술 — 골라서 그 기술로 연습"><span class="tiny muted">쓰는 기술</span>${SK.slice(0, 10).map(skChip).join("")}${sk && !SK.slice(0, 10).some(o => o[0] === sk) ? skChip(SK.find(o => o[0] === sk) || [sk, 0]) : ""}</div>` : "";
  const head = a8 ? `<div class="row"><span class="tiny muted">${cur ? `자료 ${cur}` : "기본 장면"} · 전체 ${A.length}</span></div>
    <p class="sub">상황을 고르면 그 장면에 쓰는 기술 여럿 중 하나를 골라 바로 답해요 — 아래 「쓰는 기술」을 누르면 그 기술이 나오는 상황만 모여요.</p>`
    : `<div class="row"><h2 class="lead">상황별 연습</h2><span class="sp"></span><span class="tiny muted">${cur ? `자료 ${cur}` : "기본 장면"} · 전체 ${A.length}</span></div>
    <p class="sub">상황을 고르면 → 자료 속 기술(원리 · 예문 · 출처) → 연습 방법 → 바로 실습. 기록이 상황마다 쌓여요.</p>`;
  return `${a8 ? `<div class="stack train8">${trainBar("sit")}${trainTools()}` : ""}<div class="stack">${head}
    ${cur ? "" : `<p class="tiny muted">상황별 자료(카톡 앞 대화 · 첫 말 · 예문)는 준비 중이에요 — 지금은 기술마다 있는 기본 장면이에요. 자료가 오면 저절로 바뀌어요.</p>`}
    <div class="libcats big" role="group" aria-label="상황 분류"><a class="lcat${cat ? "" : " on"}" href="#${v}/lib"${cat ? "" : ' aria-current="true"'}><span aria-hidden="true">✦</span><b>전체</b><span class="num tiny">${cnt("cat", () => true)}</span></a>${CATS4.map(([c, ic]) => { const n = cnt("cat", x => x.category === c);
      return `<a class="lcat${cat === c ? " on" : ""}${n ? "" : " off"}" href="#${v}/lib/${encodeURIComponent(c)}"${cat === c ? ' aria-current="true"' : ""}><span aria-hidden="true">${ic}</span><b>${esc(c)}</b><span class="num tiny">${n}</span></a>`; }).join("")}</div>
    <input class="in" type="search" id="v4-q" placeholder="찾기 — 예: 이름 붙이기, 답장, 거절, 콜백, 하랏, 분석좌" value="${esc(F.q)}" aria-label="상황 찾기 — 제목 · 상황 · 앞 대화 · 기술 · 출처">
    ${skRow}${vids.length ? `<div class="chips srcrow" role="group" aria-label="영상 자료로 고르기"><span class="tiny muted">영상 자료</span>${vids.map(n => chip("src", n, n, cnt("src", x => sitSrcs(x).includes(n)))).join("")}${F.src && !vids.includes(F.src) ? chip("src", F.src, F.src, cnt("src", x => sitSrcs(x).includes(F.src))) : ""}</div>` : ""}
    <details class="more"${F.area || F.lv || (F.src && !vids.includes(F.src)) ? " open" : ""}><summary>거르기 — 영역 · 난도 · 자료 전체 ${srcs.length}곳${F.area || F.lv || F.src ? " (켜짐)" : ""}</summary><div class="stack tight">
      <div class="chips" role="group" aria-label="영역">${chip("area", "", "모든 영역", cnt("area", () => true))}${areas().map(a => chip("area", a.id, a.name, cnt("area", x => sitAreas(x).includes(a.id)))).join("")}</div>
      <div class="chips" role="group" aria-label="난도">${chip("lv", "", "모든 난도", cnt("lv", () => true))}${[1, 2, 3].map(n => chip("lv", String(n), "●".repeat(n) + "○".repeat(3 - n), cnt("lv", x => x.level === n))).join("")}</div>
      ${srcs.length ? `<div class="chips srcall" role="group" aria-label="자료 — 출처 ${srcs.length}곳">${chip("src", "", "모든 자료", cnt("src", () => true))}${srcs.map(n => chip("src", n, n, cnt("src", x => sitSrcs(x).includes(n)))).join("")}</div>` : ""}</div></details>
    ${F.area ? `<p class="tiny muted">영역은 상황에 붙은 기술 모두로 걸러요 — 여러 영역을 섞은 상황은 각 영역에 한 번씩 보여요.</p>` : ""}<p class="tiny muted">${L.length}개${sk ? ` · 「${esc(wikiOf(sk).name.split(" — ")[0])}」 기술로 연습해요` : ""}${!L.length ? ` — ${q ? "찾는 말을 바꾸거나 " : ""}${F.area || F.lv || F.src || sk ? "거르기를 풀거나 " : ""}「전체」로 봐요 <button type="button" class="btn sm" data-v4reset>거르기 풀기</button>` : ""}</p>
    ${W.length && !cat && !q ? `<section class="card stack tight"><h3 class="sec-t">↺ 틀리거나 약한 것 복습 <span class="tiny muted">힌트 없이 다시</span></h3>${W.map(o => `<button type="button" class="pickcard" data-v4go="${esc(o.x.id)}" data-v4mode="write" data-v4review><span class="n" aria-hidden="true">${catIcon(o.x.category)}</span><span class="tx"><b>${esc(o.x.title)}</b><span>${esc(o.why)}</span></span><span class="go" aria-hidden="true">▶</span></button>`).join("")}</section>` : ""}
    <div class="sitlist">${L.slice(0, 80).map(x => sitCard(v, x, sk)).join("")}</div>${L.length > 80 ? `<p class="tiny muted">80개까지 보여요 — 찾기로 좁혀요</p>` : ""}</div>${a8 ? "</div>" : ""}`;
}
function sitCard(v, x, wid){
  const s = sitStats(x.id), w = wikiOf(wid && x.skills.includes(wid) ? wid : x.skills[0]);
  return `<a class="sitc ${tone(sitArea(x))}" href="#${v}/sit/${encodeURIComponent(x.id)}${wid && x.skills.includes(wid) ? "/" + encodeURIComponent(wid) : ""}"><span class="sic" aria-hidden="true">${catIcon(x.category)}</span><span class="tx"><b>${esc(x.title)}</b>
    <span class="small">${esc(sitGoal(x, wid && x.skills.includes(wid) ? wid : "") || x.context)}</span><span class="tiny muted">${esc(x.category)} · ${dots(x.level)} · ${esc(w ? w.name : "")}${v === "a" && (x.skills || []).filter(wikiOf).length > 1 ? ` · 기술 ${x.skills.filter(wikiOf).length}개 중 골라` : ""}${x.der ? " · 기본 장면" : ""}${sitSrcs(x).length ? " · " + esc(sitSrcs(x).slice(0, 2).join(" · ")) : ""}</span>
    <span class="tiny ${s.n ? "" : "muted"}">${x.stage ? `<span class="pill dash">${STAGE5[x.stage]}</span> ` : ""}${x.legacy ? `<span class="pill dash">${esc(x.legacy)}</span> ` : ""}${s.live ? "하는 중 · " : ""}${s.n ? `기록 ${s.n}번${s.solo != null ? ` · 혼자 ${s.solo}%` : ""}${s.aid != null ? ` · 도움 ${s.aid}%` : ""}` : "처음"}</span></span><span class="go" aria-hidden="true">›</span></a>`;
}
const STAGE5 = { learn: "배우기", check: "새 문제", play: "상황극" };
function sitCtx(x, goal){   /* 상황 맥락 칸 — 무슨 일 · 앞 대화 · 지금 상대 말. 상황 화면과 기술 화면 「지금 연습」(dirPractice)이 같이 쓴다 · goal: 목표 줄을 칸 안에 같이 보일 때 */
  const chan = chanOf(x.category);
  const pre = x.before && x.before.length ? `<div class="ctx-r"><span class="ctx-k">앞 대화</span><div class="ctx-log${chan === "chat" ? " kk" : ""}">${x.before.map(b => bub({ who: b.who === "나" ? "나" : "상대", text: b.text }, "상대")).join("")}</div></div>` : "";
  return `<section class="ctx" aria-label="상황 맥락">${goal ? `<div class="ctx-r"><span class="ctx-k">목표</span><p>${esc(goal)}</p></div>` : ""}<div class="ctx-r"><span class="ctx-k">무슨 일</span><p>${esc(x.context)}</p></div>${pre}
      <div class="ctx-r"><span class="ctx-k">${chan === "chat" ? "지금 온 메시지" : "상대가 지금 한 말"}</span>${x.opening ? `<p class="say4">“${esc(x.opening)}”</p>` : `<p class="small muted">코치가 이 상황에 맞는 첫 말을 만들어요</p>`}</div></section>`;
}
function sitView(v, id, swq){
  const x = sitOf(id); if (!x) return `<div class="center card stack tight"><p class="lead">이 상황을 못 찾았어요</p><p class="sub">자료가 바뀌었을 수 있어요.</p><a class="btn" href="#${v}/lib">상황 목록</a></div>`;
  const chan = chanOf(x.category), S = sitStats(x.id), H = playList().filter(p => p.sit === x.id), F0 = x.skills.map(wikiOf).filter(Boolean);
  const sw = sitWid(x, swq), other = !!sw && sw !== (F0[0] || {}).id, F = sw ? [wikiOf(sw)].concat(F0.filter(w => w.id !== sw)) : F0, tw = F[0] || {}, wa = sw ? ` data-v4w="${esc(sw)}"` : "";
  const pickW = F0.length > 1 ? `<div class="chips" role="group" aria-label="이 상황에서 연습할 기술"><span class="tiny muted">연습할 기술</span>${F0.map(w => { const on = (sw || F0[0].id) === w.id, fit = sitFits(x, w.id);
    return `<a class="chip${on ? " on" : ""}" href="#${v}/sit/${encodeURIComponent(x.id)}/${encodeURIComponent(w.id)}"${on ? ' aria-current="true"' : ""}>${esc(w.name.split(" — ")[0])}${fit ? "" : " · 채점 안 됨"}</a>`; }).join("")}</div>` : "";
  const unfit = sw && !sitFits(x, sw) ? `<p class="mark">이 상황(${esc(x.category)})에선 「${esc(tw.name.split(" — ")[0])}」을 채점할 수 없어요. <button type="button" class="btn sm" data-v5t="${esc(sw)}" data-v5m="write">이 기술에 맞는 문제로</button></p>` : "";
  const mode = (k, why) => { const M = MODE4[k], off = !!why;
    return `<button type="button" class="pickcard modec${off ? " off" : ""}" ${off ? `data-v4off="${esc(why)}" aria-disabled="true"` : `data-v4go="${esc(x.id)}" data-v4mode="${k}"${wa}`}><span class="n" aria-hidden="true">${{ judge: "⚖", write: "✎", rep: "↻", play: "▶", learn: "👀", check: "✔", step4: "④" }[k]}</span><span class="tx"><b>${esc(M[0])} <span class="tiny muted">${esc(M[2])}</span></b><span>${esc(off ? why : M[1])}</span></span><span class="go" aria-hidden="true">›</span></button>`; };
  const skills = F.map(w => { const B = bookFor(w.id);
    return `<div class="skill4"><b>${esc(w.name)}</b> <span class="tiny muted">${esc((areaOf(w.area) || {}).name || "")}</span><p class="small">${esc(w.one || "")}</p>${w.principle ? `<details class="more"><summary>원리</summary><p class="small">${esc(w.principle)}</p></details>` : ""}
      <div class="btns"><a class="btn sm" href="#${v}/wiki/${esc(w.id)}">▤ 위키</a>${B.length ? `<a class="btn sm" href="#${v}/book/${esc(B[0].u.id)}/${esc(B[0].c.id)}">📘 교과서 · ${esc(B[0].c.title)}</a>` : ""}<button type="button" class="btn sm" data-v3how="${esc(w.id)}">쓰는 법</button></div></div>`; }).join("");
  const shut = shutOf(x), lockJ = x.stage === "check" && !solved(x.id);   /* 새 문제 자리 — 직접 풀기 전엔 두 답 · 해설 · 예시를 숨긴다(확인 문제는 비교도 잠금) */
  const exm = !shut && !other && x.example && x.example.say ? `<div class="prev"><small>예시 — 같은 방법을 이 장면에 맞게</small>${x.example.situ ? `<span class="tiny muted">${esc(x.example.situ)}</span><br>` : ""}“${esc(x.example.say)}”${x.example.why ? `<br><span class="small">${esc(x.example.why)}</span>` : ""}</div>` : "";
  const ex = shut ? `<p class="tiny muted">${x.stage === "check" ? "새 문제예요" : "아직 안 푼 문제예요"} — 두 답 비교는 직접 풀고 채점받은 뒤에 열려요. 예문은 위 「💡 최적의 답 보기」를 눌러 봐요.</p>` : x.good || x.bad ? `<details class="more"><summary>예문과 해설 — 먼저 직접 해 보고 보면 더 늘어요</summary>${x.good ? `<p class="exg">✓ ${esc(x.good)}</p>` : ""}${x.bad ? `<p class="exb">✕ ${esc(x.bad)}</p>` : ""}${x.why ? `<p class="small">${esc(x.why)}</p>` : ""}${x.next ? `<p class="small"><b>상대 반응에 따라</b> · ${esc(x.next)}</p>` : ""}</details>` : "";
  return `<div class="two"><div class="stack">${d10Strip(v, x.id, sw)}
    <section class="card stack tight"><div class="row"><span class="pill">${catIcon(x.category)} ${esc(x.category)}</span>${dots(x.level)}${x.der ? ` <span class="pill dash">기본 장면</span>` : ""}${x.stage ? ` <span class="pill dash">${STAGE5[x.stage]}</span>` : ""}${x.legacy ? ` <span class="pill dash">${esc(x.legacy)}</span>` : ""}</div><h2 class="lead">${esc(x.title)}</h2>${sitGoal(x, sw) ? `<p class="ctx-goal"><span class="ctx-k">목표</span>${esc(sitGoal(x, sw))}${other ? ` <span class="tiny muted">· 「${esc(tw.name.split(" — ")[0])}」 기준</span>` : ""}</p>` : ""}<div class="btns">${favStar7("sit:" + x.id + "/" + (sw || (F0[0] || {}).id || ""), x.title)}${realBtn7(x.id, sw || (F0[0] || {}).id || "")}</div></section>
    ${sitCtx(x)}
    ${pickW}${unfit}${sitDirect(v, x, sw)}${sw && !sitFits(x, sw) ? "" : peekRest(v, sitDirect(v, x, sw), { x, wid: sw || (F0[0] || {}).id || "" }) + chatBar(v, x, sw)}
    <details class="more" data-keep="sitm"${keepOpen("sitm", false)}><summary>다른 연습 방법 — 따라 하기 · 비교 · 반복 · 상황극 · 음성</summary><div class="stack tight">${(() => { const canL = !!(!other && x.example && x.example.say) || !!exOf(tw), M = {
        learn: mode("learn", canL && x.opening ? "" : "따라 할 예시나 첫 말이 아직 없어요"), check: mode("check", x.opening ? "" : "첫 말이 정해진 상황에서만 돼요"),
        judge: mode("judge", !(x.good && x.bad) ? "이 상황엔 비교할 두 답이 아직 없어요" : other ? "두 답은 이 상황의 첫 기술 기준이에요 — 이 기술은 직접 써 봐요" : lockJ ? "새 문제는 먼저 직접 풀어 봐요 — 두 답은 확인한 뒤에 열려요" : ""), write: mode("write", ""), rep: mode("rep", ""), play: mode("play", ""), step4: chan === "face" ? mode("step4", x.opening ? "" : "첫 말이 정해진 상황에서만 돼요") : "" };
        const ord = x.stage === "check" ? ["check", "write", "rep", "judge", "play"] : x.stage === "learn" ? ["learn", "judge", "write", "rep", "check", "play"] : x.stage === "play" ? ["play", "write", "judge", "rep"] : shut ? ["write", "judge", "rep", "play", "learn"] : ["judge", "write", "rep", "play", "learn"];
        return ord.concat(["step4"]).map(k => M[k]).join(""); })()}
      <button type="button" class="pickcard modec" data-v3sheet="voice"><span class="n" aria-hidden="true">🎙</span><span class="tx"><b>음성으로 (ChatGPT · Claude)</b><span>이 상황 · 앞 대화 · 첫 말을 넣은 음성 훈련문 — 결산을 가져와 채점</span></span><span class="go" aria-hidden="true">›</span></button></div></details>
    <section class="card stack tight"><h3 class="sec-t">자료 속 기술</h3>${skills}${other ? ((tw.steps || []).length ? `<div class="prev"><small>「${esc(tw.name.split(" — ")[0])}」 쓰는 순서</small>${esc(tw.steps.join(" → "))}</div>` : "") : !shut && x.method ? `<div class="prev"><small>${x.stage === "learn" ? "원리" : "이 상황에서 쓰는 법"}</small>${esc(x.method)}</div>` : ""}${exm}${ex}${x.origin ? `<p class="tiny muted">${esc(x.origin)}</p>` : ""}
      ${(x.sources || []).length ? `<h4 class="sec-t">출처 — 눌러서 그 대목 (영상은 그 시점부터)</h4>${srcV3(sitLinks(x))}<p class="tiny muted">자료 대목을 본 뒤 위 방법으로 바로 해 봐요 — 해설에서도 같은 링크가 열려요.</p>` : ""}</section>
    <section class="card stack tight"><h3 class="sec-t">내 기록 ${H.length}</h3>${H.length ? `<div class="list">${H.slice(0, 12).map(p => { const s = playScore(p);
      return `<a class="li" href="#${v}/p/${esc(p.id)}"><div class="tx"><b>${esc((MODE4[p.mode] || ["상황극"])[0])}${p.mode === "rep" ? " " + (p.rep || 1) + "/3" : ""}${p.review ? " · 복습" : ""}${F0.length > 1 && wikiOf((p.focus || [])[0]) ? " · " + esc(wikiOf(p.focus[0]).name.split(" — ")[0]) : ""}</b><span>${esc(md(p.startedAt))} · ${p.state === "done" ? "끝" : "하는 중"} ${helpTag(p)}</span></div><span class="mini num">${s.max ? s.total + "/" + s.max : "—"}</span></a>`; }).join("")}</div>${S.solo != null || S.aid != null ? `<p class="tiny muted">혼자 한 것과 예시 · 힌트를 본 것은 따로 봐요 — 혼자 최근 ${S.solo != null ? S.solo + "%" : "—"} · 도움 최근 ${S.aid != null ? S.aid + "%" : "—"}</p>` : ""}` : `<p class="sub">위에서 방법을 골라 시작해요.</p>`}</section>
    </div><aside class="side stack">${(() => { const RB = sitRubric(x, chan, sw); return RB.length; })() ? `<section class="card stack tight"><h3 class="sec-t">채점하는 행동${sw ? ` <span class="tiny muted">「${esc(tw.name.split(" — ")[0])}」 기준</span>` : ""}</h3><ul class="small">${sitRubric(x, chan, sw).map(r => `<li>${esc(r.label)}${F0.length > 1 ? ` <span class="tiny muted">· ${esc(((wikiOf(r.wid) || {}).name || "").split(" — ")[0])}</span>` : ""}</li>`).join("")}</ul><p class="tiny muted">내가 한 말만 봐요${chan === "chat" ? " — 카톡은 표정 · 몸짓을 보지 않아요" : chan === "phone" ? " — 전화는 보이는 단서가 없어요" : ""}.</p></section>` : ""}${S.n ? `<p class="tiny muted">최근 ${S.pct != null ? S.pct + "%" : "—"} · ${S.n}번</p>` : ""}</aside></div>`;
}
/* 판단 — 두 답 고르기 → 해설(맥 안 부름) */
function judgeView(v, p){
  const tu = p.turns[0] || {}, done = p.state === "done", tr = pickTry(tu), R = p.ref || {}, pick = lsGet("br.v4pick." + p.id, "");
  const opts = (tu.options || []).map((o, i) => { const g = o === R.good, me = done ? tr && tr.say === o : pick === o;
    return done ? `<div class="opt4 ${g ? "good" : "bad"}${me ? " me" : ""}"><span class="ol">${g ? "✓" : "✕"}</span><span>“${esc(o)}”${me ? ` <span class="pill">내가 고름</span>` : ""}</span></div>`
      : `<button type="button" class="opt" role="radio" aria-checked="${me}" data-v4pick="${esc(o)}"><span class="ol">${"AB"[i]}</span><span>“${esc(o)}”</span></button>`; }).join("");
  const top = (p.chan === "chat" ? ctxTop(p, 0, true) + chatThread(p, 0) : ctxTop(p, 0) + `<section class="scene"><p class="say">“${esc((tu.them || {}).say || "")}”</p></section>`) + ctxGoal(p);
  if (!done) return top + peekBox(v, { p, wid: techOf(p).id }) + `<section class="stack tight"><h2 class="sec-t" id="v4-jq">어느 쪽이 더 맞을까요?</h2><div class="opts" role="radiogroup" aria-labelledby="v4-jq">${opts}</div>
    <label class="lb" for="v4-why">왜 그렇게 생각해요? <span class="tiny muted">· 한 줄이면 돼요(선택)</span></label><input class="in" id="v4-why" data-draft="br.v4why.${esc(p.id)}" placeholder="예: 상대 고민을 먼저 받아서">${foot(`<button type="button" class="btn pri big" data-v4judge>판단하기 · 해설 보기</button>`)}</section>${sitOf(p.sit) ? chatBar(v, sitOf(p.sit), p.wsel || "") : ""}`;
  return top + `<section class="card stack tight"><span class="pill ${tr && tr.say === R.good ? "ok" : "dash"}">${tr && tr.say === R.good ? "맞게 골랐어요" : "다른 쪽이 더 맞아요"}</span><div class="opts">${opts}</div>${tr && tr.why ? `<p class="small">내 이유 · ${esc(tr.why)}</p>` : ""}
    ${R.why ? `<div class="prev"><small>해설 — 차이와 이유</small>${esc(R.why)}</div>` : ""}${R.method ? `<p class="small"><b>쓰는 법</b> · ${esc(R.method)}</p>` : ""}${R.next ? `<p class="small"><b>상대 반응에 따라</b> · ${esc(R.next)}</p>` : ""}${refLinks(p).length ? `<p class="tiny muted">근거 — 그 대목</p>${srcV3(refLinks(p))}` : ""}</section>
    <div class="btns"><button type="button" class="btn pri big" data-v4go="${esc(p.sit)}" data-v4mode="write"${p.wsel ? ` data-v4w="${esc(p.wsel)}"` : ""}>이제 힌트 없이 직접 써 보기</button><button type="button" class="btn" data-v4go="${esc(p.sit)}" data-v4mode="rep"${p.wsel ? ` data-v4w="${esc(p.wsel)}"` : ""}>반복 세트</button><a class="btn" href="#${v}/sit/${encodeURIComponent(p.sit)}">상황으로</a></div>`;
}
/* 직접 · 반복 — 채점 뒤 해설(자료의 예문 · 이유)과 다음 반복 */
function refBox(p){
  const R = p.ref || {}, L = refLinks(p); if (!(R.good || R.why || R.next || L.length)) return "";
  /* 좋은 답 ☆ — 문제 화면 「최적의 답」과 같은 항목(그 장면 첫 턴 · 고른 기술 · 같은 글). 종합시험 잠금이면 별 없음 (br-v7 좋은 답 ★) */
  const st = R.good && !examLock(p) ? goodStar7(goodCtx(sitOf(p.sit), p, techOf(p).id, 1), R.good, "r:" + p.id) : "";
  return `<details class="more refbox" data-keep="ref:${esc(p.id || "")}"><summary>해설 — 이렇게도 말해요${L.length ? " · 자료 대목" : ""}</summary>${R.of && (R.good || R.why) ? `<p class="tiny muted">아래 두 답은 이 상황의 「${esc(R.of)}」 기준 예문이에요 — 이번 채점은 고른 기술 기준.</p>` : ""}${R.good ? st ? `<div class="good7row"><p class="exg">✓ ${esc(R.good)}</p>${st}</div>` : `<p class="exg">✓ ${esc(R.good)}</p>` : ""}${R.bad ? `<p class="exb">✕ ${esc(R.bad)}</p>` : ""}${R.why ? `<p class="small">${esc(R.why)}</p>` : ""}${R.next ? `<p class="small"><b>상대 반응에 따라</b> · ${esc(R.next)}</p>` : ""}
    ${L.length ? `<p class="tiny muted">이 상황의 근거 — 눌러서 그 대목(영상은 그 시점)</p>${srcV3(L)}` : ""}</details>`;
}
function loneFoot(p){
  const r = p.rep || 1, nx = p.mode === "rep" && r < 3, tw = techOf(p);
  const fr = tw.id ? techPool(tw.id).filter(x => x.id !== p.sit && POOL5.check(x, tw) && !seenAns(x.id) && !solved(x.id)).length : 0;
  const after = (p.mode === "learn" || p.mode === "check") && tw.id ? `<button type="button" class="btn big" data-v4fin="check">${fr ? (p.mode === "learn" ? "끝내고 새 문제로 확인 →" : "끝내고 다른 새 문제 →") : "끝내고 다시 풀기 → (새 문제 다 풀었어요)"}</button>` : "";
  return foot(`<div class="btns"><button type="button" class="btn big" data-v3retry>↺ 다시 써 보기</button>${after}<button type="button" class="btn pri big" data-v4fin="${nx ? "next" : "end"}">${nx ? (p.quick ? `다음 새 문제 ${r + 1}/3 →` : `다음 반복 ${r + 1}/3 →`) : p.mode === "rep" ? "세트 끝" : "끝내기"}</button></div>`);
}
function setSummary(p){
  if (p.mode !== "rep" || !p.setId) return "";
  const L = playList().filter(q => q.setId === p.setId).sort((a, b) => (a.rep || 0) - (b.rep || 0));
  return `<div class="prev"><small>반복 세트 ${L.filter(q => q.state === "done").length}/3</small>${L.map(q => { const s = playScore(q); return `${q.rep || 1}회 ${s.max ? s.total + "/" + s.max : "—"}`; }).join(" → ")}</div>`;
}

/* ── 5판 기술마다 연습 (#<v>/dir/<기술>) — 배우기 카드 · 방법마다 다른 반복 · 이 기술 상황 목록 ──
   방법별로 고르는 상황이 다르다: 따라 하기 = 예시 있는 배우기 상황 · 직접 = 지난번과 다른 분류(맥락 바꾸기) · 새 문제 = 안 푼 확인 문제부터 ·
   즉흥 = 반복마다 새 문제 · 변형 = 반복마다 기법이 정해진 상황. 기록은 상황 id 로 쌓여 2판 · 4판 기록과 같은 자리에 보인다. */
function techPool(wid){   /* 6판 — 이 기술이 붙었고 이 채널에서 그 기술 항목이 채점되는 상황만(첫 기술 상황 먼저) */
  return sitAll().filter(x => !x.der && x.opening && (x.skills || []).includes(wid) && sitFits(x, wid)).sort((a, b) => (a.skills[0] === wid ? 0 : 1) - (b.skills[0] === wid ? 0 : 1));
}
/* 답을 본 상황 — 따라 하기(예시) · 두 답 비교(해설)를 한 상황은 「새 문제」가 아니다 */
const seenAns = id => playList().some(p => p.sit === id && (p.mode === "learn" || p.mode === "judge" || (p.help || []).includes(PEEK)));   /* 「최적의 답」을 펼쳐 보고 푼 상황도 */
const solved = id => playList().some(p => p.sit === id && p.state === "done" && p.mode !== "judge");
/* 새 문제 자리(확인 · 자료에 단계 없는 상황) — 직접 풀기 전엔 두 답 · 해설 · 예시를 숨긴다 */
const shutOf = x => !!x && !x.der && (x.stage === "check" || !x.stage) && !solved(x.id);
const POOL5 = {
  learn: (x, w) => x.stage !== "check" && x.stage !== "play" && !!((x.skills[0] === w.id && x.example && x.example.say) || exOf(w)),   /* 상황 예시가 없으면 기술의 첫 예시를 보고 따라 한다 */
  judge: (x, w) => !!(x.good && x.bad) && x.skills[0] === w.id && (x.stage !== "check" || solved(x.id)),   /* 두 답은 상황 첫 기술 기준 · 새 문제는 푼 뒤에(비교한 상황은 새 문제에서 빠짐) */
  write: x => x.stage !== "check" && x.stage !== "play",
  rep: (x, w) => w.fmt === "variants" ? (x.variants || []).length > 0 : x.stage !== "play",
  check: x => x.stage === "check" || !x.stage,
  quick: x => x.stage === "check" || !x.stage,
  play: () => true };
function techPick(wid, m, skip){
  const w = wikiOf(wid) || {}, f = POOL5[m] || POOL5.write, L = techPool(wid).filter(x => f(x, w) && !(skip || []).includes(x.id)); if (!L.length) return null;
  if (m === "learn" && L.some(x => x.stage === "learn")) return least(L.filter(x => x.stage === "learn"));
  if (m === "write") { const last = playList().find(p => p.sit && (p.focus || [])[0] === wid), lc = last && (sitOf(last.sit) || {}).category, O = L.filter(x => x.category !== lc); return least(O.length ? O : L); }
  if (m === "check" || m === "quick") { const N = L.filter(x => !seenAns(x.id)), F = N.filter(x => !solved(x.id)); return least(F.length ? F : N.length ? N : L); }   /* 안 푼 새 문제 → 다 풀었으면 다시 풀기(답 본 상황은 맨 뒤) */
  return least(L);
}
const freshN = w => techPool(w.id).filter(x => POOL5.check(x, w) && !seenAns(x.id) && !solved(x.id)).length;
function least(L){ const n = L.map(x => sitStats(x.id).n), m = Math.min(...n), C = L.filter((x, i) => n[i] === m); return C[Math.floor(Math.random() * C.length)]; }
const TM5 = { learn: ["👀", "예시 보고 따라 하기"], judge: ["⚖", "두 답 비교"], write: ["✎", "직접 쓰기 · 다른 맥락"], rep: ["↻", "반복 세트"], quick: ["⚡", "즉흥 연속 3문제"], check: ["✔", "새 문제로 확인"], play: ["▶", "상황극 3턴"] };
function techModes(v, w){
  const L = techPool(w.id), n = m => L.filter(x => (POOL5[m] || POOL5.write)(x, w)).length, fresh = freshN(w);
  const sub = { learn: "원리 · 예시를 보고 같은 방법으로 — 힌트는 필요할 때만(도움 받은 답으로 따로 셈)", judge: "더 맞는 말을 고르고 이유 → 해설", write: "힌트 없이 내 말로 — 지난번과 다른 분류의 상황",
    rep: w.fmt === "variants" ? "같은 사실을 반복마다 정해진 기법으로 — 세 갈래" : "같은 첫 말에 3번 — " + (w.repeat || "매번 바꿀 한 가지를 받아 다시"), quick: "반복마다 처음 보는 말 — 시간은 재도 채점 안 해요",
    check: fresh ? `힌트 · 예시 없이 처음 보는 문제 · 안 푼 것 ${fresh}개` : "새 문제를 다 풀었어요 — 다시 풀기(전에 푼 문제를 힌트 없이 한 번 더)", play: "고를 말과 함께 3턴 이어 가기" };
  const ms = ["learn", "write", "rep"].concat(w.fmt === "quick" ? ["quick"] : [], ["check", "judge", "play"]);
  return `<section class="stack tight" aria-label="연습 방법"><h3 class="sec-t">연습 방법 고르기 <span class="tiny muted">방법마다 고르는 문제와 반복이 달라요</span></h3>${ms.map(m => { const c = n(m);
    return `<button type="button" class="pickcard modec${c ? "" : " off"}" ${c ? `data-v5t="${esc(w.id)}" data-v5m="${m}"` : `data-v4off="이 기술엔 이 방법에 맞는 상황이 아직 없어요 — 아래 「코치가 새 장면」으로 해 봐요" aria-disabled="true"`}><span class="n" aria-hidden="true">${TM5[m][0]}</span><span class="tx"><b>${esc(m === "check" && !fresh && c ? "새 문제 다시 풀기" : TM5[m][1])} <span class="tiny muted">${c}개</span></b><span>${esc(sub[m])}</span></span><span class="go" aria-hidden="true">›</span></button>`; }).join("")}
    <button type="button" class="pickcard modec" data-v3sheet="voice"><span class="n" aria-hidden="true">🎙</span><span class="tx"><b>음성으로 (ChatGPT · Claude)</b><span>이 기술 음성 훈련문 — 결산을 가져와 채점</span></span><span class="go" aria-hidden="true">›</span></button></section>`;
}
function techStart(v, wid, m){   /* 6판 — 고른 기술(wid)을 상황 · 채점표 · 반복 · 새 문제 내내 넘긴다 */
  if (m === "quick") { const x = techPick(wid, "quick"); if (!x) { toast("즉흥 문제가 아직 없어요"); return; } startSit(v, x.id, "rep", { quick: true, rep: 1, wid }); return; }
  const x = techPick(wid, m); if (!x) { toast("이 방법에 맞는 상황이 아직 없어요"); return; }
  startSit(v, x.id, m === "rep" ? "rep" : m, { wid });
}
const srcTag = s => /기획|위키|논문|연구|영상|웹/.test(s.kind || "") || s.url || s.path ? "원자료" : "";
function techCard(v, w, open, keep){   /* 7판 — 방향 화면 「핵심 정보」 · keep: 접기 상태 기억 칸 */
  const B = w.badEx || [], G = (w.good || []).map((g, i) => { const k = g.indexOf(" — "); return { situ: (w.exSitu || [])[i] || "", say: k > 0 ? g.slice(0, k) : g, why: k > 0 ? g.slice(k + 3) : "" }; });
  const ex = (e, ok) => `<div class="${ok ? "exg" : "exb"}">${ok ? "✓" : "✕"} ${e.situ ? `<span class="tiny muted">${esc(e.situ)}</span><br>` : ""}“${esc(e.say)}”${e.why ? `<br><span class="small">${ok ? "왜 좋은가" : "왜 약한가"} · ${esc(e.why)}</span>` : ""}</div>`;
  const li = (t, L) => L && L.length ? `<div><b class="small">${t}</b><ul class="small">${L.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
  return `<details class="card stack tight techc"${keep ? ` data-keep="${esc(keep)}"` : ""}${open ? " open" : ""}><summary><b>핵심 정보 — 원리 · 쓸 때와 멈출 때 · 좋은 예와 약한 예</b></summary>
    ${w.principle ? `<p class="small">${esc(w.principle)}</p>` : ""}<div class="two-col">${li("쓸 때", w.use)}${li("멈출 때 · 안 쓰는 게 맞을 때", w.stop)}</div>
    ${G.map(e => ex(e, true)).join("")}${B.map(e => ex(e, false)).join("")}${w.caution && !(w.stop || []).length ? `<p class="small">주의 · ${esc(w.caution)}</p>` : ""}
    ${w.goal ? `<p class="ctx-goal"><span class="ctx-k">연습 목표</span>${esc(w.goal)}</p>` : ""}
    ${(w.src || []).length ? `<p class="tiny muted">출처 — ${(w.src || []).map(s => `${srcTag(s) ? "[원자료] " : ""}${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.t)}</a>` : esc(s.t)}`).join(" · ")}</p>` : ""}
    ${w.origin ? `<p class="tiny muted">${esc(w.origin)}</p>` : ""}<div class="btns"><a class="btn sm" href="#${v}/wiki/${esc(w.id)}">▤ 위키</a><button type="button" class="btn sm star" data-v3fav="${esc(w.id)}" aria-pressed="${isFav(w.id)}">${isFav(w.id) ? "★ 내 것" : "☆ 내 것"}</button><button type="button" class="btn sm" data-v3how="${esc(w.id)}">📘 쓰는 법</button></div></details>`;
}
function techStats(w){
  const P = playList().filter(p => p.state === "done" && p.mode !== "judge" && (p.focus || [])[0] === w.id);   /* 6판 — 연습한 기술(focus 첫째) 기준 · 예전 상황 연습도 focus 첫째가 상황 첫 기술 */
  const pc = L => { let t = 0, m = 0; L.forEach(p => { const s = playScore(p); t += s.total; m += s.max; }); return m ? Math.round(t / m * 100) : null; }, S = P.filter(p => !helped(p)), H = P.filter(helped);
  return P.length ? `<p class="tiny muted">이 기술 연습 ${P.length}번 · 혼자 ${S.length}번${pc(S) != null ? ` 평균 ${pc(S)}%` : ""} · 예시 · 힌트 본 것 ${H.length}번${pc(H) != null ? ` 평균 ${pc(H)}%` : ""} <span class="tiny">(따로 셈)</span></p>` : `<p class="tiny muted">아직 기록이 없어요 — 아래 「지금 연습」부터 해 봐요.</p>`;
}
function techSits(v, w){
  const L = techPool(w.id); if (!L.length) return "";
  return `<details class="more"><summary>이 기술 연습 상황 ${L.length}개 — 골라서 바로</summary><div class="sitlist">${L.slice(0, 40).map(x => sitCard(v, x, w.id)).join("")}</div>${L.length > 40 ? `<a class="small" href="#${v}/lib">상황 목록에서 더 보기</a>` : ""}</details>`;
}
/* 2판 기술 화면 → 새 화면 (2판 연습 id 를 이어받은 기술) */
function oldLink(k){
  const ids = [].concat((k && k.learn) || [], (k && k.check) || []).map(x => x.id), W = wikis().filter(w => (w.legacy || []).some(i => ids.includes(i)));
  return W.length ? `<div class="prev"><small>새 화면에서 이어 하기 — 이 기술의 연습 ${ids.length}개가 같은 id 로 옮겨졌어요</small>${W.map(w => `<a class="btn sm" href="#a/dir/${esc(w.id)}">${esc(w.name.split(" — ")[0])}</a>`).join(" ")}</div>` : "";
}
/* 답 칸 위 — 따라 하기(원리 · 예시 · 힌트) · 새 문제 · 이번 기법 · 반복 규칙 · 언제(타이밍) · 시간(즉흥) */
function v5Box(p){
  const tw = techOf(p), L = [];
  if (p.mode === "learn") { const e = p.ex || {}, R = p.ref || {};
    L.push(`<section class="card stack tight learnbox"><span class="pill dash">따라 하기 · 도움 받은 답으로 따로 셈</span>${R.method || tw.principle ? `<p class="small"><b>원리</b> · ${esc(R.method || tw.principle)}</p>` : ""}
      ${e.say ? `<div class="prev"><small>예시${e.situ ? " — " + esc(e.situ) : ""}</small>“${esc(e.say)}”${e.why ? `<br><span class="small">${esc(e.why)}</span>` : ""}</div>` : ""}
      ${p.hint ? ((p.help || []).includes("힌트") ? `<p class="mark">힌트 — ${esc(p.hint)}</p>` : `<button type="button" class="btn sm" data-v5hint>💡 힌트 보기 (기록에 남아요)</button>`) : ""}
      <p class="tiny muted">예시 문장을 그대로 옮기지 말고, 같은 방법을 이 장면에 맞게 새로 써요.</p></section>`); }
  else if (p.mode === "check") L.push(`<p class="tiny muted">새 문제 — 힌트 · 예시 없이 혼자 풀어요. 답과 교과서는 아래에서 바로 볼 수 있어요.</p>`);
  else L.push(`<p class="tiny muted">힌트 없이 — 답과 교과서는 아래에서 바로 볼 수 있어요.</p>`);
  if (p.mode === "rep" && !p.variant && tw.repeat && !p.quick) L.push(`<p class="mark">이번 반복 ${p.rep || 1}/3 — ${esc(tw.repeat)}</p>`);
  if (p.variant) L.push(`<p class="mark">이번 반복 ${p.rep || 1}/3 — 「${esc(p.variant)}」로만 바꿔 써요. 원래 사실은 그대로.</p>`);
  if (tw.fmt === "timing") L.push(`<div class="chips" role="group" aria-label="언제 할까요 — 고르면 답 앞에 붙어요"><span class="tiny muted">언제?</span>${WHEN5.map(t => `<button type="button" class="chip sm" data-v5when="${t}">${t}</button>`).join("")}</div>`);
  if (tw.fmt === "quick" || p.quick) L.push(p.t0 ? `<p class="tiny muted">⏱ <span class="num" data-elapsed="${p.t0}">0초째</span> — 내가 보려고만 재요(채점 안 함)</p>` : `<button type="button" class="btn sm ghost" data-v5timer>⏱ 시간 재기 (선택 · 채점 안 함)</button>`);
  return L.join("");
}

/* ── 누르기 · 입력 ── */
window.BR_V4_CLICK = function (e, t, r){
  const q = s => t.closest(s); let b;
  if ((b = q("[data-v4f]"))) { const F = lf(); F[b.dataset.v4f] = F[b.dataset.v4f] === b.dataset.v4val ? "" : b.dataset.v4val; lsPut("br.v4lib", F); render(); return true; }
  if (q("[data-v4reset]")) { lsPut("br.v4lib", {}); location.hash = "#" + r.v + "/lib"; render(); return true; }
  if ((b = q("[data-v4off]"))) { toast(b.dataset.v4off); return true; }
  if ((b = q("[data-v4srcgo]"))) { lsPut("br.v4lib", Object.assign({}, lf(), { src: b.dataset.v4srcgo, q: "" })); location.hash = "#" + r.v + "/lib"; render(); return true; }
  if ((b = q("[data-v5t]"))) { techStart(r.v, b.dataset.v5t, b.dataset.v5m); return true; }
  if ((b = q("[data-v4go]"))) { startSit(r.v, b.dataset.v4go, b.dataset.v4mode || "write", { review: b.hasAttribute("data-v4review"), wid: b.dataset.v4w || "" }); return true; }
  if (q("[data-v4rev]")) { const W = weakSits()[0]; if (W) startSit(r.v, W.x.id, "write", { review: true }); else toast("복습할 게 아직 없어요 — 상황을 몇 번 하면 생겨요"); return true; }
  if (q(".lcat.off")) { e.preventDefault(); toast("이 분류엔 아직 상황이 없어요 — 자료가 오면 생겨요"); return true; }
  const p = r.pid && PLAYS[r.pid]; if (!p) return false;
  if ((b = q("[data-v4pick]"))) { lsPut("br.v4pick." + p.id, b.dataset.v4pick); document.querySelectorAll("[data-v4pick]").forEach(x => x.setAttribute("aria-checked", x === b)); return true; }
  if (q("[data-v4judge]")) { judgeSubmit(p); return true; }
  if ((b = q("[data-v4fin]"))) { if (p.state !== "scored") return true; const k = b.dataset.v4fin; finishLocal(p);
    const tid = techOf(p).id;   /* 6판 — 다음 반복 · 새 문제도 이 장면에서 연습한 기술 그대로 */
    if (k === "next" && p.quick) { const n = techPick(tid, "quick", playList().filter(q => q.setId === p.setId).map(q => q.sit)); if (n) startSit(r.v, n.id, "rep", { setId: p.setId, rep: (p.rep || 1) + 1, quick: true, wid: tid }); else { toast("새 문제를 다 풀었어요 — 세트를 여기서 끝내요"); render(); } }
    else if (k === "next") startSit(r.v, p.sit, "rep", { setId: p.setId, rep: (p.rep || 1) + 1, wid: p.wsel || "" });
    else if (k === "check") { const n = techPick(tid, "check", [p.sit]); if (n) startSit(r.v, n.id, "check", { wid: tid }); else { toast("이 기술의 다른 문제가 아직 없어요 — 기술 화면에서 다른 방법으로"); render(); } }
    else render(); return true; }
  if (q("[data-v5hint]")) { p.help = [...new Set((p.help || []).concat("힌트"))]; v3Save("play", p); render(); return true; }
  if ((b = q("[data-v5when]"))) { const ta = document.getElementById("v3-say"); if (ta) { ta.value = "(" + b.dataset.v5when + ") " + ta.value.replace(/^\((지금|말 끝나고|다음에|안 함)\)\s*/, ""); ta.dispatchEvent(new Event("input", { bubbles: true })); ta.focus(); } return true; }
  if (q("[data-v5timer]")) { p.t0 = Date.now(); render(); return true; }
  if ((b = q("[data-v4remake]"))) { newPlay({ v: r.v, area: p.area, focus: p.focus, body: p.body, turnsMax: p.turnsMax, level: p.level, scene: p.scene && p.scene.situation ? { situation: p.scene.situation, fixed: true } : null }); return true; }
  return false;
};
document.addEventListener("input", e => { const t = e.target; if (t.id !== "v4-q") return;
  const F = lf(); F.q = t.value; lsPut("br.v4lib", F); clearTimeout(t._t);
  t._t = setTimeout(() => { const pos = t.selectionStart; render(); const n = document.getElementById("v4-q"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } }, 350); });
