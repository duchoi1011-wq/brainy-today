/* 모든 앱이 같이 쓰는 작은 도우미 — 여기 한 곳에만 둔다 (2026-12-03 동욱 「최적화」: 9곳에 복사돼 있었고 3곳은 작은따옴표를 안 바꿨음).
   원본 html 의 앱 스크립트 맨 앞(brainy-parts.js 바로 앞) include 자리에 들어간다 → brainy-parts·앱 코드·대화창(brainy-chat.js)이 모두 이걸 쓴다.
   · esc(s) — 화면에 넣을 글의 & < > " ' 를 바꾼다 (속성 값 안에서도 안전)
   · lsGet(키, 기본값) · lsPut(키, 값) — 이 기기 localStorage 에 JSON 으로 (못 쓰는 브라우저면 조용히 넘어감) */
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
function lsPut(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
