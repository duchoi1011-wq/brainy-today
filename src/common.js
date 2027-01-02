/* 모든 앱이 같이 쓰는 작은 도우미 — 여기 한 곳에만 둔다 (2026-12-03 동욱 「최적화」: 9곳에 복사돼 있었고 3곳은 작은따옴표를 안 바꿨음).
   원본 html 의 앱 스크립트 맨 앞(brainy-parts.js 바로 앞) include 자리에 들어간다 → brainy-parts·앱 코드·대화창(brainy-chat.js)이 모두 이걸 쓴다.
   · esc(s) — 화면에 넣을 글의 & < > " ' 를 바꾼다 (속성 값 안에서도 안전)
   · lsGet(키, 기본값) · lsPut(키, 값) — 이 기기 localStorage 에 JSON 으로 (못 쓰는 브라우저면 조용히 넘어감) */
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
function lsPut(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

/* 대화창 안에서만 이동한다. 이전 글을 읽을 때는 답이 없어도 단추를 보이고, 끝에서만 새 답을 따라간다. */
window.brainyChatEnd = function (list, button) {
  if (!button) {
    const layer = document.createElement("div");
    layer.style.cssText = "position:relative;height:0;min-height:0;flex:none;z-index:2";
    button = document.createElement("button");
    button.type = "button";
    button.id = list.id + "-down";
    button.style.cssText = "position:absolute;bottom:6px;left:50%;transform:translateX(-50%);min-height:44px;padding:0 15px;border-radius:24px;white-space:nowrap;cursor:pointer;font-size:14px;font-weight:650;box-shadow:0 3px 14px #0002;background:var(--bc-card,var(--surface,Canvas));color:var(--bc-fg,var(--ink,CanvasText));border:1px solid var(--bc-line,var(--line,#aaa))";
    layer.append(button);
    list.after(layer);
  }
  button.hidden = true;
  button.setAttribute("aria-controls",list.id);
  let unread = false, seen = list.clientHeight, top = list.scrollTop;
  function update(incoming) {
    if (incoming) unread = true;
    if (!list.clientHeight) { button.hidden = true; return; }
    const end = list.scrollHeight - list.clientHeight - list.scrollTop <= 4;
    button.hidden = end;
    if (end) unread = false;
    const label = unread ? "↓ 새 답" : "↓ 맨 아래로";
    if (button.textContent !== label) {
      button.textContent = label;
      button.setAttribute("aria-label",unread ? "새 답 보기 · 대화 맨 아래로" : "대화 맨 아래로");
    }
  }
  function jump() {
    list.scrollTop = list.scrollHeight;
    top = list.scrollTop;
    list._pin = true;
    unread = false;
    update();
  }
  function follow(force, incoming) {
    if (force || list._pin !== false) jump();
    else update(incoming);
  }
  list.addEventListener("scroll",()=>{
    if (!list.clientHeight) return;
    const up = list.scrollTop < top; top = list.scrollTop;
    if (window.ResizeObserver && !up && list.clientHeight !== seen) return;   // 입력칸이 커져 목록이 막 줄어든 참(위로 올라가지 않음) — 사람이 올린 게 아니다. 아래 resize 가 끝을 맞춘다
    list._pin = list.scrollHeight-list.clientHeight-list.scrollTop <= 4;
    update();
  },{passive:true});
  button.addEventListener("click",jump);
  button.addEventListener("mousedown",e=>e.preventDefault());
  function reset() {
    unread = false;
    list._pin = list.scrollHeight-list.clientHeight-list.scrollTop <= 4;
    update();
  }
  function resize() { seen = list.clientHeight; if (seen) follow(false); }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(list);
  list.addEventListener("load",resize,true);
  update();
  return {jump,follow,update,reset};
};
