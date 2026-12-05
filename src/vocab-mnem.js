/* ───────── 매개법 보기 — 외국어 단어 카드·복습 뒷면에 기억의 궁전 앱의 매개법을 보여만 준다 (2026-12-03 동욱 「여기서도 매개법이 보이게」) ─────────
   만들고 고치는 건 기억의 궁전 앱(../palace/ 매개 탭)에서만 — 여기는 읽기만 하고 아무것도 쓰지 않는다. 같은 내용을 따로 저장하지 않는다.
   읽기  vo.data/main foreign  소리 고리(hook) · 그림 글(pic) — 볼트 「영어 단어장」 표 (단어장이 이미 받는 것)
         progress/<id>.mnem    궁전에서 막 고른 매개(pending) — 맥이 볼트 표에 넣기 전
         pl.data/img           w/<단어> 매개 그림 주소 (궁전 앱과 같은 문서)
   「궁전에서 고치기」 = ../palace/?w=<단어>#words → 궁전 매개 탭이 그 단어를 펼친다 (pl-mnem.js openLinkWord). */
let MIMG = {};
const MN_OPEN = new Set();   // 단어 카드에서 펼친 매개법 — 다시 그려도 펼친 채로
document.addEventListener("toggle", e => { const d = e.target; if (!d?.classList?.contains("mnbox") || !d.dataset.id) return; d.open ? MN_OPEN.add(d.dataset.id) : MN_OPEN.delete(d.dataset.id); }, true);
const isMnWord = t => t.dom === "외국어 단어장" && /단어$/.test(t.cat || "");
const mnLink = t => "../palace/?w=" + encodeURIComponent(String(t.term || "").trim()) + "#words";
function mnImgUrl(t){ return MIMG["w/" + String(t.term || "").trim()]?.url || ""; }
/* open: 복습 뒷면처럼 뜻을 이미 본 자리면 펼쳐서, 단어 카드에선 「매개법 보기」를 눌러야 펼친다 */
function mnemView(t, open){
  if (!isMnWord(t)) return "";
  const pend = prog[t.id]?.mnem?.pending, hook = t.hook || pend?.hook || "", pic = t.hook ? t.pic : pend?.pic || "", u = mnImgUrl(t);
  const wait = !t.hook && pend ? `<p class="small muted">러닝 노트에서 고른 매개를 볼트 단어장에 넣는 중이에요 — 맥이 켜져 있으면 곧 들어가요.</p>` : "";
  const body = hook ? `<div class="mnv">
      ${u ? `<img src="${esc(u)}" alt="${esc(t.term)} 매개 그림" loading="lazy">` : ""}
      <div class="stack" style="gap:6px">
        <p><span class="lbl">소리 고리</span><b class="mnv-h">${esc(hook)}</b></p>
        ${pic ? `<p class="small"><span class="lbl">연결 장면</span>${esc(pic)}</p>` : ""}
        ${wait}
        <a class="small" href="${mnLink(t)}">러닝 노트에서 고치기</a>
      </div></div>`
    : `<p class="small muted">아직 매개법 없음 · <a href="${mnLink(t)}">러닝 노트에서 만들기</a></p>`;
  if (!hook) return `<div class="mnbox">${body}</div>`;   // 없으면 가릴 답도 없으니 짧게 한 줄만
  return `<details class="mnbox" data-id="${esc(t.id)}"${open ? " open" : ""}><summary>🔤 매개법 보기</summary>${body}</details>`;
}
