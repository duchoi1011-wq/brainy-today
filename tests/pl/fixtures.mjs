/* 러닝 노트 교과서 시험 자료 — 꾸민 글만(실제 볼트 내용 없음). 오늘 날짜는 앱과 같은 한국 날짜로 */
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const due = days => days.map(n => ({ md: kday(n).slice(5), iso: kday(n), mark: "" }));
export const TODAY = kday();
export const PAGE_A = "판정 흐름 연습";
export const FLOW_A = ["[[광고 지표]] 클릭률을 먼저 본다", "전환율은 결제 ÷ 방문", "예산은 손익분기 안에서", "바꾼 뒤 사흘은 기다린다"];
const page = (id, o) => ({ id, title: id, why: "", state: "대기", rank: 1, created: kday(-3), dueLine: "", due: [], tasks: [], flow: [], ask: [],
  look: [], from: [], log: [], notes: {}, base: null, full: [], ...o });
export const SEED = {
  "vo.data/palace": { palaces: [{ name: "궁전-집", cat: "시험 회화", for: "", goal: 10, chapters: [{ n: 1, name: "현관",
    slots: Array.from({ length: 10 }, (_, k) => ({ no: "1-" + (k + 1), name: "자리" + (k + 1), memo: "" })) }] }] },
  "vo.data/main": { foreign: [], terms: [] },
  "pl.data/img": { img: {} },
  "pl.data/mem": { projects: [] },
  "pl.data/learn": { updatedAt: "2026-12-18T00:00:00Z", vault: "", logs: [], pages: [
    page(PAGE_A, { why: "광고 숫자를 보고 바로 판정하려고", tasks: ["T-광고 점검"], flow: FLOW_A, from: ["[[광고 지표]] 판정 절"],
      notes: { "1": { why: "클릭률이 **먼저**예요. ¶ | 지표 | 뜻 | ¶ |---|---| ¶ | CTR | 클릭률 | ¶ → 볼 곳: ==클릭률이 낮으면 소재부터==",
        ex: "```흐름 ¶ 노출 :: 광고가 보임 ¶ 클릭 ¶ !! 구매 ¶ ```", ctx: "[[광고 지표]] 판정 절" } },
      full: ["### 원문 소제목", "- 첫 점", "그대로 둔 ==형광== 문장"] }),
    page("외우는 주제", { state: "외우는 중", rank: 2, flow: ["첫째 줄", "둘째 줄"], ask: ["외우는 주제를 말해 봐"], due: due([0, 3, 7]),
      dueLine: "x" })
  ] }
};
