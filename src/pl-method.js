/* ───────── 기억 방법 — 볼트 방식대로 (palace.html 이 끼운다 · 2026-12-04 동욱 「결합 등 기억에 관련된 모든 방법은 볼트에 저장된 방식대로 최신화」) ─────────
   정본은 볼트 노트 넷 (MT_NOTES). 맥 palace_app.py 가 그 노트의 절을 vo.data/palace 의 method 로 실어 보내면 그걸 그대로 쓰고
   (method = {at, mnem, combine, palace, stages, review, test} — 글은 줄바꿈 글이나 줄 배열, stages 는 [[번호, 이름, 설명] …]),
   아직 안 오면 아래 MT_BASE(노트 줄임본)를 쓴다 — 노트가 바뀌면 앱도 따라가게 하려면 method 가 와야 한다.
   발음매개 초안·결합 추천·Brainy 대화가 같은 규칙(mtRules)을 받는다. */
const MT_NOTES = ["1_MyBrain/학습/외국어 암기/외국어 암기 안내.md", "2_LLMWiki/wiki/자기경영/기억의 궁전.md", "2_LLMWiki/wiki/자기경영/발음매개법.md", "2_LLMWiki/wiki/자기경영/요약 - 오리쌤TV 메타천일문 1001문장.md"];
const MT_BASE = {
  mnem: ["변환 순서: 전부 한 번에 → 나눠서 전부 → 나눠서 일부만",
    "유음 기법을 쓰고, 빠르게 떠오르는 것을 먼저",
    "유사도 상·중·하 — 낮을수록 반복을 늘린다",
    "기본은 바른 매개(발음만 변환), 양면 매개는 고급",
    "초안 하나 = 소리 고리 · 어떤 변환 · 유사도 · 그림(결합 장면) · 반복"],
  combine: ["매개어와 뜻을 과장된 장면 하나로 묶는다",
    "상상(말이 안 되게) · 구체(눈에 보이게) · 감각(소리·냄새·촉감) · 감정(놀람·웃음·공포) 중 무엇을 썼는지 적는다"],
  palace: ["문장 속 핵심 단어를 이미지로 바꿔 면에 놓는다",
    "이미지가 나오는 순서 = ==영어 어순 그대로== (연쇄 + 장소)",
    "문장 속 모르는 단어는 발음매개로 바꿔 장면에 넣는다",
    "한국어 뜻만 올리지 않는다",
    "**한 면에 1~2개만**",
    "장 안의 면은 전화 다이얼처럼 — 왼쪽→오른쪽, 위→아래 (1 2 3 / 4 5 6 / 7 8 9, 10번째 면은 0 자리) · 0 / 123 / 456 / 789 네 묶음으로 외운다"],
  stages: [["1", "장소와 결합", "문장 속 핵심 단어를 이미지로 바꿔 면에 놓고 영어 어순대로 잇는다"],
    ["2", "메타반복", "한국어 해석을 듣고 영어로 꺼내 말하기 + 바꿔 말해 보기"],
    ["3", "미션", "이미지 힌트 보며 10문장 100초 → 힌트 없이 60초 · 60초 안에 3번 성공"]],
  review: ["간격: 단계 0 다음 날 · 1 +3일 · 2 +7일 · 3 +14일 · 4 +30일 · 5 장기 기억",
    "**맞히면 한 단계 위, 틀리면 0**",
    "같은 단어를 2번 틀리면 새 매개 2~3개를 제안받는다",
    "문장이 자꾸 막히면 장면을 더 과장하거나 면을 바꾼다"],
  test: ["뜻 → 매개어 → 장면 → 외국어 발음"]
};
const MT_NAME = { mnem: "발음매개", combine: "결합", palace: "장소 결합 (문장)", stages: "문장 스테이지", review: "복습", test: "시험 방향" };
const mtHas = v => Array.isArray(v) ? v.length > 0 : !!String(v || "").trim();
const mtRaw = k => { const v = PAL?.method?.[k]; return mtHas(v) ? v : MT_BASE[k]; };
const mtLines = k => { const v = mtRaw(k); return (Array.isArray(v) ? v.map(x => Array.isArray(x) ? x.join(" ") : String(x)) : String(v).split(/\n+/)).map(s => s.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean); };
function stages(){
  const v = mtRaw("stages");
  if (!Array.isArray(v)) return MT_BASE.stages;
  return v.map((x, i) => Array.isArray(x) ? [String(x[0] ?? i + 1), String(x[1] || ""), String(x[2] || "")]
    : x && typeof x === "object" ? [String(x.n ?? i + 1), String(x.name || ""), String(x.desc || "")]
    : [String(i + 1), String(x), ""]);
}
const mtFromVault = () => !!PAL?.method;
/* 발음매개 초안 · 결합 추천 · 대화가 같이 받는 규칙 글 */
function mtRules(keys){
  return keys.map(k => `[${MT_NAME[k]}]\n` + (k === "stages" ? stages().map(([n, nm, ds]) => `- ${n} ${nm}${ds ? ": " + ds : ""}`) : mtLines(k).map(l => "- " + l)).join("\n")).join("\n");
}
/* 접는 「기억 방법」 칸 — 궁전 탭 · 매개 탭 아래. 광고 · 강의 실습 교과서와 같은 모양(explain-rich.js — 소제목 · 굵게 · 표 + 해석 한 줄, 2026-12-18)
   볼트 노트 글은 그대로 보인다(꾸밈 ** · == 도 노트에 있으면 그대로) — 표는 문장 스테이지만, 글을 지어 넣지 않는다 */
const MT_LEAD = { mnem: "모르는 외국어 단어를 **비슷한 소리의 우리말**로 바꿔 그림으로 외워요.", combine: "매개어와 뜻을 **장면 하나**로 묶어요.",
  palace: "문장을 익숙한 장소의 **면**에 놓고 걸으며 꺼내요.", stages: "문장 하나가 거치는 단계예요.", review: "잊기 전에 다시 꺼내 보는 간격이에요.", test: "시험은 이 방향으로 봐요." };
function mtMd(keys){
  const L = [];
  keys.forEach(k => {
    L.push("### " + MT_NAME[k], MT_LEAD[k] || "", "");
    if (k === "stages") {
      const st = stages(), cell = x => String(x || "").replace(/\|/g, "\\|").replace(/\n+/g, " ");
      L.push("| 단계 | 이름 | 하는 것 |", "|---|---|---|", ...st.map(([n, nm, ds]) => `| ${cell(n)} | **${cell(nm)}** | ${cell(ds)} |`), "",
        `→ 볼 곳: 위에서 아래로 한 단계씩 — ${st.length}단계까지 가면 그 문장은 끝이에요.`, "");
    } else L.push(...mtLines(k).map(l => "- " + l), "");
  });
  return L.join("\n");
}
function mtCard(keys){
  const body = window.ER ? ER.block(mtMd(keys), { cls: "mt-er" }) : keys.map(k => `<div class="stack" style="gap:4px"><span class="lbl" style="margin:0">${MT_NAME[k]}</span><ul class="mt-l">${mtLines(k).map(l => `<li>${esc(l)}</li>`).join("")}</ul></div>`).join("");
  return `<details class="card mt"><summary><h2 style="display:inline">📖 기억 방법</h2> <span class="small muted">볼트 방식대로 · 교과서</span></summary>
    <div class="stack" style="margin-top:12px">${body}
    <p class="small muted">${mtFromVault() ? `볼트 노트에서 읽어 왔어요${PAL.method.at ? " · " + esc(ago(PAL.method.at)) : ""}.` : "볼트 노트(외국어 암기 안내 · 장소 기억법 · 발음매개법 · 메타천일문 요약)를 줄여 둔 것이에요 — 맥이 노트를 실어 보내면 노트대로 바뀌어요."}</p></div></details>`;
}
