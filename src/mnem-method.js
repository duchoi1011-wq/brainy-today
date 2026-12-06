/* ───────── 매개법 엔진 — 체화 단어장 · 러닝 노트가 같이 쓴다 (vocab.html · palace.html 이 끼움 · 2026-12-07 동욱
   「결합과 매개법이 형편없는데 내 매개법 자료 보고 제대로 … 어떤 매개법 결합인지 설명도 너무 이상」) ─────────
   정본: 볼트 위키 「발음매개법」(오리쌤 결합 지면강의 1-2 · 6~15강 · 메기스 6회) — 여기 규칙은 그 절차를 그대로 옮긴 것.
   · 모든 단어(외국어 · 외래어 · 약어 · 한국어 개념)를 같은 순서로: ① 원 발음 → ② 변환(매개어) → ③ 결합(장면) → ④ 떠올리기(뜻 → 매개어 → 단어).
   · Claude 는 칸(필드)만 채운다. 「어떤 변환 · 어떤 결합인지」 설명 글은 Claude 가 쓰지 않고 이 파일이 칸에서 만든다 → 설명이 늘 같은 모양.
   · 받은 초안은 검사한다 — 매개어가 단어를 그대로 되풀이 · 원 발음과 소리가 하나도 안 겹침 · 장면에 매개어가 안 나옴 · 장면에 뜻이 안 나옴 → 버리고, 남은 게 2개 밑이면 이유를 붙여 한 번 더 받는다.
   드래프트 모양 {info, sound, split, hook, step 1|2|3, tech[], sim 상|중|하, bind, pattern, pic, reps} */
window.MM = (() => {
  const INFO = {   // 정보 4분류 (1-2강) — 무엇을 바꾸나
    "형상명사": "눈에 보이는 물건 — 이름 소리를 바꿔 그 물건 그림에 바로 붙여요",
    "추상어": "개념·동작·성질 — 이름 소리를 바꾸고 뜻은 눈에 보이는 장면으로",
    "외국어": "소리를 아는 말로 바꿔요 (발음매개)",
    "약어·기호": "글자 읽는 소리나 모양을 아는 말로 바꿔요"
  };
  const STEP = { 1: "① 한 번에 전부 바꿈", 2: "② 나눠서 전부 바꿈", 3: "③ 나눠서 일부만 바꿈 (남은 소리는 버림)" };
  const TECH = {   // 유음 기법 (7강)
    "같은 소리": "소리가 그대로 같은 말",
    "받침 옮김": "받침을 앞뒤 글자로 옮김",
    "삼음": "순한·거센·된소리를 서로 바꿈 (ㄱ·ㅋ·ㄲ)",
    "두음": "첫소리 ㄹ을 ㄴ으로",
    "연음·축음": "소리를 늘리거나 줄임",
    "첨음·탈음": "받침을 더하거나 뺌",
    "비슷한 모음·자음": "가까운 모음·자음으로 바꿈",
    "글자 모양": "글자 생김새를 닮은 물건으로 (형태매개)"
  };
  const BIND = {   // 결합 4기법 (10~14강)
    "상상": "말이 안 되게 엉뚱하게",
    "구체": "나를 장면에 넣어 또렷하게",
    "감각": "소리·냄새·촉감·움직임까지",
    "감정": "웃음·놀람 같은 감정을 실어"
  };
  const PATTERN = {   // 결합 패턴 (메기스 6회 — 아래로 갈수록 세다)
    "떨어뜨리기": "둘이 나란히 있음 (약함)",
    "붙이기": "하나가 다른 것에 딱 붙음",
    "녹이기": "둘이 섞여 하나가 됨",
    "꿰뚫기": "하나가 다른 것을 뚫고 지나감 (가장 셈)"
  };
  const SIMS = ["상", "중", "하"];

  /* ── 한글 소리 비교 — 초성·음절이 하나라도 겹치나 ── */
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  const SOFT = { "ㄲ": "ㄱ", "ㅋ": "ㄱ", "ㄸ": "ㄷ", "ㅌ": "ㄷ", "ㅃ": "ㅂ", "ㅍ": "ㅂ", "ㅆ": "ㅅ", "ㅉ": "ㅈ", "ㅊ": "ㅈ", "ㄹ": "ㄴ" };   // 삼음·두음은 같은 소리로 본다
  const syl = s => [...String(s || "")].filter(c => c >= "가" && c <= "힣");
  const cho = c => { const k = CHO[Math.floor((c.charCodeAt(0) - 0xAC00) / 588)]; return SOFT[k] || k; };
  function overlap(sound, hook){
    const a = syl(sound), b = syl(hook);
    if (!a.length || !b.length) return 1;   // 한글이 없으면 (모양 매개 등) 소리 검사는 건너뛴다
    const sa = new Set(a), ca = new Set(a.map(cho));
    const same = b.filter(c => sa.has(c)).length, ch = b.filter(c => ca.has(cho(c))).length;
    return same >= 1 ? 1 : ch / b.length >= 0.67 ? 0.6 : 0;   // 같은 음절이 하나라도 있으면 통과, 없으면 첫소리가 2/3 넘게 겹쳐야
  }
  const squash = s => String(s || "").toLowerCase().replace(/[\s·\-_/()]/g, "");
  const meanKeys = def => String(def || "").replace(/\([^)]*\)/g, " ").split(/[\s,·—–\-/:;.]+/).map(w => w.replace(/(을|를|이|가|은|는|의|에|로|으로|와|과|하다|한다|하는|된|되는|적|들)$/, "")).filter(w => syl(w).length >= 2).slice(0, 8);

  /* ── 프롬프트 — 자료의 절차와 예를 그대로 ── */
  function prompt(t, o = {}){
    const why = o.retry ? `\n\n지난 초안이 이런 이유로 버려졌다 — 고쳐서 다시 만들어라:\n${o.retry.map(x => "- " + x).join("\n")}` : "";
    return `너는 오리쌤 매개법(변환결합법)으로 단어를 외우게 돕는 코치다. 학습자${o.who || ""}가 아래 단어를 오래 기억하도록 매개 초안을 만든다.

단어: ${t.term}
뜻: ${String(t.def || "").replace(/`/g, "").slice(0, 300)}
분야: ${o.field || ""}${o.hook ? `\n지금 매개: ${o.hook}${o.pic ? " — " + o.pic : ""} (이보다 소리가 더 가깝거나 장면이 더 센 것을 내라)` : ""}

절차 — 반드시 이 순서:
1) 정보 종류(info)를 하나 고른다: 형상명사(눈에 보이는 물건) · 추상어(개념·동작·성질, 한국어 개념어 포함) · 외국어(영어 등 외래어 단어) · 약어·기호(CPC 같은 머리글자, 기호).
2) 원 발음(sound): 단어를 실제로 읽는 소리를 한글로 적는다. 영어는 들리는 대로(IPA 지어내지 말 것), 약어는 글자 읽는 소리(CPC → 씨피씨), 한국어는 그대로.
3) 변환 — 원 발음을 학습자가 이미 아는 한국어 말(매개어 hook)로 바꾼다. 아래 순서로 시도하고 앞에서 되면 멈춘다(step):
   1 = 소리 전부를 한 번에 같거나 비슷한 아는 말로 (idle 아이들 → 「아이들」)
   2 = 나눠 읽어 조각마다 전부 바꿈 (coincide 코인사이드 → 「꼬인 + 사이 + 드디어」, candidate 캔디데잇 → 「캔디 + 데이트」)
   3 = 나눠 읽어 일부만 바꾸고 남은 소리는 버림 (satellite 새털라이트 → 「새털」)
   split 에 나눈 모양을 「원 소리 조각→매개어」로 적는다 (예: "캔디→캔디 · 데잇→데이트"). 한 번에 바꿨으면 "통째로".
   tech(쓴 유음 기법, 0~2개): 같은 소리 · 받침 옮김 · 삼음(순한·거센·된소리) · 두음(ㄹ→ㄴ) · 연음·축음 · 첨음·탈음 · 비슷한 모음·자음 · 글자 모양(형태매개 — 약어·기호만).
   sim(원 발음과 비슷한 정도): 상 · 중 · 하. 신속이 먼저다 — 빨리 떠오르는 말이면 하여도 되고, 그만큼 반복(reps)을 늘린다.
   매개어는 단어를 그대로 되풀이하면 안 된다. 매개어는 사람이 바로 그림으로 떠올릴 수 있는 말(물건·사람·동작)이 좋다.
4) 결합 — 매개어와 뜻을 과장된 장면 한 문장(pic)으로 묶는다. 장면에는 매개어가 그대로 나오고, 뜻의 핵심 말도 나와야 한다. 매개어가 뜻으로 이어지는 논리가 있으면 더 좋다 (core 핵심 → 「얼굴 한가운데 코가 핵심」, agile 민첩한 → 「애가 세뱃돈 받으려고 민첩하게 절한다」, alliance 동맹 → 「사자(라이언)들이 올라와 손잡고 동맹」).
   bind(주로 쓴 결합 기법 하나): 상상(말이 안 되게) · 구체(나를 장면에 넣음) · 감각(소리·냄새·촉감·움직임) · 감정(웃음·놀람).
   pattern(두 것이 만나는 모양 하나): 떨어뜨리기 · 붙이기 · 녹이기 · 꿰뚫기 — 셀수록 좋다(꿰뚫기 > 녹이기 > 붙이기 > 떨어뜨리기).
   장면은 60자 안팎, 한국어, 눈에 보이게. 뜻과 어긋나는 내용 금지. 양면매개(뜻 쪽도 소리로 바꾸기)는 하지 않는다.
5) reps: 반복 권장 (예: "3번", 유사도 하면 "5번").

초안 3개 — 서로 다른 매개어로, 떠올리기 쉬운 것 먼저.${why}

JSON 하나만 답하라:
{"drafts":[{"info":"외국어","sound":"원 발음","split":"조각→매개어 · …","hook":"매개어","step":2,"tech":["받침 옮김"],"sim":"상","bind":"상상","pattern":"꿰뚫기","pic":"장면 한 문장","reps":"3번"}]}`;
  }

  /* ── 초안 하나를 다듬고 검사 → {d, bad: 이유|""} ── */
  function check(t, raw){
    const s = v => String(v == null ? "" : v).trim();
    const d = {
      info: INFO[s(raw.info)] ? s(raw.info) : (/[A-Za-z]/.test(t.term) ? (/^[A-Z0-9]{2,6}$/.test(String(t.term).trim()) ? "약어·기호" : "외국어") : "추상어"),
      sound: s(raw.sound).slice(0, 40), split: s(raw.split).slice(0, 80), hook: s(raw.hook).slice(0, 40),
      step: [1, 2, 3].includes(+raw.step) ? +raw.step : 0,
      tech: (Array.isArray(raw.tech) ? raw.tech : [raw.tech]).map(s).filter(x => TECH[x]).slice(0, 2),
      sim: SIMS.includes(s(raw.sim)) ? s(raw.sim) : "",
      bind: BIND[s(raw.bind)] ? s(raw.bind) : "", pattern: PATTERN[s(raw.pattern)] ? s(raw.pattern) : "",
      pic: s(raw.pic).slice(0, 200), reps: s(raw.reps).slice(0, 30)
    };
    if (!d.hook) return { d, bad: "매개어가 비었다" };
    if (squash(d.hook) === squash(t.term)) return { d, bad: `매개어 「${d.hook}」가 단어를 그대로 되풀이했다` };
    if (!d.pic) return { d, bad: `「${d.hook}」 장면(pic)이 비었다` };
    const parts = (/[+·,]/.test(d.hook) ? d.hook.split(/[+·,]/) : d.hook.split(/\s+/)).map(x => squash(x)).filter(Boolean);
    const pic = squash(d.pic), seenP = parts.filter(p => pic.includes(p) || (syl(p).length >= 3 && pic.includes(p.slice(0, 2))));
    if (seenP.length < Math.ceil(parts.length / 2)) return { d, bad: `장면에 매개어 「${d.hook}」가 그대로 안 나온다 (매개어 글자를 장면 문장에 그대로 넣을 것)` };
    const keys = meanKeys(t.def);
    if (keys.length && !keys.some(k => d.pic.includes(k) || d.pic.includes(k.slice(0, 2)))) return { d, bad: `「${d.hook}」 장면에 뜻(${keys.slice(0, 3).join("·")})이 안 나온다` };
    if (d.tech.includes("글자 모양")) return { d, bad: "" };
    if (overlap(d.sound || t.term, parts.join("")) < 0.5) return { d, bad: `매개어 「${d.hook}」가 원 발음 「${d.sound}」과 소리가 거의 안 겹친다` };
    if (!d.sim) d.sim = "중";
    return { d, bad: "" };
  }
  /* Claude 답 → 통과한 초안 · 버린 이유 */
  function sift(t, r){
    const ok = [], why = [];
    (Array.isArray(r?.drafts) ? r.drafts : []).forEach(x => { if (!x || typeof x !== "object") return; const c = check(t, x); c.bad ? why.push(c.bad) : ok.push(c.d); });
    const seen = new Set();
    return { ok: ok.filter(d => { const k = squash(d.hook); if (seen.has(k)) return false; seen.add(k); return true; }), why };
  }
  /* 받기 — sample.json 을 쓰는 쪽이 넘긴다. 2개가 안 되면 이유를 붙여 한 번 더. */
  async function make(t, ask, o = {}){
    const r1 = sift(t, await ask(prompt(t, o)));
    if (r1.ok.length >= 2 || !r1.why.length) return r1.ok.slice(0, 3);
    const r2 = sift(t, await ask(prompt(t, { ...o, retry: r1.why.slice(0, 4) })));
    const all = [...r1.ok, ...r2.ok], seen = new Set();
    return all.filter(d => { const k = squash(d.hook); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3);
  }

  /* ── 설명 — 칸에서 만든다 (Claude 가 쓴 설명 글을 쓰지 않는다) ── */
  const tip = (m, k) => m[k] ? `<span class="muted"> — ${esc(m[k])}</span>` : "";
  function explain(d, t){
    if (!d || !d.hook) return "";
    const rows = [];
    if (d.info) rows.push(`<p class="small"><span class="lbl">종류</span>${esc(d.info)}${tip(INFO, d.info)}</p>`);
    const conv = [d.step ? STEP[d.step] : "", ...(d.tech || [])].filter(Boolean);
    rows.push(`<p class="small"><span class="lbl">변환</span>${d.sound ? `「${esc(d.sound)}」 → ` : ""}<b>「${esc(d.hook)}」</b>${d.split && d.split !== "통째로" ? ` <span class="muted">(${esc(d.split)})</span>` : ""}</p>`);
    if (conv.length || d.sim) rows.push(`<p class="small muted" style="margin-left:2px">${conv.map(c => esc(c) + (TECH[c] ? ` (${esc(TECH[c])})` : "")).join(" · ")}${d.sim ? `${conv.length ? " · " : ""}소리 비슷함 ${esc(d.sim)}` : ""}</p>`);
    if (d.pic) rows.push(`<p class="small"><span class="lbl">결합</span>${esc(d.pic)}</p>`);
    if (d.bind || d.pattern) rows.push(`<p class="small muted" style="margin-left:2px">${d.bind ? `${esc(d.bind)} 결합 (${esc(BIND[d.bind])})` : ""}${d.bind && d.pattern ? " · " : ""}${d.pattern ? `${esc(d.pattern)} (${esc(PATTERN[d.pattern])})` : ""}</p>`);
    if (t) rows.push(`<p class="small"><span class="lbl">떠올리기</span>뜻 「${esc(String(t.def || "").split(/[.—(]/)[0].trim().slice(0, 24))}」 → 장면 → 「${esc(d.hook)}」 → <b>${esc(t.term)}</b>${d.reps ? ` <span class="muted">· 반복 ${esc(d.reps)}${d.sim === "하" ? " (소리가 덜 비슷해서 더)" : ""}</span>` : ""}</p>`);
    return `<div class="stack mm-ex" style="gap:4px">${rows.join("")}</div>`;
  }
  /* 저장용 — 표에는 hook·pic 만, 나머지는 meta 로 */
  const meta = d => ({ info: d.info, sound: d.sound, split: d.split, step: d.step, tech: d.tech, sim: d.sim, bind: d.bind, pattern: d.pattern, reps: d.reps });
  return { prompt, check, sift, make, explain, meta, INFO, STEP, TECH, BIND, PATTERN };
})();
