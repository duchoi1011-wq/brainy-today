/* 운동 자세 시험용 임시 조립 — 저장소 폴더에서 build.py 를 돌리지 않는다(다른 세션 조립본 · 공용 배포물을 안 건드리게).
   git HEAD 를 임시 폴더에 풀고 → 운동 자세 원본(PS_FILES)만 지금 작업 폴더 것으로 덮고 → 그 임시 폴더에서 build.py.
   다른 세션이 고치는 중인 파일(build.py · bigrock · src/br-* …)은 HEAD 것 그대로 쓴다. 옆에 content-plan 이 없으니 콘텐츠 기획 조립은 건너뛴다. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, copyFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const PS_FILES = ["src/pose.html", "src/pose-3d.js", "src/pose-cam.js", "src/pose-go.js", "src/pose-play.js", "src/pose-vid.js", "src/pose-brainy.js", "src/workout-log.js", "src/workout-plan.js", "src/home-routine.js", "src/wo-go.js", "src/video-float.js", "src/video-float.css", "src/body-load.js", "src/body-map.js", "src/pose-body.js", "src/pose-body.css"];

export function buildTemp(root, { keep = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "ps-build-"));
  execFileSync("/bin/sh", ["-c", `git -C "${root}" archive HEAD | tar -x -C "${dir}"`]);
  PS_FILES.forEach(f => copyFileSync(join(root, f), join(dir, f)));
  execFileSync("python3", ["build.py"], { cwd: dir, stdio: "pipe" });
  return { dir, cleanup: () => { if (!keep) rmSync(dir, { recursive: true, force: true }); } };
}
