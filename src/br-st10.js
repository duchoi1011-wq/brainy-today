/* 시즌 1 — 낯선 사람 스몰토크 10일: 상황 실습 · 실전 체크 · 상황별 가이드. 교재는 맥에서 br.data/st10으로 올린 자료를 읽는다.
   교재가 안 왔으면(불러오는 중 · 서버에 없음 · 모양 틀림) 안내만 보이고 기록 · 쓰던 체크는 그대로 둔다. 한 번 받은 교재는 이 기기(br.cache.st10)에 두어 다음엔 바로 연다.
   A 아래 탭 「시즌·모의」(#a/mock 그대로) = 시즌별 훈련 카드 + 기존 모의고사. 시즌에 들어오면 맨 위에 앱이 상황 하나를 건네고 바로 답한다.
   주소(A · B 같은 틀, v = a | b):
     #<v>/mock                 시즌·모의 한 화면(시즌별 훈련 · 모의고사) — 모의고사 문제 · 결과(#<v>/mock/<id>)는 그대로
     #<v>/st10                 시즌 1 — 맨 위 「지금 상황」 실습 → 실전 체크 · 10일 · 내 기록
     #<v>/st10/go[/<상황>[/<차례>[/<날>]]]  상황 실습(차례는 1부터 · 날은 그 일차 안에서 「다음 상황」)
     #<v>/st10/day/<n>         그 날을 펼쳐 그 자리로        #<v>/st10/log   기록 자리로
     #<v>/st10/new[/<날>[/<상황>]]  해 본 단계 체크(날 0 = 안 정함)      #<v>/st10/rec/<id>  그 기록 다시 보기 · 고치기
     #<v>/st10/guide[/<상황>]  상황별 대화 가이드(그 상황을 펼쳐 그 자리로)
   실습: 상황마다 교재 practice(scene 상황 · who 상대 · turns 차례 — them 상대 대사 · cue 신호 · ask 할 일 · best/act 최적의 말 · 행동 · why 근거 · also · bad)를 쓴다.
     practice 가 없는 이전판 교재는 open · warm · short · none · close 예문으로 같은 차례를 만든다(13상황 모두 실습).
     차례 = 첫마디 → (잘 받아 주면) 반응 → 내 얘기 → 한 걸음 더 → 마무리 · (짧게 답하면) · (대답이 없으면). 첫마디 뒤엔 상대 반응을 골라 이어 간다.
     「💡 최적의 답 보기」는 답하기 전에도 한 번에 열리고(펼칠 때 그 자리에 채움 — 열기 전엔 화면에 답 글이 없다) 쓰던 답 칸은 그대로다.
     「내 답 비교하기」 = 내 답과 최적의 답 · 이유 · 다른 표현 · 피할 말을 나란히. 다시 써서 또 비교 · 다음 차례 · 다음 상황.
     실습 답은 이 기기(br.st10p)에만 — 점수 · 목표 · 횟수 없음, 일반 직접 훈련 실적(br.d10 · br.play) · 모의고사(br.mock) · 실전 체크(br.st10)에 저절로 넣지 않는다.
   저장: br.st10/<id> = { id, day:"YYYY-MM-DD", n:0~10, sit, place, steps:[단계 키], back, reply, memo, createdAt, updatedAt, ver } — 앱의 put()(기기 줄 → 서버) 그대로.
   지우기(앱 규칙 35): 고치기 칸 「이 기록 지우기」 → 확인 → del()(같은 기기 줄 · 실패하면 남아 다시) — 서버 문서째 지워 메모 · 직접 쓴 상황 글이 남지 않는다. 바로 「되돌리기」(직전 하나 · 같은 id).
   저장은 단계를 하나 이상 체크했을 때만(신호 보고 멈춤도 체크) — 해 본 시도만 남는다.
   점수 · 횟수 · 시간 · 성공 판정 · 하루 목표는 만들지 않는다. 체크 안 한 단계는 「못 한 것」으로 보이지 않게 기록엔 한 것만 적는다.
   쓰던 체크는 이 기기(br.st10d)에 두었다가 저장하면 지운다 — 다시 그려도 · 서버 글이 와도 안 사라지게. */
let ST10 = {}, ST10DS = null, ST10DS_ST = "", ST10_JUMP = "", ST10_UNDO = null;
const ST10_DRAFT = "br.st10d", ST10_CACHE = "br.cache.st10";
const st10Ok = v => !!(v && Array.isArray(v.steps) && v.steps.length && v.back && v.back.k && Array.isArray(v.replies) && Array.isArray(v.days) && v.days.length && Array.isArray(v.sits) && v.sits.length
  && v.sits.every(s => s && s.id && s.title) && v.days.every(d => d && Number.isInteger(d.n) && d.n >= 1 && d.n <= 10));
try { const c = JSON.parse(localStorage.getItem(ST10_CACHE) || "null"); if (st10Ok(c)) ST10DS = c; } catch (e) {}
/* 서버 br.data/st10 이 올 때(bigrock.html init) — 맞는 모양만 받는다. 없거나 틀리면 상태만 적고 이 기기에 있던 교재는 그대로 쓴다 */
function st10Data(v, fromCache){
  if (st10Ok(v)) { ST10DS = v; ST10DS_ST = "ok"; try { localStorage.setItem(ST10_CACHE, JSON.stringify(v)); } catch (e) {} return; }
  if (!v && fromCache) return;   /* 아직 서버 답 전 — 기다림 그대로 */
  ST10DS_ST = v ? "bad" : "none";
}
const st10D = () => ST10DS;
const st10Sit = id => (ST10DS && id && ST10DS.sits.find(s => s.id === id)) || null;
const st10Step = k => !ST10DS ? null : k === "back" ? ST10DS.back : ST10DS.steps.find(s => s.k === k) || null;
/* 교재가 아직 없을 때 — 무엇을 기다리는지 한 줄 · 기록은 그대로라는 말 */
const st10WaitMsg = () => ST10DS_ST === "none" ? "스몰토크 교재가 아직 서버에 없어요 — 맥이 볼트 교재를 올리면 저절로 열려요."
  : ST10DS_ST === "bad" ? "받은 교재 모양이 맞지 않아 열지 않았어요 — 맥에서 교재 파일을 확인해 주세요."
  : "스몰토크 교재를 불러오는 중이에요 — 연결되면 저절로 열려요.";
function st10Wait(){
  return `<section class="card stack tight st10-wait" role="status"><p><b>📘 ${esc(st10WaitMsg())}</b></p><p class="tiny muted">교재를 기다리는 동안에도 기록과 쓰던 체크는 지워지지 않아요.</p></section>`;
}
const st10List = () => Object.values(ST10).filter(x => x && x.id).sort((a, b) => String(b.day || "").localeCompare(String(a.day || "")) || String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
const st10Where = x => { const s = x && st10Sit(x.sit); return s ? s.title : x && x.place ? x.place : x && x.sit ? (ST10DS ? "교재에 없는 상황" : "상황 이름은 교재가 오면 보여요") : "상황 안 적음"; };
const st10Md = d => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || ""); return m ? (+m[2]) + "/" + (+m[3]) : ""; };
/* 오늘의 제안 — 마지막으로 날을 정해 적은 기록의 다음 날(10 다음은 10). 오늘 날짜로 이미 적었으면 그 날 그대로 —
   같은 날 여러 상황을 체크해도 기본 일차가 넘어가지 않게. 제안일 뿐 막지 않는다 */
function st10Next(){
  const L = st10List().filter(x => +x.n >= 1).sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || ""))), last = ST10DS ? ST10DS.days.length : 10;
  if (!L.length) return 1;
  const t = L.find(x => x.day === dayKey());
  return Math.min(last, t ? +t.n : +L[0].n + 1);
}

/* 머리말 「← 」(br-v3-view.js v3Head) — 들어온 화면이 체크 칸(new · rec)이면 저장 · 취소로 이미 떠난 곳이라 쓰지 않고, 스몰토크 화면이면 이름을 붙인다.
   실습 차례끼리 오갔으면(다음 차례 → 다음 차례) 뒤로가 차례를 하나씩 되짚지 않게 쓰지 않는다 — 「← 스몰토크」 시즌 화면으로 */
function st10Nav(nb, r){
  if (!nb) return null;
  if (/^#[ab]\/mock\/?$/.test(nb[0])) return [nb[0], "시즌·모의"];
  const m = /^#[ab]\/st10(?:\/([^/]*))?/.exec(nb[0]); if (!m) return nb;
  if (m[1] === "new" || m[1] === "rec" || (m[1] === "go" && r && r.st === "go")) return null;
  return [nb[0], m[1] === "guide" ? "가이드" : m[1] === "go" ? "실습" : "스몰토크"];
}
const ST10_SEASON = "낯선 사람과 스몰토크 10일", ST10_ONE = "상황을 하나씩 읽고 연습해요. 먼저 내 말로 답하고, 최적의 답과 이유를 비교해요.";
const st10Ic = () => typeof vaSvg === "function" ? vaSvg("stranger") : "🧭";
/* ── B 첫 화면 바로가기 칸 — 시즌·모의 한 화면으로(A 는 아래 탭 「시즌·모의」가 그 자리) ── */
function st10Entry(v){
  return `<section class="card st10-entry" aria-labelledby="st10-e-${v}"><div class="st10-erow"><span class="st10-ic" aria-hidden="true">${st10Ic()}</span><div class="st10-etx"><b id="st10-e-${v}">시즌별 훈련 · 모의고사</b><span>시즌 1 낯선 사람 스몰토크 — 앱이 건네는 상황에 내 말로 답해요.</span></div></div>
    <div class="btns"><a class="btn pri" href="#${v}/st10">▶ 시즌 1 상황 받기</a><a class="btn" href="#${v}/mock">시즌별 훈련과 모의고사</a></div></section>`;
}
/* ── 시즌·모의 한 화면(#<v>/mock) — 위 시즌별 훈련 카드 · 아래 기존 모의고사(mockHome 그대로: 시작 · 이어서 · 지난 결과).
   3판 자료(V3D)가 아직 없어도 시즌 칸은 열린다. 교재가 없으면 시즌 칸에 기다림 한 줄 */
function st10MockPage(v){
  const G = st10D(), pk = G ? s10Pick() : null, s = pk && st10Sit(pk.sid), nx = G ? st10Next() : 0, se = (G && G.season) || {};
  const sea = `<section class="stack tight s10-sea" aria-labelledby="s10-sea-t"><h2 class="sec-t" id="s10-sea-t">🧭 시즌별 훈련 <span class="tiny muted">상황을 받고 내 말로 답해요</span></h2>
    <article class="card stack tight st10-entry st10-season"><div class="st10-erow"><span class="st10-ic" aria-hidden="true">${st10Ic()}</span><div class="st10-etx"><span class="s10-sn">시즌 1</span><b>${esc(s10Str(se.title) || ST10_SEASON)}</b><span>${esc(s10Str(se.one) || ST10_ONE)}</span></div></div>
      ${s ? `<p class="s10-next"><span class="tiny muted">다음 상황</span> <b>${esc(s.title)}</b>${pk.day ? `<span class="tiny muted"> · ${pk.day}일차</span>` : ""}</p>` : !G ? `<p class="tiny muted" role="status">${esc(st10WaitMsg())}</p>` : ""}
      <div class="btns"><a class="btn pri" href="#${v}/st10">▶ 상황 받고 답하기</a><a class="btn" href="#${v}/st10/guide">📖 상황별 가이드</a><a class="btn" href="#${v}/st10/new${nx ? "/" + nx : ""}">✓ 실전 체크</a></div></article></section>`;
  const mk = `<section class="stack tight s10-mk" aria-labelledby="s10-mk-t"><h2 class="sec-t" id="s10-mk-t">📝 모의고사 <span class="tiny muted">배운 영역을 고르게 섞어 풀어요</span></h2>
    ${typeof V3D !== "undefined" && V3D ? mockHome(v) : `<section class="card stack tight"><p class="sub">모의고사는 3판 훈련 내용이 오면 열려요 — 맥이 켜지면 몇 초 안에 와요. 지난 기록은 그대로 있어요.</p></section>`}</section>`;
  return `<div class="center stack s10-mock">${sea}${mk}</div>`;
}

/* ── 상황 실습 — 차례(교재 practice · 없으면 예문으로) · 이 기기 기록(br.st10p) ── */
const S10P = "br.st10p", S10_LB = { open: "첫마디", react: "반응하기", me: "내 얘기 한 조각", more: "한 걸음 더", close: "마무리" };
const s10Str = x => typeof x === "string" ? x.trim() : "";
const s10Arr = a => Array.isArray(a) ? a.map(s10Str).filter(Boolean) : [];
const s10Unq = x => { const t = s10Str(x), m = /^[“"「]([^“”"「」]*)[”"」]$/.exec(t); return m ? m[1] : t; };   /* 줄 전체를 감싼 따옴표만 벗긴다 */
const s10Them = x => { const m = /[“"「]([^”"」]+)[”"」]\s*(?:이)?라고\s*하면/.exec(x || ""); return m ? m[1] : ""; };   /* 「상대가 “…”라고 하면」 → 따옴표 안 */
const s10Q = x => /^[(（]/.test(x) ? esc(x) : `“${esc(x)}”`;   /* (행동 설명)은 따옴표 없이 */
const s10Lb = t => s10Str(t.label) || (t.reply === "short" ? "짧게 답하면" : t.reply === "none" ? "대답이 없으면" : S10_LB[t.step] || S10_LB[t.k] || "차례");
/* 같은 장소를 여러 일차에서 사용하므로 초안·답·펼침은 일차와 차례별로 보관한다. */
const s10K = (sid, k, day) => (+day || 0) + "|" + sid + "|" + k;
const s10H = (v, sid, i, day) => "#" + v + "/st10/go/" + encodeURIComponent(sid) + "/" + i + (+day ? "/" + (+day) : "");
function s10St(){ const o = lsGet(S10P, null), b = o && typeof o === "object" && !Array.isArray(o) ? o : {};
  ["tries", "at", "peek"].forEach(k => { if (!b[k] || typeof b[k] !== "object" || Array.isArray(b[k])) b[k] = {}; }); return b; }
const s10Put = o => lsPut(S10P, o);
function s10Tries(st, sid, k, day){
  const rows = st.tries[s10K(sid, k, day)];
  return Array.isArray(rows) ? rows.filter(x => x && s10Str(x.say)) : [];
}
/* 차례 — 교재 practice.turns(맞는 것만 · 같은 키 한 번) · 없거나 다 틀리면 예문으로 만든 차례 */
function s10Turns(s){
  if (!s) return [];
  const P = s.practice && typeof s.practice === "object" ? s.practice : null, seen = new Set();
  const T = (P && Array.isArray(P.turns) ? P.turns : []).filter(t => t && s10Str(t.k) && s10Str(t.ask) && (s10Str(t.best) || s10Str(t.act)) && !seen.has(t.k) && seen.add(t.k))
    .map(t => ({ k: s10Str(t.k), step: s10Str(t.step) || s10Str(t.k), reply: s10Str(t.reply), label: s10Str(t.label), setup: s10Str(t.setup), them: s10Unq(t.them), cue: s10Str(t.cue), ask: s10Str(t.ask),
      best: s10Unq(t.best), act: s10Str(t.act), why: s10Str(t.why), also: s10Arr(t.also).map(s10Unq), bad: s10Unq(t.bad), badWhy: s10Str(t.badWhy) }));
  return T.length ? T : s10Derive(s);
}
function s10Derive(s){
  const w = s.warm || {}, sh = s.short || {}, no = s.none || {}, R = s10Arr(w.react), them = s10Them(R[0]), RB = them ? R.slice(1) : R, op = s10Arr(s.open), me = s10Arr(w.me), mo = s10Arr(w.more), cl = s10Arr(s.close), when = s10Arr(s.when)[0], av = s10Arr(s.avoid)[0];
  const T = [], add = o => { if (o.best || o.act) T.push(Object.assign({ label: "", setup: "", them: "", cue: "", why: "", also: [], bad: "", badWhy: "" }, o)); };
  add({ k: "open", step: "open", reply: "", cue: when ? "말 걸기 좋은 때 — " + when : "", ask: "지금 말을 건다면 첫마디는? 같이 보고 있는 것에서 시작해 봐요.", best: s10Unq(op[0]), also: op.slice(1).map(s10Unq), bad: s10Unq(av), badWhy: av ? "이 상황에서 피할 말 · 행동이에요." : "" });
  add({ k: "react", step: "react", reply: "warm", setup: "말을 건네자 상대가 잘 받아 줬어요.", them, ask: "들은 말을 받아 짧게 반응해 봐요.", best: s10Unq(RB[0]), also: RB.slice(1).map(s10Unq) });
  add({ k: "me", step: "me", reply: "warm", ask: "나에 대한 짧은 사실 하나를 붙여 봐요.", best: s10Unq(me[0]), also: me.slice(1).map(s10Unq) });
  add({ k: "more", step: "more", reply: "warm", ask: "상대 답에서 이어지는 질문 하나를 해 봐요.", best: s10Unq(mo[0]), also: mo.slice(1).map(s10Unq) });
  add({ k: "close", step: "close", reply: "warm", ask: "좋을 때 먼저 웃으며 마무리해요.", best: s10Unq(cl[0]), also: cl.slice(1).map(s10Unq) });
  add({ k: "short", step: "back", reply: "short", setup: "같은 첫마디에 이번엔 상대가 짧게 답했어요.", ask: "어떻게 받고 물러날까요?", best: s10Unq(s10Arr(sh.react)[0]), act: s10Str(sh.back) });
  add({ k: "none", step: "back", reply: "none", setup: "말을 건넸는데 대답이 없거나 바빠 보여요.", ask: "어떻게 하면 될까요?", act: s10Str(no.back) });
  return T;
}
/* 제안 상황 — 하던 상황(다 안 했거나 · 같은 날)이 있으면 그대로, 아니면 오늘의 제안 일차에서 아직 안 한 상황부터 */
function s10Pick(){
  const G = st10D(), st = s10St(), nx = st10Next(), dd = G.days.find(d => d.n === nx) || G.days[0], ids = ((dd && dd.sits) || []).filter(st10Sit);
  const tried = (id, t) => s10Tries(st, id, t.k, dd.n).length > 0, T = id => s10Turns(st10Sit(id));
  const done = id => T(id).some(t => (t.step === "close" || t.step === "back") && s10Tries(st, id, t.k, st.lastDay).length);
  const any = id => T(id).some(t => tried(id, t));
  if (st.last && st10Sit(st.last) && T(st.last).length && !(done(st.last) && +st.lastDay && +st.lastDay !== nx)) return { sid: st.last, ti: +st.at[s10K(st.last, "at", st.lastDay)] || 1, day: +st.lastDay || 0 };
  const sid = ids.find(id => T(id).length && !any(id)) || ids.find(id => T(id).length && !done(id)) || ids.find(id => T(id).length) || (G.sits.find(x => T(x.id).length) || G.sits[0]).id;
  return { sid, ti: +st.at[s10K(sid, "at", ids.includes(sid) ? dd.n : 0)] || 1, day: ids.includes(sid) ? dd.n : 0 };
}
/* 다음 상황 — 그 일차 안에서 다음 → 다음 일차 첫 상황 → (일차 없이) 교재 순서대로 한 바퀴 */
function s10NextSit(sid, day){
  const G = st10D(), ok = id => st10Sit(id) && s10Turns(st10Sit(id)).length, dd = +day && G.days.find(d => d.n === +day);
  if (dd) { const ds = (dd.sits || []).filter(ok), i = ds.indexOf(sid);
    if (i >= 0) { if (i < ds.length - 1) return { sid: ds[i + 1], day: dd.n };
      const nd = G.days.find(d => d.n > dd.n && (d.sits || []).some(ok)); if (nd) return { sid: nd.sits.find(ok), day: nd.n }; } }
  const ids = G.sits.map(x => x.id).filter(ok), j = ids.indexOf(sid);
  return { sid: ids[(j + 1) % ids.length] || sid, day: 0 };
}
/* 최적의 답 칸 안 — 최적의 말 · 행동 · 이유 · 다른 표현 · 피할 말 */
function s10Best(t){
  return `${t.best ? `<p class="exg s10-b">✓ ${s10Q(t.best)}</p>` : ""}${t.act ? `<p class="s10-act"><b>${t.best ? "그다음 행동" : "행동"}</b> · ${esc(t.act)}</p>` : ""}${t.why ? `<p class="small s10-why"><b>왜</b> · ${esc(t.why)}</p>` : ""}
    ${t.also.length ? `<p class="tiny muted">이렇게도 말해요</p><ul class="st10-ul say">${t.also.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}
    ${t.bad ? `<p class="exb s10-x">✕ ${s10Q(t.bad)}</p>${t.badWhy ? `<p class="small">${esc(t.badWhy)}</p>` : ""}` : ""}`;
}
function s10Turn(sid, k){ return s10Turns(st10Sit(sid)).find(t => t.k === k) || null; }
/* 한 차례 화면 — 상황 → 상대 말 · 신호 → 「💡 최적의 답 보기」(접힘 · 펼칠 때 채움) → 내 답 칸 → (낸 뒤) 비교 → 이어 가기 */
function s10Play(v, sid, ti, day, home){
  const G = st10D(), s = st10Sit(sid), T = s10Turns(s);
  if (!s || !T.length) return `<section class="card stack tight"><p class="lead">이 상황은 아직 실습할 대사가 없어요</p><div class="btns">${s ? `<a class="btn" href="#${v}/st10/guide/${encodeURIComponent(sid)}">📖 이 상황 가이드</a>` : ""}<a class="btn" href="#${v}/st10">시즌 1</a></div></section>`;
  ti = Math.max(1, Math.min(T.length, Math.round(+ti) || 1));
  const t = T[ti - 1], P = s.practice && typeof s.practice === "object" ? s.practice : {}, st = s10St(), tries = s10Tries(st, sid, t.k, day), last = tries[tries.length - 1];
  const dd = +day ? G.days.find(d => d.n === +day) : null, rp = t.reply ? (G.replies || []).find(q => q.k === t.reply) : null, one = (st10Step(t.step) || {}).one || "";
  const scene = s10Str(P.scene) || [s.place, s.title].filter(Boolean).join(" · "), who = s10Str(P.who), dk = "br.st10p.d." + s10K(sid, t.k, day);
  const segs = T.map((x, i) => `<i class="${s10Tries(st, sid, x.k, day).length ? "d" : ""}${i === ti - 1 ? " n" : ""}"></i>`).join("");
  const tl = T.map((x, i) => `<a class="chip${i === ti - 1 ? " on" : ""}" href="${s10H(v, sid, i + 1, day)}"${i === ti - 1 ? ' aria-current="step"' : ""}>${s10Tries(st, sid, x.k, day).length ? "✓ " : ""}${esc(s10Lb(x))}</a>`).join("");
  const head = `<section class="card stack tight s10-head"><div class="s10-tags"><span class="pill me">시즌 1</span>${dd ? `<span class="pill">${dd.n}일차 · ${esc(dd.title)}</span>` : ""}${s.place ? `<span class="pill">📍 ${esc(s.place)}</span>` : ""}</div>
    <h2 class="lead">${esc(s.title)}</h2><p class="s10-now"><span class="tiny muted">이번 차례</span> <b>${esc(s10Lb(t))}</b></p><span class="segs" aria-hidden="true">${segs}</span>
    <details class="s10-tl" data-keep="s10tl"><summary><span>차례 고르기</span><span class="tiny muted">상대 반응마다 따로 연습해요</span></summary><nav class="st10-links" aria-label="차례">${tl}</nav></details></section>`;
  const ctx = `<section class="ctx s10-ctx" aria-label="상황"><div class="ctx-r"><span class="ctx-k">상황</span><p>${esc(scene)}</p></div>${who ? `<div class="ctx-r"><span class="ctx-k">상대</span><p>${esc(who)}</p></div>` : ""}
    ${t.setup ? `<div class="ctx-r"><span class="ctx-k">방금</span><p>${esc(t.setup)}</p></div>` : ""}${t.them ? `<div class="ctx-r"><span class="ctx-k">상대가 한 말</span><p class="say4">“${esc(t.them)}”</p></div>` : ""}
    ${t.cue || rp ? `<div class="ctx-r"><span class="ctx-k">보이는 것</span><p>${rp ? `<span class="pill">${esc(rp.name)}</span> ` : ""}${esc(t.cue)}</p></div>` : ""}</section>`;
  const peek = tries.length ? "" : `<div class="peek7w ans"><details class="peek7 s10-peek" data-keep="s10peek:${esc(dk)}" data-s10day="${+day || 0}" data-s10peek="${esc(sid)}" data-s10k="${esc(t.k)}"><summary><span class="peek7-s"><span class="peek7-c">💡 최적의 답 보기</span><span class="peek7-x">💡 최적의 답 접기</span></span><span class="tiny peek7-o">이유와 예시</span></summary></details></div>`;
  const ans = `<section class="card stack tight direct s10-ans">
    <label class="lb" for="s10-say">내 ${t.step === "back" ? "말 · 행동" : "말"} <span class="tiny muted">· 점수 없이 최적의 답과 비교만 해요</span></label>
    <textarea class="in" id="s10-say" maxlength="400" data-draft="${esc(dk)}" style="min-height:80px" placeholder="${t.step === "back" ? "할 말이나 행동을 그대로 적어요" : "소리 내어 말해 보고 그대로 적어요"}"></textarea>${typeof dictBtn === "function" ? dictBtn("data-s10dict") : ""}
    <div class="btns"><button type="button" class="btn pri big" data-s10try="${esc(sid)}" data-s10k="${esc(t.k)}" data-s10ti="${ti}" data-s10day="${+day || 0}">${tries.length ? "고친 답 다시 비교" : "내 답 비교하기"}</button></div>
    <p class="tiny muted">실습 답은 이 기기에만 남아요 — 직접 훈련 · 모의고사 · 실전 체크 기록에는 들어가지 않아요.</p></section>`;
  const cmp = last ? `<section class="card stack tight s10-cmp" id="s10-cmp" aria-labelledby="s10-cmp-t"><h3 class="sec-t" id="s10-cmp-t">내 답과 최적의 답</h3>
    <div class="s10-pair"><div class="s10-mine"><p class="ctx-k">내 답${last.peek ? ` <span class="pill dash">예시 보고 씀</span>` : ""}</p><p class="bub me">${esc(last.say)}</p></div>
      <div class="s10-bestc"><p class="ctx-k">최적의 답</p>${s10Best(t)}</div></div>
    ${one ? `<p class="small s10-one"><b>이 차례에서 볼 것</b> · ${esc(one)}</p>` : ""}
    ${tries.length > 1 ? `<details class="more s10-prev" data-keep="s10prev:${esc(dk)}"><summary>앞서 쓴 답</summary><ul class="st10-ul">${tries.slice(0, -1).reverse().map(x => `<li>${esc(x.say)}</li>`).join("")}</ul></details>` : ""}
    <div class="btns"><button type="button" class="btn" data-s10again>↻ 다시 써 보기</button></div></section>` : "";
  /* 이어 가기 — 첫마디 뒤엔 상대 반응 고르기 · 잘 받아 준 흐름은 다음 차례 · 끝 차례면 다음 상황(+ 다른 반응도) */
  const ns = s10NextSit(sid, day), nsT = st10Sit(ns.sid), B = [], at = r => T.findIndex(x => x.reply === r);
  let next = "", end = false;
  if (t.step === "open") { const R = [["warm", "잘 받아 주면"], ["short", "짧게 답하면"], ["none", "대답이 없으면"]].map(([r, n]) => { const i = at(r); return i < 0 ? "" : `<a class="btn${r === "warm" ? " pri" : ""}" href="${s10H(v, sid, i + 1, day)}">${n} →</a>`; }).join("");
    next = R ? `<p class="small"><b>상대 반응에 따라 이어 가요</b></p><div class="btns">${R}</div>` : ""; end = !R; }
  else if (t.reply === "warm") { const i = T.findIndex((x, j) => j > ti - 1 && x.reply === "warm"); if (i >= 0) next = `<div class="btns"><a class="btn pri" href="${s10H(v, sid, i + 1, day)}">다음 차례 · ${esc(s10Lb(T[i]))} →</a></div>`; else end = true; }
  else end = true;
  const other = end ? ["warm", "short", "none"].filter(r => r !== t.reply).map(r => { const i = at(r); return i < 0 || s10Tries(st, sid, T[i].k, day).length ? "" : `<a class="btn sm" href="${s10H(v, sid, i + 1, day)}">${esc(s10Lb(T[i]))}</a>`; }).join("") : "";
  if (ti > 1) B.push(`<a class="btn" href="${s10H(v, sid, t.step === "back" ? 1 : ti - 1, day)}">← 이전 차례</a>`);
  if (nsT && ns.sid !== sid) B.push(`<a class="btn${end ? " pri" : ""}" href="${s10H(v, ns.sid, 1, ns.day)}">다음 상황 · ${esc(nsT.title)} →</a>`);
  const nav = `<nav class="card stack tight s10-nav" aria-label="이어 가기">${next}${end && other ? `<p class="small"><b>다른 반응도 연습해요</b></p><div class="btns">${other}</div>` : ""}${B.length ? `<div class="btns">${B.join("")}</div>` : ""}</nav>`;
  const more = `<div class="btns s10-more"><a class="btn sm" href="#${v}/st10/guide/${encodeURIComponent(sid)}">📖 이 상황 가이드</a><a class="btn sm" href="#${v}/st10/new/${+day || 0}/${encodeURIComponent(sid)}">✓ 실제로 해 봤다면 체크</a>${home ? "" : `<a class="btn sm" href="#${v}/st10">시즌 1 · 10일</a>`}</div>`;
  return `<div class="stack tight s10-play">${head}${ctx}<p class="s10-ask"><b>${esc(t.ask)}</b></p>${peek}${ans}${cmp}${nav}${more}</div>`;
}
function st10Go(v, r){
  const pk = s10Pick(), given = !!r.sa, s = given ? st10Sit(r.sa) : null;
  if (given && !s) return `<div class="center stack st10"><section class="card stack tight"><p class="lead">이 상황은 지금 교재에 없어요</p><div class="btns"><a class="btn pri" href="#${r.v}/st10/go">제안 상황 받기</a><a class="btn" href="#${r.v}/st10">시즌 1</a></div></section></div>`;
  const sid = given ? r.sa : pk.sid, st = s10St(), n = s10Turns(st10Sit(sid)).length || 1;
  const day = Math.max(0, Math.min(10, Math.round(+r.sc || 0))) || (given ? 0 : pk.day);
  const atKey = s10K(sid, "at", day);
  const ti = Math.max(1, Math.min(n, Math.round(+r.sb || 0) || (given ? +st.at[atKey] || 1 : pk.ti)));
  if (st.at[atKey] !== ti || st.last !== sid || (+st.lastDay || 0) !== day) { st.at[atKey] = ti; st.last = sid; st.lastDay = day; s10Put(st); }   /* 하던 자리 — 시즌 화면 「지금 상황」이 여기서 이어 간다 */
  return `<div class="center stack st10 s10p">${s10Play(v, sid, ti, day, false)}</div>`;
}
/* 펼칠 때만 답 글을 넣는다(열기 전엔 화면에 없음) · 답하기 전에 펼쳤으면 그 차례 첫 답에 「예시 보고 씀」 표시(점수 아님) */
document.addEventListener("toggle", e => {
  const d = e.target; if (!d || !d.isConnected || !d.open || !d.dataset || !d.dataset.s10peek) return;
  const sid = d.dataset.s10peek, k = d.dataset.s10k || "", t = s10Turn(sid, k); if (!t) return;
  if (d.childElementCount === 1) { const one = (st10Step(t.step) || {}).one || "";
    d.insertAdjacentHTML("beforeend", `<div class="stack tight peek7-in"><p class="tiny muted">이 상황에 어울리는 답의 예시예요.</p>${s10Best(t)}${one ? `<p class="small s10-one"><b>이 차례에서 볼 것</b> · ${esc(one)}</p>` : ""}</div>`); }
  const day = +d.dataset.s10day || 0, st = s10St(), key = s10K(sid, k, day); if (!s10Tries(st, sid, k, day).length && !st.peek[key]) { st.peek[key] = 1; s10Put(st); }
  if (typeof PEEK_USER === "object" && PEEK_USER.d === d && Date.now() - PEEK_USER.t < 800) { PEEK_USER.d = null; if (typeof peekReveal === "function") peekReveal(d); }   /* 직접 눌러 연 경우만 — 하단 메뉴에 가리면 보이게 */
}, true);
function s10Scroll(el, pad){ if (!el) return; const hd = document.getElementById("hd"); window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - ((hd ? hd.getBoundingClientRect().height : 56) + (pad || 12)))); }
/* 내 답 비교 — 이 기기에만(차례마다 마지막 다섯) · 같은 글을 또 누르면 새로 안 쌓는다 · 쓰던 글은 칸에 그대로 */
function s10Try(b){
  const sid = b.dataset.s10try, k = b.dataset.s10k || "", ta = document.getElementById("s10-say"), say = String((ta && ta.value) || "").trim().slice(0, 400);
  if (!st10Sit(sid) || !s10Turn(sid, k)) { toast("이 상황을 못 찾았어요 — 화면을 다시 열어 주세요"); return; }
  if (!say) { toast("먼저 내 말로 한 줄 적어 봐요 — 막히면 「💡 최적의 답 보기」를 열어도 돼요"); if (ta) ta.focus(); return; }
  if (ta && ta.dataset.draft) lsPut(ta.dataset.draft, ta.value);
  const day = +b.dataset.s10day || 0, st = s10St(), key = s10K(sid, k, day), L = s10Tries(st, sid, k, day);
  if (!L.length || L[L.length - 1].say !== say) L.push({ say, at: nowIso(), peek: !!st.peek[key] });
  st.tries[key] = L.slice(-5); st.at[s10K(sid, "at", day)] = Math.max(1, +b.dataset.s10ti || 1); st.last = sid; st.lastDay = +b.dataset.s10day || 0; s10Put(st);
  render(); setTimeout(() => s10Scroll(document.getElementById("s10-cmp")), 30);
}
function s10Again(){ const ta = document.getElementById("s10-say"); if (!ta) return; s10Scroll(ta, 64); ta.focus({ preventScroll: true }); try { ta.select(); } catch (e) {} }
try { if (typeof DICT_TGT === "object" && DICT_TGT) DICT_TGT["data-s10dict"] = "s10-say"; } catch (e) {}   /* 🎙 받아쓰기 — 같은 단추 · 같은 길(br-v3.js) */

/* ── 그리기 — v3View 가 부른다(3판 자료 V3D 없어도 열린다) ── */
function st10View(v, r){
  const st = r.st || "";
  if (!ST10DS) {   /* 교재 대기 — 안내만. 쓰던 체크(br.st10d)는 지우지 않는다 */
    if (st === "guide" || st === "new" || st === "rec" || st === "go") return `<div class="stack st10">${st10Wait()}<div class="btns"><a class="btn pri" href="#${v}/st10">시즌 1 · 내 기록</a></div></div>`;
    st10Jump(st === "log" ? "st10-log" : ""); return st10Home(v, 0);
  }
  if (st === "guide") { st10Jump(r.sa ? "st10g-" + r.sa : ""); return st10Guide(v, r.sa); }
  if (st === "new" || st === "rec") return st10Form(v, r);
  if (st === "go") return st10Go(v, r);
  st10Jump(st === "day" && r.sa ? "st10d-" + r.sa : st === "log" ? "st10-log" : "");
  return st10Home(v, st === "day" ? +r.sa : 0);
}
/* 깊은 주소로 처음 열 때만 그 자리로(다시 그릴 때마다 끌어당기지 않게) */
function st10Jump(id){
  if (!id || ST10_JUMP === location.hash) return;
  ST10_JUMP = location.hash;
  setTimeout(() => { const el = document.getElementById(id); if (!el) return; if (el.tagName === "DETAILS") el.open = true;
    const hd = document.getElementById("hd"), top = el.getBoundingClientRect().top + window.scrollY - ((hd ? hd.getBoundingClientRect().height : 56) + 12);
    window.scrollTo(0, Math.max(0, top)); }, 40);
}
const st10Pills = x => {
  if (!ST10DS) return `<span class="tiny muted">체크한 단계 이름은 교재가 오면 보여요</span>`;
  const P = (x.steps || []).map(st10Step).filter(Boolean).map(s => `<span class="pill ok">✓ ${esc(s.name)}</span>`);
  if (x.back) P.push(`<span class="pill st10-back">✋ ${esc(st10D().back.name)}</span>`);
  const rp = st10D().replies.find(q => q.k === x.reply); if (rp) P.push(`<span class="pill dash">상대: ${esc(rp.name)}</span>`);
  return P.length ? P.join(" ") : `<span class="tiny muted">체크한 단계 없음</span>`;
};
function st10Rec(v, x){
  return `<article class="st10-rec"><div class="st10-rh"><b>${esc(st10Md(x.day))} · ${esc(st10Where(x))}</b>${+x.n ? `<span class="tiny muted">${+x.n}일차</span>` : ""}<span class="sp"></span><a class="btn sm" href="#${v}/st10/rec/${encodeURIComponent(x.id)}" aria-label="${esc(st10Md(x.day) + " " + st10Where(x))} 기록 다시 보기 · 고치기">고치기</a></div>
    <div class="st10-pills">${st10Pills(x)}</div>${x.memo ? `<p class="st10-memo">${esc(x.memo)}</p>` : ""}</article>`;
}
function st10Home(v, openN){
  const G = st10D(), L = st10List(), nx = st10Next(), on = openN || nx;
  const days = !G ? "" : G.days.map(d => { const R = L.filter(x => +x.n === d.n), S = (d.sits || []).map(st10Sit).filter(s => s && s10Turns(s).length);
    return `<details class="card st10-day" id="st10d-${d.n}" data-keep="st10d:${d.n}"${d.n === on ? " open" : ""}><summary><span class="st10-dn">${d.n}일차</span><b>${esc(d.title)}</b>${R.length ? `<span class="pill ok st10-has">기록 있음</span>` : ""}${d.n === nx && !openN ? `<span class="pill me">오늘의 제안</span>` : ""}</summary>
      <div class="stack tight"><p>${esc(d.tip)}</p>
      <p class="tiny muted">오늘 연습할 단계 · ${(d.focus || []).map(st10Step).filter(Boolean).map(s => esc(s.name)).join(" · ")}</p>
      ${S.length ? `<div class="btns"><a class="btn pri" href="${s10H(v, S[0].id, 1, d.n)}">▶ ${d.n}일차 상황 받기</a></div>
      <p class="tiny muted">상황 골라 답하기</p><div class="st10-links" role="group" aria-label="${d.n}일 상황 실습">${S.map(s => `<a class="chip" href="${s10H(v, s.id, 1, d.n)}">▶ ${esc(s.title)}</a>`).join("")}</div>` : ""}
      <p class="tiny muted">상황별 가이드</p><div class="st10-links" role="group" aria-label="${d.n}일 상황 가이드">${(d.sits || []).map(st10Sit).filter(Boolean).map(s => `<a class="chip" href="#${v}/st10/guide/${encodeURIComponent(s.id)}">📖 ${esc(s.title)}</a>`).join("")}</div>
      <div class="btns"><a class="btn" href="#${v}/st10/new/${d.n}">✓ ${d.n}일차 실전 체크</a></div>
      ${R.length ? `<div class="stack tight">${R.map(x => st10Rec(v, x)).join("")}</div>` : ""}</div></details>`; }).join("");
  const loading = db && !LIVE.st10, se = (G && G.season) || {}, pk = G ? s10Pick() : null;
  /* 시즌 머리 → 📍 지금 상황(앱이 건네는 상황 하나 · 바로 답하기) → 실전 체크 → 10일 → 내 기록 */
  const now = pk ? `<section class="stack tight s10-now-sec" id="s10-now" aria-label="지금 상황">${s10Play(v, pk.sid, pk.ti, pk.day, true)}</section>` : "";
  return `<div class="stack st10 s10p"><h1 class="sec-t s10-sh">${esc(s10Str(se.title) || ST10_SEASON)}<a class="chip" href="#${v}/st10/day/${nx}">일차 선택</a></h1>${now}
    <section class="card stack tight st10-hero"><h2 class="lead">✓ 실전 체크 · 10일</h2>
      <p>실제로 말을 걸어 본 날, 내가 해 본 단계만 체크해요. 하루에 여러 상황을 남길 수 있어요.</p>
      <p class="st10-note">상대가 짧게 답하거나 대답이 없으면 거기서 멈추는 것도 잘한 거예요. </p>
      ${G ? `<div class="btns"><a class="btn pri" href="#${v}/st10/new/${nx}">＋ 해 본 것 체크하기</a><a class="btn" href="#${v}/st10/guide">📖 상황별 대화 가이드</a></div>` : ""}</section>
    ${G ? `<details class="card st10-steps"><summary><b>체크하는 단계</b><span class="tiny muted">순서대로 안 해도 돼요</span></summary><ol class="st10-ol">${G.steps.map(s => `<li><b>${esc(s.name)}</b> — ${esc(s.one)}</li>`).join("")}</ol><p class="st10-note">✋ ${esc(G.back.name)} — ${esc(G.back.one)}</p></details>
    <section class="stack tight"><h2 class="sec-t">10일 — 날마다 해 볼 만한 것 <span class="tiny muted">목표 아님 · 순서 자유</span></h2>${days}</section>` : st10Wait()}
    <section class="stack tight" id="st10-log"><h2 class="sec-t">내 기록 다시 보기</h2>
      ${ST10_UNDO ? `<div class="st10-undo" role="status"><span>「${esc(st10Md(ST10_UNDO.day))} · ${esc(st10Where(ST10_UNDO))}」 기록을 지웠어요</span><button type="button" class="btn sm" data-st10undo>되돌리기</button></div>` : ""}
      ${L.length ? L.map(x => st10Rec(v, x)).join("") : `<div class="card"><p class="sub">${loading ? "기록을 불러오는 중이에요…" : "아직 기록이 없어요. 해 본 게 있으면 「해 본 것 체크하기」로 남겨요."}</p></div>`}</section>
  </div>`;
}

/* ── 체크 · 고치기 ── */
function st10Blank(r){
  const n = Math.max(0, Math.min(10, Math.round(+r.sa || 0))), sit = r.sb && st10Sit(r.sb) ? r.sb : "";
  return { id: "", day: dayKey(), n, sit, place: "", steps: [], back: false, reply: "", memo: "" };
}
function st10Draft(key, base){ const d = lsGet(ST10_DRAFT, null); return d && d.key === key && d.rec ? Object.assign({}, base, d.rec) : base; }
function st10Form(v, r){
  const G = st10D(), isRec = r.st === "rec", x0 = isRec ? ST10[r.sa] : null;
  if (isRec && !x0) return `<div class="center card stack tight st10"><p class="lead">${db && !LIVE.st10 ? "기록을 불러오는 중이에요…" : "이 기록을 못 찾았어요"}</p><div class="btns"><a class="btn pri" href="#${v}/st10">시즌 1 · 10일</a></div></div>`;
  const key = isRec ? "rec:" + x0.id : "new:" + (r.sa || "") + ":" + (r.sb || ""), x = st10Draft(key, isRec ? Object.assign({ steps: [] }, x0) : st10Blank(r));
  const own = !!x.own || (!x.sit && !!x.place), soft = x.reply === "short" || x.reply === "none" || x.reply === "watch";
  const chk = (k, name, one, on) => `<label class="st10-chk"><input type="checkbox" name="st10s" value="${esc(k)}"${on ? " checked" : ""}><span><b>${esc(name)}</b><small>${esc(one)}</small></span></label>`;
  return `<div class="stack st10"><form id="st10f" class="card stack st10-form" data-key="${esc(key)}" data-v="${v}" novalidate>
    <h2 class="lead">${isRec ? "기록 다시 보기 · 고치기" : "해 본 것 체크하기"}</h2>
    <p class="sub">직접 시도한 단계에만 표시해요.</p>
    <div class="st10-two"><label class="st10-fld"><span>날짜</span><input type="date" name="day" value="${esc(x.day || dayKey())}" max="${dayKey()}"></label>
      <label class="st10-fld"><span>훈련 일차</span><select name="n"><option value="0"${+x.n ? "" : " selected"}>일차 미지정</option>${G.days.map(d => `<option value="${+d.n}"${+x.n === d.n ? " selected" : ""}>${d.n}일차 · ${esc(d.title)}</option>`).join("")}</select></label></div>
    <label class="st10-fld"><span>어떤 상황이었나요</span><select name="sit"><option value=""${!x.sit && !own ? " selected" : ""}>고르지 않음</option>${x.sit && !st10Sit(x.sit) ? `<option value="${esc(x.sit)}" selected>교재에 없는 상황 · 그대로 둠</option>` : ""}${G.sits.map(s => `<option value="${esc(s.id)}"${x.sit === s.id ? " selected" : ""}>${esc(s.title)}</option>`).join("")}<option value="_own"${own ? " selected" : ""}>직접 쓰기</option></select></label>
    <label class="st10-fld" id="st10-own"${own ? "" : " hidden"}><span>직접 쓰기</span><input type="text" name="place" maxlength="60" value="${esc(x.place || "")}" placeholder="예: 동네 빵집 줄" autocomplete="off"></label>
    <fieldset class="st10-set"><legend>어디까지 해 봤나요 <span class="tiny muted">하나 이상 · 순서대로 안 해도 돼요</span></legend>
      <p class="tiny muted">말을 못 걸고 멈췄어도 「${esc(G.back.name)}」으로 남길 수 있어요.</p>
      ${G.steps.map(s => chk(s.k, s.name, s.one, (x.steps || []).includes(s.k))).join("")}
      ${chk("back", G.back.name, G.back.one, !!x.back)}</fieldset>
    <fieldset class="st10-set"><legend>상대 반응 <span class="tiny muted">선택</span></legend><div class="st10-opts">
      ${[{ k: "", name: "고르지 않음" }].concat(G.replies).map(q => `<label class="st10-opt"><input type="radio" name="reply" value="${esc(q.k)}"${(x.reply || "") === q.k ? " checked" : ""}><span>${esc(q.name)}</span></label>`).join("")}</div>
      <p class="st10-note" id="st10-soft"${soft ? "" : " hidden"}>상대의 반응을 보고 멈췄다면 그 행동도 체크해요.</p></fieldset>
    <label class="st10-fld"><span>한 줄 메모 <span class="tiny muted">느낀 점 · 다음에 해 볼 말 (선택)</span></span><textarea name="memo" rows="3" maxlength="400" placeholder="상대 이름 · 연락처 · 생김새는 적지 않아요">${esc(x.memo || "")}</textarea></label>
    <div class="btns"><button type="button" class="btn pri" data-st10save>${isRec ? "고친 것 저장" : "저장"}</button><button type="button" class="btn" data-st10cancel>${isRec ? "그대로 두기" : "취소"}</button><a class="btn" id="st10-glink" href="#${v}/st10/guide/${encodeURIComponent(st10Sit(x.sit) && !own ? x.sit : "")}"${st10Sit(x.sit) && !own ? "" : " hidden"}>📖 이 상황 가이드</a></div>
    ${isRec ? `<div class="btns st10-delrow"><button type="button" class="btn st10-del" data-st10del>이 기록 지우기</button></div>` : ""}
    ${isRec ? `<p class="tiny muted">처음 적은 때 ${esc(st10Md((x0.createdAt || "").slice(0, 10)) || "—")}${x0.updatedAt && x0.updatedAt !== x0.createdAt ? ` · 마지막으로 고친 때 ${esc(md(x0.updatedAt))} ${esc(hm(x0.updatedAt))}` : ""}</p>` : ""}
  </form></div>`;
}
function st10Read(f){
  const g = n => f.elements[n], sit = g("sit").value;
  return { day: /^\d{4}-\d\d-\d\d$/.test(g("day").value) ? g("day").value : dayKey(), n: Math.max(0, Math.min(10, +g("n").value || 0)),
    sit: sit === "_own" ? "" : sit, place: sit === "_own" ? String(g("place").value || "").trim().slice(0, 60) : "",
    steps: [...f.querySelectorAll('input[name="st10s"]:checked')].map(i => i.value).filter(k => k !== "back"),
    back: !!f.querySelector('input[name="st10s"][value="back"]:checked'),
    reply: (f.querySelector('input[name="reply"]:checked') || {}).value || "", memo: String(g("memo").value || "").trim().slice(0, 400) };
}
function st10Keep(f){
  const rec = st10Read(f), own = f.elements.sit.value === "_own";
  if (own) rec.place = String(f.elements.place.value || "").slice(0, 60);
  lsPut(ST10_DRAFT, { key: f.dataset.key, rec: Object.assign(rec, { own }) });
  const o = document.getElementById("st10-own"); if (o) o.hidden = !own;
  const s = document.getElementById("st10-soft"); if (s) s.hidden = !(rec.reply === "short" || rec.reply === "none" || rec.reply === "watch");
  const gl = document.getElementById("st10-glink"), gs = !own && st10Sit(f.elements.sit.value);   /* 상황을 고르면 그 상황 가이드로 */
  if (gl) { gl.hidden = !gs; gl.setAttribute("href", "#" + (f.dataset.v || "a") + "/st10/guide/" + (gs ? encodeURIComponent(gs.id) : "")); }
}
document.addEventListener("submit", e => { if (e.target && e.target.id === "st10f") e.preventDefault(); });   /* 칸에서 Enter — 화면을 다시 불러오지 않게 */
window.addEventListener("hashchange", () => { if (location.hash !== ST10_JUMP) ST10_JUMP = ""; });   /* 다른 화면에 갔다 같은 주소로 다시 오면 또 그 자리로 */
["change", "input"].forEach(t => document.addEventListener(t, e => { const f = e.target && e.target.closest && e.target.closest("#st10f"); if (f) st10Keep(f); }));
function st10Save(f){
  const v = f.dataset.v || "a", key = f.dataset.key, rec = st10Read(f), old = key.indexOf("rec:") === 0 ? ST10[key.slice(4)] : null;
  if (!st10D()) { toast("교재가 아직 안 와서 저장을 미뤘어요 — 쓰던 체크는 이 기기에 그대로 있어요"); return; }
  if (old) { const known = new Set(st10D().steps.map(s => s.k)); rec.steps = rec.steps.concat((old.steps || []).filter(k => !known.has(k) && k !== "back" && !rec.steps.includes(k))); }   /* 교재에 없는 예전 단계는 그대로 */
  if (f.elements.sit.value === "_own" && !rec.place) { toast("직접 쓰기 칸에 상황을 한 줄 적어 주세요"); return; }
  if (!rec.steps.length && !rec.back) { toast("해 본 단계를 하나 이상 체크해 주세요 — 말을 못 걸고 멈췄다면 「" + st10D().back.name + "」도 돼요"); return; }
  const now = nowIso(), x = Object.assign({}, old || {}, rec, { id: old ? old.id : "st" + uid(), createdAt: old ? old.createdAt || now : now, updatedAt: now, ver: st10D().ver || "" });
  delete x.own; ST10[x.id] = x; ST10_JUMP = ""; ST10_UNDO = null; try { localStorage.removeItem(ST10_DRAFT); } catch (e) {}
  put("br.st10/" + x.id, x);   /* 기기 줄에 먼저 · 서버가 받으면 줄에서 뺀다 — 실패해도 이 기기에 남아 다시 올린다 */
  toast(old ? "고쳤어요" : "기록했어요 — 아래 「내 기록」에서 다시 보거나 고칠 수 있어요");
  go("#" + v + "/st10" + (+x.n ? "/day/" + x.n : "/log"));
}
/* 지우기 — 확인(취소하면 그대로) → 화면 · 기기 줄에서 먼저 빼고 서버 문서째 지움. 실패하면 줄에 남아 연결되면 다시 지운다 */
function st10Del(f){
  const v = f.dataset.v || "a", key = f.dataset.key || "", id = key.indexOf("rec:") === 0 ? key.slice(4) : "", x = id && ST10[id];
  if (!x) return;
  if (!confirm(`「${st10Md(x.day)} · ${st10Where(x)}」 기록을 지울까요? 체크 · 메모 · 직접 쓴 상황이 서버에서도 지워져요. 바로 「되돌리기」로 되살릴 수 있어요.`)) return;
  ST10_UNDO = Object.assign({}, x); delete ST10[id]; ST10_JUMP = ""; try { localStorage.removeItem(ST10_DRAFT); } catch (e) {}
  del("br.st10/" + id);
  toast("지웠어요 — 「되돌리기」로 되살릴 수 있어요");
  go("#" + v + "/st10/log");
}
/* 직전에 지운 것 하나를 같은 id · 처음 적은 때 그대로 다시 저장 */
function st10Undo(){
  const x = ST10_UNDO; if (!x) return;
  ST10_UNDO = null; ST10[x.id] = x; put("br.st10/" + x.id, x);
  toast("되살렸어요"); render();
}
document.addEventListener("click", e => {
  const t = e.target; if (!t || !t.closest) return;
  if (t.closest("[data-st10undo]")) { e.preventDefault(); st10Undo(); return; }
  const tb = t.closest("[data-s10try]"); if (tb) { e.preventDefault(); s10Try(tb); return; }
  if (t.closest("[data-s10again]")) { e.preventDefault(); s10Again(); return; }
  const db2 = t.closest("[data-s10dict]"); if (db2) { e.preventDefault(); dictate(db2, "s10-say"); return; }
  const s = t.closest("[data-st10save]"), c = t.closest("[data-st10cancel]"), dl = t.closest("[data-st10del]"); if (!s && !c && !dl) return;
  const f = t.closest("#st10f"); if (!f) return; e.preventDefault();
  if (dl) { st10Del(f); return; }
  if (s) { st10Save(f); return; }
  try { localStorage.removeItem(ST10_DRAFT); } catch (e2) {}
  go("#" + (f.dataset.v || "a") + "/st10");
});

/* ── 상황별 가이드 ── */
function st10Guide(v, gid){
  const G = st10D(), li = (a, cls) => `<ul class="st10-ul${cls ? " " + cls : ""}">${(a || []).map(t => `<li>${esc(t)}</li>`).join("")}</ul>`;
  const sit = s => { const w = s.warm || {}, sh = s.short || {}, no = s.none || {};
    return `<details class="card st10-gs" id="st10g-${esc(s.id)}" data-keep="st10g:${esc(s.id)}"${gid === s.id ? " open" : ""}><summary><b>${esc(s.title)}</b><span class="tiny muted">${esc(s.place || "")}</span></summary>
      <div class="stack tight st10-g">
        <h4>⏱ 말 걸기 좋은 때</h4>${li(s.when, "ok")}<h4>⏸ 지금은 말고</h4>${li(s.notNow, "no")}
        <h4>💬 첫마디</h4>${li(s.open, "say")}
        <div class="st10-ans st10-warm"><h4>상대가 잘 받아 주면</h4><p class="st10-k">① 반응</p>${li(w.react, "say")}<p class="st10-k">② 내 얘기 한 조각</p>${li(w.me, "say")}<p class="st10-k">③ 한 걸음 더</p>${li(w.more, "say")}</div>
        <div class="st10-ans st10-short"><h4>짧게 답하면</h4>${li(sh.react, "say")}<p class="st10-k">그다음</p><p>${esc(sh.back || "")}</p><p class="tiny muted">추가 질문은 여기서 멈춰요.</p></div>
        <div class="st10-ans st10-none"><h4>대답이 없거나 바빠 보이면</h4><p>${esc(no.back || "")}</p></div>
        <h4>👋 마무리</h4>${li(s.close, "say")}
        <h4>🚫 피할 말 · 행동</h4>${li(s.avoid, "no")}
        <div class="btns">${s10Turns(s).length ? `<a class="btn pri sm" href="${s10H(v, s.id, 1, 0)}">▶ 이 상황 실습</a>` : ""}<a class="btn sm" href="#${v}/st10/new/0/${encodeURIComponent(s.id)}">✓ 이 상황으로 체크하기</a></div></div></details>`; };
  return `<div class="stack st10 st10gd">
    <section class="card stack tight st10-hero"><h2 class="lead">📖 낯선 사람 스몰토크 가이드</h2>
      <p>상황마다 첫마디 → 상대 대답별 다음 말 → 마무리 · 피할 말이에요. 그대로 외우기보다 내 말투로 바꿔 써요.</p>
      <div class="btns"><a class="btn pri" href="#${v}/st10/go">▶ 상황 받고 답하기</a><a class="btn" href="#${v}/st10/new">＋ 해 본 것 체크하기</a><a class="btn" href="#${v}/st10">시즌 1 · 10일</a></div></section>
    <nav class="card stack tight st10-jump" aria-label="상황 바로가기"><h3 class="sec-t">상황 바로가기 <span class="tiny muted">${G.sits.length}가지 · 누르면 그 상황이 펼쳐져요</span></h3>
      <div class="st10-links">${G.sits.map(s => `<a class="chip" href="#${v}/st10/guide/${encodeURIComponent(s.id)}"${gid === s.id ? ' aria-current="true"' : ""}>${esc(s.title)}</a>`).join("")}</div></nav>
    <section class="card stack tight"><h3 class="sec-t">기본 리듬</h3><ol class="st10-ol">${(G.rules || []).map(t => `<li>${esc(t)}</li>`).join("")}</ol></section>
    <section class="card stack tight"><h3 class="sec-t">상대 신호 읽기</h3><div class="st10-cols"><div><h4>이어가도 돼요</h4>${li(G.go, "ok")}</div><div><h4>여기서 멈춰요</h4>${li(G.stop, "no")}</div></div></section>
    <section class="card stack tight"><h3 class="sec-t">타이밍</h3><div class="st10-cols"><div><h4>말 걸기 좋은 때</h4>${li(G.timingGood, "ok")}</div><div><h4>피할 때</h4>${li(G.timingBad, "no")}</div></div></section>
    <section class="card stack tight"><h3 class="sec-t">어디서든 피할 말 · 행동</h3>${li(G.avoid, "no")}</section>
    <section class="stack tight"><h2 class="sec-t">상황별 <span class="tiny muted">누르면 펼쳐요</span></h2>
      ${G.sits.map(sit).join("")}</section>
  </div>`;
}

/* ── 모양 — 이 화면만(.st10) · 폰 글자 크게 · 누를 곳 44px ── */
(() => { if (document.getElementById("st10-css")) return; const s = document.createElement("style"); s.id = "st10-css"; s.textContent = `
.st10{font-size:16px;line-height:1.6}
.st10 .lead{margin:0}
.st10 p{margin:0}
.st10 .btns{display:flex;flex-wrap:wrap;gap:8px}
.st10 .btn{min-height:44px}
.v3 .st10 .btn.sm{min-height:44px}
.v3 .st10 .chip{min-height:44px;text-decoration:none}
.st10-note{background:var(--accent-weak,#eef4ff);color:var(--accent-ink,inherit);border-radius:10px;padding:10px 12px;font-size:15px}
.st10-entry{display:flex;flex-direction:column;gap:10px}
.st10-erow{display:flex;gap:10px;align-items:center}
.st10-ic{flex:none;display:inline-flex;width:40px;height:40px;align-items:center;justify-content:center;border-radius:12px;background:var(--fill,#f2f2f2)}
.st10-ic .ico{width:24px;height:24px}
.st10-etx{display:flex;flex-direction:column;min-width:0}
.st10-etx span{font-size:14px;color:var(--muted,#666)}
.st10-entry .btns{display:flex;flex-wrap:wrap;gap:8px}
.st10-entry .btn{min-height:44px;flex:1 1 140px;justify-content:center;text-align:center}
.st10 details>summary{min-height:44px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;cursor:pointer;list-style:none}
.st10 details>summary::-webkit-details-marker{display:none}
.st10 details>summary::after{content:"";width:8px;height:8px;flex:none;margin-left:auto;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);opacity:.55}
.st10 details[open]>summary::after{transform:rotate(-135deg)}
.st10 details[open]>summary{margin-bottom:10px}
.st10-dn{font-weight:700;color:var(--accent,inherit);min-width:2.6em}
.st10-links{display:flex;flex-wrap:wrap;gap:8px}
.st10-rec{border:1px solid var(--line,#ddd);border-radius:12px;padding:10px 12px;background:var(--surface,#fff);display:flex;flex-direction:column;gap:6px}
.st10-rh{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.st10-rh .sp{flex:1}
.st10-pills{display:flex;flex-wrap:wrap;gap:6px}
.st10-memo{white-space:pre-wrap;overflow-wrap:anywhere;color:var(--ink-2,inherit)}
.st10-ol,.st10-ul{margin:0;padding-left:1.3em;display:flex;flex-direction:column;gap:4px}
.st10-ul.say li{list-style:none;margin-left:-1.3em;padding:6px 10px;border-radius:10px;background:var(--fill,#f4f4f4)}
.st10-ul.no li::marker{content:"✕  ";color:var(--muted,#888)}
.st10-ul.ok li::marker{content:"✓  "}
.st10-g h4,.st10gd h4{margin:6px 0 2px;font-size:15px}
.st10-k{font-size:14px;font-weight:700;color:var(--muted,#666)}
.st10-ans{border-left:3px solid var(--line,#ddd);padding-left:10px;display:flex;flex-direction:column;gap:4px}
.st10-warm{border-color:var(--accent,#4a7)}
.st10-cols{display:grid;grid-template-columns:1fr;gap:10px}
@media (min-width:560px){.st10-cols{grid-template-columns:1fr 1fr}}
.st10-two{display:grid;grid-template-columns:1fr;gap:10px}
@media (min-width:480px){.st10-two{grid-template-columns:1fr 1fr}}
.st10-fld{display:flex;flex-direction:column;gap:4px;min-width:0}
.st10-fld>span{font-weight:700;font-size:15px}
.st10-fld input,.st10-fld select,.st10-fld textarea{font:inherit;font-size:16px;min-height:44px;width:100%;box-sizing:border-box;border:1px solid var(--line,#ccc);border-radius:10px;padding:8px 10px;background:var(--surface,#fff);color:var(--ink,inherit)}
.st10-set{border:0;padding:0;margin:0;display:flex;flex-direction:column;gap:8px;min-width:0}
.st10-set legend{font-weight:700;font-size:15px;margin-bottom:6px;padding:0}
.st10-chk{display:flex;gap:10px;align-items:flex-start;min-height:44px;padding:10px 12px;border:1px solid var(--line,#ddd);border-radius:12px;background:var(--surface,#fff);cursor:pointer}
.st10-chk input{width:22px;height:22px;flex:none;margin:2px 0 0}
.st10-chk span{display:flex;flex-direction:column;min-width:0}
.st10-chk small{font-size:14px;color:var(--muted,#666);line-height:1.45}
.st10-chk:has(input:checked){border-color:var(--accent,#4a7);background:var(--accent-weak,#eef7f0)}
.st10-opts{display:flex;flex-wrap:wrap;gap:8px}
.st10-opt{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px;border:1px solid var(--line,#ddd);border-radius:999px;background:var(--surface,#fff);cursor:pointer}
.st10-opt input{width:18px;height:18px;margin:0}
.st10-opt:has(input:checked){border-color:var(--ink,#222);font-weight:700}
.st10-back{background:var(--accent-weak,#eef4ff)}
.st10 [hidden]{display:none!important}
.st10-undo{display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:space-between;border:1px solid var(--line,#ddd);border-radius:12px;padding:8px 12px;background:var(--accent-weak,#eef4ff)}
.st10-delrow{justify-content:flex-end}
.st10 .btn.st10-del{color:var(--bad,#b3261e);border-color:currentColor;background:transparent}
.st10-jump .chip[aria-current]{font-weight:700;border-color:var(--ink,#222)}
/* 상황 실습 · 시즌·모의 한 화면 — 같은 연습 화면 틀(ctx · peek7 · direct · bub) 위에 이 화면 몫만 */
.s10-mock .btn,.s10-mock .chip{min-height:44px}
.s10-mock .st10-entry .btn{flex:1 1 140px;justify-content:center;text-align:center}
.s10-sn{font-size:13px!important;font-weight:700;color:var(--accent,inherit)!important}
.s10-next{font-size:15px}
.s10-tags{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.s10-now{font-size:15px}
.s10-play{min-width:0}
.s10-sh{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.s10-sh .chip{flex-shrink:0}
.v3 .s10-play .s10-head{display:flex;flex-flow:row wrap;align-items:center;gap:6px 12px;padding:12px 16px}
.s10-head .s10-tags,.s10-head .segs{flex-basis:100%}
.s10-head .s10-tl{flex-basis:100%}
.s10-head .s10-tl:not([open]){margin-bottom:-6px}
.v3 .s10-play .s10-ctx{padding:14px 16px;gap:8px}
.v3 .s10-play .s10-ask{margin:2px 4px}
.v3 .s10-play .s10-now{margin-left:auto}
.s10-play textarea{scroll-margin-top:100px}
@media(max-width:540px){.v3 .s10-play .s10-head .lead{font-size:17px}.s10-head .s10-now .tiny{display:none}.v3 .s10-play .s10-ctx .ctx-r{display:grid;grid-template-columns:55px minmax(0,1fr);gap:8px}.s10-play .ctx-k{word-break:keep-all}.s10-play .s10-tl summary .tiny{display:none}}
.s10-play .ctx p,.s10-play .say4{overflow-wrap:anywhere}
.s10-play .exg,.s10-play .exb{font-size:16px;overflow-wrap:anywhere}
.s10-ask{font-size:16px}
.s10-ans textarea{font:inherit;font-size:16px;width:100%;box-sizing:border-box}
.s10-pair{display:grid;grid-template-columns:1fr;gap:10px}
@media (min-width:640px){.s10-pair{grid-template-columns:1fr 1fr}}
.s10-mine .bub{max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}
.s10-bestc{display:flex;flex-direction:column;gap:6px;min-width:0}
.s10-one{background:var(--fill,#f4f4f4);border-radius:10px;padding:8px 10px}
.s10-act{overflow-wrap:anywhere}
.s10-tl .chip.on{font-weight:700;border-color:var(--ink,#222)}
.s10-more{justify-content:flex-start}
`; document.head.appendChild(s); })();
