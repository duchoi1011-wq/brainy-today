"""조립본에서 주석과 공백만 뺀다 (2027-01-01 · 앱 규칙 「만들 때」 44).

원본(src/)의 긴 설명 주석은 고치는 AI 에게 필요해서 그대로 두고, 폰과 앱 창이 받는 조립본에서만 뺀다.
이름 줄이기 · 식 바꾸기 · 안 쓰는 코드 지우기는 하지 않는다 — 동작이 달라질 여지를 두지 않으려고.
도구(esbuild)가 없으면 같은 폴더에 고정된 판을 한 번 깐다. 못 깔면 조립을 멈춘다(무거운 판이 조용히 나가지 않게).
"""
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
BIN = HERE / "node_modules" / ".bin" / "esbuild"
ARGS = ["--loader=js", "--minify-whitespace", "--charset=utf8", "--legal-comments=none", "--target=esnext", "--log-level=error"]
# 앞에서부터 차례로 — 코드 글 안에 든 「<style>」 을 진짜 꼬리표로 잘못 보지 않는다
BLOCK = re.compile(r"(<script(?![^>]*\bsrc=)[^>]*>)(.*?)(</script>)|(<style[^>]*>)(.*?)(</style>)|<!--.*?-->", re.S | re.I)
CSS = re.compile(r""""(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\([^)"']*\)|/\*.*?\*/""", re.S)
JS_TYPE = re.compile(r"""\btype\s*=\s*["']?([^"'\s>]*)""", re.I)   # 자료용 <script type="application/json"> 등은 그대로 둔다
WANT = json.loads((HERE / "package.json").read_text(encoding="utf-8"))["dependencies"]["esbuild"]
# 예약 작업(launchd)은 PATH 가 짧아 npm · node 를 못 찾는다 — 이 맥과 흔한 자리를 뒤에 붙인다
ENV = {**os.environ, "PATH": os.pathsep.join([os.environ.get("PATH", ""), str(pathlib.Path.home() / ".local/node/bin"), "/opt/homebrew/bin", "/usr/local/bin"])}
_done = {}


_ready = False


def _have():
    try:
        return subprocess.run([str(BIN), "--version"], env=ENV, capture_output=True, text=True, timeout=20).stdout.strip()
    except (OSError, subprocess.TimeoutExpired):
        return ""


def _tool():
    global _ready
    if not _ready:
        if _have() != WANT:   # 없거나 고정한 판과 다르면 다시 깐다 — 맥과 CI 가 같은 글을 만들게
            try:
                p = subprocess.run([shutil.which("npm", path=ENV["PATH"]) or "npm", "ci", "--no-audit", "--no-fund"], cwd=HERE, env=ENV, capture_output=True, text=True, timeout=180)
                why = (p.stderr or p.stdout)[-300:]
            except (OSError, subprocess.TimeoutExpired) as e:
                why = str(e)
            if _have() != WANT:
                sys.exit(f"조립 멈춤 — 주석 빼는 도구(esbuild {WANT})를 못 깔았어요: {why}")
        _ready = True
    return str(BIN)


def js(code):
    if not code.strip():
        return code
    if code not in _done:   # 공통 부품은 앱마다 같은 글이라 한 번만
        p = subprocess.run([_tool(), *ARGS], input=code.encode(), env=ENV, capture_output=True, timeout=60)
        if p.returncode:
            sys.exit("조립 멈춤 — 코드를 못 읽었어요: " + p.stderr.decode(errors="replace")[-600:])
        _done[code] = p.stdout.decode()
    return _done[code]


def css(code):
    def rep(m):
        if not m[0].startswith("/*"):
            return m[0]
        a, b = code[m.start() - 1:m.start()], code[m.end():m.end() + 1]
        return "" if not a or not b or a in " \n\t{};,>" or b in " \n\t{};,>" else "/**/"   # 붙은 두 낱말이 하나가 되지 않게
    return re.sub(r"\n\s*", "\n", CSS.sub(rep, code)) if "`" not in code else CSS.sub(rep, code)


def page(html):
    def rep(m):
        if m[1]:
            t = JS_TYPE.search(m[1])
            if t and t[1].lower() not in ("", "module", "text/javascript", "application/javascript"):
                return m[0]
            return m[1] + js(m[2]) + m[3]
        if m[4]:
            return m[4] + css(m[5]) + m[6]
        return m[0]
    return BLOCK.sub(rep, html)
