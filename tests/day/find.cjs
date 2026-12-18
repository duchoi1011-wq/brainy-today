#!/usr/bin/env node
/* 🗓 오늘 하루 검토 줄 「내 태스크 검색 · 추천」(DAYFIND) 회귀. 브라우저 · 바깥 연결 없음.
   돌리기: node tests/day/find.cjs
   태스크 · 미션 · 프로젝트 이름은 모두 지어낸 시험용이다(실제 이름 · 작품 · 링크를 넣지 않는다). */
"use strict";
const path = require("path"), fs = require("fs");
const SRC = [path.join(__dirname, "..", "..", "src", "day-find.js"), path.join(__dirname, "day-find.js")].find(f => fs.existsSync(f));
const F = require(SRC);
let bad = 0, n = 0;
function ok(cond, msg) { n++; if (!cond) { bad++; console.log("✗ " + msg); } }

/* 가상 태스크 — 실행 앱 이름은 taskApp(t).app.name 자리, 미션은 missionOf(t) 자리 */
const D = [
  { key: "가상채널 인사 영상 촬영분 1건 편집하기", title: "가상채널 인사 영상 촬영분 1건 편집하기", mission: "첫 영상 올리기", project: "가상채널 키우기", app: "촬영실", next: "촬영분 불러와 컷 나누기", st: "todo", today: "", lock: false },
  { key: "촬영실 앱 업로드 검증", title: "촬영실 앱 업로드 검증", mission: "", project: "앱 손보기", app: "촬영실", next: "편집 결과 파일 열어 보기", st: "todo", today: "", lock: false },
  { key: "편집 참고 영상 모으기", title: "편집 참고 영상 모으기", mission: "첫 영상 올리기", project: "가상채널 키우기", app: "작업실", next: "참고 영상 5개 저장", st: "todo", today: "", lock: false },
  { key: "촬영 장비 점검", title: "촬영 장비 점검", mission: "", project: "장비", app: "작업실", next: "배터리 충전", st: "doing", today: "", lock: false },
  { key: "예전 촬영분 편집", title: "예전 촬영분 편집", mission: "지난 시즌", project: "가상채널 키우기", app: "촬영실", next: "자막 넣기", st: "hold", today: "", lock: false },
  { key: "끝난 촬영분 편집", title: "끝난 촬영분 편집", mission: "", project: "가상채널 키우기", app: "촬영실", next: "", st: "done", today: "", lock: false },
  { key: "가상 강의 실습 3차시", title: "가상 강의 실습 3차시", mission: "실습 끝내기", project: "공부", app: "강의 실습", next: "3차시 교안 열기", st: "todo", today: "todo", lock: false },
  { key: "가상 광고 2과", title: "가상 광고 2과", mission: "", project: "광고", app: "광고 실습", next: "소재 등록", st: "todo", today: "", lock: true },
  { key: "주간 회의 자료 정리", title: "주간 회의 자료 정리", mission: "", project: "업무", app: "작업실", next: "지난 회의록 모으기", st: "todo", today: "", lock: false }
];
const keys = a => a.map(x => x.key);

/* ① 검토 줄 추천 — 받아쓰기로 앱 이름이 흐렸어도 제목 · 방법으로 실제 태스크를 찾는다 */
const row = { text: "촬영분 1건 편집하기", how: "촬영실 앱으로 촬영분 불러와 컷 편집 시작하기", raw: "촬영 씨 앱 써서 편집 진행", question: "「촬영 씨」는 촬영실 앱이 맞나요?" };
let s = F.suggest(row, D);
ok(keys(s)[0] === D[0].key, "편집 줄 → 그 촬영분 편집 태스크 첫 추천: " + JSON.stringify(s));
ok(!keys(s).includes("촬영실 앱 업로드 검증"), "검증 일은 추천 안 함");
ok(!keys(s).includes("편집 참고 영상 모으기"), "참고 일은 추천 안 함");
ok(!keys(s).includes("촬영 장비 점검"), "점검 일은 추천 안 함");
ok(!keys(s).includes("예전 촬영분 편집") && !keys(s).includes("끝난 촬영분 편집"), "보류 · 끝은 추천 안 함");
ok(s[0] && /제목/.test(s[0].why) && /촬영분/.test(s[0].why) && /실행 앱 촬영실/.test(s[0].why), "근거에 맞은 칸 · 실행 앱: " + (s[0] && s[0].why));
ok(s[0] && s[0].step === "촬영분 불러와 컷 나누기", "오늘 할 부분 = 그 태스크 다음 걸음");
ok(F.suggest(row, D, { skip: { [D[0].key]: 1 } }).length === 0, "이미 후보인 것은 건너뜀(그러면 엉뚱한 것으로 채우지 않음)");
/* 같은 말이어도 「검증」을 말했으면 검증 일도 후보가 될 수 있다 */
ok(F.meta({ text: "업로드 검증하기" }, D[1]) === "", "말에 있는 곁가지 말은 막지 않음");
ok(F.meta(row, D[1]) === "검증" && F.meta(row, D[2]) === "참고", "곁가지 말 표시");
/* 약한 말만 — 엉뚱한 연결 금지 */
ok(F.suggest({ text: "회의 참석하기", how: "", raw: "회의 가고" }, D).length === 0, "회의 한 마디로 자료 정리 일을 잇지 않음");
ok(F.suggest({ text: "저녁 식사", how: "", raw: "저녁 먹고" }, D).length === 0, "식사는 추천 없음");
ok(keys(F.suggest({ text: "강의 실습 1개 마치기", how: "", raw: "강의 실습 하나" }, D))[0] === "가상 강의 실습 3차시", "실습 줄 → 실습 태스크");
ok(!keys(F.suggest({ text: "광고 2과 마치기", how: "", raw: "광고 2과" }, D)).length, "앞 과 먼저(잠김)는 추천 안 함");

/* ①-2 과 번호를 명시하면 그 열린 과만 — C2 와 C20 혼동 금지 */
const L = (key, app, st, extra) => Object.assign({ key, title: key, mission: "광고 실습 마스터하기", project: "광고", app, next: "다음", st, today: "", lock: false }, extra || {});
const LD = [L("가입 준비하기", "광고 실습 C2", "todo", { title: "가입 준비하기 확인", next: "계정 만들기" }), L("C20 일", "광고 실습 C20", "todo"), L("C1 일", "광고 실습 C1", "todo"), L("강의 C2 일", "강의 실습 C2", "todo"), L("보류 C2", "광고 실습 C2", "hold"), L("끝 C2", "광고 실습 C2", "done"), L("잠김 C2", "광고 실습 C2", "todo", { lock: true })];
s = F.suggest({ text: "광고 실습 C2" }, [{ key: "a", app: "광고 실습 C2", mission: "광고 실습 마스터하기", title: "가입 준비하기", next: "계정 만들기", st: "todo" }]);
ok(keys(s).join() === "a", "광고 실습 C2 → 그 과 추천: " + JSON.stringify(s));
s = F.suggest({ text: "광고 실습 C2" }, LD);
ok(keys(s).join() === "가입 준비하기", "C2 만(C20 · C1 · 다른 앱 · 보류 · 완료 · 잠김 제외, 제목 확인 있어도): " + JSON.stringify(keys(s)));
ok(keys(F.suggest({ text: "C2 마치기" }, LD)).sort().join() === ["가입 준비하기", "강의 C2 일"].sort().join(), "C2 만 말하면 앱 무관 C2 열린 과");
ok(keys(F.suggest({ text: "광고 실습 C20" }, LD)).join() === "C20 일", "C20 은 C2 와 구분");
ok(F.suggest({ text: "광고 실습 C3" }, LD).length === 0, "없는 과는 추천 없음");
ok(F.suggest({ text: "광고 실습 C2" }, LD, { skip: { "가입 준비하기": 1 } }).length === 0, "skip 존중");
ok(keys(F.suggest({ text: "광고 실습 마치기" }, [L("광고 실습 가입 하기", "광고 실습 C2", "todo", { title: "광고 실습 가입하기" })])).length === 1, "과 생략해도 같은 앱 · 실습 갈래 유지");

/* ①-3 광고 실습 5개 접두(C N M G W) — 실제 앱에 있는 과 기준, 일반 문장 오인 금지 */
const AD = ["C1", "C2", "N1", "N4", "M1", "M4", "G1", "G3", "W1"].map(c => L("광고 " + c + " 일", "광고 실습 " + c, "todo"));
AD.push(L("맥북 정리", "작업실", "todo", { title: "맥북 M1 정리" }));
const only = (t, ex) => keys(F.suggest(Object.assign({ text: t }, ex || {}), AD)).join();
ok(only("광고 실습 M1") === "광고 M1 일", "광고 실습 M1 → M1 과: " + only("광고 실습 M1"));
ok(only("광고 실습 N4 마치기") === "광고 N4 일" && only("광고 W1") === "광고 W1 일" && only("광고 G3") === "광고 G3 일", "N · G · W 접두");
ok(only("M1") === "광고 M1 일" && only("g1 마치기") === "광고 G1 일", "단독 코드(소문자 · 마치기 허용)");
ok(only("C2") === "광고 C2 일" && only("광고 실습 C20") === "", "C 기존 동작 · C20 구분");
ok(only("광고 실습 M2") === "" && only("N9") === "", "앱에 없는 N · M 과는 추천 없음");
ok(!/광고 M1/.test(only("맥북 M1 수리")) && !/광고 M1/.test(only("맥북 M1 수리하기", { raw: "맥북 엠원 수리" })), "일반 문장의 M1 은 광고 M1 과로 보지 않음: " + only("맥북 M1 수리"));
ok(only("M10 점검") === "" && only("광고 실습 M1M") === "", "숫자 · 글자가 이어진 말은 아님");
ok(only("광고 C2 N1") === "광고 C2 일,광고 N1 일" || only("광고 C2 N1") === "광고 N1 일,광고 C2 일", "여러 과 명시: " + only("광고 C2 N1"));
ok(F.named({ text: "맥북 M1 수리" }, AD) === null && F.named({ text: "광고 실습 M1" }, AD)[0].exact === true, "named — 명시 없으면 null · 명시 과는 exact");

/* ② 입력 검색 — 띄어쓰기 · 여러 낱말 · 낱말 일부 · 붙여 쓴 말 · 한 글자 틀림 */
let r = F.rank("가상 채널 편집", D);
ok(r[0] && r[0].key === D[0].key && !r[0].partial, "띄어쓰기 달라도 · 여러 낱말: " + JSON.stringify(keys(r)));
r = F.rank("첫 영상", D);
ok(keys(r).includes(D[0].key) && keys(r).includes("편집 참고 영상 모으기"), "미션으로 찾기");
ok(r.find(x => x.key === D[0].key).hit.includes("mission"), "맞은 칸 = 미션");
r = F.rank("촬영실", D);
ok(keys(r).includes(D[0].key) && keys(r).includes("예전 촬영분 편집"), "실행 앱 이름으로 찾기(보류도 결과엔 — 화면이 주의)");
ok(stOrdOk(r), "같은 점수면 열린 일이 먼저");
r = F.rank("컷 나누기", D);
ok(r[0] && r[0].key === D[0].key, "다음 걸음으로 찾기");
r = F.rank("키우기", D);
ok(r.length >= 3, "프로젝트 일부로 찾기");
r = F.rank("촬영분편집", D);
ok(keys(r).includes(D[0].key), "붙여 쓴 말: " + JSON.stringify(keys(r)));
r = F.rank("촬영붕", D);
ok(r.length && r.every(x => x.fuzzy), "한 글자 틀린 말은 낮은 순위로: " + JSON.stringify(r.map(x => [x.key, x.fuzzy])));
r = F.rank("가상채널 없는말", D);
ok(r.length && r[0].partial, "다 안 맞으면 일부만 맞는 것을 표시");
ok(F.rank("   ", D).length === 0 && F.rank("ㅋㅋ", D).length === 0, "빈 말 · 없는 말은 결과 없음");
r = F.rank("편집", D, { n: 2 });
ok(r.length === 2, "개수 제한");
r = F.rank("PART", [{ key: "a", title: "가상 Part 3 실습", st: "todo" }]);
ok(r.length === 1, "영문 대소문자 무시");
/* 조사 · 끝 동사 */
ok(keys(F.rank("촬영분을 편집하기", D)).includes(D[0].key), "조사 · 끝 동사 떼고 찾기");
ok(F.words("회의").map(w => w.st).join() === "회의", "두 글자 낱말은 그대로");

function stOrdOk(list) { const o = { doing: 0, todo: 1, hold: 3, done: 4 }; for (let i = 1; i < list.length; i++) if (list[i - 1].score === list[i].score && o[list[i - 1].doc.st] > o[list[i].doc.st]) return false; return true; }

/* ③ 공용 소스에 실제 이름 · 비공개 링크가 들어가지 않았는지(가상 사례만) */
const SRCTXT = fs.readFileSync(SRC, "utf8");
ok(!/https?:\/\//.test(SRCTXT), "검색 모듈에 링크 없음");

console.log((bad ? "✗ " : "✓ ") + (n - bad) + "/" + n + " 통과 (find)");
process.exit(bad ? 1 : 0);
