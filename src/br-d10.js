/* 🗣 오늘 직접 훈련 10개 (2026-12-27 · 큰바위 쪽 화면 · 저장 — 세기는 br-daily.js BRDAY 한 곳).
   · #<v>/d10            다음 문제를 골라 그 상황 「바로 답하기」로 연다(★ 상황 → 오늘 추천 기술의 안 푼 문제 → 덜 한 상황, 오늘 이미 센 상황은 뺌).
     #<v>/d10/<상황>/<기술> 그 상황으로 바로(홈의 ★ 칩). 둘 다 이 탭에 「오늘 10개 진행 중」 표시(sessionStorage br.d10)를 남긴다.
   · 진행 띠(d10Strip) — 표시가 있을 때만 상황 화면 · 연습 화면 맨 위: n/10 · 다음 문제 › · ☆(연습 화면).
   · 요약 br.day/main(BRDAY.summary) — 서버 기록(br.play · ★)과 상황 자료를 읽은 뒤, 바뀔 때만 올린다. Brainy 홈 오늘 루틴이 읽기만 한다. */
const D10K = "br.d10", D10SENT = "br.d10sent";
const d10On = () => { try { return sessionStorage.getItem(D10K) === "1"; } catch (e) { return false; } };
const d10Now = () => BRDAY.count(PLAYS, dayKey());
const d10Ok = (x, w) => !!x && !x.der && !!x.opening && (!w || sitFits(x, w)) && sitRubric(x, chanOf(x.category), w).length > 0;
function d10Pick(){
  const done = new Set(d10Now().sits), skip = [...done], ids = (FAV && FAV.ids) || {};
  const favs = Object.keys(ids).filter(k => k.indexOf("sit:") === 0).sort((a, b) => String(ids[b]).localeCompare(String(ids[a])));
  for (const k of favs) { const [s, w0] = k.slice(4).split("/"), x = sitOf(s), w = w0 && wikiOf(w0) ? w0 : ""; if (x && !done.has(x.id) && d10Ok(x, w)) return { x, w }; }
  const tp = todayPick(), tw = tp && tp.w && tp.w.id;
  if (tw) { const x = techPick(tw, "check", skip) || techPick(tw, "write", skip); if (x && !done.has(x.id)) return { x, w: tw }; }
  const L = sitAll().filter(x => !done.has(x.id) && d10Ok(x, ""));
  return L.length ? { x: least(L), w: "" } : null;
}
function d10View(v, r){
  try { sessionStorage.setItem(D10K, "1"); } catch (e) {}
  if (!sitAll().length || !LIVE.play || !LIVE.fav) return `<div class="center card stack tight"><p class="lead">${sitAll().length ? "오늘 답한 기록을" : "상황 자료를"} 불러오는 중이에요…</p><p class="sub">받으면 바로 다음 문제를 열어요 — 오늘 답한 상황은 빼고 골라요.</p></div>`;   /* 서버 기록을 읽기 전에 고르면 오늘 푼 상황이 또 나온다 */
  let t = null;
  if (r.sit) { const x = sitOf(r.sit); if (x) t = { x, w: r.sw && wikiOf(r.sw) ? r.sw : "" }; }
  if (!t) t = d10Pick();
  if (!t) return `<div class="center card stack tight"><p class="lead">오늘 새로 고를 상황이 없어요</p><p class="sub">답한 상황을 다시 풀거나 목록에서 골라요.</p><div class="btns"><a class="btn pri" href="#${v}/lib">상황 목록</a><a class="btn" href="#${v}/fav">★ 내 것</a></div></div>`;
  const h = "#" + v + "/sit/" + encodeURIComponent(t.x.id) + (t.w ? "/" + encodeURIComponent(t.w) : "");
  setTimeout(() => { if (/^#[ab]\/d10(\/|$)/.test(location.hash)) location.replace(h); }, 0);   /* 주소를 바꿔 끼운다 — 뒤로 가기에 d10 이 남아 다시 튕기지 않게 */
  return `<div class="center card stack tight"><p class="sub">다음 문제 「${esc(t.x.title)}」를 여는 중…</p><a class="btn pri" href="${h}">열기</a></div>`;
}
/* 진행 띠 — sid · wid 는 지금 화면의 상황 · 기술(연습 화면이면 ☆ 도 같이) */
function d10Strip(v, sid, wid, star){
  if (!d10On()) return "";
  const c = d10Now(), full = c.n >= c.goal, x = star && sid ? sitOf(sid) : null, fw = wid || (x && (x.skills || []).find(wikiOf)) || "";
  return `<section class="card d10" aria-label="오늘 직접 훈련"><div class="row"><b>🗣 오늘 직접 훈련 <span class="num">${c.n}/${c.goal}</span></b>${full ? ` <span class="pill ok">오늘 목표 끝</span>` : ""}<span class="sp"></span>${x ? favStar7("sit:" + x.id + "/" + fw, x.title) : ""}<a class="btn sm pri" href="#${v}/d10">${full ? "하나 더 ›" : "다음 문제 ›"}</a></div>
    <div class="d10bar" aria-hidden="true"><i style="width:${Math.min(100, Math.round(c.n / c.goal * 100))}%"></i></div>${c.peeked ? `<p class="tiny muted">💡 예문을 보고 낸 답 ${c.peeked}개는 빼고 셌어요</p>` : ""}</section>`;
}
/* 요약 올리기 — render 때마다 불러도 된다(0.8초 모아서 · 바뀐 것만). 서버 기록을 못 읽었거나 상황 자료가 없으면 안 쓴다(빈 값으로 덮지 않게) */
function d10Sync(){
  if (!db || !LIVE.play || !LIVE.fav || !sitAll().length) return;
  clearTimeout(d10Sync.t);
  d10Sync.t = setTimeout(() => {
    const c = d10Now(), doc = BRDAY.summary(c, BRDAY.favSits((FAV && FAV.ids) || {}, sitOf, c.sits)), sig = JSON.stringify(doc);
    if (sig === lsGet(D10SENT, "")) return;
    lsPut(D10SENT, sig); put("br.day/main", Object.assign(doc, { at: nowIso() }));
  }, 800);
}
