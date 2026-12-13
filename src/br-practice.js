/* 큰바위 훈련기 — 연습 한 장씩 (bigrock.html 의 /*@include*\/ 자리에 들어간다 · 같은 스크립트 안이라 D · SESS · saveSess · toast 를 그대로 쓴다).
   단계: example 예시 → attempt 내 답 → wait 코치가 읽는 중 → feedback 7칸 → retry 다시 → recheck 바뀐 점 확인 → pick 실전 고르기 → done.
   확인 모드(mode "check")는 예시 · 힌트 없이 attempt 부터. 짧게(short)는 예시를 접고 원리 한 줄만.
   답을 잃지 않는다: 쓰는 칸은 입력마다 이 기기에(data-draft) · 「피드백 받기」는 첫 답을 먼저 기록(br.sess)에 쓰고 나서 맥에 보낸다.
   같은 세션을 두 번 보내지 않는다: 도는 중(RUN)이면 막고, 요청 번호(fbRid · rcRid)가 남아 있으면 새로 보내지 않고 sample.watch 로 다시 붙는다.
   피드백은 맥(본계정) Claude 에게 JSON 으로 — 형식은 볼트 훈련 내용 coach.rules (7칸 고정 · 무조건 칭찬 금지 · 없으면 억지로 안 만듦). */
const RUN = {}, RESUMED = {};
const draftKey = (sid, f) => "br.draft." + sid + "." + f;
const clearDraft = sid => ["first", "retry", "pick"].forEach(f => { try { localStorage.removeItem(draftKey(sid, f)); } catch (e) {} });

function practiceView(r){
  const s = SESS[r.sid];
  if (!s) return `<div class="center card stack tight"><p class="lead">이 연습을 못 찾았어요</p><p class="sub">${LIVE.sess ? "지워졌거나 주소가 바뀌었어요." : "기록을 불러오는 중이에요…"}</p><a class="btn" href="#today">오늘로</a></div>`;
  const k = skillOf(s.skill), it = itemOf(s);
  if (!k || !it) return `<div class="center card stack tight"><p class="lead">이 연습의 훈련 내용을 못 찾았어요</p><p class="sub">볼트 훈련 내용에서 상황이 바뀌었을 수 있어요. 쓴 답은 기록에 남아 있어요.</p><a class="btn" href="#log">기록 보기</a></div>`;
  const body = { example: stExample, attempt: stAttempt, wait: stWait, feedback: stFeedback, retry: stRetry, recheck: stRecheck, pick: stPick, done: stDone }[s.step] || stAttempt;
  return `<div class="two"><div class="stack" style="max-width:720px;width:100%;margin:0 auto">${stepChips(s)}${body(s, k, it)}</div><div class="side">${coachSide()}</div></div>`;
}
const foot = h => `<div class="foot"><div class="in-foot">${h}</div></div>`;
const situBox = (s, it) => `<div class="situ"><small>${s.mode === "check" ? "처음 보는 상황 · 힌트 없이" : "상황"}</small>${esc(it.situ)}</div>`;
const exampleBox = it => it.example ? `<div class="stack tight"><div class="situ"><small>예시 상황</small>${esc(it.example.situ)}</div><p class="quote">${esc(it.example.say)}</p><p class="sub">${esc(it.example.why)}</p></div>` : "";

function stExample(s, k, it){
  return `<section class="card stack tight" aria-labelledby="p-t"><span class="pill me">오늘의 원리</span><h2 class="lead" id="p-t">${esc(it.principle || k.short)}</h2>${exampleBox(it)}
    <p class="tiny muted">이 예시가 모든 사람 · 모든 순간에 맞는 정답은 아니에요. 원리를 보고 내 말로 바꿔요.</p></section>
    ${foot(`<button type="button" class="btn pri big" data-pstep="attempt">내 차례 — 답 쓰기</button>`)}`;
}
function stAttempt(s, k, it){
  const learn = s.mode !== "check", hint = (s.help || []).includes("hint");
  return `<section class="card stack tight" aria-labelledby="p-t">${learn && it.principle ? `<p class="small"><b>원리</b> · ${esc(it.principle)}</p>` : ""}
    <h2 class="lead" id="p-t">이 상황에서 뭐라고 말할까요?</h2>${situBox(s, it)}
    ${s.stopped ? `<p class="small" style="color:var(--warn)">멈췄어요 · 답은 그대로 있어요. 고치고 다시 보내도 돼요.</p>` : ""}
    <div><label class="lb" for="a-first">내 답</label><textarea class="in" id="a-first" data-draft="${draftKey(s.id, "first")}" placeholder="소리 내어 한 번 말해 보고, 그대로 적어요">${esc(s.first ? s.first.text : "")}</textarea>
      <p class="saved" data-savefor="a-first" data-savedline data-ok="쓰는 대로 이 기기에 저장돼요"></p></div>
    ${learn ? `<div class="row">${hint ? `<p class="mark" style="flex:1 1 100%">힌트 — ${esc(it.hint || "")}</p>` : `<button type="button" class="btn sm" data-hint>힌트 보기</button>`}
      ${it.example ? `<details class="more" data-exmore style="flex:1 1 100%"><summary>예시 다시 보기</summary>${exampleBox(it)}</details>` : ""}</div>
      <p class="tiny muted">힌트 · 예시를 보면 기록에 같이 남아요 — 도움 받은 답과 혼자 쓴 답을 따로 보려고요.</p>`
      : `<p class="tiny muted">확인 모드는 힌트와 예시가 없어요. 처음 보는 상황에서 지금 내가 어떻게 말하는지 남기는 거예요. 막히면 「모르겠다」라고 써도 기록돼요.</p>`}
  </section>
  ${foot(`<button type="button" class="btn pri big" data-sendfb>피드백 받기</button><a class="btn ghost" href="#today">오늘은 여기까지 (답은 저장돼요)</a>`)}`;
}
function planLines(t0, what){
  return `<div class="plan" aria-live="polite"><div><span class="ic" style="color:var(--ok)">✓</span>답 저장함</div><div><span class="ic" style="color:var(--ok)">✓</span>맥에 보냄</div>
    <div class="now"><span class="ic pulse">●</span>${what} <span class="num" data-elapsed="${t0}">0초째</span></div><div class="muted"><span class="ic">○</span>${what === "코치가 읽는 중" ? "피드백 카드 · 보통 1분 안" : "바뀐 점 확인 · 보통 30초 안"}</div></div>
    <p class="small" data-slow hidden style="color:var(--warn)">평소보다 오래 걸려요 — 기다리거나, 답은 저장됐으니 오늘은 여기까지 해도 돼요.</p>`;
}
function errBox(msg, raw, again){
  return `<div class="err" role="alert"><b>! ${esc(msg)}</b><p class="small">답은 이 기기와 기록에 저장돼 있어요.</p>
    <div class="btns"><button type="button" class="btn pri" ${again}>다시 보내기</button><a class="btn" href="#today">오늘은 여기까지</a></div>
    ${raw ? `<details class="more"><summary>자세히</summary><pre>${esc(raw)}</pre></details>` : ""}</div>`;
}
function stWait(s, k, it){
  const t0 = (RUN[s.id] && RUN[s.id].t0) || Date.parse(s.fbAt) || Date.now();
  return `<section class="card stack tight"><div class="prev"><small>내 답</small><span class="quote">${esc(s.first ? s.first.text : "")}</span></div>
    ${s.fbErr ? errBox(s.fbErr, s.fbRaw, "data-sendfb") : planLines(t0, "코치가 읽는 중")}
    ${s.mode !== "check" && it.example && !s.fbErr ? `<details class="more"><summary>기다리는 동안 예시 다시 보기</summary>${exampleBox(it)}</details>` : ""}</section>
    ${s.fbErr ? "" : foot(`<button type="button" class="btn big" data-stop>멈춤 · 답 고치기</button>`)}`;
}
function fbCard(s, ro){
  const f = s.fb || {};
  const row = (k, v, cls) => `<div class="fb-row${cls ? " " + cls : ""}"><div class="fb-k">${k}</div><div class="fb-v">${v}</div></div>`;
  return `<div class="fb" aria-label="코치 피드백 7칸">
    ${row("내 답", `<span class="quote">${esc(s.first ? s.first.text : "")}</span>`)}
    ${row("관찰", esc(f.observe))}
    ${row("되는 부분", f.works ? esc(f.works) : `<span class="none">이번엔 짚을 근거가 없어요</span>`)}
    ${row("바꿀 한 가지", f.change ? esc(f.change) : "더 바꿀 점이 없어요 · 새 상황으로", "change")}
    ${row("내 말투 대안", (f.alts || []).length ? `<div class="alt">${f.alts.map(a => `<span>${esc(a)}</span>`).join("")}</div>${ro ? "" : `<p class="tiny muted" style="margin-top:6px">그대로 따라 써도 돼요 — 그러면 기록에 「대안 따라 씀」으로 남아요.</p>`}` : `<span class="none">없어요</span>`)}
    ${row("다시 해 보기", esc(f.retry))}
    ${row("판단 한계", esc(f.limit), "limit")}
  </div>${f.basis ? `<p class="tiny muted">본 기준: ${esc(f.basis)} · ${esc(s.crit || "")}</p>` : ""}`;
}
function stFeedback(s, k, it){
  const f = s.fb || {};
  return `<section class="stack tight" aria-label="피드백">${fbCard(s)}
    <div class="ask" role="group" aria-label="피드백에 묻기"><button type="button" class="chip" data-ask="why">왜 이게 바꿀 점이에요?</button><button type="button" class="chip" data-ask="mine">내 표현이 더 나은데요</button></div></section>
    ${foot(f.change ? `<button type="button" class="btn pri big" data-pstep="retry">다시 해 보기</button>`
      : `<button type="button" class="btn pri big" data-pstep="pick">실전 고르기로</button><button type="button" class="btn" data-pstep="retry">그래도 다시 써 보기</button>`)}`;
}
function stRetry(s, k, it){
  const f = s.fb || {}, last = (s.retries || []).slice(-1)[0];
  return `<section class="card stack tight" aria-labelledby="p-t"><h2 class="lead" id="p-t">한 가지만 바꿔 다시</h2>${situBox(s, it)}
    <div class="prev"><small>${last ? "지난번 다시" : "첫 답"}</small><span class="quote">${esc(last ? last.text : s.first.text)}</span></div>
    ${f.change ? `<p class="mark">바꿀 한 가지 — ${esc(f.change)}</p>` : ""}
    ${f.retry ? `<p class="small">${esc(f.retry)}</p>` : ""}
    <div><label class="lb" for="a-retry">다시 쓴 답</label><textarea class="in" id="a-retry" data-draft="${draftKey(s.id, "retry")}" placeholder="첫 답에서 한 가지만 바꿔요"></textarea>
      <p class="saved" data-savefor="a-retry" data-savedline data-ok="쓰는 대로 이 기기에 저장돼요"></p></div>
    ${(f.alts || []).length ? `<details class="more"><summary>대안 다시 보기</summary><div class="alt">${f.alts.map(a => `<span>${esc(a)}</span>`).join("")}</div></details>` : ""}</section>
    ${foot(`<button type="button" class="btn pri big" data-sendrc>다시 보내기</button><button type="button" class="btn ghost" data-pstep="pick">건너뛰고 실전 고르기</button>`)}`;
}
function stRecheck(s, k, it){
  const x = (s.retries || []).slice(-1)[0] || {};
  const t0 = (RUN[s.id] && RUN[s.id].t0) || Date.parse(x.at) || Date.now();
  let mid;
  if (x.rc) mid = `<div class="stack tight"><p class="small"><b style="color:var(--ok)">✓ 바뀐 점</b> · ${esc(x.rc.changed)}</p>
      <p class="small"><b>하나 더</b> · ${x.rc.more ? esc(x.rc.more) : "없어요"}</p>${x.rc.next ? `<p class="small"><b>다음</b> · ${esc(x.rc.next)}</p>` : ""}</div>`;
  else if (s.rcErr) mid = errBox(s.rcErr, s.rcRaw, "data-sendrc-again");
  else mid = planLines(t0, "바뀐 점 확인하는 중");
  return `<section class="card stack tight"><div class="prev"><small>첫 답</small><span class="quote">${esc(s.first.text)}</span></div>
    <div class="prev" style="border-color:var(--accent)"><small>다시</small><span class="quote">${esc(x.text || "")}</span></div>${mid}</section>
    ${x.rc ? foot(`<button type="button" class="btn pri big" data-pstep="pick">실전 고르기</button>${x.rc.more ? `<button type="button" class="btn" data-pstep="retry">한 번 더 다시</button>` : ""}`)
      : s.rcErr ? "" : foot(`<button type="button" class="btn big" data-stoprc>멈춤 · 다시 고치기</button>`)}`;
}
function stPick(s, k, it){
  const sug = (k.real || []).slice(0, 2), cur = lsGet(draftKey(s.id, "pick") + ".sel", "0");
  return `<section class="card stack tight" aria-labelledby="p-t"><h2 class="lead" id="p-t">작은 실전 하나 고르기</h2>
    <p class="sub">연습한 걸 실제 대화에서 한 번. 작게 고르고, 기회가 없으면 「기회 없었어요」로 남겨도 돼요.</p>
    <div class="stack tight" role="radiogroup" aria-label="해 볼 행동">${sug.map((t, i) => `<button type="button" class="btn" role="radio" style="justify-content:flex-start;white-space:normal;text-align:left;${cur === String(i) ? "border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)" : ""}" data-pksel="${i}" aria-checked="${cur === String(i)}">${cur === String(i) ? "● " : "○ "}${esc(t)}</button>`).join("")}
      <button type="button" class="btn" role="radio" style="justify-content:flex-start;${cur === "me" ? "border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)" : ""}" data-pksel="me" aria-checked="${cur === "me"}">${cur === "me" ? "● " : "○ "}직접 쓰기</button></div>
    ${cur === "me" ? `<div><label class="lb" for="a-pick">내가 해 볼 행동</label><textarea class="in" id="a-pick" data-draft="${draftKey(s.id, "pick")}" style="min-height:72px" placeholder="예: 내일 점심 때 동료 말의 한 단어를 받아 반응하기"></textarea></div>` : ""}
    ${whenSeg("pk")}</section>
    ${foot(`<button type="button" class="btn pri big" data-pickgo>이걸로 고르기</button><button type="button" class="btn ghost" data-picklater>나중에 · 오늘은 연습만</button>`)}`;
}
function stDone(s, k, it){
  const x = (s.retries || []).slice(-1)[0], pk = s.pick && REAL[s.pick];
  return `<section class="card stack tight"><span class="pill ok">✓ 한 바퀴 끝 · ${esc(k.name)}</span>
    <div class="prev"><small>첫 답</small><span class="quote">${esc(s.first ? s.first.text : "")}</span></div>
    ${x ? `<div class="prev" style="border-color:var(--accent)"><small>다시</small><span class="quote">${esc(x.text)}</span></div>` : ""}
    ${pk ? `<p class="small">고른 실전 — <a href="#real/${esc(pk.id)}">${esc(pk.text)}</a> · ${pk.due ? esc(md(pk.due + "T00:00")) + "에 복기 차례" : "다음 만남 뒤 복기"}</p>` : `<p class="small muted">실전은 고르지 않았어요 — 실전 탭에서 언제든 적을 수 있어요.</p>`}
    <p class="tiny muted">기록 탭 · 볼트 「훈련 기록.md」에 남았어요.</p>
    <div class="btns">${s.mode !== "check" && (k.check || []).length ? `<a class="btn pri" href="#practice/${esc(k.key)}/check">새 상황에서 확인하기</a>` : ""}<a class="btn" href="#log/${esc(k.key)}/${esc(s.id)}">기록 보기</a><a class="btn" href="#today">오늘로</a></div></section>`;
}

/* ── 코치 피드백 (맥 Claude · JSON) ── */
function fbPrompt(s){
  const k = skillOf(s.skill), it = itemOf(s), C = D.coach || {};
  return ["[큰바위 훈련기 — 연습 피드백 요청 " + s.id + "-" + ((s.fbTries || 0) + 1) + "]",
    ...(C.rules || []).map(x => "- " + x),
    "", `기술: ${k.name} — ${k.short || ""}`, `이 기술을 보는 기준(${C.version || ""}): ` + (k.criteria || []).join(" / "),
    `모드: ${s.mode === "check" ? "확인 — 처음 보는 상황, 힌트·예시 없이 쓴 첫 답" : "배우기 — 예시를 보고 연습"}`,
    it.principle ? "원리: " + it.principle : "", it.example ? `예시: 「${it.example.situ}」 → 「${it.example.say}」` : "",
    "상황: " + it.situ, "(참고 · 피드백 글에 쓰지 말 것) 답 쓰기 전에 본 도움: " + ((s.help || []).map(x => HELP[x] || x).join(", ") || "힌트 · 예시 안 봄"),
    "동욱의 답: 「" + s.first.text + "」", "",
    "아래 모양의 JSON 하나만 낸다(칸 이름 그대로, 한국어, 칸마다 1~2문장):",
    '{"quote":"동욱 답 그대로","observe":"관찰","works":"근거 있을 때만, 없으면 빈 글","change":"바꿀 한 가지, 없으면 빈 글","alts":["대안 1","대안 2(선택)"],"retry":"바로 해 볼 요청 한 문장","limit":"판단 한계 한 줄","basis":"이번에 주로 본 기준 이름"}'
  ].filter(x => x !== "").join("\n");
}
function rcPrompt(s, x){
  const k = skillOf(s.skill), it = itemOf(s), C = D.coach || {};
  return ["[큰바위 훈련기 — 다시 쓴 답 확인 " + s.id + "-r" + (s.retries || []).length + "]",
    ...(C.recheck || []).map(r => "- " + r), "- 짧게. 무조건 칭찬하지 않는다. 상대 속마음을 판정하지 않는다.",
    "", `기술: ${k.name} · 기준: ` + (k.criteria || []).join(" / "), "상황: " + it.situ,
    "첫 답: 「" + s.first.text + "」", "첫 피드백의 바꿀 한 가지: " + ((s.fb || {}).change || "없음"), "다시 쓴 답: 「" + x.text + "」", "",
    'JSON 하나만: {"changed":"실제로 바뀐 점 한 줄","more":"하나 더 바꿀 것 한 줄 또는 빈 글","next":"다음 걸음 한 줄"}'].join("\n");
}
function parseJson(v){
  if (v && typeof v === "object" && !("text" in v && Object.keys(v).length <= 2)) return v;
  const t = String(v && v.text != null ? v.text : v || ""), m = t.match(/\{[\s\S]*\}/);
  try { return JSON.parse(m ? m[0] : t); } catch (e) { const x = new Error("invalid_json"); x.code = "invalid_json"; x.text = t; throw x; }
}
const str = v => (typeof v === "string" ? v.trim() : "");
function cleanFb(v){
  v = parseJson(v);
  const f = { observe: str(v.observe), works: str(v.works), change: str(v.change), alts: (Array.isArray(v.alts) ? v.alts : []).map(str).filter(Boolean).slice(0, 2), retry: str(v.retry), limit: str(v.limit), basis: str(v.basis) };
  if (!f.observe || !f.retry) { const x = new Error("형식"); x.code = "invalid_json"; x.text = JSON.stringify(v); throw x; }
  return f;
}
function cleanRc(v){ v = parseJson(v); const r = { changed: str(v.changed), more: str(v.more), next: str(v.next) }; if (!r.changed) { const x = new Error("형식"); x.code = "invalid_json"; x.text = JSON.stringify(v); throw x; } return r; }
function errMsg(e){
  if (!e) return "피드백을 못 받았어요";
  if (e.code === "invalid_json") return "코치 답이 정해진 7칸 형식이 아니에요";
  if (e.code === "gone") return "맥에서 이 답을 못 찾았어요";
  if (e.code === "unavailable" && /맥이 꺼져|바빠/.test(e.message || "")) return "맥이 잠들어 있어요";
  return e.message || "피드백을 못 받았어요";
}

/* 맥에 묻기 한 번 — 답 읽기(clean)에서 난 오류까지 한 줄기로 받고, 끝나면 무슨 일이 있어도 RUN 을 푼다(finally).
   늦게 온 답이 그사이 새로 보낸 요청을 덮지 않게, 이 요청의 RUN 일 때만 기록을 고친다. */
const rawOf = e => (e && (e.text || e.message)) || "";
function askMac(sid, start, clean, done, fail){
  const ctl = new AbortController(); RUN[sid] = { t0: Date.now(), ctl };
  const mine = () => RUN[sid] && RUN[sid].ctl === ctl;
  return Promise.resolve().then(() => start(ctl.signal)).then(clean)
    .then(v => { const c = SESS[sid]; if (c && mine()) done(c, v); }, e => { const c = SESS[sid]; if (c && mine()) fail(c, e); })
    .catch(e => { console.error(e); const c = SESS[sid]; if (c && mine()) { try { fail(c, e); } catch (x) {} } })
    .finally(() => { if (mine()) delete RUN[sid]; safeRender(); });
}
/* 멈춘 첫 답은 글칸에 그대로 — 다른 기기에서 다시 붙어 멈춰도 이 기기 글칸에 그 답이 보이게 */
function backToAttempt(c){
  c.step = "attempt"; c.stopped = true; c.fbRid = "";
  if (c.first && c.first.text) lsPut(draftKey(c.id, "first"), c.first.text);
}
function sendFb(sid){
  const s = SESS[sid]; if (!s || RUN[sid]) return;
  const ta = document.getElementById("a-first"), text = ta ? ta.value.trim() : (s.first ? s.first.text : "");
  if (!text) { toast("한 줄이라도 써 주세요 — 「모르겠다」도 괜찮아요"); if (ta) ta.focus(); return; }
  if (!s.first || s.first.text !== text) s.first = { text, at: nowIso() };   /* 첫 답은 보내기 전에 기록부터 */
  s.step = "wait"; s.fbErr = ""; s.fbRaw = ""; s.stopped = false; s.fbAt = nowIso(); s.fbRid = ""; s.fbTries = (s.fbTries || 0) + 1;
  saveSess(s); render();
  if (!sampleApi) { s.fbErr = "맥 연결을 아직 준비하는 중이에요"; saveSess(s); render(); return; }
  askMac(sid, signal => sampleApi.json(fbPrompt(s), { model: "sonnet", signal, onId: id => { const c = SESS[sid]; if (c) { c.fbRid = id; saveSess(c); } } }), cleanFb,
    (c, fb) => { c.fb = fb; c.step = "feedback"; c.fbErr = ""; c.fbRaw = ""; c.fbRid = ""; saveSess(c); },
    (c, e) => { if (e && e.code === "cancelled") backToAttempt(c); else { c.fbErr = errMsg(e); c.fbRaw = rawOf(e); c.fbRid = ""; } saveSess(c); });
}
/* 멈춘 다시 답은 기록에서 빼고 글칸으로 되돌린다 — 고쳐서 다시 보내게 */
function backToRetry(c){
  const y = (c.retries || [])[(c.retries || []).length - 1];
  if (y && !y.rc) { c.retries.pop(); lsPut(draftKey(c.id, "retry"), y.text); }
  c.retry = (c.retries || []).slice(-1)[0] || null; c.step = "retry"; c.rcRid = "";
}
function sendRc(sid, again){
  const s = SESS[sid]; if (!s || RUN[sid]) return;
  let x;
  if (again) x = (s.retries || []).slice(-1)[0];
  else {
    const ta = document.getElementById("a-retry"), text = ta ? ta.value.trim() : "";
    if (!text) { toast("다시 쓴 답을 적어 주세요"); if (ta) ta.focus(); return; }
    const n = t => String(t).replace(/[\s.,!?~…「」"'·]/g, "");
    if (((s.fb || {}).alts || []).some(a => n(a) && (n(a) === n(text) || (n(a).length > 8 && n(text).includes(n(a)))))) { s.help = s.help || []; if (!s.help.includes("alt")) s.help.push("alt"); }
    x = { text, at: nowIso() }; s.retries = (s.retries || []).concat([x]); s.retry = x;
    try { localStorage.removeItem(draftKey(sid, "retry")); } catch (e) {}
  }
  if (!x) return;
  s.step = "recheck"; s.rcErr = ""; s.rcRaw = ""; x.rcAt = nowIso(); s.rcRid = "";
  saveSess(s); render();
  if (!sampleApi) { s.rcErr = "맥 연결을 아직 준비하는 중이에요"; saveSess(s); render(); return; }
  askMac(sid, signal => sampleApi.json(rcPrompt(s, x), { model: "sonnet", signal, onId: id => { const c = SESS[sid]; if (c) { c.rcRid = id; saveSess(c); } } }), cleanRc,
    (c, rc) => { const y = (c.retries || []).slice(-1)[0]; if (!y) return; y.rc = rc; c.retry = y; c.rcErr = ""; c.rcRaw = ""; c.rcRid = ""; saveSess(c); },
    (c, e) => { if (e && e.code === "cancelled") backToRetry(c); else { c.rcErr = errMsg(e); c.rcRaw = rawOf(e); c.rcRid = ""; } saveSess(c); });
}
/* 다시 붙기 — 화면을 닫았다 열었거나 다른 기기에서. 새로 보내지 않고 같은 요청 번호의 답을 받는다.
   요청 번호(rid)가 아직 없으면: 이 화면이 보내는 중이 아니니 번호가 붙기 전에 닫혔거나 다른 기기가 막 보내는 중이다.
   RID_WAIT 초까지 기다려 보고(그사이 다른 기기의 번호가 오면 거기 붙는다) 그래도 없으면 「다시 보내기」를 보인다. */
const RID_WAIT = 20;
let resumeT = 0;
window.BR_RESUME = function (){
  if (!sampleApi || !sampleApi.watch) return;
  let soonest = Infinity;
  Object.values(SESS).forEach(s => {
    const last = (s.retries || []).slice(-1)[0] || {};
    const kind = s.step === "wait" ? "fb" : s.step === "recheck" && !last.rc ? "rc" : "";
    if (!kind || RUN[s.id] || s[kind + "Err"]) return;
    const rid = s[kind + "Rid"];
    if (!rid) {
      const age = (Date.now() - (Date.parse(kind === "fb" ? s.fbAt : last.rcAt || s.updatedAt) || 0)) / 1000;
      if (age >= RID_WAIT) { s[kind + "Err"] = "맥에 닿지 않았어요 — 다시 보내 주세요"; saveSess(s); safeRender(); }
      else soonest = Math.min(soonest, RID_WAIT - age);
      return;
    }
    if (RESUMED[rid]) return; RESUMED[rid] = 1;
    const t0 = Date.parse(kind === "fb" ? s.fbAt : last.rcAt || s.updatedAt) || Date.now();
    askMac(s.id, signal => sampleApi.watch(rid, { signal }), kind === "fb" ? cleanFb : cleanRc,
      (c, v) => { if (c[kind + "Rid"] !== rid) return;
        if (kind === "fb") { c.fb = v; c.step = "feedback"; } else { const y = (c.retries || []).slice(-1)[0]; if (!y) return; y.rc = v; c.retry = y; }
        c[kind + "Err"] = ""; c[kind + "Raw"] = ""; c[kind + "Rid"] = ""; saveSess(c); },
      (c, e) => { if (c[kind + "Rid"] !== rid) return;
        if (e && e.code === "cancelled") { if (kind === "fb") backToAttempt(c); else backToRetry(c); }
        else { c[kind + "Err"] = errMsg(e); c[kind + "Raw"] = rawOf(e); }
        c[kind + "Rid"] = ""; saveSess(c); });
    if (RUN[s.id]) RUN[s.id].t0 = t0;
  });
  clearTimeout(resumeT);
  if (soonest < Infinity) resumeT = setTimeout(window.BR_RESUME, Math.ceil(soonest * 1000) + 500);
};

function finish(s, pickId){
  s.step = "done"; s.doneAt = nowIso(); if (pickId) s.pick = pickId; else s.later = true;
  saveSess(s);
  const k = skillOf(s.skill), it = itemOf(s), x = (s.retries || []).slice(-1)[0];
  logLine("ps-" + s.id, { kind: s.mode === "check" ? "check" : "practice", skill: s.skill, skillName: k ? k.name : s.skill, situ: it ? it.situ : "", first: s.first ? s.first.text : "",
    retry: x ? x.text : "", change: (s.fb || {}).change || "", next: pickId && REAL[pickId] ? REAL[pickId].text : "", help: (s.help || []).map(h => HELP[h] || h).concat(s.mode === "check" && !(s.help || []).length ? ["힌트 없이"] : []) });
  clearDraft(s.id);
}

window.BR_PRACTICE_CLICK = function (e, t){
  const r = route(), s = r.sid && SESS[r.sid]; if (!s) return false;
  const ps = t.closest("[data-pstep]"); if (ps) { s.step = ps.dataset.pstep; saveSess(s); render(); return true; }
  if (t.closest("[data-hint]")) { s.help = s.help || []; if (!s.help.includes("hint")) s.help.push("hint"); saveSess(s); render(); return true; }
  if (t.closest("[data-sendfb]")) { sendFb(s.id); return true; }
  if (t.closest("[data-stop]") || t.closest("[data-stoprc]")) { const R = RUN[s.id]; if (R) R.ctl.abort(); else { if (s.step === "wait") backToAttempt(s); else backToRetry(s); saveSess(s); render(); } return true; }
  if (t.closest("[data-sendrc]")) { sendRc(s.id, false); return true; }
  if (t.closest("[data-sendrc-again]")) { sendRc(s.id, true); return true; }
  const ak = t.closest("[data-ask]"); if (ak) { const f = s.fb || {};
    if (ak.dataset.ask === "why") openCoach(`방금 피드백에서 「바꿀 한 가지」(${f.change || "없음"})가 왜 이것인지, 내 답 「${s.first.text}」의 어느 부분 때문인지 짧게 설명해 줘.`, true);
    else openCoach(`내 원래 표현 「${s.first.text}」이 대안(${(f.alts || []).join(" / ")})보다 더 자연스럽다고 생각해요. 이유: `, false);
    return true; }
  const pk = t.closest("[data-pksel]"); if (pk) { lsPut(draftKey(s.id, "pick") + ".sel", pk.dataset.pksel); render(); return true; }
  if (t.closest("[data-pickgo]")) { const k = skillOf(s.skill), sel = lsGet(draftKey(s.id, "pick") + ".sel", "0");
    const text = sel === "me" ? ((document.getElementById("a-pick") || {}).value || "").trim() : ((k.real || [])[+sel] || "");
    if (!text) { toast("해 볼 행동을 한 줄 적어 주세요"); return true; }
    const rr = addReal(s.skill, text, whenVal("pk"), s.id); try { localStorage.removeItem(draftKey(s.id, "pick") + ".sel"); } catch (x) {}
    finish(s, rr.id); toast("골랐어요 — 실전 탭에 올라갔어요"); render(); return true; }
  if (t.closest("[data-picklater]")) { finish(s, ""); render(); return true; }
  return false;
};
/* 예시를 attempt 단계에서 다시 열면 도움으로 남긴다 · 기다림 초 세기 */
document.addEventListener("toggle", e => { const d = e.target; if (!d.matches || !d.matches("[data-exmore]") || !d.open) return; const s = SESS[route().sid]; if (s && s.step === "attempt") { s.help = s.help || []; if (!s.help.includes("example")) { s.help.push("example"); saveSess(s); } } }, true);
setInterval(() => { document.querySelectorAll("[data-elapsed]").forEach(e => { const sec = Math.max(0, Math.round((Date.now() - +e.dataset.elapsed) / 1000)); e.textContent = WT.clock(sec); const sl = document.querySelector("[data-slow]"); if (sl) sl.hidden = sec < 60; }); }, 1000);
window.BR_PRACTICE_AFTER = function (r){
  if (r.v === "practice" && r.sid) { const s = SESS[r.sid]; if (s && (s.step === "attempt" || s.step === "retry") && WIDE.matches) { const ta = document.getElementById(s.step === "attempt" ? "a-first" : "a-retry"); if (ta && !ta.value) ta.focus({ preventScroll: true }); } }
};
