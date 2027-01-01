#!/usr/bin/env python3
"""빌드된 앱(home·shortcuts·vocab·course·ad·ai·pw·ads·hub·l3·mk·cw·pose·bigrock·vocal·palace·content)과 shim.js 의 자바스크립트 문법을 node --check 로 검사한다.
   또 앱마다 📒 학습 노트로(learn-note.js · LN) · ✨ 고른 글 바꿔 보기(pick-rewrite.js · PX)가 꼭 한 번씩 들었는지,
   px.edit 를 그 앱 것만(only {app}) 받는지 본다 (2026-12-19 모든 앱 기본 — 빠지거나 두 번 끼워지지 않게).

  python3 .github/check_apps.py      # 문제 없으면 0, 있으면 1

앱 고치기(GitHub Actions)가 고친 판을 올리기 전에 돌린다. 문법이 깨진 판이 main 으로 가지 않게.
"""
import pathlib
import re
import subprocess
import sys
import tempfile

root = pathlib.Path(__file__).resolve().parents[1]
SCRIPT = re.compile(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", re.S | re.I)


def check(label, code):
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write(code)
    p = subprocess.run(["node", "--check", f.name], capture_output=True, text=True)
    pathlib.Path(f.name).unlink()
    if p.returncode:
        print(f"✗ {label}\n{(p.stderr or p.stdout)[-800:]}")
        return False
    return True


ok = check("shim.js", (root / "shim.js").read_text(encoding="utf-8"))
for app in ("home", "shortcuts", "vocab", "course", "ad", "ai", "pw", "ads", "hub", "l3", "mk", "cw", "pose", "bigrock", "notes", "vocal", "palace", "../content-plan"):   # 콘텐츠 기획은 옆 저장소 content-plan 에 조립된다 (없으면 건너뜀)
    if not (root / app / "index.html").exists():
        print(f"- {app} 없음 — 건너뜀")
        continue
    html = (root / app / "index.html").read_text(encoding="utf-8")
    blocks = SCRIPT.findall(html)
    if not blocks:
        print(f"✗ {app}/index.html: 스크립트가 없어요")
        ok = False
    for i, code in enumerate(blocks, 1):
        ok = check(f"{app}/index.html 스크립트 {i}", code) and ok
    if app == "mk":   # 콘텐츠 관제로 넘기기만 하는 쪽
        continue
    n_ln, n_px = len(re.findall(r"\bvar LN ?= ?window\.LN\b", html)), len(re.findall(r"\bvar PX ?= ?window\.PX\b", html))
    if n_ln != 1 or n_px != 1:
        print(f"✗ {app}/index.html: 학습 노트(LN) {n_ln}번 · 바꿔 보기(PX) {n_px}번 — 둘 다 꼭 한 번이어야 해요")
        ok = False
    m = re.search(r"window\.BRAINY_APP ?= ?(\{.*?\});?\s*</script>", html)
    if not m or '"px.edit"' not in m.group(1) or not re.search(r'"px\.edit": ?\{app: ?"[a-z]+"\}', m.group(1)):
        print(f"✗ {app}/index.html: px.edit 를 그 앱 것만(only {{app}}) 받지 않아요")
        ok = False
print("✓ 모든 앱 문법 이상 없음" if ok else "문법 오류가 있어요")
sys.exit(0 if ok else 1)
