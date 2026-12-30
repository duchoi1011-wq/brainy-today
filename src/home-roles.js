/* 개발·자동화 역할만 임시 지정한다. 대화 엔진은 그대로 둔다. */
function mountWorkRoles() {
  var path = "config/work-roles", button = document.getElementById("hm-roles");
  var note = document.getElementById("hm-role-note"), timer, busy = false, on = null;
  function show(message) {
    clearTimeout(timer);
    note.textContent = message;
    timer = setTimeout(function () { note.textContent = ""; }, 5500);
  }
  function paint() {
    var known = typeof on === "boolean";
    button.disabled = busy;
    button.setAttribute("aria-busy", String(busy));
    if (known) button.setAttribute("aria-pressed", String(on));
    else button.removeAttribute("aria-pressed");
    button.title = !known ? "역할 설정 다시 읽기" : on ?
      "GPT 작업 · Claude 검수 켜짐 — 누르면 다음 일부터 자동 배정" :
      "자동 배정 중 — 누르면 다음 일부터 GPT 작업 · Claude 검수";
    button.querySelector(".role-full").textContent = busy ? "확인 중…" : !known ? "역할 다시 읽기" : on ? "GPT 작업 · Claude 검수" : "역할 자동";
    button.querySelector(".role-small").textContent = busy ? "확인…" : !known ? "역할\n재시도" : on ? "GPT\n→Claude" : "역할\n자동";
  }
  function value(data) {
    return !!data && data.on === true;
  }
  function retry() { on = null; paint(); }
  var slow = setTimeout(retry, 10000);
  button.addEventListener("click", async function () {
    if (busy) return;
    var previous = on;
    busy = true;
    paint();
    try {
      if (!window.BRAINY || !BRAINY.conn().authed) return show("로그인과 연결 상태를 확인한 뒤 다시 눌러 주세요.");
      var current = await BRAINY.read(path);
      on = value(current.data);
      if (previous !== on) return show("현재 " + (on ? "GPT 작업 · Claude 검수" : "자동 배정") + "입니다. 바꾸려면 다시 눌러 주세요.");
      var next = !previous;
      await BRAINY.put(path, { on: next }, current.at);
      on = next;
      show(on ? "다음 개발·자동화부터 GPT가 작업하고 Claude가 검수해요. 사용 한도는 지켜요." : "다음 개발·자동화부터 사용량에 맞춰 자동 배정해요.");
    } catch (e) {
      try { on = value((await BRAINY.read(path)).data); } catch (_) { on = null; }
      show(e.code === "conflict" ? "다른 곳에서 먼저 바뀌었어요. 현재 설정을 확인해 주세요." :
        "저장을 확인하지 못했어요. 연결과 현재 설정을 확인해 주세요.");
    } finally {
      busy = false;
      paint();
    }
  });
  return function (db) {
    db.doc(path).onSnapshot(function (s) {
      if (s.metadata && s.metadata.fromCache) return;
      clearTimeout(slow);
      var next = value(s.data());
      if (!busy && next !== on) { clearTimeout(timer); note.textContent = ""; }
      on = next;
      paint();
    }, retry);
  };
}
