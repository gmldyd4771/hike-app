import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audit, fix, urlOf } from '../scripts/ai-visibility.mjs';

const page = '<html><head><title>산 | 정상 인증</title><meta name="description" content="설명"></head><body><h1>산</h1></body></html>';

test('빠진 항목을 찾는다', () => { assert.deepEqual(audit(page), ['canonical', 'og', 'json-ld']); });
test('고치면 빠진 것이 없고, 두 번 고쳐도 같다', () => {
  const once = fix(page, 'mountains/jiri.html');
  assert.deepEqual(audit(once), []);
  assert.equal(fix(once, 'mountains/jiri.html'), once);
  assert.match(once, /href="https:\/\/ssanup.com\/mountains\/jiri.html"/);
});
test('index.html은 폴더 주소로', () => {
  assert.equal(urlOf('index.html'), 'https://ssanup.com/');
  assert.equal(urlOf('mountains/index.html'), 'https://ssanup.com/mountains/');
});
test('도구 쪽은 무료 WebApplication', () => { assert.match(fix(page, 'tools/protein.html'), /"WebApplication".*"price":"0"/); });
test('JSON-LD에 < 가 그대로 들어가지 않는다', () => {
  const p = page.replace('설명', 'a</script><b');
  const ld = fix(p, 'x.html').match(/ld\+json">(.*?)<\/script>/)[1];
  assert.ok(!ld.includes('<'));
});
test('저장소의 모든 쪽이 점검을 통과한다', async () => {
  const { execSync } = await import('node:child_process');
  const { readFileSync } = await import('node:fs');
  for (const f of execSync("git ls-files '*.html'", { encoding: 'utf8' }).trim().split('\n')) {
    assert.deepEqual(audit(readFileSync(f, 'utf8')), [], f);
  }
});
