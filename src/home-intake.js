/* 홈 「팀 요청 후보」 접힌 칸 — 독립 모듈. 부모가 홈에 결합한다. 자동 감시 · 자동 저장 · 대화 자동 삽입 없음.
 *
 * INTAKE.html(cfg, env) → HTML 문자열 (cfg 가 맞지 않으면 '')
 *  cfg = Docs marks/talkSlack 의 data 그대로:
 *        { team: "T…", domain: "<ws>.slack.com",
 *          intake: { channel: "C…|G…", name: "업무-요청",
 *                    items: [ { ts: "1234567890.123456", title: "짧은 제목", at: "…" }, … ] } }
 *        (team_requests.py 가 쓰는 칸과 같다. 다른 키는 읽지 않는다.)
 *  env = { ios: true|false }  — iOS 면 채널 열기를 slack://channel?team=…&id=… 로, 아니면 https 로.
 *
 * 내놓는 것: <details> 접힌 칸 · 요약에 후보 수 n · 지정 채널 열기 · 후보마다 원글 열기(검증된 https)
 *            · 「새 일 검토」 버튼 <button data-act="thintake" data-ts="…">  — 누른 뒤 처리는 부모 몫.
 *  제목은 escape. ts · 채널 · 팀 · 도메인은 정해진 모양만 통과(아니면 그 칸/전체를 그리지 않음).
 */
(function (root) {
  'use strict';
  var TEAM_OK = /^T[A-Z0-9]{8,12}$/;
  var CHAN_OK = /^[CG][A-Z0-9]{8,12}$/;
  var DOMAIN_OK = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.slack\.com$/;
  var TS_OK = /^\d{10}\.\d{6}$/;
  var MAX = 100;

  function esc(s) {
    return String(s).replace(/[&<>"'`]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c];
    });
  }

  function chanUrl(cfg, ios) {
    if (ios) return 'slack://channel?team=' + cfg.team + '&id=' + cfg.intake.channel;
    return 'https://' + cfg.domain + '/archives/' + cfg.intake.channel;
  }

  function postUrl(cfg, ts) {
    return 'https://' + cfg.domain + '/archives/' + cfg.intake.channel + '/p' + ts.replace('.', '');
  }

  function valid(cfg) {
    return !!(cfg && typeof cfg === 'object' && TEAM_OK.test(String(cfg.team || '')) &&
      DOMAIN_OK.test(String(cfg.domain || '')) && cfg.intake && typeof cfg.intake === 'object' &&
      CHAN_OK.test(String(cfg.intake.channel || '')) && cfg.intake.name === '업무-요청');
  }

  function items(cfg) {
    var list = Array.isArray(cfg.intake.items) ? cfg.intake.items : [];
    var seen = {}, out = [];
    for (var i = 0; i < list.length; i++) {
      var x = list[i];
      if (!x || typeof x !== 'object' || !TS_OK.test(String(x.ts || '')) || seen[x.ts]) continue;
      var t = typeof x.title === 'string' ? x.title.replace(/\s+/g, ' ').trim() : '';
      if (!t) continue;
      seen[x.ts] = 1;
      out.push({ ts: x.ts, title: t.length > 60 ? t.slice(0, 59) + '…' : t });
    }
    out.sort(function (a, b) { return a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : 0; });
    return out.slice(0, MAX);
  }

  function html(cfg, env) {
    if (!valid(cfg)) return '';
    var ios = !!(env && env.ios);
    var list = items(cfg);
    var ch = '<a class="intake-ch" href="' + esc(chanUrl(cfg, ios)) + '"' + (ios ? '' : ' target="_blank"') + ' rel="noopener noreferrer">#' +
      esc(cfg.intake.name) + ' 열기</a>';
    var body;
    if (!list.length) {
      body = '<p class="intake-empty">새 팀 요청 없음</p>';
    } else {
      body = '<ul class="intake-list">' + list.map(function (x) {
        return '<li class="intake-item"><span class="intake-title">' + esc(x.title) + '</span> ' +
          '<a class="intake-src" href="' + esc(postUrl(cfg, x.ts)) + '" target="_blank" rel="noopener noreferrer">원글</a> ' +
          '<button type="button" class="intake-go" data-act="thintake" data-ts="' + esc(x.ts) + '">새 일 검토</button></li>';
      }).join('') + '</ul>';
    }
    return '<details class="intake"><summary>팀 요청 후보 <b class="intake-n">' + list.length + '</b></summary>' +
      ch + '<p class="small muted">팀원은 [요청]으로 시작해 주세요. T3에 “팀 요청 가져와”라고 할 때만 불러와요. 후보를 열어도 실행되지 않아요.</p>' + body + '</details>';
  }

  var INTAKE = { html: html, _items: items, _valid: valid };
  if (typeof module !== 'undefined' && module.exports) module.exports = INTAKE;
  else root.INTAKE = INTAKE;
})(typeof window !== 'undefined' ? window : this);
