/* 🎓 실습 단계 고르기 · 규칙 글(src/home-practice.js) — node tests/home/practice.cjs. 강의 실습 앱(course.html)의 고르는 함수와 같은 칸을 고르는지도 견준다. 꾸민 자료만 */
const A = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), R = p => fs.readFileSync(path.join(__dirname, "../../src", p), "utf8");
global.NX = require("../../src/next-one.js"); const H = require("../../src/home-practice.js");
const cell = (key, st, o) => Object.assign({ key, st, title: key, req: [{ id: "a", t: "첫 요구", ok: true }, { id: "b", t: "**둘째** 요구" }], chk: [] }, o), task = (name, status, L, o) => Object.assign({ name: "T-" + name, status, crit: L.map((c, i) => ({ box: i, cell: c[0], done: !!c[1], text: "기준 " + i })) }, o);
const C = (id, cells, tasks) => ({ id, name: id + " 강의", map: "지도.md", parts: [{ name: "P1", cells }], listen: [], tasks });
/* 앱의 실제 함수를 뽑아 같은 자료로 돌린다 */
const src = R("course.html"), from = src.indexOf("const crSt = t =>"), to = src.indexOf("/* ── Brainy와 같이 하기 — 누르면 바로");
A.ok(from > 0 && to > from, "course.html 의 고르는 함수 자리");
const app = new Function("NX", "PRIO", "S", `const practice = c => c.parts.flatMap(p => p.cells), cellBy = (c, k) => practice(c).find(x => x.key === k) || null, isListen = x => x.key[0] === "l", taskStatus = t => t.status, critOn = (t, k) => !!k.done, cellOn = (c, x) => x.st === "done"; ${src.slice(from, to)}; return nextCell;`);
const base = [cell("s1", "done"), cell("s2", "todo"), cell("s3", "similar"), cell("s4", "doing"), cell("s5", "merged")];
const cases = [
  [C("c", base, []), {}], [C("c", base, [task("가", "진행", [["s3"]])]), {}], [C("c", base, [task("가", "진행", [["s3", 1], ["s4"]]), task("나", "할일", [["s2"]])]), {}],
  [C("c", base, [task("가", "보류", [["s2"]])]), {}], [C("c", base, [task("가", "할일", [["s2"]])]), { 가: "C" }], [C("c", base, [task("가", "할일", [["s2"]]), task("나", "할일", [["s4"]])]), { 나: "A" }],
  [C("c", base, [task("가", "할일", [[null]])]), { 가: "A" }], [C("c", base, [task("가", "할일", [["없는 칸"]])]), {}], [C("c", base, [task("가", "완료", [["s2"]])]), {}], [C("c", [cell("s1", "done")], []), {}]];
cases.forEach(([c, p], i) => { const a = app(NX, { p }, {})(c), b = H.nextCell(c, { prio: n => p[n] || "" }); A.equal(b && b.x.key || null, a && a.key || null, "앱과 같은 칸 " + i); });
/* 이어진 태스크는 자료에 적힌 것만 */
let L = H.courseItems({ courses: [C("c1", base, [task("s2 비슷한 이름", "할일", [[null]])]), C("c2", base, [task("이은 일", "진행", [["s3"]])])] });
A.equal(L[0].task, "", "완료 기준에 칸 번호가 없으면 비슷한 이름이라도 잇지 않음"); A.equal(L[1].task, "이은 일"); A.equal(L[1].next, "둘째 요구"); A.deepEqual([L[1].n, L[1].N], [1, 2]);
A.equal(L[1].doc, "cr.talk/c2-c" + H.hid("s3"), "강의 실습과 같은 대화 문서");
/* 광고 — 공통 기반이 남으면 채널 과는 잠김, 끝 · 보류 · C 는 뺌 */
const ad = s => ({ plan: { order: { channels: ["naver"] }, tracks: [{ id: "common", name: "공통" }, { id: "naver", name: "네이버" }] }, tasks: [["C1", "common", s], ["C2", "common", "보류"], ["N1", "naver", "할일"], ["N2", "naver", "진행"]].map(x => ({ id: x[0], title: "T-일 " + x[0], track: x[1], status: x[2], exists: true, crit: [{ box: 0, t: "기준", done: false }] })) });
let a = H.adItems(ad("할일")); A.deepEqual(a.items.map(x => x.lesson), ["C1", "N2"]); A.equal(a.locked, 1);
A.deepEqual(H.adItems(ad("할일"), { prio: n => n === "일 C1" ? "D" : "" }).items.map(x => x.lesson), ["N2"]); A.equal(H.adItems(null).items.length, 0);
/* 순서 — 내 차례가 맨 앞, 이어진 태스크 있는 것이 없는 것보다 앞 */
A.deepEqual(H.order(L.concat(a.items), it => it.lesson === "N2" ? "mine" : "").map(x => x.id)[0], "ad:N2"); A.equal(H.order(L)[1].task, "");
/* 규칙 글 — 돈 · 보내기 · 지우기 · 공개는 따로 묻기, 강의 실습 앱 규칙의 뼈대가 빠지지 않음 */
["돈이 나가는", "다른 사람에게 보내기", "지우기", "공개 배포", "```approve", "앞서 받은 승인을"].forEach(w => A.ok(H.STOP.includes(w), "멈춤 규칙: " + w));
const rule = H.courseRules(L[1], s => s, "설명법", "사진"), app2 = R("course-talk.js") + R("course-brainy.js");
[".claude/skills/course-practice/SKILL.md", "§1-4-1 「Brainy가 진행」", "진행.md", "보고서.md", "요구 대조표(충족 근거 / 미충족 / 확인 불가)", "4_Outputs/강의 실습 앱/결과/"].forEach(w => { A.ok(rule.includes(w), "규칙에 있음: " + w); A.ok(app2.includes(w), "앱에도 있음: " + w); });
A.ok(H.courseRules(L[0], s => s).includes("이어진 태스크 없음")); A.ok(app2.includes("`/course-practice ${c.name}") || R("course.html").includes("`/course-practice ${c.name} — ${x.title} 진행하자`"));
const k = H.ask("앞글\n```ask\n정할 것: 갈까요? · 지금 · 나중\n확인: 사진 한 장\n```"); A.equal(k.rest, "앞글"); A.deepEqual(k.rows[0].pick, ["지금", "나중"]); A.equal(k.rows[1].t, "사진 한 장"); A.equal(H.ask("없음"), null);
/* 홈은 한 묶음이라 같은 이름의 함수를 또 만들면 앞의 것을 덮어쓴다(2026-12-28 prRow 선례) — 이 화면의 이름은 하나뿐 */
const page = R("../_dev/plain/home/index.html"); ["decide", "from", "say", "tabs", "talk", "practice-view"].forEach(f => [...R("home-" + f + ".js").matchAll(/^  (?:async )?(?:function|var) (\w+)/gm)].forEach(m => A.equal((page.match(new RegExp("^  (?:async )?(?:function|var) " + m[1] + "\\b", "gm")) || []).length, 1, "같은 이름: " + m[1] + " (" + f + ")")));
/* 나머지 모든 태스크 — 같은 틀(2026-12-28). 까닭은 업무 판에 적힌 것만, 없으면 시작할 수 있는 일 */
const pt = (name, st, done, o) => Object.assign({ key: "k" + name, name, status: st, project: "가상", crit: done.map((d, i) => ({ box: i, t: "단계 " + i, done: !!d })) }, o);
const PT = [pt("먼저", "할일", [0]), pt("나중", "할일", [0]), pt("찬 것", "진행", [1, 1]), pt("날짜", "할일", [0]), pt("몸으로", "할일", [0]), pt("바깥", "할일", [0]), pt("정할", "할일", [0]), pt("판에 없음", "할일", []), pt("실습", "할일", [0]), pt("끝", "완료", [1]), pt("보류한", "보류", [0]), pt("다음 강의", "할일", [0])];
const GT = { 나중: ["먼저"], 날짜: ["2027-02-06 이후"], 몸으로: ["동욱 직접"], 바깥: ["동욱 실행"] };
const ti = (T, o) => Object.fromEntries(H.taskItems(T, Object.assign({ today: "2026-12-28", gate: n => GT[n] ? { why: "까닭", needs: GT[n] } : null, pick: n => n === "정할", course: n => n === "다음 강의" ? { c: { name: "강의" }, x: { title: "앞 칸" } } : null }, o), { 실습: 1 }).map(x => [x.task, x]));
let I = ti(PT); A.deepEqual(Object.fromEntries(Object.entries(I).map(([k, x]) => [k, x.grp])), { 먼저: "go", 나중: "wait", "찬 것": "self", 날짜: "wait", 몸으로: "self", 바깥: "go", 정할: "wait", "판에 없음": "go", "다음 강의": "wait" });
A.equal(I["나중"].why, "「먼저」이 끝나면"); A.equal(I["바깥"].tag, "준비 뒤 승인"); A.equal(I["먼저"].doc, "pw.talk/k먼저"); A.ok(I["다음 강의"].inCourse);
A.equal(ti(PT, { today: "2027-02-06" })["날짜"].grp, "go", "그날이 되면"); A.equal(ti(PT, { crit: (n, b, v) => n === "먼저" || v })["나중"].grp, "go", "앞 태스크의 단계를 다 채우면 열림"); A.equal(ti(PT, { prio: n => n === "먼저" ? "D" : "" })["먼저"].grp, "wait"); A.equal(H.taskItems(null, {}, {}).length, 0);
console.log("ok — 실습 단계 고르기");
