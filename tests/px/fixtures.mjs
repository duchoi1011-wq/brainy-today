/* 테스트 자료 — 꾸민 글만(실제 강의 · 볼트 내용 없음). 두 강의(cA · cB)가 같은 참고서 글을 갖고(검수 1),
   한 장 안에 같은 문단 묶음이 두 번 · 같은 낱말이 두 곳에 나온다(검수 3). 길게 만들어 창 · 안쪽 칸이 스크롤된다(검수 2). */
const para = (i) => `${i}번째 문단입니다. 이 문단은 스크롤 위치를 확인하려고 넣은 설명 글이고 번호 ${i} 가 붙어 있어요.`;
export const REPEAT = "같은 문장이 두 번 나오는 반복 확인용 문장입니다";
export const WORD = "체크포인트";
function tbMd(title) {
  const L = [`# ${title}`, "", "## 파트 요약 해설", ""];
  for (let i = 1; i <= 40; i++) {
    if (i === 3) L.push(`세 번째 자리의 ${WORD} 는 처음 나오는 낱말이에요.`, "");
    if (i === 33) L.push(`서른세 번째 자리의 ${WORD} 는 두 번째로 나오는 낱말이에요.`, "");
    if (i === 10 || i === 25) { L.push("반복 묶음 앞 문단 — 앞뒤 글까지 똑같이 만든 덩어리의 첫 줄입니다. 앞뒤 예순 글자가 같아도 몇 번째인지로 자리를 찾는지 보려고 이 줄을 길게 썼어요.", "", REPEAT + ".", "", "반복 묶음 뒤 문단 — 앞뒤 글까지 똑같이 만든 덩어리의 끝 줄입니다. 뒤쪽 예순 글자도 똑같아야 해서 이 줄도 일부러 길게 늘여 썼어요.", ""); }
    L.push(para(i), "");
  }
  return L.join("\n");
}
const study = (n) => [{ part: 1, title: `${n} Part1 기초` }, { part: 2, title: `${n} Part2 응용` }];
const course = (id, n) => ({ id, name: n, full: "", study: study(n), parts: [{ name: "Part 1", cells: [] }], listen: [], tasks: [] });
const turns = (n) => Array.from({ length: n }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: `대화 ${i + 1}번 — ` + "길게 쓴 대화 글입니다. ".repeat(6), at: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString() }));
const adBook = (id) => ({ glance: Array.from({ length: 25 }, (_, i) => `${id} 과 한눈에 ${i + 1}번 줄 — 광고 교과서 안쪽 칸 스크롤 확인용 글입니다.`).join("\n\n"),
  memo: ["외울 것 하나", "외울 것 둘"], more: Array.from({ length: 30 }, (_, i) => `더보기 ${i + 1} 문단.`).join("\n\n"), quiz: [{ q: "문제 하나", a: "답 하나" }] });
const adTask = (id, week) => ({ id, title: "T-과 " + id, week, track: "base", products: ["p1"], status: "할일", crit: [], exists: true, estimate: "1시간", book: adBook(id) });
export const SEED = {
  "cr.data/main": { courses: [course("cA", "강의가"), course("cB", "강의나")], at: "2026-12-14T00:00:00Z" },
  "cr.study/cA": { name: "강의가", pages: [{ title: "강의가 Part1 기초", part: 1, tldr: "가 한눈에", secs: [] }, { title: "강의가 Part2 응용", part: 2, tldr: "가 둘", secs: [] }] },
  "cr.study/cB": { name: "강의나", pages: [{ title: "강의나 Part1 기초", part: 1, tldr: "나 한눈에", secs: [] }, { title: "강의나 Part2 응용", part: 2, tldr: "나 둘", secs: [] }] },
  "tb.page/course-cA-p1": { app: "course", key: "course-cA-p1", md: tbMd("참고서 Part1"), at: "2026-12-14T00:00:00Z", chars: 3000 },
  "tb.page/course-cA-p2": { app: "course", key: "course-cA-p2", md: tbMd("참고서 Part2 다른 장"), at: "2026-12-14T00:00:00Z", chars: 3000 },
  "tb.page/course-cB-p1": { app: "course", key: "course-cB-p1", md: tbMd("참고서 Part1"), at: "2026-12-14T00:00:00Z", chars: 3000 },
  "cr.talk/cA-b0": { at: "2026-12-14T00:00:00Z", title: "대화", turns: turns(40), past: [] },
  "ad.data/main": {
    plan: { title: "광고 실습", subtitle: "테스트", channels: { base: { short: "기반", name: "기반" } }, products: { p1: { name: "상품1", full: "상품 하나", goal: "목표", metric: "지표" } },
      order: { products: ["p1"] }, weeks: [{ week: 1, label: "첫 주" }], tracks: [{ id: "base", name: "기반" }], principles: [], budgetShare: { note: "", p1: {} },
      glossary: [], metrics: [], metricSlots: [], learningLinks: [], boards: [], tools: [] },
    tasks: [adTask("1-1", 1), adTask("1-2", 1)], at: "2026-12-14T00:00:00Z"
  },
  "tb.page/ad-1-1": { app: "ad", key: "ad-1-1", md: tbMd("광고 참고서 1-1"), at: "2026-12-14T00:00:00Z", chars: 3000 },
  "ad.talk/1-1": { at: "2026-12-14T00:00:00Z", title: "대화", turns: turns(40), past: [] },
  "vo.in/keep-me": { note: "사용자 자료 — 테스트 내내 그대로여야 함" }
};
