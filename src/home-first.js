/* 🏠 홈 첫 화면 「지금 정할 것」 셈 한 곳 (2026-12-28 동욱이 고른 초안 — 지금 정할 것 하나 → 내 프로젝트 → 나머지는 눌러야 나옴).
   정할 것 = 업무 판에서 동욱만 정할 수 있는 일 + 활성 채널마다 「이번에 찍을 대본 정하기」 하나(그 안에 「컨펌 대기」 대본이 후보로). 첫 화면 · 업무 한 줄 · 맡긴 업무의 「내 결정」이 모두 이 셈을 쓴다(수가 어디서나 같게).
   · 대본 기준은 콘텐츠 관제(cw.html scrWaitN)와 같다: 열쇠 있음 · 제작 전 · 컨펌 전 · 상태가 「컨펌 대기」 · 비활성 채널 · 보관 · 지운 대본은 뺌.
   · 업무 판의 「대본부터 정하기」가 같은 대본이면 한 번만 센다. 그 대본이 이미 컨펌됐으면(판이 옛것) 세지 않는다.
   · 준비가 덜 된 결재(OPSA.mode "not")는 세지 않는다.
   · 후보 밖으로 정한 채널(ct.set/<채널>.scriptOut { at, note, keys })은 그 묶음(keys)에 없는 새 후보가 오기 전까지 세지 않는다 (2026-12-29 — 대화로 「후보 말고 다른 것으로」 정해도 남길 자리가 없어 같은 카드가 다시 떴다). 대화를 읽어 저절로 정하지 않는다 — 홈에서 한 번 더 눌러야 적힌다.
   · 채널 설정을 아직 못 읽었으면(st 가 ok 아님 · 읽은 적 없음) 정했는지 모르는 것(unk)으로 두고 정할 것에 올리지 않는다 — 미결정으로 단정해 같은 카드를 다시 띄우지 않는다.
   순수 계산 — 브라우저(window.HFIRST)와 Node 시험(tests/home/first.cjs) 둘 다에서 돈다. */
(function (root) {
  "use strict";
  var WAIT = "컨펌 대기";
  function str(v) { return String(v == null ? "" : v); }
  function own(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function sid(b, k) { return "s:" + b + "|" + k; }
  /* 관제 문서의 채널에서 첫 화면에 쓸 대본 칸만 */
  function slim(b) {
    var p = (b && b.plan) || {};
    return { inactive: p.inactive === true, scripts: (Array.isArray(p.scripts) ? p.scripts : []).filter(function (s) { return s && s.key; }).map(function (s) {
      return { key: str(s.key), title: str(s.title), concept: str(s.concept), week: str(s.week), state: str(s.state), conf: str(s.conf), work: str(s.work), shot: /완료/.test(str(s.shoot && s.shoot.state)) };
    }) };
  }
  /* set = 기획 앱 설정(ct.set/<채널>) — 읽었으면 그쪽이 정본, 아직이면(undefined) 관제에 실린 값 */
  function off(b, set) { return set && typeof set.inactive === "boolean" ? set.inactive : !!b.inactive; }
  function isWait(s, set) {
    if (s.work || s.state !== WAIT) return false;
    if (set) return !own(set.confirm, s.key) && !own(set.gone, "script:" + s.key) && !(own(set.scArch, s.key) && set.scArch[s.key]);
    return !s.conf;
  }
  /* 채널 차례는 관제 그대로 · 채널 안에서는 새 주 먼저 */
  function scripts(brands, sets) {
    var out = [];
    (brands || []).forEach(function (b) {
      var set = (sets || {})[b.id]; if (off(b, set)) return;
      (b.scr || []).filter(function (s) { return isWait(s, set); }).map(function (s, i) { return { s: s, i: i }; })
        .sort(function (x, y) { return y.s.week.localeCompare(x.s.week) || x.i - y.i; })
        .forEach(function (x) { out.push({ id: sid(b.id, x.s.key), kind: "script", bid: b.id, bname: b.name, key: x.s.key, title: x.s.title, concept: x.s.concept, week: x.s.week }); });
    });
    return out;
  }
  /* 정했지만 아직 안 찍은 대본 = 그 채널이 「이번에 찍을 대본」을 이미 정한 것 */
  function isPicked(s, set) {
    if (s.work || s.shot || /다시/.test(s.state)) return false;
    if (set) return own(set.confirm, s.key) && !own(set.gone, "script:" + s.key) && !(own(set.scArch, s.key) && set.scArch[s.key]);
    return !!s.conf;
  }
  /* 채널 설정 문서 → 첫 화면에 쓰는 칸만(읽을 때 · 저장한 뒤 같은 모양) */
  function setOf(d) { return { inactive: d.inactive === true, confirm: d.confirm || {}, gone: d.gone || {}, scArch: d.scArch || {}, scriptRec: d.scriptRec || null, scriptOut: d.scriptOut || null, updatedAt: str(d.updatedAt) }; }
  /* 늦게 온 읽기가 이미 가진 설정보다 옛것인가 — 둘 다 updatedAt 이 있을 때만 견준다 */
  function staler(d, cur) { var a = Date.parse((d && d.updatedAt) || ""), b = Date.parse((cur && cur.updatedAt) || ""); return !isNaN(a) && !isNaN(b) && a < b; }
  /* 후보 밖으로 정함 — 지금 후보가 모두 그때 본 묶음(keys) 안이면 살아 있다. 새 후보가 하나라도 오면 다시 묻는다 */
  function outOf(set, L) {
    var o = set && set.scriptOut; if (!o || typeof o !== "object" || !Array.isArray(o.keys) || !L.length) return null;
    var K = o.keys.map(str); if (!L.every(function (x) { return K.indexOf(x.key) >= 0; })) return null;
    return { at: str(o.at), note: str(o.note).slice(0, 200), keys: K };
  }
  /* 채널마다 일 하나 「이번에 찍을 대본 정하기」 (2026-12-28 동욱 「그 채널마다 어떤 대본 적을지 그거 자체가 하나의 태스크로」).
     items 후보(추천이 맨 앞) · pick 추천 { key, why } = 채널 설정(ct.set)의 scriptRec — 후보에 없으면 버린다 · done 이미 정한 대본 · out 후보 밖으로 정함(outOf)
     st(선택) = 채널 설정 읽은 상태 { <채널>: load · ok · err } — 주면 아직 못 읽은 채널은 unk(정했는지 모름) */
  function chans(brands, sets, st) {
    var by = {}; scripts(brands, sets).forEach(function (x) { (by[x.bid] = by[x.bid] || []).push(x); });
    return (brands || []).map(function (b) {
      var set = (sets || {})[b.id], L = by[b.id] || [], done = off(b, set) ? [] : (b.scr || []).filter(function (s) { return isPicked(s, set); }).map(function (s) { return { id: sid(b.id, s.key), kind: "script", bid: b.id, bname: b.name, key: s.key, title: s.title, concept: s.concept, week: s.week }; });
      var p = set && set.scriptRec, on = p && L.filter(function (x) { return x.key === p.key; })[0];
      var unk = !!st && !set && st[b.id] !== "ok";
      return { id: "c:" + b.id, kind: "chan", bid: b.id, bname: b.name, title: b.name + " — 이번에 찍을 대본 정하기", items: on ? [on].concat(L.filter(function (x) { return x !== on; })) : L, pick: on ? { key: on.key, why: str(p.why) } : null, done: done, out: done.length ? null : outOf(set, L), unk: unk };
    }).filter(function (c) { return c.items.length || c.done.length; });
  }
  function planRef(href) {   /* 콘텐츠 기획 대본 주소 → { b, sc } */
    var m = /\/content-plan\/(?:index\.html)?\?([^#]*)/.exec(str(href)), b = "", sc = "";
    if (!m) return null;
    m[1].split("&").forEach(function (p) { var i = p.indexOf("="), k = p.slice(0, i), v = p.slice(i + 1).replace(/\+/g, " "); try { v = decodeURIComponent(v); } catch (e) {} if (k === "b") b = v; if (k === "sc") sc = v; });
    return b && sc ? { b: b, sc: sc } : null;
  }
  /* ops: [{ id, title, q, then, script(대본 결재인가), href, ready }] — 업무 판의 「내 결정」. 멈춰 있는 일이 있는 것부터, 그다음 채널.
     돌려주는 것: list 지금 정할 것(업무 한 건 · 채널 하나) · chans 채널 전부(이미 정한 채널도 — 다음 편 후보를 볼 수 있게) */
  function merge(ops, chs, brands) {
    var by = {}, first = [], C = (chs || []).map(function (c) { return Object.assign({}, c, { items: c.items.map(function (x) { var y = Object.assign({}, x); by[y.id] = y; return y; }) }); }), of = {};
    C.forEach(function (c) { of[c.bid] = c; });
    (ops || []).forEach(function (o) {
      if (o.ready === false) return;
      var r = o.script ? planRef(o.href) : null, hit = r && by[sid(r.b, r.sc)], c = hit && of[r.b];
      if (hit) { if (!hit.op) Object.assign(hit, { op: o.id, opTitle: o.title, rec: o.rec || "" }); if (!c.done.length && !c.out && !c.unk && first.indexOf(c) < 0) first.push(c); return; }
      var known = r && (brands || []).some(function (b) { return b.id === r.b && (b.scr || []).some(function (s) { return s.key === r.sc; }); });
      if (known) return;   /* 채널에 있는 대본인데 이제 기다리지 않음 = 이미 정함 */
      first.push({ id: "o:" + o.id, kind: "op", op: o.id, title: o.title, q: o.q, then: o.then, why: o.why, rec: o.rec || "", script: !!o.script, href: o.href });
    });
    return { list: first.concat(C.filter(function (c) { return !c.done.length && !c.out && !c.unk && first.indexOf(c) < 0; })), chans: C };
  }
  function groups(list) {
    return [["chan", "영상 대본 — 채널마다 하나"], ["op", "맡긴 업무"]].map(function (g) { return { k: g[0], name: g[1], items: list.filter(function (x) { return x.kind === g[0]; }) }; }).filter(function (g) { return g.items.length; });
  }
  /* 지금 볼 것 — 고른 것이 사라졌으면(정했으면) 그 자리의 다음 것 */
  function at(list, cur) {
    if (!list.length) return -1;
    if (cur && cur.id) { for (var i = 0; i < list.length; i++) if (list[i].id === cur.id) return i; return Math.min(cur.i || 0, list.length - 1); }
    return 0;
  }
  function plain(s) { return str(s).replace(/\*\*/g, "").replace(/\s+/g, " ").trim(); }
  /* 대본 요약 글 → { one: 한 줄, steps: 줄거리 } */
  function brief(text) {
    var one = "", steps = [], on = false, any = [];
    str(text).split("\n").forEach(function (raw) {
      var l = plain(raw), m = /^-\s*한 줄:\s*(.+)$/.exec(l); if (!l) return;
      if (m) { one = m[1]; return; }
      if (/^-\s*(?:흐름|이야기 줄기)/.test(l)) { on = true; return; }
      var n = /^(?:-\s*)?\d+\.\s*(.+)$/.exec(l);
      if (n && (on || !/^\s/.test(raw))) { steps.push(n[1].replace(/\s*·\s*약 \d+\s?(?:초|분)$/, "").replace(/^훅:\s*/, "")); return; }
      if (/^-\s/.test(l)) on = false;
      any.push(l.replace(/^-\s*/, ""));
    });
    if (!one && !steps.length) { if (any.length > 1) steps = any; else one = any[0] || ""; }
    return { one: one, steps: steps };
  }
  /* 후보 한 편에서 고르는 데 필요한 것만 — 대본 원본에 적힌 글. 없으면 비운다(지어내지 않음).
     one 무슨 영상 · prep 준비할 것(아직 안 끝난 칸) · why 까닭(「왜 이 주제」, 없으면 「시청자가 얻는 것」) */
  function cand(it) {
    var b = brief(it && it.summary), why = "", get = "", L = str(it && it.todo).split("\n"), box = L.some(function (l) { return /^\s*-\s*\[.\]/.test(l); });
    str(it && it.summary).split("\n").forEach(function (raw) { var l = plain(raw), m = /^-\s*(왜 이 주제|시청자가 얻는 것):\s*(.+)$/.exec(l); if (m) { if (m[1] === "왜 이 주제") why = m[2]; else get = m[2]; } });
    var prep = L.map(function (raw) { var m = box ? /^\s*-\s*\[ \]\s*(.+)$/.exec(raw) : /^\s*(?:[-•]\s*)?★\s*(.+)$/.exec(raw) || /^\s*[-•]\s*(.+)$/.exec(raw); return m ? plain(m[1]) : ""; }).filter(function (l) { return l && !/^영어 제목/.test(l); });
    return { one: b.one || b.steps.slice(0, 3).join(" → "), steps: b.steps, prep: prep, why: why, get: get };
  }
  var api = { slim: slim, setOf: setOf, staler: staler, off: off, scripts: scripts, chans: chans, cand: cand, planRef: planRef, merge: merge, groups: groups, at: at, brief: brief };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HFIRST = api;
})(typeof window !== "undefined" ? window : globalThis);
