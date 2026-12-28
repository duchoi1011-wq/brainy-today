/* 앱 안 YouTube 작은 창 도우미 (2026-12-28 동욱 「앱들에서 안에서 자연스럽게 영상을 보게 해줘 … 유튜브 프리미엄처럼」)
   Brainy 홈 · 운동 자세 · 콘텐츠 기획이 함께 쓰고, 편집 믹서는 같은 코드의 사본(app/js/video-float.js · 끝에 export 한 줄만 다름)을 쓴다.
   - 영상 하나(지금 재생기 iframe)에만 연결한다. 앱 안에서는 iframe 을 옮기지 않아 시점이 그대로다.
   - 작은 창: ▶/Ⅱ(재생 · 정지) · 아래 얇은 진행 막대 · 앱 밖 단추 하나.
   - 앱 밖은 사람이 직접 눌렀을 때만. 지원(데스크톱 크롬 · 엣지) = ▣ Document Picture-in-Picture 창에 같은 영상 같은 시점, 앱 쪽은 멈춤.
     그 창은 주소가 없는 빈 문서(about:blank)라 YouTube가 오류 153(주소 없음)으로 막는다 → 같은 출처의 빈 정적 페이지 video-host.html
     (스크립트 없음)을 먼저 열고 그 안에 YouTube iframe 을 넣는다. 그 iframe 의 답은 말을 보낸 이 앱 창으로 온다(그래서 여기서 듣는다).
     창이 안 열리거나 · 받침 페이지가 안 뜨거나 · 그 창 영상이 오류면 앱 재생기를 되살리고 YT ↗ 로 바꾼다.
     미지원(아이폰 · 사파리 · 맥 앱 창) 또는 막힌 영상 = 「YT ↗」 YouTube에서 같은 시점부터, 앱 쪽은 멈춤(소리 겹침 없음).
   - 유튜브 스크립트를 앱 문서에 불러오지 않는다. iframe 과 postMessage 만 — 받을 때는 출처와 보낸 창을 함께 확인한다.
     시점 알림이 아직 없으면 처음 장면 시점으로 연다. 권한 · 유튜브 제한을 돌아가지 않는다. */
var VideoFloat = (() => {
  const HOSTS = ["https://www.youtube.com", "https://www.youtube-nocookie.com"];
  const BLOCKED = [2, 5, 100, 101, 150, 153];   // 앱 안에서 못 트는 영상(퍼가기 막힘 · 없음 등) — YouTube에서 보기로
  const ALLOW = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  let main = null, pop = null, pending = null, refused = false, hostRel = "video-host.html";
  const seen = new WeakSet();
  const supported = () => !refused && !!globalThis.documentPictureInPicture?.requestWindow;
  const playing = s => s.state === 1 || s.state === 3;
  function label(b, name) {
    b.title = name;
    b.setAttribute("aria-label", name);
  }
  function watchUrl(s) {
    const sec = Math.floor(s.time);
    return "https://www.youtube.com/watch?v=" + s.id + (sec > 0 ? "&t=" + sec + "s" : "");
  }
  /* iframe 하나와 말 주고받기 — 보낼 때는 그 출처로만, 받을 때는 그 출처 + 그 iframe 창에서 온 것만 */
  function channel(frame, url, win, update) {
    const s = { frame, url, id: url.pathname.slice(7), time: Number(url.searchParams.get("start")) || 0, state: -1, dur: 0, heard: false, links: new Set() };
    function send(data) {
      try { frame.contentWindow?.postMessage(JSON.stringify({ ...data, id: 1, channel: "widget" }), url.origin); } catch { /* 닫히는 중 */ }
    }
    s.command = (func, ...args) => send({ event: "command", func, args });
    let timer = 0, tries = 0;
    function knock() {   // 재생기가 늦게 준비돼도 듣기 시작하도록 0.25초마다(최대 10초) — 답이 오면 멈춤
      clearInterval(timer); tries = 0;
      send({ event: "listening" });
      timer = setInterval(() => { if (s.heard || ++tries > 40) clearInterval(timer); else send({ event: "listening" }); }, 250);
    }
    function receive(e) {
      if (e.origin !== url.origin || !frame.contentWindow || e.source !== frame.contentWindow) return;
      let msg;
      try { msg = typeof e.data === "string" ? JSON.parse(e.data) : null; } catch { return; }
      if (!msg || typeof msg !== "object") return;
      if (!s.heard) {
        s.heard = true; clearInterval(timer);
        s.command("addEventListener", "onStateChange");
        s.command("addEventListener", "onError");
      }
      if (msg.event === "onError") {
        s.err = Number(msg.info) || -1;
        if (BLOCKED.includes(s.err)) s.error = s.err;
      } else if (msg.event === "onStateChange") {
        if (Number.isInteger(msg.info)) s.state = msg.info;
      } else if (["initialDelivery", "infoDelivery"].includes(msg.event) && msg.info && typeof msg.info === "object") {
        const { currentTime, playerState, duration } = msg.info;
        if (Number.isInteger(playerState)) s.state = playerState;
        if (Number.isFinite(duration) && duration > 0) s.dur = duration;
        if (Number.isFinite(currentTime) && currentTime >= 0 && [0, 1, 2, 3].includes(s.state)) {
          s.time = currentTime;
          s.ready = true;
        }
      } else if (msg.event !== "onReady") return;
      update(s);
    }
    win.addEventListener("message", receive);
    frame.addEventListener("load", knock);
    s.stop = () => {
      clearInterval(timer);
      win.removeEventListener("message", receive);
      frame.removeEventListener("load", knock);
    };
    return s;
  }
  function refresh(s) {
    if (main !== s) return;
    if (pop && playing(s)) s.command("pauseVideo");   // 다른 창에서 도는 동안 앱 쪽 소리 겹침 없게
    const b = s.toggle;
    if (b) {
      b.hidden = !s.heard || !!s.error || !!pop;
      const on = playing(s);
      if (s.on !== on) {
        s.on = on;
        b.textContent = on ? "Ⅱ" : "▶";
        label(b, on ? "영상 일시정지" : "영상 재생");
      }
    }
    const o = s.out;
    if (o?.isConnected && o.tagName === "BUTTON") {
      if (s.error) o.replaceWith(outButton(s));   // 막힌 영상 — 다른 창도 못 트니 YouTube에서 보기로
      else {
        o.setAttribute("aria-pressed", String(!!pop));
        label(o, pop ? "화면 속 화면 닫고 여기서 이어 보기" : "화면 속 화면 — 다른 앱 위에 같은 시점부터 띄우기");
      }
    }
    if (s.ready) {
      const href = watchUrl(s);
      for (const a of s.links) {   // 한 번 화면에 붙었다가 빠진 링크는 버림(아직 안 붙은 새 링크는 미리 맞춰 둠)
        if (a.isConnected) seen.add(a);
        else if (seen.has(a)) { s.links.delete(a); continue; }
        if (a.href !== href) a.href = href;
      }
    }
    const box = s.frame.parentElement;
    if (box && s.dur > 0) {
      if (!s.prog || s.prog.parentElement !== box) {
        s.prog = document.createElement("div");
        s.prog.className = "vf-prog";
        s.prog.setAttribute("aria-hidden", "true");
        s.bar = document.createElement("i");
        s.prog.append(s.bar);
        box.append(s.prog);
      }
      s.bar.style.transform = "scaleX(" + Math.min(1, Math.max(0, s.time / s.dur)).toFixed(4) + ")";
    }
  }
  function clear() {
    if (pop) finish(false);
    main?.stop();
    main = pending = null;
  }
  /* 새 iframe 을 넣기 전에 부른다 — 신뢰하는 YouTube embed 주소만 연결(그 밖은 그대로 두고 연결 안 함) */
  function connect(frame) {
    clear();
    let url;
    try { url = new URL(frame.src); } catch { return; }
    if (!HOSTS.includes(url.origin) || !/^\/embed\/[\w-]{11}$/.test(url.pathname)) return;
    url.searchParams.set("enablejsapi", "1");
    if (/^https?:/.test(globalThis.location?.origin || "")) url.searchParams.set("origin", location.origin);
    frame.src = url.href;
    main = channel(frame, url, globalThis, refresh);
  }
  function finish(restore) {
    const p = pop;
    if (!p) return;
    pop = null;
    clearTimeout(p.timer);
    p.video?.stop();
    p.back.remove();
    p.owner.frame.style.visibility = "";
    if (!p.win.closed) p.win.close();
    if (restore && p.owner === main) {
      const s = main, v = p.video;
      if (v?.ready && !v.err) {
        s.time = v.time;
        s.command("seekTo", s.time, true);
      }
      s.command((v?.ready && !v.err ? playing(v) : p.was) ? "playVideo" : "pauseVideo");   // 그 창 시점을 모르면 열기 전 상태대로
      refresh(s);
    }
  }
  /* 다른 창으로는 안 됨 — 다시 묻지 않고 YT ↗(같은 시점 YouTube)로 */
  function toLink(s, why) {
    refused = true;
    if (main !== s || !s.out?.isConnected) return;
    s.out.replaceWith(outButton(s));
    s.out.title = why;
    s.out.focus?.();
  }
  async function outside(s) {
    if (s !== main || pending) return;
    if (pop) { finish(true); return; }
    pending = s;
    let win;
    try {
      const r = s.frame.getBoundingClientRect?.(), tall = r && r.height > r.width;
      win = await documentPictureInPicture.requestWindow(tall ? { width: 270, height: 480 } : { width: 400, height: 225 });
      if (main !== s || !s.frame.isConnected) { win.close(); return; }
      const doc = win.document, host = doc.createElement("iframe"), u = new URL(s.url);
      u.searchParams.set("start", Math.floor(s.time));
      u.searchParams.set("autoplay", s.state === 2 || s.state === 0 ? "0" : "1");
      doc.title = s.frame.title;
      doc.body.style.cssText = "margin:0;background:black";
      host.src = new URL(hostRel, location.href).href;
      host.title = s.frame.title;
      host.allow = ALLOW;
      host.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;border:0";
      const back = document.createElement("button");
      back.type = "button";
      back.className = "vf-back";
      back.textContent = "여기서 이어 보기";
      back.addEventListener("click", () => finish(true));
      const p = { win, back, owner: s, video: null, was: playing(s) };
      const fail = why => { if (pop === p) { finish(true); toLink(s, why); } };
      p.timer = setTimeout(() => fail("화면 속 화면 창이 준비되지 않았어요 — YouTube에서 같은 시점부터 이어 보세요"), 8000);
      host.addEventListener("load", () => {
        if (pop !== p) return;   // 그사이 닫힘 · 영상이 바뀜
        let hd = null;
        try { hd = host.contentDocument; } catch { /* 다른 출처 */ }
        if (!hd?.body?.hasAttribute("data-vf-host")) { fail("화면 속 화면 받침 페이지를 못 열었어요 — YouTube에서 같은 시점부터 이어 보세요"); return; }
        const yt = hd.createElement("iframe");
        yt.src = u.href;
        yt.title = s.frame.title;
        yt.allow = ALLOW;
        yt.allowFullscreen = true;
        yt.referrerPolicy = "strict-origin-when-cross-origin";
        p.video = channel(yt, u, globalThis, v => {
          clearTimeout(p.timer);
          if (v.err) fail("다른 창에서는 이 영상을 못 틀어요 — YouTube에서 같은 시점부터 이어 보세요");
        });
        hd.body.append(yt);
      });
      pop = p;
      win.addEventListener("pagehide", () => { if (pop === p) finish(true); }, { once: true });
      s.command("pauseVideo");
      s.frame.style.visibility = "hidden";
      s.frame.parentElement?.append(back);
      doc.body.append(host);
      refresh(s);
    } catch {
      if (pop && pop.win === win) finish(true);
      else if (win && !win.closed) win.close();
      toLink(s, "이 브라우저에서는 화면 속 화면 창을 열 수 없어요 — YouTube에서 같은 시점부터 이어 보세요");
    } finally { if (pending === s) pending = null; }
  }
  function outButton(s) {
    const pip = supported() && !s.error;
    const b = document.createElement(pip ? "button" : "a");
    b.className = "vf-out";
    if (pip) {
      b.type = "button";
      b.textContent = "▣";
      b.addEventListener("click", () => outside(s));
      b.setAttribute("aria-pressed", String(!!pop));
      label(b, pop ? "화면 속 화면 닫고 여기서 이어 보기" : "화면 속 화면 — 다른 앱 위에 같은 시점부터 띄우기");
    } else {
      b.textContent = "YT ↗";
      b.href = watchUrl(s);
      b.target = "_blank";
      b.rel = "noopener noreferrer";
      b.addEventListener("click", () => s.command("pauseVideo"));   // 앱 쪽은 멈춰 소리가 겹치지 않게
      s.links.add(b);
      label(b, s.error ? "앱 안에서 못 트는 영상 — YouTube에서 같은 시점부터 보기"
        : "이 화면은 화면 속 화면 미지원 — YouTube에서 같은 시점부터 이어 보기(재생 중 홈으로 나가면 기기 · 영상에 따라 YouTube 작은 창)");
    }
    s.out = b;
    return b;
  }
  /* 작은 창(mini)이면 [▶/Ⅱ, 앱 밖 단추], 그 밖은 지원할 때만 [▣] — 미지원 크게 보기에는 원래 「YouTube에서 열기」 링크가 있다(follow 로 시점을 따라감) */
  function controls(mini) {
    const s = main;
    if (!s) return [];
    s.toggle = null;
    const out = [];
    if (mini) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "vf-toggle";
      b.hidden = true;
      b.addEventListener("click", () => {
        const want = !playing(s);
        s.command(want ? "playVideo" : "pauseVideo");
        if (want) setTimeout(() => { if (main === s && s.toggle === b && !playing(s)) label(b, "재생이 안 되면 영상 화면을 한 번 직접 눌러 주세요"); }, 1500);
      });
      s.toggle = b; s.on = null;
      out.push(b);
    }
    if (mini || (supported() && !s.error)) out.push(outButton(s));
    refresh(s);
    return out;
  }
  /* 재생기 도구 줄에 넣기 — before(그 앞에) 줄의 옛 단추는 지우고 새로 */
  function tools(before, mini) {
    const bar = before?.parentElement;
    if (!bar) return;
    for (const old of bar.querySelectorAll(".vf-out,.vf-toggle")) old.remove();
    for (const b of controls(mini)) before.before(b);
  }
  /* 원래 있던 「YouTube에서 열기」 링크도 지금 시점을 따라가게 */
  function follow(a) {
    if (!a || !main) return;
    const s = main;
    if (!s.links.has(a)) a.addEventListener("click", () => {
      if (s !== main) return;
      if (pop) { a.href = watchUrl(pop.video?.ready ? pop.video : s); finish(false); refresh(s); }
      s.command("pauseVideo");
    });
    s.links.add(a);
    refresh(s);
  }
  /* video-host.html 이 이 문서에서 어디에 있나 — 기본은 같은 폴더(콘텐츠 기획 · 편집 믹서), Brainy 홈 · 운동 자세는 "../video-host.html" */
  function host(rel) { hostRel = rel; }
  return { connect, tools, controls, follow, clear, supported, host };
})();
