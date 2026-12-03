/* ── 대본 › ✏️ 직접 고치기 — 맥에 맡기지 않고 동욱이 덩어리마다 손으로 고친다 ──
   2026-12-03 동욱: 대본 카드마다 「✏️ 직접 고치기」 — 덩어리(장면)마다 제목 · 말할 요점 · 꼭 넣을 한 줄 · 웃음 비트 · 길이(초)가 입력칸으로.
   대본.json 글(scriptFmt 가 읽는 모양: 「## 제목 · 약 N초」 + 「- 말할 요점: …」 「  - 하위 줄」)을 덩어리로 나눠 칸에 넣고, 저장할 때 같은 모양으로 다시 붙인다 —
   모르는 줄(화면 지시 · 다른 이름 줄)은 그 자리 그대로 둔다.
   저장: ct.set scEdit {열쇠(추천 번호, 없으면 제목): {script, prev(고치기 전 글), at, by, ver: "동욱 직접 수정 (날짜)", rec, title, status}}
   → 맥 동기화가 볼트 <브랜드>/대본.json 그 대본의 script 를 바꾸고 버전 줄(versions)에 ver 를 더한다 → 편집 믹서 촬영실도 그 글을 본다.
   맥이 적기 전(대본.json 이 저장 시각보다 옛것)에는 앱이 고친 글을 겹쳐 보여 준다. 컨펌한 대본을 고치면 컨펌을 풀어 「컨펌 대기」로.
   쓰던 글은 이 기기에 임시 저장(localStorage ct.scDraft) — 다시 그려도 · 창을 닫아도 남는다. 「되돌리기」 = 고치기 전 판을 칸에 다시 불러오기.
   「✍️ 이 대본 고치기 · 첨삭」(맥 Claude 에게 보내기, cmd scriptedit)은 그대로 둔다. */
var SCE_F = [["pt", "말할 요점", /요점/], ["key", "꼭 넣을 한 줄", /꼭|한 줄/], ["lol", "웃음 비트", /웃음/]];
function scSid(x){ return x.rec || x.title }
function scEdits(){ return (SETS[cur] || {}).scEdit || {} }
/* 맥이 아직 대본.json 에 적지 않았으면 고친 글을 겹쳐 본다 */
function scEditView(x, sc){
  var ed = scEdits()[scSid(x)];
  if(ed && ed.script && (!sc.updatedAt || Date.parse(sc.updatedAt) < Date.parse(ed.at))) return Object.assign({}, x, { script: ed.script, status: ed.status || x.status, _pend: true });
  return x;
}
function scVerLine(x){
  var ed = scEdits()[scSid(x)], list = (Array.isArray(x.versions) ? x.versions : []).map(function(v){ return typeof v === "string" ? v : (v.note || v.label || v.by || "") + (v.at ? " (" + String(v.at).slice(0, 10) + ")" : "") }).filter(Boolean);
  if(ed && ed.ver && list.indexOf(ed.ver) < 0) list.push(ed.ver + (x._pend ? " · 볼트에 적는 중" : ""));
  return list.length ? "<p class=\"it-d sce-ver\">🕘 버전 · " + list.map(esc).join(" → ") + "</p>" : "";
}

/* 글 → 덩어리. 덩어리 머리 = 가장 많이 쓴 제목 표시(# · ## · ### · 【】) */
function sceParse(text){
  var lines = String(text || "").replace(/\r/g, "").split("\n"), cnt = {}, mk = null;
  function head(l){ var m = l.match(/^(#{1,4})\s+(.*)$/); if(m) return { mk: m[1], t: m[2] }; m = l.match(/^\s*【(.+)】\s*$/); return m ? { mk: "【】", t: m[1] } : null }
  lines.forEach(function(l){ var h = head(l); if(h) cnt[h.mk] = (cnt[h.mk] || 0) + 1 });
  Object.keys(cnt).forEach(function(k){ if(!mk || cnt[k] > cnt[mk] || (cnt[k] === cnt[mk] && k.length > mk.length)) mk = k });
  var pre = [], blocks = [], b = null, f = null;
  lines.forEach(function(l){
    var h = head(l);
    if(h && h.mk === mk){ var tm = String(h.t).match(/^(.*?)\s*·\s*(약\s*)?(\d+)\s*초\s*$/);
      b = { mk: mk, title: tm ? tm[1] : h.t, sec: tm ? tm[3] : "", about: tm ? !!tm[2] : true, order: [], f: {} }; blocks.push(b); f = null; return }
    if(!b){ if(!mk){ b = { mk: "", title: "", sec: "", about: true, order: [], f: {} }; blocks.push(b) } else { pre.push(l); return } }
    var m = l.match(/^[-*]\s+([^:：「」]{1,12})[:：]\s*(.*)$/), fd = m && SCE_F.filter(function(x){ return x[2].test(m[1]) && !b.f[x[0]] })[0];
    if(fd){ f = fd[0]; b.f[f] = { label: m[1].trim(), val: m[2] ? [m[2].trim()] : [] }; b.order.push({ f: f }); return }
    if(f && /^\s{2,}\S/.test(l)){ b.f[f].val.push(l.replace(/^\s*[-*]\s+/, "").trim()); return }   // 들여 쓴 하위 줄은 그 칸 글로
    f = null; b.order.push(l);
  });
  return { pre: pre, blocks: blocks.map(function(x){ return { mk: x.mk, title: x.title, sec: x.sec, about: x.about, order: x.order,
    label: SCE_F.reduce(function(o, d){ o[d[0]] = x.f[d[0]] ? x.f[d[0]].label : d[1]; return o }, {}),
    pt: x.f.pt ? x.f.pt.val.join("\n") : "", key: x.f.key ? x.f.key.val.join("\n") : "", lol: x.f.lol ? x.f.lol.val.join("\n") : "" } }) };
}
/* 덩어리 → 글 (scriptFmt 가 읽는 모양 그대로) */
function sceBuild(doc){
  function trimEnd(a){ a = a.slice(); while(a.length && !String(a[a.length - 1]).trim()) a.pop(); return a }
  function fieldLines(b, k){ var v = String(b[k] || "").split("\n").map(function(s){ return s.trim() }).filter(Boolean), lb = b.label[k];
    return !v.length ? [] : v.length === 1 ? ["- " + lb + ": " + v[0]] : ["- " + lb + ":"].concat(v.map(function(s){ return "  - " + s })) }
  var out = trimEnd(doc.pre).join("\n"), parts = out ? [out] : [];
  doc.blocks.forEach(function(b){
    var t = String(b.title || "").trim(), sec = String(b.sec || "").replace(/\D/g, ""), ln = [];
    if(t || b.mk){ var tt = t + (sec ? " · " + (b.about ? "약 " : "") + sec + "초" : ""); ln.push(b.mk === "【】" ? "【" + tt + "】" : (b.mk || "##") + " " + tt) }
    var used = {};
    b.order.forEach(function(o){ if(typeof o === "string") ln.push(o); else { used[o.f] = 1; ln = ln.concat(fieldLines(b, o.f)) } });
    var miss = [];   // 원래 없던 칸에 새로 쓴 것 — 덩어리 끝(빈 줄 앞)에
    SCE_F.forEach(function(d){ if(!used[d[0]]) miss = miss.concat(fieldLines(b, d[0])) });
    ln = trimEnd(ln).concat(miss);
    parts.push(ln.join("\n"));
  });
  return parts.join("\n\n") + "\n";
}

/* 임시 저장 — 이 기기에 브랜드 · 대본마다 */
function sceDrafts(){ return lsGet("ct.scDraft", {}) || {} }
function sceDraftKey(sid){ return cur + "|" + sid }
function sceDraftPut(){ var e = ui.sce; if(!e) return; var all = sceDrafts(); all[sceDraftKey(e.sid)] = { doc: e.doc, base: e.base, at: new Date().toISOString() }; lsPut("ct.scDraft", all) }
function sceDraftDel(sid){ var all = sceDrafts(); delete all[sceDraftKey(sid)]; lsPut("ct.scDraft", all) }

function sceEditorHtml(x){
  var e = ui.sce, d = e.doc, tot = d.blocks.reduce(function(t, b){ return t + (+String(b.sec || "").replace(/\D/g, "") || 0) }, 0);
  function fld(i, k, label, ph, rows){ var id = "sce-" + i + "-" + k;
    return "<label class=\"sce-l\" for=\"" + id + "\">" + esc(label) + "</label><textarea id=\"" + id + "\" data-sce=\"" + i + ":" + k + "\" rows=\"" + rows + "\" placeholder=\"" + esc(ph) + "\">" + esc(d.blocks[i][k] || "") + "</textarea>" }
  return "<div class=\"sce\" id=\"sce\"><div class=\"sce-top\"><b>✏️ 직접 고치는 중</b><span class=\"num muted\">덩어리 " + d.blocks.length + "개" + (tot ? " · 약 " + tot + "초" : "") + "</span></div>" +
    (e.restored ? "<p class=\"note\">임시 저장한 글을 불러왔어요 (" + esc(ago(e.restored)) + "). 처음부터 하려면 「되돌리기」를 누르세요.</p>" : "") +
    "<p class=\"lead\">쓰는 글은 이 기기에 바로 임시 저장돼요. 「저장」을 누르면 볼트의 대본 파일에 들어가고 편집 믹서 촬영실도 고친 대본을 봐요.</p>" +
    d.blocks.map(function(b, i){ var tid = "sce-" + i + "-title", sid = "sce-" + i + "-sec";
      return "<fieldset class=\"sce-b\"><legend>덩어리 " + (i + 1) + "</legend>" +
        "<div class=\"sce-row\"><div class=\"sce-t\"><label class=\"sce-l\" for=\"" + tid + "\">제목</label><input type=\"text\" id=\"" + tid + "\" data-sce=\"" + i + ":title\" value=\"" + esc(b.title || "") + "\" placeholder=\"예: 훅 — 첫 질문\"></div>" +
        "<div class=\"sce-s\"><label class=\"sce-l\" for=\"" + sid + "\">길이(초)</label><input type=\"text\" inputmode=\"numeric\" id=\"" + sid + "\" data-sce=\"" + i + ":sec\" value=\"" + esc(b.sec || "") + "\" placeholder=\"초\"></div></div>" +
        fld(i, "pt", b.label.pt, "한 줄에 하나씩", 4) + fld(i, "key", b.label.key, "이 덩어리에서 꼭 말할 한 줄", 2) + fld(i, "lol", b.label.lol, "웃음 포인트 (없으면 비워 두세요)", 2) + "</fieldset>" }).join("") +
    "<div class=\"acts sce-acts\"><button class=\"btn primary\" data-act=\"scesave\">저장</button><button class=\"btn\" data-act=\"sceundo\">↩ 되돌리기</button><button class=\"btn\" data-act=\"sceclose\">닫기</button></div></div>";
}
/* 카드 아래 단추 줄에 붙는 것 — 직접 고치기 · 고치기 전으로 */
function sceBtns(x){
  var sid = scSid(x), ed = scEdits()[sid], editing = ui.sce && ui.sce.sid === sid && ui.sce.brand === cur;
  return (editing || !x.script ? "" : "<button class=\"btn sm\" data-act=\"sceopen\" data-key=\"" + esc(sid) + "\">✏️ 직접 고치기" + (sceDrafts()[sceDraftKey(sid)] ? " · 쓰던 글 있음" : "") + "</button>") +
    (!editing && ed && ed.prev != null && ed.prev !== x.script ? "<button class=\"btn sm\" data-act=\"sceback\" data-key=\"" + esc(sid) + "\" title=\"내가 고치기 전 판으로 다시 저장해요\">↩ 고치기 전으로</button>" : "");
}
function sceEditing(x){ return !!(ui.sce && ui.sce.sid === scSid(x) && ui.sce.brand === cur) }
function sceFind(sid){ var sc = part("script"); var x = sc && (sc.items || []).filter(function(y){ return scSid(y) === sid })[0]; return x ? scEditView(x, sc) : null }
function sceDay(){ var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") }
/* 저장 — ct.set scEdit 에, 컨펌돼 있었으면 컨펌을 풀어 「컨펌 대기」로 */
function sceStore(x, text, prev, note){
  var sid = scSid(x), conf = Object.assign({}, (SETS[cur] || {}).confirm || {}), was = !!conf[sid], ed = Object.assign({}, scEdits());
  ed[sid] = { script: text, prev: prev, at: new Date().toISOString(), by: "동욱", ver: note + " (" + sceDay() + ")", rec: x.rec || "", title: x.title || "", status: was ? "컨펌 대기" : (x.status || "") };
  var p = { scEdit: ed }; if(was){ delete conf[sid]; p.confirm = conf }
  setS(p);
  return was;
}
function scEditAct(name, el){
  if(!/^sce/.test(name)) return false;
  var e = ui.sce;
  if(name === "sceback"){ sceBack(el.dataset.key); return true }
  if(name === "sceopen"){ var x = sceFind(el.dataset.key); if(!x) return true;
    if(e && e.brand === cur && e.sid !== el.dataset.key && JSON.stringify(e.doc) !== JSON.stringify(sceParse(e.base)) && !confirm("다른 대본을 고치던 중이에요. 그 글은 임시 저장돼 있어요 — 이 대본으로 바꿀까요?")) return true;
    var dr = sceDrafts()[sceDraftKey(el.dataset.key)];
    ui.sce = { brand: cur, sid: el.dataset.key, base: x.script, doc: dr ? dr.doc : sceParse(x.script), restored: dr ? dr.at : "" };
    render(); var se = document.getElementById("sce"); if(se) se.scrollIntoView({ block: "start", behavior: "smooth" }); return true }
  if(!e) return true;
  var x2 = sceFind(e.sid);
  if(name === "sceundo"){ if(!confirm("고치기 전 판으로 칸을 다시 채울까요? 지금 쓴 글은 사라져요.")) return true;
    e.doc = sceParse(e.base); e.restored = ""; sceDraftDel(e.sid); render(); toast("고치기 전 판을 다시 불러왔어요"); return true }
  if(name === "sceclose"){ ui.sce = null; render(); toast("닫았어요 — 쓰던 글은 임시 저장돼 있어요"); return true }
  if(name === "scesave"){ if(!x2){ toast("이 대본을 찾지 못했어요"); return true }
    var text = sceBuild(e.doc);
    if(text.trim() === String(e.base || "").trim()){ toast("바뀐 게 없어요"); return true }
    var was = sceStore(x2, text, e.base, "동욱 직접 수정");
    sceDraftDel(e.sid); ui.sce = null; render();
    toast(was ? "저장했어요 — 컨펌을 풀어 「컨펌 대기」로 돌아갔어요" : "저장했어요 — 볼트 대본 파일에 들어가요"); return true }
  return true;
}
/* 고치기 전으로 — 마지막 직접 수정 전 글을 새 판으로 저장 (카드 단추, 편집 중이 아닐 때) */
function sceBack(sid){
  var x = sceFind(sid), ed = scEdits()[sid]; if(!x || !ed || ed.prev == null) return;
  if(!confirm("내가 고치기 전 판으로 되돌릴까요? 볼트 대본 파일도 그 글로 바뀌어요.")) return;
  var was = sceStore(x, ed.prev, x.script, "동욱 직접 수정 되돌림");
  toast(was ? "되돌렸어요 — 「컨펌 대기」로 돌아갔어요" : "고치기 전 판으로 되돌렸어요");
}
document.addEventListener("input", function(ev){
  var k = ev.target.dataset && ev.target.dataset.sce; if(k == null || !ui.sce) return;
  var p = k.split(":"), b = ui.sce.doc.blocks[+p[0]]; if(!b) return;
  b[p[1]] = p[1] === "sec" ? ev.target.value.replace(/\D/g, "").slice(0, 4) : ev.target.value;
  sceDraftPut();
});
