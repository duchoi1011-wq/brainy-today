#!/usr/bin/env node
/* 💪 내 몸(src/body-load.js BODY) 계산 회귀 — 꾸민 자료만(실제 기록 아님), 브라우저 · 바깥 연결 없음.
   1 이름 맞추기 · 2 부위(타깃 먼저 · 같이 쓰는 부위) · 3 하루 자극(모르는 기록 안 버림) · 4 회복 · 5 추천 차례 · 6 빠진 기록 · 7 러닝 주간 · 페이스 · 8 몸 그림 칸 = 부위 · 9 모양(앞뒤 키 · 대칭 · 윤곽) · 10 팔 앞뒤 · 11 이름표
   돌리기: node tests/ps/body.cjs */
"use strict";
const path = require("path"), fs = require("fs"), R = f => path.join(__dirname, "..", "..", "src", f);
const BODY = require(R("body-load.js")), WOLOG = new Function(fs.readFileSync(R("workout-log.js"), "utf8") + "\nreturn WOLOG;")(), MAP = new Function(fs.readFileSync(R("body-map.js"), "utf8") + "\nreturn BODYMAP;")();
let fail = 0; const t = (n, f) => { try { f(); console.log("✓ " + n); } catch (e) { fail++; console.log("✗ " + n + "\n   " + e.message); } };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b)); };
const E = (name, part, sub, forms) => ({ name, file: name, part, sub: sub || "", forms: forms || [{ "이름": "기본" }] });
const EX = [E("턱걸이", "등", "광배"), E("사이드 레터럴 레이즈", "어깨", "측면"), E("벤트오버 레터럴 레이즈", "어깨", "후면"), E("런지", "하체", "허벅지 앞", [{ "이름": "앞" }, { "이름": "뒤로", "타깃": "엉덩이" }]), E("카프 레이즈", "하체", "종아리"),
  E("전완근 운동", "팔", "전완", [{ "이름": "시티드 리스트 컬", "타깃": "전완 앞쪽 (손목 굽힘근)" }]), E("푸쉬업", "맨몸운동"), E("클로즈그립 벤치프레스", "팔", "삼두"), E("벤치프레스", "가슴", "가슴 전체"), E("덤벨 컬", "팔", "이두"), E("달리기 자세", "달리기"), E("전신 서킷 트레이닝", "전신"), E("레그컬", "하체", "허벅지 뒤"), E("레그레이즈", "코어", "복근")];
const nm = x => { const m = BODY.match(x, EX); return m ? (m.e ? m.e.name + (m.form ? "|" + m.form["이름"] : "") : "own") : null; };
const NOW = new Date(2026, 5, 10, 12, 0).getTime();   // 2026-06-10(수) 12:00
const D = (day, text, at) => { const es = WOLOG.parse(text); es.forEach(x => { x.at = at || ""; }); return BODY.dayOf(day, es, EX, NOW); };
t("1 이름 — 그대로 · 운동 · 자세 · 별명 · 덧붙은 말 · 긴 이름 먼저 · 모르면 null", () => {
  eq(["턱걸이", "전완근 운동 · 시티드 리스트 컬", "사레레", "벤트오버 사레레", "뉴트럴 그립 풀업", "중량 풀업", "워킹런지", "클로즈그립벤치프레스", "인클라인 벤치프레스", "데드리프트", "맨몸", "중량", "맥길", "맥길 컬업", "글루트 킥백", ""].map(nm),
    ["턱걸이", "전완근 운동|시티드 리스트 컬", "사이드 레터럴 레이즈", "벤트오버 레터럴 레이즈", "턱걸이", "턱걸이", "런지", "클로즈그립 벤치프레스", "벤치프레스", "own", null, null, "턱걸이", null, null, null], "이름");
});
t("2 부위 — 세부 부위 · 타깃이 먼저 · 맨몸운동 · 달리기 빼기 · 전신은 모름", () => {
  const m = n => { const x = BODY.match(n, EX); return BODY.muscles(x.e, x.form); };
  eq(m("턱걸이"), { main: ["lat"], also: ["upback", "bi", "fore"] }, "턱걸이");
  eq(m("런지"), { main: ["quad"], also: ["glute", "ham"] }, "런지"); eq(m("런지 · 뒤로"), { main: ["glute"], also: ["ham", "quad"] }, "타깃 엉덩이");
  eq(m("푸쉬업").main, ["chest"], "푸쉬업"); eq(m("전완근 운동 · 시티드 리스트 컬").main, ["fore"], "전완"); eq(m("달리기 자세").skip, true, "달리기"); eq(m("전신 서킷 트레이닝"), null, "전신");
  const tg = x => BODY.muscles(EX[3], { "타깃": x }).main; eq(["앞허벅지", "허벅지 앞", "뒷허벅지", "허벅지 뒤", "허벅지"].map(tg), [["quad"], ["quad"], ["ham"], ["ham"], ["quad"]], "앞 · 뒤 허벅지");
});
t("3 하루 자극 — 주 1 · 같이 0.5 · 모르는 이름 · 못 읽은 줄은 unk", () => {
  const d = D("2026-06-10", "풀업 8 8 7\n사레레 4kg 20·20\n맨몸 8 7\n대충 했음\n달리기 자세 5", "09:00");
  eq([d.reg.lat.s, d.reg.bi.s, d.reg.sdelt.s], [3, 1.5, 2], "세트"); eq(d.unk.sort(), ["대충 했음", "맨몸"].sort(), "unk"); eq(d.skip, ["달리기 자세"], "skip"); eq(d.n, 7, "모르는 운동도 세트 수에는 셈");
});
t("4 회복 — 막 함 · 거의 · 다 쉼 · 기록 없음 · 시각 없으면 그날 끝 · 세트 적으면 빨리 · 앞날이 더 크면 그쪽", () => {
  let s = BODY.state([D("2026-06-10", "풀업 8 8 8 8 8", "11:00")], NOW); eq([s.lat.st, s.lat.pct, s.lat.left], ["rest", 1, 71], "한 시간 전"); eq(s.chest.st, "none", "기록 없음");
  s = BODY.state([D("2026-06-08", "덤벨 컬 8 8 8 8 8", "21:00")], NOW); eq([s.bi.st, s.bi.pct, s.bi.left], ["near", 81, 9], "39/48시간");
  s = BODY.state([D("2026-06-07", "덤벨 컬 8 8 8 8 8")], NOW); eq([s.bi.st, s.bi.left], ["ok", 0], "60시간");
  s = BODY.state([D("2026-06-09", "덤벨 컬 8", "")], NOW); eq(s.bi.pct, Math.floor(12.0167 / 28.8 * 100), "시각 없음 · 한 세트");
  s = BODY.state([D("2026-06-10", "덤벨 컬 8", "06:00"), D("2026-06-09", "덤벨 컬 8 8 8 8 8", "20:00")], NOW); eq([s.bi.left, s.bi.last], [32, "2026-06-10"], "어제 5세트가 더 오래 남음"); eq(s.bi.s7, 6, "7일");
});
t("5 추천 — 쉰 부위만 · 오래 쉰 것 먼저 · 러닝 뒤 하체는 뒤로 · ★ 먼저 · 덜 쉰 부위를 쓰는 운동은 뺌 · 기록 없음은 따로", () => {
  const days = [D("2026-06-10", "덤벨 컬 8 8 8", "10:00"), D("2026-06-01", "벤치프레스 60kg 8 8", "10:00")], st = BODY.state(days, NOW);
  const poses = []; EX.forEach(e => e.forms.forEach(form => poses.push({ e, form, fav: e.name === "벤치프레스" })));
  const r = BODY.recommend({ state: st, poses, done: {}, legKm: 6 }), ks = r.map(x => x.k);
  eq(ks.includes("bi"), false, "쉬는 이두 빠짐"); eq(ks.indexOf("quad") > ks.indexOf("chest"), true, "러닝 뒤 하체 뒤로"); eq(r.filter(x => x.st === "ok").map(x => x.k), ["chest", "tri", "fdelt"], "다 쉰 부위 먼저"); eq(r.slice(3).every(x => x.st === "none"), true, "기록 없음은 뒤에 따로");
  eq(r.find(x => x.k === "chest").ex.map(x => x.e.name), ["벤치프레스", "푸쉬업"], "★ 먼저"); eq(r.find(x => x.k === "lat").ex, [], "쉬는 이두를 같이 쓰는 턱걸이는 뺌"); eq(BODY.recommend({ state: st, poses, done: {}, legKm: 6, all: true }).find(x => x.k === "lat").ex[0].tired, ["bi"], "자세히에서는 표시만");
  eq(r.find(x => x.k === "glute").ex[0].form["이름"], "뒤로", "타깃 자세로 추천"); eq(r.find(x => x.k === "lowback").ex, [], "사전에 없으면 빈 목록");
});
t("6 빠진 기록 — 74분에 3세트 · 기록 0 · 넉넉하면 없음 · 7일 지난 것 · 짧은 것 안 봄", () => {
  const A = (date, min, sets) => ({ date, time: "10:00", type: "근력 훈련", min, sets }), d = [D("2026-06-09", "풀업 5 5 5", "10:00"), D("2026-06-08", "풀업 5 5 5 5 5 5 5 5 5 5", "10:00")];
  eq(BODY.gaps([A("2026-06-09", 74), A("2026-06-08", 60), A("2026-06-07", 40), A("2026-06-06", 10), A("2026-05-20", 90)], d, NOW).map(x => [x.day, x.app]), [["2026-06-09", 3], ["2026-06-07", 0]], "빠진 날");
  eq(BODY.gaps([A("2026-06-08", 60, 20)], d, NOW).length, 1, "가민 세트가 더 많음");
});
t("7 러닝 — 주(월요일 시작) · 48시간 합계 · 페이스", () => {
  const A = (date, km, min, time) => ({ date, km, min, type: "러닝", time: time || "20:00" }), L = [A("2026-06-09", 5.04, 30), A("2026-06-08", 3, 20), A("2026-06-07", 10, 60), A("2026-06-01", 2, 15), { date: "2026-06-09", type: "근력 훈련", min: 50 }];
  eq(BODY.weeks(L, NOW, 3).map(w => [w.wk, w.km, w.n]), [["2026-05-25", 0, 0], ["2026-06-01", 12, 2], ["2026-06-08", 8, 2]], "주"); eq(BODY.legKm(L, NOW), 8, "48시간"); eq([BODY.pace(5, 30), BODY.pace(0, 30), BODY.pace(5.04, 30)], ["6:00", "", "5:57"], "페이스");
});
t("8 몸 그림 — 부위 16칸이 앞이나 뒤에 다 있음 · 모르는 칸 없음", () => {
  const ks = [...new Set(Object.keys(MAP.front.reg).concat(Object.keys(MAP.back.reg)))].sort(); eq(ks, BODY.REG.map(r => r.k).sort(), "칸");
  Object.values(BODY.ALSO).forEach(x => (x.main || []).concat(x.also || []).forEach(k => { if (!BODY.BY[k]) throw new Error("모르는 부위 " + k); }));
});
/* 경로의 점(x,y) 모두 — 곡선 조절점 포함(경계 상자 어림) */
const pts = d => { if (!/^[MCLZ0-9.,\s-]+$/.test(d)) throw new Error("M · C · L · Z 밖의 명령 " + d.slice(0, 30)); return [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m => [+m[1], +m[2]]); };
const box = L => { const P = L.flatMap(pts); return [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))]; };
t("9 몸 그림 모양 — 앞뒤 같은 키 · 좌우 대칭 · 손발까지 한 윤곽 · 부위는 윤곽 안", () => {
  const F = MAP.front, B = MAP.back, bf = box(F.body), bb = box(B.body);
  eq(bf, bb, "앞뒤 윤곽 상자"); if (bf[1] > 6 || bf[3] < 214 || bf[3] > MAP.H) throw new Error("머리 · 발 끝 " + bf);
  if (Math.abs(bf[0] + bf[2] - 100) > 0.01) throw new Error("가운데 50 기준 대칭 아님 " + bf);
  [F, B].forEach((S, si) => { const all = [S.body, S.n].concat(Object.values(S.reg)); all.forEach(L => { if (L.length % 2) throw new Error("짝 없는 조각"); for (let i = 0; i < L.length; i += 2) { const a = pts(L[i]), b = pts(L[i + 1]); if (a.length !== b.length || a.some((p, j) => Math.abs(p[0] + b[j][0] - 100) > 0.06 || p[1] !== b[j][1])) throw new Error((si ? "뒤" : "앞") + " 좌우가 안 맞음"); } });
    Object.keys(S.reg).forEach(k => { const r = box(S.reg[k]); if (r[0] < bf[0] || r[2] > bf[2] || r[1] < bf[1] || r[3] > bf[3]) throw new Error(k + " 윤곽 밖 " + r); }); });
});
t("10 팔 — 앞은 이두 · 뒤는 삼두 · 전완은 양쪽 · 어깨는 앞(전면 · 측면) 뒤(후면 · 측면)", () => {
  eq(["bi", "tri", "fore", "fdelt", "sdelt", "rdelt"].map(k => [!!MAP.front.reg[k], !!MAP.back.reg[k]]), [[true, false], [false, true], [true, true], [true, false], [true, true], [false, true]], "앞뒤");
  const y = k => S => { const r = box(S.reg[k]); return (r[1] + r[3]) / 2; };
  if (!(y("bi")(MAP.front) > y("fdelt")(MAP.front) && y("bi")(MAP.front) < y("fore")(MAP.front))) throw new Error("앞 팔 위아래 차례");
  if (!(y("tri")(MAP.back) > y("rdelt")(MAP.back) && y("tri")(MAP.back) < y("fore")(MAP.back))) throw new Error("뒤 팔 위아래 차례");
});
t("11 이름표 — 앞은 왼쪽 · 뒤는 오른쪽 · 부위 이름과 같은 말 · 가리키는 점은 그 부위 안 · 여백 안에 들어감", () => {
  eq(MAP.front.lab.map(l => l[0]), ["fdelt", "bi", "fore", "quad", "calf"], "앞"); eq(MAP.back.lab.map(l => l[0]), ["rdelt", "tri", "fore", "ham", "calf"], "뒤"); eq([MAP.front.at, MAP.back.at], ["L", "R"], "쪽");
  [MAP.front, MAP.back].forEach(S => S.lab.forEach(([k, T, ly, px, py]) => {
    if (T.join(" ") !== BODY.BY[k].name) throw new Error("이름 다름 " + T + " / " + BODY.BY[k].name);
    if (T.some(t => t.length * 11 > MAP.PAD + 4)) throw new Error("여백보다 김 " + T);
    const half = S.reg[k].filter((d, i) => S.at === "L" ? i % 2 === 0 : i % 2 === 1), r = box(half); if (px < r[0] || px > r[2] || py < r[1] || py > r[3]) throw new Error(k + " 점이 부위 밖 " + [px, py]);
  }));
});
console.log(fail ? `✗ ${fail}개 실패` : "✓ 내 몸 계산 모두 통과"); process.exit(fail ? 1 : 0);
