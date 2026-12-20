"""보컬 코치 · 맥에서 지정한 곡만 비공개로 등록. 예약 실행은 기존 곡의 읽기 링크만 갱신."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import time
from urllib.error import HTTPError

BUCKET = "vocal"
DAY = 86400
SAFE = re.compile(r"[a-z0-9][a-z0-9_-]{0,79}")
TYPES = {"mr.m4a": "audio/mp4", "original.m4a": "audio/mp4", "score.pdf": "application/pdf"}


def private(store):
    buckets = json.loads(store._req("GET", "/bucket"))
    if not any(x["id"] == BUCKET for x in buckets):
        store._req("POST", "/bucket", json.dumps({"id": BUCKET, "name": BUCKET, "public": False}).encode())
    if json.loads(store._req("GET", "/bucket/" + BUCKET)).get("public") is not False:
        raise ValueError("비공개 통 필요")


def links(store, docs, sid, rev):
    if not SAFE.fullmatch(sid) or not re.fullmatch("[a-f0-9]{24}", rev):
        raise ValueError("잘못된 곡 번호")
    files = {}
    for name in TYPES:
        r = json.loads(store._req("POST", f"/object/sign/{BUCKET}/{sid}/{rev}/{name}",
                                 json.dumps({"expiresIn": 7 * DAY}).encode()))
        files[name] = store.root + r["signedURL"]
    docs.put("vc.media/" + sid, {"files": files, "rev": rev, "expires": int(time.time()) + 7 * DAY})


def publish(folder, docs, store, stage):
    sid = folder.name
    if not SAFE.fullmatch(sid) or docs.get("vc.song/" + sid) is not None:
        raise ValueError("새 곡만 등록 가능")
    data = {n: (folder / n).read_bytes() for n in TYPES}
    rev = hashlib.sha256(b"".join(data.values())).hexdigest()[:24]
    if stage:
        private(store)
        for n, raw in data.items():
            path = f"/object/{BUCKET}/{sid}/{rev}/{n}"
            try:
                store._req("POST", path, raw, TYPES[n])
            except HTTPError as ex:
                if ex.code not in (400, 409):
                    raise
            if store._req("GET", path) != raw:
                raise ValueError("서버 파일 불일치")
            print(n, len(raw), "verified", flush=True)
        return
    song = json.loads((folder / "song.json").read_text())
    timing = json.loads((folder / "map.json").read_text())
    if song["id"] != sid or not song["measures"] or not song["phrases"]:
        raise ValueError("곡 구조 확인 필요")
    song["map"] = {}
    for k in ("mr", "original"):
        a = timing[k]
        if len(a) < 2 or len(a) != len(timing["mr"]) or any(y < x or (k == "mr" and y == x) for x,y in zip(a,a[1:])):
            raise ValueError("시각 순서 확인 필요")
        song["map"][k] = a
        n = k + ".m4a"
        info = subprocess.check_output(["/usr/bin/afinfo", str(folder / n)], text=True)
        ms = round(1000 * float(re.search(r"estimated duration: ([0-9.]+)", info)[1]))
        song[k] = dict(name=n, durMs=ms, offsetMs=a[0], source={"type":"private"}, set=True, nudge={})
    now = datetime.now(timezone.utc).isoformat()
    song.update(mediaRev=rev, createdAt=now, updatedAt=now, star=True)
    score = song.setdefault("score", {})
    score.update(pages=int(score.get("pages", 3)), status="draft" if score.get("unsure") else "checked")
    private(store)
    links(store, docs, sid, rev)
    path = "vc.song/" + sid
    docs._req("POST", docs.base, [{"coll":"vc.song","id":sid,"path":path,"data":song}], {"Prefer":"return=minimal"})
    if docs.get(path) != song:
        raise ValueError("서버 곡 확인 필요")
    print("registered",len(song["measures"]),len(song["phrases"]))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("scripts", type=Path)
    p.add_argument("--folder", type=Path)
    p.add_argument("--stage", action="store_true")
    args = p.parse_args()
    sys.path.insert(0, str(args.scripts.resolve()))
    from cw_media import Store
    from dash import Docs
    docs, store = Docs(), Store()
    if len(json.loads(docs._req("GET", docs.root + "/rest/v1/owners?select=user_id"))) != 1:
        raise ValueError("주인 확인 필요")
    if args.folder:
        publish(args.folder.resolve(), docs, store, args.stage)
        return
    for item in docs.list("vc.media"):
        m, sid = item["data"], item["id"]
        if m["expires"] - time.time() > 3 * DAY:
            continue
        s = docs.get("vc.song/" + sid)
        if s and not s.get("gone") and s.get("mediaRev") == m["rev"]:
            private(store)
            links(store, docs, sid, m["rev"])
    print(datetime.now().isoformat(), "보컬 코치 자료 확인 성공")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(datetime.now().isoformat(), "보컬 코치 자료 확인 실패", type(e).__name__, getattr(e,"code",""), file=sys.stderr)
        if "--folder" not in sys.argv:
            subprocess.run(["osascript", "-e", 'display notification "비공개 곡 연결을 확인해 주세요." with title "보컬 코치"'], timeout=10)
        sys.exit(1)
