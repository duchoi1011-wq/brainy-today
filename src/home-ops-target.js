/* 🛰 업무 카드 → 콘텐츠 기획 「대본」 직접 주소 (2026-12-25 — 동욱 「홈 업무 카드에서 그 앱으로 한 번에」)
   원래 x.href 가 기존 작업실(pw/#t/<태스크>)인 task 일 때만, 그 태스크 노트(S.proj 의 같은 프로젝트 · 이름이 정확히 같은 유일한 태스크)의
   「## 재료」 · 「## 실행 위치」 절에서 콘텐츠 기획 대본 주소를 찾아 {href, label} 을 돌려준다. 그 밖은 모두 null(다른 앱 · 강의는 위쪽 기존 처리).
   읽는 글 꼴(실제 원문):
     - [기획 앱 대본](https://duchoi1011-wq.github.io/content-plan/?b=<브랜드>#script)                                  ← sc 가 있으면(?b=..&sc=..#script) 그 대본으로 · 우선
     - [<편 이름(여러 단어 가능)> 참고 영상](https://duchoi1011-wq.github.io/content-plan/?b=<같은 브랜드>#watch/s/<인코딩 키>) · [채널 전체](…?b=<같은 브랜드>#watch)
       (고정 틀은 「 참고 영상」 꼬리와 「 · [채널 전체]」 · 앞의 편 이름은 임의 글 — 「제목」이란 글자가 그대로 있는 게 아니다)
   sc 가 없을 땐 바로 다음 줄의 watch/s 키가 같은 브랜드에서 유일할 때만 그 키를 대본 열쇠로 쓴다. 모호하면(대본 링크 둘 · watch/s 둘 · 브랜드 다름) 추정하지 않고 null.
   목적지는 허용 호스트 · 경로 · 쿼리를 검증한 뒤 /content-plan/?b=<브랜드>&sc=<열쇠>#script 로 다시 만든다(사이트 밖 · 다른 호스트 · 다른 쿼리 거절). 브랜드 · 프로젝트 이름은 하드코딩하지 않는다.
   순수 계산 — 브라우저(window.OPST · opsWorkTarget)와 Node 단위 시험(tests/home/ops-target.cjs) 둘 다에서 돈다. */
(function (root) {
  "use strict";
  var HOST = "duchoi1011-wq.github.io", PATH = "/content-plan/", LABEL = "콘텐츠 기획 · 대본 열기";
  var BRAND = /^[A-Za-z0-9가-힣][A-Za-z0-9가-힣_-]{0,63}$/;
  function isArr(a) { return Object.prototype.toString.call(a) === "[object Array]"; }
  function dec(s) { try { return decodeURIComponent(s); } catch (e) { return null; } }
  function cleanKey(k) { return typeof k === "string" && k.length > 0 && k.length <= 200 && !/[\u0000-\u001f\u007f]/.test(k) && k.trim() === k ? k : null; }
  /* 기획 앱 주소 하나를 검증해 {b, sc, hash} — 호스트 · 경로 · 쿼리 이름 · 조각 꼴이 하나라도 다르면 null */
  function plan(u) {
    if (typeof u !== "string" || u.length > 600 || /[\s"'<>`\\]/.test(u)) return null;
    var m = /^https:\/\/([^\/?#:@]+)(\/[^?#]*)\?([^#]*)(#.*)?$/.exec(u);
    if (!m || m[1] !== HOST || m[2] !== PATH) return null;
    var q = m[3].split("&"), b = null, sc = null, i, kv, k, v;
    for (i = 0; i < q.length; i++) {
      kv = /^([a-z]+)=([^=&]*)$/.exec(q[i]);
      if (!kv) return null;
      k = kv[1]; v = dec(kv[2].replace(/\+/g, " "));   /* 쿼리는 URLSearchParams 규칙: + 는 공백, %2B 는 + 문자 */
      if (v === null) return null;
      if (k === "b") { if (b !== null) return null; b = v; }
      else if (k === "sc") { if (sc !== null) return null; sc = cleanKey(v); if (sc === null) return null; }
      else return null;
    }
    if (b === null || !BRAND.test(b)) return null;
    return { b: b, sc: sc, hash: m[4] || "" };
  }
  /* 절 읽기 — 같은 이름 절이 둘이면 어느 쪽인지 모르므로 거절(ok:false) · 없으면 빈 줄 */
  function section(L, name) {
    var at = -1, i, re = new RegExp("^##[ \\t]+" + name + "[ \\t]*$");
    for (i = 0; i < L.length; i++) if (re.test(L[i])) { if (at >= 0) return null; at = i; }
    if (at < 0) return [];
    var end = L.length;
    for (i = at + 1; i < L.length; i++) if (/^#{1,2}[ \t]/.test(L[i])) { end = i; break; }
    return L.slice(at + 1, end);
  }
  var LINK = /^- \[기획 앱 대본\]\((https:\/\/[^\s()<>]+)\)[ \t]*$/;
  var WATCH = /^- \[([^\[\]]+) 참고 영상\]\((https:\/\/[^\s()<>]+)\) · \[채널 전체\]\((https:\/\/[^\s()<>]+)\)[ \t]*$/;
  /* 노트 본문 → {b, sc} | null */
  function parse(body) {
    var L = String(body || "").replace(/\r\n?/g, "\n").split("\n"), A = section(L, "재료"), B = section(L, "실행 위치");
    if (!A || !B) return null;
    var secs = [A, B], hits = [], i, j, m;
    for (i = 0; i < secs.length; i++) for (j = 0; j < secs[i].length; j++) {
      if (/\[기획 앱 대본\]/.test(secs[i][j])) hits.push([i, j]);
    }
    if (hits.length !== 1) return null;   /* 대본 링크가 없거나 둘 이상이면 어느 것인지 모른다 */
    var sec = secs[hits[0][0]], at = hits[0][1];
    m = LINK.exec(sec[at]);
    if (!m) return null;
    var p = plan(m[1]);
    if (!p || p.hash !== "#script") return null;
    if (p.sc) return { b: p.b, sc: p.sc };   /* 직접 명시 우선 */
    /* sc 가 없으면 바로 다음 줄의 제목 참고 영상 watch/s 키(같은 브랜드 유일)로만 */
    var nx = sec[at + 1] === undefined ? "" : sec[at + 1], w = WATCH.exec(nx);
    if (!w || !w[1].trim()) return null;
    var wp = plan(w[2]), cp = plan(w[3]);
    if (!wp || !cp || wp.sc || cp.sc || wp.b !== p.b || cp.b !== p.b || cp.hash !== "#watch") return null;
    var k = /^#watch\/s\/([^\/?#]+)$/.exec(wp.hash);
    if (!k) return null;
    var key = cleanKey(dec(k[1]));
    if (key === null) return null;
    /* 두 절 안 watch/s 링크가 이 한 줄뿐이어야 한다(다른 키가 섞이면 모호) */
    var all = A.concat(B).join("\n"), n = all.match(/#watch\/s\//g);
    if (!n || n.length !== 1) return null;
    return { b: p.b, sc: key };
  }
  function norm(s) { return String(s || "").replace(/^T-/, "").replace(/\s+/g, ""); }
  /* x(정규화된 업무) + 프로젝트 모음(S.proj) → {href, label} | null */
  function target(x, projs) {
    if (!x || x.kind !== "task" || x.hrefWhere !== "app" || typeof x.href !== "string" || !x.project) return null;
    var direct = x.workHref !== undefined && x.workHref !== null && x.workHref !== "";   /* 새 필드가 있으면 그것만 · 없을 때만 노트 연결 */
    if (x.workHrefBad === true) return null;
    if (!direct && (!projs || typeof projs !== "object")) return null;
    var m = /(?:^|\/)pw\/#t\/([^\/?#]+)$/.exec(x.href);
    if (!m) return null;
    var title = dec(m[1]);
    if (!title) return null;
    var key = norm(title), hit = [], ids = direct ? [] : Object.keys(projs);
    if (!key) return null;
    if (x.title !== undefined && x.title !== null && (typeof x.title !== "string" || norm(x.title) !== key)) return null;   /* 카드 제목이 주소의 태스크와 다르면 거절 */
    if (direct) {   /* 서버 프로젝트가 비어도 맥 업무판이 준 workHref 를 같은 plan() 검증으로 */
      var wp = typeof x.workHref === "string" && x.workHref.length <= 2000 ? plan(x.workHref) : null;
      if (!wp || wp.hash !== "#script" || !wp.sc) return null;
      return { href: PATH + "?b=" + encodeURIComponent(wp.b) + "&sc=" + encodeURIComponent(wp.sc) + "#script", label: LABEL };
    }
    ids.forEach(function (id) {
      var P = projs[id];
      if (!P || typeof P !== "object" || P.name !== x.project || !isArr(P.tasks)) return;   /* 잘못된 tasks 형식은 무시 */
      P.tasks.forEach(function (t) { if (t && typeof t === "object" && typeof t.title === "string" && norm(t.title) === key) hit.push(t); });
    });
    if (hit.length !== 1) return null;   /* 없거나 둘 이상이면 어느 태스크인지 모른다 */
    if (typeof hit[0].body !== "string") return null;
    var r = parse(hit[0].body);
    if (!r) return null;
    return { href: PATH + "?b=" + encodeURIComponent(r.b) + "&sc=" + encodeURIComponent(r.sc) + "#script", label: LABEL };
  }
  function opsWorkTarget(x) { return target(x, typeof S !== "undefined" && S ? S.proj : null); }
  var api = { target: target, parse: parse, plan: plan, LABEL: LABEL, opsWorkTarget: opsWorkTarget };
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.OPST = api; root.opsWorkTarget = opsWorkTarget; }
})(typeof window !== "undefined" ? window : globalThis);
