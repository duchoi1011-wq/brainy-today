// 실행: node tests/home/intake.cjs   (가짜 자료만)
const assert = require('assert');
const path = require('path');
const INTAKE = require(path.join(__dirname, '../../src/home-intake.js'));

const base = () => ({
  team: 'TFAKE0001', domain: 'fake-team.slack.com',
  bindings: { x: 1 }, routes: {}, threads: {},
  intake: { channel: 'GFAKE0001', name: '업무-요청', items: [] },
});
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('0건 안내 · 접힘 · 채널 https', () => {
  const h = INTAKE.html(base(), { ios: false });
  assert.match(h, /^<details class="intake">/);
  assert.doesNotMatch(h, /<details[^>]* open/);
  assert.match(h, /팀 요청 후보 <b class="intake-n">0<\/b>/);
  assert.match(h, /새 팀 요청 없음/);
  assert.match(h, /href="https:\/\/fake-team\.slack\.com\/archives\/GFAKE0001"/);
  assert.doesNotMatch(h, /data-act/);
});

t('후보 · 원글 링크 · 버튼 · 최신순', () => {
  const c = base();
  c.intake.items = [
    { ts: '1767000000.000100', title: '첫 요청', at: 'x' },
    { ts: '1767000500.000200', title: '둘째 요청', at: 'x' },
  ];
  const h = INTAKE.html(c, {});
  assert.match(h, /intake-n">2</);
  assert.match(h, /href="https:\/\/fake-team\.slack\.com\/archives\/GFAKE0001\/p1767000500000200"/);
  assert.match(h, /data-act="thintake" data-ts="1767000000\.000100"/);
  assert.ok(h.indexOf('둘째 요청') < h.indexOf('첫 요청'));
});

t('iOS 채널은 slack://', () => {
  const h = INTAKE.html(base(), { ios: true });
  assert.match(h, /href="slack:\/\/channel\?team=TFAKE0001&amp;id=GFAKE0001"/);
});

t('제목 escape · 나쁜 ts 제외 · 중복 제외', () => {
  const c = base();
  c.intake.items = [
    { ts: '1767000000.000100', title: '<img src=x onerror=alert(1)>"\'' },
    { ts: '1767000000.000100', title: '중복' },
    { ts: '1" onclick="x', title: '나쁜 ts' },
    { ts: '1767000001.000100', title: '   ' },
  ];
  const h = INTAKE.html(c);
  assert.doesNotMatch(h, /<img/);
  assert.match(h, /&lt;img src=x onerror=alert\(1\)&gt;&quot;&#39;/);
  assert.doesNotMatch(h, /중복|나쁜 ts|onclick/);
  assert.match(h, /intake-n">1</);
});

t('설정이 틀리면 아무것도 안 그림', () => {
  for (const bad of [null, {}, { ...base(), domain: 'evil.com' }, { ...base(), domain: 'x.slack.com.evil.com' },
    { ...base(), team: 'bad' }, { ...base(), intake: { channel: 'C1', name: '업무-요청' } },
    { ...base(), intake: { channel: 'GFAKE0001', name: '잡담' } }]) {
    assert.strictEqual(INTAKE.html(bad), '');
  }
});

t('입력을 바꾸지 않음', () => {
  const c = base();
  c.intake.items = [{ ts: '1767000000.000100', title: '그대로' }];
  const before = JSON.stringify(c);
  INTAKE.html(c, { ios: true });
  assert.strictEqual(JSON.stringify(c), before);
});

console.log(n + ' passed');
