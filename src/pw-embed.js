/* 프로젝트 작업실 = Brainy 홈 프로젝트 탭 안 「🛠 작업실」 (2026-12-24 동욱 「프로젝트 작업실과 브레이니홈을 그냥 합쳐도 되겠는데 그냥 브레이니홈의 탭에서 일할수 있게 합쳐」).
   build.py 가 pw/index.html <head> 맨 앞(받침 shim · 화면보다 먼저)에 끼운다. 작업실 구현은 pw/ 한 벌 그대로 — 홈은 그 화면을 탭 안 틀(home-pwdock.js)에 띄운다.
   · 홈 틀 안(?embed=1 + 같은 출처 부모): <html class="embed"> — 따로 쓰던 머리 링크 · 아래 탭 줄 · 동기화 알약 · ✦ 옆 창 · 이동 단추를 숨기고(홈 것을 쓴다),
     작업실 주소가 바뀔 때마다 부모(홈)에게 알려 홈 주소 #work/pw/<작업실 주소> 를 맞춘다. 홈으로 가는 링크(오늘에 담기 · 오늘 하루 보기)는 홈 주소만 바꾼다(PW_EMBED.home).
   · 혼자 연 작업실(옛 주소 ../pw/#t/<이름> · 바탕화면 앱 창 · 다른 앱 링크): 같은 자리의 홈 탭으로 바꿔 적어 넘긴다(기록을 늘리지 않음 — 뒤로가 다시 여기로 오지 않게).
     ?solo=1 이면 넘기지 않고 예전처럼 혼자 연다(시험 · 틀이 안 될 때 비상구). */
(function () {
  var q = location.search, framed = true;
  try { framed = window.top !== window.self; } catch (e) { framed = true; }
  var same = false;
  try { same = framed && window.parent.location.origin === location.origin; } catch (e) { same = false; }
  if (framed && same && /[?&]embed=1(&|$)/.test(q)) {
    document.documentElement.classList.add("embed");
    /* 기록은 홈 한 곳에만 (2026-12-25 검수 — 틀이 기록을 따로 쌓으면 홈 위 ← → 가 최상위 기록만 보고 「앞으로」가 흐려지고,
       #work/pw 로 바로 온 뒤 작업실 안에서 움직이면 「뒤로」가 엉뚱한 칸으로 갔다): 작업실 안 이동(링크 · location.hash =)은 틀에선 바꿔 적기(replace)로 바꾸고
       홈에 「한 칸 쌓아」(push) 라고 알린다 — 홈이 그 주소를 한 칸 쌓으니 뒤로 · 앞으로 · 공통 이동 단추가 홈 기록 하나로 돈다.
       Navigation API 가 없는 브라우저는 같은 문서 # 링크 누름만 바꾸고, 나머지는 예전처럼(틀 기록 + 홈 바꿔 적기). */
    var pushed = null;
    var post = function () {
      var m = { type: "pw-embed", hash: location.hash };
      if (pushed !== null && pushed === location.hash) m.push = true;
      pushed = null;
      try { window.parent.postMessage(m, location.origin); } catch (e) {}
    };
    var asReplace = function (url) { var u = new URL(url, location.href); if (u.href === location.href) return; pushed = u.hash; location.replace(u.href); };
    var sameDoc = function (u) { return u.origin === location.origin && u.pathname === location.pathname && u.search === location.search; };
    var nav = window.navigation;
    if (nav && nav.addEventListener) {
      nav.addEventListener("navigate", function (e) {
        if (e.navigationType !== "push" || !e.hashChange || !e.cancelable || e.formData || e.downloadRequest != null) return;
        e.preventDefault(); asReplace(e.destination.url);
      });
    } else {
      window.addEventListener("click", function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target.closest && e.target.closest("a[href]"); if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
        var u; try { u = new URL(a.getAttribute("href"), location.href); } catch (x) { return; }
        if (!sameDoc(u) || u.hash === location.hash) return;
        e.preventDefault(); asReplace(u.href);
      });
    }
    window.PW_EMBED = {
      post: post,
      /* 홈 대화창에서 이 태스크로 나눈 말 · 업무 판의 지금 값(home-pwdock.js BR_ROOM) — 읽기만, 못 읽으면 빈 값 */
      past: function (name) { try { return window.parent.BR_ROOM.past(name) || []; } catch (e) { return []; } },
      ctx: function (name) { try { return window.parent.BR_ROOM.ctx(name) || ""; } catch (e) { return ""; } },
      /* 💬 업무 대화 맥락 띠(전문방 · 내 확인 · 검수 자리) — 홈 home-pwdock.js BR_ROOM.hub · 못 읽으면 null(작업실이 분류표로 대신) */
      hub: function (name) { try { return window.parent.BR_ROOM.hub ? window.parent.BR_ROOM.hub(name) : null; } catch (e) { return null; } },
      /* 정한 답을 업무 「수정 지시」 칸으로 — 채우기만, 보내기는 홈에서 사람이 */
      canHand: function (name) { try { return !!window.parent.BR_ROOM.canHand(name); } catch (e) { return false; } },
      hand: function (name, say) { try { return !!window.parent.BR_ROOM.hand(name, say); } catch (e) { return false; } },
      /* 홈이 앞 대화 · 업무 판이 바뀌었다고 알릴 때 — 열린 대화 칸만 다시(바뀐 덩이만 갈아 끼움) */
      refresh: function () { try { if (window.WT && WT.cur()) WT.paint(); } catch (e) {} },
      /* 홈 안의 다른 칸으로 — 홈 주소만 바꾼다(홈 기록 한 칸 · 다시 불러오지 않음) */
      home: function (h) { try { window.top.location.hash = h || "#today"; } catch (e) { window.top.location.href = "../home/" + (h || ""); } }
      /* 광고 실습 과와 이어진 태스크도 홈 틀 안에선 이 방에서 그 과 대화(ad.talk)로 진행한다 — 예전 「홈 창째 광고 실습으로 넘기기(leave)」는 2026-12-27 뺌(pw-talk.js pwTalkId) */
    };
    window.addEventListener("hashchange", post);
    post();
    return;
  }
  if (!framed && !/[?&]solo=1(&|$)/.test(q)) {
    var h = location.hash.replace(/^#/, "");
    location.replace("../home/#work/pw" + (h && h !== "today" ? "/" + h : ""));
  }
})();
