/* 💪 내 몸(#body · #body/<부위>) — 대시보드 (2026-12-28 동욱 「내몸의 대시보드도 … 브레이니 홈앱처럼 전반적으로 런닝기록까지 … 근력운동으로 어느 데미지가 들어갔고 어느 부위운동할수 있었는지 … 쉬어있는 근육부위에 따른 추천운동」).
   계산은 body-load.js(BODY), 그림 칸은 body-map.js(BODYMAP). 읽기만 한다 — checks/<날짜>(세트) · garmin/main(러닝 · 근력 시간 · 회복) · snapshot/main(체중 · 턱걸이). 쓰는 것은 「＋ 오늘」(기존 data-today)뿐.
   이 화면을 열 때만 읽는다. 최근 7일은 열 때마다 다시(지난 날짜를 고쳐 적을 수 있어서), 그 앞은 하루 한 번(「새로 읽기」는 28일 전부). 이 기기에는 세트 줄 [이름, kg, 횟수, 시각] 만 남긴다. */
const BD_KEY = "ps.bodyhist", BD_DAYS = 28;
const BD = { h: (h => h && h.v === 1 && h.days ? h : { v: 1, days: {} })(lsGet(BD_KEY, null)), g: undefined, m: undefined, gErr: false, mErr: false, miss: 0, okD: {}, op: {}, day: "", rtAt: 0, busy: false, at: 0 };   // okD = 이번에 서버에서 확인한 날 · op = 펼쳐 둔 칸 · day = 읽은 날짜
const bdDay = n => { const t = new Date(); t.setDate(t.getDate() - n); return dayKey(t); };
const bdMd = d => { const p = String(d).split("-"), t = new Date(+p[0], p[1] - 1, +p[2]); return isNaN(t) ? "" : (+p[1]) + "/" + (+p[2]) + " (" + "일월화수목금토"[t.getDay()] + ")"; };
const bdAgo = d => { const p = String(d || "").slice(0, 10).split("-"); if (p.length < 3) return 0; const t = new Date(); t.setHours(12, 0, 0, 0); return Math.round((t - new Date(+p[0], p[1] - 1, +p[2], 12)) / 864e5); };
const bdOld = (d, n) => { const a = bdAgo(d); return a > n ? ` · <span class="bd-old">${a}일 전 자료</span>` : ""; };
async function bodyLoad(force){
  if (!db || BD.busy || (!force && BD.at && Date.now() - BD.at < 60000)) return;
  BD.busy = true;
  const td = dayKey(), old = bdDay(BD_DAYS), D0 = BD.h.days, want = [];
  Object.keys(D0).forEach(d => { if (d < old || d >= td) delete D0[d]; });
  for (let n = 1; n <= BD_DAYS; n++) { const d = bdDay(n); if (force || n <= 7 || !D0[d] || D0[d].t !== td) want.push(d); }
  [1, 2, 3].forEach(n => { BD.okD[bdDay(n)] = false; });   // 다시 읽는 동안은 추천을 잠깐 내린다 — 옛 기록으로 권하지 않게
  if (route().v === "body") safeRender();
  let miss = 0;   // 전에 읽어 둔 값이 있어도 이번에 못 읽었으면 센다 — 낡은 값을 새 값처럼 보이지 않게
  await Promise.all(want.map(d => freshDoc("checks/" + d).then(b => {
    D0[d] = { t: td, s: WOLOG.entries(((b && b.notes) || {}).workout).map(e => e.raw != null ? [null, e.raw] : [e.ex, +e.kg || 0, +e.rep, e.at || ""]) }; BD.okD[d] = true;
  }, () => { miss++; BD.okD[d] = false; if (D0[d]) D0[d].t = ""; }))
    .concat(freshDoc("garmin/main").then(v => { BD.g = v || null; BD.gErr = false; }, () => { BD.gErr = true; }),
      freshDoc("snapshot/main").then(v => { BD.m = (v && v.health) || null; BD.mErr = false; }, () => { BD.mErr = true; })));
  BD.miss = miss; BD.busy = false; BD.at = Date.now(); BD.day = td; lsPut(BD_KEY, BD.h);
  if (route().v === "body") safeRender();
}
function bdCalc(){
  const now = Date.now(), td = dayKey(), days = [], done = {};
  days.push(BODY.dayOf(td, woEntriesNow(), exs(), now));
  Object.keys(BD.h.days).filter(d => d < td).sort().reverse().forEach(d => days.push(BODY.dayOf(d, (BD.h.days[d].s || []).map(x => x[0] == null ? { raw: x[1] } : { ex: x[0], kg: x[1], rep: x[2], at: x[3] }), exs(), now)));
  days.forEach(d => d.list.forEach(x => { if (x.e) done[x.e.name] = 1; }));
  const acts = (BD.g && Array.isArray(BD.g.activities) ? BD.g.activities : []).filter(a => a && a.date).slice().sort((a, b) => (b.date + (b.time || "")).localeCompare(a.date + (a.time || "")));
  const poses = vexs().flatMap(e => { const F = vforms(e); return (F.length ? F : [null]).map(f => ({ e, form: f, fav: !!f && isFF(e.name, f["이름"]) })); });
  const state = BODY.state(days, now), legKm = BODY.legKm(acts, now);
  return { now, days, state, acts, legKm, poses, done, gaps: BODY.gaps(acts, days, now), rec: all => BODY.recommend({ state, poses, done, legKm, all }) };
}
/* 추천해도 되나 — 오늘과 지난 사흘(가장 긴 회복 72시간)을 이번에 서버에서 다 읽었을 때만 */
const bdSure = () => !BD.busy && !RT_INF && !RT_ERR && RT_READY && RT_DAY_KEY === dayKey() && [1, 2, 3].every(n => BD.okD[bdDay(n)]);
const bdStale = () => !!BD.at && (BD.day !== dayKey() || (!RT_ERR && !!RT_DAY_KEY && RT_DAY_KEY !== dayKey()));   // 화면을 켜 둔 채 자정이 지남
const bdOp = k => ` data-bdo="${k}"${BD.op[k] ? " open" : ""}`;
const BD_ST = { rest: "쉬는 중", near: "거의 회복", ok: "운동 가능", none: "28일 기록 없음" };
const bdHref = k => "#body/" + encodeURIComponent(BODY.BY[k].name);
const bdNames = ks => ks.map(k => BODY.BY[k].name).join(" · ");
const bdVol = s => s >= 10 ? 3 : s >= 4 ? 2 : s > 0 ? 1 : 0;
const bdN = v => String(Math.round(v * 10) / 10);
/* 운동(자세)이 쓰는 근육 한 줄 — 운동 목록 · ★ · 카운팅에서 「팔」만 보이던 자리에 (2026-12-28 「팔이라되있으면 전완근 등 세부사항도」) */
function musOf(e, f){ const m = BODY.muscles(e, f); return m && !m.skip ? m : null; }
function musLab(e, f){
  const t = String((f && f["타깃"]) || "").trim(), m = musOf(e, f), also = m && m.also.length ? "같이 쓰는 곳 " + bdNames(m.also) : "";
  const main = t || (!subOf(e) && m ? bdNames(m.main) : "");
  return [partLab(e) + (main && main !== subOf(e) && main !== partOf(e) ? " · " + main : ""), also].filter(Boolean).join(" — ");
}
/* 운동 하나의 세부 부위 — 자세들의 타깃을 모아(전완근 운동 → 상완요골근 · 전완 앞쪽 …) */
function musLabEx(e){
  const T = [...new Set(vforms(e).map(f => String(f["타깃"] || "").replace(/\s*\(.*?\)/g, "").trim()).filter(Boolean))], m = musOf(e, null);
  const main = T.length ? T.slice(0, 4).join(", ") + (T.length > 4 ? " 외" : "") : !subOf(e) && m ? bdNames(m.main) : "";
  return partLab(e) + (main && main !== subOf(e) && main !== partOf(e) ? " · " + main : "") + (!T.length && m && m.also.length ? " — 같이 쓰는 곳 " + bdNames(m.also) : "");
}
function bdTiles(C){
  const wk = BODY.ymd(BODY.monday(C.now).getTime()), W = BODY.weeks(C.acts, C.now, 2), L = C.days.filter(d => d.day >= wk && d.n), H = BD.m || {}, w = H.weight || {}, p = H.pullup || {}, pn = p.now != null ? p.now : p.max;
  const wait = BD.busy && !BD.at, t = (lab, v, u, sub) => `<div class="bd-t"><span>${lab}</span><b class="num">${v}${u ? ` <small>${u}</small>` : ""}</b><span>${sub}</span></div>`;
  const no = (lab, err) => t(lab, "—", "", err ? "못 읽었어요" : wait ? "불러오는 중…" : "기록 없음");
  return `<div class="bd-tiles">${t("이번 주 근력", L.length, "일", L.reduce((a, d) => a + d.n, 0) + "세트 적음")}
    ${BD.g ? t("이번 주 러닝", W[1].km, "km", `${W[1].n}번 · 지난주 ${W[0].km}km`) : no("이번 주 러닝", BD.gErr)}
    ${w.now != null ? t("체중", esc(w.now), "kg", (w.goal != null ? "목표 " + esc(w.goal) + "kg" : "") + (w.asOf ? " · " + esc(bdMd(w.asOf)) + bdOld(w.asOf, 14) : "")) : no("체중", BD.mErr)}
    ${pn != null ? t("턱걸이 한 세트", esc(pn), "개", (p.goal != null ? "목표 " + esc(p.goal) + "개" : "") + (p.asOf ? " · " + esc(bdMd(p.asOf)) + bdOld(p.asOf, 14) : "")) : no("턱걸이 한 세트", BD.mErr)}</div>`;
}
function bdMapHtml(C, sel){
  const vol = lsGet("ps.bdmode", "rec") === "vol", S = C.state;
  /* 그림 한 쪽 — 윤곽(세지 않는 바탕) 위에 부위를 칠하고, 바깥 여백에 이름표(누르면 그 부위). 앞은 이름표가 왼쪽, 뒤는 오른쪽 */
  const side = (M, cap) => { const L = M.at === "L", W = BODYMAP.W, PD = BODYMAP.PAD, hat = "bd-hat-" + M.at, ps = (c, D) => D.map(d => `<path class="${c}"${c === "hat" ? ` fill="url(#${hat})"` : ""} d="${d}"/>`).join("");
    const reg = Object.keys(M.reg).map(k => { const x = S[k], c = vol ? "v" + bdVol(x.s7) : x.st;
      return `<g data-bdr="${k}"${sel === k ? ' class="sel"' : ""}><title>${esc(BODY.BY[k].name)} — ${vol ? "7일 " + bdN(x.s7) + "세트" : BD_ST[x.st]}</title>${ps(c, M.reg[k])}${!vol && x.st === "rest" ? ps("hat", M.reg[k]) : ""}</g>`; }).join("");
    const lab = M.lab.map(([k, T, y, px, py]) => { const tx = L ? -3 : W + 3, lx = L ? -1.6 : W + 1.6;
      return `<g class="lb${sel === k ? " sel" : ""}" data-bdr="${k}"><rect x="${L ? -PD : W}" y="${y - 11}" width="${PD}" height="22"/><path d="M${lx},${y} L${px},${py}"/><circle cx="${px}" cy="${py}" r="1.1"/><text x="${tx}" y="${y}" text-anchor="${L ? "end" : "start"}">${T.map((t, i) => `<tspan x="${tx}" dy="${i ? "1.1em" : (0.35 - (T.length - 1) * 0.55) + "em"}">${esc(t)}</tspan>`).join("")}</text></g>`; }).join("");
    return `<figure><svg viewBox="${L ? -PD : 0} 0 ${W + PD} ${BODYMAP.H}" role="img" aria-label="몸 ${cap}모습 — 부위 상태는 아래 목록에 글로 있어요"><defs><pattern id="${hat}" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="3" stroke="var(--surface)" stroke-width="1"/></pattern></defs>${ps("b", M.body)}${ps("n", M.n)}${reg}${lab}</svg><figcaption>${cap}</figcaption></figure>`; };
  const lg = (vol ? [["v0", "0"], ["v1", "1~3"], ["v2", "4~9"], ["v3", "10세트 이상"]] : [["rest", "쉬는 중"], ["near", "거의 회복"], ["ok", "운동 가능"], ["", "28일 기록 없음"]]).concat([["b", "세지 않는 곳"]]).map(x => `<span><i class="bd-d ${x[0]}"></i>${x[1]}</span>`).join("");
  const parts = [...new Set(BODY.REG.map(r => r.part))];
  const chip = r => { const x = S[r.k], sub = vol ? `7일 ${bdN(x.s7)}세트` : x.st === "none" ? BD_ST.none : x.st === "ok" ? `운동 가능 · ${bdAgo(x.last)}일 전` : `${BD_ST[x.st]} · ${x.left}시간 남음`;
    return `<a class="bd-r" href="${bdHref(r.k)}"${sel === r.k ? ' aria-current="true"' : ""}><i class="bd-d ${vol ? "v" + bdVol(x.s7) : x.st}" aria-hidden="true"></i><span>${esc(r.name)}<small>${sub}</small></span></a>`; };
  return `<section class="card" id="bd-map"><h2 style="margin:0 0 8px">근육 데미지 · 회복</h2>
    <div class="seg" role="group" aria-label="그림 색"><button type="button" data-bdmode="rec" class="${vol ? "" : "on"}" aria-pressed="${!vol}">지금 회복</button><button type="button" data-bdmode="vol" class="${vol ? "on" : ""}" aria-pressed="${vol}">7일 동안 한 양</button></div>
    <div class="bd-map">${side(BODYMAP.front, "앞")}${side(BODYMAP.back, "뒤")}</div><p class="bd-lg">${lg}</p>
    ${sel ? bdDetail(C, sel) : `<p class="small muted" style="text-align:center;margin-top:8px">그림이나 아래 부위를 누르면 자세히 나와요.</p>`}
    ${parts.map(p => { const R = BODY.REG.filter(r => r.part === p); return `<div class="bd-p"><h3>${p}</h3><div class="bd-g">${R.map(chip).join("")}</div></div>`; }).join("")}
    <details${bdOp("how")} style="margin-top:12px"><summary class="small muted" style="cursor:pointer;min-height:44px;display:flex;align-items:center">어떻게 계산하나요?</summary><p class="small muted">적은 세트로 어림한 <b>추정</b>이에요. 주로 쓰는 부위는 1세트, 같이 쓰는 부위는 0.5세트로 세요. 하체 · 가슴 · 등은 72시간, 어깨 · 팔 · 종아리 · 코어는 48시간을 기준으로, 세트가 적은 날은 더 짧게 봐요. 72 · 48시간은 흔히 쓰는 경험 기준이라 사람마다 달라요 — 통증이나 뻐근함이 있으면 몸이 먼저예요. 러닝은 데미지에 넣지 않고 추천에서 「가볍게」로 알려요.</p></details></section>`;
}
function bdExRow(x, own){   // own = 자세히 보는 부위(그 부위가 쉬는 중이라는 말은 위에 이미 있음)
  const f = x.form, n = f ? f["이름"] : "", im = f && imgOf(f["사진"]), m = musOf(x.e, f), key = rowKey(x.e.name, n);
  const why = [x.fav ? "★" : "", f ? esc(fnm(f)) : ""].filter(Boolean).join(" "), tired = x.tired.filter(k => k !== own), tail = tired.length ? `<small class="bd-old">${esc(bdNames(tired))} 아직 덜 쉬었어요</small>` : m && m.also.length ? `<small>같이 쓰는 곳 ${esc(bdNames(m.also))}</small>` : "";
  return `<div class="bd-x"><a class="go" href="${f ? bookHref(x.e, f) : "#ex/" + encodeURIComponent(x.e.name)}">${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : `<span class="noimg"></span>`}<span><b>${esc(x.e.name)}</b>${why ? `<small>${why}</small>` : ""}${tail}</span></a>
    ${inToday(key) ? `<a class="btn sm" href="#today" style="color:var(--ok)" aria-label="${esc(key)} 오늘 루틴에 들어 있음">✓ 오늘</a>` : `<button type="button" class="btn sm" data-today="${esc(x.e.name)}|${esc(n)}" aria-label="${esc(key)} 오늘 루틴에 넣기"${WO_BUSY ? " disabled" : ""}>＋ 오늘</button>`}</div>`;
}
function bdDetail(C, k){
  const r = BODY.BY[k], x = C.state[k], R = C.rec(true).find(y => y.k === k), D1 = C.days.filter(d => d.reg[k]).slice(0, 3);
  const line = d => { const L = d.list.filter(b => b.mus && b.mus.main.concat(b.mus.also).includes(k)); return `<li>${esc(bdMd(d.day))} — ${L.map(b => `${esc(b.ex)} ${b.n}세트${b.mus.main.includes(k) ? "" : " (같이 씀)"}`).join(" · ")}</li>`; };
  return `<div class="bd-det" id="bd-det"><div class="row"><h3>${esc(r.name)}</h3><span class="pill">${BD_ST[x.st]}</span><span class="sp"></span><a class="btn sm" href="#body" aria-label="${esc(r.name)} 자세히 닫기">닫기</a></div>
    ${x.st === "none" ? `<p class="small muted" style="margin-top:6px">최근 28일에 적힌 기록이 없어요.</p>` : `<div class="bd-meter" role="img" aria-label="회복 ${x.pct}% 추정"><i class="${x.st}" style="width:${x.pct}%"></i></div><p class="small">회복 ${x.pct}% <span class="muted">(추정)</span>${x.left ? ` · 약 ${x.left}시간 뒤 다 쉬어요` : ""} · 최근 7일 ${bdN(x.s7)}세트</p>`}
    ${D1.length ? `<ul class="how small" style="margin-top:6px">${D1.map(line).join("")}</ul>` : ""}
    ${bdDetEx(x, R && R.ex.slice() || [], k)}</div>`;
}
/* 자세히 안 운동 — 지금 해도 되는 것과, 같이 쓰는 다른 부위가 덜 쉬어 참고만 할 것을 나눈다 */
function bdDetEx(x, E, k){
  if (!E.length) return `<p class="small muted" style="margin-top:10px">운동 사전에 이 부위를 주로 쓰는 운동이 아직 없어요.</p>`;
  const h = t => `<p class="small" style="margin-top:10px"><b>${t}</b></p>`, rows = L => L.slice(0, 4).map(y => bdExRow(y, k)).join("");
  if (x.st === "rest" || x.st === "near") return h("다 쉬면 할 운동") + rows(E);
  const ok = E.filter(y => !y.tired.length), no = E.filter(y => y.tired.length);
  return (ok.length ? h(x.st === "none" || !bdSure() ? "이 부위 운동" : "지금 하기 좋은 운동") + rows(ok) : "") + (no.length ? h("다음에 — 같이 쓰는 부위가 덜 쉬었어요") + rows(no) : "");
}
function bdRec(C){
  const sure = bdSure(), A = sure ? C.rec(false).filter(x => x.ex.length) : [], R = A.filter(x => x.st === "ok"), N = A.filter(x => x.st === "none"), none = BODY.REG.filter(r => C.state[r.k].st === "rest" || C.state[r.k].st === "near");
  const one = x => { const s = C.state[x.k]; return `<div class="bd-rec"><h3><a href="${bdHref(x.k)}" class="bd-ra">${esc(BODY.BY[x.k].name)}</a><small>${s.st === "none" ? "28일 기록 없음" : `${bdAgo(s.last)}일 쉼`}${x.run ? ` · <span class="bd-old">이틀 동안 ${C.legKm}km 달림 — 가볍게</span>` : ""}</small></h3>${x.ex.slice(0, 2).map(y => bdExRow(y)).join("")}</div>`; };
  const wasEl = document.getElementById("bd-rec"), wait = BD.busy || !BD.at || !RT_READY || RT_INF;   // 기다리는 동안 칸 높이를 지켜 보던 자리가 안 밀리게
  if (!sure) return `<section class="card" id="bd-rec"${wait && wasEl ? ` style="min-height:${wasEl.offsetHeight}px"` : ""}><h2 style="margin:0">오늘 추천 운동</h2><p class="empty">${wait ? "최근 기록을 확인하는 중이에요…" : "최근 사흘 기록을 다 못 읽어서 추천을 쉬어요 — 아직 쉬는 부위를 권할 수 있어서예요. 맨 위 「다시 읽기」를 눌러 주세요."}</p></section>`;
  return `<section class="card" id="bd-rec"><h2 style="margin:0">오늘 추천 운동</h2><p class="small muted" style="margin-top:4px">다 쉰 부위를 오래 쉰 차례로 — ★ 자세와 해 본 운동이 먼저고, 덜 쉰 부위를 같이 쓰는 운동은 뺐어요.${none.length ? ` 지금 쉬는 부위: ${esc(none.map(r => r.name).join(" · "))}` : ""}</p>
    ${C.gaps.length ? `<p class="small bd-old" style="margin-top:6px">${esc(C.gaps.map(g => bdMd(g.day)).join(" · "))} 기록이 덜 적힌 것 같아요 — 그날 한 부위가 추천에 섞일 수 있어요.</p>` : ""}
    ${R.length ? R.slice(0, 4).map(one).join("") + (R.length > 4 ? `<details${bdOp("more")} style="margin-top:10px"><summary class="small muted" style="cursor:pointer;min-height:44px;display:flex;align-items:center">다른 쉰 부위 ${R.length - 4}곳 더 보기</summary>${R.slice(4).map(one).join("")}</details>` : "") : `<p class="small muted" style="margin-top:10px">${!exs().length ? "운동 사전을 불러오는 중이에요…" : N.length ? "기록으로 다 쉰 걸 확인한 부위의 운동이 없어요 — 아래에서 골라요." : "지금은 권할 운동이 없어요. 오늘은 쉬거나 가볍게 달려요."}</p>`}
    ${N.length ? `<details data-bdo="none"${BD.op.none === undefined ? (R.length ? "" : " open") : BD.op.none ? " open" : ""} style="margin-top:10px"><summary class="small" style="cursor:pointer;min-height:44px;display:flex;align-items:center">28일 기록이 없는 부위 ${N.length}곳에서 고르기</summary><p class="small muted">안 했거나 안 적은 부위예요 — 최근에 했다면 건너뛰고, 오랜만이면 가볍게 시작해요.</p>${N.map(one).join("")}</details>` : ""}</section>`;
}
function bdRun(C){
  if (!BD.g) return `<section class="card" id="bd-run"><h2>러닝</h2><p class="small muted">${BD.gErr ? "가민 기록을 못 읽었어요 — 맨 위 「다시 읽기」를 눌러 주세요." : BD.busy || !BD.at ? "가민 기록을 불러오는 중이에요…" : "가민 기록이 아직 없어요."}</p></section>`;
  const W = BODY.weeks(C.acts, C.now, 8), mx = Math.max(1, ...W.map(w => w.km)), R = C.acts.filter(BODY.isRun), last = R[0];
  return `<section class="card" id="bd-run"><h2 style="margin:0">러닝 · 최근 8주</h2>${last ? `<p class="small muted" style="margin-top:4px">마지막 러닝 ${esc(bdMd(last.date))}${bdOld(last.date, 7)} · 막대는 한 주(월~일) 거리 km</p>
    <div class="bd-bars" role="img" aria-label="${esc(W.map(w => w.wk.slice(5).replace("-", "/") + " 주 " + w.km + "km").join(", "))}">${W.map((w, i) => `<div title="${esc(w.wk)} 주 · ${w.km}km · ${w.n}번 · ${Math.round(w.min)}분"><b class="num">${w.km ? bdN(Math.round(w.km)) : 0}</b><i class="${w.km ? "" : "z"}" style="height:${w.km ? Math.max(4, Math.round(w.km / mx * 90)) : 2}px"></i><span>${i === 7 ? "이번" : (+w.wk.slice(5, 7)) + "/" + (+w.wk.slice(8))}</span></div>`).join("")}</div>
    <table class="bd-tb"><thead><tr><th>날짜</th><th>거리</th><th>시간</th><th>1km당</th><th>심박</th></tr></thead><tbody>${R.slice(0, 7).map(a => `<tr><td>${esc(bdMd(a.date))}</td><td><b>${esc(bdN(+a.km || 0))}</b>km</td><td>${a.min ? Math.round(a.min) + "분" : "—"}</td><td>${BODY.pace(+a.km, +a.min) || "—"}</td><td>${a.hr ? esc(a.hr) : "—"}</td></tr>`).join("")}</tbody></table>` : `<p class="small muted">러닝 기록이 없어요.</p>`}</section>`;
}
function bdLift(C){
  const L = C.days.filter(d => d.n || d.unk.length).slice(0, 6), g = d => C.acts.filter(a => BODY.isLift(a) && a.date === d).reduce((s, a) => s + (+a.min || 0), 0);
  return `<section class="card" id="bd-lift"><div class="row"><h2 style="margin:0">근력한 날</h2><span class="sp"></span><a class="small" href="../home/#notes/cal">지난 날 기록 고치기 ›</a></div>
    ${L.length ? L.map(d => { const P = [...new Set(BODY.REG.filter(r => d.reg[r.k] && d.reg[r.k].s >= 1).map(r => r.name))], m = g(d.day);
      return `<div class="bd-day"><p><b>${esc(bdMd(d.day))}</b> <span class="small muted">${d.n}세트${m ? ` · 가민 ${Math.round(m)}분` : ""}</span></p>${d.list.length ? `<p class="small">${d.list.map(x => esc(x.ex) + " " + x.n).join(" · ")}</p>` : ""}${P.length ? `<p class="small muted">들어간 곳: ${esc(P.join(" · "))}</p>` : ""}${d.unk.length ? `<p class="small bd-old">부위를 모르는 기록(계산에 안 넣음): ${esc([...new Set(d.unk)].join(" · "))}</p>` : ""}</div>`; }).join("") : `<p class="small muted" style="margin-top:8px">최근 28일에 적힌 근력 기록이 없어요.</p>`}</section>`;
}
function bdGarmin(){
  const G = BD.g; if (!G) return "";
  const last = (Array.isArray(G.days) ? G.days : []).filter(d => d && d.d).sort((a, b) => b.d.localeCompare(a.d))[0], now = G.now || {}, T = [], t = (l, v, u, s) => T.push(`<div class="bd-t"><span>${l}</span><b class="num">${v} <small>${u}</small></b><span>${s || ""}</span></div>`);
  if (last) { const at = esc(bdMd(last.d)) + bdOld(last.d, 2);
    if (last.sleep != null || last.sleepMin) t("수면", last.sleep != null ? esc(last.sleep) : "—", "점", (last.sleepMin ? Math.floor(last.sleepMin / 60) + "시간 " + Math.round(last.sleepMin % 60) + "분 · " : "") + at);
    if (last.hrvW || last.hrv) t("HRV (심장 박동 간격)", esc(last.hrvW || last.hrv), "ms", at);
    if (last.rhr) t("안정 심박", esc(last.rhr), "bpm", at); }
  const rd = now.readiness; if (rd && rd.score != null) t("트레이닝 준비", esc(rd.score), "점", rd.at ? esc(bdMd(String(rd.at).slice(0, 10))) + bdOld(rd.at, 2) : "날짜 모름");
  return T.length ? `<section class="card" id="bd-garmin"><h2>가민 몸 상태</h2><div class="bd-tiles">${T.join("")}</div><p class="small muted" style="margin-top:8px">가민에서 마지막으로 받은 날의 값이에요 — 위 회복 계산에는 넣지 않아요.</p></section>` : "";
}
function renderBody(name){
  const head = `<section class="card"><h2 style="margin:0 0 10px">💪 내 몸</h2>`;
  if (!db) return `${head}<p class="empty">${loaded ? "로그인하면 운동 · 러닝 기록으로 몸 상태를 보여 줘요." : "불러오는 중이에요…"}</p></section>`;
  if (bdStale() && !BD.busy) setTimeout(() => { if (!bdStale() || BD.busy) return; if (RT_DAY_KEY !== dayKey() && Date.now() - BD.rtAt > 5000) { BD.rtAt = Date.now(); loadRoutines(); } if (BD.day !== dayKey()) bodyLoad(true); }, 0);
  const C = bdCalc(), sel = (BODY.REG.find(r => r.name === name) || {}).k || "", empty = bdStale() || !BD.at && !Object.keys(BD.h.days).length;
  const bad = [BD.miss ? `운동 기록 ${BD.miss}일` : "", RT_ERR ? "오늘 운동 기록" : "", BD.gErr ? "가민 기록" : "", BD.mErr ? "체중 · 턱걸이" : ""].filter(Boolean);
  const jump = (id, l) => `<a href="#" data-jump="${id}">${l}</a>`;
  return `${head}${bdTiles(C)}
      ${BD.busy ? `<p class="small muted" role="status" style="margin-top:8px">${BD.at || !empty ? "새 기록을 확인하는 중이에요…" : "최근 28일 기록을 불러오는 중이에요…"}</p>` : ""}
      ${bad.length ? `<p class="small bd-old" role="alert" style="margin-top:8px">${bad.join(" · ")}을 못 읽었어요 — 전에 읽은 값이거나 모자랄 수 있어요. <button type="button" class="btn sm" data-bdload="1">다시 읽기</button></p>` : ""}
      <div class="parts">${jump("bd-map", "근육")}${jump("bd-rec", "추천 운동")}${jump("bd-run", "러닝")}${jump("bd-lift", "근력한 날")}${BD.g ? jump("bd-garmin", "가민") : ""}${!BD.busy && !bad.length ? `<button type="button" class="btn sm" data-bdload="1">↻ 새로 읽기</button>` : ""}</div></section>
    ${C.gaps.length ? `<section class="card bd-warn" id="bd-gap"><p><b>빠진 운동 기록이 있는 것 같아요</b></p>${C.gaps.map(g => `<p class="small">${esc(bdMd(g.day))} — 가민 근력 ${Math.round(g.min)}분, 적힌 세트 ${g.app}개</p>`).join("")}<p class="small muted" style="margin-top:4px">그날 한 종목을 적으면 회복 · 추천이 맞아져요.</p><div class="btns" style="margin-top:8px"><a class="btn sm" href="../home/#notes/cal">Brainy 홈에서 그날 기록 적기</a></div></section>` : ""}
    ${empty ? `<section class="card"><p class="empty">${BD.busy || bdStale() ? "기록을 불러오면 근육 그림이 떠요…" : "운동 기록을 아직 못 읽었어요."}</p></section>` : bdMapHtml(C, sel) + bdRec(C)}
    ${bdRun(C)}${empty ? "" : bdLift(C)}${bdGarmin()}`;
}
/* 옆 창 · 같이 하기에 보내는 몸 상태 글 — 이 화면을 한 번이라도 열어 읽은 뒤에만 */
function bdText(){
  if (!BD.at || bdStale()) return ""; const C = bdCalc(), by = s => BODY.REG.filter(r => C.state[r.k].st === s).map(r => r.name).join(", ") || "없음";
  return `## 내 몸 (적은 세트로 어림한 추정)\n- 쉬는 중: ${by("rest")} · 거의 회복: ${by("near")}\n- 운동 가능: ${by("ok")}${bdSure() ? "" : " (최근 사흘 기록을 다 못 읽음 — 확실하지 않음)"} · 28일 기록 없음: ${by("none")}\n- 이틀 러닝 ${C.legKm}km${C.gaps.length ? "\n- 덜 적힌 날: " + C.gaps.map(g => g.day + " 가민 " + Math.round(g.min) + "분 / " + g.app + "세트").join(", ") : ""}`;
}
