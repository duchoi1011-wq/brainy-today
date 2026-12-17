    /* 순서 (2026-12-05 UI·UX 설계 1차 — 프로젝트/Brainy 홈/UI·UX 설계.md §5·§7): 지금 한 걸음 → 오늘 체크 → 오늘 계획 → 점검·브리핑·오늘 기록(접힘) → 앱 모음(맨 아래 공통) */
    var canCmd = S.db && !S.readOnly && S.mcp && cmdTriggerId();
    var fresh = (S.reports || []).filter(function (r) { return r.status !== "답함" && r.kind !== "morning" && r.date >= ymd(new Date(NOW.getTime() - 3 * 86400000)); });
    var repCmd = function (r) { return lastCmd(function (t) { return t.indexOf("reports/" + r.id + ")") >= 0; }); };
    fresh = fresh.filter(function (r) { var c = repCmd(r); return !(c && c.status === "끝"); });
    var repHtml = fresh.slice(0, 1).map(function (r) {
      var c = repCmd(r);
      if (c && /처리 중|보내는 중/.test(c.status || "")) return '<div class="card brief"><p class="line">' + (REPORT_ICON[r.kind] || "📋") + " " + esc(r.title || "") + ' — 답을 보냈어요</p><p class="small muted">Brainy가 처리하는 중 · 끝나면 이 줄은 사라지고 결과는 기록 탭에 남아요</p></div>';
      return reportCard(r, false);
    }).join("");
    h += stepCard(m);
    if (!m) return h + morningCard(canCmd, true) + repHtml + emptyMain();
    h += todayPrioSection();   /* A · B 태스크 — 지금 한 걸음 바로 아래 (2026-12-18) */

    var items = todayItems(), list = todayList(), done = list.filter(function (x) { return items[x.key]; }).length;
    var p = list.length ? Math.round(done / list.length * 100) : 0;
    var day = curDay(), w = S.db && !S.readOnly;
    h += '<section class="section" id="today-checks"><div class="progress-row"><div><h2>오늘 체크</h2><p class="small muted">항목을 누르면 여기서 바로 써요</p></div><div class="ring" style="--p:' + p + '"><span>' + done + "/" + list.length + "</span></div></div><div class='checks'>" + checkRows(list, day, w, true) + "</div></section>";
    h += morningCard(canCmd, true);
    var b = m.brainy;
    var rest = repHtml + '<section class="card">' + foldHtml("tdBrief", "🌙 어젯밤 브리핑 · 잘한 것 · 직면할 것", '<div class="md"><p>' + esc(b.line) + '</p><dl class="kv"><dt>오늘 한 걸음</dt><dd>' + esc(b.next) + "</dd><dt>잘한 것</dt><dd>" + esc(b.good) + "</dd><dt>직면할 것</dt><dd>" + esc(b.confront) + "</dd></dl></div>", { flat: true, extra: '<span class="small muted">' + esc(md(m.date)) + "</span>" }) + "</section>";
    h += rest + dayNoteFold();
    return h;
  }

  /* ---------- 지금 한 걸음 (오늘 탭 맨 위 한 장) — 오늘 계획에서 아직 안 끝낸 첫 줄 · 없으면 어젯밤 브리핑의 「오늘 한 걸음」.
     글에 앱 이름(build.py 앱 표)이 있으면 그 앱으로 가는 단추 하나. 「끝냈어요」는 동욱이 정할 것(설계 §8-5)이라 아직 두지 않는다 ---------- */
  function stepNow(m) {
    var lv = liveOf(), mo = S.morning && S.morning.date === TODAY ? S.morning : null;
    if (lv && (lv.plan || []).length) { var nx = lv.plan.filter(function (x) { return !x.done; })[0]; return nx ? { text: nx.text, task: nx.task, from: "오늘 계획" } : { text: "오늘 계획을 다 끝냈어요", all: true, from: "오늘 계획" }; }
    var rs = mo ? ((mo.status === "올림" && mo.final && mo.final.length) ? mo.final : (mo.rows || [])) : [];
    if (rs.length) return { text: rs[0].what || "", task: rs[0].task, from: "아침 제안" };
    return m && m.brainy && m.brainy.next ? { text: m.brainy.next, from: "어젯밤 브리핑" } : null;
  }
  function stepCard(m) {
    var s = stepNow(m); if (!s || !s.text) return "";
    var mo = S.morning && S.morning.date === TODAY ? S.morning : null;
    var cut = s.text.indexOf(" — "), title = cut > 0 ? s.text.slice(0, cut) : s.text, more = cut > 0 ? s.text.slice(cut + 3) : "";
    var why = more ? "" : mo && mo.coach ? mo.coach : (m && m.brainy ? m.brainy.line : "");   // 아침 제안의 코치 한 줄은 「오늘 계획」 카드 맨 위에
    var apps = (window.BRAINY_APP && window.BRAINY_APP.apps) || [], app = apps.filter(function (a) { return a.name && s.text.indexOf(a.name) >= 0; })[0];
    var h = '<section class="card brief stepnow" aria-label="지금 한 걸음"><p class="small muted">☀️ 지금 한 걸음' + (s.from ? " · " + s.from : "") + '</p><p class="stept">' + esc(noT(title)) + "</p>";
    if (more) h += '<p class="small stepd">' + esc(more) + "</p>";
    if (why && !s.all) h += '<p class="small muted">' + esc(why) + "</p>";
    if (app) h += '<div class="row"><a class="btn primary" href="' + esc(app.url) + '">' + esc(app.name) + " 열기 →</a></div>";
    return h + "</section>";
  }

  /* ---------- 오늘 기록 — 볼트 오늘 데일리 노트(0_Calendar/Notes)의 칸(## 제목)을 접기 하나로. 읽기만 한다 — 쓰기는 오늘 체크 칸에서 ---------- */
  function dayNoteFold() {
    var c = S.cal[TODAY], n = c && (c.notes || []).filter(function (x) { return x.kind === "daily"; })[0];
    if (!n || !n.body) return "";
    var parts = [], cur = null;
    String(n.body).split("\n").forEach(function (l) {
      var mh = l.match(/^## (.+)$/);
      if (mh) { cur = { t: mh[1].trim(), b: [] }; parts.push(cur); } else if (cur) cur.b.push(l);
    });
    if (!parts.length) return "";
    var filled = function (p) { return p.b.join("\n").replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*[-*>]\s*$/gm, "").trim().length > 0; };
    var nf = parts.filter(filled).length;
    var body = parts.map(function (p) { return '<div class="dn"><h3>' + esc(p.t) + (filled(p) ? "" : ' <span class="pill">비어 있음</span>') + "</h3>" + (filled(p) ? '<div class="md">' + mdHtml(p.b.join("\n")) + "</div>" : "") + "</div>"; }).join("");
    return '<section class="card">' + foldHtml("tdNote", "📓 오늘 기록 <span class=\"pill\">" + parts.length + "칸 중 " + nf + "칸 씀</span>", '<div class="dnote">' + body + '<p class="small muted">볼트 데일리 노트 그대로 · ' + esc(c.exportedAt ? whenKo(c.exportedAt) + " 기준" : "") + "</p></div>", { flat: true }) + "</section>";
  }

  /* ---------- 오늘 체크 줄