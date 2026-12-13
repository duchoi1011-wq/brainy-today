/* 큰바위 훈련기 — 상황극 (bigrock.html 의 /*@include*\/ 자리 · 같은 스크립트라 D · put · toast · esc 를 그대로 쓴다).
   장면(썸 · 연애 — 첫 만남 · 유머 · 대화 · 카톡 약속 · 데이트 의사 확인 · 거절 · 다툼과 화해)은 볼트 훈련 내용 sims · 기준은 simCoach 가 정본. 코드에 장면을 넣지 않는다.
   한 장면 = br.sim/<id>: 장면 카드 → 내 말 ↔ 상대 역할(AI, 4~6턴, 지금까지 대화 전부를 매번 같이 보냄) → 끝나면 코치 복기.
   상대 역할과 코치는 다른 목소리 — 상대 말은 대화 거품, 코치는 노란 테두리 칸 · 「코치」 이름표. 「잠깐 코칭」은 대화를 멈추지 않고 옆에 한 줄.
   반응 방향(branch)은 시작할 때 정하고(무작위 기본) 끝난 뒤 복기에서 밝힌다.
   기록: 상황극은 연습 기록이다 — 실전 횟수에 안 들어가고, br.log kind "sim" 으로 볼트 「훈련 기록.md」에 「상황극」 줄.
   끊겨도 다시 붙는다: 보내기 전에 내 말을 기록에 먼저 쓰고, 요청 번호(rid)를 남겨 화면을 닫았다 열면 sample.watch 로 그 답을 받는다.
   모델: 상황극은 이 앱 설정 br.pref/ai 의 고른 모델로 부른다(shim opts.pin → 맥 ai_provider.gpt_pin 허용 목록). 앱 · 전체 AI 설정은 안 바뀐다. */
const SRUN = {}, SRESUMED = {};
/* 상황극 모델 — 2026-12-14 맥 Codex(ChatGPT 로그인) · Claude 로 실제 답을 받아 본 것만. 허용 목록 정본은 맥 ai_provider.GPT_PIN (여기 없는 값은 맥이 무시) */
const AI_PICKS = [
  { key: "gpt-max", name: "GPT-6.3 Astra · 최고 (max)", pin: { engine: "gpt", model: "gpt-6.3-astra", effort: "max" }, note: "가장 깊게 생각해요. 한 턴 보통 10~20초. ChatGPT 사용량을 가장 많이 써요." },
  { key: "gpt-xhigh", name: "GPT-6.3 Astra · 아주 높게 (xhigh)", pin: { engine: "gpt", model: "gpt-6.3-astra", effort: "xhigh" }, note: "기본 — 맥락을 깊게 읽으면서 대화 속도도 괜찮아요. 한 턴 보통 10초 안팎." },
  { key: "gpt-high", name: "GPT-6.3 Astra · 높게 (high)", pin: { engine: "gpt", model: "gpt-6.3-astra", effort: "high" }, note: "앱 기본 「깊게」와 같은 강도예요." },
  { key: "gpt-medium", name: "GPT-6.3 Astra · 보통 (medium)", pin: { engine: "gpt", model: "gpt-6.3-astra", effort: "medium" }, note: "빠르고 사용량을 아껴요. 대화가 단순해질 수 있어요." },
  { key: "claude-fable", name: "Claude Fable 5.2", pin: { engine: "claude", model: "fable" }, note: "Claude 쪽 가장 높은 모델 — Claude 구독 한도를 써요." },
  { key: "claude-opus", name: "Claude Opus 5.5", pin: { engine: "claude", model: "opus" }, note: "Claude 구독 한도를 써요." },
  { key: "app", name: "앱 AI 설정 따르기", pin: null, note: "오른쪽 위 「이 앱의 AI」에서 고른 대로(지금 앱 기본은 GPT · 깊게)." }
];
const AI_DEFAULT = "gpt-xhigh";
let PREF = null;   /* br.pref/ai — { sim: 고른 key, used: 마지막 실제 사용, usedAt } */
const aiPick = () => AI_PICKS.find(x => x.key === ((PREF || {}).sim || AI_DEFAULT)) || AI_PICKS[1];
const sims = () => (D && Array.isArray(D.sims) ? D.sims : []);
const sceneOf = k => sims().find(x => x.id === k);
const simList = () => Object.values(SIMS).filter(x => x && x.id).sort((a, b) => String(b.startedAt || "").localeCompare(String(a.startedAt || "")));
const simActive = () => simList().find(x => x.state !== "done" && daysSince(x.updatedAt || x.startedAt) < 7);
const myTurns = x => (x.turns || []).filter(t => t.who === "me").length;
const saveSim = x => { x.updatedAt = nowIso(); SIMS[x.id] = x; return put("br.sim/" + x.id, x); };
const simDraft = id => "br.draft.sim." + id;

/* 근거 — 볼트 경로는 옵시디언으로, 영상은 그 시각으로 */
function srcLinks(list){
  const S = (D && D.sources) || {}, vault = S.vault || "";
  const L = (list || []).filter(x => x && x.t);
  if (!L.length) return "";
  return `<details class="more"><summary>근거 ${L.length}가지 — 영상 · 관계 위키</summary><ul class="small src">${L.map(x => {
    const href = x.url ? x.url : x.path && vault && !/에이전트 볼트/.test(x.path) ? "obsidian://open?vault=" + encodeURIComponent(vault) + "&file=" + encodeURIComponent(x.path.replace(/\.md$/, "")) : "";
    return `<li>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(x.t)}</a>` : esc(x.t)}${x.path ? `<span class="tiny muted"> · ${esc(x.path)}</span>` : ""}</li>`;
  }).join("")}</ul></details>`;
}

/* ── 장면 고르기 ── */
function simHome(){
  const a = simActive(), L = sims();
  if (!L.length) return `<div class="center card stack tight"><p class="lead">상황극 장면을 아직 못 받았어요</p><p class="sub">볼트 훈련 내용에 sims 가 들어가면 몇 초 안에 와요.</p></div>`;
  const stages = []; L.forEach(s => { if (!stages.includes(s.stage)) stages.push(s.stage); });
  const done = k => simList().filter(x => x.scene === k && x.state === "done").length;
  return `<div class="center stack">
    <section class="card stack tight"><span class="pill me">썸 · 연애 상황극</span><h2 class="lead">AI 상대와 4~6번 주고받아요</h2>
      <p class="sub">상대 역할은 끝까지 그 사람으로만 말하고, 코치는 따로 — 끝난 뒤 한 번 복기해요. 상대 반응은 연습용으로 만든 반응이에요(실제 사람 속마음 예측이 아니에요).</p>
      <p class="tiny muted">대화 모델: <b>${esc(aiPick().name)}</b> · <a href="#settings">바꾸기</a></p></section>
    ${a ? `<section class="card stack tight"><span class="pill doing">이어서 · ${esc(ago(a.updatedAt))}</span><h3 class="lead" style="font-size:16px">${esc((sceneOf(a.scene) || {}).title || "상황극")}</h3><a class="btn pri" href="#sim/${esc(a.scene)}/s/${esc(a.id)}">이어서 하기</a></section>` : ""}
    ${stages.map(st => `<section class="card" aria-label="${esc(st)}"><h2 class="sec-t">${esc(st)}</h2><div class="list">${L.filter(s => s.stage === st).map(s =>
      `<a class="li" href="#sim/${esc(s.id)}"><div class="tx"><b>${esc(s.title)}</b><span>${esc(s.goal || "")}${done(s.id) ? ` · ${done(s.id)}번 함` : ""}</span></div><span class="pill dash">${esc(s.kind === "chat" ? "카톡" : "대화")} ${esc(s.turns || 5)}턴</span></a>`).join("")}</div></section>`).join("")}
    <p class="tiny muted">상황극은 연습 기록으로 남고, 실전(실제 행동) 횟수에는 세지 않아요.</p></div>`;
}
function sceneCard(sc, open){
  const p = sc.partner || {};
  return `<div class="stack tight"><div class="situ"><small>장면 · ${esc(sc.stage || "")}</small><b>${esc(sc.title)}</b></div>
    <dl class="kv small"><dt>장소</dt><dd>${esc(sc.place || "")}</dd><dt>관계</dt><dd>${esc(sc.closeness || "")}</dd><dt>지금까지</dt><dd>${esc(sc.before || "")}</dd>
      <dt>상대 역할</dt><dd><b>${esc(p.name || "상대")}</b> — ${esc(p.about || "")}</dd><dt>연습할 것</dt><dd>${esc(sc.goal || "")}</dd></dl>
    ${open ? `<details class="more"><summary>코치가 볼 기준 ${(sc.criteria || []).length}가지</summary><ul class="small">${(sc.criteria || []).map(c => `<li>${esc(c)}</li>`).join("")}</ul></details>${srcLinks(sc.src)}` : ""}</div>`;
}
function simIntro(sc){
  const pickB = lsGet("br.simbranch." + sc.id, "");
  return `<div class="center stack"><a href="#sim" class="small">← 장면 목록</a>
    <section class="card stack tight">${sceneCard(sc, true)}
      <details class="more"><summary>상대 반응 방향 (기본: 무작위 · 끝난 뒤 알려 줘요)</summary>
        <div class="seg" role="radiogroup" aria-label="상대 반응 방향" data-simbranch="${esc(sc.id)}">${[["", "무작위"]].concat((sc.branches || []).map(b => [b.key, b.label])).map(([v, n]) => `<button type="button" role="radio" data-sbv="${esc(v)}" aria-checked="${pickB === v}" aria-pressed="${pickB === v}">${esc(n)}</button>`).join("")}</div>
        <p class="tiny muted">무작위면 어떤 반응이 올지 모르는 채로 해요 — 실제처럼. 특정 반응(예: 거절)을 연습하고 싶을 때만 골라요.</p></details>
      <p class="tiny muted">대화 모델: <b>${esc(aiPick().name)}</b> · ${esc(aiPick().note)} <a href="#settings">바꾸기</a></p></section>
    ${foot(`<button type="button" class="btn pri big" data-simstart="${esc(sc.id)}">시작 — ${esc((sc.partner || {}).name || "상대")}가 먼저 말해요</button>`)}</div>`;
}
function startSim(sc){
  const want = lsGet("br.simbranch." + sc.id, ""), B = sc.branches || [];
  const br = B.find(b => b.key === want) || B[Math.floor(Math.random() * B.length)] || { key: "", label: "", play: "" };
  const op = sc.opening || {};
  const x = { id: uid(), scene: sc.id, title: sc.title, stage: sc.stage, branch: br.key, chosen: !!want, pick: aiPick().key, state: "talk",
    turns: [{ who: "them", say: op.say || "", action: op.action || "", at: nowIso() }], coach: [], startedAt: nowIso(), ver: D.version || "", crit: ((D.simCoach || {}).version) || "" };
  SIMS[x.id] = x;
  location.replace("#sim/" + sc.id + "/s/" + x.id);   /* 주소 먼저 — 저장이 같은 호출 안에서 다시 그려도 장면이 또 안 생기게 (연습 시작과 같은 까닭) */
  saveSim(x);
}

/* ── 대화 화면 ── */
function simView(r){
  const x = SIMS[r.ssid], sc = x && sceneOf(x.scene);
  if (!x) return `<div class="center card stack tight"><p class="lead">이 상황극을 못 찾았어요</p><p class="sub">${LIVE.sim ? "지워졌거나 주소가 바뀌었어요." : "기록을 불러오는 중이에요…"}</p><a class="btn" href="#sim">장면 목록</a></div>`;
  if (!sc) return `<div class="center card stack tight"><p class="lead">이 장면의 훈련 내용을 못 찾았어요</p><p class="sub">볼트 훈련 내용에서 장면이 바뀌었을 수 있어요. 대화는 기록에 남아 있어요.</p><a class="btn" href="#log">기록 보기</a></div>`;
  const p = sc.partner || {}, n = myTurns(x), max = sc.turns || 5, run = SRUN[x.id];
  const bubbles = (x.turns || []).map(t => t.who === "me"
    ? `<div class="bub me"><small>나</small><p>${esc(t.say)}</p></div>`
    : `<div class="bub them"><small>${esc(p.name || "상대")} <span class="tiny muted">· 상대 역할</span></small>${t.action ? `<p class="act">(${esc(t.action)})</p>` : ""}<p>${esc(t.say)}</p>${t.used ? `<span class="tiny muted">${esc(t.used)}${t.secs != null ? " · " + esc(t.secs) + "초" : ""}</span>` : ""}</div>`).join("");
  const coachTips = (x.coach || []).map(c => `<div class="coachbox"><small>코치 · 잠깐 코칭 (상대는 못 들어요)</small><p>${esc(c.tip)}</p>${c.why ? `<p class="tiny muted">${esc(c.why)}${c.basis ? " · 근거: " + esc(c.basis) : ""}</p>` : ""}</div>`).join("");
  let mid = "", act = "";
  if (x.state === "wait") {
    const t0 = (run && run.t0) || Date.parse(x.askAt) || Date.now();
    mid = x.err ? simErr(x.err, x.raw, "data-simresend") : `<div class="plan" aria-live="polite"><div class="now"><span class="ic pulse">●</span>${esc(p.name || "상대")}가 답하는 중 <span class="num" data-elapsed="${t0}">0초째</span></div><p class="tiny muted">${esc((PREF && PREF.sim ? aiPick().name : aiPick().name))}</p></div>
      <p class="small" data-slow hidden style="color:var(--warn)">평소보다 오래 걸려요 — 기다리거나, 멈추고 다시 보내도 돼요(내 말은 저장돼 있어요).</p>`;
    act = x.err ? "" : foot(`<button type="button" class="btn big" data-simstop>멈춤 · 내 말 고치기</button>`);
  } else if (x.state === "coaching") {
    mid = x.err ? simErr(x.err, x.raw, "data-simcoach") : `<div class="plan"><div class="now"><span class="ic pulse">●</span>코치가 지금까지 대화를 읽는 중 <span class="num" data-elapsed="${(run && run.t0) || Date.parse(x.askAt) || Date.now()}">0초째</span></div></div>`;
    act = x.err ? foot(`<button type="button" class="btn" data-simback>대화로 돌아가기</button>`) : "";
  } else if (x.state === "ended" || x.state === "reviewing") {
    mid = `<div class="coachbox"><small>장면 끝</small><p>${x.endedBy === "them" ? esc(p.name || "상대") + "가 대화를 마무리했어요." : x.endedBy === "me" ? "내가 대화를 마쳤어요." : `${max}번 주고받아 장면이 끝났어요.`}</p></div>
      ${x.state === "reviewing" ? (x.err ? simErr(x.err, x.raw, "data-simreview") : `<div class="plan"><div class="now"><span class="ic pulse">●</span>코치가 복기 쓰는 중 <span class="num" data-elapsed="${(run && run.t0) || Date.parse(x.askAt) || Date.now()}">0초째</span></div></div>`) : ""}`;
    act = x.state === "ended" ? foot(`<button type="button" class="btn pri big" data-simreview>코치 복기 받기</button><button type="button" class="btn ghost" data-simskip>복기 없이 마치기</button>`) : "";
  } else if (x.state === "done") {
    mid = simReviewCard(x, sc);
    act = `<div class="btns"><a class="btn pri" href="#sim/${esc(sc.id)}">같은 장면 다시</a><a class="btn" href="#sim">다른 장면</a><a class="btn" href="#log/sim">기록 보기</a></div>`;
  } else {
    const left = max - n;
    act = foot(`<label class="lb" for="sim-in">내 말 <span class="tiny muted">· ${left > 0 ? `${left}번 더 말할 수 있어요` : "마지막"}</span></label>
      <textarea class="in" id="sim-in" data-draft="${simDraft(x.id)}" style="min-height:72px" placeholder="${sc.kind === "chat" ? "카톡 보내듯 짧게" : "소리 내어 말해 보고 그대로 적어요"}"></textarea>
      <div class="btns"><button type="button" class="btn pri" data-simsend>보내기</button><button type="button" class="btn" data-simcoach>잠깐 코칭</button><button type="button" class="btn ghost" data-simend>여기서 끝내기</button></div>`);
  }
  return `<div class="two"><div class="stack" style="max-width:720px;width:100%;margin:0 auto">
      <details class="more"><summary>장면 카드 — ${esc(sc.title)}</summary><div class="card">${sceneCard(sc, true)}</div></details>
      <div class="chat ${sc.kind === "chat" ? "kakao" : ""}" aria-label="대화" aria-live="polite">${bubbles}</div>${coachTips}${mid}${act}</div>
    <div class="side">${x.state === "done" ? "" : `<section class="card stack tight"><h2 class="sec-t">연습할 것</h2><p class="small">${esc(sc.goal || "")}</p><ul class="small">${(sc.criteria || []).map(c => `<li>${esc(c)}</li>`).join("")}</ul>${srcLinks(sc.src)}<p class="tiny muted">대화 모델 · ${esc(aiPick().name)}</p></section>`}</div></div>`;
}
const simErr = (msg, raw, again) => `<div class="err" role="alert"><b>! ${esc(msg)}</b><p class="small">지금까지 대화는 기록에 저장돼 있어요.</p><div class="btns"><button type="button" class="btn pri" ${again}>다시 보내기</button><a class="btn" href="#sim">나중에 이어서</a></div>${raw ? `<details class="more"><summary>자세히</summary><pre>${esc(raw)}</pre></details>` : ""}</div>`;
function simReviewCard(x, sc){
  const v = x.review, B = (sc.branches || []).find(b => b.key === x.branch);
  if (!v) return `<div class="coachbox"><small>마침</small><p>복기 없이 마쳤어요. 대화는 기록에 남았어요.</p>${B ? `<p class="tiny muted">이번 상대 반응 방향: ${esc(B.label)}</p>` : ""}</div>`;
  const row = (k, val, cls) => val ? `<div class="fb-row${cls ? " " + cls : ""}"><div class="fb-k">${k}</div><div class="fb-v">${val}</div></div>` : "";
  return `<section class="fb coachfb" aria-label="코치 복기"><div class="fb-row"><div class="fb-k">코치 복기</div><div class="fb-v tiny muted">상대 역할과 다른 목소리예요 · ${esc(x.reviewUsed || "")}</div></div>
    ${row("흐름", esc(v.flow))}${row("되는 부분", v.works ? esc(v.works) : `<span class="none">이번엔 짚을 근거가 없어요</span>`)}
    ${row("바꿀 한 가지", v.change ? esc(v.change) : "더 바꿀 점이 없어요", "change")}
    ${row("내 말투 대안", (v.alts || []).length ? `<div class="alt">${v.alts.map(a => `<span>${esc(a)}</span>`).join("")}</div>` : "")}
    ${row("상대 반응 방향", esc((B ? B.label + " — " : "") + (v.branch || "")))}
    ${row("다음에", esc(v.next))}${row("판단 한계", esc(v.limit), "limit")}</section>
    ${v.basis ? `<p class="tiny muted">본 기준 · 근거: ${esc(v.basis)} · ${esc(x.crit || "")}</p>` : ""}${srcLinks(sc.src)}`;
}

/* ── 맥에 묻기 (상대 역할 · 잠깐 코칭 · 복기) ── */
const lines = (x, sc) => (x.turns || []).map(t => (t.who === "me" ? "동욱" : ((sc.partner || {}).name || "상대")) + ": " + (t.action ? `(${t.action}) ` : "") + t.say).join("\n");
function sceneLines(sc){ const p = sc.partner || {};
  return [`장면: ${sc.title} (${sc.stage || ""}) · 형식: ${sc.kind === "chat" ? "카톡 메시지" : "얼굴 보고 하는 대화"}`, `장소: ${sc.place || ""} · 관계: ${sc.closeness || ""}`, `지금까지 있었던 일: ${sc.before || ""}`, `상대 역할: ${p.name || "상대"} — ${p.about || ""}`, `동욱이 연습하는 것: ${sc.goal || ""}`]; }
function partnerPrompt(x, sc){
  const C = D.simCoach || {}, B = (sc.branches || []).find(b => b.key === x.branch) || {}, n = myTurns(x), max = sc.turns || 5;
  return ["[큰바위 훈련기 — 상황극 상대 역할 " + x.id + "-t" + n + "-" + ((x.tries || 0) + 1) + "]", ...(C.partner || []).map(r => "- " + r), "",
    ...sceneLines(sc), `이번 반응 방향(동욱에게 말하지 말 것): ${B.label || "자연스럽게"} — ${B.play || ""}`, "",
    "[지금까지 대화 — 모두 기억하고 이어서]", lines(x, sc), "",
    n >= max ? `동욱이 정해진 ${max}번을 다 말했다. 이번 답으로 자연스럽게 마무리하고 end 를 true 로.` : `동욱의 ${n}번째 말까지 왔다(최대 ${max}번).`,
    `${(sc.partner || {}).name || "상대"}로서 다음 말만 JSON 하나로: {"say":"할 말","action":"짧은 행동 · 표정(없으면 빈 글)","end":false}`].join("\n");
}
function coachPrompt(x, sc){
  const C = D.simCoach || {};
  return ["[큰바위 훈련기 — 상황극 잠깐 코칭 " + x.id + "-c" + (x.coach || []).length + "]", ...(C.coach || []).map(r => "- " + r), "- 지금은 대화 도중이다. 다음 내 말에 쓸 한 가지만, 답을 대신 써 주지 말고 방향으로. 상대 반응 방향은 밝히지 않는다.", "",
    ...sceneLines(sc), "코치 기준: " + (sc.criteria || []).join(" / "), "", "[지금까지 대화]", lines(x, sc), "",
    'JSON 하나만: {"tip":"다음 말에서 해 볼 한 가지(한 문장)","why":"지금 대화의 어느 부분 때문인지 한 줄","basis":"쓴 기준 · 근거 이름(없으면 빈 글)"}'].join("\n");
}
function reviewPrompt(x, sc){
  const C = D.simCoach || {}, B = (sc.branches || []).find(b => b.key === x.branch) || {};
  return ["[큰바위 훈련기 — 상황극 복기 " + x.id + "-v" + ((x.rtries || 0) + 1) + "]", ...(C.coach || []).map(r => "- " + r), "",
    ...sceneLines(sc), "코치 기준: " + (sc.criteria || []).join(" / "), "근거로 쓸 수 있는 것: " + (sc.src || []).map(s => s.t).join(" / "),
    `이번 상대 반응 방향(이제 밝혀도 됨): ${B.label || ""} — ${B.play || ""}`, x.endedBy === "me" ? "동욱이 스스로 대화를 마쳤다." : x.endedBy === "them" ? "상대가 대화를 마무리했다." : "정해진 턴을 다 썼다.",
    (x.coach || []).length ? "도중에 받은 잠깐 코칭: " + x.coach.map(c => c.tip).join(" / ") : "", "", "[대화 전체]", lines(x, sc), "",
    '아래 모양의 JSON 하나만(한국어, 칸마다 1~2문장): {"flow":"대화 흐름 요약","works":"근거 있을 때만, 없으면 빈 글","change":"바꿀 한 가지, 없으면 빈 글","alts":["동욱 말투 대안 1","대안 2(선택)"],"branch":"이번 상대 반응 방향을 동욱이 어떻게 받았나","next":"다음에 해 볼 것 한 줄","limit":"판단 한계 한 줄","basis":"쓴 기준 · 근거 이름"}'
  ].filter(s => s !== "").join("\n");
}
const pinOpts = () => { const pk = aiPick(); return pk.pin ? { pin: pk.pin } : {}; };
function rememberUsed(m){ if (!m || !m.used) return; PREF = Object.assign({}, PREF || {}, { used: m.used, secs: m.secs, usedAt: nowIso() }); put("br.pref/ai", PREF); }
function simAsk(id, start, clean, done, fail){
  const ctl = new AbortController(); SRUN[id] = { t0: Date.now(), ctl };
  const mine = () => SRUN[id] && SRUN[id].ctl === ctl;
  let meta = null;
  return Promise.resolve().then(() => start(ctl.signal, m => { meta = m; }))
    .then(clean).then(v => { const c = SIMS[id]; if (c && mine()) done(c, v, meta || {}); }, e => { const c = SIMS[id]; if (c && mine()) fail(c, e); })
    .catch(e => { console.error(e); const c = SIMS[id]; if (c && mine()) { try { fail(c, e); } catch (z) {} } })
    .finally(() => { if (mine()) delete SRUN[id]; if (meta) rememberUsed(meta); safeRender(); });
}
const cleanSay = v => { v = parseJson(v); const r = { say: str(v.say), action: str(v.action), end: v.end === true }; if (!r.say) { const e = new Error("형식"); e.code = "invalid_json"; e.text = JSON.stringify(v); throw e; } return r; };
const cleanTip = v => { v = parseJson(v); const r = { tip: str(v.tip), why: str(v.why), basis: str(v.basis) }; if (!r.tip) { const e = new Error("형식"); e.code = "invalid_json"; e.text = JSON.stringify(v); throw e; } return r; };
const cleanReview = v => { v = parseJson(v); const r = { flow: str(v.flow), works: str(v.works), change: str(v.change), alts: (Array.isArray(v.alts) ? v.alts : []).map(str).filter(Boolean).slice(0, 2), branch: str(v.branch), next: str(v.next), limit: str(v.limit), basis: str(v.basis) };
  if (!r.flow) { const e = new Error("형식"); e.code = "invalid_json"; e.text = JSON.stringify(v); throw e; } return r; };
const simErrMsg = e => e && e.code === "invalid_json" ? "답이 정해진 형식이 아니에요" : errMsg(e);

/* 상대에게 다음 말 받기 — 내 말은 먼저 기록에 */
function askPartner(x){
  const sc = sceneOf(x.scene); if (!sc || SRUN[x.id]) return;
  x.state = "wait"; x.err = ""; x.raw = ""; x.rid = ""; x.kind = "say"; x.askAt = nowIso(); x.tries = (x.tries || 0) + 1;
  saveSim(x); render();
  if (!sampleApi) { x.err = "맥 연결을 아직 준비하는 중이에요"; saveSim(x); render(); return; }
  simAsk(x.id, (signal, meta) => sampleApi.json(partnerPrompt(x, sc), Object.assign({ model: "sonnet", signal, onMeta: meta, onId: id => { const c = SIMS[x.id]; if (c) { c.rid = id; saveSim(c); } } }, pinOpts())), cleanSay,
    (c, v, m) => { gotSay(c, sc, v, m); }, (c, e) => simFail(c, e, "say"));
}
function gotSay(c, sc, v, m){
  c.turns = (c.turns || []).concat([{ who: "them", say: v.say, action: v.action, at: nowIso(), used: m.used || "", secs: m.secs }]);
  c.rid = ""; c.err = ""; c.raw = "";
  if (v.end || myTurns(c) >= (sc.turns || 5)) { c.state = "ended"; c.endedBy = v.end ? "them" : "turns"; } else c.state = "talk";
  saveSim(c);
}
function simFail(c, e, kind){
  if (e && e.code === "cancelled") {
    if (kind === "say") { const last = (c.turns || []).slice(-1)[0]; if (last && last.who === "me") { c.turns.pop(); lsPut(simDraft(c.id), last.say); } c.state = "talk"; }
    else if (kind === "coach") c.state = "talk";
    else c.state = "ended";
    c.err = ""; c.rid = "";
  } else { c.err = simErrMsg(e); c.raw = rawOf(e); c.rid = ""; }
  saveSim(c);
}
function sendSay(x){
  if (SRUN[x.id]) return;
  const ta = document.getElementById("sim-in"), text = ta ? ta.value.trim() : "";
  if (!text) { toast("한 줄이라도 써 주세요"); if (ta) ta.focus(); return; }
  x.turns = (x.turns || []).concat([{ who: "me", say: text, at: nowIso() }]);
  try { localStorage.removeItem(simDraft(x.id)); } catch (e) {}
  askPartner(x);
}
function askCoach(x){
  const sc = sceneOf(x.scene); if (!sc || SRUN[x.id]) return;
  const ta = document.getElementById("sim-in"); if (ta) lsPut(simDraft(x.id), ta.value);
  x.state = "coaching"; x.err = ""; x.raw = ""; x.rid = ""; x.kind = "coach"; x.askAt = nowIso();
  saveSim(x); render();
  if (!sampleApi) { x.err = "맥 연결을 아직 준비하는 중이에요"; saveSim(x); render(); return; }
  simAsk(x.id, (signal, meta) => sampleApi.json(coachPrompt(x, sc), Object.assign({ model: "sonnet", signal, onMeta: meta, onId: id => { const c = SIMS[x.id]; if (c) { c.rid = id; saveSim(c); } } }, pinOpts())), cleanTip,
    (c, v) => { c.coach = (c.coach || []).concat([Object.assign(v, { at: nowIso(), after: myTurns(c) })]); c.state = "talk"; c.rid = ""; c.err = ""; saveSim(c); }, (c, e) => simFail(c, e, "coach"));
}
function askReview(x){
  const sc = sceneOf(x.scene); if (!sc || SRUN[x.id]) return;
  x.state = "reviewing"; x.err = ""; x.raw = ""; x.rid = ""; x.kind = "review"; x.askAt = nowIso(); x.rtries = (x.rtries || 0) + 1;
  saveSim(x); render();
  if (!sampleApi) { x.err = "맥 연결을 아직 준비하는 중이에요"; saveSim(x); render(); return; }
  simAsk(x.id, (signal, meta) => sampleApi.json(reviewPrompt(x, sc), Object.assign({ model: "sonnet", signal, onMeta: meta, onId: id => { const c = SIMS[x.id]; if (c) { c.rid = id; saveSim(c); } } }, pinOpts())), cleanReview,
    (c, v, m) => { c.review = v; c.reviewUsed = m.used || ""; simDone(c); }, (c, e) => simFail(c, e, "review"));
}
function simDone(x){
  x.state = "done"; x.doneAt = nowIso(); x.rid = ""; x.err = "";
  saveSim(x);
  const mine = (x.turns || []).filter(t => t.who === "me").map(t => t.say);
  logLine("sm-" + x.id, { kind: "sim", skill: "sim", skillName: x.stage || "상황극", situ: x.title || "", first: mine.join(" / "), retry: x.review ? x.review.flow : "복기 없이 마침",
    change: x.review ? x.review.change : "", next: x.review ? x.review.next : "", model: x.reviewUsed || "", help: [] });
  try { localStorage.removeItem(simDraft(x.id)); } catch (e) {}
}
/* 다시 붙기 — 화면을 닫았다 열었거나 다른 기기에서. 새로 보내지 않고 같은 요청 번호의 답을 받는다 (연습 BR_RESUME 와 같은 방식) */
let simResumeT = 0;
window.BR_SIM_RESUME = function (){
  if (!sampleApi || !sampleApi.watch) return;
  let soonest = Infinity;
  Object.values(SIMS).forEach(x => {
    const kind = x.state === "wait" ? "say" : x.state === "coaching" ? "coach" : x.state === "reviewing" ? "review" : "";
    if (!kind || SRUN[x.id] || x.err) return;
    const sc = sceneOf(x.scene); if (!sc) return;
    if (!x.rid) {
      const age = (Date.now() - (Date.parse(x.askAt) || 0)) / 1000;
      if (age >= RID_WAIT) { x.err = "맥에 닿지 않았어요 — 다시 보내 주세요"; saveSim(x); safeRender(); } else soonest = Math.min(soonest, RID_WAIT - age);
      return;
    }
    const rid = x.rid; if (SRESUMED[rid]) return; SRESUMED[rid] = 1;
    const clean = kind === "say" ? cleanSay : kind === "coach" ? cleanTip : cleanReview;
    simAsk(x.id, (signal, meta) => sampleApi.watch(rid, { signal, onMeta: meta }).then(v => v && typeof v === "object" && "text" in v ? v.text : v), clean,
      (c, v, m) => { if (c.rid !== rid) return;
        if (kind === "say") gotSay(c, sc, v, m);
        else if (kind === "coach") { c.coach = (c.coach || []).concat([Object.assign(v, { at: nowIso(), after: myTurns(c) })]); c.state = "talk"; c.rid = ""; saveSim(c); }
        else { c.review = v; c.reviewUsed = m.used || ""; simDone(c); } },
      (c, e) => { if (c.rid !== rid) return; simFail(c, e, kind); });
    if (SRUN[x.id]) SRUN[x.id].t0 = Date.parse(x.askAt) || Date.now();
  });
  clearTimeout(simResumeT);
  if (soonest < Infinity) simResumeT = setTimeout(window.BR_SIM_RESUME, Math.ceil(soonest * 1000) + 500);
};

/* ── 설정: 상황극 대화 모델 ── */
function aiSettings(){
  const cur = aiPick();
  return `<section class="card stack tight" aria-labelledby="ai-t"><h2 class="sec-t" id="ai-t">상황극 대화 모델</h2>
    <p class="small">맥락을 잇는 대화라 똑똑한 모델이 중요해요. 여기서 고른 모델은 <b>상황극(상대 역할 · 잠깐 코칭 · 복기)</b>에만 쓰이고, 앱 · 다른 앱의 AI 설정은 그대로예요.</p>
    <div class="stack tight" role="radiogroup" aria-label="상황극 대화 모델">${AI_PICKS.map(x => `<button type="button" class="btn pickrow" role="radio" data-aipick="${esc(x.key)}" aria-checked="${x.key === cur.key}" style="justify-content:flex-start;text-align:left;white-space:normal;${x.key === cur.key ? "border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)" : ""}"><span>${x.key === cur.key ? "● " : "○ "}<b>${esc(x.name)}</b><br><span class="tiny muted">${esc(x.note)}</span></span></button>`).join("")}</div>
    <p class="tiny muted">사용량: 한 장면은 보통 상대 답 4~6번 + 복기 1번 = 맥에 5~7번 물어요. GPT 는 맥의 Codex(ChatGPT 구독 로그인)로, Claude 는 맥의 Claude Code(구독)로 답해요 — API 요금이 따로 나가지 않아요. 대신 그 구독의 사용 한도를 써요. 한도가 빠듯한 주에는 「보통」으로 낮춰요.</p>
    ${PREF && PREF.used ? `<p class="tiny">최근 실제 사용 · <b>${esc(PREF.used)}</b>${PREF.secs != null ? " · " + esc(PREF.secs) + "초" : ""} · ${esc(ago(PREF.usedAt))}</p>` : `<p class="tiny muted">아직 상황극을 안 해서 실제 사용 기록이 없어요.</p>`}</section>`;
}
function pickAi(key){
  if (!AI_PICKS.some(x => x.key === key)) return;
  if (!LIVE.pref) { toast("설정을 아직 못 읽었어요 — 잠깐 뒤 다시 눌러 주세요"); return; }
  PREF = Object.assign({}, PREF || {}, { sim: key }); put("br.pref/ai", PREF); toast("상황극 모델 — " + aiPick().name); render();
}

window.BR_SIM_CLICK = function (e, t){
  const sv = t.closest("[data-simbranch] [data-sbv]"); if (sv) { const k = sv.closest("[data-simbranch]").dataset.simbranch; lsPut("br.simbranch." + k, sv.dataset.sbv); render(); return true; }
  const st = t.closest("[data-simstart]"); if (st) { const sc = sceneOf(st.dataset.simstart); if (sc) startSim(sc); return true; }
  const ap = t.closest("[data-aipick]"); if (ap) { pickAi(ap.dataset.aipick); return true; }
  const r = route(), x = r.ssid && SIMS[r.ssid]; if (!x) return false;
  if (t.closest("[data-simsend]")) { sendSay(x); return true; }
  if (t.closest("[data-simresend]")) { askPartner(x); return true; }
  if (t.closest("[data-simcoach]")) { askCoach(x); return true; }
  if (t.closest("[data-simback]")) { x.state = "talk"; x.err = ""; saveSim(x); render(); return true; }
  if (t.closest("[data-simstop]")) { const R = SRUN[x.id]; if (R) R.ctl.abort(); else { simFail(x, { code: "cancelled" }, "say"); render(); } return true; }
  if (t.closest("[data-simend]")) { if (myTurns(x) < 1) { toast("한 번은 말해 보고 끝내요 — 아니면 장면 목록으로 돌아가도 돼요"); return true; } x.state = "ended"; x.endedBy = "me"; saveSim(x); render(); return true; }
  if (t.closest("[data-simreview]")) { askReview(x); return true; }
  if (t.closest("[data-simskip]")) { simDone(x); toast("마쳤어요 — 기록에 상황극으로 남았어요"); render(); return true; }
  return false;
};
