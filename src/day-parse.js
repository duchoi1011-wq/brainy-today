/* ---------- 오늘 하루 — 말 한 문장을 할 일 줄로 (DAYP, 2026-12-18 동욱 「오늘 뭐 뭐 할 거야 어떻게 할 거야 라고 내 말로 하면 바로 세팅되게」).
   돈 드는 AI 없이 규칙으로만 읽는다. 화면은 그리지 않는다 — 홈 「오늘 하루」(home-day.js)가 쓴다. node 에서도 돈다(tests/day).

   parse(글, { apps: [{key, name}], now: "HH:MM" }) → [{ op, text, raw, time, slot, dur, how, app, t3, pos, find }]
     op: "add" 새 일 · "del" 빼기 · "later" 미루기 · "done" 끝냄 · "now" 지금 이걸로 · "edit" 시간 · 방법만 바꾸기
     text: 줄 이름(시간 · 길이 · 방법 · 이음말 · 말끝을 뺀 것) · raw: 그 조각 원문 · find: 고치기 말일 때 찾을 이름
     time "HH:MM" · slot 아침/오전/점심/오후/저녁/밤 · dur 분 · how 방법 글 · app 앱 key · t3 T3 Code 로 · pos "first"|"last"|""
   쪼개는 곳: 쉼표 · 마침표 · 줄바꿈 · 「그리고 · 그다음 · 그 후 · 끝나면 · 하고 나서 · 한 뒤」 · 「…하고 」 · 자주 쓰는 움직씨 + 「고 」(쓰고 · 먹고 · 보고 …).
     「광고 」처럼 이름 안의 「고」는 쪼개지 않는다(움직씨 목록에 있는 것만). 「보고서」 · 이음말 「그리고」 · 「엄마하고」(같이)도 안 쪼갠다.
     구어 이음: 「갔다가 · 갔다 와서 · 다녀와서 · 들러서 · 하다가 · 했다가」 · 「그런 다음 · 이어서 · 그 담에」(2026-12-18 검수).
   한글 수: 「세 시 · 열두 시 반 · 두 시간 · 삼십 분」은 숫자로 바꿔 읽는다. 「빨래 · 노래 · 거래 · 가게」처럼 말끝과 닮은 이름은 안 깎는다.
   시간: 「10시 · 오후 3시 반 · 3시 20분 · 15:30 · 2시부터 4시까지 · 2시~4시」 — 앞말 없이 1~6시는 오후로 본다. 길이: 「30분 · 1시간 · 1시간 반 · 한 시간 · 반 시간」.
   방법: 「T3 로 · T3 에서 · 클로드로」 = t3, 앱 이름이 있으면 그 앱, 괄호 안 · 「방법:」 뒤 · 「…로 해 / …으로 하기」 · 「…하면서」는 how 글. ---------- */
var DAYP = (function () {
  "use strict";
  var SLOT_T = { "새벽": "05:00", "아침": "07:00", "오전": "09:00", "점심": "12:00", "낮": "13:00", "오후": "14:00", "저녁": "18:00", "밤": "21:00" };
  var SLOTS = ["새벽", "아침", "오전", "점심", "낮", "오후", "저녁", "밤"];
  var KNUM = { "한": 1, "두": 2, "세": 3, "네": 4, "다섯": 5, "여섯": 6 };
  /* 「…고 」로 쪼갤 움직씨 줄기 — 이름 안의 「고」(광고 · 최고 · 참고 · 재고)는 여기 없어서 안 쪼갠다 */
  var VSTEM = "쓰|먹|보|읽|가|오|씻|자|듣|만들|끝내|마치|챙기|보내|사|타|걷|뛰|달리|외우|풀|치우|닦|만나|부르|올리|받|찍|짜|고치|고르|정하|씻|배우|그리|돌리|넣|빼|열|닫|쉬|놀|씻기|자르|맞추|바꾸|모으|나누|적|남기|정리하|끝나|끝마치";
  /* 쪼개기는 두 단계 — ① 말끝 · 움직씨 + 고 뒤에 줄바꿈을 넣고(글은 남겨 tidyEnd 가 정리) ② 문장부호 · 이음말에서 자른다 */
  /* 「보고서」의 「고서」는 이음이 아니다 — 「고 나서」만 */
  var VGO = new RegExp("(" + VSTEM + ")고(?:\\s*나서)?(?=\\s|$)", "g");
  /* 「빨래하고 · 운동 하고 · 기도한 다음에」 — 앞 낱말을 잡아 「엄마하고(같이)」는 거른다 */
  var HGO = /(\S+?)(\s?)(하고(?:\s*나서)?|한\s*(?:다음|뒤|후)에?|하고서)(?=\s|$)/g;
  var WITH = /(?:엄마|아빠|어머니|아버지|부모님|친구|친구들|형|누나|언니|오빠|동생|아내|남편|와이프|애들|아이|아이들|아들|딸|가족|팀장님?|선생님|선배|후배|동료|사장님|고객|손님|여자친구|남자친구|여친|남친)$/;
  /* 구어 이음 — 「은행 갔다가 · 갔다 와서 · 다녀와서 · 들러서」 */
  var GOBACK = /(갔다\s*(?:와서|오고|온\s*(?:다음|뒤|후)에?)|다녀와서|다녀오고(?:\s*나서)?|다녀온\s*(?:다음|뒤|후)에?|들렀다\s*(?:와서|가서)|들러서)(?=\s|$)/g;
  var DAGA = /([가-힣]+)다가(?=\s|$)/g;
  var ENDS = /(할\s*거야|할거야|할\s*거고|할\s*거예요|할\s*겁니다|할게요?|할래|하자|해야지|해야\s*돼|할\s*예정|[가-힣]\s*거야|[가-힣]\s*거고|[가-힣]\s*거예요|[가-힣]\s*겁니다)(?=\s)/g;
  var SPLIT = /\s*(?:[,，.。!?！？;；\n]+|(?:^|\s)(?:그리고\s*나서|그리고는|그리고|그러고\s*나서|그러고|그런\s*(?:다음|뒤|후)에?|그\s*다음에?(?:는|엔)?|그다음에?(?:는|엔)?|그\s*담에?|다음엔|그\s*후에?|그\s*뒤에?|다음으로|그\s*이후에?|이후에?|이어서|끝나면|끝나고\s*나서|끝나고)(?=\s|$)|→|->)\s*/g;

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function hhmm(h, m) { return pad(h) + ":" + pad(m || 0); }
  function norm(s) { return String(s || "").replace(/^T-/, "").replace(/[\s·・,.!?()\[\]「」『』"'`~\-—_/]+/g, "").toLowerCase(); }

  /* 한글 받침 다루기 — 「쓸 거야」 → 「쓰기」, 「읽을 거야」 → 「읽기」 */
  function jong(ch) { var c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? c % 28 : -1; }
  function dropJong(ch) { var c = ch.charCodeAt(0) - 0xac00; return String.fromCharCode(0xac00 + c - (c % 28)); }
  function setJong(ch, j) { var c = ch.charCodeAt(0) - 0xac00; return String.fromCharCode(0xac00 + c - (c % 28) + j); }
  /* 말끝 「…래 · …게」가 이름(빨래 · 노래 · 가게)과 겹친다 — 아는 움직씨 줄기일 때만 말끝으로 본다 */
  var STEMS = {};
  (VSTEM + "|하|주|마시|켜|끄|들르|다녀오|나가|들어가|기다리|드리|가르치|키우|씻|자|살|팔|알|걸|밀|들|놀|열|풀|날|털").split("|").forEach(function (x) { STEMS[x] = 1; });
  /* 지난 꼴 → 줄기 — 갔→가 · 봤→보 · 했→하 · 먹었→먹 · 썼→쓰 · 마셨→마시 · 들렀→들르 */
  function unPast(w) {
    if (/들렀$/.test(w)) return w.slice(0, -2) + "들르";
    var ch = w.slice(-1), c = ch.charCodeAt(0) - 0xac00;
    if (c < 0 || c >= 11172 || c % 28 !== 20) return w;
    var cho = Math.floor(c / 588), jung = Math.floor((c % 588) / 28), head = w.slice(0, -1);
    if (cho === 11 && head && (jung === 0 || jung === 4 || jung === 6)) return head;   /* 먹었 · 받았 · 하였 */
    var J = { 1: cho === 18 ? 0 : 1, 4: 18, 6: 20, 9: 8, 10: 11, 14: 13 };
    if (J[jung] != null) jung = J[jung];
    return head + String.fromCharCode(0xac00 + cho * 588 + jung * 28);
  }
  /* 한글 수 → 숫자 — 「오후 세 시 반」 → 「오후 3시 반」, 「두 시간」 → 「2시간」, 「삼십 분」 → 「30분」 */
  var HNUM = { "한": 1, "두": 2, "세": 3, "네": 4, "다섯": 5, "여섯": 6, "일곱": 7, "여덟": 8, "아홉": 9, "열": 10, "열한": 11, "열두": 12 };
  var SNUM = { "일": 1, "이": 2, "삼": 3, "사": 4, "오": 5, "육": 6, "칠": 7, "팔": 8, "구": 9 };
  function knum(s) {
    s = String(s || "").replace(/(^|[^가-힣])(열한|열두|다섯|여섯|일곱|여덟|아홉|한|두|세|네|열)\s*시(?=간|\s|$|에|쯤|반|부터|까지|정각|경|[~\-–]|\d)/g, function (m0, a, n) { return a + HNUM[n] + "시"; });
    s = s.replace(/(^|[^가-힣])([이삼사오]?십)([일이삼사오육칠팔구])?\s*분(?=\s|$|동안|정도|쯤|만|간|에|짜리|[~\-–])/g, function (m0, a, t, u) { return a + ((t.length > 1 ? SNUM[t[0]] : 1) * 10 + (u ? SNUM[u] : 0)) + "분"; });
    s = s.replace(/(^|[^가-힣])([일이삼사오육칠팔구])\s+분(?=\s|$|동안|정도|쯤|만|간|에|짜리)/g, function (m0, a, u) { return a + SNUM[u] + "분"; });
    return s;
  }

  /* 줄 끝의 말끝을 정리 — 「운동 하고」 → 「운동」, 「대본 쓰고」 → 「대본 쓰기」, 「단어 볼 거야」 → 「단어 보기」 */
  var LSTEM = { "들": 1, "놀": 1, "풀": 1, "열": 1, "걸": 1, "팔": 1, "살": 1, "알": 1, "밀": 1, "털": 1, "날": 1 };   /* 받침 ㄹ 이 줄기인 것 — 「만들 거야」 → 「만들기」 */
  function tidyEnd(s) {
    s = String(s || "").trim();
    /* 구어 이음 끝 — 「은행 갔다가」 → 「은행 가기」, 「은행 다녀와서」 → 「은행 다녀오기」, 「청소했다가」 → 「청소」 */
    s = s.replace(/\s*(?:갔다\s*(?:와서|오고|온\s*(?:다음|뒤|후)에?)|다녀와서|다녀오고(?:\s*나서)?|다녀온\s*(?:다음|뒤|후)에?)$/, " 다녀오기").replace(/(?:들렀다\s*(?:와서|가서)|들러서)$/, "들르기");
    s = s.replace(/([가-힣]+)다가$/, function (m0, w) { return unPast(w) + "기"; });
    s = s.replace(/\s*(?:할\s*거야|할거야|할\s*거고|할\s*거예요|할\s*겁니다|할\s*거임|할\s*생각이야|할까\s*(?:해|봐)|할게요?|할래요?|하자|해야지|해야\s*(?:돼|해|함)|해야겠다|해야겠어|하려고(?:\s*해)?|하려구|할\s*예정|합니다|해요|하기|하고(?:\s*나서|서)?|하면서|해|함|할\s*것)$/, "");
    var mm = s.match(/^(.*?)(\S)(을)?\s*(거야|거고|거예요|겁니다|거임|생각이야|까\s*(?:해|봐)|게요?|래요?|예정|려고|야지)$/);
    if (mm) {
      var last = mm[2], head = mm[1], end = mm[4], stem = LSTEM[last] ? last : dropJong(last);
      var weak = /^(?:게|래)/.test(end) && !/\s/.test(mm[0].slice(mm[1].length + 1, mm[0].length - end.length));
      if (mm[3]) s = head + (jong(last) === 8 ? setJong(last, 7) : last) + "기";   /* 걸을 → 걷기 · 들을 → 듣기 · 읽을 → 읽기 */
      else if (weak && !(jong(last) === 8 && STEMS[stem])) { /* 빨래 · 노래 · 거래 · 가게 — 이름 그대로 */ }
      else if (jong(last) === 8) s = head + stem + "기";
      else s = head + last;
    }
    s = s.replace(new RegExp("(" + VSTEM + ")고(?:\\s*나서)?$"), "$1기");
    s = s.replace(/(?:하기|하고)$/, "").replace(/(\S{2,})(?:은|는|을|를)$/, function (m0, w) { return /[가-힣]$/.test(w) ? w : m0; });
    return s.replace(/\s+/g, " ").trim();
  }

  function pickTime(s, o) {
    s = knum(s);
    var out = { time: "", slot: "", dur: 0, s: s };
    var pre = "(새벽|아침|오전|점심|낮|오후|저녁|밤)?\\s*";
    function to24(p, h) {
      h = +h; if (h > 24) return null;
      if (p === "오후" || p === "저녁" || p === "밤" || p === "낮") { if (h < 12) h += 12; if (p === "밤" && h === 24) h = 0; }
      else if ((p === "오전" || p === "아침" || p === "새벽") && h === 12) h = 0;
      else if (!p && h >= 1 && h <= 6) h += 12;   /* 「3시」 = 오후 3시 */
      return h % 24;
    }
    /* 범위 — 2시부터 4시까지 · 2시~4시 · 14:00-16:00 */
    var rg = new RegExp(pre + "(\\d{1,2})(?::(\\d{2})|\\s*시(?:\\s*(반)|\\s*(\\d{1,2})\\s*분)?)\\s*(?:부터|에서|~|–|-)\\s*" + pre + "(\\d{1,2})(?::(\\d{2})|\\s*시(?:\\s*(반)|\\s*(\\d{1,2})\\s*분)?)\\s*(?:까지)?");
    var m = s.match(rg);
    if (m) {
      var h1 = to24(m[1], m[2]), m1 = m[3] ? +m[3] : m[4] ? 30 : m[5] ? +m[5] : 0;
      var p2 = m[6] || m[1], h2raw = +m[7], h2 = to24(p2, m[7]), m2 = m[8] ? +m[8] : m[9] ? 30 : m[10] ? +m[10] : 0;
      if (!m[6] && !m[1] && h2raw <= 12 && h1 != null && h2 != null && h2 < h1) h2 += 12;
      if (h1 != null && h2 != null) {
        out.time = hhmm(h1, m1); var d = (h2 * 60 + m2) - (h1 * 60 + m1); if (d > 0) out.dur = d;
        out.slot = m[1] || ""; s = s.replace(m[0], " ");
      }
    }
    if (!out.time) {
      var t = s.match(new RegExp(pre + "(\\d{1,2}):(\\d{2})")) || null;
      if (t) { var h = to24(t[1], t[2]); if (h != null) { out.time = hhmm(h, +t[3]); out.slot = t[1] || ""; s = s.replace(t[0], " "); } }
    }
    if (!out.time) {
      var t2 = s.match(new RegExp(pre + "(\\d{1,2})\\s*시(?!간)(?:\\s*(반)|\\s*(\\d{1,2})\\s*분)?(?:\\s*(?:에|쯤|부터|정각))?"));
      if (t2) { var h3 = to24(t2[1], t2[2]); if (h3 != null) { out.time = hhmm(h3, t2[3] ? 30 : t2[4] ? +t2[4] : 0); out.slot = t2[1] || ""; s = s.replace(t2[0], " "); } }
    }
    /* 길이 */
    var dm = s.match(/(\d+(?:\.\d+)?|한|두|세|네|다섯|여섯)\s*시간(?:\s*(반))?(?:\s*(\d{1,2})\s*분)?(?:\s*(?:동안|정도|쯤))?/);
    if (dm) { var hv = KNUM[dm[1]] || parseFloat(dm[1]); out.dur = Math.round(hv * 60) + (dm[2] ? 30 : 0) + (dm[3] ? +dm[3] : 0); s = s.replace(dm[0], " "); }
    else {
      var hm = s.match(/반\s*시간(?:\s*(?:동안|정도|쯤))?/);
      if (hm) { out.dur = 30; s = s.replace(hm[0], " "); }
      else { var mn = s.match(/(\d{1,3})\s*분(?:\s*(?:동안|정도|쯤|만))?/); if (mn) { out.dur = +mn[1]; s = s.replace(mn[0], " "); } }
    }
    /* 때 낱말만 — 「점심 먹고」의 점심은 할 일이 될 수 있어 「점심에 · 점심 때 · 점심 먹고 나서」만 */
    if (!out.slot) {
      var sl = s.match(/(새벽|아침|오전|점심|낮|오후|저녁|밤)\s*(?:에는|에|엔|때|부터|쯤|시간에|중에)(?=\s|$)|(자기\s*전에?|잠들기\s*전에?|퇴근\s*후에?|출근\s*전에?)/);
      if (sl) { out.slot = sl[1] || (/자기|잠들기|퇴근/.test(sl[2]) ? "밤" : "아침"); s = s.replace(sl[0], " "); }
    } else s = s.replace(new RegExp("(?:^|\\s)" + out.slot + "\\s*(?:에는|에|엔)(?=\\s|$)"), " ");
    if (!out.time && out.slot && o && o.slotTime) out.time = "";
    out.s = s; return out;
  }

  function pickHow(s, apps) {
    var out = { how: "", app: "", t3: false, s: s };
    var t3 = s.match(/(?:T3|t3|티쓰리|티 쓰리|T3\s*Code|클로드|Claude|코덱스|Codex)\s*(?:Code\s*)?(?:으로|로|에서|랑|와|하고|가지고|써서)?(?=\s|$)/);
    if (t3) { out.t3 = true; s = s.replace(t3[0], " "); }
    var best = null;
    (apps || []).forEach(function (a) { if (a && a.name && s.indexOf(a.name) >= 0 && (!best || a.name.length > best.name.length)) best = a; });
    if (best) { out.app = best.key; s = s.replace(new RegExp(best.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*(?:앱\\s*)?(?:으로|로|에서|가서|열어서|들어가서)(?=\\s|$)"), " "); }   /* 「강의 실습에서」처럼 방법으로 쓴 이름만 뺀다 — 「강의 실습 Part 3」은 이름 그대로 */
    var bits = [];
    s = s.replace(/[(（]([^)）]{1,60})[)）]/g, function (_, x) { bits.push(x.trim()); return " "; });
    s = s.replace(/(?:방법|어떻게)\s*[:：은는]\s*(.+)$/, function (_, x) { bits.push(x.trim()); return " "; });
    s = s.replace(/\s[—–:]\s+(.+)$/, function (_, x) { bits.push(x.trim()); return " "; });
    s = s.replace(/(\S+?)\s*(?:으로|로|에서)\s+(?=(?:해|하기|할게|할래|할\s*거야|진행|작업|하자|하고)(?:\s|$))/, function (m0, x) {
      if (/^(?:\d|오늘|내일|나중|다음|먼저|마지막|새벽|아침|오전|점심|낮|오후|저녁|밤)/.test(x)) return m0;
      bits.push(x.trim() + (/[가-힣]$/.test(x) && jong(x.slice(-1)) > 0 && jong(x.slice(-1)) !== 8 ? "으로" : "로")); return " ";
    });
    s = s.replace(/(\S+)\s*하면서(?=\s|$)/, function (_, x) { bits.push(x + "하면서"); return " "; });
    out.how = bits.filter(Boolean).join(" · ");
    out.s = s; return out;
  }

  var DEL = /(?:빼|빼줘|빼 줘|지워|지워줘|삭제|없애|취소)(?:\s*(?:줘|해|하자|할래|해줘))?$/;
  var LATER = /(?:미뤄|미룰래|미루자|미루기|미뤄줘|내일로|내일\s*(?:할래|하자|할게|해)|나중에\s*(?:할래|하자|할게|해)|나중으로|다음에\s*(?:할래|하자|할게|해))(?:\s*(?:줘|해))?$/;
  var DONE = /(?:끝냈어|끝났어|다\s*했어|했어|완료|마쳤어|끝)(?:\s*(?:요|음))?$/;
  var NOWX = /(?:지금\s*(?:할게|할래|하자|시작)|시작할게|시작하자|시작|먼저\s*할게)$/;
  var EDIT = /(?:으로|로)\s*(?:옮겨|바꿔|변경|수정|해줘|해 줘|해)(?:\s*줘)?$|(?:옮겨|바꿔)(?:\s*줘)?$/;

  function lead(s) {
    var pos = "", m;
    s = s.replace(/^\s*(?:나|저|난|전)?\s*(?:오늘은?|오늘\s*하루는?)\s*/, "");
    if ((m = s.match(/^\s*(?:제일\s*먼저|가장\s*먼저|먼저|우선|첫째로?|일단)\s*/))) { pos = "first"; s = s.slice(m[0].length); }
    else if ((m = s.match(/^\s*(?:마지막으로|마지막에|마지막엔|끝으로|맨\s*끝에)\s*/))) { pos = "last"; s = s.slice(m[0].length); }
    if ((m = s.match(/\s*(?:제일\s*먼저|먼저|우선)\s*(?=\S*\s*(?:하고|할|하기|해)?$)/)) && !pos) { pos = "first"; s = s.replace(m[0], " "); }
    if ((m = s.match(/\s*(?:마지막으로|마지막에)\s*/)) && !pos) { pos = "last"; s = s.replace(m[0], " "); }
    return { s: s, pos: pos };
  }

  function clause(raw, o) {
    var L = lead(raw), s = L.s.trim(); if (!s) return null;
    var op = "add";
    s = s.replace(/\s+추가(?:해\s*줘|할게|해)?$/, "");
    if (DEL.test(s)) { op = "del"; s = s.replace(DEL, ""); }
    else if (LATER.test(s)) { op = "later"; s = s.replace(LATER, ""); }
    else if (DONE.test(s) && !/할\s*거|할게|할래|하자/.test(s)) { op = "done"; s = s.replace(DONE, ""); }
    else if (NOWX.test(s)) { op = "now"; s = s.replace(NOWX, ""); }
    var T = pickTime(s, o); s = T.s;
    if (op === "add" && EDIT.test(s.trim())) { op = "edit"; s = s.trim().replace(EDIT, ""); }
    var H = pickHow(s, o && o.apps); s = H.s;
    var text = tidyEnd(s.replace(/\s+/g, " ").trim()).replace(/^(?:은|는|을|를|에|도)\s+/, "");
    if (op !== "add") text = text.replace(/\s*(?:은|는|을|를|도)$/, "");
    if (!text && op === "add") return null;
    if (!text && op !== "add") return null;
    return { op: op, text: text, raw: String(raw).trim(), time: T.time, slot: T.slot, dur: T.dur, how: H.how, app: H.app, t3: H.t3, pos: L.pos, find: op === "add" ? "" : text };
  }

  function parse(txt, o) {
    o = o || {};
    var src = String(txt || "").replace(/\r/g, "").trim(); if (!src) return [];
    /* 괄호 안의 쉼표는 쪼개지 않게 잠시 바꿔 둔다 */
    src = src.replace(/[(（][^)）]*[)）]/g, function (m) { return m.replace(/[,，]/g, "\u0001"); });
    src = knum(src).replace(/(은|는|을|를)\s+빼고(?=\s|$)/g, "$1 빼\n");
    src = src.replace(VGO, function (m0, st, off, all) {
      /* 이음말 「그리고」는 SPLIT 이 자른다 — 「그림 그리고」만 움직씨 */
      if (st === "끝나" && (off === 0 || /\s/.test(all.charAt(off - 1)))) return m0;   /* 「회의 끝나고」 — 이음말, SPLIT 이 자른다 */
      if (st === "그리" && (off === 0 || /\s/.test(all.charAt(off - 1))) && !/그림\S*\s*$/.test(all.slice(0, off))) return m0;
      return st + "기\n";
    });
    src = src.replace(HGO, function (m0, w, sp, h) { return WITH.test(w) && /^하고/.test(h) ? m0 : w + sp + h + "\n"; });
    src = src.replace(GOBACK, "$1\n").replace(DAGA, function (m0, w) {
      var past = jong(w.slice(-1)) === 20, st = w.slice(-1) === "하" || STEMS[w.slice(-2)] || STEMS[w.slice(-1)];
      return past || st ? m0 + "\n" : m0;
    });
    src = src.replace(ENDS, "$1\n");
    src = src.replace(/(\S)\s+(마지막으로|마지막에|끝으로|제일\s*먼저|가장\s*먼저)(?=\s)/g, "$1\n$2");
    var parts = src.split(SPLIT).map(function (p) { return String(p || "").replace(/\u0001/g, ",").trim(); }).filter(Boolean);
    var out = [];
    parts.forEach(function (p) { var c = clause(p, o); if (c) out.push(c); });
    return out;
  }

  /* 순서 정할 때 쓰는 분 — 시간이 있으면 그 시간, 때 낱말만 있으면 그때의 대표 시각, 없으면 null */
  function sortMin(it) {
    var t = it && (it.time || (it.slot && SLOT_T[it.slot]) || "");
    if (!/^\d\d:\d\d$/.test(t)) return null;
    return +t.slice(0, 2) * 60 + +t.slice(3);
  }

  /* 이름 맞추기 — 같은 줄 찾기(중복 막기 · 고치기 말) · 열린 태스크와 잇기. 0~1, 0.75 넘으면 같다고 본다 */
  function grams(s) { var a = {}; for (var i = 0; i < s.length - 1; i++) a[s.slice(i, i + 2)] = 1; return a; }
  function sim(a, b) {
    var x = norm(a), y = norm(b); if (!x || !y) return 0;
    if (x === y) return 1;
    if (x.length >= 2 && y.indexOf(x) >= 0) return Math.min(0.95, 0.6 + x.length / y.length * 0.4);
    if (y.length >= 2 && x.indexOf(y) >= 0) return Math.min(0.9, 0.55 + y.length / x.length * 0.4);
    var gx = grams(x), gy = grams(y), n = 0, kx = Object.keys(gx), ky = Object.keys(gy);
    kx.forEach(function (k) { if (gy[k]) n++; });
    return kx.length && ky.length ? (2 * n) / (kx.length + ky.length) : 0;
  }
  /* 목록에서 가장 잘 맞는 하나 — 비슷한 둘이 겨루면(차이 0.08 안) 고르지 않는다 */
  function best(text, list, nameOf, min) {
    var top = null, second = 0;
    (list || []).forEach(function (x) { var v = sim(text, nameOf(x)); if (!top || v > top.v) { second = top ? top.v : 0; top = { x: x, v: v }; } else if (v > second) second = v; });
    if (!top || top.v < (min || 0.75)) return null;
    if (top.v < 1 && top.v - second < 0.08) return null;
    return top.x;
  }

  function fmtDur(m) { m = +m || 0; if (!m) return ""; var h = Math.floor(m / 60), r = m % 60; return (h ? h + "시간" : "") + (h && r ? " " : "") + (r ? r + "분" : ""); }
  /* 고치기 칸에 넣는 글 — 다시 parse 하면 같은 줄이 된다 */
  function toLine(it, apps) {
    var a = (apps || []).filter(function (x) { return x.key === it.app; })[0];
    return [it.time || (it.slot ? it.slot + "에" : ""), it.text, it.dur ? fmtDur(it.dur) : "", it.t3 ? "T3로" : "", a ? a.name + "에서" : "", it.how ? "(" + it.how + ")" : ""].filter(Boolean).join(" ");
  }

  return { parse: parse, tidyEnd: tidyEnd, pickTime: pickTime, sim: sim, best: best, norm: norm, sortMin: sortMin, fmtDur: fmtDur, toLine: toLine, SLOT_T: SLOT_T, SLOTS: SLOTS };
})();
if (typeof module !== "undefined" && module.exports) module.exports = DAYP;
