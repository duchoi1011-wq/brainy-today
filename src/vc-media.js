/* 맥에서 등록한 개인 곡. 로그인한 뒤에만 임시 주소를 읽고, 내려받은 파일은 이 기기에 보관한다.
   다른 기기에서 파일을 교체한 경우 예전 반주를 새 시간표와 함께 재생하지 않는다. */
const mediaJobs = new Map(), mediaErrors = new Set();
const mediaFiles = s => [["mr", s.mr, "mr.m4a"], ["orig", s.original, "original.m4a"], ["pdf", s.score, "score.pdf"]]
  .filter(([k, a]) => k === "pdf" || a?.source?.type === "private");
const mediaPending = s => s && s.mediaRev && mediaFiles(s).some(([k]) => !have(k + ":" + s.id));
async function loadMedia(s){
  const id = s.id, rev = s.mediaRev;
  if (!LIVE.song || mediaJobs.has(id) || mediaErrors.has(id) || !mediaPending(s)) return;
  mediaJobs.set(id, true);
  try {
    const files = mediaFiles(s).filter(([k]) => !have(k + ":" + id));
    const manifest = await BRAINY.fetch("vc.media/" + id);
    if (manifest?.rev !== rev) throw Error("자료 변경");
    for (const [k, , name] of files) {
      const url = new URL(manifest.files[name]);
      if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co") ||
          url.pathname !== "/storage/v1/object/sign/vocal/" + id + "/" + rev + "/" + name) throw Error("주소 확인");
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 90000);
      try {
        const r = await fetch(url, { signal: ctl.signal, credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" });
        if (!r.ok) throw Error("파일 받기 실패");
        const b = await r.blob(), key = k + ":" + id;
        if (!b.size || b.size > 80000000) throw Error("파일 크기 확인");
        if (songOf(id)?.mediaRev !== rev || !mediaFiles(songOf(id)).some(([j]) => j === k)) return;
        await VDB.put(key, b);
        HAVE.add(key);
        if (k !== "pdf") VA.forget(key);
      } finally { clearTimeout(timer); }
    }
  } catch { mediaErrors.add(id); }
  finally { mediaJobs.delete(id); safeRender(); }
}
function mediaBanner(s){
  if (!mediaPending(s)) return "";
  if (mediaErrors.has(s.id)) return `<section class="card stack"><b>곡 자료를 다 받지 못했어요</b><p class="small">연결을 확인하고 다시 받아 주세요. 받은 파일은 그대로 있어요.</p><button class="btn" data-act="media-retry" data-sid="${esc(s.id)}">다시 받기</button></section>`;
  return `<p class="card small" role="status">반주 · 원곡 · 악보를 이 기기에 준비하고 있어요…</p>`;
}
ACT["media-retry"] = b => { mediaErrors.delete(b.dataset.sid); render(); };
window.addEventListener("online", () => { if (mediaErrors.size) { mediaErrors.clear(); safeRender(); } });

/* 악보는 필요할 때만 PDF를 펼쳐 원본 쪽과 마디 조각에 같이 쓴다. */
const paperJobs = new Map();
async function paperPage(s, page){
  const key = "page:" + s.id + ":" + page;
  const cached = await VDB.get(key);
  if (cached || !s.mediaRev) return cached;
  if (!paperJobs.has(s.id)) paperJobs.set(s.id, (async () => {
    const pdf = await VDB.get("pdf:" + s.id);
    if (!pdf) throw Error("악보 준비 중");
    const { pages } = await pdfPages(pdf, 5);
    for (const [i, b] of pages.entries()) await VDB.put("page:" + s.id + ":" + (i+1), b);
  })().finally(() => paperJobs.delete(s.id)));
  await paperJobs.get(s.id);
  return VDB.get(key);
}
function paperView(s, page){
  const n = Math.min(s.score.pages, Math.max(1, page || 1)), sid = esc(s.id);
  head({ title: "원본 악보", back: ["#song/" + sid, s.title] });
  return `<section class="card stack"><div class="chips">${Array.from({ length:s.score.pages }, (_,i) => `<a class="chip" href="#song/${sid}/check/page${i+1}" aria-pressed="${i+1===n}">${i+1}쪽</a>`).join("")}</div><div id="vc-paper" data-page="${n}">악보를 펼치고 있어요…</div></section>`;
}
async function showPaper(s, el){
  try {
    const b = await paperPage(s, el.dataset.page);
    if (!b) throw Error();
    const img = new Image(), url = URL.createObjectURL(b);
    img.alt = "악보 " + el.dataset.page + "쪽"; img.style.width = "100%";
    img.onload = img.onerror = () => URL.revokeObjectURL(url);
    img.src = url; el.replaceChildren(img);
  } catch { el.textContent = "악보를 불러오지 못했어요. 연결을 확인한 뒤 다시 열어 주세요."; }
}
