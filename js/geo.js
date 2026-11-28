// 순수 계산만(브라우저·Node 시험 공용). 위치는 이 기기 밖으로 보내지 않는다.
export const RADIUS_M = 150;        // 정상 반경(산 정상 GPS 오차를 감안)
export const MAX_ACCURACY_M = 100;  // GPS 정확도가 이보다 나쁘면 인증하지 않음

export function distanceM(a, b) {
  const R = 6371000, rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// 한국 날짜(YYYY-MM-DD). 하루 1회 인증의 기준.
export function kstDay(date = new Date()) {
  return new Date(date.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

export function nearestPeak(pos, peaks) {
  let best = null;
  for (const p of peaks) {
    const d = distanceM(pos, p);
    if (!best || d < best.distance) best = { peak: p, distance: d };
  }
  return best;
}

// 인증 가능 여부: { ok, reason, peak, distance }
export function checkSummit(pos, peaks, records, now = new Date()) {
  if (!pos) return { ok: false, reason: "위치를 아직 받지 못했습니다" };
  const near = nearestPeak(pos, peaks);
  if (!near) return { ok: false, reason: "정상 목록이 없습니다" };
  const base = { peak: near.peak, distance: Math.round(near.distance) };
  if (pos.accuracy != null && pos.accuracy > MAX_ACCURACY_M)
    return { ...base, ok: false, reason: `GPS 정확도가 낮습니다(±${Math.round(pos.accuracy)}m). 하늘이 트인 곳에서 다시 시도하세요` };
  if (near.distance > RADIUS_M)
    return { ...base, ok: false, reason: `${near.peak.name}까지 약 ${formatDistance(near.distance)} 남았습니다` };
  const today = kstDay(now);
  if (records.some((r) => r.peakId === near.peak.id && r.day === today))
    return { ...base, ok: false, reason: "오늘은 이미 이 정상을 인증했습니다(하루 1회)" };
  return { ...base, ok: true, reason: `${near.peak.mountain} ${near.peak.name} 정상입니다` };
}

export function formatDistance(m) {
  return m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${Math.round(m)}m`;
}
