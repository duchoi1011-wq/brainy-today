/* 운동 자세 시험 자료 — 꾸민 운동만(실제 위키 · 기록 아님). 3장(하체 · 등 · 팔) · 운동 4개 · 자세 6개.
   사진은 그 자리에서 그린 작은 SVG(밖으로 받지 않음). 하나는 장면 3장, 하나는 사진 없음, 하나는 ★ 자세.
   영상(▶ 앱 안 재생 · 시험 16): 장면 「잘못된 예」만 다른 출처(코치C 쇼츠) · 장면 「옆에서」 · 「스탠딩 컬」은 시점 없음(처음부터) · 「걷는 런지」는 출처(코치B)의 영상 주소를 모름(다른 영상으로 메우면 안 됨) · 「원암 로우」는 출처 없이 운동 첫 영상(yt).
   영상 id 는 꾸민 11자 — 시험은 바깥 연결을 막아 실제로 받지 않는다. */
const svg = (t, c) => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="${c}"/><text x="20" y="200" font-size="28" fill="#fff">${t}</text></svg>`);
const IMG = { "런지 맨 아래.jpg": svg("런지 아래", "#7a4"), "런지 시작.jpg": svg("런지 시작", "#4a7"), "런지 잘못.jpg": svg("런지 잘못", "#a47"),
  "백런지.jpg": svg("백런지", "#47a"), "스쿼트.jpg": svg("스쿼트", "#a74"), "로우.jpg": svg("로우", "#744"), "컬.jpg": svg("컬", "#447") };
const how = ["앞발 뒤꿈치로 밀어요", "골반은 정면을 봐요"];
export const EX = [
  { name: "런지", file: "런지", part: "하체", sub: "", yt: "lunge000001", tldr: "한 발을 앞으로 딛고 **무릎을 ㄱ자**로 굽혀 내려가요.", measure: "맨 아래 장면",
    steps: ["발을 골반 너비로 서요", "한 발을 크게 앞으로", "뒷무릎을 바닥 쪽으로 내려요"],
    sec: [["한눈에", "하체 기본 운동."], ["포인트별", "- 앞무릎은 발끝을 넘지 않게\n- 상체는 곧게"], ["자세 기준 데이터", ""]],
    srcs: [{ raw: "코치A 런지", ch: "코치A", title: "런지 바르게 #하체", vid: "lunge000001", sec: 300, tldr: "런지 기본", pts: ["뒷무릎을 내린다"] },
      { raw: "코치B 런지", ch: "코치B", title: "걷는 런지 쇼츠", vid: "", sec: 40, tldr: "영상 주소를 모르는 출처" },
      { raw: "코치C 런지", ch: "코치C", title: "런지 실수 쇼츠", vid: "lungeShort3", sec: 50, tldr: "무릎 실수" }],
    forms: [
      { "이름": "맨 아래 자세", "형": "기본", "사진": "런지 맨 아래.jpg", "시점": "1:05", tag: "앞허벅지 · 엉덩이", how, src: "코치A 런지", "앞무릎": 90, "뒷무릎": 92, "몸통": 8,
        scenes: [{ lab: "시작", img: "런지 시작.jpg", t: "0:40" }, { lab: "맨 아래", img: "런지 맨 아래.jpg", t: "1:05", main: true }, { lab: "잘못된 예", img: "런지 잘못.jpg", t: "0:12", pt: "무릎이 안으로", vid: "lungeShort3", src: "코치C 런지" }, { lab: "옆에서", img: "런지 시작.jpg" }] },
      { "이름": "백 런지", "사진": "백런지.jpg", "시점": "2:10", tag: "엉덩이", how: ["뒤로 크게 딛어요"], src: "코치A 런지", "앞무릎": 95, "뒷무릎": 100, "몸통": 15 },
      { "이름": "걷는 런지", "사진": "", "시점": "0:20", tag: "균형", src: "코치B 런지" } ] },
  { name: "스쿼트", file: "스쿼트", part: "하체", sub: "", tldr: "엉덩이를 뒤로 빼며 앉아요.", steps: ["발은 어깨 너비"], sec: [["한눈에", "하체 기본"]],
    forms: [{ "이름": "풀 스쿼트", "사진": "스쿼트.jpg", tag: "허벅지", how: ["가슴을 펴요"], "무릎": 70, "몸통": 35 }] },
  { name: "덤벨 로우", file: "덤벨 로우", part: "등", sub: "광배", yt: "rowvideo001", tldr: "덤벨을 옆구리로 당겨요.", sec: [["한눈에", "등 운동"]],
    forms: [{ "이름": "원암 로우", "사진": "로우.jpg", "시점": "0:45", tag: "광배", how: ["팔꿈치를 뒤로"], "팔꿈치": 80, "몸통": 60 }] },
  { name: "덤벨 컬", file: "덤벨 컬", part: "팔", sub: "이두", tldr: "팔꿈치를 고정하고 들어요.", sec: [["한눈에", "이두 운동"]],
    forms: [{ "이름": "스탠딩 컬", "사진": "컬.jpg", vid: "curlvideo01", tag: "이두", how: ["팔꿈치 고정"], "팔꿈치": 45 }] }
];
export const SEED = {
  "ps.data/main": { ex: EX, img: IMG, subs: { "등": ["광배"], "팔": ["이두"] }, updatedAt: "2026-12-18T00:00:00Z" },
  "ps.data/info": { list: [{ id: "하체 원리", key: "k1", name: "하체 원리", page: "원리", part: "하체", tldr: "하체는 엉덩이부터", ex: ["런지", "스쿼트"] },
    { id: "요약 - 코치A 런지", key: "k2", name: "요약 - 코치A 런지", page: "영상·글 요약", part: "하체", tldr: "런지 영상 요약", src: "https://www.youtube.com/watch?v=lunge000001&t=75s", ex: ["덤벨 컬"] }] },
  /* 위키 본문 링크 — 유튜브(youtu.be ?t= · watch · shorts)만 앱 안 재생, 비슷한 가짜 도메인 · 짧은 id · 일반 링크는 그대로 새 탭 */
  "ps.info/k2": { md: "## 핵심\n- [시범 1:30](https://youtu.be/lungeShort3?t=90) 무릎\n- [처음부터](https://www.youtube.com/watch?v=lunge000001)\n- [쇼츠](https://m.youtube.com/shorts/lungeShort3)\n- [가짜](https://youtube.com.evil.example/watch?v=lunge000001)\n- [짧은 id](https://youtu.be/short)\n- [일반 글](https://example.com/a)" },
  "ps.pref/main": { ffav: ["스쿼트|풀 스쿼트"], hidden: [] }
};
/* 교과서 차례(부위 순서 PORDER: 하체 → 등 → 팔, ★ 운동이 그 부위 맨 앞) — 시험이 기대하는 쪽 순서 */
export const ORDER = [["스쿼트", "풀 스쿼트"], ["런지", "맨 아래 자세"], ["런지", "백 런지"], ["런지", "걷는 런지"], ["덤벨 로우", "원암 로우"], ["덤벨 컬", "스탠딩 컬"]];
