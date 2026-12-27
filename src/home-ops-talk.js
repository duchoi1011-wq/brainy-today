  /* ---------- 💬 업무 카드 안 접이식 대화 (2026-12-27 동욱 「여기서 대화창이 광고 실습 앱처럼 대화창을 펼치기 접기 해서 여기 자체에서 대화를 해서 진행하게.
     브레이니챗에서 하는 거는 거의 뭐 고치기나 이런 부분들이고, 이런 태스크를 직접 진행하는 거는 브레인이홈 프로젝에서 직접 진행할 수 있게 만들어」).
     · 펼친 업무 카드(#today/ops/<id>)의 「지금 할 일」 바로 아래에 「💬 이 일 대화」를 접어 두고, 펼치면 그 자리에서 같이 하기 칸(work-talk.js WT)으로 바로 대화한다.
     · 대화는 새로 만들지 않고 그 태스크 방의 대화를 그대로 연다 — 광고 실습 과와 이어진 일은 ad.talk/<과>(광고 실습 앱 그 과와 같은 대화), 나머지는 pw.talk/<key>
       (프로젝트 탭 그 태스크 방과 같은 대화). 규칙 글 · 승인 카드는 task-talk-rules.js(TTR) 한 곳. 홈이 늘 받지 않는 문서라 펼쳐 둔 동안만 그 문서 하나를 따라 본다(shim watch).
     · 펼친 카드는 한 번에 하나(대화 칸 요소가 하나) · 펼침은 이 기기만 기억. 쓰던 글은 칸 요소가 그대로 들고 있어 접었다 펴도, 홈이 다시 그려도 남는다.
     · 홈 대화창(#sheet)에서 예전에 이 일로 나눈 말은 칸 맨 위 「앞서 홈 대화창에서 나눈 말」(읽기만)과 보낼 때 끝 8마디로 잇는다(BR_ROOM — home-pwdock.js).
     · 작업실 자료(pw.data/main)에서 그 일을 찾은 업무만 — 못 찾으면 예전처럼 「이 업무 묻기 · 정하기」(home-ops-chat.js). 옆 ✦ Brainy 창은 앱 고치기용 그대로. ---------- */
  S.opsTalk = String(lsGet("brainy-ops-talk", "") || "");
  var OTK = { set: false, db: null, sm: undefined };
  /* 이 업무의 작업실 태스크 — 이름 · 프로젝트가 맞는 방이 있을 때만(roomNameOfOps 가 남의 방을 막는다) */
  function opsTalkTask(x) {
    if (!x || x.kind !== "task" || typeof roomNameOfOps !== "function") return null;
    var n = roomNameOfOps(x), p = n ? pwByName(n) : null;
    return p && p.key ? p : null;
  }
  function opsTalkHtml(x) {
    if (!window.WT || !window.TTR) return "";
    var p = opsTalkTask(x); if (!p) return "";
    var a = TTR.adId(p.ad), on = S.opsTalk === x.id, room = typeof roomOfOps === "function" ? roomOfOps(x) : "";
    var head = '<button type="button" class="ops-talk-h" data-act="opstalk" data-id="' + esc(x.id) + '" aria-expanded="' + on + '"><span class="ops-talk-t">💬 이 일 대화</span>' +
      '<span class="small muted ops-talk-s">' + esc(a ? "광고 실습 " + a + " 과와 같은 대화" : "프로젝트 탭 방과 같은 대화") + "</span>" +
      '<span class="fx">' + (on ? "접기 ▴" : "펼쳐서 진행 ▾") + "</span></button>";
    if (!on) return '<section class="ops-talk" aria-label="이 일 대화">' + head + "</section>";
    return '<section class="ops-talk on" aria-label="이 일 대화">' + head + WT.slot(TTR.doc(p), opsTalkCfg(x, p)) +
      (room ? '<p class="small ops-talk-big"><a href="' + esc(room) + '">↗ 크게 보기 — 프로젝트 탭 방 [대화 | 진행 | 노트]</a></p>' : "") + "</section>";
  }
  function opsTalkCfg(x, p0) {
    var name = p0.name, a = TTR.adId(p0.ad), P = function () { return pwByName(name) || p0; };   /* 늘 지금 작업실 자료로 */
    var past = function () { return window.BR_ROOM ? BR_ROOM.past(name) : []; };
    return {
      cls: "card ops-talkbox", title: name,
      get folder() { var t = P(); return (a ? TTR.adPath(a, t.name) : TTR.pwPath(t.name)) + "/"; }, who: function () { return "Brainy"; }, mine: false, steps: false,
      rules: function () {
        var t = P(), where = "Brainy 홈 「업무」 카드 안 접이식 대화 칸(태스크 「" + t.name + "」 — " + (a ? "광고 실습 " + a + " 과" : "프로젝트 탭의 그 태스크 방") + "과 같은 대화)";
        var L = a ? TTR.ad({ id: a, name: t.name, crit: t.crit, where: where }) : TTR.pw(t, { where: where });
        return L.concat([TTR.homeLines(window.BR_ROOM ? BR_ROOM.ctx(name) : "", past())]).filter(Boolean).join("\n");
      },
      deco: function (tx, last) { return TTR.approve(tx, last, a ? TTR.BTN.ad : TTR.BTN.pw); },
      wait: TTR.wait,
      head: function () { var t = P(); return '<b class="wt-t">' + esc(t.name) + '</b><span class="wt-k">' + esc(a ? "광고 실습 " + a + " 과 대화" : (t.project || "프로젝트 없음")) + "</span>"; },
      before: function () {
        var L = past(); if (!L.length) return "";
        return '<details class="ops-talk-past"' + (WT.turns().length ? "" : " open") + "><summary>앞서 홈 대화창에서 나눈 말 · " + L.length + "마디</summary>" +
          L.map(function (u) { return '<p class="small"><b>' + (u.role === "user" ? "나" : "✦") + "</b> " + esc(WT.report(u.content).say.slice(0, 600)) + "</p>"; }).join("") + "</details>";
      },
      chips: function () {
        var t = P(); if (/^(완료|done)$/.test(String(t.status || ""))) return [["지금 어디까지?", "이 태스크 지금 어디까지 왔고 무엇이 남았는지 3줄로 알려 줘.", "", true]];
        return [["▶ 진행", TTR.sayRun(t), "", true], ["지금 어디까지?", "이 태스크 지금 어디까지 왔고 무엇이 남았는지 3줄로 알려 줘.", "", true],
          ["30분 한 걸음", "이 태스크에서 오늘 30분 안에 끝낼 한 걸음을 하나만 골라 줘 — 왜 그것인지 한 줄.", "", true]];
      },
      hello: "<p><b>이 일을 여기서 바로 진행해요.</b> ▶ 진행을 누르거나 말로 맡겨요 — " + esc(a ? "광고 실습 " + a + " 과" : "프로젝트 탭 그 태스크 방") + "과 같은 대화라 어디서 이어도 돼요.</p>",
      foot: "밖으로 나가는 일(게시 · 발송 · 광고 바꾸기)은 승인 카드에서 멈춰요 · 앱이 이상하면 오른쪽 위 Brainy 창(고치기 전용)에."
    };
  }
  function opsTalkToast(m) {
    var e = document.getElementById("ops-talk-toast");
    if (!e) { e = document.createElement("div"); e.id = "ops-talk-toast"; e.setAttribute("role", "status"); document.body.appendChild(e); }
    e.textContent = m; e.hidden = false; clearTimeout(opsTalkToast.t); opsTalkToast.t = setTimeout(function () { e.hidden = true; }, 5000);
  }
  /* 다 그린 뒤(render) — 대화 칸 요소를 자리로 옮긴다(쓰던 글 · 스크롤 그대로). 서버 · 맥 연결은 받는 대로 */
  function opsTalkMount() {
    if (!window.WT || !S.db) return;
    if (!OTK.set) { WT.setup({ coll: "", toast: opsTalkToast }); OTK.set = true; }   /* 칸 id 가 곧 문서 주소(pw.talk/… · ad.talk/…) */
    var sm = S.sample || null;
    if (OTK.db !== S.db || OTK.sm !== sm) { OTK.db = S.db; OTK.sm = sm; WT.connect(S.db, sm); }
    WT.mount();
  }
  function opsTalkAct(act, t) {
    if (act !== "opstalk") return false;
    var id = t.getAttribute("data-id") || "", on = S.opsTalk !== id;
    if (!on && WT.busy() && !confirm("Brainy가 아직 답하는 중이에요. 접어도 답은 이 일 대화에 남아요 — 접을까요?")) return true;
    S.opsTalk = on ? id : ""; lsPut("brainy-ops-talk", S.opsTalk); render();
    if (on) setTimeout(function () { var b = document.querySelector(".ops-talk.on"); if (b && b.getBoundingClientRect().top > innerHeight * 0.6) b.scrollIntoView({ block: "start", behavior: "smooth" }); }, 50);
    return true;
  }
