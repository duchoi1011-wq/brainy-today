"""앱 버전 기록 테스트 — python3 -m unittest discover -s tests/versions"""
import importlib.util
import json
import pathlib
import subprocess
import tempfile
import unittest

HERE = pathlib.Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("app_versions", HERE / "tools" / "app_versions.py")
av = importlib.util.module_from_spec(spec)
spec.loader.exec_module(av)


def git(root, *a, date=None):
    env = {"GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "tester@localhost", "GIT_COMMITTER_NAME": "t",
           "GIT_COMMITTER_EMAIL": "tester@localhost", "HOME": str(root), "PATH": "/usr/bin:/bin:/usr/local/bin:/opt/homebrew/bin"}
    if date:
        env["GIT_AUTHOR_DATE"] = env["GIT_COMMITTER_DATE"] = date + "T12:00:00+09:00"
    subprocess.run(["git", "-C", str(root), *a], check=True, capture_output=True, env=env)


def put(root, app, v):
    (root / app).mkdir(exist_ok=True)
    (root / app / "version.txt").write_text(v + "\n", encoding="utf-8")


class T(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.r = pathlib.Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def repo(self):
        git(self.r, "init", "-q", "-b", "main")
        put(self.r, "home", "aaaaaaaaaa"); put(self.r, "ad", "1111111111"); put(self.r, "mk", "moved-to-cw")
        (self.r / "version.txt").write_text("rootroot00\n")
        git(self.r, "add", "-A"); git(self.r, "commit", "-qm", "비공개 메시지 SECRET", date="2026-12-01")
        put(self.r, "home", "bbbbbbbbbb")
        git(self.r, "commit", "-qam", "비공개 메시지 SECRET2", date="2026-12-05")

    def test_history_prev_and_exclusions(self):
        self.repo()
        led = av.main(self.r)
        h = led["apps"]["home"]
        self.assertEqual([e["version"] for e in h], ["aaaaaaaaaa", "bbbbbbbbbb"])
        self.assertEqual(h[1], {"version": "bbbbbbbbbb", "date": "2026-12-05", "prev": "aaaaaaaaaa"})
        self.assertNotIn("mk", led["apps"])                 # moved-to- 제외
        self.assertEqual(set(led["apps"]), {"home", "ad"})  # 루트 version.txt 제외
        page = (self.r / "versions/index.html").read_text()
        for bad in ("SECRET", "비공개 메시지", str(self.r), "example.invalid"):
            self.assertNotIn(bad, page)
        self.assertIn('id="home"', page); self.assertIn('id="ad"', page)

    def test_idempotent_and_no_rewrite(self):
        self.repo()
        av.main(self.r)
        f = self.r / "versions/history.json"; p = self.r / "versions/index.html"
        a, b, m = f.read_text(), p.read_text(), p.stat().st_mtime_ns
        av.main(self.r)
        self.assertEqual((a, b), (f.read_text(), p.read_text()))
        self.assertEqual(m, p.stat().st_mtime_ns)           # 같은 내용이면 파일을 다시 쓰지 않음

    def test_uncommitted_build_not_persisted(self):
        self.repo()
        put(self.r, "home", "cccccccccc")                    # 커밋 전 빌드
        led = av.main(self.r)
        self.assertNotIn("cccccccccc", [e["version"] for e in led["apps"]["home"]])
        page = (self.r / "versions/index.html").read_text()
        self.assertIn("저장 전 빌드", page)
        git(self.r, "commit", "-qam", "x", date="2026-12-09")
        led = av.main(self.r)
        self.assertEqual(led["apps"]["home"][-1], {"version": "cccccccccc", "date": "2026-12-09", "prev": "bbbbbbbbbb"})

    def test_existing_ledger_kept_without_git(self):
        put(self.r, "home", "bbbbbbbbbb")
        (self.r / "versions").mkdir()
        old = {"apps": {"home": [{"version": "aaaaaaaaaa", "date": "2026-11-01", "prev": None},
                                 {"version": "bbbbbbbbbb", "date": "2026-11-02", "prev": "aaaaaaaaaa"}],
                        "gone": [{"version": "9999999999", "date": "2026-10-01", "prev": None}]}}
        (self.r / "versions/history.json").write_text(json.dumps(old))
        led = av.main(self.r)
        self.assertEqual(led["apps"]["home"], old["apps"]["home"])
        self.assertEqual(led["apps"]["gone"], old["apps"]["gone"])   # 지워진 앱 기록도 그대로
        self.assertNotIn('id="gone"', (self.r / "versions/index.html").read_text())

    def test_merge_no_duplicate_on_shallow_date(self):
        ex = [{"version": "aaaaaaaaaa", "date": "2026-11-01", "prev": None}]
        self.assertEqual(av.merge(ex, [("aaaaaaaaaa", "2026-12-29")]), ex)   # 얕은 복제의 다른 날짜
        self.assertEqual(len(av.merge(ex, [("aaaaaaaaaa", "2026-11-01"), ("bbbbbbbbbb", "2026-11-03")])), 2)

    def test_rebased_dates_and_restore(self):
        seq = [(c * 10, "2026-12-02") for c in "abc"]
        old = av.merge([], seq)
        revised = [(v, "2026-12-03") for v, _ in seq]
        self.assertEqual(av.merge(old, revised), old)
        self.assertEqual(len(av.merge(old, revised + seq[:1])), 4)
        self.assertEqual(av.merge(old, revised + seq[:1])[-1]["version"], "a"*10)

    def test_notes_safe(self):
        self.assertEqual(av.safe_note("  새 대화 단추 위치 정리 "), "새 대화 단추 위치 정리")
        for bad in ("/" + "Users/x/a", "<script>", "https://x.y", "a@" + "b.co", "~/Desktop"):
            self.assertIsNone(av.safe_note(bad))
        self.repo()
        (self.r / "tools").mkdir()
        (self.r / "tools/app_versions_notes.json").write_text(json.dumps({"home": {"bbbbbbbbbb": "홈 첫 화면 정리", "aaaaaaaaaa": "<b>x</b>"}}))
        page = av.render(av.active_apps(self.r), av.main(self.r), av.load_json(self.r / "tools/app_versions_notes.json", {}))
        self.assertIn("홈 첫 화면 정리", page); self.assertNotIn("<b>x</b>", page)

    def test_outer_repo_not_read(self):
        self.repo()
        sub = self.r / "inner"; sub.mkdir(); put(sub, "home", "aaaaaaaaaa")
        self.assertFalse(av.git_ready(sub))                  # 감싼 저장소의 이력은 읽지 않는다


if __name__ == "__main__":
    unittest.main()
