// 제휴 링크 칸: data/links.json에 본인이 발급한 링크가 있을 때만 보인다(기본 비어 있음 → 아무것도 안 보임).
// 링크 발급·정산 정보 입력은 본인. 제휴 링크에는 항상 수수료 표시(공정위 추천·보증 심사지침).
export const DISCLOSURE = '이 링크로 구매하면 운영자가 일정 수수료를 받을 수 있습니다(광고).';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function linksHtml(items) {
  const ok = (items || []).filter((x) => x && x.title && /^https:\/\//.test(x.url || ''));
  if (!ok.length) return '';
  return '<section class="card"><h2>함께 챙기면 좋은 것</h2><p class="muted">' + DISCLOSURE + '</p><ul>'
    + ok.map((x) => `<li><a href="${esc(x.url)}" rel="sponsored nofollow noopener" target="_blank">${esc(x.title)}</a>${x.note ? ' — ' + esc(x.note) : ''}</li>`).join('')
    + '</ul></section>';
}

export async function showLinks(tool, el) {
  try {
    const all = await fetch('/data/links.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {}));
    el.innerHTML = linksHtml(all[tool]);
  } catch { el.innerHTML = ''; }
}
