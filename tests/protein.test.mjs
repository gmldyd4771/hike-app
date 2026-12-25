import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = { module: { exports: {} } };
vm.runInNewContext(readFileSync(new URL('../js/protein.js', import.meta.url), 'utf8'), ctx);
const { calc } = ctx.module.exports;

test('범위: 75kg → 기본 68g, 참고 90~120g', () => {
  const r = calc(75, 68, 12, 2);
  assert.equal(r.base, 68); assert.equal(r.low, 90); assert.equal(r.high, 120);
  assert.equal(r.tooFast, false); assert.equal(r.strengthShort, false);
});
test('주당 1% 넘으면 경고', () => { assert.equal(calc(80, 70, 4, 2).tooFast, true); });
test('근력운동 2회 미만 경고', () => { assert.equal(calc(75, 70, 10, 1).strengthShort, true); });
test('목표가 더 무거우면 감량용 안내', () => { assert.equal(calc(60, 65, 10, 2).gaining, true); });
test('범위 밖 입력은 계산 안 함', () => {
  assert.equal(calc(0, 60, 10, 2).ok, false); assert.equal(calc(70, 60, 0, 2).ok, false); assert.equal(calc(NaN, 60, 10, 2).ok, false);
});
