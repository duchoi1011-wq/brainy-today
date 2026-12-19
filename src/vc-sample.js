/* 보컬 코치 — 예시 곡 「연습곡 1」. 꾸며 만든 짧은 곡(실제 노래 아님 · 저작권 없음).
   앱 「예시 곡으로 해 보기」와 시험(tests/vc)이 같이 쓴다. 전주 1마디(안 부름) · 도돌이 + 1·2번 괄호 · 두 줄 가사 ·
   스타카토 마디 · 붙임줄 · 셈여림 · 높은 음까지 한 번씩 들어 있어 판정 · 펼치기를 다 걸어 본다. */
(function (G) {
  "use strict";
  const n = (midi, beat, dur, lyric, o) => Object.assign({ midi, beat, dur, lyric }, o || {});
  const song = {
    title: "연습곡 1", artist: "예시 (꾸민 곡)", bpm: 90, ts: [4, 4], key: 0, offsetMs: 0, sample: true,
    measures: [
      { n: 1, sing: false, chords: "C", notes: [] },
      { n: 2, repeatStart: true, chords: "C", notes: [n(60, 0, 1, ["하", "밤"]), n(62, 1, 1, ["늘", "하"]), n(64, 2, 2, ["에", "늘"])] },
      { n: 3, chords: "F", notes: [n(65, 0, 1, ["톡", "똑"], { marks: ["stacc"] }), n(65, 1, 1, ["톡", "똑"], { marks: ["stacc"] }), n(67, 2, 1, ["별", "달"], { marks: ["stacc"] }), n(67, 3, 1, ["이", "이"], { marks: ["stacc"] })] },
      { n: 4, chords: "Am G", notes: [n(69, 0, 2, ["떠", "떠"], { tie: true }), n(69, 2, 1, ""), n(67, 3, 1, ["요", "요"])] },
      { n: 5, volta: [1], repeatEnd: 2, chords: "F C", notes: [n(65, 0, 2, ["조", "가"]), n(64, 2, 2, ["용", "만"])] },
      { n: 6, volta: [2], chords: "G C", notes: [n(64, 0, 1, "히"), n(62, 1, 1, "가"), n(60, 2, 2, "요")] },
      { n: 7, chords: "C F", notes: [n(67, 0, 1, "크", { dyn: "f" }), n(69, 1, 1, "게"), n(72, 2, 2, "불러")] },
      { n: 8, chords: "G C", notes: [n(71, 0, 2, "보", { dyn: "p" }), n(72, 2, 2, "자", { marks: ["fermata"] })] }
    ]
  };
  /* 표시해 둘 소절 · 연습 포인트 (자리 기준 — 자리 = 펼친 차례) */
  const phrases = [{ id: "p1", name: "첫 소절", from: 2, to: 5 }, { id: "p2", name: "둘째 소절", from: 6, to: 9 }, { id: "p3", name: "끝 소절", from: 10, to: 11 }];
  const points = { 3: [{ k: "stacc", text: "짧게 끊기" }], 7: [{ k: "stacc", text: "" }], 10: [{ k: "dyn", text: "세게" }, { k: "high", text: "높은 도" }], 11: [{ k: "breath", text: "앞에서 숨" }] };
  const api = { song, phrases, points };
  G.VCSAMPLE = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
