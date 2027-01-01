/* 홈에서만 쓰는 마감. 선택하지 않아도 일이 끝나도록 필수 질문·승인과 분리한다.
   보고 블록 밖에 적어야 일반 대화와 실습, 다음 답의 대화 기록에 같은 보기가 남는다. */
var HOME_SKILL = (function () {
  var question = "어떤 스킬을 개선할까요?";
  var rule = [
    "[스킬 제안] 최종 담당이 실제 업무를 마친 답(완료 기준을 확인하고 완료 처리를 묻는 답 포함)에서 결과·검증·남은 일 뒤에 한 번만, 또는 사용자가 스킬 제안을 직접 요청할 때 본문에 「" + question + "」를 쓴다.",
    typeof TOPEN !== "undefined" ? TOPEN.scopeRule : "상위 절차·다른 부서·새 자동화도 검토한다.",
    "이 일에서 확인한 근거로 ‘1. 추천 ’부터 최대 3개를 한 줄씩 적는다. 첫 안은 추천. 불편했던 점 → 다음에 언제 무엇을 바꿀지와 효과 → 스킬 이름 순서. 이미 고친 것은 뺀다.",
    "「여러 번호를 골라도 돼요. 고른 것만 반영 대상이에요.」와 「0. 그대로 마감」을 함께 쓴다. 근거가 없으면 지어내지 말고 0을 추천하고 직접 적기도 안내한다.",
    "단순 질문·진행 중·막힘·외부 행동 승인 대기·복습·이번 수정만·이미 답한 일·선택 반영 직후에는 자동으로 묻지 않는다. 선택은 직전 보기와 대조하고 0이면 변경 없이 닫는다. 다른 승인이나 실행 허가로 해석하지 않는다. 기존 쓰기 제한과 /log 확인 절차를 지킨다.",
    "마감 보기는 일반 질문 규칙에서 제외한다. 답을 기다리며 일을 멈추지 않는다. 보고 블록이 필요하면 그 앞에 쓴다. 스킬 제안은 decide·choices·quiz·ways·승인 블록에 넣지 않는다."
  ].join("\n");
  var request = "이 대화에서 한 일을 바탕으로 어떤 스킬을 개선할지 제안해 줘. 추천과 이유, 여러 개를 고를 수 있는 번호와 0 그대로 마감을 보여 줘. 아직 변경하거나 보내지 마. " + (typeof TOPEN !== "undefined" ? TOPEN.scopeRule : "");
  function action(turns, busy, once, hideRequest) {
    var a = turns && turns[turns.length - 1];
    if (busy || once || !a || a.role !== "assistant" || !a.content || a.pending || a.wait || a.err) return "";
    var asked = /어떤\s*스킬을?\s*(?:개선|최적화|고칠|다듬)|0(?:번|[.)])?\s*(?:이번엔\s*)?그대로 마감/;
    var text = String(a.content).replace(/```[\s\S]*?(```|$)/g, "");
    var pos = text.search(/어떤\s*스킬을?\s*(?:개선|최적화)할까요[?？]/);
    if (pos >= 0) {
      var tail = text.slice(pos).replace(/\*\*/g, "").replace(/^[ \t]*[•-]\s*/gm, "").replace(/[①②③]/g, function (n) { return ("①②③".indexOf(n) + 1) + "."; });
      var nums = Array.from(tail.matchAll(/^[ \t]*([1-3])(?:[.)]|번)[ \t]*\S/gm), function (m) { return m[1]; });
      if (!/^\s*0(?:[.)]|번)?\s*(?:이번엔\s*)?그대로 마감/m.test(tail) || !/^(1|12|123)?$/.test(nums.join("")) || (!nums.length && !/근거가 없|직접 적기/.test(tail))) return "";
      return '<div class="tt-hand" role="group" aria-label="스킬 제안 선택"><strong class="small">스킬 제안 선택</strong>' + nums.concat("0").map(function (n) {
        return '<button type="button" class="btn quiet" data-act="skilldraft" data-choice="' + n + '">' + (n === "0" ? "0 그대로 마감" : n + "번") + '</button>';
      }).join("") + '<span class="small muted">여러 개를 고를 수 있어요. 입력칸에서 확인하고 보내세요.</span></div>';
    }
    if (hideRequest || asked.test(a.content) || (turns.length >= 3 && asked.test(turns[turns.length - 3].content))) return "";
    return '<div class="tt-hand"><button type="button" class="btn quiet" data-act="skilldraft">스킬 제안 받기</button><span class="small muted">요청을 입력칸에 넣어요</span></div>';
  }
  function draft(n) {
    if (n == null) return request;
    if (n === "0") return "스킬 제안은 0번, 그대로 마감해 줘.";
    return /^[123]$/.test(n) ? "스킬 제안 " + n + "번을 선택할게." : "";
  }
  return { rule: rule, draft: draft, action: action };
})();
/* TTR.FLOW가 생성되기 전에 홈의 선택 규칙을 지정한다. 다른 앱은 기존 절차 유지. */
WRAP_ASK = HOME_SKILL.rule;
