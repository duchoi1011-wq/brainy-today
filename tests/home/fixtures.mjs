/* Brainy 홈 개편(2026-12-18) 테스트 자료 — 꾸민 글만(실제 볼트 · 기록 없음). 오늘 날짜는 돌리는 맥의 날짜로 만든다. */
const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const NOW = new Date();
export const TODAY = ymd(NOW);
const ago = n => ymd(new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() - n));
const mon = (() => { const x = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ymd(x); })();

const projects = [
  { name: "가 프로젝트 큰 방향", short: "가방향", parent: "", deliverable: "큰 방향 산출물", note: "", metrics: [{ label: "지표 하나", start: 0, now: 3, goal: 10, unit: "개", asOf: TODAY }], milestones: [{ label: "첫 단계", done: true }, { label: "둘째 단계", doing: true }, { label: "셋째 단계" }] },
  { name: "나 프로젝트 하위", short: "나하위", parent: "가 프로젝트 큰 방향", deliverable: "하위 산출물", note: "", metrics: [], milestones: [] },
  { name: "다 프로젝트 따로", short: "다따로", parent: "", deliverable: "따로 산출물", note: "", metrics: [], milestones: [] }
];
const tasks = [
  { title: "T-강의 실습 마치기 Part 3", project: "가방향", status: "진행", due: ago(2), done: 1, total: 3, next: "CH2 실습 칸 열기" },
  { title: "T-광고 세트 만들기", project: "가방향", status: "할일", due: "", done: 0, total: 2, next: "" },
  { title: "T-하위 일 하나", project: "나하위", status: "할일", due: "", done: 0, total: 0, next: "자료 모으기" },
  { title: "T-하위 일 멈춤", project: "나하위", status: "보류", due: "", done: 0, total: 0, next: "" },
  { title: "T-따로 콘텐츠 대본 쓰기", project: "다따로", status: "할일", due: "", done: 0, total: 0, next: "" },
  { title: "T-어디에도 없는 일", project: "", status: "할일", due: "", done: 0, total: 0, next: "" },
  { title: "T-이름 틀린 프로젝트 일", project: "없는프로젝트", status: "할일", due: "", done: 0, total: 0, next: "" }
];
const long = Array.from({ length: 40 }, (_, i) => `- 허브 로그 ${i + 1}번 줄 — 스크롤 확인용 글입니다.`).join("\n");
export const SEED = {
  "snapshot/main": {
    date: TODAY, generatedAt: `${TODAY}T06:00:00+09:00`, weekStart: mon, countedThrough: ago(1), tasksUpdatedAt: `${TODAY}T06:00:00+09:00`,
    brainy: { line: "어젯밤 한 줄", next: "다음 한 걸음", good: "잘한 것", confront: "직면할 것" },
    today: [
      { key: "worship", label: "경건생활", hint: "7up · 묵상", promise: null },
      { key: "sentence", label: "오늘의 글", hint: "오늘 한 일", promise: null },
      { key: "workout", label: "운동", hint: "세트", promise: "workout" },
      { key: "content", label: "이벤트랩 콘텐츠 1개", hint: "", promise: "media" },
      { key: "meal", label: "식단", hint: "", promise: null },
      { key: "spend", label: "지출", hint: "", promise: null }
    ],
    promises: [{ key: "workout", label: "운동", goal: 5, done: 1 }],
    tasks, projects,
    health: { weight: { now: 80, goal: 75, start: 84, asOf: ago(1) }, pullup: { now: 12, goal: 20, asOf: ago(2) }, days: [], targets: { kcal: 1800, protein: 160 } },
    flow: { inbox: 12, areas: [{ a: "영역1", n: 30 }, { a: "영역2", n: 20 }], project: 7, task: 34, card: 10, out: 5, at: TODAY },
    wikiMap: [{ label: "영역1", counts: [3, 4, 5, 1, 0] }, { label: "영역2", counts: [2, 2, 1, 0, 0] }],
    week: [], wikiMap2: null
  },
  "snapshot/wiki": { pages: [{ t: "위키 페이지 하나", a: "영역1", d: 2, tl: "요약 글", u: TODAY, h: [] }] },
  "proj/p1": { id: "p1", name: "가 프로젝트 큰 방향", body: "# 허브\n" + long, tasks: [{ title: "T-강의 실습 마치기 Part 3", status: "진행", due: ago(2), body: "본문" }, { title: "T-광고 세트 만들기", status: "할일", due: "", body: "" }], done: [{ title: "T-끝난 일 하나", done: ago(3) }, { title: "T-끝난 일 둘", done: ago(5) }], cards: [], meetings: [], exportedAt: `${TODAY} 06:00` },
  "vocab/main": { terms: [{ t: "낱말1", d: "뜻1", c: "영역", lv: 1, core: true }, { t: "낱말2", d: "뜻2", c: "영역", lv: 2, core: true }, { t: "낱말3", d: "뜻3", c: "영역", lv: 3 }, { t: "낱말4", d: "뜻4", c: "영역", lv: 4 }] },
  /* 🔔 알림 · 예약 확인 — 가상 예약 작업 이름만 */
  "sync/alerts": { updatedAt: `${TODAY}T22:00:00+09:00`, items: [
    { id: "launchd:a", kind: "launchd", title: "가 백업", when: "매일 23:30", last: `${TODAY}T01:30:00+09:00`, ok: "성공", note: "정상 끝남" },
    { id: "launchd:c", kind: "launchd", title: "다 정산", when: "매일 05:40", last: `${TODAY}T17:41:00+09:00`, ok: "실패", note: "종료 코드 1" },
    { id: "claude:b", kind: "claude", title: "나 아침 제안", when: "매일 06:18", last: `${TODAY}T06:30:00+09:00`, ok: "기다림", note: "답 기다림" }
  ] },
  "marks/prio": { p: { "광고 세트 만들기": "C" }, app: {}, at: {} },
  /* 프로젝트 작업실(pw_app.py) 문서 — 이름으로 맞춘다. 광고 세트 만들기는 광고 실습 C1 과와 이어 둠 */
  "pw.data/main": { updatedAt: `${TODAY}T06:00:00+09:00`, projects: [], today: [], tasks: [
    { key: "k1", name: "광고 세트 만들기", project: "가 프로젝트 큰 방향", status: "할일", ad: "C1", next: "C1 과 실습 칸 열기", log: [`[${ago(4)}] 생성 | 할일 — 꾸민 로그 하나`, `[${ago(1)}] 수정 | 교과서 칸 넣음 — 꾸민 결과 로그`], updated: ago(1) },
    { key: "k2", name: "강의 실습 마치기 Part 3", project: "가 프로젝트 큰 방향", status: "진행", next: "CH2 실습", log: [`[${ago(2)}] 진행 | 꾸민 진행 로그`], updated: ago(2) },
    /* 맥(pw_app.py)은 열린 태스크를 전부 올린다 — 앱이 따로 없는 일도 목록에 있어야 실제와 같다 */
    { key: "k8", name: "하위 일 하나", project: "나하위", status: "할일", next: "자료 모으기", log: [] },
    { key: "k9", name: "어디에도 없는 일", project: "", status: "할일", next: "", log: [] },
    { key: "k10", name: "따로 콘텐츠 대본 쓰기", project: "다따로", status: "할일", next: "", log: [] }
  ] },
  "vo.data/main": { big: "이 문서는 홈이 받으면 안 됨" },
  "vo.data/palace": { updatedAt: TODAY, palaces: [
    { name: "궁전-현장", cat: "영어 회화", for: "영어 회화장", kind: "기존", goal: 100, chapters: [{ n: 1, name: "현관", faces: 2, slots: [{ no: "1-1", name: "신발장", placed: "word1", memo: "" }, { no: "1-2", name: "", placed: "", memo: "" }] }, { n: 2, name: "", faces: 1, slots: [{ no: "2-1", name: "", placed: "", memo: "" }] }] },
    { name: "궁전-집", cat: "", for: "", kind: "즉석", goal: 0, chapters: [] }
  ] },
  [`checks/${TODAY}`]: { date: TODAY, items: { worship: true }, notes: { qna: { a1: "깨달은 것 글", a3: "예전 3번 답", a7: "예전 7번 기도 답" } }, meals: [], spend: [] },
  [`checks/${ago(1)}`]: { date: ago(1), items: { workout: true, sentence: true }, notes: { sentence: { text: "어제 쓴 오늘의 글" } }, meals: [], spend: [] }
};
