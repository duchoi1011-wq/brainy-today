/* ── 「광고」 탭 — 앱을 열면 첫 화면 (build.py 가 ads.html 에 끼움 · 2026-12-29 「어떤 광고를 어떤 아이디로 진행하는지 누르면 바로 보이게」) ──
   사업 카드 → 매체 줄(상태 · 로그인 아이디) → 누르면 그 자리에서 펼침: 로그인 · 지금 광고 · 진행 방식 · 실습 단계.
   아이디 · 계정 이름은 정본 hub.logins 와 channels.<매체>.login 에서만 읽는다 — 공개 저장소라 코드에는 적지 않는다. 비밀번호는 어디에도 두지 않는다.
   「▶ 바로 진행」은 광고 실습의 그 과를 열고 바로 시작한다(표시 한 장을 이 창에만 남김 → ad.html adFromAds). 주소: #ads · #ads/<브랜드> · #ads/<브랜드>/<매체> */
const LOGINS = () => (D && D.hub.logins) || {};
const chConf = (b, ch) => (b.channels || {})[ch] || {};
const myKey = (b, ch) => b.id + "/" + ch;
const adBrands = list => list.filter(b => b.plan);
const loginOf = (b, ch) => LOGINS()[chConf(b, ch).login] || null;
const critOf = t => { const K = t.crit || []; return K.length ? `${K.filter(k => k.done).length}/${K.length}` : ""; };
const INSPECT = { APPROVED: "승인", UNDER_REVIEW: "심사 중" };
function siteLine(b, ch){
  const site = chConf(b, ch).site; if (!site) return "";
  const L = NV().sites; if (!Array.isArray(L)) return `${site} 심사 상태를 못 받았어요`;
  const s = L.find(x => String(x.url || "").includes(site)); if (!s) return `${site} 아직 등록 안 됨`;
  const p = INSPECT[s.pc] || "승인 전", m = INSPECT[s.mobile] || "승인 전";
  return `${site} ${p === m ? p : `PC ${p} · 모바일 ${m}`}`;
}
/* 매체 한 줄의 지금 — 막힌 광고는 「집행 중」이라 하지 않는다 */
function myState(b, ch, blocks){
  const st = chState(b, ch), conf = chConf(b, ch), L = ch === "naver" ? campsOf(b) : [], on = L.filter(c => c.on);
  const B = blocks.filter(x => x.ch === ch);
  if (B.length) return { k: "bad", t: "⛔ 멈춤", sub: `켜 둔 광고 ${on.length}개가 안 나가요 · ${B[0].name} ${B[0].val}`, block: B };
  if (ch === "naver" && L.length) return { k: st.k, t: st.t, sub: `켜 둔 광고 ${on.length}개 · 꺼 둔 광고 ${L.length - on.length}개` };
  return { k: st.k, t: st.t, sub: siteLine(b, ch) || conf.now || (st.k === "none" ? "광고를 하지 않아요" : "켠 광고가 없어요") };
}
function loginBox(b, ch){
  const l = loginOf(b, ch), note = chConf(b, ch).loginNote;
  if (!l) return `<p class="small muted">${chState(b, ch).k === "none" ? "이 매체는 광고를 하지 않아 로그인할 곳이 없어요." : "로그인 아이디가 아직 기록되지 않았어요."}</p>`;
  return `<div class="login"><p class="lid"><b>${esc(l.id)}</b><button type="button" class="btn sm" data-copy="${esc(l.id)}" aria-label="아이디 ${esc(l.id)} 복사">복사</button></p>
    <p class="small muted">${esc(l.how)}${l.account ? " · " + esc(l.account) : ""}</p>
    ${note ? `<p class="small">${esc(note)}</p>` : ""}${l.note ? `<p class="small muted">${esc(l.note)}</p>` : ""}
    <div class="btns act"><a class="btn sm" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.site)} 열기 ↗</a></div>
    ${l.seen ? `<p class="lseen">${esc(l.seen)}에 로그인된 화면에서 확인 · 비밀번호는 저장하지 않아요</p>` : ""}</div>`;
}
const campLine = c => `<li><b>${esc(c.name)}</b><span>${c.on ? "켬" : "끔"}${c.budget ? ` · 하루 ${won(c.budget)}원` : ""} · 7일 노출 ${won(c.s7.imp)} · 클릭 ${won(c.s7.clk)} · 광고비 ${won(c.s7.cost)}원</span></li>`;
function adsBox(b, ch, st){
  const L = ch === "naver" ? campsOf(b) : [], on = L.filter(c => c.on), off = L.filter(c => !c.on);
  const fix = (st.block || []).find(x => x.link);
  return (on.length ? `<ul class="camps">${on.map(campLine).join("")}</ul>` : `<p class="small">켠 광고가 없어요.${L.length ? "" : ` <span class="muted">${esc(siteLine(b, ch) || chConf(b, ch).now || "")}</span>`}</p>`) +
    (st.block ? `<p class="small warnline">${esc(st.block.map(x => `${x.name} ${x.val}`).join(" · "))}</p>` : "") +
    (fix || on.length ? `<div class="btns act">${fix ? `<a class="btn danger sm" href="${esc(fix.link.href)}" target="_blank" rel="noopener">${esc(fix.link.label)}</a>` : ""}${on.length ? `<button type="button" class="btn sm" data-goctl="${esc(b.id)}" data-gf="">입찰 · 예산 바꾸기</button>` : ""}</div>` : "") +
    (off.length ? `<details class="fold offs"><summary><span class="small">꺼 둔 광고 ${off.length}개</span></summary><ul class="camps">${off.map(campLine).join("")}</ul></details>` : "");
}
const bookHref = t => `../ad/#book/${encodeURIComponent(t.id)}`;
/* 실습 대화의 지금 — ask: 내 답(정할 것 · 승인)을 기다림 · run: 도는 중. 판정은 광고 실습(work-talk.js state)과 같은 차례. wk-<과>-<방> 은 그 과에서 연 업무 대화 */
let TALK = {};
function turnOf(v){
  const L = v && Array.isArray(v.turns) ? v.turns : [], i = L.map(x => x.role).lastIndexOf("user"); if (i < 0) return "";
  const a = L.slice(i + 1).find(x => x.role === "assistant"); if (!a || a.err) return "";
  if (a.wait) return a.rid && Date.now() - Date.parse(a.at) < 864e5 ? "run" : "";
  const text = String(a.content || ""), m = /```report\s*\n([\s\S]*?)\n?```/.exec(text); let r = null; try { r = m && JSON.parse(m[1]); } catch (e) {}
  return /```approve\s*\n/.test(text) || (r && Array.isArray(r.decide) && r.decide.some(d => d && d.q)) ? "ask" : "";
}
function talkOf(t){
  const pre = "wk-" + t.id + "-", L = Object.keys(TALK).filter(k => k === t.id || (k.startsWith(pre) && /^[a-z]{3,5}$/.test(k.slice(pre.length)))).sort((p, q) => (q === t.id) - (p === t.id)).map(k => ({ k: turnOf(TALK[k]), room: k === t.id ? "" : k.slice(pre.length) }));
  return L.find(x => x.k === "ask") || L.find(x => x.k === "run") || { k: "", room: "" };
}
const talkHref = t => bookHref(t) + (talkOf(t).room ? "/wk/" + talkOf(t).room : "");   // 업무방에서 물은 것은 그 방으로
const goBtn = (t, cls) => talkOf(t).k ? `<a class="btn ${cls}" href="${talkHref(t)}" aria-label="${esc(taskName(t))} ${talkOf(t).k === "ask" ? "답하기" : "진행 보기"}">${talkOf(t).k === "ask" ? "✋ 답하기" : "진행 보기"}</a>` : `<button type="button" class="btn ${cls}" data-lesson="${esc(t.id)}" aria-label="${esc(taskName(t))} 바로 진행">▶ 바로 진행</button>`;
/* 공통 준비가 남으면 아직 시작 안 한 매체 과는 열어 보기만 — 광고 실습의 순서(공통 기반 → 매체)와 같다 */
function lessonLine(t, locked){
  const n = critOf(t), tk = talkOf(t).k, run = tk || (t.status !== "완료" && t.status !== "보류" && !(locked && t.status !== "진행"));
  return `<li><div><b>${esc(taskName(t))}</b><span>${tk === "ask" ? "✋ 내 답을 기다려요 · " : tk === "run" ? "🤖 하는 중 · " : ""}${esc(t.status || "할일")}${n ? ` · 완료 기준 ${n}` : ""}${locked && t.status === "할일" ? " · 공통 준비 뒤에" : ""}</span></div>${run ? goBtn(t, "sm") : `<a class="btn sm" href="${bookHref(t)}" aria-label="${esc(taskName(t))} 열기">열기</a>`}</li>`;
}
function chanRow(b, ch, blocks, locked){
  const st = myState(b, ch, blocks), l = loginOf(b, ch), conf = chConf(b, ch), key = myKey(b, ch), open = S.op === key;
  const T = (conf.tasks || []).map(taskBy).filter(Boolean);
  return `<div class="chan${open ? " open" : ""}" id="my-${esc(b.id)}-${esc(ch)}"><button type="button" class="row ${st.k}" data-op="${esc(key)}" aria-expanded="${open}">
      <span class="ct"><b>${esc(((D.hub.channels[ch]) || {}).full || chName(ch))}</b>${l ? `<span class="who">👤 ${esc(l.id)}</span>` : ""}<span>${esc(st.sub)}</span></span>
      <span class="tags">${stPill(st)}<span class="opn">${open ? "접기 ▴" : "보기 ▾"}</span></span></button>
    ${open ? `<div class="chbody"><h4>로그인 아이디</h4>${loginBox(b, ch)}<h4>지금 광고</h4>${adsBox(b, ch, st)}<h4>진행 방식</h4><p class="small">${esc(conf.plan || "아직 정한 방식이 없어요.")}</p>${T.length ? `<h4>실습 단계</h4><ul class="lessons">${T.map(t => lessonLine(t, locked)).join("")}</ul>` : ""}</div>` : ""}</div>`;
}
function brandCard(b, all){
  const blocks = all.filter(x => x.b.id === b.id && isBlock(x)), base = baseTasks(b), left = base.filter(t => t.status !== "완료");
  const next = left.find(t => t.status === "진행") || left.find(t => t.status !== "보류") || chOrder().map(ch => nextTask(b, ch)).find(Boolean) || null;
  const s = b.store ? LOGINS().store : null, n = next ? critOf(next) : "";
  return `<section class="card mybrand" aria-label="${esc(b.name)}"><div class="mh"><h3>${esc(b.product || b.name)}</h3><p class="small muted">${esc(b.name)} · 목표 ${esc(b.goal)}</p></div>
    <div class="chans">${chOrder().map(ch => chanRow(b, ch, blocks, left.length > 0)).join("")}</div>
    ${s ? `<details class="fold storelog"${S.storeOpen ? " open" : ""}><summary><span class="small">주문 보는 곳 · ${esc(s.site)}<br><b class="who">👤 ${esc(s.id)}</b></span></summary><p class="small muted">${esc(s.how)}${s.account ? " · " + esc(s.account) : ""}</p><div class="btns act"><button type="button" class="btn sm" data-copy="${esc(s.id)}">아이디 복사</button><a class="btn sm" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.site)} 열기 ↗</a></div></details>` : ""}
    ${next ? `<div class="nextdo"><div><span class="small muted">다음 할 일${n ? ` · 완료 기준 ${n}` : ""}</span><b>${esc(taskName(next))}</b></div>${goBtn(next, "primary")}</div>` : AD ? `<p class="small muted nextdo">남은 실습이 없거나 모두 보류예요. <a href="../ad/">광고 실습에서 보기</a></p>` : ""}</section>`;
}
/* 기다리는 일 전부 — 막힌 광고 · 진행 중인 실습 · 아직 안 한 실습을 사업 가리지 않고 한 목록에 (2026-12-29 「전반적으로 열린 기다리는 태스크가 보이게」) */
function openCard(list, all){
  const blocks = all.filter(isBlock).filter((x, i, L) => L.findIndex(y => y.b.id === x.b.id && y.ch === x.ch) === i), seen = new Set(), T = [];
  list.forEach(b => { const base = baseTasks(b), locked = base.some(t => t.status !== "완료");
    [[base, false], ...chOrder().map(ch => [(chConf(b, ch).tasks || []).map(taskBy).filter(Boolean), locked])].forEach(([L, lk]) => L.forEach(t => { if (seen.has(t.id) || ((t.status === "완료" || t.status === "보류") && !talkOf(t).k)) return; seen.add(t.id); T.push([t, lk]); })); });
  const act = x => talkOf(x[0]).k || x[0].status === "진행", rank = x => talkOf(x[0]).k === "ask" ? 0 : 1, run = T.filter(act).sort((p, q) => rank(p) - rank(q)), todo = T.filter(x => !act(x)), n = blocks.length + run.length;
  if (!n && !todo.length) return "";
  return `<section class="card opencard" aria-label="기다리는 일"><h3>기다리는 일 · ${n + todo.length}</h3><ul class="lessons">
    ${blocks.map(x => `<li><div><b>✋ ${esc(x.b.product || x.b.name)} · ${esc(chName(x.ch))} 광고 멈춤</b><span>${esc(x.name)} ${esc(x.val)}</span></div>${x.link ? `<a class="btn sm" href="${esc(x.link.href)}" target="_blank" rel="noopener">${esc(x.link.label)}</a>` : `<button type="button" class="btn sm" data-op="${esc(myKey(x.b, x.ch))}">보기</button>`}</li>`).join("")}
    ${run.map(([t, lk]) => lessonLine(t, lk)).join("")}</ul>
    ${todo.length ? `<details class="fold"${S.todoOpen ? " open" : ""} data-todo><summary><span class="small">아직 시작 안 한 실습 ${todo.length}개</span></summary><ul class="lessons">${todo.map(([t, lk]) => lessonLine(t, lk)).join("")}</ul></details>` : ""}</section>`;
}
function renderMy(){
  const list = adBrands(selBrands());
  if (!list.length) return `<section class="card"><p class="empty">이 브랜드는 아직 광고 계획이 없어요.</p><div class="btns"><button type="button" class="btn" data-brand="all">진행하는 광고 모두 보기</button></div></section>`;
  const all = checksOf(list), rest = S.bid === "all" ? brands().filter(b => !b.plan) : [];
  return openCard(list, all) + list.map(b => brandCard(b, all)).join("") + (rest.length ? `<p class="small muted" style="text-align:center">광고 계획이 없는 브랜드: ${esc(rest.map(b => b.short || b.name).join(" · "))}</p>` : "");
}
/* 주소 #ads/<브랜드>/<매체> → 고른 브랜드 · 펼친 줄. 없는 이름이면 그냥 첫 화면 */
function myRoute(){
  const [v, bid, ch] = (location.hash || "#ads").slice(1).split("/"); if (v !== "ads" || !D || !bid) return;
  const b = brands().find(x => x.id === bid); if (!b) return;
  if (!ch) { S.bid = b.id; lsPut("ah.bid", b.id); return; }
  if (S.bid !== "all" && S.bid !== b.id) { S.bid = b.id; lsPut("ah.bid", b.id); }
  S.op = chOrder().includes(ch) ? myKey(b, ch) : "";
}
function myToggle(key){
  S.op = S.op === key ? "" : key;
  history.replaceState(history.state, "", S.op ? "#ads/" + S.op : "#ads");
  render();
  const e = document.querySelector(`[data-op="${CSS.escape(key)}"]`); if (e) e.focus({ preventScroll: true });   // 다시 그려도 누른 줄에 키보드 자리가 남게
}
function goLesson(id){
  try { sessionStorage.setItem("ad.go", JSON.stringify({ id, at: Date.now() })); } catch (e) {}   // 못 남기면 과만 열린다
  location.href = `../ad/#book/${encodeURIComponent(id)}`;
}
function copyId(text){
  const no = () => toast("복사하지 못했어요. 아이디를 길게 눌러 복사해 주세요.");
  if (!navigator.clipboard) return no();
  navigator.clipboard.writeText(text).then(() => toast("아이디를 복사했어요."), no);
}
