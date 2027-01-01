#!/usr/bin/env python3
"""src/ 의 원본 → Supabase 로 도는 독립 웹앱 9개 (조립만 한다).

  src/brainy-home.html → home/index.html       (Brainy 홈)
  src/shortcuts.html   → shortcuts/index.html  (맥 단축키)
  src/vocab.html       → vocab/index.html      (체화 단어장)
  src/course.html      → course/index.html     (강의 실습)
  src/ad.html          → ad/index.html         (광고 실습)
  src/ai.html          → ai/index.html         (AI 실습)
  src/pw.html          → pw/index.html         (프로젝트 작업실)
  src/ads.html         → ads/index.html        (광고 한눈에)
  src/hub.html         → hub/index.html        (전체 현황)
  src/l3.html          → l3/index.html         (L3 관제 — 사업 운영 · 학습 · 관계 성장)
  (mk/ 는 콘텐츠 관제로 넘기기만 — 2026-12-18 마케팅 현황을 콘텐츠 관제에 합침)
  src/cw.html          → cw/index.html         (콘텐츠 관제)
  src/palace.html      → palace/index.html     (러닝 노트 — 옛 기억의 궁전, 주소는 palace/ 그대로)
  src/content.html     → content/index.html    (콘텐츠 기획)
  src/vocal.html       → vocal/index.html      (보컬 코치)

원본이 그대로 앱이다 — 여기선 머리말(로그인 화면·받침 shim.js·아이콘)을 붙이고 /*@include 파일*/ 자리에 src/ 의 파일을 끼울 뿐이다.
patch() 덧대기는 0개가 기준 (2026-11-12 모두 원본에 합침). 모든 앱이 같은 주소(github.io) 아래라 한 번 로그인하면 다 열린다.
"""
import gzip
import hashlib
import json
import re
import pathlib
import sys

root = pathlib.Path(__file__).parent
sys.path.insert(0, str(root / "tools/slim"))
import slim   # 조립본에서 주석 · 공백만 뺀다 (2027-01-01 · tools/slim/slim.py)
BUDGET = json.loads((root / "tests/perf/budget.json").read_text(encoding="utf-8"))["apps"]   # 앱마다 압축 크기 한도(KB) — 넘으면 조립을 멈춘다
ENGINE = (root / "src/ai-engine.js").read_text(encoding="utf-8")
# 공통 뒤로 · 앞으로 · 홈 + 자리 기억 — 모든 앱 머리말에 (2026-12-18 동욱). 앱의 hashchange 듣개보다 먼저 붙어 떠나는 자리를 먼저 남긴다
ANAV = (root / "src/app-nav.js").read_text(encoding="utf-8")
# 다음 말 미리 보기 — 모든 앱 대화 입력칸(옆 대화창 · 같이 하기 · 홈 대화)이 같이 쓴다 (2026-12-24). 대화 코드보다 먼저 있어야 해서 머리말에
GHOST = (root / "src/ghost-suggest.js").read_text(encoding="utf-8")
# 🎙 녹음 받아쓰기(OpenAI 받아쓰기 → Claude 다듬기, 매번 비용 승인) — 모든 앱 입력칸의 [data-gdict] 단추가 같이 쓴다 (2026-12-25). 받침 BRAINY.dictation 만 부른다
DICT = (root / "src/dictation.js").read_text(encoding="utf-8")
# 폰 화면 맞춤 — 붙어 다니는 머리말 접기 · 양옆 여백 (2026-12-18 동욱 「앱으로 볼 때 내용이 너무 좁게 보여」). 앱 원본 <style> · 코드 뒤(</body> 앞)에 끼워 같은 무게의 앱 규칙을 이긴다
PFIT = ("<style>" + (root / "src/phone-fit.css").read_text(encoding="utf-8") + "</style>\n<script>"
        + (root / "src/phone-fit.js").read_text(encoding="utf-8") + "</script>")
SHIM = (root / "shim.js").read_text(encoding="utf-8") + ENGINE
# 📒 학습 노트로(LN) · ✨ 고른 글 바꿔 보기(PX) — 모든 앱 기본 (2026-12-19). 앱 원본이 /*@include*/ 로 이미 끼웠으면 그대로 두고,
# 없으면 emit() 이 앱 코드 바로 뒤에 끼운다(두 번 끼우지 않음). 고를 수 있는 곳은 앱이 정한 읽는 칸(LN.PICK_IN · [data-learnpick])뿐 — body 전체가 아니다.
LN_JS = (root / "src/learn-note.js").read_text(encoding="utf-8")
LN_CSS = (root / "src/learn-note.css").read_text(encoding="utf-8")
PX_JS = (root / "src/pick-rewrite.js").read_text(encoding="utf-8")
PX_CSS = (root / "src/pick-rewrite.css").read_text(encoding="utf-8")
# 📘 고른 글로 교과서 한 장(tb-pick.js · 2026-12-27) — 교과서 화면(textbook.js)과 그림 블록(explain-rich.js)째로 모든 앱에 끼운다.
# 강의 실습 · 광고 실습 · AI 실습 · 프로젝트 작업실은 빼고(TBP_SKIP) — 네 앱은 자기 교과서(참고서 · 「📘 교과서 한 장」)가 있다. 콘텐츠 기획은 옆 저장소가 있을 때만 빌드된다.
ER_JS = (root / "src/explain-rich.js").read_text(encoding="utf-8")
ER_CSS = (root / "src/explain-rich.css").read_text(encoding="utf-8")
TB_JS = (root / "src/textbook.js").read_text(encoding="utf-8")
TB_CSS = (root / "src/textbook.css").read_text(encoding="utf-8")
TBPH_JS = (root / "src/tb-photo.js").read_text(encoding="utf-8")   # 📷 교과서 사진 자료 칸 (2026-12-27) — 교과서(TB)가 있는 모든 앱. 세 앱은 원본이 /*@include*/ 로 끼운다
TBPH_CSS = (root / "src/tb-photo.css").read_text(encoding="utf-8")
TBP_JS = (root / "src/tb-pick.js").read_text(encoding="utf-8")
TBP_CSS = (root / "src/tb-pick.css").read_text(encoding="utf-8")
TBP_SKIP = {"course", "ad", "ai", "pw"}
body = ""
CUR = None
PATCH_N = {}   # 앱마다 덧대기(patch) 수 — 0 이 기준


def load(name):
    global body, CUR
    CUR = name
    lines = (root / "src" / name).read_text(encoding="utf-8").split("\n")
    assert lines[0].startswith("<!doctype html>") and lines[1].startswith("<title>"), name + " 원본 모양이 달라요"
    end = max(i for i, l in enumerate(lines) if l.strip() == "</script>")
    body = "\n".join(lines[2:end + 1])   # <meta claude:…> 부터 앱 스크립트 끝까지


def patch(a, b, n=1):
    global body
    PATCH_N[CUR] = PATCH_N.get(CUR, 0) + 1
    c = body.count(a)
    if c != n:
        sys.exit(f"패치 자리 {c}곳 (기대 {n}): {a[:70]}")
    body = body.replace(a, b)


def patch_between(a, z, b):
    """a 로 시작해 그 뒤 처음 나오는 z 로 끝나는 덩어리를 b 로 바꾼다 (a 는 한 곳뿐이어야)."""
    global body
    PATCH_N[CUR] = PATCH_N.get(CUR, 0) + 1
    c = body.count(a)
    if c != 1:
        sys.exit(f"패치 시작 자리 {c}곳 (기대 1): {a[:70]}")
    i = body.index(a)
    j = body.find(z, i + len(a))
    if j < 0:
        sys.exit(f"패치 끝 자리를 못 찾음: {z[:70]}")
    body = body[:i] + b + body[j + len(z):]


HEAD = '''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="{short}">
<meta name="application-name" content="{short}">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="theme-color" content="{theme_light}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="{theme_dark}" media="(prefers-color-scheme: dark)">
{icons}
<link rel="manifest" href="manifest.webmanifest">
<title>{title}</title>
<style>
:root{{box-sizing:border-box}}html{{scroll-padding-top:env(safe-area-inset-top,0px)}}
body{{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif}}img{{max-width:100%}}[hidden]:not([hidden=until-found i]){{display:none!important}}
/* 폰: 입력칸 글자가 16px보다 작으면 아이폰이 칸을 누를 때 화면을 확대해 버린다 → 왼쪽이 잘리고 아래 탭이 밀림 */
html{{-webkit-text-size-adjust:100%;text-size-adjust:100%}}
html,body{{max-width:100%;overflow-x:clip}}
@media (pointer:coarse){{input,textarea,select{{font-size:16px!important}}}}
:root{{{gate_vars}}}
#gate{{position:fixed;inset:0;z-index:50;background:var(--g-bg);color:var(--g-fg);display:grid;place-items:center;padding:24px;font-family:inherit}}
#gate .gbox{{width:100%;max-width:340px;display:grid;gap:10px;justify-items:stretch}}
#gate img{{border-radius:14px;justify-self:start}}
#gate h1{{font-size:24px;margin:0}}#gate .gsub{{color:var(--g-mut);margin:0 0 8px}}
#gate label{{font-size:13px;color:var(--g-mut);margin-top:4px}}
#gate input{{font:inherit;font-size:16px;color:var(--g-fg);background:var(--g-card);border:1px solid var(--g-line);border-radius:10px;padding:11px 12px;width:100%}}
#gate button{{font:inherit;font-weight:600;cursor:pointer;margin-top:8px;padding:11px 14px;border-radius:999px;border:1px solid var(--g-line);background:var(--g-card);color:var(--g-fg)}}
#gate button[type=submit]{{background:var(--g-acc);border-color:var(--g-acc);color:var(--g-acc-ink)}}
#gate .gerr{{color:var(--g-warn);font-size:13px;min-height:18px}}
#gate .gquick{{display:grid;gap:8px;margin-top:10px;padding-top:12px;border-top:1px solid var(--g-line)}}#gate .gquick .gsub{{margin:0;font-size:13px}}
#gate .gq{{display:flex;align-items:center;justify-content:center;min-height:44px;padding:10px 14px;border-radius:999px;border:1px solid var(--g-line);background:var(--g-card);color:var(--g-fg);font-weight:600;text-decoration:none;box-sizing:border-box}}
/* 새로고침 버튼 (세 앱 공통, shim.js) — 오른쪽 위 작은 알약: 실시간 점 · ↻ · 마지막 동기화/반영 상태 */
#bsync{{position:fixed;z-index:11;top:calc(8px + env(safe-area-inset-top,0px));right:max(10px,env(safe-area-inset-right,0px));display:inline-flex;align-items:center;gap:6px;max-width:min(62vw,240px);height:32px;padding:0 11px 0 9px;border-radius:999px;border:1px solid var(--g-line);background:var(--g-card);color:var(--g-mut);font:inherit;font-size:12px;font-weight:600;line-height:1;cursor:pointer;-webkit-tap-highlight-color:transparent}}
#bsync:hover{{color:var(--g-fg)}}#bsync:focus-visible{{outline:2px solid var(--g-acc);outline-offset:2px}}
#bsync .bs-tx{{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}}
/* 폰(700 이하)은 짧은 말(.bs-s), 컴퓨터는 긴 말(.bs-l) — 긴 말은 이름표 · 화면 읽기에 그대로 (shim.js bsPaint · 2026-12-19 「지난 화면 · 맞추는 …」 처럼 잘려 뜻이 안 보이던 것) */
#bsync .bs-s{{display:none}}
@media (max-width:700px){{#bsync .bs-l{{display:none}}#bsync .bs-s{{display:inline}}}}
/* 터치 화면 44px (앱 규칙 「만들 때」 18) · 좁으면 줄임표 대신 두 줄 (「만들 때」 20) — 컴퓨터는 32px 한 줄 */
@media (pointer:coarse){{#bsync{{height:auto;min-height:44px;padding-block:4px}}#bsync .bs-tx{{white-space:normal;overflow:visible;line-height:1.2;text-align:left;overflow-wrap:anywhere}}#bsync-tip{{top:calc(60px + env(safe-area-inset-top,0px))}}}}
#bsync .bs-ic{{font-size:14px;color:var(--g-acc)}}
#bsync.busy{{color:var(--g-fg);border-color:var(--g-acc)}}#bsync.busy .bs-ic{{animation:bsspin 1s linear infinite}}
#bsync.macoff{{border-style:dashed}}
@keyframes bsspin{{to{{transform:rotate(360deg)}}}}
@media (prefers-reduced-motion:reduce){{#bsync.busy .bs-ic{{animation:none}}}}
#rtdot{{flex:none;width:7px;height:7px;border-radius:50%;background:var(--g-line)}}
#rtdot.on{{background:var(--g-ok)}}#rtdot.off{{background:var(--g-warn)}}
#bsync-tip{{position:fixed;z-index:11;top:calc(44px + env(safe-area-inset-top,0px));right:max(10px,env(safe-area-inset-right,0px));max-width:min(86vw,340px);padding:8px 12px;border-radius:12px;border:1px solid var(--g-line);background:var(--g-card);color:var(--g-fg);font-size:13px;line-height:1.45;box-shadow:0 4px 14px rgba(0,0,0,.12)}}
#bsync-tip.saver-note{{top:auto;bottom:calc(100px + env(safe-area-inset-bottom,0px));z-index:65;pointer-events:none;box-sizing:border-box}}
header>.brand{{padding-right:min(46vw,190px)}}
{css}
</style>
</head>
<body>
<span id="rtdot" aria-hidden="true"></span>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>
<script>window.BRAINY_VERSION = "__VERSION__"; window.BRAINY_APP = {app};</script>
<script src="{up}shim.js?v=__VERSION__"></script>
<script>{engine}</script>
<script>{anav}</script>
<script>{ghost}</script>
<script>{dict}</script>
<script>document.addEventListener("click", function (e) {{ var b = e.target.closest && e.target.closest("[data-brainy=out]"); if (b && confirm("로그아웃할까요?")) window.BRAINY.signOut(); }});</script>
'''


# 앱 표 — 앱 이름·아이콘·한 줄 설명·주소는 여기 한 곳 (2026-12-03 동욱 「다른 앱들도 앱 모음 칸으로 모아 줘」).
# 각 앱의 window.BRAINY_APP(app_js)과 Brainy 홈 「앱 모음」(home 의 BRAINY_APP.apps)이 같이 쓴다. 새 앱은 여기에 한 줄 더한다 — 표 순서가 앱 모음 순서.
APPS = [
    {"key": "hub", "name": "전체 현황", "icon": "hb-icon-192.png", "sub": "내가 쓰는 비즈니스·학습 앱과 에이전트를 한 화면에서", "path": "hub/"},
    {"key": "cw", "name": "콘텐츠 관제", "icon": "cw-icon-192.png", "sub": "모든 채널의 내 차례 · 편마다 어디쯤 · 채널과 게시까지", "path": "cw/"},
    {"key": "desk", "name": "L3 관제", "icon": "l3-icon-192.png", "sub": "사업 운영 · 학습 워크숍 · 관계 성장 — 미션과 다음 행동, 근거와 미확인", "path": "l3/"},
    {"key": "vocab", "name": "복습 시험", "icon": "vo-icon-192.png", "sub": "위키와 단어장 표가 바뀌면 바로 따라오는 단어장", "path": "vocab/"},
    {"key": "palace", "name": "러닝 노트", "icon": "pl-icon-192.png", "sub": "글로 본 것을 내 지식으로 — 체화 · 프로젝트 · 장소 · 단어", "path": "palace/"},
    {"key": "shortcuts", "name": "맥 단축키", "icon": "sc-icon-192.png", "sub": "볼트 위키와 같이 늘 최신인 단축키", "path": "shortcuts/"},
    {"key": "course", "name": "강의 실습", "icon": "cr-icon-192.png", "sub": "강의 지도를 보며 Brainy와 한 칸씩 실습", "path": "course/"},
    {"key": "pw", "name": "프로젝트 작업실", "icon": "pw-icon-192.png", "sub": "볼트 프로젝트·태스크를 Brainy와 같이 진척", "path": "pw/"},
    {"key": "ad", "name": "광고 실습", "icon": "ad-icon-192.png", "sub": "볼트 태스크와 같이 움직이는 광고 학습·집행판", "path": "ad/"},
    {"key": "ai", "name": "AI 실습", "icon": "ai-icon-192.png", "sub": "매주 AI를 내 일에 써 보고 스킬을 익히는 실습", "path": "ai/"},
    {"key": "ads", "name": "광고 한눈에", "icon": "ah-icon-192.png", "sub": "모든 브랜드의 광고 지표를 점검하고 바로 조율", "path": "ads/"},
    {"key": "content", "name": "콘텐츠 기획", "icon": "ct-icon-192.png", "sub": "키워드와 트렌드로 주제를 고르고 대본 초안까지", "path": "/content-plan/"},
    {"key": "bigrock", "name": "큰바위 훈련기", "icon": "br-icon-192.png", "sub": "예시로 배우고 내 말로 연습 · 작은 실전과 복기까지", "path": "bigrock/"},
    {"key": "notes", "name": "내 노트함", "icon": "nb-icon-192.png", "sub": "읽은 대화 · 들어온 글을 다시 읽고 필요한 곳으로 보내기", "path": "notes/"},
    {"key": "vocal", "name": "보컬 코치", "icon": "vc-icon-192.png", "sub": "MR 들으며 부르고 마디마다 음정·박자 판정 · 한 가지 바꿔 다시", "path": "vocal/"},
    {"key": "pose", "name": "운동 자세", "icon": "ps-icon-192.png", "sub": "오늘 운동·세트를 정하고 카메라로 자세를 바로 확인", "path": "pose/"},
    {"key": "home", "name": "Brainy 홈", "icon": "icon.svg", "sub": "볼트와 바로 이어지는 내 하루", "path": "home/"},
]
APP_BY = {a["key"]: a for a in APPS}


def px_coll(key, extra):
    """바꾼 글 저장소 px.edit 를 받게 — colls 에 없으면 더하고, only 로 이 앱 것만(다른 앱 바꾼 글을 받지 않게). 이미 있으면 그대로."""
    m = re.match(r'colls: \[([^\]]*)\]', extra)
    if not m:
        sys.exit(key + ": app_js extra 가 colls 로 시작해야 해요")
    if '"px.edit"' not in m.group(1):
        extra = extra[:m.end(1)] + ', "px.edit"' + extra[m.end(1):]
    o = re.search(r'only: \{', extra)
    if not o:
        extra += ', only: {"px.edit": {app: "%s"}}' % key
    elif '"px.edit": {app:' not in extra:
        extra = extra[:o.end()] + '"px.edit": {app: "%s"}, ' % key + extra[o.end():]
    return extra


def tb_coll(key, extra):
    """📘 고른 글 교과서(tb-pick.js) — tb.page · tb.req · tb.edit 를 받되 only {app "pk", host 이 앱} 로 이 앱이 만든 것만. 자기 교과서가 있는 앱(TBP_SKIP)은 그대로."""
    if key in TBP_SKIP:
        return extra
    m = re.match(r'colls: \[([^\]]*)\]', extra)
    for c in ("tb.page", "tb.req", "tb.edit"):
        if '"%s"' % c in m.group(1):
            sys.exit(key + ": " + c + " 를 이미 받는 앱이에요 — TBP_SKIP 에 넣거나 only 를 직접 맞춰 주세요")
    extra = extra[:m.end(1)] + ', "tb.page", "tb.req", "tb.edit"' + extra[m.end(1):]
    o = re.search(r'only: \{', extra)
    f = ", ".join('"%s": {app: "pk", host: "%s"}' % (c, key) for c in ("tb.page", "tb.req", "tb.edit"))
    return extra[:o.end()] + f + ", " + extra[o.end():]


def app_js(key, extra=""):
    """window.BRAINY_APP 글 — 이름·아이콘·설명은 앱 표에서, 그 앱만의 칸(colls·only 등)은 extra 로. px.edit(✨ 바꾼 글)는 모든 앱이 받는다.
    📘 고른 글 교과서(tb.page · tb.req · tb.edit 중 이 앱 것)도 TBP_SKIP 밖 모든 앱이 받는다."""
    a = APP_BY[key]
    extra = tb_coll(key, px_coll(key, extra))
    return '{key: "%s", name: "%s", icon: "%s", sub: "%s"%s}' % (key, a["name"], a["icon"], a["sub"], ", " + extra if extra else "")


def app_list():
    """Brainy 홈 「앱 모음」 — 홈에서 본 주소·아이콘 (홈 자신은 뺀다)."""
    out = []
    for a in APPS:
        if a["key"] == "home":
            continue
        url = a["path"] if a["path"].startswith("/") else "../" + a["path"]
        icon = url + a["icon"]
        if a["key"] == "pw":   # 프로젝트 작업실은 홈 프로젝트 탭 안 「🛠 작업실」(2026-12-24 합침) — 앱 모음 · 열 앱 주소도 홈 안으로
            url = "#work/pw"
        out.append({"key": a["key"], "name": a["name"], "sub": a["sub"], "url": url, "icon": icon})
    return json.dumps(out, ensure_ascii=False)


def emit(out_dir, title, short, theme, gate_vars, icons, app, manifest, css="", tail="", up="../", post=None):
    """head 를 붙여 out_dir/index.html 을 쓴다. 판 번호(version.txt)는 화면·받침 코드가 바뀌면 달라진다 —
    앱은 볼 때마다 version.txt 와 견주어 새 판이면 스스로 새로 고친다. out_dir 은 저장소 안 폴더 이름이나 다른 저장소의 Path."""
    global body
    km = re.match(r'\{key: "([\w-]+)"', app)
    if not km:
        sys.exit(f"{out_dir}: app 글이 {{key: \"…\"}} 로 시작해야 해요(app_js)")
    key = km.group(1)
    d = out_dir if isinstance(out_dir, pathlib.Path) else root / out_dir
    d.mkdir(exist_ok=True)
    page = HEAD.format(engine=ENGINE, anav=ANAV, ghost=GHOST, dict=DICT, title=title, short=short, theme_light=theme[0], theme_dark=theme[1], icons=icons,
                       gate_vars=gate_vars, css=px_css(body, key) + css, app=app, up=up)
    b = body  # 공개 저장소에 올라가는 코드 — 실명은 원본에도 넣지 않는다
    page = page + b + px_inject(out_dir, b, key) + tail + "\n" + PFIT + "\n<script>" + (root / "src/prompt-actions.js").read_text(encoding="utf-8") + "</script>\n</body>\n</html>\n"
    if post:   # 앱 하나만의 마지막 손질(지금은 L3 관제 public_scrub) — 없으면 그대로
        page = post(page)
    plain = root / "_dev" / "plain" / d.name   # 주석 있는 판 — 배포 안 함(.gitignore). 조립본 글자를 그대로 찾는 시험이 본다
    plain_page, page = page, slim.page(page)
    kb = len(gzip.compress(page.encode("utf-8"), mtime=0)) / 1024
    if kb > BUDGET.get(key, 0):
        sys.exit(f"{out_dir}: 압축 {kb:.0f}KB — 한도 {BUDGET.get(key, 0)}KB 를 넘었어요. 안 쓰는 것을 빼거나 그 화면을 열 때 받게 나누세요. 한도를 올리려면 tests/perf/budget.json 에 이유를 같이 적으세요")
    ver = hashlib.sha1((page + SHIM).encode("utf-8")).hexdigest()[:10]
    # 여기선 쓰지 않고 모은다 — 한 앱이라도 한도를 넘거나 코드를 못 읽으면 앱을 하나도 바꾸지 않고 멈춘다 (flush)
    OUT.append((d, plain, [(plain / "index.html", plain_page), (d / "index.html", page.replace("__VERSION__", ver)), (d / "version.txt", ver + "\n"),
                           (d / "manifest.webmanifest", manifest + "\n")], f"{out_dir}/index.html {len(page) // 1024} KB · 압축 {kb:.0f} KB · 판 {ver}"))


OUT = []


def flush():
    """모든 앱이 검사를 지난 뒤 한꺼번에 쓴다."""
    for d, plain, files, line in OUT:
        plain.mkdir(parents=True, exist_ok=True)
        for path, text in files:
            path.write_text(text, encoding="utf-8")
        print(line)


def parts(key):
    """앱마다 끼울 공통 부품 (코드, 모양, 이름) — 순서대로. 📘 교과서(ER · TB · TBP)는 TBP_SKIP 밖 앱만."""
    p = [(LN_JS, LN_CSS, "learn-note.js"), (PX_JS, PX_CSS, "pick-rewrite.js")]
    if key not in TBP_SKIP:
        p += [(ER_JS, ER_CSS, "explain-rich.js"), (TBPH_JS, TBPH_CSS, "tb-photo.js"), (TB_JS, TB_CSS, "textbook.js"), (TBP_JS, TBP_CSS, "tb-pick.js")]
    return p


def px_css(b, key):
    """앱에 없는 공통 부품 모양 — 머리말 <style> 맨 앞(앱 규칙이 늘 이기게)."""
    return "".join("" if js in b else css + "\n" for js, css, _ in parts(key))


def px_inject(name, b, key):
    """앱에 없는 공통 부품 코드를 앱 코드 바로 뒤에 한 번만. 앱이 이미 끼운 것은 다시 끼우지 않는다."""
    for js, _, label in parts(key):
        if b.count(js) > 1:
            sys.exit(f"{name}: {label} 가 두 번 끼워졌어요")
    if key in TBP_SKIP and TBP_JS in b:
        sys.exit(f"{name}: 자기 교과서가 있는 앱에 tb-pick.js 를 끼웠어요 — 앱별 교과서를 섞지 않는다")
    js = "".join("" if s in b else s + "\n" for s, _, _ in parts(key))
    return "\n<script>\n" + js + "</script>" if js else ""


def include():
    """원본의 /*@include 파일*/ 자리에 src/ 의 그 파일을 끼운다 (화면 코드를 역할별 파일로 나눠 둔 것)."""
    global body
    def rep(m):
        text = (root / "src" / m.group(1)).read_text(encoding="utf-8")
        if m.group(1) == "task-talk-rules.js":
            # 태스크 정리 카드는 task-tidy.js를 함께 넣는 화면에서만 조립한다.
            tidy = "/*@include task-tidy.js*/" in body
            text = re.sub(r"/\*@tidy\*/(.*?)/\*@endtidy\*/", lambda part: part[1] if tidy else "", text, flags=re.S)
        return text
    body = re.sub(r"/\*@include ([\w.-]+)\*/", rep, body)


# ═════════════════════════ Brainy 홈 ═════════════════════════
# 화면은 src/brainy-home.html 이 그대로 원본이다 (2026-11-12 덧대기 109개를 원본에 합침). 고칠 땐 원본을 직접 고친다.
load("brainy-home.html")
include()
emit("home", "Brainy 홈", "Brainy 홈", ("#eef0ec", "#101513"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--warn);--g-ok:var(--good)",
     '<link rel="icon" href="icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="icon-180.png">',
     # 홈도 받을 것만 적는다 — 「안 받을 것」 방식이면 새 앱 자료(콘텐츠 기획 돌린 기록 8MB 등)가 저절로 섞여 켤 때 10MB 를 받았다 (2026-12-04)
     # progress(단어 단계 · 약 30KB) · vo.marks(내가 올린 단어 · 옮김 · 1KB 안팎) · pl.edit 중 강의 표 고치기(vocab-table)만 — 학습 탭 빠른 복습이 단어장과 같은 단계 · 목록 · 맥 반영 상태를 실시간으로 (2026-12-20 home-vocab.js)
     app_js("home", 'colls: ["t3.signal", "al.req", "cal", "chat", "icchat", "checks", "cmd", "config", "day", "dayend", "fin", "garmin", "garminup", "inbox", "insta", "ledger", "marks", "morning", "ops.board", "ops.cmd", "ops.learn", "pl.edit", "plan", "proj", "progress", "reports", "snapshot", "sync", "tasklog", "taskwork", "twchat", "vo.marks", "vocab", "br.d10", "br.day"], only: {"pl.edit": {kind: "vocab-table"}}, apps: ' + app_list()),
     '{"id":"/brainy-today/home/","name":"Brainy 홈","short_name":"Brainy 홈","start_url":"./","scope":"./","display":"standalone","background_color":"#eef0ec","theme_color":"#1f5e52","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"},{"src":"icon.svg","sizes":"any","type":"image/svg+xml"}]}',
     ".app{padding-top:calc(48px + env(safe-area-inset-top,0px))!important}.plan{display:grid;gap:6px;margin:6px 0 8px}.plh{margin:8px 0 0}.planrow{display:flex;align-items:center;gap:10px;width:100%;text-align:left;font:inherit;color:var(--ink);background:var(--sunk);border:1px solid var(--line);border-radius:12px;padding:10px 12px;cursor:pointer}.planrow .ptx{flex:1;min-width:0;line-height:1.45}.planrow .pbox{flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:7px;border:1.5px solid var(--muted);font-size:13px;font-weight:700}.planrow.on .pbox{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}.planrow.on .ptx{color:var(--muted);text-decoration:line-through}")

# Brainy 대화창 — 모든 앱 공통 원본(구석에 붙는 서비스형 채팅). 웹 앱은 여기서 끝에 붙이고, 로컬 앱(편집 믹서·검증 대시보드)은 그 서버가 같은 파일을 내준다
BRAINY_CHAT = "\n" + (root / "src" / "brainy-chat.js").read_text(encoding="utf-8")
# 앱마다 Brainy 연결 — 지금 앱 상태(ctx)와 앱 도구(✓★·강의 진도 / 단어 단계·화면 열기)
SC_BRAINY = "\n" + (root / "src" / "sc-brainy.js").read_text(encoding="utf-8")
VO_BRAINY = "\n" + (root / "src" / "vo-brainy.js").read_text(encoding="utf-8")
CT_BRAINY = "\n" + (root / "src" / "content-brainy.js").read_text(encoding="utf-8")
CR_BRAINY = "\n" + (root / "src" / "course-brainy.js").read_text(encoding="utf-8")
AD_BRAINY = "\n" + (root / "src" / "ad-brainy.js").read_text(encoding="utf-8")
AI_BRAINY = "\n" + (root / "src" / "ai-brainy.js").read_text(encoding="utf-8")   # AI 실습 — 지금 과를 작업실 대화에 · 옆 창은 고치기 전용
PW_BRAINY = "\n" + (root / "src" / "pw-brainy.js").read_text(encoding="utf-8")   # 프로젝트 작업실 — 지금 태스크를 같이 하기 칸에 · 옆 창은 고치기 전용
# 작업실 = 홈 프로젝트 탭 안 틀(2026-12-24) — 받침보다 먼저 도는 머리 글: 홈 틀 안이면 embed 모양 · 혼자 열면 홈 그 자리로 넘김(src/pw-embed.js)
PW_EMBED = (root / "src" / "pw-embed.js").read_text(encoding="utf-8")


def pw_head(page):
    """pw/index.html <head> 맨 앞(charset 바로 뒤)에 PW_EMBED 를 한 번 끼운다."""
    a = '<meta charset="utf-8">\n'
    if page.count(a) < 1:
        sys.exit("pw: <head> charset 자리를 못 찾음")
    return page.replace(a, a + "<script>" + PW_EMBED + "</script>\n", 1)
ADS_BRAINY = "\n" + (root / "src" / "ads-brainy.js").read_text(encoding="utf-8")   # 광고 한눈에 — 지금 브랜드·조율할 일을 Brainy 에게   # 광고 실습 — 교과서 과를 Brainy 에게 묻기
HUB_BRAINY = "\n" + (root / "src" / "hub-brainy.js").read_text(encoding="utf-8")
L3_BRAINY = "\n" + (root / "src" / "l3-brainy.js").read_text(encoding="utf-8")   # L3 관제 — 옆 창은 고치기 전용 · 태스크 진행은 작업실
NB_BRAINY = "\n" + (root / "src" / "notes-brainy.js").read_text(encoding="utf-8")   # 내 노트함 — 옆 창은 고치기 · 다른 일 맡기기
BR_BRAINY = "\n" + (root / "src" / "bigrock-brainy.js").read_text(encoding="utf-8")   # 큰바위 훈련기 — 옆 창은 고치기 · 연습 묻기는 화면의 코치에게 묻기
PS_BRAINY = "\n" + (root / "src" / "pose-brainy.js").read_text(encoding="utf-8")
VC_BRAINY = "\n" + (root / "src" / "vocal-brainy.js").read_text(encoding="utf-8")   # 보컬 코치 — 옆 창은 고치기 전용, 연습 이야기는 곡 화면 같이 하기 칸   # 운동 자세 — 오늘 운동·최근 세트 판정을 같이 하기 칸에
CW_BRAINY = "\n" + (root / "src" / "cw-brainy.js").read_text(encoding="utf-8")   # 콘텐츠 관제 — 지금 연 채널·편의 팀 폴더로 · 점검·예약을 Brainy 에게
PL_BRAINY = "\n" + (root / "src" / "pl-brainy.js").read_text(encoding="utf-8")   # 기억의 궁전 — 지금 궁전·면·매개 단어를 Brainy 에게   # 전체 현황 — 받는 사람·엔진 단추와 모든 앱 현황을 Brainy 에게

# ═════════════════════════ 맥 단축키 ═════════════════════════
load("shortcuts.html")
include()
SC_CSS = ""
emit("shortcuts", "맥 단축키 핸드북", "맥 단축키", ("#f8f9fa", "#181a1f"),
     "--g-bg:var(--bg);--g-fg:var(--fg);--g-mut:var(--dim);--g-card:var(--surface);--g-line:var(--rule);--g-acc:var(--accent);--g-acc-ink:var(--bg);--g-warn:var(--accent);--g-ok:var(--ok)",
     '<link rel="apple-touch-icon" href="sc-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="sc-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="sc-icon-64.png">',
     app_js("shortcuts", 'colls: ["sc.data", "sc.marks", "additions", "requests", "sc.creq", "bchat"]'),
     '{"id":"/brainy-today/shortcuts/","name":"맥 단축키 핸드북","short_name":"맥 단축키","start_url":"./","scope":"./","display":"standalone","background_color":"#121317","theme_color":"#181a1f","icons":[{"src":"sc-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"sc-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}', SC_CSS, SC_BRAINY + BRAINY_CHAT)

# ═════════════════════════ 체화 단어장 ═════════════════════════
load("vocab.html")
include()
emit("vocab", "복습 시험", "복습 시험", ("#EEF1F0", "#0F1314"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--accent);--g-ok:var(--l4)",
     '<link rel="apple-touch-icon" href="vo-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="vo-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="vo-icon-64.png">',
     app_js("vocab", 'colls: ["vo.data", "vo.in", "vo.marks", "progress", "ctx", "pl.edit", "bchat"]'),
     '{"id":"/brainy-today/vocab/","name":"복습 시험","short_name":"복습 시험","start_url":"./","scope":"./","display":"standalone","background_color":"#0F1314","theme_color":"#0F1314","icons":[{"src":"vo-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"vo-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}', "", VO_BRAINY + BRAINY_CHAT)

# ═════════════════════════ 러닝 노트 (옛 기억의 궁전 · 2026-12-05 동욱 「러닝 노트라 해줘」) ═════════════════════════
# 체화 탭 · 오늘 떠올리기 = pl-learn.js — pl.data/learn 읽기 · pl.edit review(채점) → 맥 learn_app.py 가 볼트 체화·학습 로그 「복습:」 줄에.
# 체화 단어장 「궁전」 탭·발음매개·암기 사진을 따로 뗀 앱 (2026-11-28 동욱 「매개법 단어가 드러나고, 장면소를 내가 기록해서 이어지게, 사진·그림 생성도」).
# 읽는 건 vo.data/palace · vo.data/main · pl.data/img · progress · cmd(from palace), 쓰는 건 pl.edit · pl.up · pl.gen · progress mnem · cmd — 맥 palace_app.py 가 볼트에 넣는다. 아이콘은 palace/ 에 그대로 둔다.
# 교과서 표시(★ 즐겨찾기 · ✓ 이미 앎)는 pl.mark/<체화 페이지> — 앱만 읽고 쓴다(pl-book.js · 2026-12-18).
load("palace.html")
include()
emit("palace", "러닝 노트", "러닝 노트", ("#F3F1EC", "#121116"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--warn);--g-ok:var(--ok)",
     '<link rel="apple-touch-icon" href="pl-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="pl-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="pl-icon-64.png">',
     app_js("palace", 'colls: ["vo.data", "pl.data", "pl.edit", "pl.gen", "pl.mark", "progress", "cmd", "bchat"], only: {cmd: {from: "palace"}}'),
     '{"id":"/brainy-today/palace/","name":"러닝 노트","short_name":"러닝 노트","start_url":"./","scope":"./","display":"standalone","background_color":"#F3F1EC","theme_color":"#F3F1EC","icons":[{"src":"pl-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"pl-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", PL_BRAINY + BRAINY_CHAT)

# ═════════════════════════ 강의 실습 ═════════════════════════
# 강의 지도(볼트 33_카드 「C-<강의> 수강·실습 분류」)·학습 노트·지금 태스크를 보며 Brainy와 한 칸씩 실습 (2026-11-24 동욱).
# 데이터 cr.data/main 은 볼트 → 맥 동기화(course_app.py)가 올리고, 앱이 쓰는 건 cr.memo(칸마다 메모 문서 하나)뿐. 아이콘은 course/ 에 그대로 둔다.
load("course.html")
include()
emit("course", "강의 실습", "강의 실습", ("#F1F1F6", "#101117"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--s-sim);--g-ok:var(--s-done)",
     '<link rel="apple-touch-icon" href="cr-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="cr-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="cr-icon-64.png">',
     app_js("course", 'colls: ["cr.data", "vo.in", "cr.memo", "cr.study", "cr.tog", "cr.talk", "taskwork", "bchat", "tb.page", "tb.req", "px.edit"], only: {"tb.page": {app: "course"}, "tb.req": {app: "course"}, "px.edit": {app: "course"}}, px: {pos: true}'),
     '{"id":"/brainy-today/course/","name":"강의 실습","short_name":"강의 실습","start_url":"./","scope":"./","display":"standalone","background_color":"#F1F1F6","theme_color":"#F1F1F6","icons":[{"src":"cr-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"cr-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", CR_BRAINY + BRAINY_CHAT)

# ═════════════════════════ 광고 실습 ═════════════════════════
# 염소(진액)·이벤트랩 × 네이버·메타·구글 광고를 배우며 동시에 집행하는 계획과 진행판 (2026-11-24 동욱 — claude.ai 아티팩트에서 옮김, 볼트 태스크와 같이 움직이게).
# 데이터 ad.data/main 은 볼트 → 맥 동기화(ad_app.py)가 올린다. 앱이 쓰는 건 taskwork/ad-<번호>(상태·체크·기록 한 줄)뿐 — 맥의 task_sync.py 가 태스크 노트에 넣는다. 아이콘은 ad/ 에 그대로 둔다.
load("ad.html")
include()
emit("ad", "광고 실습", "광고 실습", ("#f4f6f2", "#141814"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--doing);--g-ok:var(--ok)",
     '<link rel="apple-touch-icon" href="ad-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="ad-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="ad-icon-64.png">',
     app_js("ad", 'colls: ["ad.data", "vo.in", "ad.talk", "taskwork", "bchat", "tb.page", "tb.req", "px.edit"], only: {"tb.page": {app: "ad"}, "tb.req": {app: "ad"}, "px.edit": {app: "ad"}}, px: {pos: true}'),   # px.pos — 읽던 위치 기억(pick-rewrite.js)은 이 두 앱만
     '{"id":"/brainy-today/ad/","name":"광고 실습","short_name":"광고 실습","start_url":"./","scope":"./","display":"standalone","background_color":"#f4f6f2","theme_color":"#f4f6f2","icons":[{"src":"ad-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"ad-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", AD_BRAINY + BRAINY_CHAT)

# ═════════════════════════ AI 실습 ═════════════════════════
# 매주 AI를 실제 일에 써 보고 만들어 둔 스킬을 익힌다 (2027-01-02 동욱 「광고 실습앱과 같은 방식으로 ai실습 앱」). 틀은 광고 · 강의 실습과 같은 공통 부품.
# 데이터 ai.data/main 은 볼트 → 맥 동기화(ai_app.py)가 올린다. 앱이 쓰는 건 taskwork/ai-<과>(상태·체크 → task_sync.py 가 노트에)와 ai.talk(대화)뿐. 아이콘은 ai/ 에 그대로 둔다.
load("ai.html")
include()
emit("ai", "AI 실습", "AI 실습", ("#f8f5f6", "#191517"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--doing);--g-ok:var(--ok)",
     '<link rel="apple-touch-icon" href="ai-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="ai-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="ai-icon-64.png">',
     app_js("ai", 'colls: ["ai.data", "vo.in", "ai.talk", "taskwork", "bchat", "tb.page", "tb.req", "tb.edit", "px.edit"], only: {"tb.page": {app: "ai"}, "tb.req": {app: "ai"}, "tb.edit": {app: "ai"}, "px.edit": {app: "ai"}}'),
     '{"id":"/brainy-today/ai/","name":"AI 실습","short_name":"AI 실습","start_url":"./","scope":"./","display":"standalone","background_color":"#f8f5f6","theme_color":"#f8f5f6","icons":[{"src":"ai-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"ai-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", AI_BRAINY + BRAINY_CHAT)

# ═════════════════════════ 프로젝트 작업실 ═════════════════════════
# 볼트 3_Action 프로젝트·태스크를 보고 태스크마다 본문 「같이 하기」 칸에서 맥의 Brainy와 일을 진척 (2026-12-09 동욱 「광고 실습앱처럼 내 프로젝트와 태스크들을 너와함께하는 앱」).
# 데이터 pw.data/main 은 볼트 → 맥 동기화(pw_app.py)가 올린다. 앱이 쓰는 건 taskwork/pw-<key>(상태·체크·기록 → task_sync.py 가 노트에)와 pw.talk(대화)뿐. 아이콘은 pw/ 에 그대로 둔다.
load("pw.html")
include()
emit("pw", "프로젝트 작업실", "작업실", ("#f3f4f8", "#12131b"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--doing);--g-ok:var(--ok)",
     '<link rel="apple-touch-icon" href="pw-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="pw-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="pw-icon-64.png">',
     app_js("pw", 'colls: ["pw.data", "pw.talk", "taskwork", "bchat", "tb.page", "tb.req", "tb.edit"], only: {"tb.page": {app: "pw"}, "tb.req": {app: "pw"}, "tb.edit": {app: "pw"}}'),   # 📘 교과서 한 장(pw-book.js) — 참고서 문서 중 이 앱 것만
     '{"id":"/brainy-today/pw/","name":"프로젝트 작업실","short_name":"작업실","start_url":"./","scope":"./","display":"standalone","background_color":"#f3f4f8","theme_color":"#f3f4f8","icons":[{"src":"pw-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"pw-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", PW_BRAINY + BRAINY_CHAT, post=pw_head)

# ═════════════════════════ 광고 한눈에 ═════════════════════════
# 모든 브랜드 × 네이버·메타·구글 광고를 한 화면에서 파악하고 조율한다 (2026-11-28 동욱 「강의 실습 앱을 기반해서 … 간략하지만 정확히」 — 틀은 강의 실습과 같다).
# 데이터 ah.data/main 은 맥 동기화(adhub_app.py)가 볼트 「광고 한눈에.json」 + 네이버 검색광고·스토어 API로 올린다. 광고 태스크는 ad.data/main 을 같이 읽는다. 앱이 쓰는 건 ah.req(조율 요청)뿐 — 맥이 limits 안에서 네이버에 적용. 아이콘은 ads/ 에 그대로 둔다.
load("ads.html")
include()
emit("ads", "광고 한눈에", "광고 한눈에", ("#F1F3F2", "#0F1413"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--s-stop);--g-ok:var(--s-run)",
     '<link rel="apple-touch-icon" href="ah-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="ah-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="ah-icon-64.png">',
     app_js("ads", 'colls: ["ah.data", "ah.req", "ad.data", "ad.talk", "bchat"]'),
     '{"id":"/brainy-today/ads/","name":"광고 한눈에","short_name":"광고 한눈에","start_url":"./","scope":"./","display":"standalone","background_color":"#F1F3F2","theme_color":"#F1F3F2","icons":[{"src":"ah-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"ah-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", ADS_BRAINY + BRAINY_CHAT)

# ═════════════════════════ 전체 현황 ═════════════════════════
# 내가 직접 쓰는 비즈니스·학습 앱의 현황을 한 화면에서 보고 Brainy·팀 에이전트와 바로 이야기한다 (2026-11-28 동욱 — 틀은 광고 한눈에와 같다).
# 데이터 hub.data/main 은 맥 동기화(hub_app.py)가 볼트 「전체 현황.json」(넣을 앱·에이전트·엔진) + 각 앱 문서 요약으로 올린다. 앱은 아무것도 쓰지 않는다.
# 대화는 맥으로만(본계정) — 받는 사람(agent)·엔진(engine: claude·gpt·gemini)을 hub-brainy.js 의 mode() 가 실어 보낸다. 아이콘은 hub/ 에 그대로 둔다.
load("hub.html")
include()
emit("hub", "전체 현황", "전체 현황", ("#F2F2F5", "#101116"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--s-bad);--g-ok:var(--s-ok)",
     '<link rel="apple-touch-icon" href="hb-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="hb-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="hb-icon-64.png">',
     app_js("hub", 'colls: ["hub.data", "bchat"]'),
     '{"id":"/brainy-today/hub/","name":"전체 현황","short_name":"전체 현황","start_url":"./","scope":"./","display":"standalone","background_color":"#F2F2F5","theme_color":"#F2F2F5","icons":[{"src":"hb-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"hb-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", HUB_BRAINY + BRAINY_CHAT)

# ═════════════════════════ L3 관제 ═════════════════════════
# 2026-12-23 — 기존 관제 앱이 있는 L3 는 빼고, 없는 L3 만 새 관제 자리로.
# 채널운영 · 광고운영은 기존 관제(콘텐츠 관제 · 광고 한눈에)를 그대로 쓰고, 이 앱은 사업 운영(#biz) · 학습(#learn) · 관계 성장(#rel)을 맡는다.
# 재료는 snapshot/main(맥 dash_sync.py — 볼트 L3 · 허브 미션 · 열린 태스크) 하나, 읽기 전용. 규칙은 홈과 같은 home-l3.js · home-mission.js.
# 공개 대비 — 조립 결과에서 실명 · 사용자 말 인용을 뺀다. 공통 파일(브라우저 공통 · Brainy 대화창 · home-l3/mission 등)은 그대로 두고
# 이 앱의 조립 결과에만 적용한다. 다른 앱 출력은 바뀌지 않는다. 시험: tests/l3/run.mjs 「공개 대비」.
# 이름은 원본에 따로 적지 않고, 이름이 조립 결과로 들어오는 공통 대화창(src/brainy-chat.js)의 인사 「<이름> 님, 무엇을 도와드릴까요?」에서 읽는다.
# 지우고 남은 괄호 · 「·」 정리는 지운 자리에서만 한다 — 페이지 전체의 공백 · 기호는 건드리지 않는다.
_PUB = re.search(r'"([^"\s]+) 님, 무엇을 도와드릴까요', BRAINY_CHAT)
_PUB_NAME = _PUB.group(1) if _PUB else ""
if not _PUB_NAME:
    print("⚠ L3 관제 public_scrub: brainy-chat.js 인사에서 이름을 못 찾음 — 조립 결과를 손질하지 않음 (tests/l3/run.mjs 「공개 대비」가 잡는다)")
def public_scrub(page):
    if not _PUB_NAME:
        return page
    n, q = re.escape(_PUB_NAME), r"「[^」\n]*」(?:\s*→\s*「[^」\n]*」)*"   # q = 그 말 인용(→ 로 이어진 것까지)
    page = re.sub(r"\([ \t]*" + n + r"\s*" + q + r"[ \t]*(?:·[ \t]*)?", "(", page)   # (이름 「말」 · 나머지) → (나머지)
    page = re.sub(r"[ \t]*·[ \t]*" + n + r"\s*" + q + r"(?=[ \t]*\))", "", page)     # (… · 이름 「말」) → (…)
    page = re.sub(r"[ \t]*" + n + r"\s*" + q, "", page)                                 # 그 밖의 이름 + 말 인용
    page = re.sub(r"(\d{4}-\d{2}-\d{2})\s+" + n + r"(?=[:)\s])", r"\1", page)          # (날짜 이름) → (날짜)
    m = _PUB_NAME
    for a, b in ((m + " 님, ", ""), (m + "에게", "사용자에게"), (m + "이 ", "사용자가 "), (m + "은 ", "사용자는 "), (m + "과 ", "사용자와 "),
                 (m + "을 ", "사용자를 "), (m + "의 ", "사용자의 "), (m, "사용자")):
        page = page.replace(a, b)
    return page

load("l3.html")
include()
emit("l3", "L3 관제", "L3 관제", ("#F3F2EE", "#121412"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--s-bad);--g-ok:var(--s-ok)",
     '<link rel="apple-touch-icon" href="l3-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="l3-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="l3-icon-64.png">',
     app_js("desk", 'colls: ["snapshot", "bchat"]'),
     '{"id":"/brainy-today/l3/","name":"L3 관제","short_name":"L3 관제","start_url":"./","scope":"./","display":"standalone","background_color":"#F3F2EE","theme_color":"#F3F2EE","icons":[{"src":"l3-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"l3-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", L3_BRAINY + BRAINY_CHAT, post=public_scrub)

# ═════════════════════════ 마케팅 현황 → 콘텐츠 관제 ═════════════════════════
# 2026-12-18 동욱 「마케팅 관제와 마케팅 형황앱은 사실 한앱인거같아 통합시켜」 — 전체 팀 요약 · 채널마다 · 편 화면 표를 콘텐츠 관제에 합쳤다.
# 옛 주소 /brainy-today/mk/ 는 넘기기만 한다 — 옛 해시를 그대로 지킨다: #now → 내 차례(맨 위 「전체 채널 한눈에」) · #works → 전체 팀 편 목록 · #ch → 전체 팀 채널과 게시 · #w/<팀>/<편>/<관문> → 그 편(관제가 팀 id 를 채널로 바꿈).
# meta refresh 는 <noscript> 안에만 — 스크립트가 해시를 붙여 넘기는 것과 다투지 않게(스크립트가 꺼진 때만 쓰인다).
# 아이콘 · manifest 는 설치해 둔 옛 앱 창이 열리게 mk/ 에 그대로 둔다. 맥 mk_app.py 는 mk.req(관제의 확인 · 이어서 진행 · 고치기)를 계속 적용한다.
(root / "mk" / "index.html").write_text('''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>마케팅 현황 — 콘텐츠 관제로 합쳤어요</title>
<script>(function () { var h = location.hash || "", keep = { "#now": 1, "#works": 1, "#ch": 1 }; location.replace("../cw/" + ((keep[h] || h.indexOf("#w/") === 0) ? h : "")); })();</script>
<noscript><meta http-equiv="refresh" content="0; url=../cw/"></noscript></head>
<body style="font-family:-apple-system,sans-serif;padding:24px"><p>마케팅 현황은 콘텐츠 관제로 합쳤어요 → <a href="../cw/">콘텐츠 관제 열기</a></p></body></html>
''', encoding="utf-8")
(root / "mk" / "version.txt").write_text("moved-to-cw\n", encoding="utf-8")   # 열려 있던 옛 화면이 판이 바뀐 줄 알고 새로 고쳐 → 위 넘김을 받는다

# ═════════════════════════ 콘텐츠 관제 ═════════════════════════
# 채널마다 콘텐츠가 기획 → 관문 ①~④ → 게시까지 단계별 🤖 자동 · 🔍 검수 · ✋ 내 확인을 정밀하게 보고 점검한다 (2026-12-04 동욱 「정밀하게 체크하고 파악할 앱」 ·
# 「시스템과 항상 동기화되서 최신화」). 데이터 cw.data/main 은 맥 동기화(볼트 .claude/scripts/cw_app.py)가 10초마다 시스템을 보고 바뀌면 바로 올린다.
# 앱이 쓰는 건 관문 확인·이어서 진행 요청 mk.req 하나(맥 mk_app.py 가 적용, 2026-12-04 「1~5 전부 해」). 아이콘은 cw/ 에 그대로 둔다.
# 2026-12-18 마케팅 현황을 합침 — 내 차례 맨 위 「전체 채널 한눈에」 · 편 목록 「채널마다」 · 전체 팀 편 목록(#works) · 채널과 게시(#ch) · 편 자세히의 게시 직전 · 게시 기록 표.
load("cw.html")
include()
emit("cw", "콘텐츠 관제", "콘텐츠 관제", ("#F1F5F4", "#0E1513"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--c-bad);--g-ok:var(--w-post)",
     '<link rel="apple-touch-icon" href="cw-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="cw-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="cw-icon-64.png">',
     app_js("cw", 'colls: ["cw.data", "cw.talk", "mk.req", "bchat"]'),
     '{"id":"/brainy-today/cw/","name":"콘텐츠 관제","short_name":"콘텐츠 관제","start_url":"./","scope":"./","display":"standalone","background_color":"#F1F5F4","theme_color":"#F1F5F4","icons":[{"src":"cw-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"cw-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", CW_BRAINY + BRAINY_CHAT)

# ═════════════════════════ 운동 자세 ═════════════════════════
# 오늘 할 운동·세트·횟수를 정하고, 자세를 골라 카메라(옆모습)로 매 반복 맨 아래 자세를 위키 기준과 견준다 (2026-12-05 동욱 「내가 오늘 어떤 운동을 할지. 횟수등을 체크하고
# 어떤 자세로 할지를 영상으로 피드백 받을 수 있는 어플」). 데이터 ps.data/main 은 맥 동기화(볼트 .claude/scripts/pose_app.py)가 위키 신체 운동 페이지에서 올린다.
# 앱이 쓰는 건 ps.plan(오늘) · ps.log(세트 판정 — 맥이 볼트에 적는다) · ps.talk(같이 하기). 카메라 영상은 기기 밖으로 안 나간다. 아이콘은 pose/ 에 그대로 둔다.
load("pose.html")
include()
emit("pose", "운동 자세", "운동 자세", ("#F5F2EE", "#14110F"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--bad);--g-ok:var(--ok)",
     '<link rel="apple-touch-icon" href="ps-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="ps-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="ps-icon-64.png">',
     app_js("pose", 'colls: ["ps.data", "ps.plan", "ps.pref", "ps.log", "ps.talk", "bchat"]'),
     '{"id":"/brainy-today/pose/","name":"운동 자세","short_name":"운동 자세","start_url":"./","scope":"./","display":"standalone","background_color":"#F5F2EE","theme_color":"#F5F2EE","icons":[{"src":"ps-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"ps-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", PS_BRAINY + BRAINY_CHAT)

# ═════════════════════════ 보컬 코치 ═════════════════════════
# 곡을 넣고(악보 사진 → 맥 Claude 초안 → 헷갈린 음만 확인) 소절 · 연습 포인트를 달고, MR 을 들으며 부르면(전체 · 소절 반복) 브라우저 안에서 마디마다
# 음정 · 박자 · 포인트를 재고, 맥 Claude 가 잰 숫자로 「바꿀 한 가지」 → 다시 → 기록에서 전후 비교 (2026-12-19 1단계 — 프로젝트/보컬 코치).
# 앱이 쓰는 건 vc.song(곡) · vc.take(녹음 판정 · 피드백) · vc.pref(지연 · 여유) · vc.talk(같이 하기). 소리 · 악보 사진은 그 기기 IndexedDB 만(2단계 Storage 전). 아이콘은 vocal/ 에 그대로 둔다.
load("vocal.html")
include()
emit("vocal", "보컬 코치", "보컬 코치", ("#F6F6F5", "#111213"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--bad);--g-ok:var(--ok)",
     '<link rel="apple-touch-icon" href="vc-icon-180.png?v=voice3">\n<link rel="icon" type="image/png" sizes="192x192" href="vc-icon-192.png?v=voice3">\n<link rel="icon" type="image/png" sizes="64x64" href="vc-icon-64.png?v=voice3">',
     app_js("vocal", 'colls: ["vc.song", "vc.take", "vc.pref", "vc.talk", "bchat"]'),
     '{"id":"/brainy-today/vocal/","name":"보컬 코치","short_name":"보컬 코치","start_url":"./","scope":"./","display":"standalone","background_color":"#F6F6F5","theme_color":"#F6F6F5","icons":[{"src":"vc-icon-192.png?v=voice3","sizes":"192x192","type":"image/png"},{"src":"vc-icon-512.png?v=voice3","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", VC_BRAINY + BRAINY_CHAT)

# ═════════════════════════ 큰바위 훈련기 ═════════════════════════
# 기술 하나를 예시로 배우고 → 내 말로 답하고 → 코치 피드백(7칸) → 한 가지 바꿔 다시 → 작은 실전 → 세 질문 복기 (2026-12-14 — 훈련 앱 분류의 틀).
# 데이터 br.data/main(2판) · br.data/v3 · br.data/book(3판 — 영역 · 방향 · 위키 · 응용 · 이야기 · 교과서)은 맥 동기화(볼트 .claude/scripts/bigrock_app.py · bigrock_v3.py)가 볼트 JSON 에서 올린다. 앱이 쓰는 건 br.sess · br.real · br.sim · br.body · br.pref · br.play · br.story · br.voice · br.week · br.fav · br.mock(7판 모의고사) · br.log · br.talk. 아이콘은 bigrock/ 에 그대로 둔다.
load("bigrock.html")
include()
emit("bigrock", "큰바위 훈련기", "큰바위", ("#FAF6EE", "#1B1916"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--warn);--g-ok:var(--ok)",
     '<link rel="apple-touch-icon" href="br-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="br-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="br-icon-64.png">',
     app_js("bigrock", 'colls: ["br.data", "br.sess", "br.real", "br.sim", "br.body", "br.pref", "br.play", "br.story", "br.voice", "br.week", "br.fav", "br.mock", "br.mind", "br.talk", "br.d10", "br.st10", "bchat"]'),
     '{"id":"/brainy-today/bigrock/","name":"큰바위 훈련기","short_name":"큰바위","start_url":"./","scope":"./","display":"standalone","background_color":"#FAF6EE","theme_color":"#FAF6EE","icons":[{"src":"br-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"br-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", BR_BRAINY + BRAINY_CHAT)

# ═════════════════════════ 내 노트함 ═════════════════════════
# 오늘 읽은 대화 · 들어온 글을 한 곳에서 읽고, 다시 읽을 것만 간격 맞춰 다시 보고, 필요한 줄을 네 곳으로 보낸다 (2026-12-19 · 시안 B 「목록과 읽기 두 칸」).
# 데이터 nb.data/main · nb.state/main · nb.body/<id> 는 맥 동기화(볼트 .claude/scripts/notes_app.py)가 올린다. 앱이 쓰는 건 nb.req 하나. 아이콘은 notes/ 에 그대로 둔다.
load("notes.html")
include()
emit("notes", "내 노트함", "내 노트함", ("#F4F2ED", "#171614"),
     "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--warn);--g-ok:var(--ok)",
     '<link rel="apple-touch-icon" href="nb-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="nb-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="nb-icon-64.png">',
     app_js("notes", 'colls: ["nb.data", "nb.state", "nb.req", "bchat"]'),
     '{"id":"/brainy-today/notes/","name":"내 노트함","short_name":"내 노트함","start_url":"./","scope":"./","display":"standalone","background_color":"#F4F2ED","theme_color":"#F4F2ED","icons":[{"src":"nb-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"nb-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
     "", NB_BRAINY + BRAINY_CHAT)

# ═════════════════════════ 콘텐츠 기획 ═════════════════════════
# 브랜드 → 키워드 → 콘텐츠 → 대본 (편집 믹서 바로 앞 단계). 조종판 — 실행은 맥의 Claude(콘텐츠 스킬 셋).
# 2026-11-17 동욱: 맥에 앱으로 설치한 Brainy 홈(옛 범위 /brainy-today/)에 섞여 열려서 따로 웹앱으로 — 주소는 /content-plan/ (저장소 duchoi1011-wq/content-plan).
# 원본은 여기 src/ 그대로이고, 조립한 결과만 옆 저장소 ../content-plan 에 쓴다 (받침 shim.js · 아이콘도 같이 복사). 그 저장소가 없으면(GitHub Actions 등) 콘텐츠 기획은 건너뛴다.
# 옛 주소 /brainy-today/content/ 는 새 주소로 넘기기만 한다.
CP = root.parent / "content-plan"
if (CP / ".git").exists():
    load("content.html")
    include()
    emit(CP, "콘텐츠 기획", "콘텐츠 기획", ("#F7F6F2", "#F7F6F2"),
         "--g-bg:var(--bg);--g-fg:var(--ink);--g-mut:var(--muted);--g-card:var(--surface);--g-line:var(--line);--g-acc:var(--accent);--g-acc-ink:var(--accent-ink);--g-warn:var(--accent);--g-ok:var(--ok)",
         '<link rel="apple-touch-icon" href="ct-icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="ct-icon-192.png">\n<link rel="icon" type="image/png" sizes="64x64" href="ct-icon-64.png">',
         app_js("content", 'colls: ["ct.data", "ct.set", "cmd", "bchat"]'),
         '{"id":"/content-plan/","name":"콘텐츠 기획","short_name":"콘텐츠 기획","start_url":"./","scope":"./","display":"standalone","background_color":"#F7F6F2","theme_color":"#F7F6F2","icons":[{"src":"ct-icon-192.png","sizes":"192x192","type":"image/png"},{"src":"ct-icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]}',
         tail=CT_BRAINY + BRAINY_CHAT, up="")
    import shutil
    shutil.copyfile(root / "shim.js", CP / "shim.js")
    shutil.copyfile(root / "src" / "video-host.html", CP / "video-host.html")   # 화면 속 화면 받침(video-float.js) — 앱과 같은 폴더
    for f in ("ct-icon-180.png", "ct-icon-192.png", "ct-icon-512.png", "ct-icon-64.png", "ct-icon.svg"):
        shutil.copyfile(root / "src" / f, CP / f)
else:
    print("콘텐츠 기획 건너뜀 — 옆에 content-plan 저장소가 없음")
(root / "content").mkdir(exist_ok=True)
(root / "content" / "index.html").write_text('''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>콘텐츠 기획 — 주소가 바뀌었어요</title>
<script>location.replace("/content-plan/" + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0; url=/content-plan/"></head>
<body><p>콘텐츠 기획은 새 주소로 옮겼어요 → <a href="/content-plan/">/content-plan/</a></p></body></html>
''', encoding="utf-8")
(root / "content" / "version.txt").write_text("moved-to-content-plan\n", encoding="utf-8")   # 열려 있던 옛 화면이 판이 바뀐 줄 알고 새로 고쳐 → 위 넘김을 받는다

# ═════════════════════════ 옛 주소 /brainy-today/ → home/ ═════════════════════════
# 예전엔 Brainy 홈이 맨 위 주소에 있어서 그 앱 범위가 단축키·단어장까지 덮었다 (같은 앱 창으로 열림).
# 이제 앱마다 home/ · shortcuts/ · vocab/ · course/ · ad/ · ads/ 로 나란히 서고, 맨 위 주소는 home/ 으로 넘기기만 한다.
redirect = """<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Brainy 홈</title><meta http-equiv="refresh" content="0; url=home/">
<script>location.replace("home/" + location.search + location.hash);</script></head>
<body style="font-family:-apple-system,sans-serif;padding:24px">
<p><a href="home/">Brainy 홈</a> · <a href="shortcuts/">맥 단축키</a> · <a href="vocab/">복습 시험</a> · <a href="course/">강의 실습</a> · <a href="ad/">광고 실습</a> · <a href="ads/">광고 한눈에</a> · <a href="hub/">전체 현황</a> · <a href="palace/">러닝 노트</a> · <a href="/content-plan/">콘텐츠 기획</a></p></body></html>
"""
(root / "index.html").write_text(redirect, encoding="utf-8")
# 화면 속 화면 받침(video-float.js) — 홈 · 운동 자세가 "../video-host.html" 로 연다(같은 출처라야 YouTube가 퍼가기를 허락)
(root / "video-host.html").write_text((root / "src" / "video-host.html").read_text(encoding="utf-8"), encoding="utf-8")
# 열려 있던 옛 화면이 version.txt 를 보고 스스로 새로 고치면 → 이 넘김 페이지 → home/
(root / "version.txt").write_text(hashlib.sha1(redirect.encode()).hexdigest()[:10] + "\n", encoding="utf-8")
print("index.html → home/ 넘김")

# ═════════════════════════ 덧대기 알림 ═════════════════════════
# 2026-11-12 덧대기를 모두 원본(src)에 합쳤다 — 이제 0개가 기준. patch() 를 쓰면 빌드 끝에 알려 준다 (멈추진 않는다).
if PATCH_N:
    print("⚠ 덧대기 " + ", ".join(f"{k} {v}개" for k, v in PATCH_N.items()) + " — 원본(src)에 직접 합칠 수 있는지 먼저 보세요")

flush()
# ═════════════════════════ 앱 버전 기록 (2026-12-29) ═════════════════════════
# versions/index.html · versions/history.json 만 쓴다(내용이 바뀔 때만). Git HEAD 에 저장된 */version.txt 이력 기준 — 커밋 전 빌드는 쌓지 않는다.
# 변경 설명은 tools/app_versions_notes.json {"앱": {"판": "설명"}} 에 승인된 글만. 없으면 기본 문구.
import importlib.util as _ilu
_spec = _ilu.spec_from_file_location("app_versions", root / "tools" / "app_versions.py")
_av = _ilu.module_from_spec(_spec)
_spec.loader.exec_module(_av)
_av.main(root)
