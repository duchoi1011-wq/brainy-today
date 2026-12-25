/* ---------- 프로젝트 미션 — 볼트 프로젝트 허브 본문의 「## 미션」 절을 읽어 태스크를 미션별로 묶는다 (MISSION, 2026-12-18 동욱 「프로젝트 미션 태스크로 다시 정리」).
   화면은 그리지 않는다 — 홈 프로젝트 탭(home-map.js) · 오늘 고르기(home-day.js)가 쓴다. node 에서도 돈다(tests/home/mission.cjs).

   허브 본문 모양(원본은 볼트 — 홈은 읽기만):
     ## 미션
     ### 결과형 미션 제목
     - [[T-태스크 이름]]
     - [ ] [[T-다른 태스크|보이는 이름]]
     ## 다음 절            ← 여기서 미션 절이 끝남
   parse(본문, tkey) → [{ name, keys: [태스크 열쇠…], course? }]  — 미션 차례 · 태스크 차례 그대로, 같은 미션 안 같은 열쇠는 한 번
     course = 그 미션 안 [[C-<강의> 수강·실습 분류|강의 지도]] 링크의 강의 이름(2026-12-25) — 없으면 없음.
       강의 미션 = 강의 하나. 홈은 「강의」 태그 · 강의 실습 앱 링크로, 업무 판은 강의 항목(kind course · 제목 = 강의 이름)을 이 미션에 묶는다.
   group(미션들, 태스크들(.key)) → { groups: [{ name, tasks, missing: [열쇠] }], none: [미지정 태스크] }
     태스크는 처음 나온 미션 하나에만(두 미션에 적혀도 중복 없음), 어느 미션에도 없으면 미지정 — 빠지는 태스크 없음.
     missing = 미션에 적혔지만 이 태스크 목록에 없는 열쇠(다른 프로젝트 소속이거나 이름이 다름).
   parseArch(본문, tkey) — 「## 보관한 미션」 절(2026-12-20 동욱 「AI 도구 갖추기 미션 보관」 · 태스크 소속은 허브 그대로)을 같은 모양으로.
     제목 끝 「 — 2026-12-20 보관」은 이름에서 뺀다. 미션 수에는 넣지 않는다(홈이 「미션 없이 하는 일」과 따로 보관 미션 이름으로만 묶음). ---------- */
var MISSION = (function () {
  function defKey(s) { return String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim(); }
  var SEC = /^미션(\s|$|[:：·(（])/, SEC_ARCH = /^보관한\s*미션(\s|$|[:：·(（])/;
  function parse(body, tkey, sec) {
    tkey = tkey || defKey; sec = sec || SEC;
    var out = [], cur = null, inSec = false, seen = null;
    String(body || "").split(/\r?\n/).forEach(function (ln) {
      var h2 = /^\s{0,3}##(?!#)\s*(.*?)\s*#*\s*$/.exec(ln);
      if (h2) { inSec = sec.test(h2[1]); cur = null; return; }
      if (!inSec) return;
      var h3 = /^\s{0,3}###(?!#)\s*(.*?)\s*#*\s*$/.exec(ln);
      if (h3) { var nm = h3[1].trim(); if (!nm) { cur = null; return; } cur = { name: nm, keys: [] }; seen = {}; out.push(cur); return; }
      if (!cur) return;
      var cl = /\[\[\s*C-([^\]|#]+?)\s+수강·실습 분류\s*(?:[#|][^\]]*)?\]\]/.exec(ln);
      if (cl && !cur.course) cur.course = cl[1].replace(/\s+/g, " ").trim();   /* 강의 미션 — 강의 지도 링크의 강의 이름(첫 것 하나) */
      var li = /^\s*[-*+]\s+(?:\[[ xX]\]\s+)?\[\[\s*(T-[^\]|#]+?)\s*(?:[#|][^\]]*)?\]\]/.exec(ln);
      if (!li) return;
      var k = tkey(li[1]); if (!k || seen[k]) return;
      seen[k] = 1; cur.keys.push(k);
    });
    return out;
  }
  function group(missions, tasks) {
    var byKey = {}, used = {};
    (tasks || []).forEach(function (t) { if (t && t.key && !byKey[t.key]) byKey[t.key] = t; });
    var groups = (missions || []).map(function (m) {
      var g = { name: m.name, tasks: [], missing: [] };
      (m.keys || []).forEach(function (k) {
        if (!byKey[k]) { g.missing.push(k); return; }
        if (used[k]) return;
        used[k] = 1; g.tasks.push(byKey[k]);
      });
      return g;
    });
    var none = [], seen = {};
    (tasks || []).forEach(function (t) { if (t && t.key && !used[t.key] && !seen[t.key]) { seen[t.key] = 1; none.push(t); } });
    return { groups: groups, none: none };
  }
  function parseArch(body, tkey) {
    return parse(body, tkey, SEC_ARCH).map(function (m) { return { name: m.name.replace(/\s*[—–-]+\s*(\d{4}-\d\d-\d\d\s*)?보관\s*$/, "").trim() || m.name, keys: m.keys }; });
  }
  return { parse: parse, parseArch: parseArch, group: group };
})();
if (typeof module !== "undefined" && module.exports) module.exports = MISSION;
