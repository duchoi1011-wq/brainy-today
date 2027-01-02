/* ── 🧩 템플릿 창고 — 쌓아 둔 템플릿을 미리캔버스처럼 둘러보고 골라 이 편 · 이 SNS 에 쓴다 (2026-12-10)
   동욱 「콘텐츠 관제 에서 이제 진행하고 있는데 탬프릿창고라는게 믹서앱을 보는게 아니라 기존 미리캔버스 탬플릿처럼 기존에 쌓아둔 방식들을 보고
   진행하게 하는거야」 → 「추천안으로 만들어」. 설계: 에이전트 볼트 프로젝트/콘텐츠 관제/UI·UX 설계.md §10 (1차 — 격자 · 거르기 · 자세히 창 · 편에서 들어오기).
   재료: 맥 tpl_media.py 가 편집 믹서 tools/tpl_gallery.py export 를 cw.data/tpl {layers, made, cards} 로 올린다 — 카드는 촬영실 조합과 같은 함수(세트 하나 = 카드 하나,
   층마다 그 층 몫 한 줄 layers[층].say). 층 이름 · 세부도 같은 표(편집 믹서 data/recipe.json) 한 곳.
   주소: #tpl · #tpl/<층> · #tpl/scene/<세부> · #tpl/etc · 편에서 오면 #tpl/w/<채널>/<편>/<SNS>/… · 자세히 창은 끝에 /s/<id>.
   🗂 조직도(2027-01-02 동욱 「대본 분류 별, 연출별, 그런방식등이 조직도 있게 나오게」): TPL.tree = 편집 믹서 tools/tpl_tree.py 한 곳 → #tpl/g/<가지 또는 가지/기준/분류>. 믹서 창고 · 기획 앱과 같은 나누기.
   「쓰기」는 같이 하기 칸에 말을 채우고 편으로 돌아간다(보내기는 동욱 — 정할 것 2A). 📌 기본값은 cw.data/set (setSave) 그대로.
   2차(아직): 조합 바구니 · 고른 n층 담기 · 편 칸 조합 요약. 나중: 내 조합 · ★ · 최근 쓴 것. */
const TG = { q: "", m: "", by: "", vt: "" };   // 찾는 말 · 매체 칩("" = 맞는 것 / "*" = 전체 / 매체 이름) · 만든 곳("" 전체 · mine · ref) · 영상 유형("" 전체 · "-" 미분류 · 유형 id)
const TMEDIA = ["쇼츠·릴스", "가로 영상", "카드뉴스", "블로그", "썸네일"];
/* shortcut: 콘텐츠 관제 채널 id ↔ 편집 믹서 채널 id 가 다른 것만 — 채널이 늘면 정본 콘텐츠 관제.json 으로 옮긴다 */
const MIXCH = { mosol: "bigrock" };
const tplCards = () => (TPL && Array.isArray(TPL.cards) ? TPL.cards : []);
const tplLayers = () => (TPL && Array.isArray(TPL.layers) ? TPL.layers : []);
const tplLayer = id => tplLayers().find(l => l.id === id) || { id, name: id, short: id };
const tplById = id => tplCards().find(c => c.id === id);
/* 🎬 영상인가 — 한 곳 (2026-12-25 검수 「관제 영상 카드가 28개 누락」). 맥이 올린 media 가 있으면 그대로(원본 값은 건드리지 않는다).
   media 가 비었는데 영상이 확실한 카드만(유튜브·릴스 세트 · 가로 영상으로 적힌 대본 · 장면·모션·소리 층이 있는 구성) 계산으로 영상 매체를 채운다 —
   썸네일 · 블로그 · 카드뉴스 · 스레드 · 상세페이지 · 팸플릿으로 적힌 것(tag · item)과 층도 근거도 없는 것은 그대로 매체 없음.
   카드 · 거르기 · 맞는 목록 · 바로 쓰기 · 추천이 모두 이 함수 하나를 쓴다. */
const TVID = ["쇼츠·릴스", "가로 영상"], TVID_LY = ["scene", "motion", "sound"];
const TNOVID = /썸네일|카드뉴스|블로그|스레드|상세페이지|팸플릿|리플릿|웹\s/;
const TMED = new WeakMap();
function tplInferVid(c){
  const L = Object.keys(c.layers || {}), tag = String(c.tag || ""), item = String(c.item || ""), nm = String(c.name || ""), keep = (c.keep || []).join(" ");
  if (TNOVID.test(tag + " " + item)) return [];
  const ev = L.some(k => TVID_LY.includes(k)) || /유튜브|쇼츠|릴스|가로|세로/.test(tag) || (L.length && (item === "유튜브" || /릴스|쇼츠/.test(nm)));
  if (!ev) return [];
  const v = /쇼츠|릴스|세로|9:16/.test(tag + " " + nm + " " + keep), h = /가로|16:9/.test(tag + " " + keep);
  return v && !h ? [TVID[0]] : h && !v ? [TVID[1]] : TVID.slice();
}
function tplMedia(c){   // 카드 매체 — media 가 있으면 그대로 · 비었으면 영상이 확실한 것만 영상 매체
  if (Array.isArray(c.media) && c.media.length) return c.media;
  if (!c || typeof c !== "object") return [];
  let m = TMED.get(c); if (!m) { m = tplInferVid(c); TMED.set(c, m); }
  return m;
}
const tplInferred = c => !(Array.isArray(c.media) && c.media.length) && tplMedia(c).length > 0;
/* 🎬 영상 유형 (2026-12-25 동욱 「광고 다큐 예능 뭐이런식으로 구분을 만들어서 쉽게 템플릿 지절하게」) — 목록 · 카드마다 값은 맥이 같은 export 로 올린다
   (편집 믹서 data/recipe.json videoTypes · tools/shoot_recipe.py video_type_of — 콘텐츠 기획 · 촬영실과 같은 목록). 옛 자료라 목록이 없으면 칩 줄을 안 보인다 */
const tplVts = () => (TPL && Array.isArray(TPL.videoTypes) ? TPL.videoTypes : []);
const tplVtOf = c => (typeof c.videoType === "string" && c.videoType) || "-";
/* 그림 — 캡처가 없으면 원본 유튜브의 공개 썸네일 · 캡처를 못 받으면 원본 유튜브 썸네일로 한 번 더 · 그것도 못 받으면 빈칸 대신
   쓸모 있는 한두 줄(꼭 지킬 숫자 · 따라 할 것)과 원본 보는 곳 (2026-12-25 동욱 「왜 보는 섬네일이 안보이냐」 · 검수 「사진이 깨지면 빈칸」) */
const tplYtPic = c => { const u = String(c.url || ""), m = u.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/);
  return m && /^https?:\/\/([\w-]+\.)?(youtube\.com|youtu\.be)\//.test(u) ? `https://i.ytimg.com/vi/${m[1]}/mqdefault.jpg` : ""; };
const tplPics = c => (c.frames || []).length ? c.frames : tplYtPic(c) ? [tplYtPic(c)] : [];
const tplImgs = (c, us, alt) => us.map((u, i) => { const y = i === 0 && tplYtPic(c); return `<img src="${esc(u)}" alt="${esc(alt)}" loading="lazy"${y && y !== u ? ` data-alt="${esc(y)}"` : ""} onerror="tplPicFail(this)">`; }).join("");
const tplLines = c => [...(c.keep || []), ...(c.follow || [])].slice(0, 2).map(x => `<p>${esc(human(String(x)).slice(0, 40))}</p>`).join("") || (c.intro ? `<p>${esc(String(c.intro).slice(0, 60))}</p>` : "");
const tplNoPic = (c, inLink) => `<span class="tpl-nopic" hidden><small>그림을 못 받았어요${c.url ? inLink ? " · 원본은 자세히에서" : "" : ""}</small>${tplLines(c)}${c.url && !inLink ? `<a class="btn" href="${esc(c.url)}" target="_blank" rel="noopener">원본 보기 ↗</a>` : ""}</span>`;
function tplPicFail(img){
  const alt = img.getAttribute("data-alt");
  if (alt) { img.removeAttribute("data-alt"); img.src = alt; return; }
  const box = img.closest(".tc-pic,.td-pics"); img.remove();
  if (box && !box.querySelector("img")) { box.classList.add("txt"); const fb = box.querySelector(".tpl-nopic"); if (fb) fb.hidden = false; }
}
const tplMine = (c, bid) => !!bid && !!c.by && (c.by === bid || c.by === MIXCH[bid]);
const tplText = ch => !!chOf(ch).textOnly;   // 글 채널(쓰레드 · X) — 📝 대본 층만 진하게 (정할 것 5A)
function tplFit(ch){   // 그 SNS 에 맞는 카드 — 매체가 겹치거나, 글 채널이면 대본 층이 있는 것
  const f = chOf(ch).fit || [];
  return tplCards().filter(c => tplText(ch) ? !!(c.layers || {}).script : tplMedia(c).some(m => f.includes(m)));
}
function tplPick(bid, ch){   // [고른 카드 · 채널 기본으로 정했나] — 정한 게 없으면 맞는 것 중 이 채널이 만든 것 › 첫째를 추천
  const id = (bset(bid).tpl || {})[ch], o = id && tplById(id), fit = tplFit(ch).filter(c => !c.part);   // 🧩 효과 부품은 장면 하나짜리 — 편 전체 추천에는 안 낸다
  return o ? [o, true] : [fit.find(c => tplMine(c, bid)) || fit[0] || null, false];
}

/* 주소 읽기 · 만들기 */
function tplRoute(h){
  const s = h.split("/").slice(1).map(decodeURIComponent), r = { v: "tpl", layer: "", sub: "", s: "", g: "", w: null };
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "w" && s[i + 3] !== undefined) { r.w = { bid: s[i + 1], key: s[i + 2], ch: s[i + 3] }; r.b = s[i + 1]; i += 3; }
    else if (s[i] === "g" && s[i + 1]) { r.g = s[i + 1]; i += 1; }
    else if (s[i] === "s" && s[i + 1]) { r.s = s[i + 1]; i += 1; }
    else if (s[i] === "scene" && s[i + 1] && s[i + 1] !== "s" && s[i + 1] !== "w") { r.layer = "scene"; r.sub = s[i + 1]; i += 1; }
    else if (s[i]) r.layer = s[i];
  }
  return r;
}
function tplHash(r, o){
  const x = Object.assign({}, r, o || {}), e = encodeURIComponent;
  return "#tpl" + (x.w ? `/w/${e(x.w.bid)}/${e(x.w.key)}/${e(x.w.ch)}` : "") + (x.g ? "/g/" + e(x.g) : "") + (x.layer ? "/" + e(x.layer) + (x.sub ? "/" + e(x.sub) : "") : "") + (x.s ? "/s/" + e(x.s) : "");
}
const tplFrom = (bid, key, ch) => tplHash({ w: { bid, key, ch } });   // 편 칸 「🧩 창고에서 고르기」

/* 🗂 조직도 — 가지("part") 또는 분류("part/item/자막 효과") 에 든 카드 id */
const tplTree = () => (TPL && Array.isArray(TPL.tree) ? TPL.tree : []);
const tplGroup = g => tplTree().find(x => g === x.id || String(g).startsWith(x.id + "/"));
function tplBranch(g){ const x = tplGroup(g), k = x && x.kids.find(y => y.id === g); return !x || (!k && g !== x.id) ? null : { x, k, ids: new Set(k ? k.ids : x.kids.flatMap(y => y.ids)) }; }
/* 거르기 */
function tplIn(c, r){
  if (r.g) { const b = tplBranch(r.g); if (b && !b.ids.has(c.id)) return false; }
  if (r.layer === "etc") return !!(c.etc || c.thumb);
  if (r.layer && !(c.layers || {})[r.layer]) return false;
  if (r.sub && !(((c.layers || {})[r.layer] || {}).subs || []).includes(r.sub)) return false;
  return true;
}
function tplMatch(c, r, anyVt){
  if (!tplIn(c, r)) return false;
  if (!anyVt && TG.vt && tplVtOf(c) !== TG.vt) return false;
  const w = r.w, m = TG.m || (w ? "" : "*");
  if (m === "" && w && !tplFit(w.ch).includes(c)) return false;
  if (m && m !== "*" && !tplMedia(c).includes(m)) return false;
  if (TG.by === "mine" && !c.by) return false;
  if (TG.by === "ref" && c.by) return false;
  const q = TG.q.trim().toLowerCase();
  if (q) {
    const hay = [c.name, c.intro, c.byName, c.ref, c.tag, ...(c.follow || []), ...(c.keep || []), ...Object.values(c.layers || {}).map(l => l.say)].join(" ").toLowerCase();
    if (!q.split(/\s+/).every(t => hay.includes(t))) return false;
  }
  return true;
}

const tplTagOf = c => c.tag || (tplInferred(c) ? "🎬 영상" : "");   // tag 가 비었어도 영상으로 가려낸 카드는 영상이라고 보인다
/* 카드 한 장 */
function tplCard(c, r, def){
  const L = c.layers || {}, ly = r.layer && r.layer !== "etc" ? L[r.layer] : null, w = r.w, dim = w && tplText(w.ch);
  const from = c.byName || c.ref || "참고 채널";
  const ps = tplPics(c), pic = ps.length
    ? `<div class="tc-pic${c.tall ? " tall" : ""}">${tplImgs(c, c.tall ? ps.slice(0, 3) : ps.slice(0, c.part && ps.length > 1 ? 2 : 1), "")}${tplNoPic(c, true)}${tplTagOf(c) ? `<span class="tc-tag">${esc(tplTagOf(c))}</span>` : ""}</div>`
    : `<div class="tc-pic txt"><small>글 카드 · 그림 없음</small>${[...(c.keep || []), ...(c.follow || [])].slice(0, 2).map(x => `<p>${esc(human(String(x)).slice(0, 40))}</p>`).join("")}${tplTagOf(c) ? `<span class="tc-tag">${esc(tplTagOf(c))}</span>` : ""}</div>`;
  const chips = Object.keys(L).map(k => `<span class="tc-ly${dim && k !== "script" ? " dim" : ""}">${esc(tplLayer(k).short || k)}</span>`).join("") || (c.thumb || c.etc ? `<span class="tc-ly">그 밖</span>` : "");
  return `<a class="tcard${def ? " def" : ""}" href="${esc(tplHash(r, { s: c.id }))}" aria-label="${esc(c.name)} 자세히 보기">${pic}
    <div class="tc-in">${def ? `<span class="pill me">📌 ${esc(chShort(w.ch))} 기본</span>` : ""}${c.part ? `<span class="tc-ly">🧩 ${esc(c.part)}</span>` : ""}<b class="tc-nm">${esc(c.name)}</b><small class="muted">${esc(from)}${c.set ? (c.parts ? ` · 세트 ${c.parts}장` : " · 세트") : ""}</small>
    <p class="tc-say">${esc(ly ? ly.say : c.intro)}</p><div class="tc-lys">${chips}</div></div></a>`;
}

/* 창고 화면 */
function renderTpl(r){
  if (!r.s || !r.w || (TU && TU.id !== r.s)) TU = null;   // 자세히 창을 닫거나 다른 템플릿을 열면 바로 쓰기 고르기도 닫는다
  const w = r.w, b = w && brandOf(w.bid), wk = w && workOf(w.bid, w.key);
  const bar = w ? `<div class="tpl-ctx"><span>쓰는 곳 <b>${esc(b ? b.name : w.bid)}</b>${wk ? ` · 「${esc(wk.title)}」 편` : ""} · ${chIc(w.ch)} <b>${esc(chShort(w.ch))}</b></span><a class="btn" href="${esc(wHash(w.bid, w.key))}" data-tplback="${esc([w.key, w.ch].join("|"))}">← 편으로 돌아가기</a></div>` : "";
  if (!TPL) return `${bar}<section class="card"><p class="empty">템플릿 목록이 아직 앱에 안 왔어요 · 맥이 올리면 여기 떠요.<br><button type="button" class="btn" data-go="tpl" style="margin-top:12px">다시 보기</button></p></section>`;
  const all = tplCards(), inL = all.filter(c => tplIn(c, { layer: r.layer, sub: r.sub, g: r.g })), list = all.filter(c => tplMatch(c, r));
  const cnt = (layer, sub) => all.filter(c => tplMatch(c, Object.assign({}, r, { layer, sub, g: "" }))).length;   // 왼쪽 개수도 지금 거른 기준으로
  const nav = (layer, sub, label, n, deep) => { const on = !r.g && r.layer === layer && r.sub === (sub || "");
    return `<a class="tn${deep ? " deep" : ""}${on ? " on" : ""}${n ? "" : " none"}" href="${esc(tplHash(r, { layer, sub: sub || "", s: "", g: "" }))}"${on ? ' aria-current="true"' : ""}>${esc(label)}<small>${n ? n : "아직 없음"}</small></a>`; };
  const base = tplTree().length ? all.filter(c => tplMatch(c, Object.assign({}, r, { layer: "", sub: "", g: "" }))) : [], gn = ids => { const s = new Set(ids); return base.filter(c => s.has(c.id)).length; };
  const at = r.g ? tplBranch(r.g) : null, gHref = id => esc(tplHash(r, { g: id, layer: "", sub: "", s: "" }));
  const glink = (id, label, n, deep) => `<a class="tn${deep ? " deep" : ""}${r.g === id ? " on" : ""}${n ? "" : " none"}" href="${gHref(id)}"${r.g === id ? ' aria-current="true"' : ""}>${esc(label)}<small>${n ? n : "아직 없음"}</small></a>`;
  const kidsOf = (x, f) => x.kids.map((k, i) => (k.group && (!i || x.kids[i - 1].group !== k.group) ? f(null, k.group) : "") + f(k)).join("");
  const org = tplTree().length ? `<p class="tn-h">🗂 조직도</p>${tplTree().map(x => glink(x.id, `${x.icon} ${x.name}`, gn(x.kids.flatMap(k => k.ids))) + (at && at.x === x ? kidsOf(x, (k, h) => k ? glink(k.id, `${k.icon ? k.icon + " " : ""}${k.name}`, gn(k.ids), true) : `<p class="tn-h deep">${esc(h)}</p>`) : "")).join("")}` : "";
  const orgrow = tplTree().length ? `<div class="tpl-lyrow chips" data-sx="tplg" role="group" aria-label="조직도">${tplTree().map(x => `<a class="chip${at && at.x === x ? " on" : ""}" href="${gHref(x.id)}">${esc(x.icon + " " + x.name)}</a>`).join("")}</div>${at ? `<div class="tpl-lyrow chips" data-sx="tplk" role="group" aria-label="${esc(at.x.name)} 분류">${at.x.kids.map(k => `<a class="chip${r.g === k.id ? " on" : ""}" href="${gHref(k.id)}">${esc((k.icon ? k.icon + " " : "") + k.name)} <small>${gn(k.ids)}</small></a>`).join("")}</div>` : ""}` : "";
  const side = `<nav class="tpl-side" aria-label="분류">${nav("", "", "전체", cnt("", ""))}${org}<p class="tn-h">층으로 보기</p>${tplLayers().map(l =>
      nav(l.id, "", l.name, cnt(l.id)) + (l.subs ? l.subs.map(s => nav(l.id, s.id, s.name, cnt(l.id, s.id), true)).join("") : "")).join("")}${nav("etc", "", "🖼 그 밖 (썸네일 등)", cnt("etc"))}</nav>`;
  const lychips = `<div class="tpl-lyrow chips" data-sx="tply">${[["", "전체"], ...tplLayers().map(l => [l.id, l.name]), ["etc", "🖼 그 밖"]].map(([id, nm]) =>
      `<a class="chip${!r.g && r.layer === id && !r.sub ? " on" : ""}" href="${esc(tplHash(r, { layer: id, sub: "", s: "", g: "" }))}">${esc(nm)}</a>`).join("")}</div>`;
  const fitName = w ? `${chShort(w.ch)}에 맞는 것` : "";
  const mchip = (v, label) => `<button type="button" class="chip" aria-pressed="${(TG.m || (w ? "" : "*")) === v}" data-tgm="${esc(v)}">${esc(label)}</button>`;
  const media = `<div class="chips tpl-media" role="group" aria-label="매체" data-sx="tplm"><span class="small muted">매체</span>${w ? mchip("", "✓ " + fitName) : ""}${mchip("*", "전체")}${TMEDIA.map(m => mchip(m, m)).join("")}</div>`;
  const vts = tplVts(), vin = all.filter(c => tplMatch(c, r, true)), vn = id => vin.filter(c => tplVtOf(c) === id).length;
  const vchip = (v, label, n) => `<button type="button" class="chip" aria-pressed="${TG.vt === v}" data-tgv="${esc(v)}">${esc(label)} <small>${n}</small></button>`;
  const vrow = vts.length ? `<div class="chips tpl-media tpl-vt" role="group" aria-label="영상 유형" data-sx="tplv"><span class="small muted">영상 유형</span>${vchip("", "전체", vin.length)}${vts.map(g => [g, vn(g.id)]).filter(([g, n]) => n || TG.vt === g.id)
      .map(([g, n]) => vchip(g.id, (g.icon ? g.icon + " " : "") + g.name, n)).join("")}${vn("-") || TG.vt === "-" ? vchip("-", "미분류", vn("-")) : ""}</div>` : "";
  const byS = `<label class="tpl-by"><span class="small muted">만든 곳</span><select data-tgby aria-label="만든 곳">${[["", "전체"], ["mine", "내 채널이 만든 것"], ["ref", "참고 채널에서 모은 것"]].map(([v, t]) => `<option value="${v}"${TG.by === v ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
  const bid = w ? w.bid : curBrand(), defId = w ? (bset(w.bid).tpl || {})[w.ch] : "", bn = (brandOf(bid) || {}).name || "내 채널";
  const mine = list.filter(c => tplMine(c, bid)).sort((p, q) => (q.id === defId) - (p.id === defId)), ownOther = list.filter(c => c.by && !tplMine(c, bid)), ref = list.filter(c => !c.by);
  const tfo = tfOn(r), tf = tfo && tfGet(w);   // 🎛 워크플로우 — 카드마다 「＋ 넣기」 · 넣은 곳 표시
  const grid = (h, cs, note) => cs.length ? `<h3 class="tpl-h">${esc(h)} <small class="muted">${cs.length}${r.layer === "" ? "세트" : "장"}${note ? " · " + esc(note) : ""}</small></h3><div class="tgrid">${cs.map(c => tfo ? tfCardWrap(r, tf, c, tplCard(c, r, w && c.id === defId)) : tplCard(c, r, w && c.id === defId)).join("")}</div>` : "";
  const ly = r.layer && r.layer !== "etc" ? tplLayer(r.layer) : null, sub = ly && r.sub ? (ly.subs || []).find(s => s.id === r.sub) : null;
  const head = r.g && !at && tplTree().length ? `<p class="small muted tpl-what">그 분류를 찾지 못했어요. 모두 보여 드려요.</p>` : at ? `<p class="small muted tpl-what"><b>${esc([at.x.icon + " " + at.x.name, at.k && at.k.group, at.k && at.k.name].filter(Boolean).join(" › "))}</b> · ${esc(at.x.use)}</p>` : ly ? `<p class="small muted tpl-what">${esc(sub ? sub.name : ly.what || "")}</p>` : "";
  const body = list.length ? (w ? grid(`${bn} 채널이 만든 것`, mine, mine.some(c => c.id === defId) ? "채널 기본이 맨 앞" : "") + grid("다른 내 채널이 만든 것", ownOther) : grid("내 채널이 만든 것", mine.concat(ownOther))) + grid("참고 채널에서 모은 것", ref)
    : `<p class="empty">${inL.length ? "거른 것에 맞는 템플릿이 없어요 — 매체 · 영상 유형을 「전체」로 바꾸거나 찾는 말을 지워 보세요." : sub ? `아직 ${esc(sub.name)} 재료가 없어요. ${esc(sub.name)} 값이 있는 영상을 템플릿 창고에 넣으면 여기 떠요.` : at ? "이 분류에는 아직 템플릿이 없어요." : "이 층에는 아직 템플릿이 없어요."}</p>`;
  const tabs = tfo ? `<div class="tf-tabs" role="group" aria-label="보기"><button type="button" class="btn" data-tfpane="flow" aria-pressed="${tf.pane === "flow"}">🧩 내 조합${tfCount(tf) ? ` (${tfCount(tf)})` : ""}</button><button type="button" class="btn" data-tfpane="gal" aria-pressed="${tf.pane !== "flow"}">🖼 템플릿 고르기</button></div>` : "";
  const now = tfo ? `<p class="tf-now small">고르는 칸 <b>${esc(tfSlotName(tf, tf.slot))}</b> · 그림의 「＋ 넣기」로 넣어요</p>` : "";
  return `${bar}${tabs}<div class="tpl-wrap${tfo ? " tf-on" : ""}"${tfo ? ` data-pane="${tf.pane === "flow" ? "flow" : "gal"}"` : ""}>${tfo ? tfPanel(r) : side}<section class="tpl-main">${now}<input type="search" class="tpl-q" data-tgq placeholder="이름 · 만든 곳 · 따라 할 것으로 찾기 (예: 노란 자막 쇼츠)" aria-label="템플릿 찾기" value="${esc(TG.q)}">
    ${orgrow}${lychips}${media}${vrow}<div class="tpl-row2">${byS}<span class="small muted tpl-n">최근 넣은 순 · ${list.length}개</span></div><div class="tpl-list">${head}${body}</div></section></div>${r.s ? tplDetail(r) : ""}`;
}

/* 📒 이 템플릿을 학습 노트로 (learn-note.js · 2026-12-11) — 흐름 = 꼭 지킬 숫자 → 따라 할 것, 창에서 외울 줄만 고른다 */
function tplLearn(c){
  const flow = [...(c.keep || []), ...(c.follow || [])].map(x => human(String(x))).filter(Boolean);
  return flow.length ? LN.btn({ t: c.name + " 템플릿", flow, src: "템플릿 창고 · " + c.name, why: "편을 만들 때 이 틀의 숫자와 순서가 바로 떠오르게", ask: "「" + c.name + "」 템플릿에서 꼭 지킬 숫자를 말해 봐" }) : "";
}
/* 자세히 창 */
function tplDetail(r){
  const c = tplById(r.s), close = tplHash(r, { s: "" });
  if (!c) return `<div class="tpl-dlg" role="dialog" aria-modal="true" aria-label="템플릿"><div class="tpl-box"><p class="empty">그 템플릿을 못 찾았어요. 창고에서 빠졌을 수 있어요.</p><a class="btn" href="${esc(close)}">닫기</a></div></div>`;
  const w = r.w, L = c.layers || {}, sh = w ? chShort(w.ch) : "", def = w && (bset(w.bid).tpl || {})[w.ch] === c.id;
  const list = (h, xs, cls) => xs && xs.length ? `<div class="td-sec${cls ? " " + cls : ""}"><h4>${h}</h4><ul>${xs.map(x => `<li>${esc(human(String(x)))}</li>`).join("")}</ul></div>` : "";
  const follow = (c.follow || []), fl = follow.length > 4 ? `<div class="td-sec"><h4>따라 할 것</h4><ul>${follow.slice(0, 4).map(x => `<li>${esc(human(String(x)))}</li>`).join("")}</ul><details class="more"><summary>${follow.length - 4}개 더 보기</summary><ul class="in">${follow.slice(4).map(x => `<li>${esc(human(String(x)))}</li>`).join("")}</ul></details></div>` : list("따라 할 것", follow);
  const ad = Object.entries(c.adapt || {}), hit = k => w && (k.includes(sh) || (chOf(w.ch).fit || []).some(m => k.includes(m.split("·")[0])));
  const adapt = ad.length ? `<div class="td-sec"><h4>매체마다 바꾸는 법</h4><ul>${ad.map(([k, v]) => `<li${hit(k) ? ' class="hit"' : ""}><b>${esc(k)}</b>${hit(k) ? ` <span class="pill me">${esc(sh)}</span>` : ""} ${esc(human(String(v)))}</li>`).join("")}</ul></div>` : "";
  const layers = `<div class="td-sec"><h4>층마다 이 템플릿이 주는 것</h4><ul class="td-ly">${tplLayers().map(l => L[l.id]
      ? `<li><b>${esc(l.name)}</b>${(L[l.id].subs || []).length ? ` <small class="muted">${esc((L[l.id].subs || []).map(s => ((l.subs || []).find(x => x.id === s) || {}).name || s).join(" · "))}</small>` : ""}<span>${esc(L[l.id].say)}</span></li>`
      : `<li class="no"><b>${esc(l.name)}</b><span>이 템플릿엔 없어요</span></li>`).join("")}</ul></div>`;
  const borrow = (c.borrow || []).length ? `<div class="td-sec"><h4>구간별로 빌려 쓸 것</h4><ul>${c.borrow.map(x => `<li><b>${esc(x.part || "")}</b> ${esc(human(String(x.what || x)))}</li>`).join("")}</ul></div>` : "";
  const pics = tplPics(c).length ? `<div class="td-pics${c.tall ? " tall" : ""}">${tplImgs(c, tplPics(c), c.name + " 장면")}${tplNoPic(c, false)}</div>` : `<div class="td-pics txt"><p class="small muted">그림이 없는 템플릿이에요 — 아래 꼭 지킬 숫자와 따라 할 것을 보고 골라요.</p></div>`;
  const tff = tfOn(r) && tfGet(w), tfok = tff && tfSlotOk(tff.slot, c), tfin = tfok && tfSlotId(tff, tff.slot) === c.id;
  const put = tff ? tfok ? `<button type="button" class="btn primary" data-tfput="${esc(c.id)}" data-tfback="1">${tfin ? "✓ 넣음 · 빼기" : `＋ 내 조합 「${esc(tfSlotName(tff, tff.slot))}」에 넣기`}</button>`
    : `<p class="small muted">내 조합의 지금 칸(${esc(tfSlotName(tff, tff.slot))})엔 안 맞아요 — 왼쪽에서 다른 칸을 고르세요.</p>` : "";
  const act = w && c.part ? `${put}<p class="small muted">🧩 장면 하나에 얹는 효과예요. 편 전체가 아니라 「내 조합」에서 구간의 🎬 칸을 골라 넣어요.</p>` : w ? `${put}<button type="button" class="btn${put ? "" : " primary"}" ${tplUseOpts(r, c) ? `data-tpluo="${esc(c.id)}" aria-expanded="${!!(TU && TU.id === c.id)}"` : `data-tpluse="${esc(c.id)}"`}>▶ 이 편 ${esc(sh)}에 바로 쓰기</button>${def ? `<span class="pill me">📌 ${esc(sh)} 기본</span>` : `<button type="button" class="btn" data-tpldef="${esc(c.id)}">📌 ${esc(sh)} 기본값으로</button>`}`
    : `<p class="small muted">편 화면의 SNS 칸에서 「🧩 창고에서 고르기」로 들어오면 그 편에 바로 쓸 수 있어요.</p>`;
  return `<div class="tpl-dlg" role="dialog" aria-modal="true" aria-labelledby="td-nm"><a class="tpl-shade" href="${esc(close)}" aria-label="닫기" tabindex="-1"></a><div class="tpl-box">
    <a class="btn td-x" href="${esc(close)}" aria-label="닫기">✕</a>
    <div class="td-top">${pics}<div class="td-info"><h2 id="td-nm">${esc(c.name)}</h2><p class="small muted">${esc(c.byName || c.ref || "참고 채널")}${tplTagOf(c) ? " · " + esc(tplTagOf(c)) : ""}${c.set ? (c.parts ? ` · 세트 ${c.parts}장` : " · 세트") : ""}${tplMedia(c).length ? " · " + esc(tplMedia(c).join(" · ")) : ""}</p>
      <p class="td-intro">${esc(c.intro)}</p><div class="btns">${act}${tplLearn(c)}${c.url ? `<a class="btn" href="${esc(c.url)}" target="_blank" rel="noopener">원본 보기 ↗</a>` : ""}</div>${w && TU && TU.id === c.id && tplUseOpts(r, c) ? tplUseBox(r, c) : ""}
      ${c.fits ? `<p class="small td-fits"><b>언제 쓰나</b> ${esc(human(c.fits))}</p>` : ""}</div></div>
    ${layers}<div class="td-cols" data-learnpick data-learntitle="${esc(c.name)}">${fl}<div>${list("꼭 지킬 숫자", c.keep, "keep")}${list("따라 하지 않을 것", c.avoid)}${c.careful ? `<div class="td-sec"><h4>조심할 것</h4><p class="small">${esc(human(c.careful))}</p></div>` : ""}</div><div>${adapt}${borrow}</div></div>
  </div></div>`;
}

/* ▶ 바로 쓰기 고르기 — 영상이면 ① 구간(선택) ② 이 템플릿에서 쓸 몫(🧩 대본+연출 모두 / 📝 대본만 · 대본 층이 없으면 🎬 연출만) ③ 🎬 다른 연출 템플릿 추가를 💡 추천과 왜 와 함께 고르고
   문안만 채운다 — 보내기는 동욱 (2026-12-25 동욱 「구간별 탬플릿은 대본 연출 모두 대본만 , 연출템플릿추가 … 추천 … 모든앱에 적용해」 · 기획 앱 구간 창과 같은 말).
   글 채널 · 블로그 · 카드뉴스 · 썸네일처럼 영상이 아닌 템플릿은 예전처럼 누르면 바로 채운다. */
let TU = null;   // { id, part, use: both|script|story, story: 더할 연출 템플릿 id }
const TU_PARTS = ["훅", "본론", "사례", "정리", "마무리"];
const tplVideo = c => tplMedia(c).some(m => TVID.includes(m));
const tplStoryLys = c => Object.keys(c.layers || {}).filter(k => k !== "script");
const tplUseOpts = (r, c) => !!(r.w && c && !tplText(r.w.ch) && tplVideo(c) && Object.keys(c.layers || {}).length);
const tplLyNames = ks => ks.map(k => tplLayer(k).name).join(" · ");
function tplStoryCands(r, c){   // 연출 몫이 있는 다른 영상 템플릿 — 같은 영상 유형 › 이 채널이 만든 것 › 이 SNS 에 맞는 매체 순
  const w = r.w, fit = tplFit(w.ch), vt = tplVtOf(c);
  return tplCards().filter(x => x.id !== c.id && !x.part && tplVideo(x) && tplStoryLys(x).length)
    .map((x, i) => ({ x, i, s: (vt !== "-" && tplVtOf(x) === vt ? 4 : 0) + (tplMine(x, w.bid) ? 2 : 0) + (fit.includes(x) ? 1 : 0) })).sort((a, b) => b.s - a.s || a.i - b.i).map(a => a.x);
}
function tplStoryWhy(r, c, x){
  const g = tplVts().find(v => v.id === tplVtOf(x));
  return [g && tplVtOf(x) === tplVtOf(c) ? `같은 영상 유형(${g.name})` : "", tplMine(x, r.w.bid) ? "내 채널이 만든 것" : "", tplFit(r.w.ch).includes(x) ? `${chShort(r.w.ch)}에 맞는 매체` : "", `연출 층: ${tplLyNames(tplStoryLys(x))}`].filter(Boolean).join(" · ");
}
function tplUseRec(r, c){
  const sc = !!(c.layers || {}).script, sl = tplStoryLys(c).length, x = tplStoryCands(r, c)[0];
  if (sc && sl) return { use: "both", story: "", why: "이 템플릿에 대본과 연출이 다 있어요 — 한 원본으로 맞추면 말과 화면이 어긋나지 않아요." };
  if (sc) return { use: "script", story: x ? x.id : "", why: x ? `이 템플릿은 대본 층만 있어요 — 연출은 「${x.name}」에서 더해요 (${tplStoryWhy(r, c, x)}).` : "이 템플릿은 대본 층만 있어요 — 더할 연출 템플릿이 창고에 아직 없어 연출은 지금 하던 대로예요." };
  return { use: "story", story: "", why: "이 템플릿엔 대본 층이 없어요 — 🎬 연출만 가져오고 대본은 이 편 대본 그대로예요." };
}
function tplUseBox(r, c){
  const t = TU, sc = !!(c.layers || {}).script, sl = tplStoryLys(c), rec = tplUseRec(r, c), xs = tplStoryCands(r, c), sx = t.story && tplById(t.story);
  const chip = (k, v, label, on) => `<button type="button" class="chip" aria-pressed="${on}" data-tu="${k}" data-v="${esc(v)}">${esc(label)}</button>`;
  const parts = [...new Set([...(c.borrow || []).map(b => String(b.part || "").trim()).filter(Boolean), ...TU_PARTS])];
  const bor = t.part && (c.borrow || []).find(b => b.part === t.part);
  const uses = sc && sl.length ? chip("use", "both", "🧩 대본+연출 모두", t.use === "both") + chip("use", "script", "📝 대본만", t.use === "script")
    : `<p class="small muted">${sc ? "📝 이 템플릿은 대본 층만 있어요 — 대본만 가져와요." : `🎬 이 템플릿엔 대본 층이 없어요 — 연출(${esc(tplLyNames(sl))})만 가져오고 대본은 이 편 대본 그대로예요.`}</p>`;
  const same = t.use === rec.use && (t.story || "") === rec.story;
  const story = t.use === "story" ? "" : `<h4>③ 🎬 연출 템플릿 추가 <small class="muted">(선택 · 다른 원본도 돼요)</small></h4>${xs.length
    ? `<select data-tus aria-label="더할 연출 템플릿"><option value="">더하지 않음${t.use === "both" ? " — 위 템플릿 연출 그대로" : ""}</option>${xs.map((x, i) => `<option value="${esc(x.id)}"${x.id === t.story ? " selected" : ""}>${i === 0 ? "💡 " : ""}${esc(x.name)}</option>`).join("")}</select>${sx ? `<p class="small muted">왜: ${esc(tplStoryWhy(r, c, sx))}</p>` : ""}`
    : `<p class="small muted">창고에 더할 연출 템플릿이 아직 없어요.</p>`}`;
  const say = `채울 문안: ${t.part ? `「${t.part}」 구간에 ` : "영상 전체에 "}「${c.name}」${t.use === "script" ? " 📝 대본만" : t.use === "story" ? " 🎬 연출만" : " 대본+연출"}${sx ? ` + 🎬 「${sx.name}」 연출` : ""}`;
  return `<div class="td-use" id="td-use" role="group" aria-label="바로 쓰기 고르기">
    <p class="td-rec"><b>💡 추천</b> ${esc(rec.use === "both" ? "🧩 대본+연출 모두" : rec.use === "script" ? "📝 대본만" : "🎬 연출만")}${rec.story ? ` + 🎬 「${esc((tplById(rec.story) || {}).name || "")}」` : ""}<small>왜: ${esc(rec.why)}</small>${same ? "" : `<button type="button" class="btn" data-tu="rec" data-v="">💡 추천대로</button>`}</p>
    <h4>① 영상 구간 <small class="muted">(선택 — 안 고르면 영상 전체)</small></h4><div class="chips">${chip("part", "", "영상 전체", !t.part)}${parts.map(p => chip("part", p, p, t.part === p)).join("")}</div>${bor ? `<p class="small muted">이 템플릿이 「${esc(bor.part)}」에 빌려 주는 것: ${esc(human(String(bor.what || "")))}</p>` : ""}
    <h4>② 이 템플릿에서 쓸 몫</h4><div class="chips">${uses}</div>${story}
    <p class="small td-say">${esc(say)}</p>
    <div class="btns"><button type="button" class="btn primary" data-tpluse="${esc(c.id)}">✍️ 같이 하기 칸에 문안 채우기</button><button type="button" class="btn" data-tu="close" data-v="">닫기</button></div>
    <p class="small muted">보내지 않아요 — 편 화면의 같이 하기 칸에 글만 채워요. 보내기는 직접 눌러요.</p></div>`;
}
function tplUsePaint(){ const el = document.getElementById("td-use"), r = route(), c = TU && tplById(TU.id); if (el && c && r.w) el.outerHTML = tplUseBox(r, c); else safeRender(); }
function tplUseSay(c, o){   // ② ③ 고른 것을 문안 한 덩이로 — 대본 층이 없는 템플릿에는 대본을 약속하지 않는다
  const bor = o.part && (c.borrow || []).find(b => b.part === o.part), sx = o.story && tplById(o.story);
  const part = o.part ? ` 대상 구간: 「${o.part}」만 — 다른 구간은 지금 그대로 둬.${bor ? ` 이 구간에 빌려 쓸 것: ${human(String(bor.what || ""))}.` : ""}` : "";
  const what = o.use === "script" ? " 이 템플릿에서는 📝 대본 흐름만 가져와 — 이 템플릿의 연출은 가져오지 마."
    : o.use === "story" ? ` 이 템플릿에는 대본 층이 없으니 🎬 연출(${tplLyNames(tplStoryLys(c))})만 가져와 — 대본은 이 편 대본 그대로 둬.`
    : ` 이 템플릿에서 대본과 연출(${tplLyNames(Object.keys(c.layers || {}))})을 모두 가져와.`;
  return part + what + (sx ? ` 🎬 연출은 템플릿 창고의 「${sx.name}」 템플릿(${tplLyNames(tplStoryLys(sx))})에서 더해${o.use === "both" ? " — 위 템플릿 연출과 겹치면 이쪽이 먼저" : ""}.` : "");
}

/* ── 🎛 템플릿 워크플로우 (2026-12-28 동욱 「기획과 촬영등 탬플릿이 진행되는 일들은 이렇게 힉스필드나 드리미처럼 워크플로우로 갖추자. 소재와 탬플릿 프롬프트 등을 넣는 방식으로
   … 대본이든 연출이든 각 카테고리별 추천별 등등으로 내가 지정해서 넣으면 그 템플릿과 소재등이 결합해서 결과물이 되게」 · 참고 = 드리미나 「이 템플릿 다시 만들기」 ·
   기획 앱 content-tplflow.js 와 같은 말).
   편 영상 SNS 칸에서 창고로 오면(#tpl/w/…) 왼쪽 「🧩 내 조합」 + 오른쪽 기존 카드 갤러리(거르기 · 영상 유형 · 분류 그대로).
   ① 전체 📝 대본 · 🎬 연출 템플릿 ② 펼치는 구간마다 📝 · 🎬 · 대본 지시 · 연출 지시 · 이 구간 소재 ③ 📚 소재 ④ ✍️ 추가 지시 ⑤ 결과 미리보기 → 같이 하기 칸에 문안만 채운다.
   칸을 고르고 그림 카드의 「＋ 넣기」 · 💡 추천 · 자세히 창 「＋ 넣기」로 넣는다. 초안은 이 기기 메모리에만(저장 · 전송 없음) — 보내기는 동욱.
   폰 · 좁은 화면은 「🧩 내 조합 / 🖼 템플릿 고르기」 두 칸을 위 단추로 바꾼다. */
const TF_MAX = 12, TFS = {};
const tfOn = r => !!(r && r.w && TPL && !tplText(r.w.ch) && (chOf(r.w.ch).fit || []).some(m => TVID.includes(m)));
const tfGet = w => { const k = [w.bid, w.key, w.ch].join("|"); return TFS[k] || (TFS[k] = { slot: "all-script", script: "", story: "", mat: "", prompt: "", parts: [], open: {}, pane: "gal" }); };
const tfSide = s => /story$/.test(s) ? "story" : "script";
const tfPartOf = (f, s) => { const m = /^p(\d+)-/.exec(s || ""); return m ? f.parts[+m[1]] || null : null; };
const tfSlotOk = (s, c) => !!c && (!c.part || /^p\d/.test(s)) && (tfSide(s) === "script" ? !!(c.layers || {}).script : tplVideo(c) && tplStoryLys(c).length > 0);
function tfSlotId(f, s){ if (s === "all-script") return f.script; if (s === "all-story") return f.story; const p = tfPartOf(f, s); return p ? p[tfSide(s)] || "" : ""; }
function tfSlotSet(f, s, id){ if (s === "all-script") f.script = id; else if (s === "all-story") f.story = id; else { const p = tfPartOf(f, s); if (p) p[tfSide(s)] = id; } }
function tfSlotName(f, s){ const sd = tfSide(s) === "script" ? "📝 대본" : "🎬 연출"; if (/^all-/.test(s)) return "전체 · " + sd; const p = tfPartOf(f, s); return p ? `${p.part} · ${sd}` : sd; }
const tfSlots = f => ["all-script", "all-story", ...f.parts.flatMap((p, i) => [`p${i}-script`, `p${i}-story`])];
function tfUsed(f){ const m = {}; tfSlots(f).forEach(s => { const id = tfSlotId(f, s); if (id) (m[id] = m[id] || []).push(/^all-/.test(s) ? "전체 " + (tfSide(s) === "script" ? "📝" : "🎬") : tfPartOf(f, s).part + " " + (tfSide(s) === "script" ? "📝" : "🎬")); }); return m; }
const tfCount = f => tfSlots(f).filter(s => tfSlotId(f, s)).length;
const tfHas = f => tfCount(f) > 0 || !!(f.mat.trim() || f.prompt.trim()) || f.parts.some(p => (p.say || p.dir || p.mat || "").trim());
/* 💡 이 칸 추천 — 📌 채널 기본 › 같이 고른 템플릿과 같은 영상 유형 › 이 구간에 빌려 주는 것 › 내 채널이 만든 것 › 이 SNS 에 맞는 매체 */
function tfRecs(r, f, s){
  const w = r.w, fit = tplFit(w.ch), defId = (bset(w.bid).tpl || {})[w.ch], p = tfPartOf(f, s), cur = tfSlotId(f, s);
  const other = tplById(tfSide(s) === "script" ? (p ? p.story : "") || f.story : (p ? p.script : "") || f.script), vt = other ? tplVtOf(other) : "-";
  return tplCards().filter(c => c.id !== cur && tfSlotOk(s, c)).map((c, i) => {
    const g = tplVts().find(v => v.id === tplVtOf(c)), bor = p && (c.borrow || []).find(b => b.part === p.part);
    const why = [c.id === defId ? `📌 ${chShort(w.ch)} 기본` : "", vt !== "-" && tplVtOf(c) === vt && g ? `같이 고른 템플릿과 같은 유형(${g.name})` : "", bor ? `「${p.part}」에 빌려 주는 것: ${human(String(bor.what || ""))}` : "",
      tplMine(c, w.bid) ? "내 채널이 만든 것" : "", fit.includes(c) ? `${chShort(w.ch)}에 맞는 매체` : ""].filter(Boolean);
    return { c, i, why, s: (c.id === defId ? 16 : 0) + (why[1] ? 8 : 0) + (bor ? 4 : 0) + (tplMine(c, w.bid) ? 2 : 0) + (fit.includes(c) ? 1 : 0) };
  }).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, 3);
}
/* 넣기 · 빼기 — 대본+연출이 다 있는 템플릿을 📝 칸에 넣고 같은 쪽 🎬 칸이 비었으면 🎬 에도 같이 (알림으로 알린다 · 빼면 된다) */
function tfPut(r, id){
  const f = tfGet(r.w), s = f.slot, c = tplById(id); if (!c) return;
  if (!tfSlotOk(s, c)) { toast(`「${c.name}」은(는) 「${tfSlotName(f, s)}」 칸에 안 맞아요 — 왼쪽에서 다른 칸을 고르세요.`); return; }
  if (tfSlotId(f, s) === id) { tfSlotSet(f, s, ""); toast(`「${tfSlotName(f, s)}」에서 뺐어요`); return; }
  tfSlotSet(f, s, id);
  const twin = s.replace(/script$/, "story");
  if (tfSide(s) === "script" && twin !== s && !tfSlotId(f, twin) && tfSlotOk(twin, c)) { tfSlotSet(f, twin, id); toast(`「${c.name}」 → 「${tfSlotName(f, s)}」 · 연출도 이 템플릿으로 같이 넣었어요 (🎬 칸에서 뺄 수 있어요)`); }
  else toast(`「${c.name}」 → 「${tfSlotName(f, s)}」 — 아래 결과 미리보기에 바로 보여요`);
}
function tfPartAdd(f, name){
  name = String(name || "").trim().slice(0, 20); if (!name) return;
  if (f.parts.some(p => p.part === name)) { toast(`「${name}」 구간은 이미 있어요`); return; }
  if (f.parts.length >= TF_MAX) { toast(`구간은 ${TF_MAX}곳까지예요 — 안 쓰는 구간을 빼고 더해 주세요`); return; }
  f.parts.push({ part: name, script: "", story: "", say: "", dir: "", mat: "" }); const i = f.parts.length - 1; f.open = { [i]: true }; f.slot = `p${i}-script`;
}
function tfPartDel(f, i){
  const p = f.parts[i]; if (!p) return;
  if ((p.script || p.story || p.say || p.dir || p.mat) && !confirm(`「${p.part}」 구간에 고른 템플릿 · 지시가 있어요. 뺄까요?`)) return;
  f.parts.splice(i, 1); f.open = {}; f.slot = "all-script";
}
/* 결과 — 미리보기와 채우기가 같은 계산 */
function tfSay(r, f){
  const w = r.w, wk = workOf(w.bid, w.key), make = chOf(w.ch).make || "올릴 것", how = (bset(w.bid).how || {})[w.ch] || "auto";
  const howT = how === "auto" ? "Brainy가 알아서 — 맞는 도구가 없으면 도구를 더 붙여도 돼(붙이기 전에 한 줄로 알려 줘)" : `${howName(how)}로`;
  const nm = id => { const c = tplById(id); return c ? `「${c.name}」` : `「${id}」(창고에서 빠짐)`; };
  const side = (sid, tid) => { const c = tplById(sid), d = tplById(tid), out = [];
    if (sid) out.push(`📝 대본은 ${nm(sid)} 템플릿의 대본 흐름${c && (c.layers || {}).script && c.layers.script.say ? `(${human(String(c.layers.script.say))})` : ""}`);
    if (tid) out.push(`🎬 연출은 ${nm(tid)} 템플릿의 ${d ? tplLyNames(tplStoryLys(d)) : "연출"}`);
    if (sid && !tid && c && tplStoryLys(c).length) out.push(`${nm(sid)}의 연출은 가져오지 마`);
    return out; };
  const L = [`「${wk ? wk.title : w.key}」 편 ${w.ch} 결과물(${make})을 템플릿 창고의 아래 조합 · 소재 · 지시를 합쳐 만들어 줘.`];
  const all = side(f.script, f.story); L.push(all.length ? "■ 영상 전체: " + all.join(" · ") + "." : "■ 영상 전체: 따로 고른 템플릿 없음 — 지금 하던 대로.");
  const ps = f.parts.map(p => { const bits = side(p.script, p.story), bor = p.script && ((tplById(p.script) || {}).borrow || []).find(b => b.part === p.part);
    if (bor) bits.push(`빌려 쓸 것: ${human(String(bor.what || ""))}`);
    if (p.say.trim()) bits.push(`대본 지시: ${p.say.trim()}`); if (p.dir.trim()) bits.push(`연출 지시: ${p.dir.trim()}`); if (p.mat.trim()) bits.push(`이 구간 소재: ${p.mat.trim()}`);
    return bits.length ? `- 「${p.part}」: ${bits.join(" · ")}` : ""; }).filter(Boolean);
  if (ps.length) L.push("■ 구간마다 (적지 않은 구간은 영상 전체 기준 그대로):", ...ps);
  if (f.mat.trim()) L.push("■ 📚 쓸 소재: " + f.mat.trim());
  if (f.prompt.trim()) L.push("■ ✍️ 추가 지시: " + f.prompt.trim());
  L.push(`만드는 방법: ${howT}. 템플릿 카드의 따라 할 것 · 매체마다 바꾸는 법(${chShort(w.ch)}) · 꼭 지킬 숫자를 지키고, 내가 직접 쓴 문장과 지시가 없는 부분은 그대로 둬. 다 만들면 이 편 폴더에 남겨 줘. 보고에 쓴 도구 · 스킬도 적어 줘.`);
  return L.join("\n");
}
/* 같이 하기 칸에 쓰던 글은 지우지 않는다 — 있으면 묻고 그 뒤에 이어 붙인다(취소하면 채우지 않음). 바로 쓰기 · 워크플로우 둘 다 이 길 */
function tplFillSafe(w, text){
  const id = talkId(w.bid, w.key), ta = document.getElementById("talk-in");
  const now = String((TALK_DRAFT[id] != null ? TALK_DRAFT[id] : TALK && TALK.id === id && ta ? ta.value : "") || "").replace(/\s+$/, "");
  if (!now.trim()) return text;
  if (now.includes(text)) return now;
  if (!confirm("같이 하기 칸에 쓰던 글이 있어요.\n확인 = 쓰던 글 뒤에 이어 붙이기 · 취소 = 채우지 않기(쓰던 글 그대로)")) return null;
  return now + "\n\n" + text;
}
function tfFill(r){
  const w = r.w, f = tfGet(w), b = brandOf(w.bid), wk = workOf(w.bid, w.key);
  if (!b || !wk) { toast("그 편을 못 찾았어요."); return; }
  if (!tfHas(f)) { toast("넣은 템플릿 · 소재 · 지시가 없어요 — 칸을 고르고 그림에서 「＋ 넣기」를 눌러요"); return; }
  const text = tplFillSafe(w, tfSay(r, f)); if (text == null) return;
  talkFillNext = { id: talkId(w.bid, w.key), text, to: b.team ? "team" : "brainy" };
  SEL.chv[w.key] = w.ch; TU = null;
  location.hash = wHash(w.bid, w.key).slice(1);
}
/* 그리기 */
function tfMiniPic(c){ const u = c && tplPics(c)[0]; return u ? `<span class="tf-pic"><img src="${esc(u)}" alt="" loading="lazy" onerror="this.remove()"></span>` : `<span class="tf-pic none" aria-hidden="true">${c ? "🧩" : "＋"}</span>`; }
function tfSlotRow(r, f, s){
  const id = tfSlotId(f, s), c = id && tplById(id), on = f.slot === s;
  return `<div class="tf-slot${on ? " on" : ""}"><button type="button" class="tf-sb" data-tfslot="${esc(s)}" aria-pressed="${on}">${tfMiniPic(c)}<span><small>${esc(tfSide(s) === "script" ? "📝 대본 템플릿" : "🎬 연출 템플릿")}</small><b>${esc(c ? c.name : id ? id + " (창고에서 빠짐)" : on ? "지금 고르는 칸 · 템플릿 그림에서 넣기" : "비어 있음 · 눌러서 고르기")}</b></span></button>${id
    ? `${c ? `<a class="btn" href="${esc(tplHash(r, { s: id }))}" aria-label="${esc(c.name)} 자세히">자세히</a>` : ""}<button type="button" class="btn" data-tfclr="${esc(s)}" aria-label="${esc(tfSlotName(f, s))} 빼기">빼기</button>` : ""}</div>`;
}
function tfRecBox(r, f){
  const rs = tfRecs(r, f, f.slot);
  return `<div class="tf-rec"><p class="small"><b>💡 「${esc(tfSlotName(f, f.slot))}」 추천</b></p>${rs.length ? `<ul>${rs.map(x => `<li><button type="button" class="btn" data-tfput="${esc(x.c.id)}">＋ ${esc(x.c.name)}</button><small class="muted">${esc(x.why.join(" · ") || "창고에서 맞는 것")}</small></li>`).join("")}</ul>` : `<p class="small muted">이 칸에 맞는 템플릿이 창고에 아직 없어요.</p>`}</div>`;
}
function tfPanel(r){
  const f = tfGet(r.w), sh = chShort(r.w.ch), wk = workOf(r.w.bid, r.w.key);
  const ta = (k, v, ph, i) => `<textarea data-tfin="${k}"${i != null ? ` data-i="${i}"` : ""} rows="2" maxlength="1000" placeholder="${esc(ph)}" aria-label="${esc(ph)}">${esc(v)}</textarea>`;
  const have = f.parts.map(p => p.part), sug = [...new Set([...tplCards().filter(c => [f.script, f.story].includes(c.id)).flatMap(c => (c.borrow || []).map(b => String(b.part || "").trim())), ...TU_PARTS])].filter(p => p && !have.includes(p));
  const parts = f.parts.map((p, i) => `<details class="tf-part" data-i="${i}"${f.open[i] ? " open" : ""}><summary><b>${esc(p.part)}</b><small class="muted">${esc([p.script && "📝", p.story && "🎬", (p.say || p.dir || p.mat).trim() && "✍️"].filter(Boolean).join(" ") || "비어 있음")}</small></summary>
      ${tfSlotRow(r, f, `p${i}-script`)}${tfSlotRow(r, f, `p${i}-story`)}${ta("say", p.say, `「${p.part}」 대본 지시 (예: 질문 한 줄로 시작)`, i)}${ta("dir", p.dir, `「${p.part}」 연출 지시 (예: 손 클로즈업 3초)`, i)}${ta("mat", p.mat, `「${p.part}」에 쓸 소재`, i)}
      <button type="button" class="btn" data-tfdel="${i}">이 구간 빼기</button></details>`).join("");
  return `<aside class="tf" aria-label="내 조합"><div class="tf-hd"><h3>🧩 내 조합</h3><small class="muted">${esc(wk ? "「" + wk.title + "」 편" : "")} · ${esc(sh)} · 저장 · 전송 없음</small></div>
    <p class="small muted">칸을 고르고 템플릿 그림(🖼)의 「＋ 넣기」나 💡 추천으로 넣어요. 결과는 맨 아래에 바로 보여요.</p>
    <h4>① 영상 전체 템플릿</h4>${tfSlotRow(r, f, "all-script")}${tfSlotRow(r, f, "all-story")}${tfRecBox(r, f)}
    <h4>② 구간마다 따로 <small class="muted">(선택 · 펼쳐서 📝 · 🎬 · 지시)</small></h4>${parts}
    <div class="chips tf-add">${sug.map(p => `<button type="button" class="chip" data-tfadd="${esc(p)}">＋ ${esc(p)}</button>`).join("")}<span class="tf-new"><input data-tfnew maxlength="20" placeholder="다른 구간 이름" aria-label="다른 구간 이름"><button type="button" class="btn" data-tfadd="">더하기</button></span></div>
    <h4>③ 📚 내 소재</h4>${ta("mat", f.mat, "쓸 사례 · 숫자 · 현장 이야기 · 출처")}
    <h4>④ ✍️ 추가 지시</h4>${ta("prompt", f.prompt, "바꾸고 싶은 것을 말로 (예: 말투는 더 담백하게)")}
    <h4>⑤ 결과 미리보기 <small class="muted">— 같이 하기 칸에 이대로 채워요</small></h4><pre class="tf-prev" id="tf-prev" aria-live="polite">${esc(tfSay(r, f))}</pre>
    <div class="btns"><button type="button" class="btn primary" data-tffill="1">✍️ 같이 하기 칸에 문안 채우기</button>${tfHas(f) ? `<button type="button" class="btn" data-tfreset="1">처음부터</button>` : ""}</div>
    <p class="small muted">보내지 않아요 — 편 화면 같이 하기 칸에 글만 채워요(쓰던 글이 있으면 묻고 뒤에 붙여요). 보내기는 직접 눌러요.</p></aside>`;
}
function tfCardWrap(r, f, c, html){
  const ok = tfSlotOk(f.slot, c), here = tfSlotId(f, f.slot) === c.id, used = tfUsed(f)[c.id];
  return `<div class="tcw${ok ? "" : " no"}${used ? " used" : ""}">${html}${used ? `<span class="tc-used">✓ ${esc(used.join(" · "))}</span>` : ""}<button type="button" class="btn tc-put" data-tfput="${esc(c.id)}"${ok ? "" : " disabled"}>${ok ? here ? `✓ 넣음 · 빼기` : `＋ ${esc(tfSlotName(f, f.slot))}에 넣기` : `${esc(c.part ? "구간의 🎬 칸에 넣어요" : tfSide(f.slot) === "script" ? "대본 층 없음" : "연출 층 없음")}`}</button></div>`;
}
function tfRepaint(){ const y = window.scrollY, a = document.querySelector(".tf"), st = a ? a.scrollTop : 0; safeRender(); const b = document.querySelector(".tf"); if (b) b.scrollTop = st; window.scrollTo(0, y); }

/* 쓰기 — 같이 하기 칸에 말을 채우고 그 편으로 (보내기는 동욱) */
function tplUse(r, id){
  const w = r.w, c = tplById(id); if (!w || !c) return;
  const b = brandOf(w.bid), wk = workOf(w.bid, w.key); if (!b || !wk) { toast("그 편을 못 찾았어요."); return; }
  const how = (bset(w.bid).how || {})[w.ch] || "auto", make = chOf(w.ch).make || "올릴 것";
  const howT = how === "auto" ? "Brainy가 알아서 — 맞는 도구가 없으면 도구를 더 붙여도 돼(붙이기 전에 한 줄로 알려 줘)" : `${howName(how)}로`;
  const ly = Object.keys(c.layers || {}).map(k => tplLayer(k).name).join(" · "), o = TU && TU.id === c.id && tplUseOpts(r, c) ? TU : null;
  const text = tplFillSafe(w, `「${wk.title}」 편 ${w.ch} 결과물(${make})을 템플릿 창고의 「${c.name}」 템플릿대로 만들어 줘.${o ? tplUseSay(c, o) : ly ? ` 이 템플릿에서 가져올 층: ${ly}.` : ""} 만드는 방법: ${howT}. 템플릿 카드의 따라 할 것 · 매체마다 바꾸는 법(${chShort(w.ch)}) · 꼭 지킬 숫자를 지키고, 다 만들면 이 편 폴더에 남겨 줘. 보고에 쓴 도구 · 스킬도 적어 줘.`);
  if (text == null) return;   // 쓰던 글을 지키려고 채우지 않음
  TU = null;
  talkFillNext = { id: talkId(w.bid, w.key), text, to: b.team ? "team" : "brainy" };
  SEL.chv[w.key] = w.ch;
  location.hash = wHash(w.bid, w.key).slice(1);
}

document.addEventListener("click", e => {
  const t = e.target.closest("[data-tgm],[data-tgv],[data-tpluse],[data-tpluo],[data-tu],[data-tpldef],[data-tplback]"); if (!t) return;
  const d = t.dataset, r = route();
  if (d.tpluo) { const c = tplById(d.tpluo); if (TU && TU.id === d.tpluo) TU = null; else if (c && r.w) { const rc = tplUseRec(r, c); TU = { id: c.id, part: "", use: rc.use, story: rc.story }; }
    safeRender(); const u = document.getElementById("td-use"); if (u) u.scrollIntoView({ block: "nearest" }); return; }
  if (d.tu && TU) { const c = tplById(TU.id);
    if (d.tu === "close") { TU = null; safeRender(); return; }
    if (d.tu === "rec" && c) { const rc = tplUseRec(r, c); TU.use = rc.use; TU.story = rc.story; }
    if (d.tu === "part") TU.part = d.v;
    if (d.tu === "use") TU.use = d.v === "script" ? "script" : "both";
    tplUsePaint(); return; }
  if ("tgm" in d) { TG.m = d.tgm; safeRender(); return; }
  if ("tgv" in d) { TG.vt = d.tgv; safeRender(); return; }
  if (d.tpluse) return tplUse(r, d.tpluse);
  if (d.tpldef && r.w) return setSave(r.w.bid, "tpl", r.w.ch, d.tpldef);
  if (d.tplback) { const [key, ...ch] = d.tplback.split("|"); SEL.chv[key] = ch.join("|"); }   // 돌아가면 그 SNS 칸이 열린 채로
});
document.addEventListener("click", e => {   // 🎛 워크플로우 단추
  const t = e.target.closest("[data-tfslot],[data-tfput],[data-tfclr],[data-tfadd],[data-tfdel],[data-tfpane],[data-tffill],[data-tfreset]"); if (!t) return;
  const r = route(); if (!tfOn(r)) return;
  const d = t.dataset, f = tfGet(r.w), narrow = matchMedia("(max-width:1179px)").matches;
  if (d.tfslot) { f.slot = d.tfslot; if (narrow) f.pane = "gal"; tfRepaint(); if (narrow) { const m = document.querySelector(".tpl-main"); if (m) m.scrollIntoView({ block: "start" }); } return; }
  if (d.tfput) { tfPut(r, d.tfput); if (d.tfback) { location.hash = tplHash(r, { s: "" }).slice(1); return; } tfRepaint(); return; }
  if (d.tfclr) { tfSlotSet(f, d.tfclr, ""); f.slot = d.tfclr; tfRepaint(); return; }
  if ("tfadd" in d) { const n = d.tfadd || (document.querySelector("[data-tfnew]") || {}).value || ""; if (!n.trim()) { toast("더할 구간 이름을 써 주세요"); return; } tfPartAdd(f, n); tfRepaint(); return; }
  if (d.tfdel) { tfPartDel(f, +d.tfdel); tfRepaint(); return; }
  if (d.tfpane) { f.pane = d.tfpane === "flow" ? "flow" : "gal"; tfRepaint(); return; }
  if (d.tffill) return tfFill(r);
  if (d.tfreset) { if (!confirm("내 조합을 비우고 처음부터 할까요? (같이 하기 칸 글은 그대로)")) return; const k = [r.w.bid, r.w.key, r.w.ch].join("|"); delete TFS[k]; tfGet(r.w).pane = "flow"; tfRepaint(); }
});
document.addEventListener("toggle", e => { const el = e.target; if (!el.classList || !el.classList.contains("tf-part")) return; const r = route(); if (!tfOn(r)) return;
  const f = tfGet(r.w), i = +el.dataset.i; if (el.open) f.open[i] = true; else delete f.open[i]; }, true);
document.addEventListener("input", e => {   // 글칸 — 쓰는 즉시 초안에(다시 그려도 그대로) · 결과 미리보기만 새로
  const x = e.target.closest("[data-tfin]"); if (!x) return; const r = route(); if (!tfOn(r)) return;
  const f = tfGet(r.w), k = x.dataset.tfin, v = String(x.value || "");
  if (x.dataset.i != null) { const p = f.parts[+x.dataset.i]; if (p && ["say", "dir", "mat"].includes(k)) p[k] = v; } else if (k === "mat" || k === "prompt") f[k] = v;
  const pv = document.getElementById("tf-prev"); if (pv) pv.textContent = tfSay(r, f);
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.closest && e.target.closest("[data-tfnew]")) { e.preventDefault(); const b = document.querySelector('[data-tfadd=""]'); e.target.blur(); if (b) b.click(); } });
document.addEventListener("input", e => { const q = e.target.closest("[data-tgq]"); if (!q) return; TG.q = q.value; tplPaintList(); });
document.addEventListener("change", e => { const s = e.target.closest("[data-tgby]"); if (s) { TG.by = s.value; tplPaintList(); }
  const u = e.target.closest("[data-tus]"); if (u && TU) { TU.story = u.value; tplUsePaint(); const n = document.querySelector("[data-tus]"); if (n) n.focus(); } });
document.addEventListener("keydown", e => { if (e.key === "Escape" && route().v === "tpl" && route().s) location.hash = tplHash(route(), { s: "" }).slice(1); });
/* 찾기 · 만든 곳은 쓰는 중에도 바로 — 화면 전체를 다시 그리면 쓰던 칸을 잃으니 목록 · 개수 · 🎬 영상 유형 칩 수 · 왼쪽 분류 수만 바꾼다
   (2026-12-25 검수 — 찾은 뒤에도 유형 칩 수가 그대로였다) */
function tplPaintList(){
  const list = document.querySelector(".tpl-list"); if (!list) return;
  const tmp = document.createElement("div"); tmp.innerHTML = renderTpl(route());
  [".tpl-list", ".tpl-n", ".tpl-vt", ".tpl-side", '.tpl-lyrow[data-sx="tplk"]'].forEach(sel => { const a = document.querySelector(sel), b = tmp.querySelector(sel); if (a && b) a.innerHTML = b.innerHTML; });
}
