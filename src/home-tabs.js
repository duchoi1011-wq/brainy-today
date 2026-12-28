  /* 다른 앱 · 바깥 사이트는 새 탭으로 — 홈 탭은 그 자리에 남는다 (2026-12-28 동욱 「새 탭으로 해서 내가 탭 전환으로 볼 수 있게」).
     홈 안 이동(# · 같은 /home/)과 위 공통 이동 단추(← → ⌂)는 지금처럼 같은 화면. 브라우저 탭에서만 — 앱으로 설치한 창(맥 · 아이폰 홈 화면)에는 탭이 없어 예전 그대로 둔다. */
  function tabsOk() { try { return !navigator.standalone && !matchMedia("(display-mode: standalone)").matches; } catch (e) { return true; } }
  function leavesHome(a) {
    if (!a || a.hasAttribute("download") || a.closest("[data-anav-go], .anav")) return false;
    var u; try { u = new URL(a.getAttribute("href"), location.href); } catch (e) { return false; }
    if (!/^https?:$/.test(u.protocol)) return false;   /* tel: · mailto: · claude: 은 그 앱으로 */
    var dir = function (p) { return p.replace(/[^/]*$/, ""); };
    return u.origin !== location.origin || dir(u.pathname) !== dir(location.pathname);
  }
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest("a[href]");
    if (a && tabsOk() && leavesHome(a)) { a.target = "_blank"; a.rel = "noopener"; }
  }, true);
  /* 단추로 건너갈 때. 우리 앱 주소만 — opener 를 남겨야 잠깐 맡긴 글(sessionStorage)이 새 탭에 따라간다. 막히면 예전처럼 이 화면에서 */
  function openTab(url) {
    var w = null; if (tabsOk()) { try { w = window.open(url, "_blank"); } catch (e) { w = null; } }
    if (!w) location.href = url;
    return !!w;
  }
