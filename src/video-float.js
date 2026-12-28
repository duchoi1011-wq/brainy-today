/* 앱 안 YouTube · 파일 영상 작은 창 도우미 (2026-12-28)
   Brainy 홈 · 운동 자세 · 콘텐츠 기획이 함께 쓰고, 편집 믹서는 같은 코드의 사본(app/js/video-float.js · 끝에 export 한 줄만 다름)을 쓴다.
   - 영상 하나(지금 재생기 iframe 또는 받아 둔 파일 video)에만 연결한다. 앱 안에서는 영상 칸을 옮기지 않아 시점이 그대로다.
   - 작은 창(mini)의 조작과 크기 전환
     둥근 영상만. 바깥 도구 줄 없음. 영상을 누르면 반투명 원형 흰 단추가 잠깐(3초) 떴다 사라진다 — 왼쪽 위 ✕ 닫기, 오른쪽 위 겹친 화면 = 원래 재생 화면으로
     (다른 메뉴는 거기), 가운데 10초 뒤로 · 재생/멈춤 · 10초 앞으로, 아래 얇은 진행 막대. 두 번 누르면 창 자체가 커졌다(폰은 화면 폭 - 20) 작아졌다.
     어디를 잡아도(단추 위도) 끌린다 — 영상 위 투명한 끌기 판(.vf-drag)이 iframe 대신 누름을 받고, 6px 넘게 움직이면 포인터를 잡아(setPointerCapture)
     창 밖으로 나가도 따라온다. 끈 뒤 따라오는 누름(click)은 버려 단추가 눌리지 않는다. 위아래는 화면 안, 좌우는 밖으로 30% 넘게 밀고 놓으면 옆으로 숨어
     가장자리에 진회색 화살표 탭만 남고(영상 · 소리는 그대로) 탭을 누르거나 끌어내면 다시 나온다. 평소에는 놓은 자리 그대로(앱이 기억 · 자석 없음).
     ±10초: YouTube는 재생기가 알려 준 시점에서 seekTo, 파일은 video.currentTime — 처음 · 끝에서 멈춘다. 재생기 답이 오기 전 · 막힌 영상 · 다른 창 재생 중에는
     누를 수 없다고 표시만 하고(거짓 조작 없음) ✕ · 원래 화면은 늘 된다. 계정 · 화면 속 화면 · YouTube 링크는 원래 화면 · 크게 보기에서.
   - 앱 밖은 사람이 직접 눌렀을 때만(크게 보기 · 원래 화면의 ▣). 지원(데스크톱 크롬 · 엣지) = Document Picture-in-Picture 창에 같은 영상 같은 시점, 앱 쪽은 멈춤.
     그 창은 주소가 없는 빈 문서(about:blank)라 YouTube가 오류 153(주소 없음)으로 막는다 → 같은 출처의 빈 정적 페이지 video-host.html
     (스크립트 없음)을 먼저 열고 그 안에 YouTube iframe 을 넣는다. 그 iframe 의 답은 말을 보낸 이 앱 창으로 온다(그래서 여기서 듣는다).
     창이 안 열리거나 · 받침 페이지가 안 뜨거나 · 그 창 영상이 오류면 앱 재생기를 되살리고 YT ↗ 로 바꾼다.
     미지원(아이폰 · 사파리 · 맥 앱 창) 또는 막힌 영상 = 앱의 「YouTube에서 열기」 링크(follow 로 같은 시점) — 누르면 앱 쪽은 멈춤(소리 겹침 없음).
   - 유튜브 스크립트를 앱 문서에 불러오지 않는다. iframe 과 postMessage 만 — 받을 때는 출처와 보낸 창을 함께 확인한다.
     시점 알림이 아직 없으면 처음 장면 시점으로 연다. 권한 · 유튜브 제한을 돌아가지 않는다. 시청 시점은 어디에도 저장하지 않는다. */
var VideoFloat = (() => {
  const HOSTS = ["https://www.youtube.com", "https://www.youtube-nocookie.com"];
  const BLOCKED = [2, 5, 100, 101, 150, 153];   // 앱 안에서 못 트는 영상(퍼가기 막힘 · 없음 등) — YouTube에서 보기로
  const ALLOW = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  const SKIP = 10, MOVE = 6;   // ±초 · 이만큼(px) 움직여야 끌기(그 아래는 누름)
  let main = null, pop = null, pending = null, refused = false, hostRel = "video-host.html", ui = null;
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
    const s = { kind: "yt", frame, url, id: url.pathname.slice(7), time: Number(url.searchParams.get("start")) || 0, state: -1, dur: 0, heard: false, links: new Set() };
    function send(data) {
      try { frame.contentWindow?.postMessage(JSON.stringify({ ...data, id: 1, channel: "widget" }), url.origin); } catch { /* 닫히는 중 */ }
    }
    s.command = (func, ...args) => send({ event: "command", func, args });
    s.play = () => s.command("playVideo");
    s.pause = () => s.command("pauseVideo");
    s.seek = t => s.command("seekTo", t, true);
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
  /* 받아 둔 파일(video) — 같은 모양의 상태로. 재생 · 시점은 video 그대로(자체 조절 막대는 크게 보기에서) */
  function fileChannel(v) {
    const s = { kind: "file", frame: v, time: 0, state: -1, dur: 0, heard: false, links: new Set() };
    const EV = ["loadedmetadata", "durationchange", "play", "playing", "pause", "ended", "timeupdate", "seeked", "error", "emptied"];
    function sync() {
      if (v.error) s.error = s.err = -1;
      s.heard = s.ready = !v.error && v.readyState >= 1;
      const d = Number(v.duration);
      s.dur = Number.isFinite(d) && d > 0 ? d : 0;
      s.time = Math.max(0, Number(v.currentTime) || 0);
      s.state = v.ended ? 0 : v.paused ? 2 : 1;
      refresh(s);
    }
    for (const e of EV) v.addEventListener(e, sync);
    s.play = () => { try { v.play()?.catch?.(() => {}); } catch { /* 기기가 막음 — 단추 이름이 알려 줌 */ } };
    s.pause = () => { try { v.pause(); } catch { /* 이미 멈춤 */ } };
    s.seek = t => { try { v.currentTime = t; } catch { /* 아직 못 감 */ } };
    s.command = f => f === "pauseVideo" ? s.pause() : f === "playVideo" ? s.play() : undefined;
    s.stop = () => { for (const e of EV) v.removeEventListener(e, sync); };
    s.sync = sync;
    return s;
  }
  function refresh(s) {
    if (main !== s) return;
    if (pop && playing(s)) s.command("pauseVideo");   // 다른 창에서 도는 동안 앱 쪽 소리 겹침 없게
    const o = s.out;
    if (o?.isConnected && o.tagName === "BUTTON") {
      if (s.error) o.replaceWith(outButton(s));   // 막힌 영상 — 다른 창도 못 트니 YouTube에서 보기로
      else {
        o.setAttribute("aria-pressed", String(!!pop));
        label(o, pop ? "화면 속 화면 닫고 여기서 이어 보기" : "화면 속 화면 — 다른 앱 위에 같은 시점부터 띄우기");
      }
    }
    if (s.ready && s.kind === "yt") {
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
    paint();
  }
  function clear() {
    if (pop) finish(false);
    main?.stop();
    main = pending = null;
    if (ui) { ui.tuck = ""; ui.last = null; ui.hint = ""; ui.hide(); }   // 이전 영상을 옆으로 숨겼어도 새 영상은 보이게
    paint();
  }
  /* 새 영상 칸을 넣기 전에 부른다 — YouTube 는 신뢰하는 embed 주소만 연결(그 밖은 그대로 두고 연결 안 함), video 는 파일로 */
  function connect(frame) {
    clear();
    if (frame?.tagName === "VIDEO") {
      main = fileChannel(frame);
      main.sync();
      return;
    }
    let url;
    try { url = new URL(frame.src); } catch { return; }
    if (!HOSTS.includes(url.origin) || !/^\/embed\/[\w-]{11}$/.test(url.pathname)) return;
    url.searchParams.set("enablejsapi", "1");
    if (/^https?:/.test(globalThis.location?.origin || "")) url.searchParams.set("origin", location.origin);
    frame.src = url.href;
    main = channel(frame, url, globalThis, refresh);
    paint();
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
    paint();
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
  /* 크게 보기 · 원래 화면의 도구 줄용 — YouTube 이고 지원할 때만 [▣]. 미지원 · 막힌 영상은 앱의 원래 「YouTube에서 열기」 링크(follow)가 맡는다 */
  function controls() {
    const s = main;
    if (!s || s.kind !== "yt" || !supported() || s.error) return [];
    const b = outButton(s);
    refresh(s);
    return [b];
  }
  /* 재생기 도구 줄에 넣기 — before(그 앞에) 줄의 옛 단추는 지우고 새로 */
  function tools(before) {
    const bar = before?.parentElement;
    if (!bar) return;
    for (const old of bar.querySelectorAll(".vf-out")) old.remove();
    for (const b of controls()) before.before(b);
  }
  /* 원래 있던 「YouTube에서 열기」 링크도 지금 시점을 따라가게 */
  function follow(a) {
    if (!a || !main || main.kind !== "yt") return;
    const s = main;
    if (!s.links.has(a)) a.addEventListener("click", () => {
      if (s !== main) return;
      if (pop) { a.href = watchUrl(pop.video?.ready ? pop.video : s); finish(false); refresh(s); }
      s.command("pauseVideo");
    });
    s.links.add(a);
    refresh(s);
  }

  /* ── 작은 창 — 유튜브 · 아이폰 화면 속 화면처럼 영상만. 영상을 누르면 잠깐 원형 단추, 두 번 누르면 창 크기, 옆으로 밀면 숨기 ── */
  const SVG = (d, fill) => '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="' + (fill ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>";
  const TEN = '<text x="12" y="15.6" text-anchor="middle" font-size="7.5" font-weight="700" font-family="system-ui,sans-serif" fill="currentColor" stroke="none">10</text>';
  const ICON = {
    rw: SVG('<path d="M12 5.5A7.5 7.5 0 1 0 15.75 6.5"/><path d="M14.5 3 12 5.5 14.5 8"/>' + TEN),
    ff: SVG('<path d="M12 5.5A7.5 7.5 0 1 1 8.25 6.5"/><path d="M9.5 3 12 5.5 9.5 8"/>' + TEN),
    play: SVG('<path d="M8 5v14l11-7z"/>', true),
    pause: SVG('<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>', true),
    x: SVG('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
    home: SVG('<rect x="3" y="5" width="18" height="14" rx="2.5"/><rect x="12.5" y="12" width="6" height="4.5" rx="1" fill="currentColor" stroke="none"/><path d="M6.5 8.5l3.5 3M6.5 8.5h3M6.5 8.5v3"/>'),
    l: SVG('<path d="M14.5 6l-6 6 6 6"/>'),
    r: SVG('<path d="M9.5 6l6 6-6 6"/>'),
  };
  const SHOW = 3000, DBL = 320, TAB = 26;   // 단추가 떠 있는 시간 · 두 번 누름 간격 · 숨었을 때 화면에 남는 탭 너비(px)
  /* 지금 누를 수 없는 이유 — "" 면 된다. seek = 시점이 필요한 ±10초 */
  function why(s, seek) {
    if (!s) return "재생할 영상이 없어요";
    if (s.error) return s.kind === "file" ? "이 파일을 열지 못했어요 — 오른쪽 위 「원래 화면」에서 다른 방법을 골라 주세요" : "앱 안에서 못 트는 영상이에요 — 오른쪽 위 「원래 화면」에서 YouTube로 열어 주세요";
    if (pop) return "다른 창(화면 속 화면)에서 재생 중이에요 — 영상 칸의 「여기서 이어 보기」로 돌아와요";
    if (!s.heard || (seek && !s.ready)) return "영상이 준비되면 쓸 수 있어요";
    return "";
  }
  function set(b, off, name) {
    const v = String(!!off);
    if (b.getAttribute("aria-disabled") !== v) b.setAttribute("aria-disabled", v);
    const t = off ? name + " — " + off : name;
    if (b.title !== t) label(b, t);
  }
  /* 창 모양(크게 · 숨김)을 클래스에 맞춤 — 앱이 다시 그려 클래스를 지워도 되살린다. 작은 창이 아니게 되면 숨김은 풀림 */
  function shape(u) {
    if (u.tuck && !u.o.on()) u.tuck = "";
    const C = u.win.classList;
    if (!C) return;
    if (C.contains("vf-big") !== (!!u.big && !u.tuck)) C.toggle("vf-big", !!u.big && !u.tuck);
    if (C.contains("vf-tucked") !== !!u.tuck) C.toggle("vf-tucked", !!u.tuck);
    if (u.tuck && u.win.dataset.vfTuck !== u.tuck) u.win.dataset.vfTuck = u.tuck;
    u.tab.hidden = !u.tuck;
    if (u.tuck && u.tab.dataset.side !== u.tuck) { u.tab.dataset.side = u.tuck; u.tab.innerHTML = u.tuck === "l" ? ICON.r : ICON.l; }
  }
  function paint() {
    const u = ui;
    if (!u) return;
    shape(u);
    const s = main, w = why(s), ws = why(s, true), on = !w && playing(s);
    if (u.on !== on) { u.on = on; u.pp.innerHTML = on ? ICON.pause : ICON.play; if (on) u.hint = ""; }
    set(u.pp, w, on ? "일시정지" : u.hint || "재생");
    set(u.rw, ws || (s.time < 0.5 ? "처음이에요" : ""), SKIP + "초 뒤로");
    set(u.ff, ws || (s.dur > 0 && s.time >= s.dur - 1 ? "끝이에요" : ""), SKIP + "초 앞으로");
  }
  function toggle() {
    const s = main;
    if (!s || why(s)) return;
    const want = !playing(s);
    if (want) s.play(); else s.pause();
    if (want) setTimeout(() => { if (main === s && ui && !playing(s)) { ui.hint = "재생 — 안 되면 오른쪽 위 「원래 화면」에서 영상을 한 번 직접 눌러 주세요"; paint(); } }, 1500);
  }
  function seekBy(d) {
    const s = main;
    if (!s || why(s, true)) return;
    const end = s.dur > 0 ? Math.max(0, s.dur - 1) : Infinity;
    const t = Math.max(0, Math.min(end, s.time + d));
    if (d > 0 ? t <= s.time : t >= s.time) return;   // 처음 · 끝 — 거꾸로 가지 않음
    s.time = t;
    s.seek(t);
    refresh(s);
  }
  const VW = () => document.documentElement?.clientWidth || globalThis.innerWidth;
  /* 화면 안(가장자리 4px) — 창이 화면보다 크면 왼쪽 위에 붙인다. 옆으로 숨어 있으면 그 가장자리에 탭만 남긴 자리 */
  function clamp(win, x, y) {
    const m = 4, vw = VW(), vh = globalThis.innerHeight, w = win.offsetWidth, h = win.offsetHeight, u = win.vfMini;
    const Y = Math.round(Math.max(m, Math.min(vh - h - m, y)));
    if (u?.tuck && u.o.on()) return { x: u.tuck === "l" ? TAB - w : vw - TAB, y: Y };
    return { x: Math.round(Math.max(m, Math.min(vw - w - m, x))), y: Y };
  }
  function put(win, p) {
    const S = win.style;
    S.left = p.x + "px"; S.top = p.y + "px"; S.right = "auto"; S.bottom = "auto";
  }
  /* 작은 창 꾸미기 — 재생기 상자(win)마다 한 번. o = { on(): 지금 작은 창인가, back(): 원래 재생 화면으로(그곳에 다른 메뉴),
     close(): 영상 닫기, moved(x, y, end): 놓은 자리(앱이 기억 · end 일 때 저장) }.
     끌기 판 · 단추 층 · 숨김 탭은 win 끝에 붙고, 앱의 작은 창 CSS(video-float.css)가 작은 창일 때만 보인다 */
  function mini(win, o) {
    if (win.vfMini) { win.vfMini.o = o; ui = win.vfMini; paint(); return ui.bar; }
    const u = { o, win, on: null, hint: "", big: false, tuck: "", last: null };
    win.vfMini = u;
    const layer = document.createElement("div");
    layer.className = "vf-drag";
    layer.setAttribute("aria-hidden", "true");
    const bar = document.createElement("div");
    bar.className = "vf-mini";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "작은 창 — 영상을 누르면 단추, 두 번 누르면 창 크기, 끌어서 옮기고 옆으로 밀면 숨겨요(화살표 키로도 옮김)");
    const mk = (cls, icon, fn, into) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "vf-mb " + cls;
      if (icon) b.innerHTML = icon;
      b.addEventListener("click", () => { if (b.getAttribute("aria-disabled") === "true") return; fn(); if (ui === u && !u.tuck && into && u.o.on()) show(); });   // 가운데 단추는 누르면 다시 3초
      (into || bar).append(b);
      return b;
    };
    u.x = mk("vf-x", ICON.x, () => { calm(); u.o.close?.(); });
    u.home = mk("vf-home", ICON.home, () => { calm(); u.o.back?.(); });
    label(u.x, "영상 닫기");
    label(u.home, "원래 재생 화면으로 — 영상은 이어서(다른 메뉴는 거기에)");
    const mid = document.createElement("div");
    mid.className = "vf-mid";
    bar.append(mid);
    u.rw = mk("vf-rw", ICON.rw, () => seekBy(-SKIP), mid);
    u.pp = mk("vf-pp", "", toggle, mid);
    u.ff = mk("vf-ff", ICON.ff, () => seekBy(SKIP), mid);
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "vf-tab";
    tab.hidden = true;
    label(tab, "숨긴 작은 창 다시 보기 — 소리는 계속 나와요");
    tab.addEventListener("click", () => untuck(true));
    u.tab = tab;
    u.bar = bar;
    win.append(layer, bar, tab);
    const C = win.classList;
    /* 단추 보이기 — 바로 보이되 누름은 DBL 뒤부터(두 번 누름의 두 번째가 막 뜬 단추를 누르지 않게) · SHOW 뒤 저절로 사라짐 */
    function show() {
      clearTimeout(u.ht); clearTimeout(u.pend);
      if (!C?.contains("vf-show")) { C?.add("vf-show"); clearTimeout(u.lt); u.lt = setTimeout(() => C?.add("vf-live"), DBL); }
      u.ht = setTimeout(hide, SHOW);
    }
    function hide() {
      clearTimeout(u.ht); clearTimeout(u.pend); clearTimeout(u.lt);
      if (document.activeElement?.matches?.(":focus-visible") && win.contains?.(document.activeElement)) { u.ht = setTimeout(hide, SHOW); return; }   // 키보드로 단추를 고르는 중엔 그대로
      C?.remove("vf-show", "vf-live");
    }
    function calm() { u.tuck = ""; u.last = null; hide(); }
    u.show = show; u.hide = hide;
    function glide() {   // 숨기 · 다시 나오기 · 크기 바꾸기는 부드럽게(움직임 줄이기 설정이면 CSS 가 끔)
      C?.add("vf-glide");
      clearTimeout(u.gt); u.gt = setTimeout(() => C?.remove("vf-glide"), 260);
    }
    /* 두 번 누름 — 창 자체가 커졌다(폰은 화면 폭 - 20) 작아졌다. 가운데를 그대로 두고 화면 안으로 */
    function grow() {
      const r = win.getBoundingClientRect();
      // 전환 도중 offsetWidth는 아직 이전 폭이다. 목표 크기를 먼저 재고 현재 크기에서 출발한다.
      C?.remove("vf-glide");
      u.big = !u.big;
      shape(u);
      const p = clamp(win, r.left + r.width / 2 - win.offsetWidth / 2, r.top + r.height / 2 - win.offsetHeight / 2);
      C?.toggle("vf-big", !u.big);
      void win.offsetWidth;
      glide(); shape(u);
      put(win, p);
      u.o.moved?.(p.x, p.y, true);
    }
    /* 옆으로 숨기 — 창은 그 가장자리 밖으로(탭 너비만 남김) 나가고 영상 · 소리는 그대로 */
    function tuck(side, y) {
      u.tuck = side; u.big = false; u.last = null; hide();   // 숨으면 작은 크기로(다시 나와도 작게)
      shape(u); glide();
      put(win, clamp(win, 0, y));
      const w = win.offsetWidth, back = { x: side === "l" ? 4 : VW() - w - 4, y: parseFloat(win.style.top) || 0 };
      u.o.moved?.(back.x, back.y, true);   // 앱이 기억하는 자리는 다시 나올 가장자리(숨김은 이 화면 동안만)
    }
    function untuck(focus) {
      if (!u.tuck) return;
      const side = u.tuck, y = parseFloat(win.style.top) || 0;
      u.tuck = "";
      shape(u); glide();
      const p = clamp(win, side === "l" ? 0 : Infinity, y);
      put(win, p);
      u.o.moved?.(p.x, p.y, true);
      if (focus) u.home.focus?.({ preventScroll: true });
    }
    let g = null, quiet = 0;
    const off = () => {
      globalThis.removeEventListener("pointermove", mv, true);
      globalThis.removeEventListener("pointerup", up, true);
      globalThis.removeEventListener("pointercancel", up, true);
    };
    function mv(ev) {
      if (!g || ev.pointerId !== g.id) return;
      if (!g.moved) {
        if (Math.abs(ev.clientX - g.x0) + Math.abs(ev.clientY - g.y0) < MOVE) return;
        g.moved = true; u.last = null;
        C?.add("vf-dragging");
        try { win.setPointerCapture(ev.pointerId); } catch { /* 옛 브라우저 — 창 밖 움직임도 window 로 받는다 */ }
      }
      ev.preventDefault?.();
      const w = win.offsetWidth, vw = VW(), q = clamp(win, 0, ev.clientY - g.dy);   // 위아래는 화면 안, 좌우는 탭 너비만 남기고 밖까지(옆으로 숨기)
      const x = Math.round(Math.max(TAB - w, Math.min(vw - TAB, ev.clientX - g.dx)));
      if (u.tuck) { u.tuck = ""; shape(u); }
      put(win, { x, y: q.y });
      if (x >= 4 && x <= vw - w - 4) u.o.moved?.(x, q.y, false);
    }
    function up(ev) {
      if (!g || ev.pointerId !== g.id) return;
      const was = g;
      g = null; off();
      C?.remove("vf-dragging");
      try { win.releasePointerCapture?.(ev.pointerId); } catch { /* 이미 놓음 */ }
      if (ev.type === "pointercancel" && !was.moved) return;
      if (was.moved) {
        quiet = Date.now() + 400;   // 끈 뒤 따라오는 누름은 단추 · 영상 누름이 아님
        const r = win.getBoundingClientRect(), vw = VW(), cut = r.width * 0.3;
        if (r.left < -cut) tuck("l", r.top);
        else if (r.left + r.width > vw + cut) tuck("r", r.top);
        else { const p = clamp(win, r.left, r.top); if (p.x !== Math.round(r.left)) glide(); put(win, p); u.o.moved?.(p.x, p.y, true); }
        return;
      }
      if (u.tuck || was.t?.closest?.(".vf-mb, .vf-back, .vf-tab")) return;   // 단추 누름은 그 단추가(click) 맡는다
      const now = ev.timeStamp || Date.now(), L = u.last;
      if (L && now - L.t < DBL && Math.abs(ev.clientX - L.x) + Math.abs(ev.clientY - L.y) < 40) { u.last = null; grow(); show(); return; }
      u.last = { t: now, x: ev.clientX, y: ev.clientY };
      if (!C?.contains("vf-live")) show();
      else { clearTimeout(u.pend); u.pend = setTimeout(hide, DBL); }   // 떠 있을 때 빈 곳 한 번 = 감춤(두 번이면 크기)
    }
    win.addEventListener("pointerdown", ev => {
      if (g || !u.o.on() || ev.button > 0 || ev.target?.closest?.(".vf-back")) return;
      const r = win.getBoundingClientRect();
      g = { id: ev.pointerId, t: ev.target, x0: ev.clientX, y0: ev.clientY, dx: ev.clientX - r.left, dy: ev.clientY - r.top, moved: false };
      globalThis.addEventListener("pointermove", mv, true);
      globalThis.addEventListener("pointerup", up, true);
      globalThis.addEventListener("pointercancel", up, true);
    });
    win.addEventListener("click", ev => {
      if (Date.now() >= quiet) return;
      quiet = 0;
      ev.preventDefault?.(); ev.stopPropagation?.(); ev.stopImmediatePropagation?.();
    }, true);
    win.addEventListener("focusin", ev => { if (u.o.on() && !u.tuck && ev.target?.closest?.(".vf-mini") && ev.target.matches?.(":focus-visible")) show(); });
    win.addEventListener("keydown", ev => {
      const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
      if (ev.ctrlKey || ev.metaKey || ev.altKey || !u.o.on() || !ev.target?.closest?.(".vf-mini")) return;
      show();
      if (ev.key === "+" || ev.key === "=" || ev.key === "-") {
        ev.preventDefault?.();
        if (!ev.repeat && (ev.key !== "-") !== u.big) grow();
        return;
      }
      if (!D) return;
      ev.preventDefault?.();
      const r = win.getBoundingClientRect(), n = ev.shiftKey ? 64 : 16, p = clamp(win, r.left + D[0] * n, r.top + D[1] * n);
      put(win, p);
      u.o.moved?.(p.x, p.y, true);
    });
    ui = u;
    paint();
    return bar;
  }
  /* video-host.html 이 이 문서에서 어디에 있나 — 기본은 같은 폴더(콘텐츠 기획 · 편집 믹서), Brainy 홈 · 운동 자세는 "../video-host.html" */
  function host(rel) { hostRel = rel; }
  return { connect, tools, controls, follow, clear, supported, host, mini, clamp };
})();
