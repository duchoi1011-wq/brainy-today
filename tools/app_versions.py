#!/usr/bin/env python3
"""앱 버전 기록 (2026-12-29) — 활성 앱의 */version.txt 이력을 versions/ 에 앱별로 쌓는다.

- 기록 근거는 Git HEAD 에 저장된(커밋된) version.txt 이력뿐이다. 커밋 전 중간 빌드는 영구 기록에 들어가지 않는다.
- 기존 기록(versions/history.json)은 지우거나 덮지 않는다. 새 판만 뒤에 붙인다(같은 판·날짜는 한 번만).
- git 이 없거나 얕은 복제(shallow)라도 기존 기록은 그대로 남는다.
- 커밋 메시지·작성자·경로는 읽지도 싣지도 않는다. 변경 설명은 tools/app_versions_notes.json(사람이 승인해 적은 글) 또는 기본 문구.
- versions/index.html · versions/history.json 두 파일만, 내용이 바뀔 때만 쓴다. 앱 화면·version.txt 는 건드리지 않는다.
"""
import html
import json
import pathlib
import re
import subprocess

NAMES = {
    "home": "Brainy 홈", "shortcuts": "맥 단축키", "vocab": "복습 시험", "course": "강의 실습",
    "ad": "광고 실습", "ai": "AI 실습", "pw": "프로젝트 작업실", "ads": "광고 한눈에", "hub": "전체 현황",
    "l3": "L3 관제", "cw": "콘텐츠 관제", "palace": "러닝 노트", "vocal": "보컬 코치",
    "bigrock": "큰바위 훈련기", "notes": "내 노트함", "pose": "운동 자세",
}
DEFAULT_NOTE = "별도 변경 설명 없음"
FIRST_NOTE = "처음 기록한 판"
OUT = "versions"
NOTES_FILE = "tools/app_versions_notes.json"
SHOW_MAX = 20                       # 앱마다 화면에 보이는 지난 판 수 (기록 파일엔 전부 남음)
VER_RE = re.compile(r"^[0-9a-f]{6,40}$")
APP_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,39}$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
UNSAFE_NOTE = re.compile(r"[<>`]|/[U]sers/|~/|[A-Za-z]:\\|https?://|@[\w.-]+\.\w|\b(?:sk|ghp|eyJ)[\w-]{8,}")


def active_apps(root):
    """저장소 바로 아래 폴더 중 version.txt 가 있고 moved-to- 가 아닌 것 (이름순)."""
    apps = {}
    for f in sorted(pathlib.Path(root).glob("*/version.txt")):
        app = f.parent.name
        if app == OUT or not APP_RE.match(app):
            continue
        v = f.read_text(encoding="utf-8").strip()
        if v.startswith("moved-to-") or not VER_RE.match(v):
            continue
        apps[app] = v
    return apps


def _git(root, *args):
    r = subprocess.run(["git", "-C", str(root), "-c", "core.quotepath=off", *args],
                       capture_output=True, text=True, encoding="utf-8", timeout=60)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.strip()[:200])
    return r.stdout


def git_ready(root):
    """root 가 바로 그 git 저장소의 맨 위이고 HEAD 가 있을 때만 True — 감싼 다른 저장소는 읽지 않는다."""
    try:
        top = _git(root, "rev-parse", "--show-toplevel").strip()
        _git(root, "rev-parse", "--verify", "-q", "HEAD")
    except (OSError, RuntimeError, subprocess.SubprocessError):
        return False
    return pathlib.Path(top).resolve() == pathlib.Path(root).resolve()


def git_history(root, app):
    """HEAD 에 커밋된 app/version.txt 의 판 변화 [(판, 날짜)] — 오래된 것부터. 커밋 메시지는 읽지 않는다."""
    out = _git(root, "log", "--reverse", "--no-color", "--no-renames", "--format=@@%cs", "-p", "-U0",
               "HEAD", "--", f"{app}/version.txt")
    seq, date = [], None
    for line in out.splitlines():
        if line.startswith("@@") and DATE_RE.match(line[2:].strip()):
            date = line[2:].strip()
        elif line.startswith("+") and not line.startswith("+++") and date:
            v = line[1:].strip()
            if VER_RE.match(v) and (not seq or seq[-1][0] != v):
                seq.append((v, date))
    return seq


def merge(existing, found):
    """날짜가 바뀐 과거 판은 건너뛰고 마지막 기록 이후의 변화만 붙인다. 이전 판으로 복구한 경우도 보존한다."""
    out = [dict(e) for e in existing]
    if out and found:
        anchor = out[-1]["version"]
        i = next((i for i in range(len(found)-1, -1, -1) if found[i][0] == anchor), None)
        # 이력이 잘린 사본에서는 확인 가능한 현재 판만 추가한다.
        found = found[i+1:] if i is not None else found[-1:]
    for v, d in found:
        if out and out[-1]["version"] == v:
            continue
        out.append({"version": v, "date": d, "prev": out[-1]["version"] if out else None})
    return out


def load_json(path, fallback):
    try:
        data = json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
        return data if isinstance(data, type(fallback)) else fallback
    except (OSError, ValueError):
        return fallback


def safe_note(text):
    """승인된 설명만 쓴다 — 짧은 일반 글. 경로·주소·메일·키 모양·꺾쇠가 있으면 버린다."""
    if not isinstance(text, str):
        return None
    t = " ".join(text.split())[:80]
    return t if t and not UNSAFE_NOTE.search(t) else None


def build_ledger(root, apps, old):
    ledger = {"apps": {k: list(v) for k, v in (old.get("apps") or {}).items() if isinstance(v, list)}}
    use_git = git_ready(root)
    for app in apps:
        found = []
        if use_git:
            try:
                found = git_history(root, app)
            except (OSError, RuntimeError, subprocess.SubprocessError):
                found = []
        ledger["apps"][app] = merge(ledger["apps"].get(app, []), found)
    ledger["apps"] = dict(sorted(ledger["apps"].items()))
    return ledger


def _e(s):
    return html.escape(str(s), quote=True)


def render(apps, ledger, notes):
    def note(app, entry):
        n = safe_note((notes.get(app) or {}).get(entry["version"])) if isinstance(notes.get(app), dict) else None
        return n or (DEFAULT_NOTE if entry.get("prev") else FIRST_NOTE)

    cards, chips, last = [], [], ""
    for app in sorted(apps, key=lambda a: (NAMES.get(a, a))):
        name = NAMES.get(app, app)
        hist = ledger["apps"].get(app, [])
        cur = apps[app]
        chips.append(f'<a href="#{_e(app)}">{_e(name)}</a>')
        rec = next((e for e in reversed(hist) if e["version"] == cur), None)
        if hist:
            last = max(last, max(e.get("date") or "" for e in hist))
        if rec:
            head = (f'<dl><dt>현재 판</dt><dd><code>{_e(cur)}</code> · {_e(rec["date"])}</dd>'
                    f'<dt>직전 판</dt><dd>{"<code>" + _e(rec["prev"]) + "</code>" if rec.get("prev") else "없음"}</dd>'
                    f'<dt>바뀐 점</dt><dd>{_e(note(app, rec))}</dd></dl>')
        else:
            prev = hist[-1]["version"] if hist else None
            head = (f'<dl><dt>현재 판</dt><dd><code>{_e(cur)}</code> · <span class="tag">저장 전 빌드</span></dd>'
                    f'<dt>직전 판</dt><dd>{"<code>" + _e(prev) + "</code>" if prev else "없음"}</dd>'
                    f'<dt>바뀐 점</dt><dd>저장(커밋)되면 기록에 올라가요</dd></dl>')
        older = [e for e in reversed(hist) if e is not rec][:SHOW_MAX]
        more = ""
        if older:
            rows = "".join(f'<li><span class="d">{_e(e["date"])}</span> <code>{_e(e["version"])}</code> {_e(note(app, e))}</li>'
                           for e in older)
            more = f'<details><summary>지난 판 {len(older)}개{" (최근 " + str(SHOW_MAX) + "개)" if len(hist) > SHOW_MAX + 1 else ""}</summary><ol>{rows}</ol></details>'
        cards.append(f'<section class="card" id="{_e(app)}"><h2><a href="#{_e(app)}">{_e(name)}</a>'
                     f'<span class="n">기록 {len(hist)}개</span></h2>{head}{more}</section>')

    return f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<title>앱 버전 기록</title>
<style>
:root{{color-scheme:light dark;--bg:#F7F6F2;--card:#fff;--fg:#1d1d1f;--mut:#6b6b70;--line:#e3e1da;--acc:#2f6f4f}}
@media (prefers-color-scheme:dark){{:root{{--bg:#151516;--card:#1f1f21;--fg:#f2f2f2;--mut:#a3a3a8;--line:#333336;--acc:#7cc79f}}}}
*{{box-sizing:border-box}}html{{-webkit-text-size-adjust:100%}}
body{{margin:0;background:var(--bg);color:var(--fg);font:15px/1.55 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif}}
main{{max-width:880px;margin:0 auto;padding:calc(20px + env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) 40px max(16px,env(safe-area-inset-left,0px))}}
h1{{font-size:24px;margin:0 0 4px}}.sub{{color:var(--mut);margin:0 0 14px}}
nav{{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px}}
nav a{{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--fg);text-decoration:none;font-weight:600;font-size:14px}}
nav a:focus-visible,h2 a:focus-visible{{outline:2px solid var(--acc);outline-offset:2px}}
.grid{{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,380px),1fr))}}
.card{{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;scroll-margin-top:12px}}
.card:target{{border-color:var(--acc);box-shadow:0 0 0 2px var(--acc)}}
h2{{font-size:17px;margin:0 0 8px;display:flex;justify-content:space-between;gap:8px;align-items:baseline}}
h2 a{{color:inherit;text-decoration:none}}.n{{color:var(--mut);font-size:12px;font-weight:500;white-space:nowrap}}
dl{{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:0}}dt{{color:var(--mut);font-size:13px}}dd{{margin:0;overflow-wrap:anywhere}}
code{{font:13px ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums}}
.tag{{font-size:12px;padding:1px 8px;border-radius:999px;border:1px dashed var(--mut);color:var(--mut)}}
details{{margin-top:10px;border-top:1px solid var(--line);padding-top:8px}}summary{{cursor:pointer;color:var(--mut);font-size:13px;min-height:32px;display:flex;align-items:center}}
ol{{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:4px;font-size:14px}}.d{{color:var(--mut);font-variant-numeric:tabular-nums}}
</style></head>
<body><main>
<h1>앱 버전 기록</h1>
<p class="sub">앱마다 지금 판 · 직전 판 · 날짜 · 바뀐 점. 저장(커밋)된 판만 기록돼요{" · 마지막 기록 " + _e(last) if last else ""}.</p>
<nav aria-label="앱 목록">{"".join(chips)}</nav>
<div class="grid">{"".join(cards)}</div>
</main></body></html>
'''


def write_if_changed(path, text):
    p = pathlib.Path(path)
    if p.exists() and p.read_text(encoding="utf-8") == text:
        return False
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8")
    return True


def main(root):
    root = pathlib.Path(root)
    apps = active_apps(root)
    old = load_json(root / OUT / "history.json", {})
    ledger = build_ledger(root, apps, old)
    notes = load_json(root / NOTES_FILE, {})
    a = write_if_changed(root / OUT / "history.json", json.dumps(ledger, ensure_ascii=False, indent=1) + "\n")
    b = write_if_changed(root / OUT / "index.html", render(apps, ledger, notes))
    print(f"앱 버전 기록: 앱 {len(apps)}개" + (" — 갱신" if a or b else " — 그대로"))
    return ledger


if __name__ == "__main__":
    main(pathlib.Path(__file__).resolve().parent.parent)
