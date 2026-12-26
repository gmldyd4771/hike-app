import test from 'node:test';
import assert from 'node:assert/strict';
import { plan } from '../js/descent.js';
import { linksHtml, DISCLOSURE } from '../js/links.js';

test('10km·800m 보통: 걷기 2시간 + 800/600시간 = 3시간 20분, 쉬는 시간 30분', () => {
  const r = plan(10, 800, 'normal', '17:20');
  assert.equal(r.ok, true); assert.equal(r.walk, '3시간 20분'); assert.equal(r.total, '3시간 50분');
  assert.equal(r.finish, '16:20'); assert.equal(r.start, '12:30'); assert.equal(r.early, false);
});
test('느림은 1.3배', () => { assert.equal(plan(10, 0, 'slow', '17:00').walk, '2시간 36분'); });
test('너무 길면 새벽 출발 경고', () => { assert.equal(plan(40, 2500, 'slow', '17:20').early, true); });
test('범위 밖 입력은 계산 안 함', () => {
  assert.equal(plan(0, 500, 'normal', '17:00').ok, false);
  assert.equal(plan(10, 500, 'x', '17:00').ok, false);
  assert.equal(plan(10, 500, 'normal', '5pm').ok, false);
});
test('제휴 링크: 비어 있으면 아무것도 안 보임, 있으면 수수료 표시·sponsored', () => {
  assert.equal(linksHtml(undefined), ''); assert.equal(linksHtml([]), '');
  assert.equal(linksHtml([{ title: 'x', url: 'javascript:alert(1)' }]), '');
  const h = linksHtml([{ title: '헤드랜턴 <b>', url: 'https://example.com/a' }]);
  assert.ok(h.includes(DISCLOSURE)); assert.ok(h.includes('rel="sponsored')); assert.ok(!h.includes('<b>'));
});
