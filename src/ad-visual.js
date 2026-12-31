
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
        Number.isInteger(item.box) && item.verified === true && !/보류|제안|미확인|확인 예정/.test([item.status,item.decision].join(" ")) && !/보류|제안(?!서)|미확인|확인 예정/.test(item.result) && typeof item.result === "string" && item.result.trim() &&
        (t.crit || []).some(function (k) { return k.box === item.box && adCriterion(t,k) === item.criterion; }) &&
        adTraceFile(t, item.file);
    });
  }
  function adApplyProofs() {
    if (!adChecklistReady || !adDataReady || !PLAN || !DB) return;
    TASKS.forEach(function (t) {
      if (!canWrite(t)) return;
      const old = tw(t.id), applied = old?.adProofs || {}, trace = adTrace(t);
      const proofs = adProof(t,trace), changes = [];
      (t.crit || []).forEach(k => {
        const mark = old?.adChecks?.[k.box], open = adOpenItem(t,k,trace);
        const decision = open && ["보류","정정"].includes(open.decision || open.status) && adTime(open.at);
        const after = Math.max(adTime(mark?.at),adTime(adEdit(t,"box-"+k.box)?.at));
        if (decision) {
          if (decision > after && critDone(t.id,k))
            changes.push({k,done:false,at:open.at});
          return;
        }
        const proof = proofs.filter(p => p.box === k.box && !Object.hasOwn(applied,p.id) &&
          (!open || adTime(p.at) > adTime(open.at)) && (!after || adTime(p.at) > after)).sort((a,b) => adTime(b.at)-adTime(a.at))[0];
        if (proof && !critDone(t.id,k) && (!pending(t.id) || adTime(proof.at) > after)) changes.push({k,done:true,at:proof.at || new Date().toISOString(),proof});
      });
      if (changes.length) twChange(t.id, doc => {
        changes.forEach(({k,done,at,proof}) => {
          if (proof) (doc.adProofs ||= {})[proof.id] = k.box;
          adMark(doc,k,done,at);
        });
      });
    });
  }
  function adTraceRows(t) {
    var trace = adTrace(t), recorded = Array.isArray(trace.steps) ? trace.steps.filter(function (r) {
      return r && typeof r.title === "string" && r.title.trim();
    }) : [];
    if (recorded.length) return recorded;
    return WM.steps(adMedia(t)).map(function (r) {
      return { title: r.step, result: r.next, time: r.time, status: "기록됨", files: [r.file] };
    });
  }
  function adLessonFlow(glance) {
    var section = /\*\*하는 순서\*\*\s*\n((?:\s*\d+\..+\n?)+)/.exec(glance);
    if (!section) return "";
    var rows = section[1].split("\n").map(function (line) { return /^\s*\d+\.\s*(.+)$/.exec(line); }).filter(Boolean);
    return '<ol class="ad-lesson-flow" aria-label="실습 순서">' + rows.map(function (row) { return "<li>" + inl(row[1]) + "</li>"; }).join("") + "</ol>";
  }
  // 자료 연결은 체크 상태를 바꾸지 않는다. 기존 C1은 box가 없어서 제목으로 보완한다.
  function adStage(k) {
    var text = String(k.t || "").replace(/^[①-⑳\d. )]+/, "");
    return (/^\*\*(.+?)\*\*/.exec(text) || [null, text.split(" — ")[0]])[1].replace(/[*`]/g, "");
  }
  function adReferences(t) {
    var groups = {}, proof = adProof(t, adTrace(t)), criteria = t.crit || [];
    var legacy = { "로그인 준비":"기준선", "30일 기준선 수집":"기준선", "전환 추적 상태 확인":"네이버 검색광고", "채널별 꼬리표 시험":"꼬리표 링크", "메타 준비 상태 확인":"메타 광고", "구글 집행 범위 기록":"구글", "채널 순서와 첫 예산 결정":"순서 · 첫 예산 정하기" };
    adTraceRows(t).forEach(function (r) {
      if (t.id === "C1" && r.title === "채널별 꼬리표 시험" && !r.files?.length) {
        const logs = WM.steps(adMedia(t)).filter(s => /^4단계 /.test(s.step) && adTraceFile(t, s.file));
        if (logs.length) r = { ...r, files: [...new Set(logs.map(s => s.file))], result: logs[logs.length-1].step.replace(/^4단계 /, "") + " · " + r.status };
      }
      var matches = criteria.filter(function (k) {
        if (Number.isInteger(r.box)) return k.box === r.box;
        return (t.id === "C1" && legacy[r.title] === adStage(k)) ||
          proof.some(function (p) { return p.box === k.box && Array.isArray(r.files) && r.files.includes(p.file); });
      });
      if (!matches.length) (groups.other ||= []).push(r);
      matches.forEach(function (k) { (groups[k.box] ||= []).push(r); });
    });
    proof.forEach(function (p) {
      var rows = groups[p.box] ||= [];
      if (!rows.some(function (r) { return Array.isArray(r.files) && r.files.includes(p.file); }))
        rows.push({ id:p.id, box:p.box, title: "검증 근거", result: p.result, files: [p.file] });
    });
    Object.keys(groups).forEach(key => { groups[key] = groups[key].map(r => adRecord(t,r)); });
    return groups;
  }
  /* 남은 기준마다 「모자란 것 · 할 것」 (2026-12-29 동욱 「완료기준에서 어떤부분이 모자라고 어떤조치를 해야할지를 명확히 쓰고 채팅에서 진행되도록하자」).
     과정.md 의 open [{box, criterion, lack, todo, who: 동욱 | Brainy | 기다림, until, at}] 만 읽는다. 없으면 지어내지 않고 마지막 기록을 보인다. 체크 상태는 바꾸지 않는다 */
  function adStamp(s) { var m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(String(s || "")); return m ? m[1] + " " + (m[2] || "") : ""; }
  function adWho(x) {
    return x.who === "me" || x.who === "동욱" ? "me" : x.who === "wait" || x.who === "기다림" ? "wait" : "ai";
  }
  function adLack(t, k) {
    var x = adOpenItem(t,k,adTrace(t));
    var steps = (adReferences(t)[k.box] || []).slice().sort(function (a, b) { return adStamp(a.time) < adStamp(b.time) ? -1 : adStamp(a.time) > adStamp(b.time) ? 1 : 0; }), last = steps[steps.length - 1];
    var fact = last ? adPlainLabel(last.result || last.status || last.title) : "";
    if (!x) return { known: false, who: "ai", lack: "", todo: "", fact: fact };
    var newer = last && adTime(x.at) && adTime(last.time) > adTime(x.at);
    var until = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(x.until || "") ? x.until : "";
    var early = !!until && Date.now() < +new Date(until.replace(" ", "T") + ":00+09:00");
    return { known: true, who: adWho(x), lack: adPlainLabel(x.lack), todo: adPlainLabel(x.todo), until: until, early: early, fact: newer ? fact : "" };
  }
  function adLackSay(t, k, did) {
    var x = adLack(t, k), no = (/^[①-⑳]/.exec(String(k.t)) || [""])[0], head = t.id + " " + (no ? no + " " : "") + "「" + adPlainLabel(adCriterion(t,k)) + "」";
    if (did) return head + "에서 내 몫을 했어. 결과를 직접 확인하고 이 기준을 이어서 끝내 줘.\n내가 정한 것 · 한 것: ";   // 보내지 않고 입력칸에만 — 정한 값을 사람이 적는다
    return head + " 진행 — " + (x.known ? "모자란 것: " + x.lack + " 할 것: " + x.todo + " " : "무엇이 모자란지 먼저 확인하고 ") + "이 기준부터 끝내 줘" + (adSt(t).k === "mine" ? ". 앞 답에서 나에게 부탁한 것은 했다고 말한 적이 없으면 아직 안 한 것이니 남은 일로 그대로 둬" : "");
  }
  function adLackCard(t, k) {
    var x = adLack(t, k), data = 'data-adlack="' + esc(t.id) + '" data-lackbox="' + k.box + '"', nm = esc(adPlainLabel(adCriterion(t,k))), when = x.until ? x.until.slice(5, 10).replace("-", "/") + " " + x.until.slice(11) : "";
    var row = function (label, text) { return text ? "<div><dt>" + label + "</dt><dd>" + esc(text) + "</dd></div>" : ""; };
    if (adHold(t,k)) return '<div class="ad-lack"><dl>'+row("보류 이유",x.lack)+row("재개할 때",x.todo)+'</dl></div>';
    var who = x.who === "me" ? "내가 할 것" : x.who === "wait" ? (x.early ? "기다리는 중 · " + when + "부터" : x.until ? "이제 확인할 수 있어요" : "기다리는 중 · 언제부터인지 기록 없음") : "Brainy가 할 것";
    return '<div class="ad-lack al-' + x.who + '"><dl>' + (x.known ? row("모자란 것", x.lack) + row(who, x.todo) + row("그 뒤 새 기록", x.fact) : row("마지막 기록", x.fact || "아직 없어요") + row("할 것", "모자란 것을 아직 정리하지 않았어요. 진행을 누르면 Brainy가 확인하고 이어서 해요.")) + '</dl><div class="al-b">' +
      (x.who === "me" ? '<button type="button" class="btn primary" ' + data + ' data-did="1" aria-label="했어요 — 한 내용 적기 · ' + nm + '">했어요 — 한 내용 적기</button>' : "") +
      '<button type="button" class="btn' + (x.who === "me" || (x.who === "wait" && (x.early || !x.until)) ? "" : " primary") + '" ' + data + ' aria-label="채팅에서 ' + (x.who === "me" ? "같이 하기" : "진행") + ' · ' + nm + '">▶ 채팅에서 ' + (x.who === "me" ? "같이 하기" : "진행") + "</button></div></div>";
  }
  function adFirstImage(rows,t) {
      var image = r => Array.isArray(r.files) && r.files.some(f => adTraceFile(t, f)?.k === "img");
      return rows.slice().sort((a,b) => Number(image(b)) - Number(image(a)));
  }
  function adReferenceButton(t, key, rows) {
    if (!rows?.length) return "";
    return adWorkLog.section(t,key,rows);
  }
  function adFlowRows(t) {
    var refs = adReferences(t);
    var goals = {
      "기준선":"광고 전 30일의 방문·결제·매출을 기록해 이후 성과와 비교할 기준을 만들어요.",
      "네이버 검색광고":"네이버 광고의 구매 수와 스토어의 검색광고 결제 수를 맞춰 실제 추적 여부를 판단해요.",
      "꼬리표 링크":"채널별 링크로 시험 방문한 뒤 비즈어드바이저에서 어느 채널에서 왔는지 구별해요.",
      "메타 광고":"메타 계정과 결제 준비 상태를 파악하고 꼬리표 링크로 스토어 성과를 확인할 방법을 정해요.",
      "구글":"어느 사업에 구글 애즈를 쓸지 정해 불필요한 집행을 줄여요.",
      "순서 · 첫 예산 정하기":"앞선 측정 결과와 준비 상태를 바탕으로 채널 순서와 첫 예산을 정해요."
    };
    return (t.crit || []).map(function (k) {
      var title = adStage(k), corrected = adEdit(t,"box-"+k.box)?.text, done = critDone(t.id,k);
      var records = refs[k.box] || [], latest = records[records.length-1];
      const action = !corrected && adActions.find(([pattern]) => pattern.test(k.t));
      const design = adC2Design(t,k), label = corrected || (design ? (t.crit.length > 1 ? "고객 행동 5가지 이벤트 설계표 확정" : "고객 행동 5가지 설계표") : action?.[1] || adPlainLabel(title));
      const held = adHold(t,k);
      if (held) return {design,box:k.box,title:"보류 · "+label,detail:held.lack,done:false,status:"보류",fact:held.lack};
      return { design, box:k.box, editKey:latest?.editKey, title:label, detail:action?.[2] || adCheckText(t,k), done, fact: latest && (latest.result || latest.status), lesson: latest && latest.lessonPoint, status: done ? "완료" : "남음", result: t.id === "C1" && Object.hasOwn(goals,title) ? goals[title] : "" };
    });
  }
  function adIcon(i, last) {
    var paths = ["M4 20V4M4 20H21M8 16v-4m5 4V7m5 9V3", "M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 6 6M7 10l2 2 4-4", "M9 14l6-6M8 9l-3 3a5 5 0 0 0 7 7l3-3M16 15l3-3a5 5 0 0 0-7-7L9 8", "M3 9v6h5l11 5V4L8 9H3Zm5 0v6m-3 0 2 6h3l-2-6", "M12 21V11m0 4-8-8m0 5V7h5m3 8 8-8m-5 0h5v5"];
    return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + (last ? "M5 21V3h14l-4 5 4 5H5" : paths[i%paths.length]) + '"/></svg>';
  }
  function adMapButton(t, preview) {
    var rows = (t.crit || []).map(k => ({title:adEdit(t,"box-"+k.box)?.text || adStage(k),done:critDone(t.id,k)})), c = adCrit(t);
    if (!rows.length) return "";
    const g = adGuides[t.id], plan = adGuidePlan(t), roles = adRoles(t);
    if (!preview) return '<button type="button" class="btn ad-map-open" data-ad-map="' + esc(t.id) + '">단계별 기록·재생</button>';
    return '<button type="button" class="ad-flow-preview" data-ad-map="' + esc(t.id) + '"><b>단계별 기록·재생</b><span>완료 기준 ' + c.n + '/' + c.N + '</span>' +
      '<strong>' + esc(g ? g[0] : name(t)) + '</strong>' +
      (plan ? '<span class="ag-mini">' + plan.map(r => esc(r[1])).join(" → ") + '</span>' :
      '<span class="ad-track">' + rows.map((r,i) => '<i class="' + (r.done ? 'done' : '') + '">' + adIcon(i,i===rows.length-1) + '</i>').join("") + '</span>') +
      (g ? '<span class="ag-mini"><b>내 역할</b> ' + esc(roles.me) + '</span>' : '') + '</button>';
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
    adMap.querySelector(".ad-map-count").textContent = r ? (r.plan ? "순서 " : "") + (adMapIndex + 1) + " / " + adMapItems.length : "";
    if (!r) { pane.textContent = "아직 남긴 진행 기록이 없어요."; return; }
    var t = taskBy(adMap.dataset.lesson);
    if (adMap.dataset.ref === "") {
      const html = adGuideDetail(t,r) + (r.plan ? "" : '<p>'+adSelectable(t,r.box,esc(adPlainLabel(adCheckText(t,t.crit.find(k=>k.box===r.box)))))+'</p>' +
        (r.editKey ? adEditButton(t,r.editKey,"진행 기록 수정") : ""));
      if (pane._guide !== html) { pane.innerHTML = html; pane._guide = html; }
      pane.hidden = !html;
      return;
    }
    pane._guide = null; pane.hidden = false;
    var files = (Array.isArray(r.files) ? r.files : []).map(function (f) { return adTraceFile(t, f); }).filter(Boolean);
    var imgs = files.filter(function (f) { return f.k === "img" && f.url; });
    pane.innerHTML = '<p class="ad-map-meta">' + esc([r.status || "기록됨", r.time].filter(Boolean).join(" · ")) + '</p>' +
      '<h3>' + esc(r.title) + '</h3>' + (r.page ? '<p><b>작업한 페이지</b> ' + esc(r.page) + '</p>' : '') +
      (r.result ? '<p>' + esc(r.result) + '</p>' : '') +
      adEditButton(t,r.editKey,"진행 기록 수정") +
      (imgs.length ? '<figure><img src="' + esc(imgs[0].url) + '" alt="' + esc(WM.nameOf(imgs[0])) + '"><figcaption>' + esc(WM.nameOf(imgs[0])) + '</figcaption></figure>' : '') +
      (files.length ? WM.cards(files, "adm|" + t.id, 6) : '');
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && pane.animate) {
      pane.animate([{ opacity: 0.45, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration: 180 });
    }
  }
  function adOpenMap(t, ref) {
    if (!adMap) {
      adMap = document.createElement("dialog");
      adMap.className = "ad-map";
      adMap.setAttribute("aria-labelledby", "ad-map-title");
      adMap.innerHTML = '<header><div><p>진행 지도</p><h2 id="ad-map-title"></h2></div><form method="dialog"><button class="btn" autofocus>닫기</button></form></header>' +
        '<div class="ag-intro-box"></div><ol class="ad-map-nav" aria-label="실습 단계"></ol><section class="ad-map-scene" aria-live="polite"></section>' +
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
    adMap.dataset.ref = ref;
    adMap.classList.toggle("flow", !ref);
    adMap.querySelector("header p").textContent = ref ? "참고 자료 · 작업한 페이지와 결과" : "";
    adMap.querySelector("h2").textContent = t.id + " · " + (adGuides[t.id]?.[0] || name(t));
    adMap.showModal();
    adMap.scrollTop = 0;
    adMapIndex = 0; delete adMap.dataset.ready;
    adRefreshOpenMap();
  }
  function adRefreshOpenMap() {
    if (!adMap || !adMap.open) return;
    var t = taskBy(adMap.dataset.lesson);
    if (!t) return;
    var ref = adMap.dataset.ref;
    const plan = !ref && adGuidePlan(t);
    const current = t.crit?.find(k => String(k.box) === ref);
    if (current) adMap.querySelector("h2").innerHTML = esc(t.id) + " · " + adSelectable(t,current.box,esc(adPlainLabel(adCheckText(t,current))));
    adMap.querySelector(".ad-map-scene")._guide = null;
    adMapItems = ref ? adFirstImage(adReferences(t)[ref] || [], t) : plan ? plan.map(([owner,title,body]) => ({plan:true,owner,title,body})) : adFlowRows(t);
    adMap.querySelector(".ag-intro-box").innerHTML = ref ? "" : adGuideIntro(t,plan);
    adMap.querySelector("footer").hidden = adMapItems.length < 2;
    adMap.classList.toggle("ag-plan",!!plan);
    adMap.classList.toggle("ag-pair",adMapItems.length === 2);
    adMap.classList.toggle("ag-single",adMapItems.length === 1);
    adMap.querySelector(".ad-map-scene").hidden = false;
    if (!ref) adMap.querySelector("header p").textContent = "완료 기준 · " + adCrit(t).n + " / " + adCrit(t).N;
    adMap.querySelector("ol").innerHTML = adMapItems.map(function (r, i) {
      if (r.plan) return '<li><button type="button" class="btn" data-ad-frame="' + i + '"><small>' + (i+1) + ' · ' + esc(r.owner) + '</small><b>' + esc(r.title) + '</b><span>' + esc(r.body) + '</span></button></li>';
      if (!ref) return '<li><button class="btn ' + (r.done ? "done" : "") + '" data-ad-frame="' + i + '">' + adIcon(i,i===adMapItems.length-1) + '<small>' + (i+1) + ' · ' + (r.done ? '✓ 완료' : r.fact ? '확인 중' : '미완료') + '</small><b>' + esc(r.title) + '</b>' + (r.fact ? '<span class="ad-fact">' + esc(adPlainLabel(r.fact)) + '</span>' : '') + '</button></li>';
      return '<li><button class="btn" data-ad-frame="' + i + '"><small>' + (i + 1) + ' · ' + esc(r.status || "기록됨") + '</small><b>' + esc(r.title) + '</b></button></li>';
    }).join("");
    if (!ref && !plan) {
      const first = adMapItems.findIndex(r => !r.done);
      if (!adMap.dataset.ready && first >= 0) adMapIndex = first;
    }
    adMap.dataset.ready = "1";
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
    if (t) adOpenMap(t, button.dataset.ref || "");
  });

