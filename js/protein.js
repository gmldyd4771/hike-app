// 감량 중 근육 지키기 계산기: 입력값은 브라우저 안에서만 계산한다(저장·전송 없음).
(function (root) {
  function calc(w, g, weeks, strength) {
    if (!(w >= 30 && w <= 250 && g >= 30 && g <= 250 && weeks >= 1 && weeks <= 104)) {
      return { ok: false };
    }
    const perWeek = (w - g) / weeks;              // kg/주
    const pct = (perWeek / w) * 100;              // 체중 대비 %/주
    return {
      ok: true,
      base: Math.round(w * 0.9),
      low: Math.round(w * 1.2),
      high: Math.round(w * 1.6),
      perWeek: Math.round(perWeek * 100) / 100,
      pct: Math.round(pct * 10) / 10,
      tooFast: pct > 1,
      gaining: perWeek < 0,
      strengthShort: strength < 2,
    };
  }

  function render(r, el) {
    if (!r.ok) { el.innerHTML = '<p>체중 30~250kg, 기간 1~104주 안에서 넣어 주세요.</p>'; return; }
    el.classList.toggle('warn', r.tooFast || r.strengthShort);
    let h = '<p>하루 단백질: <b>' + r.low + '~' + r.high + 'g</b><br><span class="muted">기본 권장량은 약 ' + r.base + 'g입니다.</span></p>';
    if (r.gaining) h += '<p>목표 체중이 지금보다 무겁습니다. 이 계산기는 감량용입니다.</p>';
    else h += '<p>감량 속도: 주당 <b>' + r.perWeek + 'kg</b> (체중의 ' + r.pct + '%)</p>';
    if (r.tooFast) h += '<p>⚠️ 주당 체중의 1%를 넘습니다. 기간을 늘리면 근육을 지키기 쉽습니다.</p>';
    h += r.strengthShort
      ? '<p>⚠️ 근력운동을 주 2회 이상으로 늘려 보세요. 등산 전후 스쿼트·런지만으로도 시작할 수 있습니다.</p>'
      : '<p>근력운동 주 2회 이상: 좋습니다.</p>';
    el.innerHTML = h;
  }

  if (typeof module !== 'undefined') module.exports = { calc };
  if (typeof document === 'undefined') return;
  const $ = (id) => document.getElementById(id);
  const update = () => render(calc(+$('w').value, +$('g').value, +$('wk').value, +$('st').value), $('out'));
  ['w', 'g', 'wk', 'st'].forEach((id) => $(id).addEventListener('input', update));
  update();
})(this);
