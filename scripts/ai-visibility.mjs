// AI·검색 노출 기본 점검 + 고치기 (12/26 링크 6/12 'AI 노출 진단' 추천안). 네트워크·AI 없음, 저장소 파일만.
// node scripts/ai-visibility.mjs          → 점검 결과(빠진 항목) 출력, 빠진 게 있으면 종료 코드 1
// node scripts/ai-visibility.mjs --fix    → canonical·og·JSON-LD를 </head> 앞에 넣음(이미 있으면 건너뜀)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

export const SITE = 'https://ssanup.com';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function urlOf(path) {
  return SITE + '/' + path.replace(/(^|\/)index\.html$/, '$1');
}

export function audit(html) {
  const miss = [];
  if (!/<title>[^<]+<\/title>/.test(html)) miss.push('title');
  if (!/name="description"/.test(html)) miss.push('description');
  if (!/rel="canonical"/.test(html)) miss.push('canonical');
  if (!/property="og:title"/.test(html)) miss.push('og');
  if (!/application\/ld\+json/.test(html)) miss.push('json-ld');
  if ((html.match(/<h1/g) || []).length !== 1) miss.push('h1 한 개');
  return miss;
}

export function fix(html, path) {
  const title = (html.match(/<title>([^<]+)<\/title>/) || [])[1] || '';
  const desc = (html.match(/name="description" content="([^"]*)"/) || [])[1] || '';
  const url = urlOf(path);
  const add = [];
  if (!/rel="canonical"/.test(html)) add.push(`<link rel="canonical" href="${url}">`);
  if (!/property="og:title"/.test(html)) add.push(
    `<meta property="og:type" content="website"><meta property="og:url" content="${url}">` +
    `<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">` +
    `<meta property="og:image" content="${SITE}/icons/icon-512.png"><meta property="og:locale" content="ko_KR">`);
  if (!/application\/ld\+json/.test(html)) {
    const type = path.startsWith('tools/') ? 'WebApplication' : 'WebPage';
    const ld = { '@context': 'https://schema.org', '@type': type, name: title, description: desc, url, inLanguage: 'ko',
      publisher: { '@type': 'Organization', name: 'Small Daily Moves' } };
    if (type === 'WebApplication') { ld.applicationCategory = 'HealthApplication'; ld.operatingSystem = 'Web'; ld.offers = { '@type': 'Offer', price: '0', priceCurrency: 'KRW' }; }
    add.push(`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`);
  }
  return add.length ? html.replace('</head>', add.join('') + '\n</head>') : html;
}

if (process.argv[1] && process.argv[1].endsWith('ai-visibility.mjs')) {
  const files = execSync("git ls-files '*.html'", { encoding: 'utf8' }).trim().split('\n');
  let bad = 0;
  for (const f of files) {
    let html = readFileSync(f, 'utf8');
    if (process.argv.includes('--fix')) { const out = fix(html, f); if (out !== html) writeFileSync(f, out); html = out; }
    const miss = audit(html);
    if (miss.length) { bad++; console.log(`${f}: ${miss.join(', ')}`); }
  }
  if (!existsSync('llms.txt')) { bad++; console.log('llms.txt 없음'); }
  console.log(`점검 ${files.length}쪽, 빠진 곳 ${bad}`);
  process.exitCode = bad ? 1 : 0;
}
