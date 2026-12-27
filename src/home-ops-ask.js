/* 🛰 업무 — 결재 한 장 (2026-12-27 동욱 「내가 어떤 맥락인지도 모르고 어떻게 해야할지도 너무 모르는 … 너가 직접 만든 이어진 태스크면 특히 더
   직관적 쉽게 설명 … 대본 컨펌도 안됐는데 너만 아는 내용으로 컨펌하게는 절대 하지마 … 어떤 프로젝트와 미션 태스크인지 바로 보이게」)
   규칙 정본: 에이전트 볼트 「부서/공통/결재 요청 규칙.md」. 맥이 올린 ask 칸(계약 home-ops.js)만 읽어 그린다 — 없는 말은 지어내지 않고 「기록 없음」으로 쓴다.
   차례: 소속(프로젝트 · 미션 · 태스크 · 단계) → 왜 이어졌나 → 볼 것 · 내용 · 물음 · 추천 · 승인하면 → 단추 둘(이 단계만 승인 · 고칠 점 말하기).
   모양(mode):
     script = 대본부터 — 대본을 여는 단추 하나만. 뒤 단계의 물음 · 승인 · 수정 지시는 없다
     ask    = 지금 이 단계를 정한다(kind decide)
     not    = 아직 결재로 올리지 않음 — 까닭만 보이고 승인 단추가 없다
     ""     = 결재가 아닌 일(직접 할 일 · 앞일 대기 · 바깥 단계)과 옛 실행기 판 — home-ops-view.js 의 예전 칸 그대로(승인은 ask.ok 일 때만 켜짐) */
var OPSA = {
  /* FK = 맥 흐름 갈래(opsFlowK) — 방향 · 보안만 결정을 청한다 */
  mode: function (x, FK) {
    var A = x && x.ask; if (!A) return "";
    if (A.kind === "script") return "script";
    if (x.state !== "review") return "";
    /* 앞일 · 날짜를 기다리는 것은 흐름 칸이 이미 말하므로 예전 칸에 둔다 */
    if (!A.ok) return /^(?:dep|date)/.test(A.code) || (A.kind !== "decide" && (FK === "human" || FK === "wait")) ? "" : "not";
    return A.kind === "decide" && FK !== "wait" ? "ask" : "";   /* use(그대로 써도 되는 자료)는 결재를 청하지 않는다 — 예전 칸 · 승인은 선택 */
  },
  url: function (t) { return /^https?:\/\/\S+$/i.test(String(t || "").trim()); },   /* 이유 칸에 주소만 있으면 이유가 아니다 */
  day: function (d) { var m = /^\d{4}-(\d{2})-(\d{2})$/.exec(d || ""); return m ? Number(m[1]) + "월 " + Number(m[2]) + "일" : ""; },
  /* 왜 이어졌나 — [{ lb, t }]. 앞일은 맥이 확인한 것(승인한 단계 · 끝낸 단계 · 적힌 선행 태스크)만 말한다 */
  story: function (x) {
    var A = x.ask || {}, C = x.context, out = [], why = C && C.why && !OPSA.url(C.why) ? C.why : "";
    if (A.prev) out.push({ lb: "이전 일", t: A.prev.how === "step" ? "앞서 승인한 「" + A.prev.title + "」 다음 단계예요" : A.prev.how === "checked" ? "앞서 끝낸 「" + A.prev.title + "」 다음 단계예요" : "먼저 끝나야 했던 「" + A.prev.title + "」 다음에 이어지는 일이에요" });
    if (A.made) out.push({ lb: "만든 기록", t: [OPSA.day(A.made.date), A.made.text].filter(Boolean).join(" · ") });
    out.push(why ? { lb: "하는 이유", t: why } : { lb: "하는 이유", t: "노트에 적힌 이유가 없어요(기록 없음)", none: true });
    return out;
  }
};
/* 소속 — 이름표를 보이게(프로젝트 · 미션 · 태스크 · 단계). 미션이 없으면 「없음」이라고 쓴다 */
function opsAskWhere(x, mode) {
  var s = typeof opsMisSlot === "function" ? opsMisSlot(x) : null, P = typeof OPSM !== "undefined" && OPSM.pathOf ? OPSM.pathOf(x, s, opsUpOf) : null, A = x.ask || {};
  var rows = P ? P.rows.map(function (r) { return [esc(r.lb), esc(r.text) + (r.tone === "arch" && r.note ? ' <span class="small muted">' + esc(r.note) + "</span>" : "")]; })
    : [["프로젝트", esc(x.project || "없음")], ["미션", esc(x.mission || "없음")]];
  rows.push([esc(P ? P.unit : OPS.KINDS[x.kind]), "<b>" + esc(opsTitle(x)) + "</b>"]);
  if (mode === "script") rows.push(["지금 단계", "대본 정하기"]);
  else if (x.step) rows.push(["지금 단계", (A.n && A.of ? '<span class="ops-tag t-none">' + A.n + " / " + A.of + "</span> " : "") + esc(x.step)]);
  return '<div class="ops-ask-w" role="group" aria-label="어느 일인가요">' + opsDlHtml(rows, "ops-ask-wl") + "</div>";
}
function opsAskWhy(x) {
  return '<div class="ops-ask-y"><h4>' + (x.ask && (x.ask.prev || x.ask.made) ? "왜 이어졌나요" : "왜 하는 일인가요") + '</h4><ul class="ops-story-l">' + OPSA.story(x).map(function (r) { return '<li><span class="ops-tag t-none">' + esc(r.lb) + "</span> " + (r.none ? '<span class="muted">' + esc(r.t) + "</span>" : esc(r.t)) + "</li>"; }).join("") + "</ul></div>";
}
/* 결재 칸 머리부터 다섯 줄까지. 단추는 opsActs(ask · not) · 대본 열기(script)는 여기 */
function opsAskCard(x, mode) {
  var A = x.ask, h = opsAskWhere(x, mode), T = opsAppTarget(x), go = opsGoLinks(x), rows = [];
  var body = A.body.length ? '<ul class="ops-ask-b"><li>' + A.body.map(esc).join("</li><li>") + "</li></ul>" : '<span class="muted">요약이 없어요 — 원문을 봐 주세요.</span>';
  if (mode === "not") {
    return h + '<div class="ops-doc-top"><p class="ops-doc-h"><span class="ops-doc-k">지금 상태</span><b>아직 결재로 올리지 않았어요</b></p><p class="ops-ask-no">' + esc(A.why) + '</p><p class="small muted ops-doc-st">지금 정할 것은 없어요. 맥이 다시 정리하면 여기에 볼 것과 물음이 올라와요.</p>' + (go ? '<div class="ops-go">' + go + "</div>" : "") + "</div>" + opsAskWhy(x);
  }
  h += '<p class="ops-doc-h"><span class="ops-doc-k">결재</span><b class="ops-dec">' + (mode === "script" ? "대본부터 정해 주세요" : "이 단계 하나만 정하면 돼요") + "</b></p>" + opsAskWhy(x);
  rows.push(["볼 것", "<b>" + esc(A.look) + "</b>"]);
  rows.push(["내용", body]);
  rows.push(["물음", '<b class="ops-dec">' + esc(A.q) + "</b>", "q"]);
  if (mode === "ask") rows.push(["추천", A.rec ? esc(A.rec) : '<span class="muted">맥이 추천을 적지 않았어요.</span>']);
  if (A.then) rows.push([mode === "script" ? "컨펌하면" : "승인하면", esc(A.then)]);
  h += opsDlHtml(rows, "ops-ask-c");
  if (mode === "script") {
    h += '<div class="ops-acts">' + (T ? '<a class="btn primary ops-btn ops-ask-go" href="' + esc(T.href) + '">대본 열고 정하기 ↗</a>' : '<span class="ops-ask-no">대본을 여는 주소가 없어요 — 태스크 노트에 대본 링크를 적어 주세요.</span>') + "</div>" +
      '<p class="small muted ops-doc-st">좋으면 그 화면에서 컨펌하고, 고칠 점도 거기에 남겨요. 컨펌하기 전에는 그다음 단계를 묻지도, 처리하지도 않아요.</p>';
    if (A.src) h += '<div class="ops-body">' + foldHtml("opsSrc:" + x.id, '대본 원문 <span class="small muted">여기서 바로 읽기</span>', '<div class="ops-text" tabindex="0" aria-label="대본 원문">' + esc(A.src) + "</div>" + (A.src.length >= OPS.LIM.askSrc - 200 ? '<p class="small muted">길어서 일부가 빠졌을 수 있어요 — 전체는 대본 화면에서 봐 주세요.</p>' : ""), { open: false, flat: true }) + "</div>";
    return h;
  }
  if (go) h += '<div class="ops-go">' + go + "</div>";
  return h;
}
