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
    var post = function () { try { window.parent.postMessage({ type: "pw-embed", hash: location.hash }, location.origin); } catch (e) {} };
    window.PW_EMBED = {
      post: post,
      /* 홈 안의 다른 칸으로 — 홈 주소만 바꾼다(홈 기록 한 칸 · 다시 불러오지 않음) */
      home: function (h) { try { window.top.location.hash = h || "#today"; } catch (e) { window.top.location.href = "../home/" + (h || ""); } },
      /* 홈 밖 다른 앱으로 이 자리를 넘길 때(광고 실습 과) — 홈 창째 바꿔 적기(혼자 연 작업실이 하던 location.replace 와 같은 뜻) */
      leave: function (u) { var abs = new URL(u, location.href).href; try { window.top.location.replace(abs); } catch (e) { window.open(abs, "_blank", "noopener"); } }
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
