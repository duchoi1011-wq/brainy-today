
  /* 광고 실습의 과정 기록은 결과 폴더에서 읽는다. 채팅 문장 자체는 체크 근거가 아니다. */
  var AD_TRACE = "과정.md", adChecklistReady = false;
  function adTraceFile(t, filename) {
    if (typeof filename !== "string" || !filename || /[\\/]/.test(filename) || filename === AD_TRACE) return null;
    return adMedia(t).find(function (f) { return String(f.p || "").normalize("NFC") === filename.normalize("NFC"); }) || null;
  }
  function adTrace(t) {
    var file = adMedia(t).find(function (f) { return f.k === "md" && String(f.p || "").normalize("NFC") === AD_TRACE; });
    var block = file && /^\s*```json\s*\n([\s\S]*?)\n```\s*$/m.exec(file.x || "");
    try {
      var value = block && JSON.parse(block[1]);
      if (value && value.version === 1 && value.lesson === t.id) return value;
    } catch (err) { /* 저장 중이거나 깨진 기록은 이전과 같은 빈 상태로 보인다. */ }
    return {};
  }
  function adProof(t, trace) {
    return (Array.isArray(trace.checks) ? trace.checks : []).filter(function (item) {
      return item && typeof item.id === "string" && /^[a-z0-9-]{1,48}$/.test(item.id) &&
        Number.isInteger(item.box) && item.verified === true && typeof item.result === "string" && item.result.trim() &&
        (t.crit || []).some(function (k) { return k.box === item.box && k.t === item.criterion; }) &&
        adTraceFile(t, item.file);
    });
  }
  function adApplyProofs() {
    if (!adChecklistReady || !PLAN || !DB) return;
    TASKS.forEach(function (t) {
      if (!canWrite(t) || pending(t.id)) return;
      var old = tw(t.id), applied = old && old.adProofs || {};
      var matches = adProof(t, adTrace(t)).filter(function (p) { return !Object.hasOwn(applied, p.id); });
      if (!matches.length) return;
      twChange(t.id, function (doc) {
        doc.adProofs = Object.assign({}, applied);
        matches.forEach(function (p) {
          doc.adProofs[p.id] = p.box;
          var k = t.crit.find(function (c) { return c.box === p.box; });
          if (!critDone(t.id, k)) doc.steps[p.box] = true;
        });
      });
    });
  }
  function adTraceRows(t) {
    var trace = adTrace(t), recorded = Array.isArray(trace.steps) ? trace.steps.filter(function (r) {
      return r && typeof r.title === "string" && r.title.trim();
    }).slice(0, 24) : [];
    if (recorded.length) return recorded;
    return WM.steps(adMedia(t)).slice(-24).map(function (r) {
      return { title: r.step, result: r.next, time: r.time, status: "기록됨", files: [r.file] };
    });
  }
  function adLessonFlow(glance) {
    var section = /\*\*하는 순서\*\*\s*\n((?:\s*\d+\..+\n?)+)/.exec(glance);
    if (!section) return "";
    var rows = section[1].split("\n").map(function (line) { return /^\s*\d+\.\s*(.+)$/.exec(line); }).filter(Boolean);
    return '<ol class="ad-lesson-flow" aria-label="실습 순서">' + rows.map(function (row) { return "<li>" + inl(row[1]) + "</li>"; }).join("") + "</ol>";
  }
  function adMapButton(t) {
    return '<button type="button" class="btn ad-map-open" data-ad-map="' + esc(t.id) + '">진행 지도 보기</button>';
  }
  var adMap, adMapItems = [], adMapIndex = 0, adMapTimer = 0;
  function adMapStop() {
    clearInterval(adMapTimer); adMapTimer = 0;
    if (adMap) adMap.querySelector("[data-ad-play]").textContent = "재생";
  }
  function adMapSelect(n, move) {
    adMapIndex = Math.max(0, Math.min(adMapItems.length - 1, n));
    var controls = adMap.querySelectorAll("[data-ad-frame]");
    controls.forEach(function (button, i) { button.setAttribute("aria-current", i === adMapIndex ? "step" : "false"); });
    if (move && controls[adMapIndex]) controls[adMapIndex].scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    var r = adMapItems[adMapIndex], pane = adMap.querySelector(".ad-map-scene");
    adMap.querySelector("[data-ad-prev]").disabled = adMapIndex === 0;
    adMap.querySelector("[data-ad-next]").disabled = adMapIndex >= adMapItems.length - 1;
    adMap.querySelector("[data-ad-play]").disabled = adMapItems.length < 2;
    adMap.querySelector(".ad-map-count").textContent = r ? (adMapIndex + 1) + " / " + adMapItems.length : "";
    if (!r) { pane.textContent = "아직 남긴 진행 기록이 없어요."; return; }
    var t = taskBy(adMap.dataset.lesson);
    var files = (Array.isArray(r.files) ? r.files : []).map(function (f) { return adTraceFile(t, f); }).filter(Boolean);
    var imgs = files.filter(function (f) { return f.k === "img" && f.url; });
    pane.innerHTML = '<p class="ad-map-meta">' + esc([r.status || "기록됨", r.time].filter(Boolean).join(" · ")) + '</p>' +
      '<h3>' + esc(r.title) + '</h3>' + (r.page ? '<p><b>작업한 페이지</b> ' + esc(r.page) + '</p>' : '') +
      (r.result ? '<p>' + esc(r.result) + '</p>' : '') +
      (imgs.length ? '<figure><img src="' + esc(imgs[0].url) + '" alt="' + esc(WM.nameOf(imgs[0])) + '"><figcaption>' + esc(WM.nameOf(imgs[0])) + '</figcaption></figure>' : '') +
      (files.length ? WM.cards(files, "adm|" + t.id, 6) : '');
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && pane.animate) {
      pane.animate([{ opacity: 0.45, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration: 180 });
    }
  }
  function adOpenMap(t) {
    if (!adMap) {
      adMap = document.createElement("dialog");
      adMap.className = "ad-map";
      adMap.setAttribute("aria-labelledby", "ad-map-title");
      adMap.innerHTML = '<header><div><p>진행 지도</p><h2 id="ad-map-title"></h2></div><form method="dialog"><button class="btn" autofocus>닫기</button></form></header>' +
        '<ol class="ad-map-nav" aria-label="실습 단계"></ol><section class="ad-map-scene" aria-live="polite"></section>' +
        '<footer><button class="btn" data-ad-prev>이전</button><button class="btn" data-ad-play>재생</button><button class="btn" data-ad-next>다음</button><span class="ad-map-count"></span></footer>';
      document.body.appendChild(adMap);
      adMap.addEventListener("close", adMapStop);
      adMap.addEventListener("click", function (e) {
        var button = e.target.closest("button"); if (!button) return;
        if (button.hasAttribute("data-lb")) {
          e.stopPropagation();
          var parts = button.dataset.lb.split("|"), all = WM.lists[parts.slice(0, -1).join("|")];
          var file = all && all[+parts[parts.length - 1]];
          if (file) adMapRead(file);
        } else if (button.hasAttribute("data-ad-play")) {
          if (adMapTimer) { adMapStop(); return; }
          if (adMapIndex === adMapItems.length - 1) adMapSelect(0, true);
          button.textContent = "일시 정지";
          adMapTimer = setInterval(function () {
            if (adMapIndex >= adMapItems.length - 1) { adMapStop(); return; }
            adMapSelect(adMapIndex + 1, true);
          }, 4500);
        } else if (button.hasAttribute("data-ad-frame") || button.hasAttribute("data-ad-prev") || button.hasAttribute("data-ad-next")) {
          adMapStop();
          adMapSelect(button.hasAttribute("data-ad-frame") ? +button.dataset.adFrame : adMapIndex + (button.hasAttribute("data-ad-prev") ? -1 : 1), true);
        }
      });
    }
    adMapStop();
    adMap.dataset.lesson = t.id;
    adMap.querySelector("h2").textContent = t.id + " " + name(t);
    adMap.showModal();
    adMapIndex = 0;
    adRefreshOpenMap();
  }
  function adRefreshOpenMap() {
    if (!adMap || !adMap.open) return;
    var t = taskBy(adMap.dataset.lesson);
    if (!t) return;
    adMapItems = adTraceRows(t);
    adMap.querySelector("ol").innerHTML = adMapItems.map(function (r, i) {
      return '<li><button class="btn" data-ad-frame="' + i + '"><small>' + (i + 1) + ' · ' + esc(r.status || "기록됨") + '</small><b>' + esc(r.title) + '</b></button></li>';
    }).join("");
    adMapSelect(adMapIndex, false);
  }
  function adMapRead(file) {
    adMapStop();
    var view = document.createElement("dialog");
    view.className = "ad-map ad-map-file";
    view.setAttribute("aria-label", WM.nameOf(file));
    view.innerHTML = '<header><h2>' + esc(WM.nameOf(file)) + '</h2><form method="dialog"><button class="btn" autofocus>닫기</button></form></header>' +
      '<div class="ad-map-scene">' + (file.k === "md" ? mdBlock(file.x || file.t) : file.url ? '<img src="' + esc(file.url) + '" alt="' + esc(WM.nameOf(file)) + '">' : '<p>미리보기가 없어요.</p>') + '</div>';
    adMap.appendChild(view); view.addEventListener("close", function () { view.remove(); }); view.showModal();
  }
  document.addEventListener("click", function (e) {
    var button = e.target.closest("[data-ad-map]");
    var t = button && taskBy(button.dataset.adMap);
    if (t) adOpenMap(t);
  });

