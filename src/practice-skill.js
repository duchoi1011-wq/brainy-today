/* 실습·작업실에서 부서 스킬 키우기. 조직도와 스킬 소속 판정은 홈과 공유한다.
   실습방과 별도 업무방은 각각 자기 대화 키로만 기억한다. 선택은 전송이나 반영이 아니다. */
const PracticeSkill = (() => {
  const key = scope => "practice-skill:1:" + scope;
  const saved = scope => lsGet(key(scope), null);
  const skillName = id => Object.hasOwn(ORGDEPT.SKN, id) ? ORGDEPT.SKN[id] : id;
  // 부서·팀만 고르는 실습은 기존 스킬(빈 값은 새 스킬)과 분리해 기억한다.
  const choiceKey = ctx => ctx.teamOnly ? "practice-team:1:" + ctx.scope : key(ctx.scope);
  const choice = ctx => lsGet(choiceKey(ctx), null);
  const teamChoice = scope => TOPEN.team(org, choice({scope, teamOnly:true})?.path);
  let org, loading, current;
  function load(refresh) {
    if (loading) return loading;
    if (org && !refresh) return Promise.resolve(org);
    loading = Promise.resolve().then(() => BRAINY.fetch("snapshot/main")).then(doc => {
      if (!doc || !ORGDEPT.valid(doc.org)) throw Error("org");
      const { depts, rules, skillSt } = doc.org;
      org = { depts, rules, skillSt };
    }).catch(() => { org = null; }).finally(() => {
      loading = null;
      if (document.querySelector("#wt-head [data-ps-open]")) WT.paint();
    });
    return loading;
  }
  function target(o, pick) {
    if (!o || !pick || typeof pick.path !== "string") return null;
    const team = TOPEN.team(o, pick.path);
    if (!team) return null;
    const fresh = pick.skill === "";
    if (!fresh && (typeof pick.skill !== "string" || !TOPEN.scoped(o, team.path, pick.skill))) return null;
    const mark = fresh ? "" : SKM.mark(pick.skill, SKM.stNorm(o.skillSt), team.path);
    if (mark === "other") return null;
    const label = fresh ? "새 스킬" : skillName(pick.skill);
    return { team, skill: pick.skill, fresh, label, mark };
  }
  function selected(scope) { return target(org, saved(scope)); }
  function describe(t) {
    return t.team.label + " (" + t.team.path + ") · " + (t.fresh ? "새 스킬 설계" : t.skill + " — " + SKM.MARK[t.mark].long);
  }
  function rule(ctx, t, pending) {
    const end = "이번 일이 실제로 끝날 때 결과 뒤에 다음에도 쓸 방법 하나만 제안한다. 이번 대화에서 직접 고친 점·반복한 단계·검증한 결과를 근거로 하고 이번만·취소는 제외한다. 중간 보고나 이미 답한 제안은 반복하지 않는다. " + TOPEN.scopeRule;
    if (!t) return pending ? "부서 스킬 선택을 확인할 수 없다. 예전 대화의 지정은 적용하지 않는다. " + end :
      "실습·업무를 모두 마쳤고 반복 근거가 있을 때만 결과 뒤에 다음에 쓸 방법을 제안한다. 기존 제안과 중복하거나 자동 변경하지 않는다. " + TOPEN.scopeRule;
    return ["[이번 대화의 부서 스킬] " + describe(t) + ". 자동 추천보다 이 선택이 우선이다. 이전 초안·요청에 다른 대상이 섞였으면 변경하지 말고 어느 것인지 확인한다. 원래 진행 절차와 완료 기준은 유지한다.",
      "해당 팀 프로젝트 원본부터 확인한다. 다른 팀 전용 스킬은 제외한다. 실제 읽기 전에는 적용했다고 말하지 않는다.",
      t.fresh ? "같은 기능이 있으면 먼저 보완안을, 없으면 skill-creator 절차로 이름·사용 시점·입력·순서·결과·사람 확인·시험 예시를 갖춘 SKILL.md 초안을 제안한다." :
        "선택한 스킬을 확인하면 이번 작업에 함께 사용한다. 개선안에는 바꿀 위치·전후 차이·이유·이번 사례와 새 사례로 확인할 방법을 담는다. 원본이 없으면 후보로만 표시한다.",
      end, "선택이나 초안 요청은 변경 승인이 아니다. " + (ctx.room ? "이 업무방은 초안까지만. 반영은 원래 실습에서 검토하도록 안내한다." :
        "스킬은 별도 /log 절차에서 대상과 변경안을 보여 주고 사용자가 그 안을 명시적으로 승인한 뒤에만 반영하고 원본을 다시 읽어 확인한다. 광고 계정 승인·approve 카드·실습 체크·단순 동의를 스킬 승인으로 쓰지 않는다. 공통 원본 변경은 별도 결정한다.")].join("\n");
  }
  function request(ctx, t, note) {
    return ["「" + ctx.title + "」에서 배운 걸 " + t.team.label + "에 남기고 싶어요.",
      t.fresh ? "같은 역할의 스킬이 있는지 먼저 찾아보고, 없으면 이 팀에서 다시 쓸 새 스킬 초안을 만들어 줘." :
        "기존 스킬 「" + t.skill + "」의 원본과 이번 결과를 대조해서 개선안을 보여 줘.",
      note && "다음에도 쓸 방법은 「" + note + "」이에요.",
      "이번 대화에서 확인한 근거와 다음에 시험할 예시를 넣어 줘. 아직 파일은 바꾸지 마."].filter(Boolean).join("\n");
  }
  // 광고는 작업실에 같은 과 번호와 태스크명이 함께 있는 한 건만. 대시보드 이름은 프로젝트명이 아니다.
  function recommend(o, ctx, linked) {
    if (ctx.scope.startsWith("cr.talk/")) return "";
    if (!ctx.linkedTask) return TOPEN.ownTeam(o, ctx);
    const rows = linked.filter(r => !r.here && r.same === "ad:" + ctx.lesson &&
      ORGDEPT.title(r.name) === ORGDEPT.title(ctx.taskName));
    if (rows.length !== 1 || !rows[0].proj) return "";
    return TOPEN.ownTeam(o, { title: rows[0].name, proj: rows[0].proj });
  }
  function button(ctx) {
    if (ctx.teamOnly) {
      const team = teamChoice(ctx.scope);
      const label = team ? team.dLabel + (team.u ? " · " + (team.u === "common" ? "공통" : team.uLabel) : "") : choice(ctx) ? (loading ? "담당 확인 중…" : "부서 · 팀 다시 확인") : "부서 · 팀 (선택)";
      return '<button type="button" class="ps-open" aria-haspopup="dialog" data-ps-open="' + esc(ctx.scope) + '" title="부서와 팀을 지정하지 않아도 진행할 수 있어요">' + '<span class="ps-tx">' + esc(label) + '</span></button>';
    }
    const p = saved(ctx.scope), t = target(org, p);
    const text = t ? "스킬 · " + (t.team.uLabel || t.team.dLabel) + " · " + t.label : p ? (loading ? "스킬 확인 중…" : "부서 스킬 다시 확인") : "부서 스킬 키우기";
    return '<button type="button" class="ps-open" aria-haspopup="dialog" data-ps-open="' + esc(ctx.scope) + '" title="' + esc(t ? describe(t) : text) + '"><span class="ps-tx">✦ ' + esc(text) + '</span></button>';
  }
  function slot(id, cfg, ctx) {
    const head = cfg.head, rules = cfg.rules;
    if (choice(ctx) && !org && !loading) load();
    cfg.head = () => {
      current = { id, ctx };
      return head() + (cfg.skillInHead ? "" : button(ctx));
    };
    cfg.rules = to => [rules(to), ctx.teamOnly ? rule(ctx, null, false) : rule(ctx, selected(ctx.scope), saved(ctx.scope))].join("\n");
    return WT.slot(id, cfg);
  }
  const option = (v, text, on) => '<option value="' + esc(v) + '"' + (on ? " selected" : "") + '>' + esc(text) + '</option>';
  function open(id, ctx) {
    const d = document.createElement("dialog");
    d.className = "ps-dialog";
    d.setAttribute("aria-labelledby", "ps-title");
    d.innerHTML = '<div class="ps-row"><h2 id="ps-title">' + (ctx.teamOnly ? "부서와 팀 선택" : "부서 스킬 키우기") + '</h2><button type="button" data-ps-close aria-label="닫기">닫기</button></div>' +
      '<p class="ps-where"></p><div class="ps-body" aria-live="polite"></div><p class="ps-error" role="alert"></p><div class="ps-foot"></div>';
    d.querySelector(".ps-where").textContent = ctx.title;
    const body = d.querySelector(".ps-body"), footer = d.querySelector(".ps-foot");
    const active = () => d.open && WT.cur() === id && current.ctx.scope === ctx.scope && document.querySelector("#wt-head [data-ps-open]")?.dataset.psOpen === ctx.scope;
    document.body.append(d);
    const close = () => d.close();
    window.addEventListener("hashchange", close);
    d.addEventListener("close", () => { window.removeEventListener("hashchange", close); d.remove(); });
    d.querySelector("[data-ps-close]").onclick = close;
    d.showModal();
    function apply(pick, draft, handoff = false) {
      if (!active()) { close(); return; }
      if (pick && !(ctx.teamOnly ? TOPEN.team(org, pick.path) : target(org, pick))) { show(); return; }
      try {
        // 광고 과로는 초안만 보낸다. 과의 담당과 예전 스킬 선택은 그대로 둔다.
        if (handoff && !ctx.room.draftOnly) {
          const old = saved(ctx.room.scope);
          if (old && (old.path !== pick.path || old.skill !== pick.skill)) {
            d.querySelector(".ps-error").textContent = "원래 실습에 다른 선택이 있어요. 원래 실습에서 먼저 확인해 주세요.";
            return;
          }
          localStorage.setItem(key(ctx.room.scope), JSON.stringify(pick));
        } else if (!handoff) {
          if (pick) localStorage.setItem(choiceKey(ctx), JSON.stringify(pick));
          else localStorage.removeItem(choiceKey(ctx));
        }
      } catch (_) { d.querySelector(".ps-error").textContent = "선택을 저장하지 못했어요. 이 기기의 저장 공간을 확인해 주세요."; return; }
      close();
      if (handoff) {
        WT.fill(ctx.room.home, draft, { append: true, send: false });
        ctx.room.back();
      } else if (draft) WT.fill(id, draft, { append: true, send: false });
      else { WT.paint(); document.querySelector("#wt-head [data-ps-open]")?.focus({ preventScroll: true }); }
    }
    async function show() {
      body.textContent = "부서와 팀을 불러오고 있어요…";
      footer.innerHTML = choice(ctx) ? '<button type="button" data-ps-clear>선택 해제</button>' : "";
      if (footer.firstChild) footer.firstChild.onclick = () => apply(null);
      const task = !ctx.teamOnly && !saved(ctx.scope) && ctx.linkedTask ? Promise.resolve().then(ctx.linkedTask).catch(() => []) : [];
      const [, linked] = await Promise.all([load(true), task]);
      if (!active()) { close(); return; }
      if (!org) {
        body.innerHTML = '<p>조직도를 불러오지 못했어요. 실습은 계속할 수 있어요.</p><button type="button">다시 불러오기</button>';
        body.querySelector("button").onclick = show;
        return;
      }
      const prev = choice(ctx), chosen = ctx.teamOnly ? null : target(org, prev);
      const rec = prev || ctx.teamOnly ? "" : recommend(org, ctx, linked);
      const path = ctx.teamOnly ? prev?.path : chosen ? chosen.team.path : rec;
      const teams = TOPEN.teams(org), first = TOPEN.team(org, path);
      body.innerHTML = (prev && !(ctx.teamOnly ? first : chosen) ? '<p>지난 선택을 확인할 수 없어 적용하지 않았어요. 다시 골라 주세요.</p>' : "") +
        '<div class="ps-org"><label>부서<select data-ps-dept>' + option("", ctx.teamOnly ? "자동 추천" : "부서 고르기", !first) +
        teams.filter(t => !t.u).map(t => option(t.path, t.label, t.path === first?.d)).join("") + '</select></label>' +
        '<label>팀<select data-ps-team></select></label></div><div class="ps-fields"></div>';
      const dept = body.querySelector("[data-ps-dept]"), team = body.querySelector("[data-ps-team]"), fields = body.querySelector(".ps-fields");
      if (ctx.teamOnly) {
        // 브랜드·채널과 공통 팀만 노출한다. 매체나 세부 제작 단계는 스킬 추천에 맡긴다.
        const group = {ads: "brands", content: "channels"};
        function teamOptions(initial) {
          const id = dept.value, parent = group[id];
          team.disabled = !id;
          const rows = teams.filter(t => t.d === id && t.u && (!parent || t.u === "common" || t.parent === id + "/" + parent))
            .sort((a,b) => Number(b.u === "common") - Number(a.u === "common"));
          team.innerHTML = option("", "자동 추천", !initial?.u) + rows.map(t =>
            option(t.path, t.u === "common" ? "공통" : t.uLabel, t.path === initial?.path)).join("");
        }
        dept.onchange = () => teamOptions(null);
        teamOptions(first);
        fields.innerHTML = '<p>둘 다 비워 둬도 바로 진행할 수 있어요. 스킬은 과와 대화에 맞춰 자동으로 제안해요.</p><button class="ps-primary" type="button" data-ps-use>확인</button>';
        fields.querySelector("button").onclick = () => apply(dept.value ? {path: team.value || dept.value} : null);
        footer.insertAdjacentHTML("afterbegin", "<span>이 기기에서 과별로 기억해요.</span>");
        return;
      }
      function units() {
        team.disabled = !dept.value;
        team.innerHTML = dept.value ? teams.filter(t => t.d === dept.value).map(t => {
          const name = t.u ? t.label.slice(t.dLabel.length + 3) : "부서 공통";
          return option(t.path, name + (t.path === rec ? " · 추천" : ""), t.path === path);
        }).join("") : option("", "부서 먼저 선택", true);
        list(team.value === path ? chosen : null);
      }
      const notes = new Map();
      function list(pick) {
        const path = team.value;
        if (!path) { fields.replaceChildren(); return; }
        const st = SKM.stNorm(org.skillSt);
        const items = TOPEN.teamSkills(org, path).filter(x => SKM.mark(x.id, st, path) !== "other");
        fields.innerHTML = '<label>어떤 스킬을 키울까요?<select data-ps-skill>' +
          (items.length ? option("?", "기존 스킬 고르기 · 새로 만들기", !pick) : "") +
          items.map(({ id, src, label }) => option(id, TOPEN.layers[src] + " · " + label + " · " + (skillName(id) === id ? id : skillName(id) + " · " + id) + (SKM.installed(SKM.mark(id, st, path)) ? "" : " · 확인 필요"), pick?.skill === id)).join("") +
          option("", "＋ 새 스킬 만들기", pick?.fresh || !items.length) + '</select></label>' +
          '<p class="ps-note"></p>' +
          '<div class="ps-plan"><label>다음에도 쓸 방법 <small>선택</small><input maxlength="120" placeholder="비워 두면 이번 대화에서 찾아요"></label>' +
          '<p class="ps-help"></p><div class="ps-row"><button type="button" data-ps-use>선택만 저장</button><button type="button" class="ps-primary" data-ps-ask></button></div></div>';
        const sk = fields.querySelector("select"), plan = fields.querySelector(".ps-plan");
        const input = plan.querySelector("input"), ask = plan.querySelector("[data-ps-ask]"), use = plan.querySelector("[data-ps-use]");
        input.value = notes.get(path) || "";
        function update() {
          const t = target(org, {path, skill: sk.value});
          plan.hidden = !t;
          const note = fields.querySelector(".ps-note"), unit = TOPEN.team(org, path);
          note.textContent = SKM.note(st) || (!items.length ? "연결된 스킬이 없어요." : t && !t.fresh ? SKM.MARK[t.mark].long : "기존 스킬을 고르면 다음 답부터 함께 써요.");
          const common = TOPEN.trail(org, path).reverse().find(a => a.path !== path && TOPEN.teamSkills(org, a.path).length);
          if (unit.u && common && !items.length) {
            const link = document.createElement("button");
            link.type = "button";
            link.textContent = (common.uLabel || "부서 공통") + " 스킬 보기";
            link.onclick = () => { team.value = common.path; list(null); };
            note.append(" ", link);
          }
          if (!t) return;
          ask.textContent = t.fresh ? "새 스킬 요청 쓰기" : "개선 요청 쓰기";
          plan.querySelector(".ps-help").textContent = (t.fresh ? "비슷한 스킬부터 확인하고 없으면 새 초안을 만들어요. " : "고른 스킬을 다음 답부터 함께 써요. ") +
            "요청은 대화 칸에만 넣어요. " + (ctx.room ? "반영은 원래 실습에서 결정해요." : "반영은 초안을 보고 /log에서 따로 승인해요.");
          use.hidden = !!input.value.trim();
        }
        if (ctx.room && chosen) {
          const back = document.createElement("button");
          back.type = "button";
          back.textContent = ctx.room.draftOnly ? "원래 실습에서 초안 검토" : "같은 스킬로 원래 실습에서 검토";
          back.onclick = () => {
            const msg = "업무 대화(" + ctx.scope + ")에 " + chosen.team.label + " · " + (chosen.skill || "새 스킬") + " 초안이 있는지 확인해 줘. 있으면 /log 검토안을 보여 주고, 없으면 알려 줘. 아직 반영하지 마.";
            apply(prev, msg, true);
          };
          plan.append(back);
          const toggle = () => { back.hidden = path !== prev.path || sk.value !== prev.skill || !!input.value.trim(); };
          sk.addEventListener("change", toggle);
          input.addEventListener("input", toggle);
          toggle();
        }
        input.oninput = () => { notes.set(path, input.value); use.hidden = !!input.value.trim(); };
        sk.onchange = update;
        use.onclick = () => apply({path, skill: sk.value});
        ask.onclick = () => {
          const pick = {path, skill: sk.value}, t = target(org, pick);
          if (t) apply(pick, request(ctx, t, input.value.trim()));
        };
        update();
      }
      dept.onchange = units;
      team.onchange = () => list(null);
      units();
      footer.insertAdjacentHTML("afterbegin", '<span>선택은 이 기기에서 대화별로 기억해요.</span>');
    }
    show();
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-ps-open]");
    if (b && current && b.dataset.psOpen === current.ctx.scope && WT.cur() === current.id) open(current.id, current.ctx);
  });
  window.addEventListener("storage", e => {
    if (current && e.key === choiceKey(current.ctx)) {
      if (e.newValue) load(true);
      WT.paint();
    }
  });
  return { slot, button, selected, teamChoice, request, target, rule, recommend };
})();
