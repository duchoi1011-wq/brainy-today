#!/usr/bin/env node
/* 🗓 오늘 하루 말 읽기(DAYP) 회귀 — 2026-12-18 검수에서 나온 한국어 구어 사례. 브라우저 · 바깥 연결 없음.
   돌리기: node tests/day/cases.cjs   (검수 사본: 같은 폴더의 day-parse.js 를 읽는다) */
"use strict";
const path = require("path"), fs = require("fs");
const SRC = [path.join(__dirname, "..", "..", "src", "day-parse.js"), path.join(__dirname, "day-parse.js")].find(f => fs.existsSync(f));
const DAYP = require(SRC);
const APPS = [{ key: "cw", name: "콘텐츠 관제" }, { key: "course", name: "강의 실습" }, { key: "ad", name: "광고 실습" }];
const p = s => DAYP.parse(s, { apps: APPS });
/* [말, 기대 줄들] — 줄은 { text, time?, slot?, dur?, pos?, op? } 중 적은 것만 본다 */
const CASES = [
  ["오늘은 빨래하고 은행 갔다가 저녁에 30분 걸을 거야", [{ text: "빨래" }, { text: "은행 가기" }, { text: "걷기", slot: "저녁", dur: 30 }]],
  ["오늘 세탁기 돌리고 오후 세 시에 병원 가고 저녁에 운동 30분 할 거야", [{ text: "세탁기 돌리기" }, { text: "병원 가기", time: "15:00" }, { text: "운동", slot: "저녁", dur: 30 }]],
  ["오늘 운동하고 그리고 오후 3시에 전화하고 청소할 거야", [{ text: "운동" }, { text: "전화", time: "15:00" }, { text: "청소" }]],
  ["먼저 기획서 쓰고 점심에 우체국 갔다가 저녁 7시에 운동할 거야", [{ text: "기획서 쓰기", pos: "first" }, { text: "우체국 가기", slot: "점심" }, { text: "운동", time: "19:00" }]],
  /* 말끝과 닮은 이름은 안 깎는다 */
  ["빨래, 노래, 거래, 카페, 가게", [{ text: "빨래" }, { text: "노래" }, { text: "거래" }, { text: "카페" }, { text: "가게" }]],
  ["노래할 거야, 거래처 미팅, 가게 정리, 카페 갈래", [{ text: "노래" }, { text: "거래처 미팅" }, { text: "가게 정리" }, { text: "카페 가기" }]],
  ["주간 보고서 쓰고 엄마하고 통화할 거야", [{ text: "주간 보고서 쓰기" }, { text: "엄마하고 통화" }]],
  ["그림 그리고 산책", [{ text: "그림 그리기" }, { text: "산책" }]],
  ["회의 끝나고 보고서 정리", [{ text: "회의" }, { text: "보고서 정리" }]],
  /* 한글 시각 · 길이 */
  ["열두 시 반에 점심, 두 시간 동안 공부, 삼십 분 독서", [{ text: "점심", time: "12:30" }, { text: "공부", dur: 120 }, { text: "독서", dur: 30 }]],
  ["세 시부터 다섯 시까지 회의", [{ text: "회의", time: "15:00", dur: 120 }]],
  ["오후 두 시 삼십 분에 미팅", [{ text: "미팅", time: "14:30" }]],
  /* 구어 이음 */
  ["은행 다녀와서 청소했다가 쉴래", [{ text: "은행 다녀오기" }, { text: "청소" }, { text: "쉬기" }]],
  ["운동 하고 청소할 거야", [{ text: "운동" }, { text: "청소" }]],
  ["그런 다음 책 읽고 이어서 일기 쓰기", [{ text: "책 읽기" }, { text: "일기 쓰기" }]],
  ["구분 짓기 하고 잘래", [{ text: "구분 짓기" }, { text: "자기" }]],
  ["운동은 빼고 오후 4시에 장보기 추가", [{ op: "del", text: "운동" }, { op: "add", text: "장보기", time: "16:00" }]],
  /* 예전 명령 · 방법 · 시간 그대로 */
  ["광고 점검 4시로 옮겨", [{ op: "edit", text: "광고 점검", time: "16:00" }]],
  ["운동은 빼줘, 단어 복습 내일로", [{ op: "del", text: "운동" }, { op: "later", text: "단어 복습" }]],
];
let bad = 0;
for (const [s, want] of CASES) {
  const got = p(s), errs = [];
  if (got.length !== want.length) errs.push(`줄 수 ${got.length} ≠ ${want.length}`);
  want.forEach((w, i) => Object.keys(w).forEach(k => { if (!got[i] || got[i][k] !== w[k]) errs.push(`${i + 1}번 ${k}: ${got[i] ? JSON.stringify(got[i][k]) : "없음"} ≠ ${JSON.stringify(w[k])}`); }));
  if (errs.length) { bad++; console.log(`✗ ${s}\n   ${errs.join(" / ")}\n   읽은 것: ${got.map(x => x.text).join(" | ")}`); }
  else console.log(`✓ ${s}`);
}
console.log(`\n${CASES.length - bad}/${CASES.length} 통과 (${path.relative(process.cwd(), SRC)})`);
process.exit(bad ? 1 : 0);
